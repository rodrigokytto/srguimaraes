/**
 * Perguntas ao razão do ERP pelo Cérebro da plataforma, só com os números calculados.
 *
 * Os indicadores do mês saem dos lançamentos gravados da empresa. Com IA configurada, o modelo responde a partir
 * APENAS desse JSON; se a resposta citar um número que não está nos indicadores, é descartada e vale a resposta
 * por regra (`origem: "regra"`). Sem IA, a resposta é sempre por regra. Mesmo padrão do "perguntar aos dados" da
 * imobiliária. Substitui o "IA Advisor" com saldo e projeções escritos à mão.
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarRotaErp, type DepsBaseErp, ErroOperacaoErp, PERMISSOES_OPERACAO } from "./erp-operacao-base.ts";
import type { LancamentoErp } from "./erp-razao.ts";

export interface DepsPerguntasErp extends DepsBaseErp {
  lancamentosRazao?: (tenant: string, empresa: string) => Promise<LancamentoErp[]>;
  /** Cérebro da plataforma. Sem ele, resposta por regra. */
  executarIa?: (p: {
    tenantId: string;
    empresaId: string;
    tarefa: string;
    prompt: string;
  }) => Promise<{ texto: string; bloqueado?: boolean }>;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

export interface IndicadoresRazao {
  mesAno: string;
  hoje: string;
  receitasPagasNoMes: number;
  despesasPagasNoMes: number;
  resultadoCaixaNoMes: number;
  aReceberPendente: number;
  aPagarPendente: number;
  recebimentosVencidos: number;
  quantidadeRecebimentosVencidos: number;
  pagamentosVencidos: number;
  quantidadePagamentosVencidos: number;
  maioresDespesasDoMes: Array<{ categoria: string; valor: number }>;
  maioresReceitasDoMes: Array<{ categoria: string; valor: number }>;
  lancamentosConsiderados: number;
}

export function calcularIndicadoresRazao(lancamentos: LancamentoErp[], mesAno: string, hoje: string): IndicadoresRazao {
  const ativos = lancamentos.filter((l) => l.status !== "cancelado");
  const pagosNoMes = ativos.filter((l) => l.status === "pago" && (l.dataPagamento ?? "").slice(0, 7) === mesAno);
  const soma = (l: LancamentoErp[]) => r2(l.reduce((s, x) => s + x.valor, 0));
  const pendentes = ativos.filter((l) => l.status === "pendente");
  const vencidos = pendentes.filter((l) => l.vencimento < hoje);
  const porCategoria = (tipo: "receita" | "despesa") => {
    const m = new Map<string, number>();
    for (const l of pagosNoMes.filter((x) => x.tipo === tipo)) m.set(l.categoria, (m.get(l.categoria) ?? 0) + l.valor);
    return [...m.entries()]
      .map(([categoria, valor]) => ({ categoria, valor: r2(valor) }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 3);
  };
  const receitas = soma(pagosNoMes.filter((l) => l.tipo === "receita"));
  const despesas = soma(pagosNoMes.filter((l) => l.tipo === "despesa"));
  const recVenc = vencidos.filter((l) => l.tipo === "receita");
  const pagVenc = vencidos.filter((l) => l.tipo === "despesa");
  return {
    mesAno,
    hoje,
    receitasPagasNoMes: receitas,
    despesasPagasNoMes: despesas,
    resultadoCaixaNoMes: r2(receitas - despesas),
    aReceberPendente: soma(pendentes.filter((l) => l.tipo === "receita")),
    aPagarPendente: soma(pendentes.filter((l) => l.tipo === "despesa")),
    recebimentosVencidos: soma(recVenc),
    quantidadeRecebimentosVencidos: recVenc.length,
    pagamentosVencidos: soma(pagVenc),
    quantidadePagamentosVencidos: pagVenc.length,
    maioresDespesasDoMes: porCategoria("despesa"),
    maioresReceitasDoMes: porCategoria("receita"),
    lancamentosConsiderados: ativos.length,
  };
}

const brl = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Resposta por regra: só os números calculados, em texto direto. */
export function respostaPorRegra(i: IndicadoresRazao): string {
  if (!i.lancamentosConsiderados) return "Não há lançamentos no razão desta empresa.";
  const partes = [
    `Em ${i.mesAno}, entraram R$ ${brl(i.receitasPagasNoMes)} e saíram R$ ${brl(i.despesasPagasNoMes)} (resultado de caixa R$ ${brl(i.resultadoCaixaNoMes)}).`,
    `Em aberto: R$ ${brl(i.aReceberPendente)} a receber e R$ ${brl(i.aPagarPendente)} a pagar.`,
  ];
  if (i.quantidadeRecebimentosVencidos || i.quantidadePagamentosVencidos)
    partes.push(
      `Vencidos: ${i.quantidadeRecebimentosVencidos} recebimento(s) (R$ ${brl(i.recebimentosVencidos)}) e ${i.quantidadePagamentosVencidos} pagamento(s) (R$ ${brl(i.pagamentosVencidos)}).`,
    );
  const d = i.maioresDespesasDoMes[0];
  if (d) partes.push(`Maior despesa do mês: ${d.categoria}, R$ ${brl(d.valor)}.`);
  return partes.join(" ");
}

/** Números citados no texto que não aparecem nos indicadores (aceita 1.234,56 e 1234.56). */
export function numerosForaDosIndicadores(texto: string, dados: unknown): string[] {
  const conhecidos = new Set<number>();
  for (const m of JSON.stringify(dados).match(/-?\d+(?:\.\d+)?/g) ?? []) {
    conhecidos.add(Math.round(Math.abs(Number(m)) * 100) / 100);
  }
  const citados = texto.match(/\d[\d.]*(?:,\d+)?/g) ?? [];
  return citados.filter((bruto) => {
    const limpo = bruto
      .replace(/\.(?=\d{3}(?:\D|$))/g, "")
      .replace(",", ".")
      .replace(/\.$/, "");
    const n = Number(limpo);
    return Number.isFinite(n) && !conhecidos.has(Math.round(n * 100) / 100);
  });
}

export async function registrarPerguntasErp(app: FastifyInstance, deps: DepsPerguntasErp) {
  const rota = criarRotaErp(deps, PERMISSOES_OPERACAO);
  const agora = deps.agora ?? (() => new Date());
  app.post(
    "/api/admin/erp/ia/perguntar",
    rota(false, async (c, req, reply) => {
      const d = z
        .object({
          pergunta: z.string().trim().min(3).max(500),
          mesAno: z
            .string()
            .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
            .optional(),
        })
        .parse(req.body ?? {});
      if (!deps.lancamentosRazao) return reply.code(503).send({ ok: false, erro: "Razão do ERP não configurado." });
      // Dia de Cuiabá (UTC−4).
      const hoje = new Date(agora().getTime() - 4 * 3600_000).toISOString().slice(0, 10);
      const indicadores = calcularIndicadoresRazao(
        await deps.lancamentosRazao(c.tenant, c.empresa),
        d.mesAno ?? hoje.slice(0, 7),
        hoje,
      );
      const avisos: string[] = [];
      if (deps.executarIa) {
        try {
          const r = await deps.executarIa({
            tenantId: c.tenant,
            empresaId: c.empresa,
            tarefa: "copiloto",
            prompt: [
              "Responda à pergunta da gestão financeira usando SOMENTE os indicadores do razão em JSON abaixo.",
              "Não invente números, não projete nem estime; cite cada número que usar, em reais.",
              "Se os indicadores não respondem à pergunta, diga isso em uma frase.",
              `Indicadores: ${JSON.stringify(indicadores)}`,
              `Pergunta: ${d.pergunta}`,
            ].join("\n"),
          });
          const texto = r.texto?.trim() ?? "";
          const estranhos = texto ? numerosForaDosIndicadores(texto, indicadores) : [];
          if (r.bloqueado) avisos.push("A moderação barrou a resposta do modelo.");
          else if (!texto) avisos.push("O modelo não devolveu texto.");
          else if (estranhos.length)
            avisos.push(`A resposta do modelo citou números fora do razão (${estranhos.join(", ")}) e foi descartada.`);
          else return { ok: true, origem: "ia" as const, pergunta: d.pergunta, resposta: texto, indicadores };
        } catch {
          avisos.push("IA indisponível agora.");
        }
      } else avisos.push("IA não configurada: resposta pelos números do razão.");
      return {
        ok: true,
        origem: "regra" as const,
        pergunta: d.pergunta,
        resposta: respostaPorRegra(indicadores),
        indicadores,
        avisos,
      };
    }),
  );
  app.get(
    "/api/admin/erp/ia/indicadores",
    rota(false, async (c, req) => {
      if (!deps.lancamentosRazao) throw new ErroOperacaoErp("Razão do ERP não configurado.", 503);
      const q = (req.query ?? {}) as { mesAno?: string };
      const hoje = new Date(agora().getTime() - 4 * 3600_000).toISOString().slice(0, 10);
      const mes = q.mesAno && /^\d{4}-(0[1-9]|1[0-2])$/.test(q.mesAno) ? q.mesAno : hoje.slice(0, 7);
      return {
        ok: true,
        indicadores: calcularIndicadoresRazao(await deps.lancamentosRazao(c.tenant, c.empresa), mes, hoje),
      };
    }),
  );
}
