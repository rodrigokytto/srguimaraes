import { GoogleAuth } from "google-auth-library";
import { z } from "zod";

const estadoSchema = z.object({
  id: z.uuid(),
  estado: z.enum(["aguardando", "processando", "pronto", "falhou"]),
  etapa: z.string().optional(),
  progresso: z.number().min(0).max(100).optional(),
  arquivo: z.string().optional(),
  tamanho: z.number().optional(),
  erro: z.string().optional(),
  legendas: z.string().max(60000).optional(),
});
export type EstadoProducaoGpu = z.infer<typeof estadoSchema>;
export type ProducaoGpu = ReturnType<typeof producaoGpu>;
export function producaoGpu(
  c: { url: string; token: string; identidade?: () => Promise<Record<string, string>> },
  buscar: typeof fetch = fetch,
) {
  const u = new URL(c.url);
  if (u.protocol !== "https:" || u.username || u.password || u.pathname !== "/" || u.search || u.hash || !c.token)
    throw Error("Motor exige origem HTTPS privada.");
  async function pedido(path: string, body?: unknown) {
    const r = await buscar(new URL(path, u), {
      method: body ? "POST" : "GET",
      headers: {
        ...(await c.identidade?.()),
        authorization: `Bearer ${c.token}`,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(120000),
      redirect: "error",
    });
    if (!r.ok) throw Error(`Produção GPU indisponível (HTTP ${r.status}). Consulte o pedido antes de repetir.`);
    return r;
  }
  async function conferirCinema() {
    try {
      const caps = (await (await pedido("/capacidades")).json()) as { cinema?: number };
      if (caps.cinema === 1) return;
    } catch {
      /* Não envia uma edição a um motor que não confirmou o contrato. */
    }
    throw Error("Cinema indisponível: confirme a atualização e a conexão do motor de renderização.");
  }
  return {
    conferirCinema,
    async iniciar(manifesto: Record<string, unknown>) {
      z.uuid().parse(manifesto.id);
      if (manifesto.acabamento === "cinema") await conferirCinema();
      return estadoSchema.parse(await (await pedido("/producoes", manifesto)).json());
    },
    async consultar(id: string) {
      z.uuid().parse(id);
      return estadoSchema.parse(await (await pedido(`/producoes/${id}`)).json());
    },
    async filme(id: string) {
      z.uuid().parse(id);
      const r = await pedido(
        `/view?${new URLSearchParams({ filename: `${id}.mp4`, subfolder: "producoes", type: "output" })}`,
      );
      if (!r.body) throw Error("Filme indisponível.");
      const partes: Uint8Array[] = [];
      let total = 0;
      for await (const b of r.body as unknown as AsyncIterable<Uint8Array>) {
        total += b.length;
        if (total > 160 * 1024 * 1024) throw Error("Filme excede o limite de tamanho.");
        partes.push(b);
      }
      return Buffer.concat(partes);
    },
  };
}
export async function criarProducaoGpu(env: NodeJS.ProcessEnv) {
  if (!env.ESTUDIO_GPU_URL || !env.ESTUDIO_GPU_TOKEN || env.ESTUDIO_GPU_PRODUCAO !== "1") return undefined;
  const client = env.ESTUDIO_GPU_IAM === "1" ? await new GoogleAuth().getIdTokenClient(env.ESTUDIO_GPU_URL) : undefined;
  return producaoGpu({
    url: env.ESTUDIO_GPU_URL,
    token: env.ESTUDIO_GPU_TOKEN,
    identidade: client
      ? async () => ({ "X-Serverless-Authorization": (await client.getRequestHeaders()).get("authorization") ?? "" })
      : undefined,
  });
}
