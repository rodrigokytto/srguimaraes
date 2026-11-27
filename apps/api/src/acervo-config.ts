/** Imóveis ilustrativos nunca são carregados em produção: lá o acervo é sempre o gravado pela empresa. */
export function usarAcervoDemonstracao(ambiente: { NODE_ENV?: string; IMOB_ACERVO?: string }): boolean {
  const demonstracao = ambiente.IMOB_ACERVO === "demonstracao";
  if (demonstracao && ambiente.NODE_ENV === "production") {
    throw new Error("Imóveis ilustrativos não podem ser carregados em produção.");
  }
  return demonstracao;
}

/** Pessoas de exemplo do Cliente 360: só fora de produção (PESSOAS_EXEMPLO=0 desliga). */
export function usarPessoasExemplo(ambiente: { NODE_ENV?: string; PESSOAS_EXEMPLO?: string }): boolean {
  if (ambiente.NODE_ENV === "production") return false;
  return ambiente.PESSOAS_EXEMPLO !== "0";
}
