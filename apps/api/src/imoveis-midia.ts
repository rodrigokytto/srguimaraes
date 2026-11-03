import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import { STATUS_VISIVEIS } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { type ArmazemVideos, assinaturaVideo, BLOCO_VIDEO, LIMITE_VIDEO, streamVideo } from "./imoveis-midia-gcs.ts";

const entrada = z.object({
  site: z.string().min(2).max(120),
  imovelId: z.uuid(),
  nome: z.string().min(1).max(200),
  mime: z.enum(["video/mp4", "video/webm", "video/quicktime"]),
  tamanho: z.number().int().min(12).max(LIMITE_VIDEO),
});
interface Envio extends z.infer<typeof entrada> {
  id: string;
  usuarioId: string;
  empresaId: string;
  chave: string;
  sessao: string;
  criadoEm: number;
  concluido?: boolean;
}
class ErroMidia extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export async function registrarImoveisMidia(
  app: FastifyInstance,
  config: {
    repo: RepositorioImobiliaria;
    registros: RepositorioRegistros;
    armazenamento?: ArmazemVideos;
    sessao: (cabecalho: string | undefined) => Promise<Sessao | null>;
    habilitado: () => boolean;
  },
) {
  await app.register(async (rotas) => {
    rotas.setErrorHandler((e, _req, reply) => {
      if (e instanceof ErroMidia) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message });
      // Mensagens do provedor nunca expõem URI de sessão, objeto, credencial ou conteúdo.
      if ((e as { statusCode?: number }).statusCode === 413)
        return reply.code(413).send({ erro: "Bloco de vídeo acima do limite." });
      return reply.code(503).send({ erro: "Armazenamento indisponível. Confira o progresso e tente novamente." });
    });
    rotas.addHook("onRequest", async (req, reply) => {
      reply.header("cache-control", "no-store").header("x-content-type-options", "nosniff");
      if (!config.habilitado()) throw new ErroMidia(404, "Módulo indisponível.");
      if (req.method !== "GET" && req.method !== "HEAD" && req.headers["x-midia-request"] !== "1")
        throw new ErroMidia(403, "Solicitação não autorizada.");
    });
    async function equipe(req: FastifyRequest, site: string) {
      const s = await config.sessao(req.headers.authorization);
      if (!s) throw new ErroMidia(401, "Entre novamente para enviar vídeos.");
      if (!s.permissoes.includes("*") && !s.permissoes.includes("imobiliaria.imovel.gravar"))
        throw new ErroMidia(403, "Sem permissão para editar imóveis.");
      const alvo = await config.repo.resolverSite(site);
      const origem = await config.repo.resolverSite(s.site);
      if (
        !alvo ||
        !origem ||
        alvo.tenantId !== s.tenantId ||
        origem.tenantId !== s.tenantId ||
        alvo.empresaId !== origem.empresaId
      )
        throw new ErroMidia(404, "Site não encontrado.");
      return { s, alvo };
    }
    const armazem = () => {
      if (!config.armazenamento)
        throw new ErroMidia(503, "Envio de vídeos ainda não configurado. É possível cadastrar links HTTPS.");
      return config.armazenamento;
    };
    async function envio(req: FastifyRequest) {
      const { id } = z.object({ id: z.uuid() }).parse(req.params);
      const { site } = z.object({ site: z.string().min(2).max(120) }).parse(req.query);
      const escopo = await equipe(req, site);
      const e = await config.registros.transacao(escopo.s.tenantId, (tx) =>
        tx.obter<Envio>("imobiliaria.video.envio", id, escopo.alvo.empresaId),
      );
      if (!e || e.usuarioId !== escopo.s.usuarioId || e.criadoEm < Date.now() - 86400000)
        throw new ErroMidia(404, "Envio não encontrado ou expirado.");
      const i = await config.repo.obterImovel(escopo.s.tenantId, e.imovelId);
      if (!i || i.empresaId !== escopo.alvo.empresaId) throw new ErroMidia(404, "Imóvel não encontrado.");
      return { ...escopo, e };
    }
    const saida = (e: Envio, estado: { recebido: number; concluido: boolean }) => ({
      id: e.id,
      ...estado,
      tamanho: e.tamanho,
      bloco: BLOCO_VIDEO,
      url: estado.concluido ? `/api/imoveis-midia/${encodeURIComponent(e.site)}/${e.imovelId}/${e.id}` : null,
    });
    rotas.post("/api/imoveis-midia/envios", { bodyLimit: 4096 }, async (req) => {
      const d = entrada.parse(req.body);
      const { s, alvo } = await equipe(req, d.site);
      const i = await config.repo.obterImovel(s.tenantId, d.imovelId);
      if (!i || i.empresaId !== alvo.empresaId) throw new ErroMidia(404, "Salve o imóvel antes de enviar vídeos.");
      const storage = armazem();
      const id = randomUUID();
      const base = {
        ...d,
        site: alvo.chave,
        id,
        usuarioId: s.usuarioId,
        empresaId: alvo.empresaId,
        chave: `${s.tenantId}/${alvo.empresaId}/${i.id}/${id}`,
        criadoEm: Date.now(),
      };
      // Reserva a cota antes da chamada externa; sessões iniciadas não publicam nem anexam mídia.
      await config.registros.transacao(s.tenantId, async (tx) => {
        const recentes = (await tx.listar<Envio>("imobiliaria.video.envio", alvo.empresaId)).filter(
          (e) => e.usuarioId === s.usuarioId && e.criadoEm > Date.now() - 86400000,
        );
        if (recentes.length >= 20) throw new ErroMidia(429, "Limite diário de 20 envios por pessoa atingido.");
        await tx.salvar("imobiliaria.video.envio", id, alvo.empresaId, { ...base, sessao: "" });
      });
      const e: Envio = { ...base, sessao: await storage.iniciar(base.chave, d.mime, d.tamanho) };
      await config.registros.transacao(s.tenantId, (tx) => tx.salvar("imobiliaria.video.envio", id, alvo.empresaId, e));
      return saida(e, { recebido: 0, concluido: false });
    });
    rotas.get("/api/imoveis-midia/envios/:id", async (req) => {
      const { e } = await envio(req);
      return saida(e, await armazem().consultar(e.sessao, e.tamanho));
    });
    await rotas.register(async (blocos) => {
      blocos.addContentTypeParser(
        "application/octet-stream",
        { parseAs: "buffer", bodyLimit: BLOCO_VIDEO },
        (_req, b, pronto) => pronto(null, b),
      );
      blocos.put(
        "/api/imoveis-midia/envios/:id",
        {
          bodyLimit: BLOCO_VIDEO,
          // Confere sessão, permissão, empresa e autoria antes de carregar o bloco em memória.
          onRequest: async (req) => {
            await envio(req);
          },
        },
        async (req) => {
          const { e, s } = await envio(req);
          const bytes = req.body as Buffer;
          if (!Buffer.isBuffer(bytes) || !bytes.length) throw new ErroMidia(400, "Bloco de vídeo vazio.");
          const inicio = z.coerce.number().int().nonnegative().parse(req.headers["x-midia-inicio"]);
          const storage = armazem();
          const atual = await storage.consultar(e.sessao, e.tamanho);
          if (atual.concluido) return saida(e, atual);
          if (inicio !== atual.recebido) return saida(e, atual);
          if (
            inicio + bytes.length > e.tamanho ||
            (inicio + bytes.length < e.tamanho && bytes.length % (256 * 1024) !== 0)
          )
            throw new ErroMidia(400, "Tamanho de bloco inválido.");
          if (inicio === 0 && !assinaturaVideo(bytes, e.mime))
            throw new ErroMidia(415, "O arquivo não corresponde a um vídeo MP4, MOV ou WebM.");
          const novo = await storage.enviar(e.sessao, e.mime, inicio, e.tamanho, bytes);
          if (novo.concluido)
            await config.registros.transacao(s.tenantId, (tx) =>
              tx.salvar("imobiliaria.video.envio", e.id, e.empresaId, { ...e, concluido: true }),
            );
          return saida(e, novo);
        },
      );
    });
    rotas.get("/api/imoveis-midia/:site/:imovelId/:id", async (req, reply) => {
      const p = z.object({ site: z.string().min(2).max(120), imovelId: z.uuid(), id: z.uuid() }).parse(req.params);
      const s = await config.repo.resolverSite(p.site);
      if (!s) throw new ErroMidia(404, "Vídeo não encontrado.");
      const i = await config.repo.obterImovel(s.tenantId, p.imovelId);
      const url = `/api/imoveis-midia/${encodeURIComponent(s.chave)}/${p.imovelId}/${p.id}`;
      if (
        !i ||
        i.empresaId !== s.empresaId ||
        !STATUS_VISIVEIS.includes(i.status) ||
        !i.videos?.some((v) => v.url === url)
      )
        throw new ErroMidia(404, "Vídeo não publicado.");
      const e = await config.registros.transacao(s.tenantId, (tx) =>
        tx.obter<Envio>("imobiliaria.video.envio", p.id, s.empresaId),
      );
      if (!e || e.imovelId !== i.id) throw new ErroMidia(404, "Vídeo não encontrado.");
      const range = req.headers.range;
      if (range && !/^bytes=\d*-\d*$/.test(range)) throw new ErroMidia(416, "Intervalo inválido.");
      const r = await armazem().abrir(e.chave, range);
      if (r.status === 416)
        return reply
          .code(416)
          .header("content-range", r.headers.get("content-range") ?? `bytes */${e.tamanho}`)
          .send();
      if (!r.ok || !r.body) throw new ErroMidia(404, "Vídeo indisponível.");
      for (const h of ["content-length", "content-range"]) if (r.headers.has(h)) reply.header(h, r.headers.get(h)!);
      return reply.code(r.status).header("accept-ranges", "bytes").type(e.mime).send(streamVideo(r));
    });
  });
}
