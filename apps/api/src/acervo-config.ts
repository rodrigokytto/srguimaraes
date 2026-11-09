/** Impede que uma configuração de demonstração publique imóveis ilustrativos. */
export function usarAcervoDemonstracao(ambiente: { NODE_ENV?: string; IMOB_ACERVO?: string }): boolean {
  const demonstracao = ambiente.IMOB_ACERVO === "demonstracao";
  if (demonstracao && ambiente.NODE_ENV === "production") {
    throw new Error("Imóveis ilustrativos não podem ser carregados em produção.");
  }
  return demonstracao;
}
