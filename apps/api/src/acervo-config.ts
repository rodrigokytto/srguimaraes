/** Impede que uma configuração de demonstração publique imóveis ilustrativos, salvo confirmação explícita. */
export function usarAcervoDemonstracao(ambiente: {
  NODE_ENV?: string;
  IMOB_ACERVO?: string;
  IMOB_DEMONSTRACAO_CONFIRMADA?: string;
}): boolean {
  const demonstracao = ambiente.IMOB_ACERVO === "demonstracao";
  if (demonstracao && ambiente.NODE_ENV === "production" && ambiente.IMOB_DEMONSTRACAO_CONFIRMADA !== "1") {
    throw new Error("Imóveis ilustrativos não podem ser carregados em produção.");
  }
  return demonstracao;
}
