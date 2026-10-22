/**
 * Download de fontes públicas, identificado como o radar (sem se passar por navegador).
 * Quando a fonte devolve uma página no lugar do arquivo (proteção anti-robô), o erro diz isso e mostra
 * o começo da resposta; a equipe então baixa o arquivo no navegador e envia em "Fontes e importação".
 */
const CABECALHOS = {
  "user-agent": "Mozilla/5.0 (compatible; radar-de-oportunidades; download da lista pública)",
  accept: "text/csv,application/json,text/html;q=0.9,*/*;q=0.8",
  "accept-language": "pt-BR,pt;q=0.9",
};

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

/** Extensões em que uma página HTML na resposta significa bloqueio, não conteúdo. */
const esperaArquivo = (url: string) => /\.(csv|xlsx?|json|zip)(\?|$)/i.test(url) || url.includes("/listaweb/");

export async function baixarPadrao(url: string): Promise<Uint8Array> {
  const r = await fetch(url, { headers: CABECALHOS, redirect: "follow", signal: AbortSignal.timeout(120_000) });
  const corpo = new Uint8Array(await r.arrayBuffer());
  if (!r.ok)
    throw new Error(
      `A fonte respondeu ${r.status} (${r.headers.get("content-type") ?? "sem tipo"}) para ${url}: ${previaResposta(corpo)}`,
    );
  if (esperaArquivo(url) && pareceHtml(corpo))
    throw new Error(
      `A fonte devolveu uma página em vez do arquivo (provável bloqueio anti-robô ao servidor): ${previaResposta(corpo)}. ` +
        "Baixe o arquivo no navegador e envie em Fontes e importação.",
    );
  return corpo;
}
