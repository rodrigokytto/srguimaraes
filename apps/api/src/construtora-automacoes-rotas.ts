/**
 * Rotas HTTP e servidor MCP das automações agendadas da Construtora.
 *
 * - HTTP: quadro de saúde, pendências, histórico, boletins, execução manual, configuração e gatilho
 *   do agendador externo (Cloud Scheduler) com `x-agendador-token`.
 * - MCP (Streamable HTTP/JSON-RPC em `/api/construtora/mcp`): ferramentas somente leitura por padrão;
 *   escrita só com `CONSTRUTORA_MCP_ESCRITA=1`, chave de idempotência e permissão da rotina.
 *   Regras da especificação MCP: nomes `dominio.acao`, Zod estrito, `isError` para falha de execução,
 *   hints explícitos (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`).
 *
 * 401 sem sessão, 403 sem permissão, 404 rotina/site inexistente, 400 entrada inválida.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import {
  ErroAutomacao,
  empresaConstrutoraPadrao,
  MODOS_ROTINA,
  MotorAutomacoesObra as Motor,
  type MotorAutomacoesObra,
  rotinaPorId,
  SEVERIDADES,
  STATUS_EXECUCAO,
} from "@plataforma/mod-construtora";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { senhaConfere } from "./acesso.ts";

const LER = "construtora.ler";

class ErroHttp extends Error {
  readonly status: number;
  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}

export interface DepsAutomacoesConstrutora {
  sessao: (cabecalho?: string) => Promise<Sessao | null | undefined>;
  repositorio: RepositorioRegistros;
  resolverEmpresa?: (tenant: string) => string;
  motor?: MotorAutomacoesObra;
  agora?: () => Date;
  /** Token do Cloud Scheduler (padrão: AGENDADOR_TOKEN). */
  tokenAgendador?: () => string | undefined;
  agendadorHabilitado?: () => boolean;
  /** Quando false, não registra nenhuma rota (automações somente Guimarães). */
  habilitado?: boolean;
  /** Resolve o site (slug) em tenant para o gatilho externo. */
  resolverSite?: (site: string) => Promise<{ tenantId: string; empresaId?: string | null } | null>;
  mcpEscritaHabilitada?: () => boolean;
}

export interface EscopoAutomacoes {
  tenantId: string;
  empresaId: string;
  usuarioId: string;
  permissoes: string[];
}

type Escopo = EscopoAutomacoes;

export function criarMotorAutomacoes(repositorio: RepositorioRegistros, agora?: () => Date) {
  return new Motor(repositorio, agora ? { agora } : {});
}

/** Executa um ciclo nas empresas indicadas; nunca lança (o agendador precisa continuar). */
export async function rodarCicloAutomacoes(
  motor: MotorAutomacoesObra,
  alvos: { tenantId: string; empresaId: string }[],
  limiteMs = 45_000,
) {
  const inicio = Date.now();
  const resumo: { tenantId: string; empresaId: string; executadas: number; erros: number; pendentes: number }[] = [];
  for (const alvo of alvos) {
    if (Date.now() - inicio > limiteMs) break;
    try {
      const r = await motor.tick(alvo.tenantId, alvo.empresaId, {
        limiteMs: Math.max(5_000, limiteMs - (Date.now() - inicio)),
      });
      const p = await motor.pendencias(alvo.tenantId, alvo.empresaId, { limite: 1000 });
      resumo.push({
        tenantId: alvo.tenantId,
        empresaId: alvo.empresaId,
        executadas: r.filter((x) => x.executada).length,
        erros: r.filter((x) => x.status === "erro").length,
        pendentes: p.length,
      });
    } catch {
      resumo.push({ tenantId: alvo.tenantId, empresaId: alvo.empresaId, executadas: 0, erros: 1, pendentes: 0 });
    }
  }
  return resumo;
}

/**
 * Regra de ouro Guimarães × Guimarães: as automações da Construtora só ligam no site Guimarães.
 * `CONSTRUTORA_AUTOMACOES_SITES` (lista separada por vírgula) permite exceção explícita; padrão "guimaraes".
 */
export function automacoesConstrutoraHabilitadas(env: NodeJS.ProcessEnv = process.env): boolean {
  const permitidos = (env.CONSTRUTORA_AUTOMACOES_SITES ?? "guimaraes")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const site = (env.IMOB_SITE_PADRAO ?? "guimaraes").trim().toLowerCase();
  return permitidos.includes(site);
}

/** Agendador em processo (Render/Cloud Run): primeira rodada após 20 s e depois a cada `intervaloMs`. */
export function iniciarAgendadorAutomacoes(
  motor: MotorAutomacoesObra,
  alvos: () => Promise<{ tenantId: string; empresaId: string }[]>,
  opcoes: { intervaloMs?: number; habilitado?: () => boolean; log?: (m: string) => void } = {},
) {
  const intervalo = Math.max(60_000, opcoes.intervaloMs ?? 5 * 60_000);
  const habilitado = opcoes.habilitado ?? (() => process.env.CONSTRUTORA_AUTOMACOES_AGENDADOR !== "0");
  let rodando = false;
  const rodar = async () => {
    if (rodando || !habilitado()) return;
    rodando = true;
    try {
      const resumo = await rodarCicloAutomacoes(motor, await alvos());
      opcoes.log?.(`construtora-automacoes: ${JSON.stringify(resumo)}`);
    } catch (e) {
      opcoes.log?.(`construtora-automacoes: falha no ciclo ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      rodando = false;
    }
  };
  const primeiro = setTimeout(rodar, 20_000);
  primeiro.unref?.();
  const timer = setInterval(rodar, intervalo);
  timer.unref?.();
  return {
    rodar,
    parar: () => {
      clearTimeout(primeiro);
      clearInterval(timer);
    },
  };
}

export async function registrarConstrutoraAutomacoesRotas(app: FastifyInstance, deps: DepsAutomacoesConstrutora) {
  const motorDesligado = deps.motor ?? criarMotorAutomacoes(deps.repositorio, deps.agora);
  if (deps.habilitado === false) {
    // Site fora da lista (ex.: Guimarães): nenhuma rota, nenhum MCP e nenhum dado tocado.
    for (const u of ["/api/construtora/automacoes", "/api/construtora/automacoes/*", "/api/construtora/mcp"]) {
      app.all(u, async (_req, reply) => reply.code(404).send({ erro: "recurso inexistente neste site" }));
    }
    return motorDesligado;
  }
  const resolverEmpresa =
    deps.resolverEmpresa ?? ((t: string) => process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(t));
  const motor = deps.motor ?? criarMotorAutomacoes(deps.repositorio, deps.agora);

  const escopo = async (req: FastifyRequest, permissao: string): Promise<Escopo> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Autenticação obrigatória para as automações da Construtora.");
    if (!s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    return {
      tenantId: s.tenantId,
      empresaId: resolverEmpresa(s.tenantId),
      usuarioId: s.usuarioId,
      permissoes: s.permissoes,
    };
  };
  const pode = (e: Escopo, permissao: string) => e.permissoes.includes("*") || e.permissoes.includes(permissao);
  const rota =
    (permissao: string, fn: (e: Escopo, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        return await fn(await escopo(req, permissao), req, reply);
      } catch (e) {
        if (e instanceof ErroHttp || e instanceof ErroAutomacao)
          return reply.code(e.status).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
        throw e;
      }
    };
  const param = (req: FastifyRequest, nome: string) => String((req.params as Record<string, string>)[nome] ?? "");
  const rotinaDoPedido = (req: FastifyRequest) => {
    const id = param(req, "rotinaId");
    const def = rotinaPorId(id);
    if (!def) throw new ErroAutomacao("Rotina não encontrada.", 404);
    return def;
  };

  // ------------------------------------------------------------ leitura
  app.get(
    "/api/construtora/automacoes",
    rota(LER, async (e) => ({ ok: true, ...(await motor.status(e.tenantId, e.empresaId)) })),
  );
  app.get(
    "/api/construtora/automacoes/pendencias",
    rota(LER, async (e, req) => {
      const q = z
        .object({
          status: z.enum(["aberta", "resolvida"]).optional(),
          severidade: z.enum(SEVERIDADES).optional(),
          rotinaId: z.string().max(60).optional(),
          limite: z.coerce.number().int().min(1).max(1000).optional(),
        })
        .parse(req.query ?? {});
      const pendencias = await motor.pendencias(e.tenantId, e.empresaId, q);
      return {
        ok: true,
        total: pendencias.length,
        criticas: pendencias.filter((p) => p.severidade === "critica").length,
        valorExpostoCentavos: pendencias.reduce((s, p) => s + (p.valorCentavos ?? 0), 0),
        pendencias,
      };
    }),
  );
  app.get(
    "/api/construtora/automacoes/historico",
    rota(LER, async (e, req) => {
      const q = z
        .object({
          rotinaId: z.string().max(60).optional(),
          status: z.enum(STATUS_EXECUCAO).optional(),
          limite: z.coerce.number().int().min(1).max(500).optional(),
        })
        .parse(req.query ?? {});
      return { ok: true, execucoes: await motor.historico(e.tenantId, e.empresaId, q) };
    }),
  );
  app.get(
    "/api/construtora/automacoes/boletins",
    rota(LER, async (e, req) => {
      const q = z.object({ limite: z.coerce.number().int().min(1).max(52).optional() }).parse(req.query ?? {});
      return { ok: true, boletins: await motor.boletins(e.tenantId, e.empresaId, q.limite ?? 12) };
    }),
  );

  // ------------------------------------------------------------ execução e configuração
  app.post(
    "/api/construtora/automacoes/:rotinaId/executar",
    rota(LER, async (e, req) => {
      const def = rotinaDoPedido(req);
      if (!pode(e, def.permissao))
        throw new ErroHttp(403, `Permissão ${def.permissao} necessária para executar esta rotina.`);
      const corpo = z
        .object({ modo: z.enum(MODOS_ROTINA).optional(), chaveIdempotencia: z.string().min(8).max(120).optional() })
        .parse(req.body ?? {});
      const r = await motor.executar(e.tenantId, e.empresaId, def.id, {
        manual: true,
        ator: corpo.chaveIdempotencia ? `${e.usuarioId}#${corpo.chaveIdempotencia}` : e.usuarioId,
        ...(corpo.modo ? { modo: corpo.modo } : {}),
      });
      return {
        ok: r.status !== "erro",
        executada: r.executada,
        status: r.status,
        motivo: r.motivo,
        pendencias: r.pendencias,
        criticas: r.criticas,
        execucao: r.registro,
      };
    }),
  );
  app.patch(
    "/api/construtora/automacoes/:rotinaId",
    rota(LER, async (e, req) => {
      const def = rotinaDoPedido(req);
      if (!pode(e, def.permissao))
        throw new ErroHttp(403, `Permissão ${def.permissao} necessária para configurar esta rotina.`);
      const corpo = z
        .object({
          habilitada: z.boolean().optional(),
          modo: z.enum(MODOS_ROTINA).optional(),
          intervaloMin: z.number().int().min(1).max(43200).optional(),
        })
        .strict()
        .refine((c) => Object.keys(c).length > 0, "Informe ao menos um campo.")
        .parse(req.body ?? {});
      const config = await motor.configurar(e.tenantId, e.empresaId, def.id, corpo, e.usuarioId);
      return { ok: true, config };
    }),
  );
  app.post(
    "/api/construtora/automacoes/tick",
    rota(LER, async (e) => {
      const r = await motor.tick(e.tenantId, e.empresaId, { limiteMs: 45_000 });
      return {
        ok: true,
        executadas: r.filter((x) => x.executada).length,
        resultados: r.map((x) => ({ rotinaId: x.rotinaId, status: x.status, motivo: x.motivo })),
      };
    }),
  );

  // ------------------------------------------------------------ agendador externo (Cloud Scheduler)
  const tokenEsperado = deps.tokenAgendador ?? (() => process.env.AGENDADOR_TOKEN);
  const agendadorHabilitado = deps.agendadorHabilitado ?? (() => process.env.CONSTRUTORA_AUTOMACOES_AGENDADOR !== "0");
  app.post("/api/construtora/automacoes/agendar", async (req, reply) => {
    reply.header("cache-control", "no-store");
    const esperado = tokenEsperado();
    const recebido = req.headers["x-agendador-token"];
    if (!esperado || typeof recebido !== "string" || !senhaConfere(recebido, esperado))
      return reply.code(401).send({ ok: false, erro: "Não autorizado." });
    if (!agendadorHabilitado())
      return reply.code(409).send({ ok: false, erro: "Agendador da Construtora desabilitado." });
    const corpo = z.object({ site: z.string().min(2).max(120).optional() }).safeParse(req.body ?? {});
    if (!corpo.success) return reply.code(400).send({ ok: false, erro: "Corpo inválido." });
    const site = corpo.data.site ?? process.env.IMOB_SITE_PADRAO ?? "guimaraes";
    const alvo = deps.resolverSite ? await deps.resolverSite(site) : null;
    if (!alvo) return reply.code(404).send({ ok: false, erro: "Site não encontrado." });
    const empresaId = alvo.empresaId || resolverEmpresa(alvo.tenantId);
    const resumo = await rodarCicloAutomacoes(motor, [{ tenantId: alvo.tenantId, empresaId }]);
    return { ok: true, resumo };
  });

  await registrarMcpConstrutora(app, {
    sessao: deps.sessao,
    motor,
    resolverEmpresa,
    escritaHabilitada: deps.mcpEscritaHabilitada ?? (() => process.env.CONSTRUTORA_MCP_ESCRITA === "1"),
  });
  return motor;
}

// ------------------------------------------------------------------ MCP
interface DependenciasMcp {
  sessao: DepsAutomacoesConstrutora["sessao"];
  motor: MotorAutomacoesObra;
  resolverEmpresa: (tenant: string) => string;
  escritaHabilitada: () => boolean;
}

const ferramenta = (nome: string, descricao: string, esquema: z.ZodType, hints: Record<string, boolean>) => ({
  nome,
  descricao,
  esquema,
  hints: {
    readOnlyHint: hints.readOnlyHint ?? true,
    destructiveHint: hints.destructiveHint ?? false,
    idempotentHint: hints.idempotentHint ?? true,
    openWorldHint: hints.openWorldHint ?? false,
  },
});

export function criarFerramentasMcpConstrutora() {
  return [
    ferramenta(
      "rotinas.listar",
      "Lista as rotinas automáticas da Construtora (id, nome, área, permissão, intervalo e risco).",
      z.object({}).strict(),
      {},
    ),
    ferramenta(
      "automacoes.status",
      "Quadro de saúde das automações: execuções 24h, taxa de sucesso, circuit breakers, pendências por severidade e valor exposto.",
      z.object({}).strict(),
      {},
    ),
    ferramenta(
      "automacoes.pendencias",
      "Pendências automáticas abertas (prazo, RDO, medições, orçamento, estoque, compras, recebíveis, certidões, sincronização).",
      z
        .object({
          severidade: z.enum(SEVERIDADES).optional(),
          rotinaId: z.string().max(60).optional(),
          status: z.enum(["aberta", "resolvida"]).optional(),
          limite: z.number().int().min(1).max(100).default(50),
        })
        .strict(),
      {},
    ),
    ferramenta(
      "automacoes.historico",
      "Histórico de execuções das rotinas, mais recentes primeiro.",
      z
        .object({
          rotinaId: z.string().max(60).optional(),
          status: z.enum(STATUS_EXECUCAO).optional(),
          limite: z.number().int().min(1).max(100).default(20),
        })
        .strict(),
      {},
    ),
    ferramenta(
      "automacoes.boletins",
      "Boletins executivos semanais gravados pela rotina de indicadores.",
      z.object({}).strict(),
      {},
    ),
    ferramenta(
      "automacoes.executar",
      "Executa uma rotina agora (uso manual). Com modo=simulado apenas calcula, sem gravar. Exige permissão da rotina e CONSTRUTORA_MCP_ESCRITA=1.",
      z
        .object({
          rotinaId: z.string().min(3).max(60),
          modo: z.enum(MODOS_ROTINA).optional(),
          chaveIdempotencia: z.string().min(8).max(120),
        })
        .strict(),
      { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    ),
  ];
}

export async function registrarMcpConstrutora(app: FastifyInstance, d: DependenciasMcp) {
  const ferramentas = criarFerramentasMcpConstrutora();
  const porNome = new Map(ferramentas.map((f) => [f.nome, f]));
  const listaPublica = (escreve: boolean) =>
    ferramentas
      .filter((f) => escreve || f.hints.readOnlyHint)
      .map((f) => ({
        name: f.nome,
        description: f.descricao,
        inputSchema: z.toJSONSchema(f.esquema) as Record<string, unknown>,
        annotations: f.hints,
      }));

  const erroTool = (mensagem: string) => ({ content: [{ type: "text", text: mensagem }], isError: true });
  const okTool = (valor: unknown) => ({
    content: [{ type: "text", text: JSON.stringify(valor) }],
    structuredContent: valor as Record<string, unknown>,
  });

  app.get("/api/construtora/mcp", async (_req, reply) =>
    reply.code(405).header("allow", "POST").send({ erro: "Use POST." }),
  );
  app.post("/api/construtora/mcp", { bodyLimit: 256 * 1024 }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const s = await d.sessao(req.headers.authorization);
    if (!s)
      return reply
        .code(401)
        .send({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Autenticação obrigatória." } });
    const tenantId = s.tenantId;
    const empresaId = d.resolverEmpresa(tenantId);
    const permissoes = s.permissoes;
    const escreve = d.escritaHabilitada() && permissoes.some((p) => p === "*" || p.startsWith("construtora."));
    const corpo = req.body as
      | { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> }
      | undefined;
    const id = corpo?.id ?? null;
    if (corpo?.jsonrpc !== "2.0" || typeof corpo?.method !== "string")
      return { jsonrpc: "2.0", id, error: { code: -32600, message: "Requisição JSON-RPC inválida." } };
    const responder = (result: unknown) => ({ jsonrpc: "2.0", id, result });

    switch (corpo.method) {
      case "initialize":
        return responder({
          protocolVersion: "2025-06-18",
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "guimaraes-construtora-mcp", version: "1.0.0" },
        });
      case "notifications/initialized":
      case "notifications/cancelled":
        return reply.code(202).send();
      case "ping":
        return responder({});
      case "tools/list":
        return responder({ tools: listaPublica(escreve) });
      case "tools/call": {
        const nome = String(corpo.params?.name ?? "");
        const f = porNome.get(nome);
        if (!f) return responder(erroTool(`Ferramenta desconhecida: ${nome}`));
        if (!f.hints.readOnlyHint && !escreve)
          return responder(
            erroTool("Escrita pelo MCP desabilitada (CONSTRUTORA_MCP_ESCRITA=1 e permissão da rotina)."),
          );
        const args = f.esquema.safeParse(corpo.params?.arguments ?? {});
        if (!args.success)
          return responder(erroTool(`Argumentos inválidos: ${args.error.issues[0]?.message ?? "erro"}`));
        try {
          const a = args.data as Record<string, unknown>;
          switch (nome) {
            case "rotinas.listar":
              return responder(
                okTool(
                  (await d.motor.status(tenantId, empresaId)).rotinas.map((r) => ({
                    id: r.id,
                    nome: r.nome,
                    area: r.area,
                    permissao: r.permissao,
                    risco: r.risco,
                    intervaloMin: r.intervaloMin,
                    habilitada: r.habilitada,
                    modo: r.modo,
                  })),
                ),
              );
            case "automacoes.status": {
              const s2 = await d.motor.status(tenantId, empresaId);
              return responder(okTool({ geradoEm: s2.geradoEm, resumo: s2.resumo, proximas: s2.proximas }));
            }
            case "automacoes.pendencias":
              return responder(okTool(await d.motor.pendencias(tenantId, empresaId, a as never)));
            case "automacoes.historico":
              return responder(okTool(await d.motor.historico(tenantId, empresaId, a as never)));
            case "automacoes.boletins":
              return responder(okTool(await d.motor.boletins(tenantId, empresaId)));
            case "automacoes.executar": {
              const def = rotinaPorId(String(a.rotinaId));
              if (!def) return responder(erroTool("Rotina não encontrada."));
              if (!permissoes.includes("*") && !permissoes.includes(def.permissao))
                return responder(erroTool(`Permissão ${def.permissao} necessária.`));
              const r = await d.motor.executar(tenantId, empresaId, def.id, {
                manual: true,
                ator: `mcp:${s.usuarioId}#${String(a.chaveIdempotencia)}`,
                ...(a.modo ? { modo: a.modo as "ativo" | "simulado" } : {}),
              });
              return responder(
                r.status === "erro"
                  ? erroTool(r.motivo ?? "Falha na execução.")
                  : okTool({ status: r.status, pendencias: r.pendencias, criticas: r.criticas, execucao: r.registro }),
              );
            }
          }
          return responder(erroTool("Ferramenta sem implementação."));
        } catch (e) {
          return responder(erroTool(e instanceof Error ? e.message : "Falha na ferramenta."));
        }
      }
      default:
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Método desconhecido: ${corpo.method}` } };
    }
  });
}
