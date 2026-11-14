import type { ArmazemEstado } from "@plataforma/mod-imobiliaria";

/**
 * Estado do piloto num objeto PRIVADO do Cloud Storage (camada gratuita), sem banco pago.
 * Usa a conta de serviço do Cloud Run pelo servidor de metadados: nenhuma chave no código.
 * IMOB_ESTADO_GCS = "gs://bucket/caminho/estado.json"
 */
export function armazemGcs(destino: string, buscar: typeof fetch = fetch): ArmazemEstado {
  const m = /^gs:\/\/([^/]+)\/(.+)$/.exec(destino);
  if (!m) throw new Error(`IMOB_ESTADO_GCS inválido: ${destino}`);
  const [, bucket, objeto] = m as unknown as [string, string, string];
  let token: { valor: string; expira: number } | null = null;

  async function acesso(): Promise<string> {
    if (token && token.expira > Date.now() + 60_000) return token.valor;
    const r = await buscar(
      "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
      {
        headers: { "Metadata-Flavor": "Google" },
      },
    );
    if (!r.ok) throw new Error(`Servidor de metadados respondeu ${r.status}.`);
    const j = (await r.json()) as { access_token: string; expires_in: number };
    token = { valor: j.access_token, expira: Date.now() + j.expires_in * 1000 };
    return token.valor;
  }

  return {
    async ler() {
      const url = `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(objeto)}?alt=media`;
      const r = await buscar(url, { headers: { authorization: `Bearer ${await acesso()}` } });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Cloud Storage respondeu ${r.status} ao ler o estado.`);
      return r.text();
    },
    async gravar(conteudo) {
      const url = `https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(objeto)}`;
      const r = await buscar(url, {
        method: "POST",
        headers: { authorization: `Bearer ${await acesso()}`, "content-type": "application/json" },
        body: conteudo,
      });
      if (!r.ok) throw new Error(`Cloud Storage respondeu ${r.status} ao gravar o estado.`);
    },
  };
}
