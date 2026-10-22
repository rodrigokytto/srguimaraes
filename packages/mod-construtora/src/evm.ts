import { diasEntre, maiorData, menorData, somarDias } from "./datas.ts";

/**
 * Curva S e gerenciamento do valor agregado (EVM) a partir da linha de base do cronograma,
 * do orçamento aprovado (custo direto por etapa), das medições aprovadas e dos custos lançados.
 *
 * - VP (valor planejado): o valor de cada etapa é distribuído entre as tarefas da etapa na
 *   proporção da duração e, dentro de cada tarefa, por igual em cada dia da linha de base.
 * - VA (valor agregado): soma das medições aprovadas com data de corte até a data de status.
 * - CR (custo real): soma dos custos lançados (compras recebidas com documento) até a data.
 * - IDC = VA / CR · IDP = VA / VP · EAC (estimativa no término) = ONT / IDC.
 */

export interface TarefaBase {
  etapaId: string;
  /** Primeiro dia da tarefa na linha de base (AAAA-MM-DD). */
  inicio: string;
  duracao: number;
}

export interface Lancamento {
  /** Data de corte da medição ou data do documento do custo. */
  data: string;
  valorCentavos: number;
}

export interface EntradaEvm {
  tarefas: TarefaBase[];
  /** Custo direto aprovado por etapa, em centavos. */
  valorEtapas: Record<string, number>;
  medicoes: Lancamento[];
  custos: Lancamento[];
  dataStatus: string;
}

export interface IndicadoresEvm {
  dataStatus: string;
  /** Orçamento no término (ONT/BAC). */
  ontCentavos: number;
  vpCentavos: number;
  vaCentavos: number;
  crCentavos: number;
  /** Variação de custo VA − CR. */
  vcCentavos: number;
  /** Variação de prazo VA − VP. */
  vprCentavos: number;
  idc: number | null;
  idp: number | null;
  eacCentavos: number | null;
  /** Estimativa para terminar (EAC − CR). */
  etcCentavos: number | null;
  /** Variação no término (ONT − EAC). */
  vtCentavos: number | null;
  percentualPrevisto: number;
  percentualRealizado: number;
  /** Valor de etapas do orçamento sem tarefa na linha de base (não entra no VP). */
  semCronogramaCentavos: number;
}

export interface PontoCurvaS {
  data: string;
  previstoCentavos: number;
  /** null depois da data de status. */
  realizadoCentavos: number | null;
  custoRealCentavos: number | null;
}

const arred4 = (v: number) => Math.round(v * 10_000) / 10_000;

/** Fração executada prevista de uma tarefa ao fim do dia `data`. */
function fracao(t: TarefaBase, data: string): number {
  if (t.duracao === 0) return data >= t.inicio ? 1 : 0;
  const dias = diasEntre(t.inicio, data) + 1;
  return Math.min(1, Math.max(0, dias / t.duracao));
}

/** Valor planejado acumulado ao fim do dia `data` (sem arredondar). */
function valorPlanejado(e: Pick<EntradaEvm, "tarefas" | "valorEtapas">, data: string): number {
  const duracaoEtapa = new Map<string, number>();
  const tarefasEtapa = new Map<string, number>();
  for (const t of e.tarefas) {
    duracaoEtapa.set(t.etapaId, (duracaoEtapa.get(t.etapaId) ?? 0) + t.duracao);
    tarefasEtapa.set(t.etapaId, (tarefasEtapa.get(t.etapaId) ?? 0) + 1);
  }
  let total = 0;
  for (const t of e.tarefas) {
    const valor = e.valorEtapas[t.etapaId] ?? 0;
    const soma = duracaoEtapa.get(t.etapaId) ?? 0;
    // Etapa só com marcos (duração 0): divide igualmente entre eles.
    const peso = soma > 0 ? t.duracao / soma : 1 / (tarefasEtapa.get(t.etapaId) ?? 1);
    total += valor * peso * fracao(t, data);
  }
  return total;
}

const somaAte = (l: Lancamento[], data: string) =>
  l.filter((x) => x.data <= data).reduce((s, x) => s + x.valorCentavos, 0);

export function calcularEvm(e: EntradaEvm): IndicadoresEvm {
  const ont = Object.values(e.valorEtapas).reduce((s, v) => s + v, 0);
  const comTarefa = new Set(e.tarefas.map((t) => t.etapaId));
  const semCronograma = Object.entries(e.valorEtapas)
    .filter(([id]) => !comTarefa.has(id))
    .reduce((s, [, v]) => s + v, 0);
  const vp = Math.round(valorPlanejado(e, e.dataStatus));
  const va = somaAte(e.medicoes, e.dataStatus);
  const cr = somaAte(e.custos, e.dataStatus);
  const idc = cr > 0 ? arred4(va / cr) : null;
  const idp = vp > 0 ? arred4(va / vp) : null;
  // EAC com o IDC sem arredondar (ONT × CR / VA), para não propagar o arredondamento do índice.
  const eac = cr > 0 && va > 0 ? Math.round((ont * cr) / va) : null;
  return {
    dataStatus: e.dataStatus,
    ontCentavos: ont,
    vpCentavos: vp,
    vaCentavos: va,
    crCentavos: cr,
    vcCentavos: va - cr,
    vprCentavos: va - vp,
    idc,
    idp,
    eacCentavos: eac,
    etcCentavos: eac === null ? null : eac - cr,
    vtCentavos: eac === null ? null : ont - eac,
    percentualPrevisto: ont > 0 ? arred4((vp / ont) * 100) : 0,
    percentualRealizado: ont > 0 ? arred4((va / ont) * 100) : 0,
    semCronogramaCentavos: semCronograma,
  };
}

/** Curva S semanal: do início da linha de base até o maior entre o fim previsto e a data de status. */
export function curvaS(e: EntradaEvm, passoDias = 7): PontoCurvaS[] {
  if (!e.tarefas.length) return [];
  const inicio = e.tarefas.map((t) => t.inicio).reduce(menorData);
  const fimBase = e.tarefas
    .map((t) => somarDias(t.inicio, Math.max(t.duracao, 1) - 1))
    .reduce((a, b) => maiorData(a, b));
  const ultimaMedicao = e.medicoes.map((m) => m.data).reduce((a, b) => maiorData(a, b), inicio);
  const fim = [fimBase, e.dataStatus, ultimaMedicao].reduce(maiorData);
  const datas: string[] = [];
  for (let d = inicio; d < fim; d = somarDias(d, passoDias)) datas.push(d);
  datas.push(fim);
  if (e.dataStatus > inicio && e.dataStatus < fim && !datas.includes(e.dataStatus)) datas.push(e.dataStatus);
  datas.sort();
  return datas.map((data) => ({
    data,
    previstoCentavos: Math.round(valorPlanejado(e, data)),
    realizadoCentavos: data <= e.dataStatus ? somaAte(e.medicoes, data) : null,
    custoRealCentavos: data <= e.dataStatus ? somaAte(e.custos, data) : null,
  }));
}
