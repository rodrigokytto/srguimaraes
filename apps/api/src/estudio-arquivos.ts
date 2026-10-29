import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface ArquivosEstudio {
  salvar(chave: string, bytes: Buffer, mime: string): Promise<void>;
  ler(chave: string): Promise<Buffer>;
}
function validar(chave: string) {
  if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/.test(chave)) throw Error("Arquivo inválido.");
  return chave;
}
export function arquivosLocais(raiz: string): ArquivosEstudio {
  return {
    async salvar(chave, bytes) {
      const p = join(raiz, validar(chave));
      await mkdir(join(p, ".."), { recursive: true });
      await writeFile(p, bytes, { mode: 0o600 });
    },
    ler: (chave) => readFile(join(raiz, validar(chave))),
  };
}
export function arquivosGcs(destino: string, buscar: typeof fetch = fetch): ArquivosEstudio {
  const m = /^gs:\/\/([a-z0-9][a-z0-9._-]+)\/?([a-z0-9/_-]*)$/.exec(destino);
  if (!m) throw Error("ESTUDIO_GCS inválido.");
  let token: { valor: string; expira: number } | undefined;
  async function headers() {
    if (!token || token.expira < Date.now() + 60000) {
      const r = await buscar(
        "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
        { headers: { "Metadata-Flavor": "Google" }, signal: AbortSignal.timeout(10000) },
      );
      if (!r.ok) throw Error("Armazenamento indisponível.");
      const j = (await r.json()) as { access_token: string; expires_in: number };
      token = { valor: j.access_token, expira: Date.now() + j.expires_in * 1000 };
    }
    return { authorization: `Bearer ${token.valor}` };
  }
  const nome = (chave: string) => encodeURIComponent([m[2], validar(chave)].filter(Boolean).join("/"));
  return {
    async salvar(chave, bytes, mime) {
      const r = await buscar(
        `https://storage.googleapis.com/upload/storage/v1/b/${m[1]}/o?uploadType=media&ifGenerationMatch=0&name=${nome(chave)}`,
        {
          method: "POST",
          headers: { ...(await headers()), "content-type": mime },
          body: bytes as Buffer<ArrayBuffer>,
          signal: AbortSignal.timeout(120000),
          redirect: "error",
        },
      );
      if (!r.ok) throw Error("Falha ao guardar arquivo privado.");
    },
    async ler(chave) {
      const r = await buscar(`https://storage.googleapis.com/storage/v1/b/${m[1]}/o/${nome(chave)}?alt=media`, {
        headers: await headers(),
        signal: AbortSignal.timeout(120000),
        redirect: "error",
      });
      if (!r.ok) throw Error("Arquivo indisponível.");
      const tamanho = Number(r.headers.get("content-length"));
      if (tamanho > 300 * 1024 * 1024) throw Error("Arquivo acima do limite.");
      return Buffer.from(await r.arrayBuffer());
    },
  };
}

export function chaveArquivo(tenant: string, empresa: string, projeto: string, arquivo: string) {
  return `${tenant}/${empresa}/${projeto}/${arquivo}`;
}
