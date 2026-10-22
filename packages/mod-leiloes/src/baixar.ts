/** Cabeçalhos de navegador: a Caixa recusa clientes sem cara de navegador. */
const NAVEGADOR: Record<string, string> = {
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
  accept: "text/csv,application/json,text/html;q=0.9,*/*;q=0.8",
  "accept-language": "pt-BR,pt;q=0.9,en;q=0.5",
};
export const PAGINA_DOWNLOAD_CAIXA = "https://venda-imoveis.caixa.gov.br/sistema/download-lista.asp";

/** Começo legível de uma resposta, para o erro mostrar o que a fonte devolveu de fato. */
export function previaResposta(corpo: Uint8Array, limite = 160): string {
  const t = new TextDecoder("latin1")
    .decode(corpo.slice(0, 4000))
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return t ? `"${t.slice(0, limite)}${t.length > limite ? "…" : ""}"` : "(corpo vazio)";
}

const pareceHtml = (corpo: Uint8Array) =>
  /^\s*<(!doctype|html|head|body|script|meta)/i.test(new TextDecoder("latin1").decode(corpo.slice(0, 300)));

const cookiesDe = (r: Response) =>
  (r.headers.getSetCookie?.() ?? [])
    .map((c) => c.split(";")[0]!.trim())
    .filter(Boolean)
    .join("; ");

async function requisitar(url: string, cookie?: string) {
  const caixa = url.includes("venda-imoveis.caixa.gov.br");
  return fetch(url, {
    headers: { ...NAVEGADOR, ...(caixa ? { referer: PAGINA_DOWNLOAD_CAIXA } : {}), ...(cookie ? { cookie } : {}) },
    redirect: "follow",
    signal: AbortSignal.timeout(120_000),
  });
}

/**
 * Baixa um arquivo de fonte pública. Na lista da Caixa, se vier uma página (proteção anti-robô)
 * em vez do CSV, visita a página de download como um navegador, guarda os cookies e tenta de novo.
 */
export async function baixarPadrao(url: string): Promise<Uint8Array> {
  let r = await requisitar(url);
  let corpo = new Uint8Array(await r.arrayBuffer());
  if (url.includes("/listaweb/") && (!r.ok || pareceHtml(corpo))) {
    const pagina = await requisitar(PAGINA_DOWNLOAD_CAIXA, cookiesDe(r) || undefined);
    await pagina.arrayBuffer();
    const cookie = [cookiesDe(r), cookiesDe(pagina)].filter(Boolean).join("; ");
    r = await requisitar(url, cookie || undefined);
    corpo = new Uint8Array(await r.arrayBuffer());
    if (r.ok && pareceHtml(corpo))
      throw new Error(
        `a Caixa devolveu uma página em vez da planilha (provável bloqueio anti-robô ao servidor): ${previaResposta(corpo)}`,
      );
  }
  if (!r.ok)
    throw new Error(
      `A fonte respondeu ${r.status} (${r.headers.get("content-type") ?? "sem tipo"}) para ${url}: ${previaResposta(corpo)}`,
    );
  return corpo;
}
