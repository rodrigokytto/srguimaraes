import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { ArquivosEstudio } from "./estudio-arquivos.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

const BLOCO = 5 * 1024 * 1024;
const MAXIMO = 100 * 1024 * 1024;
const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");
export interface VideoVistoria {
  id: string;
  modo: "completa" | "parte";
  comodoNome?: string;
  item: string;
  titulo: string;
  observacoes: string;
  mime: string;
  tamanho: number;
  duracaoSegundos: number;
  arquivo: string;
  hashSha256: string;
  dataHora: string;
  enviadoPor: "cliente" | "vistoriador";
  autorId: string;
}
interface Vistoria {
  id: string;
  status: string;
  comodos: { nome: string }[];
  assinaturas?: unknown[];
  assinaturaIcp?: unknown;
  videos?: VideoVistoria[];
  atualizadoEm: string;
}
interface Acesso {
  tenant: string;
  empresa: string;
  autorId: string;
  papel: "cliente" | "vistoriador";
}
interface Envio {
  id: string;
  vistoriaId: string;
  autorId: string;
  papel: Acesso["papel"];
  criadoEm: string;
  dados: z.infer<typeof entrada>;
  partes: { numero: number; arquivo: string; hash: string; tamanho: number }[];
  concluido?: boolean;
}
const entrada = z.object({
  modo: z.enum(["completa", "parte"]),
  comodoNome: z.string().trim().min(2).max(80).optional(),
  item: z.enum(["geral", "paredes", "piso", "teto", "portas_janelas", "eletrica", "hidraulica", "medidores", "avaria"]),
  titulo: z.string().trim().min(3).max(120),
  observacoes: z.string().trim().min(3).max(4000),
  mime: z.enum(["video/mp4", "video/quicktime", "video/webm"]),
  tamanho: z.number().int().min(16).max(MAXIMO),
  duracaoSegundos: z.number().positive().max(7200),
});
function editavel(v: Vistoria) {
  if (v.status === "assinada" || v.assinaturas?.length || v.assinaturaIcp)
    throw new ErroHttp(409, "Vistoria com assinatura não recebe novos vídeos. Abra uma constatação.");
}
function formatoValido(bytes: Buffer, mime: string) {
  return mime === "video/webm"
    ? bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
    : bytes.toString("ascii", 4, 8) === "ftyp";
}
export function registrarVideosVistoria(
  app: FastifyInstance,
  deps: {
    portal: RepositorioRegistros;
    arquivos?: ArquivosEstudio;
    agora: () => Date;
    acesso: (req: FastifyRequest, id: string, cliente: boolean, escrita: boolean) => Promise<Acesso>;
  },
) {
  const proteger =
    (fn: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        return await fn(req, reply);
      } catch (e) {
        if (e instanceof ErroHttp) return reply.code(e.status).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError) return reply.code(400).send({ ok: false, erro: "Dados do vídeo inválidos." });
        req.log.error({ rota: req.routeOptions.url }, "Falha no armazenamento de vídeo da vistoria");
        return reply
          .code(503)
          .send({ ok: false, erro: "Não foi possível salvar ou carregar o vídeo. Tente novamente." });
      }
    };
  for (const cliente of [false, true]) {
    const base = `/api/${cliente ? "cliente" : "locacao"}/vistorias/:id/videos`;
    async function contexto(req: FastifyRequest, escrita = false) {
      const p = z
        .object({
          id: z.uuid(),
          videoId: z.uuid().optional(),
          numero: z.coerce.number().int().min(0).max(19).optional(),
        })
        .parse(req.params);
      const a = await deps.acesso(req, p.id, cliente, escrita);
      return { ...a, ...p };
    }
    app.get(
      base,
      proteger(async (req) => {
        const a = await contexto(req);
        const v = await deps.portal.transacao(a.tenant, (tx) => tx.obter<Vistoria>("vistoria", a.id, a.empresa));
        if (!v) throw new ErroHttp(404, "Vistoria não encontrada.");
        return {
          ok: true,
          editavel: !v.assinaturas?.length && !v.assinaturaIcp && v.status !== "assinada",
          videos: (v.videos ?? []).map(({ arquivo: _, autorId: __, ...video }) => video),
        };
      }),
    );
    app.post(
      base,
      proteger(async (req) => {
        const a = await contexto(req, true);
        if (!deps.arquivos) throw new ErroHttp(503, "Armazenamento de vídeos indisponível.");
        const dados = entrada.parse(req.body);
        if (dados.modo === "parte" && !dados.comodoNome) throw new ErroHttp(400, "Selecione o ambiente desta parte.");
        if (dados.modo === "completa") delete dados.comodoNome;
        return deps.portal.transacao(a.tenant, async (tx) => {
          const v = await tx.obter<Vistoria>("vistoria", a.id, a.empresa);
          if (!v) throw new ErroHttp(404, "Vistoria não encontrada.");
          editavel(v);
          if (dados.comodoNome && !v.comodos.some((c) => c.nome === dados.comodoNome))
            throw new ErroHttp(400, "Ambiente não pertence à vistoria.");
          if ((v.videos?.length ?? 0) >= 100) throw new ErroHttp(409, "Limite de 100 vídeos por vistoria.");
          const anteriores = (await tx.listar<Envio>("vistoria_video_envio", a.empresa)).filter(
            (e) => e.autorId === a.autorId && e.papel === a.papel,
          );
          let pendentes = 0;
          for (const e of anteriores) {
            const expirado = deps.agora().getTime() - Date.parse(e.criadoEm) > 86400000;
            if (expirado || e.concluido) {
              if (deps.arquivos?.apagar) {
                for (const p of e.partes) await deps.arquivos.apagar(p.arquivo);
                e.partes = [];
                await tx.salvar("vistoria_video_envio", e.id, a.empresa, e);
              }
              if (expirado) await tx.remover("vistoria_video_envio", e.id, a.empresa);
            } else pendentes++;
          }
          if (pendentes >= 10)
            throw new ErroHttp(
              409,
              "Há dez envios pendentes. Retome o envio nesta tela ou aguarde sua expiração em 24 horas.",
            );
          const envio: Envio = {
            id: randomUUID(),
            vistoriaId: a.id,
            autorId: a.autorId,
            papel: a.papel,
            criadoEm: deps.agora().toISOString(),
            dados,
            partes: [],
          };
          await tx.salvar("vistoria_video_envio", envio.id, a.empresa, envio);
          return { ok: true, id: envio.id, blocoBytes: BLOCO };
        });
      }),
    );
    app.post(
      `${base}/:videoId/partes/:numero`,
      { bodyLimit: 8 * 1024 * 1024 },
      proteger(async (req) => {
        const a = await contexto(req, true);
        const b = z
          .object({
            base64: z
              .string()
              .min(4)
              .max(7_000_000)
              .regex(/^[A-Za-z0-9+/]*={0,2}$/),
          })
          .parse(req.body);
        const bytes = Buffer.from(b.base64, "base64");
        return deps.portal.transacao(a.tenant, async (tx) => {
          const envio = await tx.obter<Envio>("vistoria_video_envio", a.videoId!, a.empresa);
          if (!envio || envio.vistoriaId !== a.id || envio.autorId !== a.autorId || envio.papel !== a.papel)
            throw new ErroHttp(404, "Envio não encontrado.");
          if (envio.concluido || deps.agora().getTime() - Date.parse(envio.criadoEm) > 86400000)
            throw new ErroHttp(409, "Envio encerrado ou expirado.");
          const v = await tx.obter<Vistoria>("vistoria", a.id, a.empresa);
          if (!v) throw new ErroHttp(404, "Vistoria não encontrada.");
          editavel(v);
          const tamanho = Math.min(BLOCO, envio.dados.tamanho - a.numero! * BLOCO);
          if (tamanho <= 0 || bytes.length !== tamanho) throw new ErroHttp(400, "Tamanho da parte inválido.");
          const hash = digest(bytes);
          const anterior = envio.partes.find((p) => p.numero === a.numero);
          if (anterior) {
            if (anterior.hash !== hash) throw new ErroHttp(409, "Parte já recebida com outro conteúdo.");
            return { ok: true };
          }
          const arquivo = `${a.tenant}/${a.empresa}/${a.id}/${randomUUID()}`;
          await deps.arquivos!.salvar(arquivo, bytes, "application/octet-stream");
          envio.partes.push({ numero: a.numero!, arquivo, hash, tamanho });
          await tx.salvar("vistoria_video_envio", envio.id, a.empresa, envio);
          return { ok: true };
        });
      }),
    );
    app.post(
      `${base}/:videoId/concluir`,
      proteger(async (req) => {
        const a = await contexto(req, true);
        const temporarios: string[] = [];
        const resultado = await deps.portal.transacao(a.tenant, async (tx) => {
          const envio = await tx.obter<Envio>("vistoria_video_envio", a.videoId!, a.empresa);
          if (!envio || envio.vistoriaId !== a.id || envio.autorId !== a.autorId || envio.papel !== a.papel)
            throw new ErroHttp(404, "Envio não encontrado.");
          const v = await tx.obter<Vistoria>("vistoria", a.id, a.empresa);
          if (!v) throw new ErroHttp(404, "Vistoria não encontrada.");
          if (envio.concluido) return { ok: true, id: envio.id };
          editavel(v);
          if (deps.agora().getTime() - Date.parse(envio.criadoEm) > 86400000)
            throw new ErroHttp(409, "Envio expirado.");
          if ((v.videos?.length ?? 0) >= 100) throw new ErroHttp(409, "Limite de vídeos atingido.");
          if (envio.dados.comodoNome && !v.comodos.some((c) => c.nome === envio.dados.comodoNome))
            throw new ErroHttp(409, "O ambiente mudou durante o envio. Inicie um novo envio.");
          if (envio.partes.length !== Math.ceil(envio.dados.tamanho / BLOCO))
            throw new ErroHttp(409, "Envio incompleto. Reenvie as partes restantes.");
          const partes = envio.partes.sort((x, y) => x.numero - y.numero);
          const buffers: Buffer[] = [];
          for (const p of partes) {
            const bytes = await deps.arquivos!.ler(p.arquivo);
            if (digest(bytes) !== p.hash) throw new ErroHttp(409, "Integridade do vídeo inválida. Reenvie o arquivo.");
            buffers.push(bytes);
          }
          const bytes = Buffer.concat(buffers);
          if (bytes.length !== envio.dados.tamanho || !formatoValido(bytes, envio.dados.mime))
            throw new ErroHttp(400, "Arquivo não corresponde ao formato de vídeo informado.");
          const arquivo = `${a.tenant}/${a.empresa}/${a.id}/${randomUUID()}`;
          await deps.arquivos!.salvar(arquivo, bytes, envio.dados.mime);
          const video: VideoVistoria = {
            ...envio.dados,
            id: envio.id,
            arquivo,
            hashSha256: digest(bytes),
            dataHora: deps.agora().toISOString(),
            enviadoPor: a.papel,
            autorId: a.autorId,
          };
          v.videos = [...(v.videos ?? []), video];
          v.atualizadoEm = video.dataHora;
          envio.concluido = true;
          temporarios.push(...envio.partes.map((p) => p.arquivo));
          await tx.salvar("vistoria", v.id, a.empresa, v);
          await tx.salvar("vistoria_video_envio", envio.id, a.empresa, envio);
          return { ok: true, id: video.id };
        });
        if (deps.arquivos?.apagar) await Promise.allSettled(temporarios.map((p) => deps.arquivos!.apagar!(p)));
        return resultado;
      }),
    );
    app.get(
      `${base}/:videoId/arquivo`,
      proteger(async (req, reply) => {
        const a = await contexto(req);
        const v = await deps.portal.transacao(a.tenant, (tx) => tx.obter<Vistoria>("vistoria", a.id, a.empresa));
        const video = v?.videos?.find((x) => x.id === a.videoId);
        if (!video) throw new ErroHttp(404, "Vídeo não encontrado.");
        if (!deps.arquivos) throw new ErroHttp(503, "Armazenamento indisponível.");
        const bytes = await deps.arquivos.ler(video.arquivo);
        reply.header("Cache-Control", "private, no-store").header("X-Content-Type-Options", "nosniff");
        return reply.type(video.mime).send(bytes);
      }),
    );
  }
}
