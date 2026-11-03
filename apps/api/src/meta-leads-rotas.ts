import { timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { type criarEntradaLeadsMeta, ErroAssinaturaMeta } from "./meta-leads.ts";

export async function registrarLeadsMeta(
  app: FastifyInstance,
  c: {
    entrada?: ReturnType<typeof criarEntradaLeadsMeta>;
    sessao: (header?: string) => Promise<Sessao | null>;
    empresas: { tenantId: string; empresaId: string }[];
    workerToken?: string;
  },
) {
  await app.register(async (rotas) => {
    rotas.removeAllContentTypeParsers();
    rotas.addContentTypeParser("*", { parseAs: "buffer", bodyLimit: 256000 }, (_req, corpo, pronto) =>
      pronto(null, corpo),
    );
    rotas.get("/integracoes/meta/webhook", { logLevel: "silent" }, async (req, reply) => {
      reply.header("cache-control", "no-store");
      if (!c.entrada) return reply.code(503).send({ erro: "Integração Meta não configurada." });
      const desafio = c.entrada.verificar(req.query as Record<string, unknown>);
      return desafio === null
        ? reply.code(403).send({ erro: "Verificação recusada." })
        : reply.type("text/plain").send(desafio);
    });
    rotas.post("/integracoes/meta/webhook", { logLevel: "silent" }, async (req, reply) => {
      reply.header("cache-control", "no-store");
      if (!c.entrada) return reply.code(503).send({ erro: "Integração Meta não configurada." });
      try {
        const assinatura = req.headers["x-hub-signature-256"];
        return await c.entrada.receber(
          Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0),
          typeof assinatura === "string" ? assinatura : undefined,
        );
      } catch (e) {
        const status =
          e instanceof ErroAssinaturaMeta ? 403 : e instanceof z.ZodError || e instanceof SyntaxError ? 400 : 503;
        return reply.code(status).send({ erro: "Recepção Meta não concluída." });
      }
    });
  });
  const empresa = z.object({ empresaId: z.uuid() }).strict();
  const autorizar = async (header?: string) => {
    const s = await c.sessao(header);
    return s && (s.permissoes.includes("*") || s.permissoes.includes("automacao.administrar")) ? s : null;
  };
  app.get("/painel/meta/leads/empresas", { logLevel: "silent" }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const s = await autorizar(req.headers.authorization);
    if (!s) return reply.code(403).send({ erro: "Administração necessária." });
    const conexoes = [];
    for (const e of c.empresas.filter((e) => e.tenantId === s.tenantId))
      conexoes.push({
        empresaId: e.empresaId,
        formularios: c.entrada ? await c.entrada.estado(e.tenantId, e.empresaId) : [],
      });
    return { configurado: !!c.entrada, workerPreparado: !!c.workerToken, conexoes };
  });
  app.get("/painel/meta/leads/estado", { logLevel: "silent" }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const s = await autorizar(req.headers.authorization);
    if (!s) return reply.code(403).send({ erro: "Administração necessária." });
    const q = empresa.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ erro: "Empresa inválida." });
    return {
      configurado: !!c.entrada,
      formularios: c.entrada ? await c.entrada.estado(s.tenantId, q.data.empresaId) : [],
      workerPreparado: !!c.workerToken,
      homologacaoExterna: "pendente_de_evidencia",
    };
  });
  app.post("/painel/meta/leads/controle", { logLevel: "silent" }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const s = await autorizar(req.headers.authorization);
    if (!s) return reply.code(403).send({ erro: "Administração necessária." });
    const q = empresa
      .extend({ habilitado: z.boolean(), versao: z.number().int().nonnegative(), confirmado: z.literal(true) })
      .strict()
      .safeParse(req.body);
    if (!q.success) return reply.code(400).send({ erro: "Confirme a empresa, ação e versão atual." });
    if (!c.entrada) return reply.code(503).send({ erro: "Integração Meta não configurada." });
    try {
      return await c.entrada.configurar(
        s.tenantId,
        q.data.empresaId,
        q.data.habilitado,
        q.data.versao,
        s.usuarioId ?? "operador",
      );
    } catch {
      return reply.code(409).send({ erro: "Controle não alterado. Confira configuração e versão." });
    }
  });
  app.post("/painel/meta/leads/processar", { logLevel: "silent" }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const s = await autorizar(req.headers.authorization);
    if (!s) return reply.code(403).send({ erro: "Administração necessária." });
    const q = empresa.safeParse(req.body);
    if (!q.success) return reply.code(400).send({ erro: "Empresa inválida." });
    if (!c.entrada) return reply.code(503).send({ erro: "Integração Meta não configurada." });
    return c.entrada.processar(s.tenantId, q.data.empresaId);
  });
  app.post("/interno/meta/leads/processar", { logLevel: "silent" }, async (req, reply) => {
    const recebido = Buffer.from(req.headers.authorization ?? ""),
      esperado = Buffer.from(`Bearer ${c.workerToken ?? ""}`);
    if (!c.workerToken || recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado))
      return reply.code(403).send({ erro: "Agendador não autorizado." });
    if (!c.entrada) return reply.code(503).send({ erro: "Integração Meta não configurada." });
    let processados = 0;
    for (const e of c.empresas) processados += (await c.entrada.processar(e.tenantId, e.empresaId)).processados;
    return { processados };
  });
}
