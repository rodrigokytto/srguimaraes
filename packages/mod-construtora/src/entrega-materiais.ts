/**
 * Acompanhamento de entrega de materiais das compras da obra.
 *
 * Cada compra em pedido pode ter uma previsão de entrega. A situação sai só das datas:
 * - sem_previsao: pedido sem data prevista;
 * - no_prazo / vence_hoje / atrasada: pedido aberto comparado com hoje;
 * - recebida_no_prazo / recebida_com_atraso: compra recebida comparada com a previsão.
 * A pontualidade por fornecedor conta só entregas recebidas que tinham previsão.
 */

export type SituacaoEntrega =
  | "sem_previsao"
  | "no_prazo"
  | "vence_hoje"
  | "atrasada"
  | "recebida_no_prazo"
  | "recebida_com_atraso";

export interface CompraParaEntrega {
  id: string;
  numero: number;
  descricao: string;
  fornecedor: { nome: string | null; pessoaId: string | null };
  valorCentavos: number;
  status: "pedido" | "recebido" | "cancelado";
  entregaPrevista?: string | null;
  /** Data (AAAA-MM-DD) em que a compra foi recebida. */
  recebidaNaData?: string | null;
}

const DIA = 86_400_000;
export function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / DIA);
}

export function situacaoEntrega(c: CompraParaEntrega, hoje: string): { situacao: SituacaoEntrega; diasAtraso: number } {
  const prevista = c.entregaPrevista ?? null;
  if (c.status === "recebido") {
    if (!prevista || !c.recebidaNaData) return { situacao: "recebida_no_prazo", diasAtraso: 0 };
    const atraso = diasEntre(prevista, c.recebidaNaData);
    return atraso > 0
      ? { situacao: "recebida_com_atraso", diasAtraso: atraso }
      : { situacao: "recebida_no_prazo", diasAtraso: 0 };
  }
  if (!prevista) return { situacao: "sem_previsao", diasAtraso: 0 };
  const atraso = diasEntre(prevista, hoje);
  if (atraso > 0) return { situacao: "atrasada", diasAtraso: atraso };
  if (atraso === 0) return { situacao: "vence_hoje", diasAtraso: 0 };
  return { situacao: "no_prazo", diasAtraso: 0 };
}

export function painelEntregas(compras: CompraParaEntrega[], hoje: string) {
  const ativas = compras.filter((c) => c.status !== "cancelado");
  const linhas = ativas.map((c) => ({ ...c, ...situacaoEntrega(c, hoje) }));
  const pendentes = linhas
    .filter((l) => l.status === "pedido")
    .sort((a, b) => (a.entregaPrevista ?? "9999").localeCompare(b.entregaPrevista ?? "9999") || a.numero - b.numero);
  const conta = (s: SituacaoEntrega) => linhas.filter((l) => l.situacao === s).length;
  const fornecedores = new Map<
    string,
    { fornecedor: string; entregas: number; noPrazo: number; diasAtrasoSoma: number }
  >();
  for (const l of linhas) {
    if (l.status !== "recebido" || !l.entregaPrevista || !l.recebidaNaData) continue;
    const nome = l.fornecedor.nome ?? l.fornecedor.pessoaId ?? "—";
    const f = fornecedores.get(nome) ?? { fornecedor: nome, entregas: 0, noPrazo: 0, diasAtrasoSoma: 0 };
    f.entregas += 1;
    if (l.situacao === "recebida_no_prazo") f.noPrazo += 1;
    f.diasAtrasoSoma += l.diasAtraso;
    fornecedores.set(nome, f);
  }
  return {
    hoje,
    resumo: {
      pendentes: pendentes.length,
      atrasadas: conta("atrasada"),
      venceHoje: conta("vence_hoje"),
      semPrevisao: conta("sem_previsao"),
      recebidasComAtraso: conta("recebida_com_atraso"),
      valorAtrasadoCentavos: linhas.filter((l) => l.situacao === "atrasada").reduce((s, l) => s + l.valorCentavos, 0),
    },
    pendentes,
    pontualidade: [...fornecedores.values()]
      .map((f) => ({
        fornecedor: f.fornecedor,
        entregas: f.entregas,
        noPrazo: f.noPrazo,
        pontualidadePct: Math.round((f.noPrazo / f.entregas) * 1000) / 10,
        atrasoMedioDias: Math.round((f.diasAtrasoSoma / f.entregas) * 10) / 10,
      }))
      .sort((a, b) => a.pontualidadePct - b.pontualidadePct || b.entregas - a.entregas),
  };
}
