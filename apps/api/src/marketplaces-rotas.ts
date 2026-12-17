/**
 * Rotas do hub de marketplaces do ERP (Mercado Livre como vendedor).
 *
 * - `/api/erp/vendas/marketplaces/*` exigem sessão (401) e permissão (403); a empresa vem do site da sessão.
 * - Sem a aplicação de vendedor configurada, o hub responde 503 com o motivo, nunca números fixos.
 * - Retorno do OAuth e notificações não vão para o log com endereço (código, state e segredo ficam fora).
 */
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { ErroMarketplace, type MarketplaceMercadoLivre } from "./marketplaces-mercadolivre.ts";
import { ErroOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { ErroApiMercadoLivre } from "./mercadolivre-vendedor-cliente.ts";

export const ROTA_NOTIFICACOES_ML = "/integracoes/mercadolivre/notificacoes";
const COOKIE = "__Secure-guimaraes-ml-vendedor";
const TELA = "/plataforma/erp";

const LER = ["*", "acesso.gerenciar", "erp.marketplaces", "financeiro.ler", "financeiro.operar", "financeiro.admin"];
const GRAVAR = ["*", "acesso.gerenciar", "erp.marketplaces"];

/** Outros canais ainda sem integração: aparecem como tal, sem número. */
const SEM_INTEGRACAO = [
  { canal: "shopee", nome: "Shopee", configurado: false, estado: "sem_integracao" },
  { canal: "magalu", nome: "Magazine Luiza", configurado: false, estado: "sem_integracao" },
] as const;

export interface ConfigMarketplacesRotas {
  servico: MarketplaceMercadoLivre;
  oauth: {
    configurado: boolean;
    retorno: string;
    iniciar(tenant: string, ator: string, empresa: string): Promise<{ url: string; cookie: string }>;
    concluir(state: string, code: string, cookie: string): Promise<void>;
    desconectar(tenant: string, ator: string, empresa: string): Promise<void>;
  };
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  /** Segredo que vai na URL de notificação cadastrada no Mercado Livre. Sem ele, a rota responde 503. */
  segredoNotificacoes?: string;
  /** Roda o processamento depois de responder 200 ao Mercado Livre (que espera resposta rápida). */
  agendar?: (tarefa: () => Promise<void>) => void;
}

const confirmado = z.object({ confirmado: z.literal(true) }).strict();
const corpoSincronizar = z
  .object({
    confirmado: z.literal(true),
    pedidos: z.boolean().default(true),
    anuncios: z.boolean().default(true),
    completo: z.boolean().default(false),
  })
  .strict();
const corpoEstoque = z
  .object({ simular: z.boolean(), atualizarPreco: z.boolean().default(false), confirmado: z.literal(true).optional() })
  .strict()
  .refine((c) => c.simular || c.confirmado, { message: "Confirme a atualização no Mercado Livre." });

const igual = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export async function registrarMarketplacesRotas(app: FastifyInstance, c: ConfigMarketplacesRotas) {
  const agendar =
    c.agendar ??
    ((tarefa: () => Promise<void>) => {
      setImmediate(() => {
        tarefa().catch(() =>
          app.log.warn({ evento: "mercadolivre.notificacao.falhou" }, "Notificação não processada."),
        );
      });
    });
  const caminhoRetorno = new URL(c.oauth.retorno).pathname;
  const origemPermitida = new URL(c.oauth.retorno).origin;
  const recentes = new Map<string, number>();

  const contexto = async (req: FastifyRequest, reply: FastifyReply, gravar: boolean) => {
    reply.header("cache-control", "no-store");
    const s = await c.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ erro: "Entre no painel da equipe." });
      return null;
    }
    if (!s.permissoes.some((p) => (gravar ? GRAVAR : LER).includes(p))) {
      reply
        .code(403)
        .send({ erro: gravar ? "Sem permissão para operar marketplaces." : "Sem permissão para ver marketplaces." });
      return null;
    }
    const site = await c.resolverSite(s.site);
    if (!site || site.tenantId !== s.tenantId) {
      reply.code(403).send({ erro: "O site da sessão não pertence a esta empresa." });
      return null;
    }
    return { tenant: site.tenantId, empresa: site.empresaId, ator: s.usuarioId };
  };
  const falha = (reply: FastifyReply, e: unknown) => {
    if (e instanceof ErroMarketplace) return reply.code(e.status).send({ erro: e.message });
    if (e instanceof ErroApiMercadoLivre)
      return reply
        .code(e.motivo === "limite" ? 429 : e.motivo === "token" || e.motivo === "permissao" ? 409 : 502)
        .send({ erro: e.message, motivo: e.motivo });
    if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message ?? "Dados inválidos." });
    app.log.warn({ evento: "marketplaces.falhou", nome: e instanceof Error ? e.name : "erro" }, "Falha no hub.");
    return reply.code(500).send({ erro: "Não foi possível concluir a operação no marketplace." });
  };
  const limitar = (chave: string, reply: FastifyReply) => {
    const agora = Date.now();
    for (const [k, ate] of recentes) if (ate <= agora) recentes.delete(k);
    if (recentes.has(chave)) {
      reply.code(429).header("retry-after", "60").send({ erro: "Aguarde um minuto entre operações desta empresa." });
      return false;
    }
    recentes.set(chave, agora + 60_000);
    return true;
  };

  app.get("/api/erp/vendas/marketplaces/hub", async (req, reply) => {
    const ctx = await contexto(req, reply, false);
    if (!ctx) return;
    try {
      const mercadoLivre = await c.servico.estado(ctx.tenant, ctx.empresa);
      const corpo = { empresaId: ctx.empresa, marketplaces: [mercadoLivre, ...SEM_INTEGRACAO] };
      if (!c.oauth.configurado)
        return reply.code(503).send({
          erro: "Integração com marketplaces indisponível: falta a aplicação de vendedor do Mercado Livre (MERCADO_LIVRE_VENDEDOR_CLIENT_ID e segredo).",
          ...corpo,
        });
      return corpo;
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.get("/api/erp/vendas/marketplaces/mercadolivre/vendas", async (req, reply) => {
    const ctx = await contexto(req, reply, false);
    if (!ctx) return;
    if (!c.oauth.configurado)
      return reply.code(503).send({ erro: "Aplicação de vendedor do Mercado Livre não configurada." });
    return { vendas: await c.servico.vendas(ctx.tenant, ctx.empresa) };
  });

  app.post("/api/erp/vendas/marketplaces/mercadolivre/conectar", async (req, reply) => {
    const ctx = await contexto(req, reply, true);
    if (!ctx) return;
    if (!c.oauth.configurado)
      return reply.code(503).send({ erro: "Aplicação de vendedor do Mercado Livre não configurada." });
    if (req.headers.origin !== origemPermitida || !confirmado.safeParse(req.body).success)
      return reply.code(400).send({ erro: "Inicie pelo domínio principal e confirme a autorização." });
    try {
      const inicio = await c.oauth.iniciar(ctx.tenant, ctx.ator, ctx.empresa);
      reply.header(
        "set-cookie",
        `${COOKIE}=${inicio.cookie}; Path=${caminhoRetorno}; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      );
      return { url: inicio.url };
    } catch {
      return reply
        .code(409)
        .send({ erro: "Conexão indisponível. Só administrador vigente conecta a conta da empresa." });
    }
  });

  app.post("/api/erp/vendas/marketplaces/mercadolivre/desconectar", async (req, reply) => {
    const ctx = await contexto(req, reply, true);
    if (!ctx) return;
    if (req.headers.origin !== origemPermitida || !confirmado.safeParse(req.body).success)
      return reply.code(400).send({ erro: "Confirme a desconexão pelo domínio principal." });
    try {
      await c.oauth.desconectar(ctx.tenant, ctx.ator, ctx.empresa);
      return { desconectado: true };
    } catch {
      return reply.code(409).send({ erro: "Não foi possível desconectar a conta." });
    }
  });

  app.post("/api/erp/vendas/marketplaces/mercadolivre/sincronizar", async (req, reply) => {
    const ctx = await contexto(req, reply, true);
    if (!ctx) return;
    const corpo = corpoSincronizar.safeParse(req.body);
    if (!corpo.success) return reply.code(400).send({ erro: "Confirme a sincronização." });
    if (!limitar(`sincronizar:${ctx.empresa}`, reply)) return;
    try {
      return {
        pedidos: corpo.data.pedidos
          ? await c.servico.sincronizarPedidos(ctx.tenant, ctx.empresa, { completo: corpo.data.completo })
          : null,
        anuncios: corpo.data.anuncios ? await c.servico.sincronizarAnuncios(ctx.tenant, ctx.empresa) : null,
      };
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.post("/api/erp/vendas/marketplaces/mercadolivre/estoque-preco", async (req, reply) => {
    const ctx = await contexto(req, reply, true);
    if (!ctx) return;
    const corpo = corpoEstoque.safeParse(req.body);
    if (!corpo.success) return reply.code(400).send({ erro: corpo.error.issues[0]?.message ?? "Dados inválidos." });
    try {
      if (corpo.data.simular)
        return await c.servico.planejarEstoquePreco(ctx.tenant, ctx.empresa, { preco: corpo.data.atualizarPreco });
      if (!limitar(`estoque:${ctx.empresa}`, reply)) return;
      return await c.servico.aplicarEstoquePreco(ctx.tenant, ctx.empresa, ctx.ator, {
        preco: corpo.data.atualizarPreco,
      });
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.get(caminhoRetorno, { logLevel: "silent" }, async (req, reply) => {
    reply
      .header("cache-control", "no-store")
      .header("referrer-policy", "no-referrer")
      .header("set-cookie", `${COOKIE}=; Path=${caminhoRetorno}; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    const q = req.query as Record<string, string | undefined>;
    const cookie =
      (req.headers.cookie ?? "")
        .split(";")
        .map((x) => x.trim())
        .find((x) => x.startsWith(`${COOKIE}=`))
        ?.slice(COOKIE.length + 1) ?? "";
    const falhar = (motivo: string) => {
      const referencia = randomUUID();
      app.log.warn({ evento: "mercadolivre.vendedor.oauth.falhou", motivo, referencia }, "Autorização não concluída.");
      return reply
        .code(303)
        .header("location", `${TELA}?marketplaces=mercadolivre&situacao=erro&motivo=${motivo}&referencia=${referencia}`)
        .send();
    };
    if (q.error || typeof q.state !== "string" || typeof q.code !== "string")
      return falhar(q.error ? "provedor" : "invalida");
    try {
      await c.oauth.concluir(q.state, q.code, cookie);
      return reply.code(303).header("location", `${TELA}?marketplaces=mercadolivre&situacao=conectado`).send();
    } catch (erro) {
      return falhar(erro instanceof ErroOAuthMercadoLivre ? erro.motivo : "interna");
    }
  });

  app.post(ROTA_NOTIFICACOES_ML, { logLevel: "silent", bodyLimit: 16_384 }, async (req, reply) => {
    if (!c.segredoNotificacoes || c.segredoNotificacoes.length < 24)
      return reply.code(503).send({ erro: "Notificações do Mercado Livre desligadas." });
    const chave = (req.query as { chave?: unknown })?.chave;
    if (typeof chave !== "string" || chave.length > 200 || !igual(chave, c.segredoNotificacoes))
      return reply.code(401).send({ erro: "Origem não reconhecida." });
    const r = await c.servico.receberNotificacao(req.body);
    if (!r.aceita) {
      app.log.warn({ evento: "mercadolivre.notificacao.recusada", motivo: r.motivo }, "Notificação recusada.");
      if (r.motivo === "conta") return { recebida: true, ignorada: true };
      return reply.code(r.motivo === "aplicacao" ? 403 : 400).send({ erro: "Notificação recusada.", motivo: r.motivo });
    }
    if (!r.repetida) agendar(r.processar);
    return { recebida: true, repetida: r.repetida };
  });
}
