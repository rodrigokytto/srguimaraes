import { RegistrosMemoria } from "@plataforma/db";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPortal } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-0000000000c1";
const empresaA = "00000000-0000-4000-8000-0000000000d1";
const empresaB = "00000000-0000-4000-8000-0000000000d2";
const cab = (h: string) => ({ "x-portal-request": "1", authorization: h });

async function montar(repositorio = new RegistrosMemoria()) {
  const app = Fastify();
  await registrarPortal(app, {
    portal: new ServicoPortal(repositorio, false),
    producao: true,
    habilitado: () => true,
    resolverSite: async (s) =>
      s === "site-a"
        ? { tenantId: tenant, empresaId: empresaA, chave: "site-a" }
        : s === "site-b"
          ? { tenantId: tenant, empresaId: empresaB, chave: "site-b" }
          : null,
    sessaoEquipe: async (h) =>
      h === "Bearer a" || h === "Bearer b"
        ? {
            tenantId: tenant,
            usuarioId: "usuario-teste",
            site: h === "Bearer a" ? "site-a" : "site-b",
            permissoes: ["portal.gerenciar", "portal.financeiro"],
            expiraEm: Date.now() + 3600000,
          }
        : null,
  });
  return app;
}

describe("sem dados de exemplo no caminho de produção", () => {
  it("servidor novo sem dados devolve listas vazias de boletos, propostas Corban, campanhas, visitas e clientes", async () => {
    const app = await montar();
    try {
      const boletos = await app.inject({ url: "/api/gestao-portal/boletos/listar", headers: cab("Bearer a") });
      expect(boletos.json()).toEqual({ total: 0, boletos: [], totalCentavos: 0 });
      const corban = await app.inject({ url: "/api/gestao-portal/corban/propostas", headers: cab("Bearer a") });
      expect(corban.statusCode).toBe(200);
      expect(corban.json()).toMatchObject({ total: 0, propostas: [] });
      const campanhas = await app.inject({ url: "/api/gestao-portal/atendimento/campanhas", headers: cab("Bearer a") });
      expect(campanhas.json()).toEqual({ ok: true, campanhas: [] });
      const visitas = await app.inject({ url: "/api/gestao-portal/atendimento/visitas", headers: cab("Bearer a") });
      expect(visitas.json()).toEqual({ ok: true, visitas: [] });
      const clientes = await app.inject({ url: "/api/gestao-portal/corban/buscar-clientes", headers: cab("Bearer a") });
      expect(clientes.json()).toMatchObject({ total: 0, clientes: [] });
    } finally {
      await app.close();
    }
  });

  it("não monta boleto, linha digitável nem Pix localmente", async () => {
    const repositorio = new RegistrosMemoria();
    const app = await montar(repositorio);
    try {
      const r = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/boletos/emitir",
        headers: cab("Bearer a"),
        payload: {
          codigoBanco: "104",
          numeroDocumento: "DOC-TESTE",
          nossoNumero: "00000000001",
          dataVencimento: "2026-12-31",
          valorCentavos: 10000,
          tipoCobranca: "sinal_reserva",
          beneficiario: {
            nome: "Empresa sintética",
            cnpj: "",
            endereco: "",
            agencia: "0001",
            conta: "1",
            carteira: "1",
          },
          pagador: { nome: "Pagador sintético", cpfCnpj: "", endereco: "", cidade: "", uf: "MT", cep: "" },
        },
      });
      expect(r.statusCode).toBe(503);
      expect(r.body).not.toMatch(/linhaDigitavel|pixCopiaECola|codigoBarras/);
      expect(r.json().erro).toMatch(/Asaas/);
      const gravados = await repositorio.transacao(tenant, (tx) => tx.listar("boleto_febraban"));
      expect(gravados).toHaveLength(0);
      const remessa = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/boletos/cnab/remessa",
        headers: cab("Bearer a"),
      });
      expect(remessa.statusCode).toBe(409);
    } finally {
      await app.close();
    }
  });

  it("boletos e visitas gravados ficam na empresa que gravou", async () => {
    const repositorio = new RegistrosMemoria();
    await repositorio.transacao(tenant, (tx) =>
      tx.salvar("boleto_febraban", `${empresaA}:BOL-SINTETICO`, empresaA, {
        id: "BOL-SINTETICO",
        nossoNumero: "00000000009",
        valorCentavos: 12345,
        dataEmissao: "2026-11-01",
        status: "registrado",
      }),
    );
    const app = await montar(repositorio);
    try {
      expect(
        (await app.inject({ url: "/api/gestao-portal/boletos/listar", headers: cab("Bearer a") })).json().total,
      ).toBe(1);
      expect(
        (await app.inject({ url: "/api/gestao-portal/boletos/listar", headers: cab("Bearer b") })).json().total,
      ).toBe(0);
      const liquidarOutra = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/boletos/BOL-SINTETICO/liquidar",
        headers: cab("Bearer b"),
      });
      expect(liquidarOutra.statusCode).toBe(404);

      const visita = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/visitas/agendar",
        headers: cab("Bearer a"),
        payload: {
          clienteNome: "Cliente sintético",
          clienteTelefone: "65900000000",
          imovelCodigo: "IM-TESTE",
          dataHora: "2026-12-01T10:00",
        },
      });
      expect(visita.statusCode).toBe(200);
      expect(visita.json().visita.status).toBe("solicitada");
      expect(
        (await app.inject({ url: "/api/gestao-portal/atendimento/visitas", headers: cab("Bearer b") })).json().visitas,
      ).toHaveLength(0);
      // Sem os dados do cliente, não agenda com valores inventados.
      const incompleta = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/visitas/agendar",
        headers: cab("Bearer a"),
        payload: {},
      });
      expect(incompleta.statusCode).toBe(400);
    } finally {
      await app.close();
    }
  });

  it("campanha não finge disparo e mesa Corban exige sessão e proponente", async () => {
    const app = await montar();
    try {
      const campanha = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/campanhas/disparar",
        headers: cab("Bearer a"),
        payload: { titulo: "Campanha sintética" },
      });
      expect(campanha.statusCode).toBe(501);
      const semSessao = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/encaminhar-mesa-credito",
        headers: { "x-portal-request": "1" },
        payload: {},
      });
      expect(semSessao.statusCode).toBe(401);
      const semProponente = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/encaminhar-mesa-credito",
        headers: cab("Bearer a"),
        payload: { valorImovel: 300000 },
      });
      expect(semProponente.statusCode).toBe(400);
    } finally {
      await app.close();
    }
  });
});
