import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { criarPonteResolveCliente360 } from "./resolve-cliente360.ts";
import { registrarLocacaoResolve } from "./resolve-locacao.ts";
import { ServicoResolve } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO = "22222222-2222-4222-8222-222222222222";
const PESSOA = "33333333-3333-4333-8333-333333333333";

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const site = async (chave: string) =>
    chave === "guimaraes"
      ? { tenantId: TENANT, empresaId: "emp-resolve" }
      : chave === "outra"
        ? { tenantId: OUTRO, empresaId: "emp-b" }
        : null;
  const identificar = vi.fn(async () => ({ pessoaId: PESSOA, registroId: "r1", eventos: [] }));
  const rastrear = vi.fn(async () => ({ eventoId: "e1", duplicado: false }));
  const publicar = vi.fn(async () => ({}) as never);
  const servico = new ServicoResolve({
    repositorio,
    resolverSite: site,
    sessao: async () => null,
    vincularCliente360: criarPonteResolveCliente360({
      pessoas: { identificar, rastrear } as never,
      eventos: { publicar },
    }),
  });
  registrarLocacaoResolve(app, {
    servico,
    siteResolve: "guimaraes",
    site,
    sessao: async (cab) =>
      cab === "Bearer locacao"
        ? {
            tenantId: TENANT,
            usuarioId: "u-loc",
            permissoes: ["imobiliaria.lead.gravar"],
            site: "guimaraes",
            expiraEm: 0,
          }
        : cab === "Bearer outra"
          ? { tenantId: OUTRO, usuarioId: "u-b", permissoes: ["portal.gerenciar"], site: "outra", expiraEm: 0 }
          : cab === "Bearer leitor"
            ? { tenantId: TENANT, usuarioId: "u-l", permissoes: ["imoveis.ver"], site: "guimaraes", expiraEm: 0 }
            : null,
  });
  return { app, servico, identificar, rastrear, publicar };
}

const corpo = () => ({
  contratoLocacaoId: "LOC-TESTE-1",
  imovelCodigo: "AP-1",
  tipoVistoria: "saida",
  contato: { nome: fakerPT_BR.person.fullName(), telefone: "65900004321" },
  endereco: "Rua de Teste, 100",
  bairro: "Centro",
  consentimento: true,
  avarias: [
    { comodo: "Cozinha", item: "Torneira", descricao: "Gotejando", responsavel: "inquilino" },
    { comodo: "Sala", item: "Parede", descricao: "Furos sem reparo", responsavel: "inquilino" },
  ],
});

describe("Chamado da locação vira ordem gravada da Resolve", () => {
  it("401 sem sessão e 403 sem permissão", async () => {
    const { app } = await montar();
    const url = "/api/erp/resolve/imobiliaria/chamados-locacao";
    expect((await app.inject({ method: "POST", url, payload: corpo() })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "POST", url, headers: { authorization: "Bearer leitor" }, payload: corpo() }))
        .statusCode,
    ).toBe(403);
  });

  it("isolamento: sessão de outro tenant não abre ordem na Resolve", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/imobiliaria/chamados-locacao",
      headers: { authorization: "Bearer outra" },
      payload: corpo(),
    });
    expect(r.statusCode).toBe(403);
  });

  it("caminho feliz: grava a ordem (a orçar, sem preço inventado) e liga ao Cliente 360 pelo serviço", async () => {
    const { app, servico, identificar, rastrear, publicar } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/imobiliaria/chamados-locacao",
      headers: { authorization: "Bearer locacao" },
      payload: corpo(),
    });
    expect(r.statusCode).toBe(201);
    expect(r.json().ordem).toMatchObject({
      protocolo: "RES-2026-000001",
      estimativaCentavos: 0,
      aOrcar: true,
      ligadaAoCliente360: true,
    });
    const o = await servico.obter(TENANT, "emp-resolve", r.json().ordem.protocolo);
    expect(o).toMatchObject({
      origem: "imobiliaria",
      pessoaId: PESSOA,
      referencia: { tipo: "locacao", contratoId: "LOC-TESTE-1", imovelCodigo: "AP-1", responsavel: "inquilino" },
    });
    expect(identificar).toHaveBeenCalledWith(
      TENANT,
      expect.objectContaining({ sistema: "resolve", idExterno: o?.protocolo, empresaTipo: "outra" }),
      "integracao:resolve",
      true,
    );
    expect(rastrear).toHaveBeenCalledWith(TENANT, expect.objectContaining({ chave: `resolve:${o?.protocolo}` }));
    // No barramento só vão identificadores.
    const evento = publicar.mock.calls.find((c) => (c as unknown[])[0] === "resolve.ordem.registrada") as unknown[];
    expect(evento[2]).toEqual({
      protocolo: o?.protocolo,
      empresaId: "emp-resolve",
      pessoaId: PESSOA,
      origem: "imobiliaria",
    });
  });

  it("falha no Cliente 360 não impede a ordem", async () => {
    const { app, identificar } = await montar();
    identificar.mockRejectedValueOnce(new Error("fora do ar"));
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/imobiliaria/chamados-locacao",
      headers: { authorization: "Bearer locacao" },
      payload: corpo(),
    });
    expect(r.statusCode).toBe(201);
    expect(r.json().ordem.ligadaAoCliente360).toBe(false);
  });
});
