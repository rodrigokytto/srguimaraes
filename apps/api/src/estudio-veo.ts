import { randomUUID } from "node:crypto";
import type { ProvedorCinema } from "./estudio-higgsfield.ts";

/** Veo pela conta de serviço do GCP; nenhuma chave chega ao navegador. */
export function googleVeo(
  config: { projeto: string; armazenamento: string; rapido?: boolean },
  buscar: typeof fetch = fetch,
): ProvedorCinema {
  if (
    !/^[a-z][a-z0-9-]{4,62}$/.test(config.projeto) ||
    !/^gs:\/\/[a-z0-9][a-z0-9._-]+\/[a-z0-9/_-]+$/.test(config.armazenamento)
  )
    throw Error("Configuração Veo inválida.");
  const modelo = config.rapido ? "veo-3.1-fast-generate-001" : "veo-3.1-generate-001",
    nome = `projects/${config.projeto}/locations/us-central1/publishers/google/models/${modelo}`;
  const prefixo = `${config.armazenamento.replace(/\/$/, "")}/geracoes/`;
  let credencial: { valor: string; ate: number } | undefined;
  async function auth() {
    if (!credencial || credencial.ate < Date.now() + 60000) {
      const r = await buscar(
        "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
        { headers: { "Metadata-Flavor": "Google" }, signal: AbortSignal.timeout(10000) },
      );
      if (!r.ok) throw Error("Credencial Google indisponível.");
      const j = (await r.json()) as { access_token: string; expires_in: number };
      credencial = { valor: j.access_token, ate: Date.now() + j.expires_in * 1000 };
    }
    return { authorization: `Bearer ${credencial.valor}` };
  }
  async function post(acao: string, body: unknown) {
    const r = await buscar(`https://us-central1-aiplatform.googleapis.com/v1/${nome}:${acao}`, {
      method: "POST",
      headers: { ...(await auth()), "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
      redirect: "error",
    });
    if (!r.ok) throw Error("Google Veo indisponível. Confira acesso ao modelo, região e cota no GCP.");
    return (await r.json()) as {
      name?: string;
      done?: boolean;
      error?: unknown;
      response?: { videos?: { gcsUri: string; mimeType: string }[] };
    };
  }
  return {
    async gerar(bytes, mime, prompt, _duracao, formato) {
      const r = await post("predictLongRunning", {
        instances: [{ prompt, image: { bytesBase64Encoded: bytes.toString("base64"), mimeType: mime } }],
        parameters: {
          storageUri: `${prefixo}${randomUUID()}/`,
          sampleCount: 1,
          durationSeconds: 8,
          resolution: "1080p",
          aspectRatio: formato === "vertical" ? "9:16" : "16:9",
          // áudio vem da trilha/locução da marca na montagem; recorte em vez de barras pretas
          generateAudio: false,
          resizeMode: "crop",
        },
      });
      if (!r.name?.startsWith(`${nome}/operations/`)) throw Error("Google não confirmou o identificador da geração.");
      return r.name;
    },
    async consultar(id) {
      if (!id.startsWith(`${nome}/operations/`) || !/^[a-zA-Z0-9/_.-]+$/.test(id)) throw Error("Geração Veo inválida.");
      const r = await post("fetchPredictOperation", { operationName: id });
      if (!r.done) return { estado: "in_progress" };
      if (r.error) return { estado: "failed" };
      const v = r.response?.videos?.[0];
      if (!v) return { estado: "nsfw" };
      if (v.mimeType !== "video/mp4" || !v.gcsUri.startsWith(prefixo))
        throw Error("Resultado Veo fora do armazenamento autorizado.");
      const partes = /^gs:\/\/([^/]+)\/(.+)$/.exec(v.gcsUri)!;
      const download = await buscar(
        `https://storage.googleapis.com/storage/v1/b/${partes[1]}/o/${encodeURIComponent(partes[2]!)}?alt=media`,
        { headers: await auth(), redirect: "error", signal: AbortSignal.timeout(120000) },
      );
      if (!download.ok || Number(download.headers.get("content-length")) > 100 * 1024 * 1024)
        throw Error("Resultado Veo indisponível.");
      const blocos: Uint8Array[] = [];
      let tamanho = 0;
      for await (const b of download.body!) {
        tamanho += b.length;
        if (tamanho > 100 * 1024 * 1024) throw Error("Vídeo Veo acima de 100 MB.");
        blocos.push(b);
      }
      return { estado: "completed", video: Buffer.concat(blocos) };
    },
    async cancelar() {
      throw Error(
        "O cancelamento de geração Veo não está disponível. Interromper consultas não cancela o processamento nem o custo.",
      );
    },
  };
}
