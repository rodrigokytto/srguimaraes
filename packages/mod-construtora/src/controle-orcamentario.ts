/**
 * Controle orçamentário por etapa: orçado × comprometido × realizado.
 *
 * - Comprometido: compras registradas como pedido (ainda sem documento de recebimento).
 * - Realizado: compras recebidas (com nota, recibo ou contrato).
 * - Canceladas não contam.
 *
 * O limite de alerta e o bloqueio de estouro são configuração da obra. Sem configuração, o padrão
 * só alerta (não bloqueia), para não travar a operação de quem já usa o módulo.
 */

export interface EtapaOrcada {
  id: string;
  nome: string;
  totalCentavos: number;
}
export interface CompraParaControle {
  etapaId: string;
  valorCentavos: number;
  status: "pedido" | "recebido" | "cancelado";
}
export interface ConfigControleOrcamento {
  /** Percentual do orçado a partir do qual a etapa entra em alerta (50 a 100). */
  alertaPct: number;
  /** Se verdadeiro, compra que estoura a etapa só entra com justificativa. */
  bloquearEstouro?: boolean;
}
export type SituacaoOrcamento = "ok" | "alerta" | "estourado";

export const CONTROLE_ORCAMENTO_PADRAO: Required<ConfigControleOrcamento> = { alertaPct: 90, bloquearEstouro: false };

export interface LinhaControleOrcamento {
  etapaId: string;
  nome: string;
  orcadoCentavos: number;
  comprometidoCentavos: number;
  realizadoCentavos: number;
  saldoCentavos: number;
  /** Comprometido + realizado sobre o orçado, em %, com uma casa. Nulo quando o orçado é zero. */
  consumoPct: number | null;
  situacao: SituacaoOrcamento;
}

function situacao(orcado: number, consumido: number, alertaPct: number): { pct: number | null; s: SituacaoOrcamento } {
  if (orcado <= 0) return { pct: null, s: consumido > 0 ? "estourado" : "ok" };
  const pct = Math.round((consumido / orcado) * 1000) / 10;
  if (consumido > orcado) return { pct, s: "estourado" };
  if (pct >= alertaPct) return { pct, s: "alerta" };
  return { pct, s: "ok" };
}

export function controleOrcamentario(
  etapas: EtapaOrcada[],
  compras: CompraParaControle[],
  config: ConfigControleOrcamento = CONTROLE_ORCAMENTO_PADRAO,
): LinhaControleOrcamento[] {
  return etapas.map((e) => {
    const daEtapa = compras.filter((c) => c.etapaId === e.id);
    const comprometido = daEtapa.filter((c) => c.status === "pedido").reduce((s, c) => s + c.valorCentavos, 0);
    const realizado = daEtapa.filter((c) => c.status === "recebido").reduce((s, c) => s + c.valorCentavos, 0);
    const { pct, s } = situacao(e.totalCentavos, comprometido + realizado, config.alertaPct);
    return {
      etapaId: e.id,
      nome: e.nome,
      orcadoCentavos: e.totalCentavos,
      comprometidoCentavos: comprometido,
      realizadoCentavos: realizado,
      saldoCentavos: e.totalCentavos - comprometido - realizado,
      consumoPct: pct,
      situacao: s,
    };
  });
}

export interface AvaliacaoCompra {
  situacao: SituacaoOrcamento;
  consumoPct: number | null;
  excedenteCentavos: number;
  bloqueia: boolean;
}

/** Como a etapa fica se a compra nova entrar. `bloqueia` só é verdadeiro com bloqueio ligado na obra. */
export function avaliarCompraNoOrcamento(
  etapas: EtapaOrcada[],
  compras: CompraParaControle[],
  etapaId: string,
  valorCentavos: number,
  config: ConfigControleOrcamento = CONTROLE_ORCAMENTO_PADRAO,
): AvaliacaoCompra {
  const etapa = etapas.find((e) => e.id === etapaId);
  const orcado = etapa?.totalCentavos ?? 0;
  const consumido = compras
    .filter((c) => c.etapaId === etapaId && c.status !== "cancelado")
    .reduce((s, c) => s + c.valorCentavos, 0);
  const depois = consumido + valorCentavos;
  const { pct, s } = situacao(orcado, depois, config.alertaPct);
  return {
    situacao: s,
    consumoPct: pct,
    excedenteCentavos: Math.max(0, depois - orcado),
    bloqueia: s === "estourado" && config.bloquearEstouro === true,
  };
}
