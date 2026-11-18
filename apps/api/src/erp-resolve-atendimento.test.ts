import { RegistrosMemoria } from "@plataforma/db";
import { type Canal, ServicoCanais } from "@plataforma/mod-canais";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registrarErpProtegido } from "./erp-rotas.ts";

const TENANT = "00000000-0000-4000-8000-000000000101";
const OUTRO_TENANT = "00000000-0000-4000-8000-000000000102";
const EMPRESA_RESOLVE = "00000000-0000-4000-8000-000000000111";
const EMPRESA_OUTRA = "00000000-0000-4000-8000-000000000112";
const TELEFONE = "5565000000001";
const TELEFONE_OUTRO = "5565000000002";

type Despacho = (
  tenantId: string,
  empresaId: string,
  telefone: string,
  texto: string,
) => Promise<{ ok: true; wamid: string } | { ok: false; erro: string; incerto?: boolean }>;

type OpcoesCenario = {
  provider?: Despacho;
  iaConfigurada?: boolean;
  canalBotAtivo?: boolean;
  receber?: boolean;
  telefone?: string;
  responsavelId?: string | null;
};

const sucesso: Despacho = async () => ({ ok: true, wamid: "wamid-atendimento-real-001" });

async function montarCenario(opcoes: OpcoesCenario = {}) {
  const agora = () => new Date("2026-11-18T16:00:00.000Z");
  const servico = new ServicoCanais(new RegistrosMemoria(), agora);
  const canal: Canal = await servico.salvarCanal(TENANT, "teste", {
    empresaId: EMPRESA_RESOLVE,
    empresaTipo: "construtora",
    empresaNome: "Resolve Casa Nova",
    nome: "WhatsApp Resolve",
    phoneNumberId: "650000000101",
    numeroExibicao: "+55 65 0000-0101",
    tokenRef: "WHATSAPP_TOKEN_RESOLVE_TESTE",
    botAtivo: opcoes.canalBotAtivo ?? false,
    ativo: true,
    siteChave: "resolve",
  });
  const provider = vi.fn<Despacho>(opcoes.provider ?? sucesso);
  const sessoes = new Map([
    [
      "Bearer atender",
      { tenantId: TENANT, usuarioId: "usuario-atendimento", permissoes: ["canais.ler", "canais.atender"] },
    ],
    ["Bearer leitura", { tenantId: TENANT, usuarioId: "usuario-leitura", permissoes: ["canais.ler"] }],
    [
      "Bearer supervisor",
      {
        tenantId: TENANT,
        usuarioId: "usuario-supervisor",
        permissoes: ["canais.ler", "canais.atender", "canais.supervisionar"],
      },
    ],
    ["Bearer sem-tenant", { usuarioId: "usuario-atendimento", permissoes: ["canais.ler", "canais.atender"] }],
    [
      "Bearer outro-tenant",
      { tenantId: OUTRO_TENANT, usuarioId: "usuario-outro", permissoes: ["canais.ler", "canais.atender"] },
    ],
  ]);
  const app = Fastify();
  await registrarErpProtegido(app, async (autorizacao) => sessoes.get(autorizacao ?? "") ?? null, {
    canais: { servico, central: { iaConfigurada: opcoes.iaConfigurada ?? false } },
    avisosEquipe: { enviarWhatsAppCliente: provider },
  });
  await app.ready();

  const telefone = opcoes.telefone ?? TELEFONE;
  let conversa: Awaited<ReturnType<ServicoCanais["criarContato"]>>["conversa"] | undefined;
  if (opcoes.receber ?? true) {
    const recebido = await servico.receber(
      TENANT,
      canal,
      {
        phoneNumberId: canal.phoneNumberId,
        wamid: "wamid-entrada-atendimento-001",
        waId: telefone,
        nomePerfil: "Cliente de Teste",
        em: "2026-10-01T12:00:00.000Z",
        tipo: "texto",
        texto: "Olá, preciso de atendimento.",
        midiaId: null,
      },
      { estadoInicial: "na_fila", pessoaId: null, sensivel: null },
    );
    conversa = recebido.conversa;
    if (opcoes.responsavelId !== undefined) {
      conversa = await servico.alterar(TENANT, conversa.id, "bootstrap", "assumida", (c) => {
        c.responsavelId = opcoes.responsavelId ?? null;
        c.estado = opcoes.responsavelId ? "em_atendimento" : "na_fila";
        c.motivoFila = null;
      });
    }
  }

  return { app, servico, canal, conversa, provider };
}

describe("bridge protegido de atendimento Resolve", () => {
  it("exige autenticação, permissão de leitura/escrita e tenant sem vazar a conversa", async () => {
    const cenario = await montarCenario();
    const id = cenario.conversa!.id;

    expect(
      (await cenario.app.inject({ method: "GET", url: "/api/erp/resolve/atendimento/conversas" })).statusCode,
    ).toBe(401);
    expect(
      (
        await cenario.app.inject({
          method: "POST",
          url: `/api/erp/resolve/atendimento/conversas/${id}/enviar`,
          headers: { authorization: "Bearer leitura" },
          payload: { texto: "Resposta sem permissão" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await cenario.app.inject({
          method: "GET",
          url: "/api/erp/resolve/atendimento/conversas",
          headers: { authorization: "Bearer sem-tenant" },
        })
      ).statusCode,
    ).toBe(403);

    const outroTenant = await cenario.app.inject({
      method: "GET",
      url: `/api/erp/resolve/atendimento/conversas/${id}`,
      headers: { authorization: "Bearer outro-tenant" },
    });
    expect(outroTenant.statusCode).toBe(503);
    expect(outroTenant.json().erro).not.toContain(id);
  });

  it("isola canal Resolve explícito de canal Casa Nova no mesmo tenant", async () => {
    const cenario = await montarCenario();
    const canalCasaNova = await cenario.servico.salvarCanal(TENANT, "teste", {
      empresaId: EMPRESA_OUTRA,
      empresaTipo: "construtora",
      empresaNome: "Casa Nova",
      nome: "WhatsApp Oficial",
      phoneNumberId: "650000000102",
      numeroExibicao: "+55 65 0000-0102",
      tokenRef: "WHATSAPP_TOKEN_CASA_NOVA_TESTE",
      botAtivo: false,
      ativo: true,
      siteChave: "casanova",
    });
    const outro = await cenario.servico.receber(
      TENANT,
      canalCasaNova,
      {
        phoneNumberId: canalCasaNova.phoneNumberId,
        wamid: "wamid-entrada-casanova-001",
        waId: TELEFONE_OUTRO,
        nomePerfil: "Outro Cliente",
        em: "2026-11-18T12:00:00.000Z",
        tipo: "texto",
        texto: "Mensagem de outro canal.",
        midiaId: null,
      },
      { estadoInicial: "na_fila", pessoaId: null, sensivel: null },
    );

    const lista = await cenario.app.inject({
      method: "GET",
      url: "/api/erp/resolve/atendimento/conversas",
      headers: { authorization: "Bearer atender" },
    });
    expect(lista.statusCode).toBe(200);
    expect(lista.json().conversas.map((item: { id: string }) => item.id)).toEqual([cenario.conversa!.id]);

    const foraDoEscopo = await cenario.app.inject({
      method: "GET",
      url: `/api/erp/resolve/atendimento/conversas/${outro.conversa.id}`,
      headers: { authorization: "Bearer atender" },
    });
    expect(foraDoEscopo.statusCode).toBe(404);

    const resolverForaDoEscopo = await cenario.app.inject({
      method: "POST",
      url: "/api/erp/resolve/atendimento/resolver",
      headers: { authorization: "Bearer atender" },
      payload: { telefone: TELEFONE_OUTRO },
    });
    expect(resolverForaDoEscopo.statusCode).toBe(404);
  });

  it("prioriza conversas Resolve abertas e só usa histórico encerrado quando não há aberta", async () => {
    const cenario = await montarCenario();
    const segundoCanal = await cenario.servico.salvarCanal(TENANT, "teste", {
      empresaId: EMPRESA_OUTRA,
      empresaTipo: "construtora",
      empresaNome: "Resolve Outra Operação",
      nome: "WhatsApp Resolve Secundário",
      phoneNumberId: "650000000103",
      numeroExibicao: "+55 65 0000-0103",
      tokenRef: "WHATSAPP_TOKEN_RESOLVE_OUTRO_TESTE",
      botAtivo: false,
      ativo: true,
      siteChave: "resolve-outro",
    });
    const segundaAberta = await cenario.servico.receber(
      TENANT,
      segundoCanal,
      {
        phoneNumberId: segundoCanal.phoneNumberId,
        wamid: "wamid-entrada-resolve-secundario-001",
        waId: TELEFONE,
        nomePerfil: "Cliente em dois canais",
        em: "2026-11-18T12:01:00.000Z",
        tipo: "texto",
        texto: "Também preciso de atendimento.",
        midiaId: null,
      },
      { estadoInicial: "na_fila", pessoaId: null, sensivel: null },
    );

    const ambiguo = await cenario.app.inject({
      method: "POST",
      url: "/api/erp/resolve/atendimento/resolver",
      headers: { authorization: "Bearer atender" },
      payload: { telefone: TELEFONE },
    });
    expect(ambiguo.statusCode).toBe(409);
    expect(ambiguo.json().erro).toMatch(/mais de uma.*aberta/i);

    await cenario.servico.alterar(TENANT, cenario.conversa!.id, "teste", "encerrada", (c) => {
      c.estado = "encerrada";
    });
    await cenario.servico.alterar(TENANT, segundaAberta.conversa.id, "teste", "encerrada", (c) => {
      c.estado = "encerrada";
    });
    const historico = await cenario.app.inject({
      method: "POST",
      url: "/api/erp/resolve/atendimento/resolver",
      headers: { authorization: "Bearer atender" },
      payload: { telefone: TELEFONE },
    });
    expect(historico.statusCode).toBe(200);
    expect([cenario.conversa!.id, segundaAberta.conversa.id]).toContain(historico.json().conversaId);
    expect(await cenario.servico.listarEnvios(TENANT)).toHaveLength(0);
  });

  it("abre, registra leitura, assume e encerra persistindo histórico e assunto", async () => {
    const cenario = await montarCenario();
    const id = cenario.conversa!.id;

    const abrir = await cenario.app.inject({
      method: "GET",
      url: `/api/erp/resolve/atendimento/conversas/${id}`,
      headers: { authorization: "Bearer atender" },
    });
    expect(abrir.statusCode).toBe(200);
    expect(abrir.json().conversa.naoLidas).toBe(0);
    expect(abrir.json().mensagens).toHaveLength(1);
    expect(await cenario.servico.leituras(TENANT, id)).toHaveLength(1);

    const assumir = await cenario.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${id}/assumir`,
      headers: { authorization: "Bearer atender" },
    });
    expect(assumir.statusCode).toBe(200);

    const encerrar = await cenario.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${id}/encerrar`,
      headers: { authorization: "Bearer atender" },
    });
    expect(encerrar.statusCode).toBe(200);
    expect(encerrar.json().conversa.status).toBe("encerrado");

    const persistida = await cenario.servico.conversa(TENANT, id);
    expect(persistida).toMatchObject({ estado: "encerrada", responsavelId: "usuario-atendimento" });
    expect(persistida?.encerradaEm).toEqual(expect.any(String));
    expect(persistida?.historico.map((item) => item.acao)).toEqual(["aberta", "assumida", "encerrada"]);
  });

  it("impede agir em conversa de outro responsável sem supervisão", async () => {
    const cenario = await montarCenario({ responsavelId: "usuario-outro" });
    const id = cenario.conversa!.id;

    for (const [url, payload] of [
      [`/api/erp/resolve/atendimento/conversas/${id}/assumir`, undefined],
      [`/api/erp/resolve/atendimento/conversas/${id}/devolver`, undefined],
      [`/api/erp/resolve/atendimento/conversas/${id}/encerrar`, undefined],
      [`/api/erp/resolve/atendimento/conversas/${id}/enviar`, { texto: "Não autorizado" }],
    ] as const) {
      const resposta = await cenario.app.inject({
        method: "POST",
        url,
        headers: { authorization: "Bearer atender" },
        ...(payload ? { payload } : {}),
      });
      expect(resposta.statusCode).toBe(403);
      expect(resposta.json().erro).toMatch(/outro responsável/i);
    }
    expect(cenario.provider).not.toHaveBeenCalled();

    const supervisor = await cenario.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${id}/enviar`,
      headers: { authorization: "Bearer supervisor" },
      payload: { texto: "Resposta supervisionada", chave: "chave-supervisao-001" },
    });
    expect(supervisor.statusCode).toBe(200);
  });

  it("devolve ao bot somente com configuração real e persiste o modo", async () => {
    const semBot = await montarCenario({
      canalBotAtivo: true,
      iaConfigurada: false,
      responsavelId: "usuario-atendimento",
    });
    const semBotResposta = await semBot.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${semBot.conversa!.id}/devolver`,
      headers: { authorization: "Bearer atender" },
    });
    expect(semBotResposta.statusCode).toBe(503);
    expect(semBotResposta.json().erro).toMatch(/bot real.*configurado/i);
    expect((await semBot.servico.conversa(TENANT, semBot.conversa!.id))?.estado).toBe("em_atendimento");

    const comBot = await montarCenario({
      canalBotAtivo: true,
      iaConfigurada: true,
      responsavelId: "usuario-atendimento",
    });
    const resposta = await comBot.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${comBot.conversa!.id}/devolver`,
      headers: { authorization: "Bearer atender" },
    });
    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toMatchObject({ ok: true, modo: "bot", conversa: { estado: "bot", responsavelId: null } });
    expect((await comBot.servico.conversa(TENANT, comBot.conversa!.id))?.historico.at(-1)?.acao).toBe("devolvida_bot");
  });

  it("envia texto fora da janela WAHA, grava histórico, faz replay sem novo disparo e reflete entregue/lido", async () => {
    const cenario = await montarCenario();
    const id = cenario.conversa!.id;
    const payload = { texto: "Resposta fora da janela permitida pelo WAHA", chave: "chave-replay-atendimento-001" };

    const primeira = await cenario.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${id}/enviar`,
      headers: { authorization: "Bearer atender" },
      payload,
    });
    expect(primeira.statusCode).toBe(200);
    expect(primeira.json()).toMatchObject({
      sucesso: true,
      status: "ENVIADO",
      statusProvedor: "accepted",
      envioId: "wamid-atendimento-real-001",
      conversaId: id,
    });
    expect(typeof primeira.json().envioId).toBe("string");
    expect(cenario.provider).toHaveBeenCalledTimes(1);

    const segunda = await cenario.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${id}/enviar`,
      headers: { authorization: "Bearer atender" },
      payload,
    });
    expect(segunda.statusCode).toBe(200);
    expect(segunda.json().registroEnvioId).toBe(primeira.json().registroEnvioId);
    expect(cenario.provider).toHaveBeenCalledTimes(1);

    await cenario.servico.registrarStatus(TENANT, {
      phoneNumberId: cenario.canal.phoneNumberId,
      wamid: "wamid-atendimento-real-001",
      status: "delivered",
      em: "2026-11-18T16:01:00.000Z",
      erro: null,
    });
    const entregue = await cenario.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${id}/enviar`,
      headers: { authorization: "Bearer atender" },
      payload,
    });
    expect(entregue.statusCode).toBe(200);
    expect(entregue.json().statusProvedor).toBe("delivered");

    await cenario.servico.registrarStatus(TENANT, {
      phoneNumberId: cenario.canal.phoneNumberId,
      wamid: "wamid-atendimento-real-001",
      status: "read",
      em: "2026-11-18T16:02:00.000Z",
      erro: null,
    });
    const lido = await cenario.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${id}/enviar`,
      headers: { authorization: "Bearer atender" },
      payload,
    });
    expect(lido.statusCode).toBe(200);
    expect(lido.json()).toMatchObject({ sucesso: true, statusProvedor: "read", envioId: "wamid-atendimento-real-001" });
    expect(cenario.provider).toHaveBeenCalledTimes(1);

    const lista = await cenario.app.inject({
      method: "GET",
      url: "/api/erp/resolve/atendimento/conversas",
      headers: { authorization: "Bearer atender" },
    });
    expect(lista.statusCode).toBe(200);
    expect(lista.json().conversas[0].mensagens.at(-1)).toMatchObject({
      remetente: "equipe",
      statusEnvio: "lido",
      resultadoIncerto: false,
    });
    const detalhe = await cenario.app.inject({
      method: "GET",
      url: `/api/erp/resolve/atendimento/conversas/${id}`,
      headers: { authorization: "Bearer atender" },
    });
    expect(detalhe.json().mensagens.at(-1)).toMatchObject({ statusEnvio: "lido", resultadoIncerto: false });

    const envios = await cenario.servico.listarEnvios(TENANT);
    expect(envios).toHaveLength(1);
    expect(envios[0]).toMatchObject({ estado: "lido", wamid: "wamid-atendimento-real-001" });
    expect((await cenario.servico.mensagens(TENANT, id)).filter((item) => item.direcao === "saida")).toHaveLength(1);
  });

  it("preserva falha do provider e resultado incerto sem inventar wamid", async () => {
    const falha = await montarCenario({ provider: async () => ({ ok: false, erro: "WAHA recusou o envio de teste" }) });
    const respostaFalha = await falha.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${falha.conversa!.id}/enviar`,
      headers: { authorization: "Bearer atender" },
      payload: { texto: "Mensagem recusada", chave: "chave-falha-atendimento-001" },
    });
    expect(respostaFalha.statusCode).toBe(502);
    expect(respostaFalha.json()).toMatchObject({ sucesso: false, status: "NAO_ENVIADO" });
    expect(respostaFalha.json().envioId).toBeUndefined();
    expect(await falha.servico.listarEnvios(TENANT)).toMatchObject([
      { estado: "falhou", wamid: null, resultadoIncerto: false },
    ]);
    const falhaDetalhe = await falha.app.inject({
      method: "GET",
      url: `/api/erp/resolve/atendimento/conversas/${falha.conversa!.id}`,
      headers: { authorization: "Bearer atender" },
    });
    expect(falhaDetalhe.json().mensagens.at(-1)).toMatchObject({ statusEnvio: "falhou", resultadoIncerto: false });

    const incerto = await montarCenario({
      provider: async () => {
        throw new Error("provider-secret-key-and-db-detail");
      },
    });
    const respostaIncerta = await incerto.app.inject({
      method: "POST",
      url: `/api/erp/resolve/atendimento/conversas/${incerto.conversa!.id}/enviar`,
      headers: { authorization: "Bearer atender" },
      payload: { texto: "Mensagem incerta", chave: "chave-incerta-atendimento-001" },
    });
    expect(respostaIncerta.statusCode).toBe(502);
    expect(respostaIncerta.json().erro).toMatch(/não reenvie sem conciliar/i);
    expect(respostaIncerta.json().erro).not.toContain("provider-secret");
    expect(await incerto.servico.listarEnvios(TENANT)).toMatchObject([
      { estado: "falhou", wamid: null, resultadoIncerto: true },
    ]);
  });

  it("não expõe detalhe de erro interno desconhecido e responde 503 genérico", async () => {
    const cenario = await montarCenario();
    const spy = vi.spyOn(cenario.servico, "conversa").mockRejectedValue(new Error("database-password-provider-key"));
    const resposta = await cenario.app.inject({
      method: "GET",
      url: `/api/erp/resolve/atendimento/conversas/${cenario.conversa!.id}`,
      headers: { authorization: "Bearer atender" },
    });
    expect(resposta.statusCode).toBe(503);
    expect(resposta.json().erro).toBe("Não foi possível concluir a operação de atendimento.");
    expect(resposta.json().erro).not.toContain("database-password");
    spy.mockRestore();
  });

  it("inicia primeiro contato sem fabricar inbound e exige responsável antes de enviar contato existente", async () => {
    const primeiro = await montarCenario({ receber: false });
    const inicio = await primeiro.app.inject({
      method: "POST",
      url: "/api/erp/resolve/atendimento/iniciar",
      headers: { authorization: "Bearer atender" },
      payload: {
        telefone: "+55 (65) 00000-0001",
        nome: "Novo Cliente",
        texto: "Olá, retorno da equipe.",
        chave: "chave-primeiro-contato-001",
      },
    });
    expect(inicio.statusCode).toBe(200);
    expect(inicio.json()).toMatchObject({ sucesso: true, novo: true, envioId: "wamid-atendimento-real-001" });
    const criada = await primeiro.servico.conversa(TENANT, inicio.json().conversa.id);
    expect(criada?.ultimaEntradaEm).toBeNull();
    expect(await primeiro.servico.mensagens(TENANT, criada!.id)).toHaveLength(1);
    expect((await primeiro.servico.mensagens(TENANT, criada!.id))[0]?.direcao).toBe("saida");

    const existente = await montarCenario({ receber: false });
    const contato = await existente.servico.criarContato(TENANT, existente.canal, {
      telefone: TELEFONE,
      nomePerfil: "Cliente Existente",
      estadoInicial: "em_atendimento",
      autor: "usuario-outro",
      responsavelId: "usuario-outro",
    });
    const bloqueado = await existente.app.inject({
      method: "POST",
      url: "/api/erp/resolve/atendimento/iniciar",
      headers: { authorization: "Bearer atender" },
      payload: {
        telefone: TELEFONE,
        nome: "Cliente Existente",
        texto: "Tentativa indevida",
        chave: "chave-existente-outro-responsavel-001",
      },
    });
    expect(bloqueado.statusCode).toBe(403);
    expect(bloqueado.json().erro).toMatch(/outro responsável/i);
    expect(existente.provider).not.toHaveBeenCalled();
    expect(await existente.servico.listarEnvios(TENANT)).toHaveLength(0);
    expect((await existente.servico.conversa(TENANT, contato.conversa.id))?.responsavelId).toBe("usuario-outro");
  });
});
