/**
 * Rotas do roteador real de motores de IA (tela Plataforma › Integrações de IA e TI).
 *
 * Ordem de resposta: Gemini → Claude → GPT → Groq → Together → servidor próprio. Cada motor só
 * responde se tiver chave (variável de ambiente ou chave gravada e cifrada pelo painel) ou, no caso
 * do servidor próprio, endereço público. Os testes e a bateria de validação chamam o fornecedor de
 * verdade; sem credencial o motor aparece como "sem chave" — nada é simulado.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type ArmazemMotores,
  type EstadoMotorGravado,
  type MensagemRoteador,
  mascarar,
  type ResultadoTeste,
  RoteadorMotores,
  temDadoPessoal,
} from "@plataforma/mod-ia";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export interface DepsRoteadorIa {
  repositorio: RepositorioRegistros;
  sessao: (cabecalho: string | undefined) => Promise<Sessao | null>;
  resolverSite: (chave: string) => Promise<{ tenantId: string } | null>;
  moderar?: (
    papel: "entrada" | "saida",
    texto: string,
  ) => Promise<{ acao: "seguir" | "revisar" | "bloquear"; motivo?: string }>;
  env?: Record<string, string | undefined>;
  agora?: () => number;
  /** Instância já criada (compartilhada com outras rotas). */
  roteador?: RoteadorMotores;
}

const TIPO_MOTOR = "roteador_motor";
const TIPO_TESTE = "roteador_teste";
const TIPO_MENSAGEM = "roteador_mensagem";

export function armazemRegistros(repo: RepositorioRegistros, agora: () => number): ArmazemMotores {
  const ordem = () => new Date(agora()).toISOString();
  return {
    async carregar(t) {
      return repo.transacao(t, async (tx) => {
        const l = await tx.listar<EstadoMotorGravado>(TIPO_MOTOR);
        return Object.fromEntries(l.map((m) => [m.id, m]));
      });
    },
    async salvar(t, e) {
      await repo.transacao(t, (tx) => tx.salvar(TIPO_MOTOR, e.id, null, e));
    },
    async registrarTeste(t, r) {
      const id = `${ordem()}-${r.motorId}`;
      await repo.transacao(t, (tx) => tx.salvar(TIPO_TESTE, id, null, r));
    },
    async ultimosTestes(t) {
      const l = await repo.transacao(t, (tx) => tx.listar<ResultadoTeste>(TIPO_TESTE));
      const out: Record<string, ResultadoTeste> = {};
      for (const r of l.sort((a, b) => a.em.localeCompare(b.em))) out[r.motorId] = r;
      return out;
    },
    async registrarMensagem(t, m) {
      await repo.transacao(t, (tx) => tx.salvar(TIPO_MENSAGEM, m.id, null, m));
    },
    async historico(t, limite) {
      const l = await repo.transacao(t, (tx) => tx.listar<MensagemRoteador>(TIPO_MENSAGEM));
      return l.sort((a, b) => b.em.localeCompare(a.em)).slice(0, limite);
    },
  };
}

export function criarRoteador(deps: DepsRoteadorIa): RoteadorMotores {
  const agora = deps.agora ?? Date.now;
  const segredo = deps.env?.IA_SEGREDO_CHAVES ?? process.env.IA_SEGREDO_CHAVES ?? process.env.PAINEL_SEGREDO;
  return new RoteadorMotores({
    armazem: armazemRegistros(deps.repositorio, agora),
    ...(deps.env ? { env: deps.env } : {}),
    ...(segredo ? { segredo } : {}),
    agora,
    ...(deps.moderar ? { moderar: deps.moderar } : {}),
  });
}

export async function registrarRoteadorIaReal(app: FastifyInstance, deps: DepsRoteadorIa) {
  const roteador = deps.roteador ?? criarRoteador(deps);
  const agora = deps.agora ?? (() => Date.now());
  const P = "/api/admin/ia/roteador";

  const contexto = async (req: FastifyRequest, reply: FastifyReply, gravar: boolean) => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ ok: false, erro: "Entre no painel da equipe." });
      return null;
    }
    if (gravar && !s.permissoes.some((p) => /(^|\.)(administrar|gravar)$/.test(p) || p.startsWith("ia."))) {
      reply.code(403).send({ ok: false, erro: "Sem permissão para configurar as integrações de IA." });
      return null;
    }
    const site = await deps.resolverSite(s.site);
    if (!site) {
      reply.code(404).send({ ok: false, erro: "Empresa não encontrada." });
      return null;
    }
    return { tenant: site.tenantId, autor: s.usuarioId || "equipe" };
  };

  const tratar =
    (
      fn: (c: { tenant: string; autor: string }, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>,
      gravar: boolean,
    ) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      const c = await contexto(req, reply, gravar);
      if (!c) return;
      try {
        return await fn(c, req, reply);
      } catch (e) {
        if (e instanceof z.ZodError) {
          const m = e.issues[0]?.message ?? "Dados inválidos.";
          return reply.code(400).send({ ok: false, erro: m });
        }
        const m = e instanceof Error ? e.message : String(e);
        return reply.code(400).send({ ok: false, erro: m });
      }
    };

  app.get(
    `${P}/motores`,
    tratar(async (c, _req, reply) => {
      const motores = await roteador.motores(c.tenant);
      return reply.send({
        ok: true,
        em: new Date(agora()).toISOString(),
        ordem: motores.map((m) => m.id),
        motores,
        chavePainelHabilitada: Boolean(
          deps.env?.IA_SEGREDO_CHAVES ?? process.env.IA_SEGREDO_CHAVES ?? process.env.PAINEL_SEGREDO,
        ),
      });
    }, false),
  );

  const corpoConfig = z.object({
    chave: z.string().max(500).optional(),
    removerChave: z.boolean().optional(),
    modelo: z.string().max(120).optional(),
    baseURL: z.string().max(300).optional(),
    ativo: z.boolean().optional(),
  });

  app.post(
    `${P}/motores/:id/configurar`,
    tratar(async (c, req, reply) => {
      const { id } = req.params as { id: string };
      const d = corpoConfig.parse(req.body ?? {});
      const motor = await roteador.configurar(c.tenant, id, d, c.autor);
      return reply.send({ ok: true, motor });
    }, true),
  );

  app.post(
    `${P}/motores/:id/testar`,
    tratar(async (c, req, reply) => {
      const { id } = req.params as { id: string };
      const teste = await roteador.testar(c.tenant, id);
      return reply.send({ ok: teste.ok, teste });
    }, true),
  );

  app.post(
    `${P}/validar`,
    tratar(async (c, _req, reply) => {
      const relatorio = await roteador.validarTodos(c.tenant);
      return reply.send({ ok: true, relatorio });
    }, true),
  );

  const corpoExecutar = z.object({
    prompt: z.string().min(1, "Informe o prompt.").max(20_000),
    instrucoes: z.string().max(4000).optional(),
    maxTokens: z.number().int().min(64).max(8000).optional(),
    temperatura: z.number().min(0).max(1.5).optional(),
  });

  app.post(
    `${P}/executar`,
    tratar(async (c, req, reply) => {
      const d = corpoExecutar.parse(req.body ?? {});
      const r = await roteador.executar(c.tenant, { ...d, autor: c.autor });
      return reply.send({ ok: r.ok, resposta: r });
    }, true),
  );

  app.get(
    `${P}/historico`,
    tratar(async (c, req, reply) => {
      const limite = Number((req.query as { limite?: string }).limite ?? 50);
      return reply.send({
        ok: true,
        mensagens: await roteador.historico(c.tenant, Number.isFinite(limite) ? limite : 50),
      });
    }, false),
  );

  app.post(
    `${P}/guardiao`,
    tratar(async (_c, req, reply) => {
      const d = z.object({ texto: z.string().max(20_000) }).parse(req.body ?? {});
      const limpo = mascarar(d.texto);
      const achados: string[] = [];
      for (const [rotulo, re] of [
        ["CPF", /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/],
        ["CNPJ", /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/],
        ["e-mail", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/],
        ["telefone", /(?:\+?55[\s-]?)?(?:\(?\d{2}\)?[\s-]?)?9?\d{4}[\s-]?\d{4}\b/],
      ] as const) {
        const n = (d.texto.match(re) ?? []).length;
        if (n) achados.push(`${rotulo}: ${n}`);
      }
      return reply.send({
        ok: true,
        original: d.texto,
        mascarado: limpo,
        temDadoPessoal: temDadoPessoal(d.texto),
        achados,
      });
    }, false),
  );
}
