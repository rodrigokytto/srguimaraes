import { conectar } from "@plataforma/db";
import { BarramentoMemoria, montarPlataforma, RegistroServicos, type ContextoPlataforma } from "@plataforma/modulo-sdk";
import { fastifyTRPCPlugin, type FastifyTRPCPluginOptions } from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
import { appRouter, catalogoModulos, type AppRouter } from "./catalogo.ts";

const urlBanco = process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma";
const habilitados = (process.env.MODULOS_HABILITADOS ?? "core,pessoas,crm,ia")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

const { banco } = conectar(urlBanco);
const eventos = new BarramentoMemoria();
const servicos = new RegistroServicos();
const plataforma = await montarPlataforma(catalogoModulos, habilitados, { db: banco, eventos, servicos });
const ativos = new Set(plataforma.modulos.map((m) => m.nome));

const app = Fastify({ logger: true, maxParamLength: 5000 });

app.get("/saude", async () => ({
  ok: true,
  modulos: [...ativos],
  ferramentasAgente: plataforma.ferramentas.length,
}));

/** Catálogo de ferramentas para o orquestrador de agentes / servidor MCP. */
app.get("/agentes/ferramentas", async () =>
  plataforma.ferramentas.map((f) => ({
    nome: f.nome,
    descricao: f.descricao,
    permissao: f.permissao,
    efeitoColateral: f.efeitoColateral,
  })),
);

// Bloqueia chamadas a módulos que o tenant/instalação não contratou.
app.addHook("onRequest", async (req, reply) => {
  const caminho = req.url.split("?")[0] ?? "";
  if (!caminho.startsWith("/trpc/")) return;
  const procedimentos = caminho.slice("/trpc/".length).split(",");
  const bloqueado = procedimentos.find((p) => !ativos.has(p.split(".")[0] ?? ""));
  if (bloqueado) {
    return reply.code(404).send({ erro: `Módulo não habilitado nesta instalação: ${bloqueado.split(".")[0]}` });
  }
});

await app.register(fastifyTRPCPlugin, {
  prefix: "/trpc",
  trpcOptions: {
    router: appRouter,
    createContext({ req }): ContextoPlataforma {
      // Provisório: em produção tenant, usuário e permissões vêm do token (better-auth / Keycloak).
      const tenantId = (req.headers["x-tenant-id"] as string | undefined) ?? null;
      const permissoes = new Set(((req.headers["x-permissoes"] as string | undefined) ?? "").split(",").filter(Boolean));
      return { tenantId, usuarioId: null, permissoes, db: banco, eventos, servicos };
    },
    onError({ path, error }) {
      app.log.error({ path, erro: error.message });
    },
  } satisfies FastifyTRPCPluginOptions<AppRouter>["trpcOptions"],
});

const porta = Number(process.env.PORT ?? 3000);
await app.listen({ port: porta, host: "0.0.0.0" });
