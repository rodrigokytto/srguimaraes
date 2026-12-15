/**
 * Rotas HTTP de clima das obras da Construtora (Open-Meteo, sem chave).
 *
 * - `GET /api/construtora/clima/obras?servico=concretagem&dias=7`: previsão por obra ativa, risco
 *   dos próximos 3 dias e janela recomendada para o serviço escolhido.
 * - `GET /api/construtora/clima?cidade=Tangará da Serra&uf=MT&servico=pintura_externa`: previsão avulsa.
 * - `GET /api/construtora/clima/servicos`: catálogo de serviços sensíveis à chuva e cidades mapeadas.
 *
 * 401 sem sessão, 403 sem `construtora.ler`, 400 entrada inválida. Falha do provedor responde 200 com
 * `disponivel: false` (degradação graciosa). Somente Guimarães (trava de site no servidor).
 */
import {
  cidadesConhecidas,
  climaDasObras,
  SERVICOS_SENSIVEIS,
  type ServicoClima,
  servicoSensivel,
} from "@plataforma/mod-construtora";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

const LER = "construtora.ler";

export interface ObraResumo {
  id: string;
  codigo: string;
  nome: string;
  status: string;
  endereco: { cidade: string; uf: string };
}

export interface DepsClima {
  sessao: (auth: string | undefined) => Promise<Sessao | null>;
  listarObras: (tenantId: string, empresaId: string) => Promise<ObraResumo[]>;
  empresa: (tenantId: string) => string;
  clima: ServicoClima;
  habilitado?: boolean;
}

const queryObras = z
  .object({
    servico: z.string().max(40).optional(),
    dias: z.coerce.number().int().min(1).max(16).optional(),
  })
  .strict();

const queryAvulsa = z
  .object({
    cidade: z.string().trim().min(2).max(80),
    uf: z.string().trim().length(2),
    servico: z.string().max(40).optional(),
  })
  .strict();

const SERVICOS_ATIVOS = new Set(["planejada", "em_andamento", "paralisada"]);

export async function registrarConstrutoraClimaRotas(app: FastifyInstance, deps: DepsClima) {
  if (deps.habilitado === false) {
    app.all("/api/construtora/clima", async (_req, reply) =>
      reply.code(404).send({ ok: false, erro: "recurso inexistente neste site" }),
    );
    app.all("/api/construtora/clima/*", async (_req, reply) =>
      reply.code(404).send({ ok: false, erro: "recurso inexistente neste site" }),
    );
    return;
  }

  const rota =
    (fn: (s: Sessao, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        const s = await deps.sessao(req.headers.authorization);
        if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação obrigatória para o clima das obras." });
        if (!s.permissoes.includes("*") && !s.permissoes.includes(LER))
          return reply.code(403).send({ ok: false, erro: "Seu perfil não tem permissão para ver o clima das obras." });
        return await fn(s, req, reply);
      } catch (e) {
        if (e instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
        throw e;
      }
    };

  app.get(
    "/api/construtora/clima/servicos",
    rota(async () => ({ ok: true, servicos: SERVICOS_SENSIVEIS, cidades: cidadesConhecidas() })),
  );

  app.get(
    "/api/construtora/clima/obras",
    rota(async (s, req, reply) => {
      const q = queryObras.parse(req.query ?? {});
      if (q.servico && !servicoSensivel(q.servico)) {
        return reply.code(400).send({ ok: false, erro: "Serviço desconhecido." });
      }
      const obras = (await deps.listarObras(s.tenantId, deps.empresa(s.tenantId))).filter((o) =>
        SERVICOS_ATIVOS.has(o.status),
      );
      const clima = await climaDasObras(
        obras.map((o) => ({
          id: o.id,
          codigo: o.codigo,
          nome: o.nome,
          status: o.status,
          cidade: o.endereco.cidade,
          uf: o.endereco.uf,
        })),
        deps.clima,
      );
      return {
        ok: true,
        geradoEm: new Date().toISOString(),
        total: clima.length,
        riscoAlto: clima.filter((c) => c.riscoObra === "alto").length,
        atencao: clima.filter((c) => c.riscoObra === "atencao").length,
        obras: clima,
      };
    }),
  );

  app.get(
    "/api/construtora/clima",
    rota(async (_s, req) => {
      const q = queryAvulsa.parse(req.query ?? {});
      const previsao = await deps.clima.previsao(q.cidade, q.uf);
      const s = q.servico ? servicoSensivel(q.servico) : null;
      return { ok: true, previsao, servico: s, servicos: SERVICOS_SENSIVEIS };
    }),
  );
}
