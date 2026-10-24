/** Recuperação limitada só de leituras públicas: não contorna bloqueio nem Retry-After. */
export async function requisitarPublico(
  requisitar: typeof fetch,
  url: string,
  opcoes: RequestInit,
  esperar: (ms: number) => Promise<void> = (ms) => new Promise((ok) => setTimeout(ok, ms)),
) {
  const resposta = await requisitar(url, opcoes);
  if (
    (opcoes.method ?? "GET").toUpperCase() !== "GET" ||
    ![502, 503, 504].includes(resposta.status) ||
    resposta.headers.has("retry-after") ||
    opcoes.signal?.aborted
  )
    return resposta;
  await resposta.body?.cancel();
  await esperar(500);
  opcoes.signal?.throwIfAborted();
  return requisitar(url, opcoes);
}
