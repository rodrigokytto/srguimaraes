/**
 * Rotas das ordens de serviço da loja Resolve.
 * - Públicas (sem login, com limite por IP): criar pedido e acompanhar pelo protocolo + 4 dígitos do telefone.
 * - Equipe (login + `portal.gerenciar`): listar, agendar, avançar status e registrar cobrança.
 * Nada de dado pessoal em log ou URL: o protocolo e o telefone vão no corpo.
 */
import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { ErroOrdemResolve, type ServicoOrdensResolve, STATUS_OS } from "@plataforma/mod-portal";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

type Sessao = { tenantId: string; usuarioId: string; site: string; permissoes: string[] };

export function registrarOrdensResolve(
  app: FastifyInstance,
  c: {
    servico: ServicoOrdensResolve;
    repositorio: RepositorioRegistros;
    resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string; chave: string } | null>;
    sessaoEquipe: (cabecalho: string | undefined) => Promise<Sessao | null>;
    habilitado: () => boolean;
  },
) {
  const site = z.string().trim().min(2).max(120);
  const responder = (reply: FastifyReply, e: unknown) => {
    if (e instanceof ErroOrdemResolve) return reply.code(e.status).send({ erro: e.message });
    if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message ?? "Dados inválidos." });
    throw e;
  };
  /** 20 pedidos ou consultas por IP a cada 15 minutos. */
  const limitar = async (req: FastifyRequest, tenant: string, acao: string) => {
    const chave = createHash("sha256").update(`resolve-${acao}:${req.ip}`).digest("hex");
    const agora = Date.now();
    const ok = await c.repositorio.transacao(tenant, async (tx) => {
      const r0 = await tx.obter<{ n: number; ate: number }>("limite_resolve", chave);
      const r = r0 && r0.ate > agora ? r0 : { n: 0, ate: agora + 15 * 60_000 };
      if (r.n >= 20) return false;
      r.n++;
      await tx.salvar("limite_resolve", chave, null, r);
      return true;
    });
    if (!ok) throw new ErroOrdemResolve("Muitas tentativas. Aguarde alguns minutos.", 429);
  };
  const escopoPublico = async (chave: string) => {
    const s = await c.resolverSite(chave);
    if (!s) throw new ErroOrdemResolve("Loja não encontrada.", 404);
    return s;
  };
  const escopoEquipe = async (req: FastifyRequest) => {
    const s = await c.sessaoEquipe(req.headers.authorization);
    if (!s) throw new ErroOrdemResolve("Entre no painel da equipe.", 401);
    if (!s.permissoes.includes("portal.gerenciar") && !s.permissoes.includes("*"))
      throw new ErroOrdemResolve("Acesso não autorizado.", 403);
    const chave = site.parse((req.query as { site?: string }).site ?? s.site);
    const loja = await c.resolverSite(chave);
    if (!loja || loja.tenantId !== s.tenantId) throw new ErroOrdemResolve("Empresa não disponível.", 404);
    return { tenant: s.tenantId, empresa: loja.empresaId, autor: s.usuarioId };
  };

  app.register(async (rotas) => {
    rotas.addHook("onRequest", async (_req, reply) => {
      if (!c.habilitado()) return reply.code(404).send({ erro: "Indisponível." });
    });

    rotas.post("/api/publico/resolve/ordens", { bodyLimit: 8192 }, async (req, reply) => {
      try {
        const { site: chave, ...dados } = z.object({ site }).passthrough().parse(req.body);
        const s = await escopoPublico(chave);
        await limitar(req, s.tenantId, "criar");
        return await c.servico.criar(s.tenantId, s.empresaId, dados);
      } catch (e) {
        return responder(reply, e);
      }
    });
    rotas.post("/api/publico/resolve/acompanhar", { bodyLimit: 1024 }, async (req, reply) => {
      try {
        const d = z
          .object({ site, protocolo: z.string().trim().toUpperCase(), final: z.string().regex(/^\d{4}$/) })
          .parse(req.body);
        const s = await escopoPublico(d.site);
        await limitar(req, s.tenantId, "acompanhar");
        return await c.servico.acompanhar(s.tenantId, s.empresaId, d.protocolo, d.final);
      } catch (e) {
        return responder(reply, e);
      }
    });

    rotas.get("/api/gestao-portal/resolve/ordens", async (req, reply) => {
      try {
        const e = await escopoEquipe(req);
        const status = z
          .enum(STATUS_OS)
          .optional()
          .parse((req.query as { status?: string }).status || undefined);
        return await c.servico.listar(e.tenant, e.empresa, { status });
      } catch (err) {
        return responder(reply, err);
      }
    });
    const protocolo = (req: FastifyRequest) =>
      z
        .string()
        .regex(/^RES-\d{4}-\d{6}$/)
        .parse((req.params as { protocolo: string }).protocolo);
    rotas.post("/api/gestao-portal/resolve/ordens/:protocolo/agendar", async (req, reply) => {
      try {
        const e = await escopoEquipe(req);
        return await c.servico.agendar(e.tenant, e.empresa, protocolo(req), e.autor, req.body);
      } catch (err) {
        return responder(reply, err);
      }
    });
    rotas.post("/api/gestao-portal/resolve/ordens/:protocolo/avancar", async (req, reply) => {
      try {
        const e = await escopoEquipe(req);
        const d = z
          .object({
            para: z.enum(STATUS_OS),
            notaPublica: z.string().max(300).optional(),
            notaInterna: z.string().max(1000).optional(),
          })
          .parse(req.body);
        return await c.servico.avancar(e.tenant, e.empresa, protocolo(req), e.autor, d.para, {
          publica: d.notaPublica,
          interna: d.notaInterna,
        });
      } catch (err) {
        return responder(reply, err);
      }
    });
    rotas.post("/api/gestao-portal/resolve/ordens/:protocolo/cobranca", async (req, reply) => {
      try {
        const e = await escopoEquipe(req);
        const d = z.object({ url: z.string().url().max(500), forma: z.string().min(2).max(40) }).parse(req.body);
        return await c.servico.registrarCobranca(e.tenant, e.empresa, protocolo(req), e.autor, d);
      } catch (err) {
        return responder(reply, err);
      }
    });
    rotas.post("/api/gestao-portal/resolve/ordens/:protocolo/paga", async (req, reply) => {
      try {
        const e = await escopoEquipe(req);
        return await c.servico.marcarPaga(e.tenant, e.empresa, protocolo(req), e.autor);
      } catch (err) {
        return responder(reply, err);
      }
    });
  });
}
