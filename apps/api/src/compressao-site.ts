import { brotliCompressSync, constants, gzipSync } from "node:zlib";

/**
 * Compressão dos arquivos do site (JS, CSS, HTML, SVG, JSON). O servidor mandava ~800 KB sem compressão a cada
 * primeira visita; com Brotli o mesmo conteúdo cai para cerca de um quarto, o que pesa no 4G do celular.
 * Os arquivos de /assets/ não mudam (nome com hash), então o resultado fica guardado em memória.
 */
const TIPOS_TEXTO = /^(text\/|application\/(javascript|json|manifest\+json|xml)|image\/svg\+xml)/;
const MINIMO_BYTES = 1024;
const cache = new Map<string, Buffer>();
const LIMITE_CACHE = 400;

export type Codificacao = "br" | "gzip" | null;

export function escolherCodificacao(aceita: string | undefined, tipo: string, tamanho: number): Codificacao {
  if (!aceita || tamanho < MINIMO_BYTES || !TIPOS_TEXTO.test(tipo)) return null;
  const pedidas = aceita
    .toLowerCase()
    .split(",")
    .map((p) => p.trim().split(";"))
    .filter(([, q]) => !q || !/q=0(\.0+)?$/.test(q.trim()))
    .map(([nome]) => nome);
  if (pedidas.includes("br")) return "br";
  if (pedidas.includes("gzip")) return "gzip";
  return null;
}

/** Comprime o conteúdo; com `chaveCache` (arquivo imutável) guarda o resultado. */
export function comprimir(conteudo: Buffer, codificacao: Exclude<Codificacao, null>, chaveCache?: string): Buffer {
  const chave = chaveCache ? `${codificacao}:${chaveCache}` : null;
  const guardado = chave ? cache.get(chave) : undefined;
  if (guardado) return guardado;
  const saida =
    codificacao === "br"
      ? brotliCompressSync(conteudo, {
          params: {
            [constants.BROTLI_PARAM_QUALITY]: chave ? 9 : 5,
            [constants.BROTLI_PARAM_SIZE_HINT]: conteudo.length,
          },
        })
      : gzipSync(conteudo, { level: chave ? 9 : 6 });
  if (chave) {
    if (cache.size >= LIMITE_CACHE) cache.delete(cache.keys().next().value as string);
    cache.set(chave, saida);
  }
  return saida;
}
