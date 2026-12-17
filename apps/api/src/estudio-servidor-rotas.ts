import { createReadStream } from "node:fs";
import { resolve, sep } from "node:path";
import type { FastifyInstance } from "fastify";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { type ArquivosEstudio, chaveArquivo } from "./estudio-arquivos.ts";
import type { SintetizarLocucao } from "./estudio-locucao.ts";
import { ErroEstudioServidor, type FilaEstudioServidor } from "./estudio-servidor.ts";

export async function registrarExecutorEstudio(
  app: FastifyInstance,
  c: {
    fila: FilaEstudioServidor;
    arquivos: ArquivosEstudio;
    conta: string;
    audiencia: string;
    raizSite: string;
    locucao?: SintetizarLocucao;
    verificar?: (
      token: string,
    ) => Promise<{ email?: string; email_verified?: boolean; aud?: string; iss?: string; exp?: number }>;
  },
) {
  const google = new OAuth2Client();
  await app.register(async (r) => {
    r.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, (_req, body, done) => done(null, body));
    r.setErrorHandler((e, _req, reply) => {
      if (e instanceof ErroEstudioServidor) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof z.ZodError) return reply.code(400).send({ erro: "Dados do processador inválidos." });
      return reply.code(503).send({ erro: "Processador indisponível." });
    });
    r.addHook("onRequest", async (req, reply) => {
      reply.header("cache-control", "no-store");
      const auth = req.headers.authorization;
      if (!auth?.startsWith("Bearer ") || auth.length > 12000)
        return reply.code(401).send({ erro: "Identidade do processador necessária." });
      try {
        const d = c.verificar
          ? await c.verificar(auth.slice(7))
          : (await google.verifyIdToken({ idToken: auth.slice(7), audience: c.audiencia })).getPayload();
        if (
          d?.email !== c.conta ||
          d.email_verified !== true ||
          d.aud !== c.audiencia ||
          !["accounts.google.com", "https://accounts.google.com"].includes(d.iss ?? "") ||
          !d.exp ||
          d.exp * 1000 < Date.now()
        )
          throw Error();
      } catch {
        return reply.code(403).send({ erro: "Identidade do processador não autorizada." });
      }
    });
    const params = (p: unknown) => z.object({ tenant: z.uuid(), empresa: z.uuid(), id: z.uuid() }).parse(p);
    const base = "/api/estudio/executor/:tenant/:empresa/:id";
    r.post(`${base}/assumir`, { bodyLimit: 1024 }, async (req) => {
      const p = params(req.params),
        d = z.object({ execucao: z.string().min(1).max(128) }).parse(req.body);
      return c.fila.assumir(p.tenant, p.empresa, p.id, d.execucao);
    });
    r.get(`${base}/arquivos/:ativo`, async (req, reply) => {
      const p = params(req.params),
        { ativo } = z.object({ ativo: z.uuid() }).parse(req.params),
        t = await c.fila.obter(p.tenant, p.empresa, p.id),
        a = t.projeto.ativos.find((a) => a.id === ativo);
      if (!a) return reply.code(404).send({ erro: "Referência fora deste trabalho." });
      const key = chaveArquivo(p.tenant, p.empresa, t.projeto.id, a.id);
      reply.header("content-type", a.mime);
      return reply.send(c.arquivos.abrir ? await c.arquivos.abrir(key) : await c.arquivos.ler(key));
    });
    r.get(`${base}/locucao`, async (req, reply) => {
      const p = params(req.params);
      const trabalho = await c.fila.obter(p.tenant, p.empresa, p.id);
      const projeto = await c.fila.conferirRevisao(p.tenant, p.empresa, p.id);
      const edicao = trabalho.projeto.edicao;
      if (!c.locucao || !edicao?.narracaoAutomatica || edicao.vozNeural === "nenhuma" || projeto.vozId)
        return reply.code(404).send({ erro: "Locução neural indisponível neste trabalho." });
      if (trabalho.estado !== "processando") throw new ErroEstudioServidor("A produção não está ativa.");
      const { wav, falas } = await c.locucao(
        {
          texto:
            trabalho.projeto.narracao.trim() ||
            `Confira as imagens deste projeto. Para saber mais, fale com ${trabalho.marca.marca.nomeCurto}.`,
          voz: edicao.vozNeural ?? "francisca",
          velocidade: edicao.velocidadeVoz ?? 1,
          tom: edicao.tomVoz,
        },
        !!edicao.tourCinema && edicao.legendas,
      );
      return { wav: wav.toString("base64"), falas };
    });
    r.get(`${base}/logo`, async (req, reply) => {
      const p = params(req.params),
        t = await c.fila.obter(p.tenant, p.empresa, p.id),
        logo = t.marca.marca.logoClaroUrl ?? t.marca.marca.logoUrl;
      if (!logo?.startsWith("/") || logo.startsWith("//")) return reply.code(404).send();
      const raiz = resolve(c.raizSite),
        caminho = resolve(raiz, logo.replace(/^\/+/, ""));
      if (!caminho.startsWith(raiz + sep)) return reply.code(404).send();
      return reply.send(createReadStream(caminho));
    });
    r.get(`${base}/trilha-marca`, async (req, reply) => {
      const p = params(req.params);
      const t = await c.fila.obter(p.tenant, p.empresa, p.id);
      if (t.site !== "guimaraes" || !t.projeto.imovelId || !t.projeto.edicao?.tourCinema) return reply.code(404).send();
      return reply.type("audio/mpeg").send(createReadStream(resolve(c.raizSite, "videos/acervo/trilha_guimaraes.mp3")));
    });
    r.post(`${base}/progresso`, { bodyLimit: 4096 }, async (req) => {
      const p = params(req.params),
        d = z
          .object({
            progresso: z.number().min(0).max(99),
            etapa: z.string().min(1).max(180),
            erro: z.string().max(300).optional(),
          })
          .parse(req.body);
      await c.fila.progresso(p.tenant, p.empresa, p.id, d.progresso, d.etapa, d.erro);
      return { ok: true };
    });
    r.put(`${base}/variantes/:variante/partes/:indice`, { bodyLimit: 8 * 1024 * 1024 }, async (req) => {
      const p = params(req.params),
        d = z.object({ variante: z.uuid(), indice: z.coerce.number().int().min(0).max(19) }).parse(req.params),
        q = z.object({ total: z.coerce.number().int().min(1).max(20) }).parse(req.query);
      if (!Buffer.isBuffer(req.body)) throw new ErroEstudioServidor("Envie dados binários.");
      await c.fila.parte(p.tenant, p.empresa, p.id, d.variante, d.indice, q.total, req.body);
      return { ok: true };
    });
    r.post(`${base}/variantes/:variante/concluir`, { bodyLimit: 4096 }, async (req) => {
      const p = params(req.params),
        { variante } = z.object({ variante: z.uuid() }).parse(req.params),
        d = z
          .object({
            sha256: z.string().regex(/^[a-f0-9]{64}$/),
            largura: z.number().int(),
            altura: z.number().int(),
            quadros: z.number().int(),
            fps: z.literal(30),
            duracao: z.number(),
            codec: z.literal("h264"),
            audio: z.literal("aac"),
          })
          .parse(req.body),
        t = await c.fila.obter(p.tenant, p.empresa, p.id),
        v = t.variantes.find((v) => v.id === variante);
      const [w, h] =
        t.projeto.formato === "vertical"
          ? [1080, 1920]
          : t.projeto.formato === "horizontal"
            ? [1920, 1080]
            : [1080, 1080];
      if (
        !v ||
        d.largura !== w ||
        d.altura !== h ||
        Math.abs(d.duracao - v.duracao) > 0.04 ||
        d.quadros !== v.duracao * 30
      )
        throw new ErroEstudioServidor("A validação técnica do filme não passou.");
      await c.fila.montarVariante(p.tenant, p.empresa, p.id, variante, d.sha256);
      return { ok: true };
    });
    r.post(`${base}/concluir`, { bodyLimit: 1024 }, async (req) => {
      const p = params(req.params);
      await c.fila.concluir(p.tenant, p.empresa, p.id);
      return { ok: true };
    });
  });
}
