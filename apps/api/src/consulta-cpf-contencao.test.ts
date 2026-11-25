import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarConsultaCpf360Rotas } from "./consulta-cpf-360-rotas.ts";
import { registrarConsulta360Rotas } from "./consulta360-rotas.ts";

// Contenção de 25/11/2026: as rotas abaixo montavam no próprio código um dossiê de qualquer CPF (família, imóveis,
// veículos, certidões "nada consta"), algumas sem login. Consulta de CPF só pelo dossiê de crédito, com consentimento.
const CPF_TESTE = "52998224725"; // CPF de exemplo com dígitos válidos, usado em documentação; não é de cliente.

const servicoQueNaoPodeSerChamado = {
  consultar: async () => {
    throw new Error("o serviço de dossiê inventado não pode mais ser chamado");
  },
} as never;

describe("contenção da consulta de CPF inventada", () => {
  it("/api/consulta360 não monta dossiê, com ou sem login", async () => {
    const app = Fastify();
    registrarConsulta360Rotas(app, servicoQueNaoPodeSerChamado, {
      sessaoEquipe: async () => ({ usuarioId: "u1", tenantId: "t1", permissoes: ["*"] }),
    });
    const chamadas = [
      { method: "POST", url: "/api/consulta360/consultar", payload: { documentoOuNome: CPF_TESTE } },
      { method: "GET", url: `/api/consulta360/dossie/${CPF_TESTE}` },
      { method: "GET", url: `/api/consulta360/grafo/${CPF_TESTE}` },
      { method: "POST", url: "/api/consulta360/exportar/excel", payload: { documentoOuNome: CPF_TESTE } },
      { method: "POST", url: "/api/consulta360/exportar/pdf", payload: { documentoOuNome: CPF_TESTE } },
    ] as const;
    for (const c of chamadas) {
      const r = await app.inject({ ...c, headers: { authorization: "Bearer x" } });
      expect(r.statusCode, c.url).toBe(410);
      expect(r.payload).not.toContain(CPF_TESTE);
      expect(JSON.parse(r.payload).ondeConsultar).toContain("Análise de Crédito");
    }
  });

  it("/api/consulta360/saude não anuncia integrações que não existem", async () => {
    const app = Fastify();
    registrarConsulta360Rotas(app, servicoQueNaoPodeSerChamado);
    const r = await app.inject({ method: "GET", url: "/api/consulta360/saude" });
    expect(r.statusCode).toBe(200);
    const corpo = JSON.parse(r.payload);
    expect(corpo.consultaDesativada).toBe(true);
    expect(corpo).not.toHaveProperty("totalIntegracoesAtivas");
  });

  it("/api/cpf-360/consultar e o catálogo de fontes não devolvem dado nem fonte inventada", async () => {
    const app = Fastify();
    await registrarConsultaCpf360Rotas(app, { sessaoEquipe: async () => ({ usuarioId: "u1" }) });
    const consulta = await app.inject({
      method: "POST",
      url: "/api/cpf-360/consultar",
      headers: { authorization: "Bearer x" },
      payload: { cpf: CPF_TESTE, modo: "hibrido" },
    });
    expect(consulta.statusCode).toBe(410);
    expect(consulta.payload).not.toMatch(/NADA_CONSTA|CERTIDAO_NEGATIVA|GONÇALVES/i);

    const catalogo = await app.inject({ method: "GET", url: "/api/cpf-360/fontes-catalogo" });
    expect(catalogo.statusCode).toBe(410);
    expect(catalogo.payload).not.toContain("ONLINE_OPERACIONAL");
  });
});

describe("contenção no portal da equipe", () => {
  async function portalDeTeste() {
    const { RegistrosMemoria } = await import("@plataforma/db");
    const { ServicoPortal } = await import("@plataforma/mod-portal");
    const { registrarPortal } = await import("./portal.ts");
    const tenant = "00000000-0000-4000-8000-000000000001";
    const app = Fastify();
    await registrarPortal(app, {
      portal: new ServicoPortal(new RegistrosMemoria(), false),
      producao: false,
      habilitado: () => true,
      resolverSite: async (s: string) =>
        s === "casanova" ? { tenantId: tenant, empresaId: "00000000-0000-4000-8000-000000000011", chave: s } : null,
      sessaoEquipe: async (h?: string) =>
        h === "Bearer equipe"
          ? {
              tenantId: tenant,
              site: "casanova",
              usuarioId: "equipe-ficticia",
              permissoes: ["portal.financeiro"],
              expiraEm: Date.now() + 10000,
            }
          : null,
    } as never);
    return app;
  }
  const cabecalhos = { authorization: "Bearer equipe", "x-portal-request": "1" };

  it("créditos de birô: não recebe cartão, não aprova pagamento nem devolve score inventado", async () => {
    const app = await portalDeTeste();
    const compra = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/consulta-cpf/bureaus-pagos/comprar-cartao",
      headers: cabecalhos,
      payload: {
        planoId: "serasa-essencial",
        cartao: { numero: "4111111111111111", nomeTitular: "X", validade: "12/30", cvv: "123" },
      },
    });
    expect(compra.statusCode).toBe(410);
    expect(compra.payload).not.toMatch(/APROVADO|NSU/);
    const serasa = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/consulta-cpf/bureaus-pagos/consultar-serasa",
      headers: cabecalhos,
      payload: { cpf: CPF_TESTE },
    });
    expect(serasa.statusCode).toBe(410);
    expect(serasa.payload).not.toMatch(/score/i);
    const saldo = await app.inject({ method: "GET", url: "/api/gestao-portal/consulta-cpf/bureaus-pagos/saldo" });
    expect(saldo.statusCode).toBe(410);
  });

  it("central de restrições: pede login e não devolve certidão montada", async () => {
    const app = await portalDeTeste();
    const semLogin = await app.inject({
      method: "GET",
      url: `/api/gestao-portal/restricoes/consultar?cpf=${CPF_TESTE}`,
    });
    expect(semLogin.statusCode).toBe(401);
    const logado = await app.inject({
      method: "GET",
      url: `/api/gestao-portal/restricoes/consultar?cpf=${CPF_TESTE}&site=casanova`,
      headers: cabecalhos,
    });
    expect(logado.statusCode).toBe(410);
    expect(logado.payload).not.toMatch(/NADA_CONSTA|CERTIDAO_NEGATIVA/);
  });
});
