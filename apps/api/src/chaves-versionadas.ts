/** Lê apenas o mapa de chaves antigas explicitamente configurado; erros nunca incluem valores. */
export function lerChavesAnteriores(valor: string | undefined): Readonly<Record<string, string>> {
  if (!valor) return {};
  try {
    const mapa: unknown = JSON.parse(valor);
    if (!mapa || Array.isArray(mapa) || typeof mapa !== "object" || Object.keys(mapa).length > 20) throw Error();
    for (const [id, chave] of Object.entries(mapa)) {
      if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id) || typeof chave !== "string" || chave.length < 32) throw Error();
    }
    return mapa as Record<string, string>;
  } catch {
    throw Error("Configuração de chaves históricas inválida. Confira as referências no cofre.");
  }
}
