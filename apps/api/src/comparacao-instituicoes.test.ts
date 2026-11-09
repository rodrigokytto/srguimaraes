import { RegistrosMemoria } from "@plataforma/db";
import { bancosPadrao, criarModuloCredito } from "@plataforma/mod-credito";
import { modalidadesMercado } from "@plataforma/mod-integracoes";
import { MesaCredito, ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPortal } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000011";
async function preparar(falha = false, creditoAtivo = false) {
  const portal = new ServicoPortal(new RegistrosMemoria(), false),
    mesa = new MesaCredito(portal.repositorio, false);
  const e = { tenant, empresa, ator: "equipe-ficticia" };
  const c = await portal.convidar(e, {
    nome: "Cliente Fictício Comparação",
    login: "ficticio-comparacao",
    papel: "comprador",
  });
  const d = await mesa.criar(e, {
    clienteId: c.cliente.id,
    produto: "imobiliario",
    referencia: "Comparação fictícia",
    responsavel: "Equipe fictícia",
    prazo: "2026-12-20",
    valorBemCentavos: 30000000,
    entradaCentavos: 6000000,
    rendaCentavos: 1000000,
    compromissosCentavos: 100000,
    limiteComprometimento: 30,
  });
  let consultas = 0;
  const app = Fastify();
  const credito = criarModuloCredito({
    repositorio: portal.repositorio,
    bancos: bancosPadrao({ CREDITO_CAIXA_CREDENCIAL_REF: "referencia-interna-ficticia" }),
  });
  await registrarPortal(app, {
    portal,
    situacaoBancosCredito: credito.situacaoBancos,
    creditoIntegrado: {
      ativo: () => creditoAtivo,
      receber: async () => {
        throw Error("O diagnóstico não deve sincronizar dossiês.");
      },
      listar: async () => [],
      filaNativa: async () => [],
    },
    producao: false,
    habilitado: () => true,
    resolverSite: async (s) => (s === "casanova" ? { tenantId: tenant, empresaId: empresa, chave: s } : null),
    sessaoEquipe: async (h) =>
      h === "Bearer equipe" || h === "Bearer outro" || h === "Bearer atendimento"
        ? {
            tenantId: h === "Bearer outro" ? empresa : tenant,
            site: "casanova",
            usuarioId: "equipe-ficticia",
            permissoes: h === "Bearer atendimento" ? ["portal.gerenciar"] : ["portal.financeiro"],
            expiraEm: Date.now() + 10000,
          }
        : null,
    consultarMercado: async (modalidade) => {
      consultas++;
      if (falha) throw Error("Falha externa fictícia com detalhe privado");
      const fim = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      return {
        modalidade,
        descricao: modalidadesMercado[modalidade].nome,
        inicio: fim,
        fim,
        consultadaEm: new Date().toISOString(),
        fonte: "https://olinda.bcb.gov.br/",
        limiteConsulta: 500,
        aviso: "Teste",
        instituicoes: [
          {
            modalidade: "Referência fictícia",
            inicio: fim,
            fim,
            cnpjBase: "00000001",
            instituicao: "Banco fictício",
            taxaAnual: 10,
            taxaMensal: 0.8,
          },
        ],
      };
    },
  });
  return { app, mesa, d, e, consultas: () => consultas };
}
const headers = { authorization: "Bearer equipe", "x-portal-request": "1" };
const payload = {
  versao: 1,
  modalidade: "imobiliario_prefixado",
  prazoMeses: 360,
  sistema: "sac",
  instituicoes: ["00000001"],
};
describe("conexões de crédito na mesa do portal", () => {
  it("mostra o catálogo bloqueado sem o módulo nativo e preserva o acesso financeiro", async () => {
    const { app, consultas } = await preparar();
    try {
      const url = "/api/gestao-portal/credito/conexoes?site=casanova";
      expect((await app.inject({ url })).statusCode).toBe(401);
      expect((await app.inject({ url, headers: { authorization: "Bearer atendimento" } })).statusCode).toBe(403);
      expect((await app.inject({ url, headers: { authorization: "Bearer outro" } })).statusCode).toBe(404);
      const resposta = await app.inject({ url, headers });
      expect(resposta.statusCode).toBe(200);
      expect(resposta.headers["cache-control"]).toBe("no-store");
      const { bancos, moduloCreditoAtivo, consultadoEm } = resposta.json();
      expect(new Date(consultadoEm).toISOString()).toBe(consultadoEm);
      expect(moduloCreditoAtivo).toBe(false);
      expect(bancos).toHaveLength(8);
      expect(Object.keys(bancos[0]).sort()).toEqual(["codigo", "conectado", "estado", "nome"]);
      expect(bancos.every((b: { conectado: boolean }) => !b.conectado)).toBe(true);
      expect(bancos.map((b: { estado: string }) => b.estado)).toEqual(Array(8).fill("modulo_inativo"));
      expect(consultas()).toBe(0);
    } finally {
      await app.close();
    }
  });
  it("distingue configuração parcial e canal sem configuração sem revelar a referência", async () => {
    const { app, consultas } = await preparar(false, true);
    try {
      const resposta = await app.inject({ url: "/api/gestao-portal/credito/conexoes?site=casanova", headers });
      expect(resposta.statusCode).toBe(200);
      expect(resposta.json()).toMatchObject({
        moduloCreditoAtivo: true,
        bancos: expect.arrayContaining([
          { codigo: "caixa", nome: expect.any(String), conectado: false, estado: "adaptador_indisponivel" },
          { codigo: "bb", nome: expect.any(String), conectado: false, estado: "sem_configuracao" },
        ]),
      });
      expect(resposta.body).not.toContain("referencia-interna-ficticia");
      expect(consultas()).toBe(0);
    } finally {
      await app.close();
    }
  });
});
describe("comparação por instituição na mesa", () => {
  it("exige acesso, empresa e versão e calcula sem alterar nem enviar a bancos", async () => {
    const { app, mesa, d, e, consultas } = await preparar();
    const url = `/api/gestao-portal/credito/${d.id}/comparar-instituicoes?site=casanova`;
    expect((await app.inject({ method: "POST", url, headers: { "x-portal-request": "1" }, payload })).statusCode).toBe(
      401,
    );
    expect(
      (await app.inject({ method: "POST", url, headers: { ...headers, authorization: "Bearer outro" }, payload }))
        .statusCode,
    ).toBe(404);
    expect((await app.inject({ method: "POST", url, headers, payload: { ...payload, versao: 2 } })).statusCode).toBe(
      409,
    );
    expect((await app.inject({ method: "POST", url, headers, payload: { ...payload, taxaAnual: 1 } })).statusCode).toBe(
      400,
    );
    expect(consultas()).toBe(0);
    const r = await app.inject({ method: "POST", url, headers, payload });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ envioExterno: false, dossie: { id: d.id, versao: 1 } });
    expect(r.json().cenarios[0].aprovacaoBancaria).toBe(false);
    expect((await mesa.listar(e))[0]).toEqual(d);
    expect(consultas()).toBe(1);
    expect((await app.inject({ method: "POST", url, headers, payload })).statusCode).toBe(200);
    expect(consultas()).toBe(1);
    await app.close();
  });
  it("não cria taxa substituta ou vaza erro de fornecedor em indisponibilidade", async () => {
    const { app, d } = await preparar(true);
    const r = await app.inject({
      method: "POST",
      url: `/api/gestao-portal/credito/${d.id}/comparar-instituicoes?site=casanova`,
      headers,
      payload,
    });
    expect(r.statusCode).toBe(503);
    expect(r.body).not.toContain("detalhe privado");
    expect(r.json().cenarios).toBeUndefined();
    await app.close();
  });
});
