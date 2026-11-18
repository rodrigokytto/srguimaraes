import { RegistrosMemoria } from "@plataforma/db";
import { type Canal, ServicoCanais } from "@plataforma/mod-canais";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registrarErpProtegido } from "./erp-rotas.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const OUTRO_TENANT = "00000000-0000-4000-8000-000000000002";
const EMPRESA_RESOLVE = "00000000-0000-4000-8000-000000000011";
const TELEFONE = "5565000000001";
const URL_CONFIRMAR = "/api/erp/resolve/whatsapp/enviar-confirmacao";
const URL_LEMBRETE = "/api/erp/resolve/whatsapp/enviar-lembrete-matinal";

type Despacho = (
  tenantId: string,
  empresaId: string,
  telefone: string,
  texto: string,
) => Promise<{ ok: true; wamid: string } | { ok: false; erro: string; incerto?: boolean }>;

const sucesso = async (): Promise<{ ok: true; wamid: string }> => ({ ok: true, wamid: "wamid-resolve-real-001" });

function payload(conversaId: string, sobrescritas: Record<string, unknown> = {}) {
  return {
    conversaId,
    empresaId: EMPRESA_RESOLVE,
    telefone: "+55 (65) 00000-0001",
    clienteNome: "Cliente de Teste",
    numeroOs: "OS-TESTE-001",
    protocolo: "RES-TESTE-001",
    dataAgendada: "2026-12-01",
    slotHorario: "08:00 às 10:00",
    tecnicoNome: "Técnico Fictício",
    tecnicoVeiculo: "Veículo de Teste",
    endereco: "Endereço Fictício, 100",
    servicos: [{ titulo: "Reparo de teste" }],
    valorTotal: 123.45,
    ...sobrescritas,
  };
}

async function montarCenario(opcoes: { despacho?: Despacho; marcadorResolve?: boolean } = {}) {
  const agora = () => new Date("2026-11-18T16:00:00.000Z");
  const servico = new ServicoCanais(new RegistrosMemoria(), agora);
  const marcadorResolve = opcoes.marcadorResolve ?? true;
  const canal: Canal = await servico.salvarCanal(TENANT, "teste", {
    empresaId: EMPRESA_RESOLVE,
    empresaTipo: "construtora",
    empresaNome: marcadorResolve ? "Resolve Casa Nova" : "Casa Nova",
    nome: marcadorResolve ? "WhatsApp Resolve" : "WhatsApp Oficial",
    phoneNumberId: "650000000001",
    numeroExibicao: "+55 65 0000-0001",
    tokenRef: "WHATSAPP_TOKEN_TESTE",
    botAtivo: false,
    ativo: true,
    siteChave: marcadorResolve ? "resolve" : "casanova",
  });
  const recebimento = await servico.receber(
    TENANT,
    canal,
    {
      phoneNumberId: canal.phoneNumberId,
      wamid: "wamid-entrada-teste-001",
      waId: TELEFONE,
      nomePerfil: "Cliente de Teste",
      em: "2026-10-01T12:00:00.000Z",
      tipo: "texto",
      texto: "Olá, preciso de atendimento.",
      midiaId: null,
    },
    { estadoInicial: "na_fila", pessoaId: null, sensivel: null },
  );

  const despacho = vi.fn<Despacho>(opcoes.despacho ?? sucesso);
  const sessoes = new Map([
    ["Bearer atender", { tenantId: TENANT, usuarioId: "usuario-atendimento", permissoes: ["canais.atender"] }],
    ["Bearer sem-permissao", { tenantId: TENANT, usuarioId: "usuario-leitura", permissoes: ["canais.ler"] }],
    ["Bearer sem-tenant", { usuarioId: "usuario-atendimento", permissoes: ["canais.atender"] }],
    ["Bearer outro-tenant", { tenantId: OUTRO_TENANT, usuarioId: "usuario-outro", permissoes: ["canais.atender"] }],
  ]);
  const app = Fastify();
  await registrarErpProtegido(app, async (autorizacao) => sessoes.get(autorizacao ?? "") ?? null, {
    canais: { servico },
    avisosEquipe: { enviarWhatsAppCliente: despacho },
  });
  await app.ready();

  return {
    app,
    servico,
    conversa: recebimento.conversa,
    despacho,
    payload: payload(recebimento.conversa.id),
  };
}

describe("endpoint protegido de notificações WhatsApp Resolve", () => {
  it("abre contato outbound na primeira notificação sem fabricar uma entrada do cliente", async () => {
    const cenario = await montarCenario();
    const telefoneNovo = "5565000000002";
    const res = await cenario.app.inject({
      method: "POST",
      url: URL_LEMBRETE,
      headers: { authorization: "Bearer atender" },
      payload: { ...cenario.payload, conversaId: undefined, telefone: telefoneNovo, osId: "os-ficticia-nova" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ sucesso: true, envioId: "wamid-resolve-real-001" });
    const conversa = await cenario.servico.conversa(TENANT, res.json().conversaId);
    expect(conversa).toMatchObject({ ultimaEntradaEm: null, naoLidas: 0, telefone: `+${telefoneNovo}` });
    const mensagens = await cenario.servico.mensagens(TENANT, res.json().conversaId);
    expect(mensagens).toHaveLength(1);
    expect(mensagens[0]).toMatchObject({ direcao: "saida", autor: "usuario-atendimento" });
    expect(cenario.despacho).toHaveBeenCalledTimes(1);
  });

  it("exige autenticação, permissão de atendimento e tenant operacional sem vazar conversa", async () => {
    const cenario = await montarCenario();

    const semAutenticacao = await cenario.app.inject({ method: "POST", url: URL_CONFIRMAR, payload: cenario.payload });
    expect(semAutenticacao.statusCode).toBe(401);

    const semPermissao = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer sem-permissao" },
      payload: cenario.payload,
    });
    expect(semPermissao.statusCode).toBe(403);
    expect(semPermissao.json().erro).toMatch(/canais\.atender/);

    const semTenant = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer sem-tenant" },
      payload: cenario.payload,
    });
    expect(semTenant.statusCode).toBe(403);
    expect(semTenant.json().erro).toMatch(/tenant operacional/);

    const outroTenant = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer outro-tenant" },
      payload: cenario.payload,
    });
    expect(outroTenant.statusCode).toBe(503);
    expect(outroTenant.json().erro).toMatch(/canal.*Resolve/i);
    expect(cenario.despacho).not.toHaveBeenCalled();
  });

  it("envia com wamid real, grava no histórico e reaplica a mesma chave sem duplicar o disparo", async () => {
    const cenario = await montarCenario();

    const primeira = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer atender" },
      payload: cenario.payload,
    });
    expect(primeira.statusCode).toBe(200);
    const bodyPrimeira = primeira.json();
    expect(bodyPrimeira).toMatchObject({
      sucesso: true,
      status: "ENVIADO",
      statusProvedor: "accepted",
      envioId: "wamid-resolve-real-001",
      conversaId: cenario.conversa.id,
    });
    expect(bodyPrimeira.mensagemTexto).toContain("OS-TESTE-001");
    expect(bodyPrimeira.mensagemTexto).toContain("01/12/2026");
    expect(cenario.despacho).toHaveBeenCalledTimes(1);
    expect(cenario.despacho.mock.calls[0]).toEqual([
      TENANT,
      EMPRESA_RESOLVE,
      `+${TELEFONE}`,
      expect.stringContaining("RESOLVE CASA NOVA"),
    ]);

    const segunda = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer atender" },
      payload: cenario.payload,
    });
    expect(segunda.statusCode).toBe(200);
    expect(segunda.json().envioId).toBe("wamid-resolve-real-001");
    expect(segunda.json().registroEnvioId).toBe(bodyPrimeira.registroEnvioId);
    expect(cenario.despacho).toHaveBeenCalledTimes(1);

    await cenario.servico.registrarStatus(TENANT, {
      phoneNumberId: "650000000001",
      wamid: "wamid-resolve-real-001",
      status: "delivered",
      em: "2026-11-18T16:01:00.000Z",
      erro: null,
    });
    const replayEntregue = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer atender" },
      payload: cenario.payload,
    });
    expect(replayEntregue.statusCode).toBe(200);
    expect(replayEntregue.json()).toMatchObject({ sucesso: true, envioId: "wamid-resolve-real-001" });
    expect(cenario.despacho).toHaveBeenCalledTimes(1);

    const envios = await cenario.servico.listarEnvios(TENANT);
    expect(envios).toHaveLength(1);
    expect(envios[0]).toMatchObject({ estado: "entregue", wamid: "wamid-resolve-real-001", resultadoIncerto: false });
    const mensagens = await cenario.servico.mensagens(TENANT, cenario.conversa.id);
    expect(mensagens.filter((mensagem) => mensagem.direcao === "saida")).toHaveLength(1);
    expect(mensagens.find((mensagem) => mensagem.direcao === "saida")?.wamid).toBe("wamid-resolve-real-001");
  });

  it("recusa sem um canal explicitamente marcado como Resolve, sem escolher o canal Casa Nova compartilhado", async () => {
    const cenario = await montarCenario({ marcadorResolve: false });
    const resposta = await cenario.app.inject({
      method: "POST",
      url: URL_LEMBRETE,
      headers: { authorization: "Bearer atender" },
      payload: cenario.payload,
    });

    expect(resposta.statusCode).toBe(503);
    expect(resposta.json()).toMatchObject({ sucesso: false, status: "NAO_ENVIADO" });
    expect(resposta.json().erro).toMatch(/Resolve.*configurado/i);
    expect(cenario.despacho).not.toHaveBeenCalled();
  });

  it("retorna 502 e conserva falha do provider sem inventar wamid", async () => {
    const cenario = await montarCenario({
      despacho: async () => ({ ok: false as const, erro: "WAHA recusou o envio de teste" }),
    });
    const resposta = await cenario.app.inject({
      method: "POST",
      url: URL_LEMBRETE,
      headers: { authorization: "Bearer atender" },
      payload: cenario.payload,
    });

    expect(resposta.statusCode).toBe(502);
    expect(resposta.json()).toMatchObject({ sucesso: false, status: "NAO_ENVIADO" });
    expect(resposta.json().erro).toContain("WAHA recusou");
    expect(resposta.json().envioId).toBeUndefined();
    expect((await cenario.servico.listarEnvios(TENANT))[0]).toMatchObject({
      estado: "falhou",
      wamid: null,
      resultadoIncerto: false,
    });
  });

  it("trata timeout como resultado incerto e impede um falso sucesso", async () => {
    const cenario = await montarCenario({
      despacho: async () => {
        throw new Error("timeout do provider de teste");
      },
    });
    const resposta = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer atender" },
      payload: cenario.payload,
    });

    expect(resposta.statusCode).toBe(502);
    expect(resposta.json().erro).toMatch(/não reenvie sem conciliar/i);
    expect((await cenario.servico.listarEnvios(TENANT))[0]).toMatchObject({
      estado: "falhou",
      wamid: null,
      resultadoIncerto: true,
    });
  });

  it.each([
    ["telefone inválido", { telefone: "123" }, /telefone.*DDD.*DDI/i],
    ["data com calendário inválido", { dataAgendada: "2026-02-30" }, /dataAgendada.*válida/i],
    ["data em formato inválido", { dataAgendada: "01/12/2026" }, /dataAgendada.*AAAA-MM-DD/i],
  ])("valida %s antes de consultar ou chamar o provider", async (_descricao, alteracao, erroEsperado) => {
    const cenario = await montarCenario();
    const resposta = await cenario.app.inject({
      method: "POST",
      url: URL_CONFIRMAR,
      headers: { authorization: "Bearer atender" },
      payload: { ...cenario.payload, ...alteracao },
    });

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json().erro).toMatch(erroEsperado);
    expect(cenario.despacho).not.toHaveBeenCalled();
    expect(await cenario.servico.listarEnvios(TENANT)).toHaveLength(0);
  });
});
