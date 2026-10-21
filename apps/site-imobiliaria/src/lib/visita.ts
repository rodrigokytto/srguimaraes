/** Guarda quando a pessoa visitou o site pela última vez, para mostrar o que entrou de novo. */
const CHAVE = "imoveis-ultima-visita";

export function ultimaVisita(): string | null {
  try {
    const anterior = sessionStorage.getItem(CHAVE) ?? localStorage.getItem(CHAVE);
    // Na mesma aba, mantém a data de antes desta visita.
    if (!sessionStorage.getItem(CHAVE) && anterior) sessionStorage.setItem(CHAVE, anterior);
    localStorage.setItem(CHAVE, new Date().toISOString());
    return anterior;
  } catch {
    return null;
  }
}
