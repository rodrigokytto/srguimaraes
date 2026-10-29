import type { ArmazenamentoDocumentos } from "@plataforma/mod-documentos";

/**
 * Arquivos da central de documentos num bucket PRIVADO do Cloud Storage (acesso uniforme, prevenção de acesso
 * público ligada). A conta de serviço do Cloud Run obtém o token pelo servidor de metadados: nenhuma chave no código.
 * O navegador nunca recebe endereço do bucket: o download passa pela API, que confere a permissão e grava a trilha.
 * DOCUMENTOS_GCS = "gs://bucket/prefixo"
 */
export function armazenamentoGcs(destino: string, buscar: typeof fetch = fetch): ArmazenamentoDocumentos {
  const m = /^gs:\/\/([^/]+)\/?(.*)$/.exec(destino);
  if (!m) throw new Error(`DOCUMENTOS_GCS inválido: ${destino}`);
  const bucket = m[1] as string;
  const prefixo = (m[2] ?? "").replace(/\/+$/, "");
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
  const objeto = (chave: string) => {
    const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
    const documento = /^[0-9a-f-]{36}\/[A-Za-z0-9-]{8,80}$/.test(chave);
    // Caminhos produzidos pelo serviço de assinatura. final.pdf mantém leitura do legado.
    const assinatura = new RegExp(`^${uuid}/assinaturas/${uuid}/(?:original|final|final-${uuid})\\.pdf$`, "i").test(
      chave,
    );
    if (!documento && !assinatura) throw new Error("Chave de arquivo inválida.");
    return encodeURIComponent(prefixo ? `${prefixo}/${chave}` : chave);
  };
  const base = `https://storage.googleapis.com/storage/v1/b/${bucket}/o`;
  return {
    tipo: "cloud_storage",
    async gravar(chave, conteudo, mime) {
      // ifGenerationMatch=0: nunca sobrescreve um arquivo existente.
      const url = `https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=media&ifGenerationMatch=0&name=${objeto(chave)}`;
      const r = await buscar(url, {
        method: "POST",
        headers: { authorization: `Bearer ${await acesso()}`, "content-type": mime },
        body: conteudo as Uint8Array<ArrayBuffer>,
      });
      if (!r.ok) throw new Error(`Cloud Storage respondeu ${r.status} ao gravar o documento.`);
    },
    async ler(chave) {
      const r = await buscar(`${base}/${objeto(chave)}?alt=media`, {
        headers: { authorization: `Bearer ${await acesso()}` },
      });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Cloud Storage respondeu ${r.status} ao ler o documento.`);
      return new Uint8Array(await r.arrayBuffer());
    },
    async remover(chave) {
      const r = await buscar(`${base}/${objeto(chave)}`, {
        method: "DELETE",
        headers: { authorization: `Bearer ${await acesso()}` },
      });
      if (!r.ok && r.status !== 404) throw new Error(`Cloud Storage respondeu ${r.status} ao remover o documento.`);
    },
  };
}
