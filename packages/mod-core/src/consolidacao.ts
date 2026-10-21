/**
 * Consolidação do resultado do grupo.
 *
 * Operações entre empresas do grupo (comissão da imobiliária sobre a casa da empreiteira,
 * aluguel da loja da ótica, obra feita para outra empresa) são receita de uma e custo da outra.
 * No consolidado elas precisam ser eliminadas, senão a receita do grupo aparece inflada.
 */

export interface LinhaResultado {
  empresaId: string;
  receita: number;
  custos: number;
}

export interface OperacaoEntreEmpresas {
  id: string;
  /** Empresa que fatura (reconhece receita). */
  de: string;
  /** Empresa que paga (reconhece custo ou despesa). */
  para: string;
  valor: number;
  descricao: string;
}

export interface ResultadoConsolidado {
  porEmpresa: Record<string, { receita: number; custos: number; margem: number }>;
  eliminacoes: { receita: number; custos: number; operacoes: string[] };
  grupo: { receita: number; custos: number; margem: number };
  /** Operações cujas empresas não aparecem no período — não eliminadas, para conferência. */
  pendentes: OperacaoEntreEmpresas[];
}

export function consolidar(linhas: LinhaResultado[], operacoes: OperacaoEntreEmpresas[]): ResultadoConsolidado {
  const porEmpresa: ResultadoConsolidado["porEmpresa"] = {};
  for (const l of linhas) {
    const atual = porEmpresa[l.empresaId] ?? { receita: 0, custos: 0, margem: 0 };
    atual.receita += l.receita;
    atual.custos += l.custos;
    atual.margem = atual.receita - atual.custos;
    porEmpresa[l.empresaId] = atual;
  }

  const eliminacoes = { receita: 0, custos: 0, operacoes: [] as string[] };
  const pendentes: OperacaoEntreEmpresas[] = [];
  for (const op of operacoes) {
    if (op.de === op.para) throw new Error(`Operação ${op.id}: empresa de origem e destino iguais.`);
    if (!porEmpresa[op.de] || !porEmpresa[op.para]) {
      pendentes.push(op);
      continue;
    }
    eliminacoes.receita += op.valor;
    eliminacoes.custos += op.valor;
    eliminacoes.operacoes.push(op.id);
  }

  const somaReceita = Object.values(porEmpresa).reduce((s, e) => s + e.receita, 0);
  const somaCustos = Object.values(porEmpresa).reduce((s, e) => s + e.custos, 0);
  const receita = somaReceita - eliminacoes.receita;
  const custos = somaCustos - eliminacoes.custos;
  return { porEmpresa, eliminacoes, grupo: { receita, custos, margem: receita - custos }, pendentes };
}
