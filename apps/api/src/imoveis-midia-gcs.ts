import { Readable } from "node:stream";

export const BLOCO_VIDEO = 8 * 1024 * 1024;
export const LIMITE_VIDEO = 1024 * 1024 * 1024;
export type MimeVideo = "video/mp4" | "video/webm" | "video/quicktime";
export interface EstadoEnvio {
  recebido: number;
  concluido: boolean;
}
export interface ArmazemEnvio<Mime extends string> {
  iniciar(chave: string, mime: Mime, tamanho: number): Promise<string>;
  consultar(sessao: string, tamanho: number): Promise<EstadoEnvio>;
  enviar(sessao: string, mime: Mime, inicio: number, tamanho: number, bytes: Buffer): Promise<EstadoEnvio>;
  abrir(chave: string, range?: string): Promise<Response>;
}
export type ArmazemVideos = ArmazemEnvio<MimeVideo>;

/** A URL da sessão é uma credencial e fica exclusivamente no servidor. */
export function enviosGcs<Mime extends string>(destino: string, buscar: typeof fetch = fetch): ArmazemEnvio<Mime> {
  const m = /^gs:\/\/([a-z0-9][a-z0-9._-]+)\/?(.*)$/.exec(destino);
  if (!m) throw new Error("IMOB_VIDEOS_GCS inválido.");
  const bucket = m[1]!,
    prefixo = (m[2] ?? "").replace(/\/+$/, "");
  let token: { valor: string; expira: number } | undefined;
  async function acesso() {
    if (token && token.expira > Date.now() + 60000) return token.valor;
    const r = await buscar(
      "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
      {
        headers: { "Metadata-Flavor": "Google" },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!r.ok) throw Error("Credencial de armazenamento indisponível.");
    const j = (await r.json()) as { access_token: string; expires_in: number };
    token = { valor: j.access_token, expira: Date.now() + j.expires_in * 1000 };
    return token.valor;
  }
  function objeto(chave: string) {
    if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/.test(chave))
      throw Error("Chave de mídia inválida.");
    return prefixo ? `${prefixo}/${chave}` : chave;
  }
  function sessaoValida(sessao: string) {
    const u = new URL(sessao);
    if (u.origin !== "https://storage.googleapis.com" || !u.pathname.startsWith(`/upload/storage/v1/b/${bucket}/o`))
      throw Error("Sessão de armazenamento inválida.");
    return sessao;
  }
  function estado(r: Response, tamanho: number): EstadoEnvio {
    if (r.ok) return { recebido: tamanho, concluido: true };
    if (r.status !== 308) throw Error("Envio indisponível; consulte o progresso antes de continuar.");
    const range = r.headers.get("range");
    const n = range ? /^bytes=0-(\d+)$/.exec(range) : null;
    if (range && !n) throw Error("Progresso de armazenamento inválido.");
    const recebido = n ? Number(n[1]) + 1 : 0;
    if (recebido > tamanho) throw Error("Progresso de armazenamento inválido.");
    return { recebido, concluido: false };
  }
  return {
    async iniciar(chave, mime, tamanho) {
      const nome = objeto(chave);
      const r = await buscar(
        `https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=resumable&ifGenerationMatch=0&name=${encodeURIComponent(nome)}`,
        {
          method: "POST",
          redirect: "manual",
          signal: AbortSignal.timeout(30000),
          headers: {
            authorization: `Bearer ${await acesso()}`,
            "content-type": "application/json",
            "x-upload-content-type": mime,
            "x-upload-content-length": String(tamanho),
          },
          body: JSON.stringify({ name: nome, contentType: mime, cacheControl: "private, no-store" }),
        },
      );
      if (!r.ok || !r.headers.get("location")) throw Error("Não foi possível iniciar o armazenamento.");
      return sessaoValida(r.headers.get("location")!);
    },
    async consultar(sessao, tamanho) {
      return estado(
        await buscar(sessaoValida(sessao), {
          method: "PUT",
          redirect: "manual",
          headers: { "content-range": `bytes */${tamanho}` },
          body: Buffer.alloc(0),
          signal: AbortSignal.timeout(30000),
        }),
        tamanho,
      );
    },
    async enviar(sessao, mime, inicio, tamanho, bytes) {
      return estado(
        await buscar(sessaoValida(sessao), {
          method: "PUT",
          redirect: "manual",
          signal: AbortSignal.timeout(120000),
          headers: { "content-type": mime, "content-range": `bytes ${inicio}-${inicio + bytes.length - 1}/${tamanho}` },
          body: bytes as Buffer<ArrayBuffer>,
        }),
        tamanho,
      );
    },
    async abrir(chave, range) {
      return buscar(
        `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(objeto(chave))}?alt=media`,
        {
          headers: { authorization: `Bearer ${await acesso()}`, ...(range ? { range } : {}) },
          signal: AbortSignal.timeout(120000),
        },
      );
    },
  };
}
export const videosGcs = enviosGcs<MimeVideo>;
export const streamVideo = (r: Response) => Readable.fromWeb(r.body! as Parameters<typeof Readable.fromWeb>[0]);
/** Verifica o contêiner; codec e reprodução dependem do navegador. Não é uma transcodificação. */
export function assinaturaVideo(bytes: Buffer, mime: MimeVideo) {
  if (mime === "video/webm")
    return bytes.length >= 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
}
