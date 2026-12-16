import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { ServicoRazao } from "./erp-razao.ts";
import { centroCustoDoProjeto, registrarTitulosProjetoRazao } from "./projeto-titulos-razon.ts";

const TENANT = "33333333-3333-4333-8333-333333333333";

const sessoes: Record<string, Sessao> = {
  "Bearer financeiro": {
    tenantId: TENANT,
    usuarioId: "u-fin",
    permissoes: ["financeiro.operar"],
    site: "a",
    expiraEm: 0,
  },
  "Bearer sem": { tenantId: TENANT, usuarioId: "u-s", permissoes: ["imoveis.ver"], site: "a", expiraEm: 0 },
};
const fin = { authorization: "Bearer financeiro" };

async function montar() {
  const app = Fastify();
  const dados = new RegistrosMemoria();
  const razao = new ServicoRazao({
    repositorio: dados,
    resolverSite: async () => ({ tenantId: TENANT, empresaId: "emp-a" }),
    sessao: async () => null,
    agora: () => new Date("2026-12-16T15:00:00Z"),
  });
  await registrarTitulosProjetoRazao(app, {
    sessao: async (cab) => (cab ? (sessoes[cab] ?? null) : null),
    resolverSite: async () => ({ tenantId: TENANT, empresaId: "emp-a" }),
    razao,
    agora: () => new Date("2026-12-16T15:00:00Z"),
  });
  return { app, razao };
}

const tituloPagar = (over: Record<string, unknown> = {}) => ({
  id: "cp-01",
  tipo: "pagar",
  descricao: "Medição 01 · Fundação",
  categoria: "Subempreiteiros & Mão de Obra",
  valor: 28540.98,
  vencimento: "2026-12-20",
  pago: false,
  contraparteNome: "Empreiteira Parecis",
  documentoRef: "DOC-01",
  ...over,
});

describe("títulos dos projetos no razão do ERP", () => {
  it("exige sessão e permissão financeira", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/construtora/projetos/p1/titulos-razon" })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          url: "/api/construtora/projetos/p1/titulos-razon",
          headers: { authorization: "Bearer sem" },
        })
      ).statusCode,
    ).toBe(403);
    const gravar = await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p1/titulos-razon/sincronizar",
      headers: { authorization: "Bearer sem" },
      payload: { titulos: [] },
    });
    expect(gravar.statusCode).toBe(403);
  });

  it("lança pagar e receber no centro de custo do projeto, sem duplicar na nova sincronização", async () => {
    const { app, razao } = await montar();
    const r1 = await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p1/titulos-razon/sincronizar",
      headers: fin,
      payload: {
        obraNome: "Casa 180",
        titulos: [
          tituloPagar(),
          {
            id: "cr-01",
            tipo: "receber",
            descricao: "Parcela 1 · financiamento",
            valor: 50000,
            vencimento: "2026-12-25",
            pago: false,
          },
        ],
      },
    });
    expect(r1.statusCode).toBe(200);
    const body1 = r1.json();
    expect(body1.sincronizados).toHaveLength(2);
    expect(body1.lancamentos).toHaveLength(2);
    expect(body1.lancamentos.map((l: { tituloId: string }) => l.tituloId).sort()).toEqual(["cp-01", "cr-01"]);

    const r2 = await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p1/titulos-razon/sincronizar",
      headers: fin,
      payload: { titulos: [tituloPagar({ valor: 30000, vencimento: "2026-12-28" })] },
    });
    const body2 = r2.json();
    expect(body2.lancamentos).toHaveLength(2);
    const despesa = body2.lancamentos.find((l: { tipo: string }) => l.tipo === "pagar");
    expect(despesa.valor).toBe(30000);
    expect(despesa.vencimento).toBe("2026-12-28");
    const centro = await razao.lancamentosDoCentro(TENANT, "emp-a", centroCustoDoProjeto("p1"));
    expect(centro.every((l) => l.origem === "projeto-obra" && l.origemId === "p1")).toBe(true);
  });

  it("baixa no painel deixa o título pago no razão e baixa no ERP reflete de volta", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p1/titulos-razon/sincronizar",
      headers: fin,
      payload: { titulos: [tituloPagar({ pago: true, dataPagamento: "2026-12-15", meioPagamento: "pix" })] },
    });
    const lanc = r.json().lancamentos[0];
    expect(lanc.status).toBe("pago");
    expect(lanc.dataPagamento).toBe("2026-12-15");
    expect(lanc.meioPagamento).toBe("pix");

    // Baixa estornada no ERP (pendente) e o painel reenvia o título ainda pendente: continua pendente.
    const r2 = await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p1/titulos-razon/sincronizar",
      headers: fin,
      payload: { titulos: [tituloPagar()] },
    });
    // Já pago no razão: não volta para pendente por um envio atrasado do painel.
    expect(r2.json().lancamentos[0].status).toBe("pago");
  });

  it("importa títulos lançados direto no ERP com o centro de custo do projeto e cancela excluídos", async () => {
    const { app, razao } = await montar();
    await razao.lancar(TENANT, "emp-a", {
      chave: "manual-teste-1",
      tipo: "despesa",
      categoria: "Materiais e insumos",
      descricao: "Nota fiscal cimento",
      valor: 1234.5,
      vencimento: "2026-12-30",
      status: "pendente",
      origem: "manual",
      origemId: "x",
      centroCustoId: centroCustoDoProjeto("p1"),
    });
    const r1 = await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p1/titulos-razon/sincronizar",
      headers: fin,
      payload: { titulos: [tituloPagar()] },
    });
    const b1 = r1.json();
    expect(b1.lancamentos.filter((l: { tituloId: string | null }) => !l.tituloId)).toHaveLength(1);

    const r2 = await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p1/titulos-razon/sincronizar",
      headers: fin,
      payload: { titulos: [], cancelados: ["cp-01"] },
    });
    const todos = await razao.lancamentos(TENANT, "emp-a");
    const cp = todos.find((l) => l.chave?.endsWith(":titulo:cp-01"));
    expect(cp?.status).toBe("cancelado");
    // O título do ERP continua intacto.
    expect(r2.json().lancamentos.filter((l: { tituloId: string | null }) => !l.tituloId)).toHaveLength(1);
  });

  it("GET lista o estado do razão do projeto", async () => {
    const { app } = await montar();
    await app.inject({
      method: "POST",
      url: "/api/construtora/projetos/p2/titulos-razon/sincronizar",
      headers: fin,
      payload: { titulos: [tituloPagar()] },
    });
    const g = await app.inject({ url: "/api/construtora/projetos/p2/titulos-razon", headers: fin });
    expect(g.statusCode).toBe(200);
    expect(g.json().centroCustoId).toBe(centroCustoDoProjeto("p2"));
    expect(g.json().lancamentos).toHaveLength(1);
  });
});
