import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Sessao } from "./acesso.ts";
import type { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { ErroOAuthMercadoLivre, RETORNO_MERCADO_LIVRE } from "./mercadolivre-oauth.ts";

const COOKIE = "__Secure-casanova-ml";
const PATH = "/integracoes/mercadolivre/callback";
export function registrarMercadoLivre(
  app: FastifyInstance,
  c: {
    oauth: ReturnType<typeof criarOAuthMercadoLivre>;
    sessao: (header: string | undefined) => Promise<Sessao | null>;
  },
) {
  const autorizar = async (header: string | undefined, escrita = false) => {
    const s = await c.sessao(header);
    if (!s) return null;
    const tem = (p: string) => s.permissoes.includes("*") || s.permissoes.includes(p);
    return tem("construtora.orcar") && (!escrita || tem("automacao.administrar")) ? s : null;
  };
  app.get("/painel/mercadolivre", async (req, reply) => {
    const s = await autorizar(req.headers.authorization);
    if (!s) return reply.code(401).send({ erro: "Acesso de orçamento necessário." });
    reply.header("cache-control", "no-store");
    try {
      return await c.oauth.estado(s.tenantId);
    } catch {
      return reply.code(503).send({ erro: "Não foi possível conferir a conexão." });
    }
  });
  app.post("/painel/mercadolivre/iniciar", async (req, reply) => {
    const s = await autorizar(req.headers.authorization, true);
    if (!s) return reply.code(403).send({ erro: "Acesso de orçamento e administração necessário." });
    if (
      req.headers.origin !== new URL(RETORNO_MERCADO_LIVRE).origin ||
      (req.body as { confirmado?: boolean })?.confirmado !== true
    )
      return reply.code(400).send({ erro: "Inicie pelo domínio principal e confirme a autorização." });
    try {
      const inicio = await c.oauth.iniciar(s.tenantId, s.usuarioId);
      reply
        .header("cache-control", "no-store")
        .header("set-cookie", `${COOKIE}=${inicio.cookie}; Path=${PATH}; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
      return { url: inicio.url };
    } catch {
      return reply
        .code(409)
        .send({ erro: "Conexão indisponível. Confira Client ID, segredo no cofre e configuração da aplicação." });
    }
  });
  app.post("/painel/mercadolivre/desconectar", async (req, reply) => {
    const s = await autorizar(req.headers.authorization, true);
    if (!s) return reply.code(403).send({ erro: "Acesso de orçamento e administração necessário." });
    if (
      req.headers.origin !== new URL(RETORNO_MERCADO_LIVRE).origin ||
      (req.body as { confirmado?: boolean })?.confirmado !== true
    )
      return reply.code(400).send({ erro: "Confirme a desconexão pelo domínio principal." });
    try {
      await c.oauth.desconectar(s.tenantId, s.usuarioId);
      return { desconectado: true };
    } catch {
      return reply.code(409).send({ erro: "Não foi possível desconectar a conta." });
    }
  });
  app.get(PATH, { logLevel: "silent" }, async (req, reply) => {
    reply
      .header("cache-control", "no-store")
      .header("referrer-policy", "no-referrer")
      .header("set-cookie", `${COOKIE}=; Path=${PATH}; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    const q = req.query as Record<string, string | undefined>,
      cookie =
        (req.headers.cookie ?? "")
          .split(";")
          .map((x) => x.trim())
          .find((x) => x.startsWith(`${COOKIE}=`))
          ?.slice(COOKIE.length + 1) ?? "";
    const falhar = (motivo: string) => {
      const referencia = randomUUID();
      // Somente categoria controlada e referência aleatória: nunca código, state, cookie, corpo ou erro bruto.
      app.log.warn({ evento: "mercadolivre.oauth.falhou", motivo, referencia }, "Autorização não concluída.");
      return reply
        .code(303)
        .header(
          "location",
          `/plataforma/construtora/suprimentos?mercadolivre=erro&motivo=${motivo}&referencia=${referencia}`,
        )
        .send();
    };
    if (q.error || typeof q.state !== "string" || typeof q.code !== "string")
      return falhar(q.error ? "provedor" : "invalida");
    try {
      await c.oauth.concluir(q.state, q.code, cookie);
      return reply.code(303).header("location", "/plataforma/construtora/suprimentos?mercadolivre=conectado").send();
    } catch (erro) {
      return falhar(erro instanceof ErroOAuthMercadoLivre ? erro.motivo : "interna");
    }
  });
}
