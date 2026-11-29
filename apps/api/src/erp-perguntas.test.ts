import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { resolverSiteErp, sessoesErp } from "./erp-operacao-teste.ts";
import { calcularIndicadoresRazao, type DepsPerguntasErp, registrarPerguntasErp } from "./erp-perguntas.ts";
import type { LancamentoErp } from "./erp-razao.ts";

const lanc = (p: Partial<LancamentoErp>) =>
  ({ status: "pago", rateios: [], vencimento: "2026-11-10", dataPagamento: "2026-11-10", ...p }) as LancamentoErp;

const RAZAO_A: LancamentoErp[] = [
  lanc({ tipo: "receita", categoria: "Venda de mercadorias", valor: 1500 }),
  lanc({ tipo: "despesa", categoria: "Aluguel, água, energia e internet", valor: 400 }),
  lanc({ tipo: "despesa", categoria: "Marketing e anúncios", valor: 100 }),
  lanc({
    tipo: "receita",
    categoria: "Serviços prestados",
    valor: 250,
    status: "pendente",
    dataPagamento: null,
    vencimento: "2026-11-01",
  }),
  lanc({ tipo: "despesa", categoria: "Outras despesas", valor: 999, status: "cancelado" }),
];

async function montar(executarIa?: DepsPerguntasErp["executarIa"]) {
  const app = Fastify();
  await registrarPerguntasErp(app, {
    repositorio: new RegistrosMemoria(),
    resolverSite: resolverSiteErp,
    sessao: sessoesErp,
    agora: () => new Date("2026-11-29T15:00:00Z"),
    lancamentosRazao: async (_t, empresa) => (empresa === "emp-a" ? RAZAO_A : []),
    executarIa,
  });
  return app;
}

const h = { authorization: "Bearer leitor" };
const perguntar = (app: Awaited<ReturnType<typeof montar>>, pergunta: string, headers = h) =>
  app.inject({ method: "POST", url: "/api/admin/erp/ia/perguntar", headers, payload: { pergunta } });

describe("perguntas ao razão do ERP", () => {
  it("exige sessão e permissão", async () => {
    const app = await montar();
    expect(
      (await app.inject({ method: "POST", url: "/api/admin/erp/ia/perguntar", payload: { pergunta: "oi?" } }))
        .statusCode,
    ).toBe(401);
    expect((await perguntar(app, "Qual o resultado?", { authorization: "Bearer sem" })).statusCode).toBe(403);
  });

  it("sem IA, responde por regra com os números do razão", async () => {
    const app = await montar();
    const r = (await perguntar(app, "Como foi o mês?")).json();
    expect(r.origem).toBe("regra");
    expect(r.indicadores).toMatchObject({
      receitasPagasNoMes: 1500,
      despesasPagasNoMes: 500,
      resultadoCaixaNoMes: 1000,
      aReceberPendente: 250,
      quantidadeRecebimentosVencidos: 1,
    });
    expect(r.resposta).toContain("1.500,00");
    expect(r.avisos.join(" ")).toContain("IA não configurada");
  });

  it("aceita a resposta da IA que só cita números do razão", async () => {
    const executarIa = vi.fn(async () => ({
      texto: "O resultado de caixa de 2026-11 foi R$ 1.000,00 (R$ 1.500,00 menos R$ 500,00).",
    }));
    const app = await montar(executarIa);
    const r = (await perguntar(app, "Qual o resultado?")).json();
    expect(r.origem).toBe("ia");
    expect(executarIa).toHaveBeenCalledWith(expect.objectContaining({ empresaId: "emp-a", tarefa: "copiloto" }));
  });

  it("descarta a resposta da IA que cita número inexistente e cai para a regra", async () => {
    const app = await montar(async () => ({ texto: "Você vai faturar R$ 245.000,00 no trimestre." }));
    const r = (await perguntar(app, "Quanto vou faturar?")).json();
    expect(r.origem).toBe("regra");
    expect(r.avisos.join(" ")).toContain("245.000,00");
  });

  it("isola o razão por empresa", async () => {
    const app = await montar();
    const r = (await perguntar(app, "Como foi o mês?", { authorization: "Bearer outra" })).json();
    expect(r.indicadores.lancamentosConsiderados).toBe(0);
    expect(r.resposta).toContain("Não há lançamentos");
  });

  it("indicadores ignoram cancelados e separam vencidos", () => {
    const i = calcularIndicadoresRazao(RAZAO_A, "2026-11", "2026-11-29");
    expect(i.lancamentosConsiderados).toBe(4);
    expect(i.maioresDespesasDoMes[0]).toEqual({ categoria: "Aluguel, água, energia e internet", valor: 400 });
  });
});
