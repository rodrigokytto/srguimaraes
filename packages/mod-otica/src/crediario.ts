import { z } from "zod";
import { diasEntre, hojeCuiaba, somarMeses } from "./datas.ts";
import type { Venda } from "./dominio.ts";

/*
 * Análise do crediário próprio pelo que a ótica gravou: compras, parcelas do crediário pagas, pagas com atraso e
 * vencidas em aberto. Quando a instalação tem birô de crédito ligado (o mesmo da Consulta CPF, pela Direct Data)
 * e a pessoa consentiu com `analise_credito`, o resumo do birô entra junto. Sem birô, só o histórico, e a resposta
 * diz isso. Nenhum score é informado pelo chamador; a decisão é regra explícita (origem "regra"), não IA.
 */

export const pagamentoParcelaEntrada = z
  .object({
    vendaId: z.string().uuid(),
    parcela: z.number().int().min(1).max(36),
    /** Data em que o cliente pagou (AAAA-MM-DD). */
    pagoEm: z.string().date(),
  })
  .strict();
export interface PagamentoParcela {
  id: string;
  empresaId: string;
  vendaId: string;
  pessoaId: string;
  parcela: number;
  pagoEm: string;
  autor: string;
  registradoEm: string;
}

export const pedidoAnaliseCrediario = z
  .object({
    pessoaId: z.string().uuid(),
    valorCentavos: z.number().int().positive().max(100_000_000),
    entradaCentavos: z.number().int().nonnegative().default(0),
    parcelas: z.number().int().min(1).max(36),
    /** Renda declarada pelo cliente, se houver: a parcela não passa de 25% dela. */
    rendaMensalCentavos: z.number().int().positive().optional(),
  })
  .strict();

/** O que o birô devolve (mesmo resumo da Consulta CPF). */
export interface ResumoBiroOtica {
  fornecedor: string;
  score: number | null;
  faixa: string | null;
  pendencias: number;
  valorPendenciasCentavos: number;
  consultadoEm: string;
}

export interface ParcelaCrediario {
  vendaId: string;
  numero: number;
  vencimento: string;
  pagoEm: string | null;
  diasAtraso: number;
}

/** Vencimentos mensais a partir da data da venda (mesmo dia nos meses seguintes). */
export function parcelasDaVenda(venda: Pick<Venda, "id" | "criadaEm" | "parcelas">, pagamentos: PagamentoParcela[]) {
  const dia = hojeCuiaba(new Date(venda.criadaEm));
  const saida: Omit<ParcelaCrediario, "diasAtraso">[] = [];
  for (let n = 1; n <= venda.parcelas; n++) {
    const pago = pagamentos.find((p) => p.vendaId === venda.id && p.parcela === n);
    saida.push({ vendaId: venda.id, numero: n, vencimento: somarMeses(dia, n), pagoEm: pago?.pagoEm ?? null });
  }
  return saida;
}

export interface HistoricoCrediario {
  compras: number;
  comprasCrediario: number;
  primeiraCompra: string | null;
  parcelasPagasEmDia: number;
  parcelasPagasComAtraso: number;
  maiorAtrasoDias: number;
  parcelasVencidasEmAberto: number;
  valorVencidoCentavos: number;
  parcelasAVencer: number;
}

/** Histórico de uma pessoa na ótica (vendas dela + pagamentos das parcelas do crediário). */
export function historicoCrediario(p: { hoje: string; vendas: Venda[]; pagamentos: PagamentoParcela[] }) {
  const validas = p.vendas.filter((v) => v.status !== "cancelada" && v.status !== "devolvida");
  const h: HistoricoCrediario = {
    compras: validas.length,
    comprasCrediario: 0,
    primeiraCompra: null,
    parcelasPagasEmDia: 0,
    parcelasPagasComAtraso: 0,
    maiorAtrasoDias: 0,
    parcelasVencidasEmAberto: 0,
    valorVencidoCentavos: 0,
    parcelasAVencer: 0,
  };
  for (const v of validas) {
    const dia = hojeCuiaba(new Date(v.criadaEm));
    if (!h.primeiraCompra || dia < h.primeiraCompra) h.primeiraCompra = dia;
    if (v.formaPagamento !== "crediario") continue;
    h.comprasCrediario++;
    const valorParcela = Math.ceil(v.totalCentavos / v.parcelas);
    for (const parcela of parcelasDaVenda(v, p.pagamentos)) {
      if (parcela.pagoEm) {
        const atraso = Math.max(0, diasEntre(parcela.vencimento, parcela.pagoEm));
        if (atraso > 0) h.parcelasPagasComAtraso++;
        else h.parcelasPagasEmDia++;
        h.maiorAtrasoDias = Math.max(h.maiorAtrasoDias, atraso);
      } else if (parcela.vencimento < p.hoje) {
        h.parcelasVencidasEmAberto++;
        h.valorVencidoCentavos += valorParcela;
        h.maiorAtrasoDias = Math.max(h.maiorAtrasoDias, diasEntre(parcela.vencimento, p.hoje));
      } else h.parcelasAVencer++;
    }
  }
  return h;
}

export type DecisaoCrediario = "aprovado" | "aprovado_com_entrada" | "analise_manual" | "reprovado";
/** Tolerância de atraso considerada "em dia" e o limite que pede entrada maior. */
const TOLERANCIA_DIAS = 5;
const ATRASO_GRAVE_DIAS = 30;
const ENTRADA_MINIMA_PCT = 30;
const COMPROMETIMENTO_MAXIMO_PCT = 25;

/** Decisão explicável: cada motivo diz de onde veio (histórico gravado, birô ou renda declarada). */
export function decidirCrediario(p: {
  historico: HistoricoCrediario;
  biro: ResumoBiroOtica | null;
  biroMotivo: string;
  valorCentavos: number;
  entradaCentavos: number;
  parcelaCentavos: number;
  rendaMensalCentavos?: number;
}) {
  const h = p.historico;
  const motivos: string[] = [];
  const bloqueios: string[] = [];
  let decisao: DecisaoCrediario;
  if (h.parcelasVencidasEmAberto > 0)
    bloqueios.push(
      `Histórico: ${h.parcelasVencidasEmAberto} parcela(s) vencida(s) em aberto no crediário da ótica (maior atraso ${h.maiorAtrasoDias} dias).`,
    );
  if (p.biro && p.biro.pendencias > 0)
    bloqueios.push(`Birô (${p.biro.fornecedor}): ${p.biro.pendencias} pendência(s) financeira(s) registrada(s).`);
  if (p.rendaMensalCentavos) {
    const pct = (p.parcelaCentavos / p.rendaMensalCentavos) * 100;
    if (pct > COMPROMETIMENTO_MAXIMO_PCT)
      bloqueios.push(
        `Renda declarada: a parcela compromete ${pct.toFixed(1).replace(".", ",")}% (limite ${COMPROMETIMENTO_MAXIMO_PCT}%).`,
      );
    else motivos.push(`Renda declarada: a parcela compromete ${pct.toFixed(1).replace(".", ",")}% da renda.`);
  }
  const pagas = h.parcelasPagasEmDia + h.parcelasPagasComAtraso;
  if (bloqueios.length) decisao = "reprovado";
  else if (h.maiorAtrasoDias > ATRASO_GRAVE_DIAS) {
    decisao = "aprovado_com_entrada";
    motivos.push(
      `Histórico: já pagou parcela com ${h.maiorAtrasoDias} dias de atraso; pedir entrada de pelo menos ${ENTRADA_MINIMA_PCT}%.`,
    );
  } else if (pagas >= 3 && h.maiorAtrasoDias <= TOLERANCIA_DIAS) {
    decisao = "aprovado";
    motivos.push(`Histórico: ${pagas} parcela(s) do crediário paga(s), ${h.parcelasPagasComAtraso} com atraso.`);
  } else if (pagas > 0) {
    decisao = "aprovado_com_entrada";
    motivos.push(
      `Histórico curto: ${pagas} parcela(s) paga(s) (maior atraso ${h.maiorAtrasoDias} dias); pedir entrada de pelo menos ${ENTRADA_MINIMA_PCT}%.`,
    );
  } else {
    decisao = "analise_manual";
    motivos.push(
      h.compras
        ? `Histórico: ${h.compras} compra(s) na ótica, nenhuma parcela de crediário paga ainda.`
        : "Histórico: primeira compra na ótica, sem crediário anterior.",
    );
  }
  if (p.biro && !p.biro.pendencias)
    motivos.push(
      `Birô (${p.biro.fornecedor}): sem pendências${p.biro.score !== null ? `, score ${p.biro.score}` : ""}${p.biro.faixa ? ` (${p.biro.faixa})` : ""}.`,
    );
  if (!p.biro) motivos.push(p.biroMotivo);
  const entradaPct = p.valorCentavos ? (p.entradaCentavos / p.valorCentavos) * 100 : 0;
  if (decisao === "aprovado_com_entrada" && entradaPct >= ENTRADA_MINIMA_PCT) decisao = "aprovado";
  return {
    decisao,
    motivos: [...bloqueios, ...motivos],
    entradaMinimaCentavos:
      decisao === "aprovado_com_entrada" ? Math.ceil((p.valorCentavos * ENTRADA_MINIMA_PCT) / 100) : null,
  };
}
