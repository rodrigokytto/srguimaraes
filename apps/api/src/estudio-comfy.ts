import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { GoogleAuth } from "google-auth-library";
import { z } from "zod";
import { fluxosEstudio } from "./estudio-fluxos.ts";
import type { ProvedorCinema } from "./estudio-higgsfield.ts";

const vinculo = z.object({
  no: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  entrada: z.string().regex(/^[a-zA-Z0-9_]{1,80}$/),
});
const workflowComfySchema = z.object({
  prompt: z.record(
    z.string(),
    z.object({ class_type: z.string().min(1).max(160), inputs: z.record(z.string(), z.unknown()) }).passthrough(),
  ),
  vinculos: z.object({
    imagem: vinculo,
    imagemFinal: vinculo.optional(),
    texto: vinculo,
    quadros: vinculo.optional(),
    largura: vinculo.optional(),
    altura: vinculo.optional(),
  }),
  saida: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  fps: z.number().int().min(16).max(30).default(24),
  maxSegundos: z.number().int().min(2).max(8).default(6),
});
const arquivo = z.object({
  filename: z.string().max(180),
  subfolder: z.string().max(200).default(""),
  type: z.literal("output"),
});
function caminho(v: string, pasta = false) {
  if (
    (!pasta && !v) ||
    v.startsWith("/") ||
    v.includes("\\") ||
    v.split("/").some((p) => p === "." || p === "..") ||
    v.includes(":") ||
    [...v].some((c) => c.charCodeAt(0) < 32)
  )
    throw Error("Caminho do motor não autorizado.");
  return v;
}
/** Cliente HTTP independente; não incorpora código, nós ou modelos do ComfyUI. */
export function comfyApi(
  c: {
    url: string;
    token: string;
    workflow: unknown;
    tipo: "imagem" | "video";
    identidade?: () => Promise<Record<string, string>>;
  },
  buscar: typeof fetch = fetch,
): ProvedorCinema {
  const origem = new URL(c.url);
  if (
    origem.protocol !== "https:" ||
    origem.username ||
    origem.password ||
    origem.search ||
    origem.hash ||
    origem.pathname !== "/" ||
    !c.token ||
    c.token.length > 4096
  )
    throw Error("Motor próprio exige origem HTTPS e autenticação.");
  if (JSON.stringify(c.workflow).length > 256000) throw Error("Fluxo acima do limite.");
  const modelo = workflowComfySchema.parse(c.workflow);
  if (Object.keys(modelo.prompt).length > 200 || !modelo.prompt[modelo.saida]) throw Error("Saída do fluxo inválida.");
  for (const v of Object.values(modelo.vinculos))
    if (v && (!modelo.prompt[v.no] || !(v.entrada in modelo.prompt[v.no]!.inputs)))
      throw Error("Entrada do fluxo não encontrada.");
  if (c.tipo === "video" && !modelo.vinculos.quadros)
    throw Error("Fluxo de vídeo precisa declarar a quantidade de quadros.");
  async function requisicao(path: string, body?: BodyInit, mime?: string) {
    const r = await buscar(new URL(path, origem).href, {
      method: body ? "POST" : "GET",
      headers: {
        ...(await c.identidade?.()),
        authorization: `Bearer ${c.token}`,
        ...(mime ? { "content-type": mime } : {}),
      },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(120000),
    });
    if (!r.ok) throw Error(`Motor próprio indisponível (HTTP ${r.status}). Confira a operação antes de repetir.`);
    return r;
  }
  async function bytes(r: Response, maximo: number) {
    if (!r.body || Number(r.headers.get("content-length")) > maximo) throw Error("Resultado do motor acima do limite.");
    const leitor = r.body.getReader(),
      partes: Uint8Array[] = [];
    let tamanho = 0;
    try {
      while (true) {
        const p = await leitor.read();
        if (p.done) break;
        tamanho += p.value.length;
        if (tamanho > maximo) {
          await leitor.cancel();
          throw Error("Resultado do motor acima do limite.");
        }
        partes.push(p.value);
      }
    } finally {
      leitor.releaseLock();
    }
    return Buffer.concat(partes);
  }
  async function json(path: string, body?: BodyInit, mime?: string) {
    return JSON.parse((await bytes(await requisicao(path, body, mime), 2 * 1024 * 1024)).toString()) as unknown;
  }
  return {
    async gerar(imagem, mime, texto, segundos, formato = "vertical", imagemFinal) {
      if (modelo.vinculos.imagemFinal && !imagemFinal)
        throw Error("A transformação exige o último quadro de referência.");
      async function enviar(imagem: Buffer, mime: string) {
        if (!mime.startsWith("image/") || imagem.length > 20 * 1024 * 1024 || texto.length > 3000)
          throw Error("Referência do motor inválida.");
        const envio = new FormData();
        envio.set(
          "image",
          new Blob([new Uint8Array(imagem)], { type: mime }),
          `${randomUUID()}.${mime === "image/jpeg" ? "jpg" : "png"}`,
        );
        envio.set("type", "input");
        envio.set("overwrite", "false");
        const r = z
          .object({ name: z.string().max(180), subfolder: z.string().max(200).default(""), type: z.literal("input") })
          .parse(await json("/upload/image", envio));
        const nome = [caminho(r.subfolder, true), caminho(r.name)].filter(Boolean).join("/");
        return nome;
      }
      const nome = await enviar(imagem, mime);
      const nomeFinal =
        modelo.vinculos.imagemFinal && imagemFinal ? await enviar(imagemFinal.bytes, imagemFinal.mime) : undefined;
      const fluxo = structuredClone(modelo.prompt);
      function definir(v: z.infer<typeof vinculo> | undefined, valor: string | number) {
        if (v) fluxo[v.no]!.inputs[v.entrada] = valor;
      }
      definir(modelo.vinculos.imagem, nome);
      if (nomeFinal) definir(modelo.vinculos.imagemFinal, nomeFinal);
      definir(modelo.vinculos.texto, texto);
      const [maior, menor] = c.tipo === "imagem" ? [2048, 1152] : [1280, 720];
      const [w, h] =
        formato === "horizontal" ? [maior, menor] : formato === "quadrado" ? [menor, menor] : [menor, maior];
      definir(modelo.vinculos.largura, w!);
      definir(modelo.vinculos.altura, h!);
      const s = Math.min(modelo.maxSegundos, Math.max(2, segundos));
      definir(modelo.vinculos.quadros, 4 * Math.ceil((s * modelo.fps) / 4) + 1);
      const pedido = z
        .object({ prompt_id: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/) })
        .parse(await json("/prompt", JSON.stringify({ prompt: fluxo, client_id: randomUUID() }), "application/json"));
      return pedido.prompt_id;
    },
    async consultar(id) {
      if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id)) throw Error("Pedido do motor inválido.");
      const historia = z
        .record(
          z.string(),
          z.object({
            status: z.object({ completed: z.boolean().optional(), status_str: z.string().optional() }).optional(),
            outputs: z.record(z.string(), z.record(z.string(), z.unknown())).optional(),
          }),
        )
        .parse(await json(`/history/${encodeURIComponent(id)}`));
      const h = historia[id];
      if (!h) {
        const fila = z
          .object({ queue_running: z.array(z.array(z.unknown())), queue_pending: z.array(z.array(z.unknown())) })
          .parse(await json("/queue"));
        if (fila.queue_running.some((j) => j[1] === id)) return { estado: "in_progress" };
        if (fila.queue_pending.some((j) => j[1] === id)) return { estado: "queued" };
        throw Error("Pedido ausente no motor. Confira seu histórico antes de repetir.");
      }
      if (h.status?.status_str === "error") return { estado: "failed" };
      if (!h.status?.completed) return { estado: "in_progress" };
      const saida = h.outputs?.[modelo.saida],
        lista = c.tipo === "imagem" ? saida?.images : (saida?.videos ?? saida?.gifs ?? saida?.images);
      const a = arquivo.parse(z.array(z.unknown()).min(1).max(20).parse(lista)[0]);
      caminho(a.filename);
      caminho(a.subfolder, true);
      if (c.tipo === "video" ? !/\.mp4$/i.test(a.filename) : !/\.(png|jpe?g|webp)$/i.test(a.filename))
        throw Error("Formato de saída do motor não autorizado.");
      const q = new URLSearchParams({ filename: a.filename, subfolder: a.subfolder, type: "output" });
      const resultado = await bytes(
        await requisicao(`/view?${q}`),
        c.tipo === "video" ? 100 * 1024 * 1024 : 20 * 1024 * 1024,
      );
      return c.tipo === "video"
        ? { estado: "completed", video: resultado }
        : { estado: "completed", imagem: resultado };
    },
    async cancelar() {
      throw Error("Este conector não interrompe a fila compartilhada do motor. Consulte o servidor responsável.");
    },
  };
}

/** Apenas arquivos de fluxo administrados no servidor; nenhum JSON de workflow vem do navegador. */
export async function motoresComfy(env: NodeJS.ProcessEnv, ler = (path: string) => readFile(path, "utf8")) {
  const motores: Record<string, ProvedorCinema> = {};
  if (!env.ESTUDIO_GPU_URL || !env.ESTUDIO_GPU_TOKEN) return motores;
  const clienteId =
    env.ESTUDIO_GPU_IAM === "1" ? await new GoogleAuth().getIdTokenClient(env.ESTUDIO_GPU_URL) : undefined;
  const identidade = clienteId
    ? async () => ({ "X-Serverless-Authorization": (await clienteId.getRequestHeaders()).get("authorization") ?? "" })
    : undefined;
  for (const [id, arquivo, tipo] of [
    ["comfyui_archviz", env.ESTUDIO_GPU_ARCHVIZ_FLUXO, "imagem"],
    ["comfyui_wan", env.ESTUDIO_GPU_WAN_FLUXO, "video"],
    ["comfyui_transicao", env.ESTUDIO_GPU_TRANSICAO_FLUXO, "video"],
  ] as const) {
    if (!arquivo) continue;
    const interno = arquivo.startsWith("interno:")
      ? fluxosEstudio[arquivo.slice(8) as keyof typeof fluxosEstudio]
      : undefined;
    const texto = interno ? JSON.stringify(interno) : await ler(arquivo);
    if (texto.length > 256000) throw Error("Fluxo do motor acima do limite.");
    motores[id] = comfyApi({
      url: env.ESTUDIO_GPU_URL,
      token: env.ESTUDIO_GPU_TOKEN,
      workflow: JSON.parse(texto),
      tipo,
      identidade,
    });
  }
  return motores;
}
