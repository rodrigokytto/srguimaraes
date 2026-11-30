import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";
import type { BarramentoEventos, FerramentaAgente, RegistroServicos } from "@plataforma/modulo-sdk";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

/**
 * Servidor MCP interno (Streamable HTTP, sem sessão de transporte) em `POST /mcp`.
 *
 * Expõe as mesmas ferramentas declaradas pelos módulos (`GET /agentes/ferramentas`) a um cliente MCP da equipe
 * (Claude Desktop/Code), com o token de login da plataforma. Regras:
 * - sem sessão válida → 401; ferramenta sem a permissão da sessão → 403 (nem executa);
 * - roda com o tenant da sessão; argumento `site`/`empresaId` de outra empresa é recusado;
 * - ferramenta de fonte paga nunca aparece nem executa (consulta paga só na tela, por pessoa);
 * - ferramenta com efeito colateral fica fora, salvo `MCP_INTERNO_ESCRITA=ligado`;
 * - moderação (guarda) na entrada e na saída quando configurada, como as rotas moderadas do copiloto;
 * - cada chamada vira linha de auditoria (`agente.acao.executada`), sem os argumentos.
 * Desligado por padrão: só registra a rota com `MCP_INTERNO=ligado`.
 */

export const LIMITE_EXECUCAO_MS = 25_000;
const LIMITE_RESULTADO = 20_000;

export function mcpInternoLigado(env: Record<string, string | undefined>) {
  return env.MCP_INTERNO === "ligado";
}

export function mcpInternoEscrita(env: Record<string, string | undefined>) {
  return env.MCP_INTERNO_ESCRITA === "ligado";
}

/** Catálogo público das ferramentas (o mesmo de `GET /agentes/ferramentas`). */
export function catalogoFerramentas(ferramentas: readonly FerramentaAgente[]) {
  return ferramentas.map((f) => ({
    nome: f.nome,
    descricao: f.descricao,
    permissao: f.permissao,
    efeitoColateral: f.efeitoColateral,
    fontePaga: f.fontePaga === true,
  }));
}

const temPermissao = (permissoes: ReadonlySet<string>, p: string) => permissoes.has(p) || permissoes.has("*");

/** Ferramentas que podem ir ao MCP: nunca fonte paga; efeito colateral só com escrita ligada. */
function exponivel(f: FerramentaAgente, opcoes: { escrita: boolean }) {
  return f.fontePaga !== true && (opcoes.escrita || !f.efeitoColateral);
}

/** O que a sessão enxerga no MCP: exponíveis e com a permissão de cada uma. */
export function ferramentasMcp(
  ferramentas: readonly FerramentaAgente[],
  permissoes: ReadonlySet<string>,
  opcoes: { escrita: boolean },
) {
  return ferramentas.filter((f) => exponivel(f, opcoes) && temPermissao(permissoes, f.permissao));
}

export type DecisaoModeracao = { acao: string; motivo?: string };

export interface DependenciasMcpInterno {
  ferramentas: readonly FerramentaAgente[];
  /** Mesma validação de sessão da plataforma (token do login, usuário ativo, versão). */
  sessao: (cabecalho: string | undefined) => Promise<Sessao | null>;
  /** Empresa operacional do site da sessão (para recusar argumentos de outra empresa). */
  empresaDaSessao: (s: Sessao) => Promise<string | null>;
  db: unknown;
  eventos: BarramentoEventos;
  servicos: RegistroServicos;
  /** Guarda de moderação (Qwen3Guard). Sem ela, segue sem moderação, como as rotas moderadas do cérebro. */
  moderar?: (papel: "entrada" | "saida", texto: string, mensagemCliente?: string) => Promise<DecisaoModeracao>;
  escrita?: boolean;
  log?: { warn(obj: object, msg: string): void };
}

type Resultado = "ok" | "erro" | "entrada_invalida" | "negado_permissao" | "negado_empresa" | "barrado_moderacao";

function esquemaEntrada(f: FerramentaAgente): Tool["inputSchema"] {
  try {
    const s = z.toJSONSchema(f.entrada, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
    const { $schema: _ignorado, ...resto } = s;
    if (resto.type === "object") return resto as Tool["inputSchema"];
  } catch {
    // Esquema com transformação não representável: o cliente manda um objeto e a validação real é a do Zod.
  }
  return { type: "object" };
}

function textos(valor: unknown, saida: string[] = []): string[] {
  if (typeof valor === "string") saida.push(valor);
  else if (Array.isArray(valor)) for (const v of valor) textos(v, saida);
  else if (valor && typeof valor === "object") for (const v of Object.values(valor)) textos(v, saida);
  return saida;
}

function comLimite<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let relogio: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promessa,
    new Promise<T>((_, rejeitar) => {
      relogio = setTimeout(() => rejeitar(new Error("A ferramenta passou do tempo limite.")), ms);
    }),
  ]).finally(() => clearTimeout(relogio));
}

const erroFerramenta = (texto: string) => ({ isError: true, content: [{ type: "text" as const, text: texto }] });

/** Chamadas `tools/call` de um corpo JSON-RPC (mensagem única ou lote). */
function chamadasDe(corpo: unknown): { name?: unknown }[] {
  const lista = Array.isArray(corpo) ? corpo : [corpo];
  return lista
    .filter(
      (m): m is { method: string; params?: { name?: unknown } } =>
        !!m && typeof m === "object" && (m as { method?: unknown }).method === "tools/call",
    )
    .map((m) => m.params ?? {});
}

export async function registrarMcpInterno(app: FastifyInstance, d: DependenciasMcpInterno) {
  const escrita = d.escrita ?? false;
  const porNome = new Map(d.ferramentas.map((f) => [f.nome, f]));

  async function auditar(s: Sessao, empresaId: string | null, acao: string, resultado: Resultado) {
    await d.eventos.publicar("agente.acao.executada", s.tenantId, {
      ator: `mcp:${s.usuarioId}`,
      acao,
      detalhes: { canal: "mcp", resultado, ...(empresaId ? { empresaId } : {}) },
    });
  }

  function servidorDaSessao(s: Sessao, empresaId: string | null) {
    const permissoes = new Set(s.permissoes);
    const servidor = new Server(
      { name: "plataforma-interna", version: "1.0.0" },
      {
        capabilities: { tools: {} },
        instructions:
          "Ferramentas internas da plataforma do grupo, com as permissões do seu login. Não há consulta paga por aqui: Consulta CPF só na tela, por pessoa.",
      },
    );

    servidor.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: ferramentasMcp(d.ferramentas, permissoes, { escrita }).map(
        (f): Tool => ({
          name: f.nome,
          description: f.descricao,
          inputSchema: esquemaEntrada(f),
          annotations: { readOnlyHint: !f.efeitoColateral, destructiveHint: f.efeitoColateral, openWorldHint: false },
        }),
      ),
    }));

    servidor.setRequestHandler(CallToolRequestSchema, async (pedido) => {
      const f = porNome.get(pedido.params.name);
      if (!f || !exponivel(f, { escrita }))
        throw new McpError(ErrorCode.InvalidParams, "Ferramenta não disponível no MCP interno.");
      if (!temPermissao(permissoes, f.permissao)) {
        await auditar(s, empresaId, f.nome, "negado_permissao");
        throw new McpError(ErrorCode.InvalidRequest, `Permissão necessária: ${f.permissao}`);
      }
      const argumentos = pedido.params.arguments ?? {};
      // Campo presente em qualquer formato que não seja o texto da própria empresa conta como outra empresa.
      const outraEmpresa = (a: Record<string, unknown>) =>
        ("site" in a && a.site !== undefined && a.site !== s.site) ||
        ("empresaId" in a && a.empresaId !== undefined && a.empresaId !== empresaId);
      if (outraEmpresa(argumentos)) {
        await auditar(s, empresaId, f.nome, "negado_empresa");
        return erroFerramenta("Pedido para outra empresa: use só a empresa do seu login.");
      }
      const entrada = f.entrada.safeParse(argumentos);
      if (!entrada.success) {
        await auditar(s, empresaId, f.nome, "entrada_invalida");
        return erroFerramenta(`Entrada inválida: ${entrada.error.issues[0]?.message ?? "confira os campos"}`);
      }
      // A entrada normalizada pelo esquema da ferramenta passa pela mesma regra.
      if (entrada.data && typeof entrada.data === "object" && outraEmpresa(entrada.data as Record<string, unknown>)) {
        await auditar(s, empresaId, f.nome, "negado_empresa");
        return erroFerramenta("Pedido para outra empresa: use só a empresa do seu login.");
      }
      const textoEntrada = textos(argumentos).join("\n");
      if (d.moderar && textoEntrada) {
        const m = await d.moderar("entrada", textoEntrada).catch(() => ({ acao: "revisar" }));
        if (m.acao !== "seguir") {
          await auditar(s, empresaId, f.nome, "barrado_moderacao");
          return erroFerramenta("A moderação barrou o pedido. Reformule ou fale com a equipe de dados.");
        }
      }
      let texto: string;
      try {
        const ctx = {
          tenantId: s.tenantId,
          usuarioId: s.usuarioId,
          permissoes,
          db: d.db,
          eventos: d.eventos,
          servicos: d.servicos,
        };
        const r = await comLimite(f.executar(ctx, entrada.data), LIMITE_EXECUCAO_MS);
        texto = (JSON.stringify(r) ?? "null").slice(0, LIMITE_RESULTADO);
      } catch (e) {
        await auditar(s, empresaId, f.nome, "erro");
        d.log?.warn(
          { ferramenta: f.nome, erro: e instanceof Error ? e.name : "erro" },
          "mcp interno: ferramenta falhou",
        );
        const msg = e instanceof Error && /permiss|tempo limite/i.test(e.message) ? e.message : "A ferramenta falhou.";
        return erroFerramenta(msg.slice(0, 200));
      }
      if (d.moderar) {
        const m = await d.moderar("saida", texto, textoEntrada).catch(() => ({ acao: "revisar" }));
        if (m.acao !== "seguir") {
          await auditar(s, empresaId, f.nome, "barrado_moderacao");
          return erroFerramenta("A moderação reteve o resultado para revisão humana. Consulte pela tela.");
        }
      }
      await auditar(s, empresaId, f.nome, "ok");
      return { content: [{ type: "text" as const, text: texto }] };
    });
    return servidor;
  }

  const naoPermitido = {
    jsonrpc: "2.0",
    error: { code: -32000, message: "Método não permitido: use POST (servidor sem sessão de transporte)." },
    id: null,
  };
  app.get("/mcp", async (_req, reply) => reply.code(405).header("allow", "POST").send(naoPermitido));
  app.delete("/mcp", async (_req, reply) => reply.code(405).header("allow", "POST").send(naoPermitido));

  app.post("/mcp", async (req, reply) => {
    const s = await d.sessao(req.headers.authorization);
    if (!s) {
      return reply
        .code(401)
        .header("www-authenticate", 'Bearer realm="plataforma"')
        .send({ jsonrpc: "2.0", error: { code: -32001, message: "Entre na plataforma e use o seu token." }, id: null });
    }
    const empresaId = await d.empresaDaSessao(s).catch(() => null);
    const permissoes = new Set(s.permissoes);

    // Permissão conferida antes do protocolo, para responder 403 de verdade (e não executar nada).
    for (const c of chamadasDe(req.body)) {
      const f = typeof c.name === "string" ? porNome.get(c.name) : undefined;
      if (f && exponivel(f, { escrita }) && !temPermissao(permissoes, f.permissao)) {
        await auditar(s, empresaId, f.nome, "negado_permissao");
        return reply.code(403).send({
          jsonrpc: "2.0",
          error: { code: -32003, message: `Permissão necessária: ${f.permissao}` },
          id: (req.body as { id?: unknown } | null)?.id ?? null,
        });
      }
    }

    const transporte = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    const servidor = servidorDaSessao(s, empresaId);
    try {
      await servidor.connect(transporte);
      const cabecalhos = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === "string") cabecalhos.set(k, v);
        else if (Array.isArray(v)) cabecalhos.set(k, v.join(", "));
      }
      const pedido = new Request(`http://interno${req.url}`, {
        method: "POST",
        headers: cabecalhos,
        body: JSON.stringify(req.body ?? null),
      });
      const resposta = await transporte.handleRequest(pedido, { parsedBody: req.body });
      reply.code(resposta.status);
      resposta.headers.forEach((v, k) => {
        if (k !== "content-length") reply.header(k, v);
      });
      return reply.send(await resposta.text());
    } finally {
      await servidor.close().catch(() => undefined);
    }
  });
}
