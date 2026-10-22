import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { conectar } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, montarPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { type FastifyTRPCPluginOptions, fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
import { z } from "zod";
import { emitirToken, lerToken, senhaConfere } from "./acesso.ts";
import {
  type AppRouter,
  appRouter,
  catalogoModulos,
  conexaoPostgres,
  dadosIniciais,
  estadoPersistente,
  imobiliaria,
  leiloes,
} from "./catalogo.ts";
import { aplicarMigracoes } from "./migracoes.ts";

const urlBanco = process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma";
const habilitados = (process.env.MODULOS_HABILITADOS ?? "core,pessoas,crm,ia,imobiliaria,leiloes")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

const { banco } = conectar(urlBanco);
const eventos = new BarramentoMemoria();
const servicos = new RegistroServicos();
if (conexaoPostgres) {
  // Cloud SQL: migrations pendentes e, no banco vazio, a carga do acervo da Casa Nova.
  const dir =
    process.env.IMOB_MIGRATIONS_DIR ??
    fileURLToPath(new URL("../../../packages/mod-imobiliaria/migrations", import.meta.url));
  const dirLeiloes =
    process.env.LEILOES_MIGRATIONS_DIR ??
    fileURLToPath(new URL("../../../packages/mod-leiloes/migrations", import.meta.url));
  await aplicarMigracoes(conexaoPostgres, [
    { modulo: "imobiliaria", dir },
    { modulo: "leiloes", dir: dirLeiloes },
  ]);
  const inicial = dadosIniciais();
  for (const site of inicial.sites) {
    const existente = await imobiliaria.repositorio.resolverSite(site.chave);
    await imobiliaria.repositorio.salvarSite(
      existente ? { ...existente, urlPublica: site.urlPublica, marca: site.marca, contatos: site.contatos } : site,
    );
    if (!existente) {
      for (const i of inicial.imoveis) await imobiliaria.repositorio.salvarImovel(i);
      console.log(`Carga inicial: ${inicial.imoveis.length} imóveis gravados no Postgres.`);
    }
  }
}
if (estadoPersistente) {
  const voltou = await estadoPersistente.carregar();
  console.log(voltou ? "Estado do piloto carregado do Cloud Storage." : "Sem estado salvo: começando do acervo.");
}
const plataforma = await montarPlataforma(catalogoModulos, habilitados, { db: banco, eventos, servicos });
const ativos = new Set(plataforma.modulos.map((m) => m.nome));

// 20 MB: a lista nacional da Caixa (8 MB) pode ser enviada pela tela de leilões em base64.
const app = Fastify({ logger: true, maxParamLength: 5000, bodyLimit: 20 * 1024 * 1024 });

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

// ---------- Imobiliária: login do painel, feed dos portais, sitemap ----------

const PERMISSOES_EQUIPE = [
  "imobiliaria.ler",
  "imobiliaria.imovel.gravar",
  "imobiliaria.imovel.publicar",
  "imobiliaria.lead.ler",
  "imobiliaria.lead.gravar",
  "leiloes.ler",
  "leiloes.gravar",
];
const tentativasLogin = new Map<string, number[]>();

app.post("/painel/entrar", async (req, reply) => {
  const corpo = z.object({ site: z.string().min(2).max(120), senha: z.string().min(1).max(200) }).safeParse(req.body);
  if (!corpo.success) return reply.code(400).send({ erro: "Informe a senha." });
  const recentes = (tentativasLogin.get(req.ip) ?? []).filter((t) => t > Date.now() - 15 * 60_000);
  if (recentes.length >= 8) return reply.code(429).send({ erro: "Muitas tentativas. Aguarde 15 minutos." });
  recentes.push(Date.now());
  tentativasLogin.set(req.ip, recentes);
  const site = await imobiliaria.repositorio.resolverSite(corpo.data.site);
  // Provisório: uma senha por instalação. Em produção, usuários do Keycloak com perfis de acesso.
  const senha = process.env.IMOB_SENHA_PAINEL ?? (process.env.NODE_ENV === "production" ? null : "casanova2026");
  if (!site || !senha || !senhaConfere(corpo.data.senha, senha)) {
    return reply.code(401).send({ erro: "Senha incorreta." });
  }
  tentativasLogin.delete(req.ip);
  return emitirToken({ tenantId: site.tenantId, usuarioId: "equipe", permissoes: PERMISSOES_EQUIPE, site: site.chave });
});

app.get<{ Params: { site: string }; Querystring: { token?: string } }>(
  "/imobiliaria/:site/vrsync.xml",
  async (req, reply) => {
    const xml = await imobiliaria.http.feedVrsync(req.params.site, req.query.token);
    if (!xml) return reply.code(404).send("Feed não encontrado.");
    return reply.type("application/xml; charset=utf-8").send(xml);
  },
);

// Agentes autônomos: o Cloud Scheduler chama esta rota a cada hora com o token do Secret Manager.
app.post("/agentes/rodar", async (req, reply) => {
  const esperado = process.env.AGENDADOR_TOKEN;
  const recebido = req.headers["x-agendador-token"];
  if (!esperado || typeof recebido !== "string" || !senhaConfere(recebido, esperado))
    return reply.code(401).send({ erro: "Não autorizado." });
  const r = await imobiliaria.http.rodarAgentes(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (!r) return reply.code(404).send({ erro: "Site não encontrado." });
  return r;
});

// Radar de leilões: o Cloud Scheduler chama uma vez por dia (lista nova da Caixa sai de madrugada).
app.post("/leiloes/radar", async (req, reply) => {
  const esperado = process.env.AGENDADOR_TOKEN;
  const recebido = req.headers["x-agendador-token"];
  if (!esperado || typeof recebido !== "string" || !senhaConfere(recebido, esperado))
    return reply.code(401).send({ erro: "Não autorizado." });
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (!site) return reply.code(404).send({ erro: "Site não encontrado." });
  return leiloes.http.radarDiario(site.tenantId);
});

app.get("/sitemap.xml", async (req, reply) => {
  // No ambiente de teste o domínio é o do Cloud Run: cai no site padrão.
  const xml =
    (await imobiliaria.http.sitemap(req.hostname.split(":")[0] ?? "")) ??
    (process.env.IMOB_SITE_PADRAO ? await imobiliaria.http.sitemap(process.env.IMOB_SITE_PADRAO) : null);
  if (!xml) return reply.code(404).send("Sitemap não encontrado.");
  return reply.type("application/xml; charset=utf-8").send(xml);
});

// Ambiente de teste: o Google não deve indexar uma cópia do site da imobiliária.
const naoIndexar = process.env.IMOB_NAO_INDEXAR === "1";
if (naoIndexar) {
  app.addHook("onSend", async (_req, reply) => {
    reply.header("x-robots-tag", "noindex, nofollow");
  });
}

app.get("/robots.txt", async (req, reply) =>
  reply
    .type("text/plain")
    .send(
      naoIndexar
        ? "User-agent: *\nDisallow: /\n"
        : `User-agent: *\nDisallow: /painel\nDisallow: /plataforma\nSitemap: ${req.protocol}://${req.hostname}/sitemap.xml\n`,
    ),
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
      const sessao = lerToken(req.headers.authorization);
      if (sessao) {
        return {
          tenantId: sessao.tenantId,
          usuarioId: sessao.usuarioId,
          permissoes: new Set(sessao.permissoes),
          db: banco,
          eventos,
          servicos,
        };
      }
      // Só em desenvolvimento: tenant e permissões por cabeçalho, para testar a API sem login.
      const dev = process.env.NODE_ENV !== "production";
      const tenantId = dev ? ((req.headers["x-tenant-id"] as string | undefined) ?? null) : null;
      const permissoes = new Set(
        dev ? ((req.headers["x-permissoes"] as string | undefined) ?? "").split(",").filter(Boolean) : [],
      );
      return { tenantId, usuarioId: null, permissoes, db: banco, eventos, servicos };
    },
    onError({ path, error }) {
      app.log.error({ path, erro: error.message });
    },
  } satisfies FastifyTRPCPluginOptions<AppRouter>["trpcOptions"],
});

// Site da imobiliária já compilado (apps/site-imobiliaria/dist), com fallback para as rotas do React.
const pastaSite = process.env.SITE_DIR ? resolve(process.env.SITE_DIR) : null;
if (pastaSite && existsSync(pastaSite)) {
  const tipos: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".json": "application/json",
  };
  app.setNotFoundHandler(async (req, reply) => {
    if (req.method !== "GET") return reply.code(404).send({ erro: "Rota não encontrada." });
    const caminho = normalize(decodeURIComponent(req.url.split("?")[0] ?? "/")).replace(/^(\.\.[/\\])+/, "");
    const arquivo = join(pastaSite, caminho);
    if (arquivo.startsWith(pastaSite) && extname(arquivo) && existsSync(arquivo)) {
      const imutavel = caminho.startsWith("/assets/");
      reply.header("cache-control", imutavel ? "public, max-age=31536000, immutable" : "no-cache");
      return reply.type(tipos[extname(arquivo)] ?? "application/octet-stream").send(await readFile(arquivo));
    }
    return reply
      .type("text/html; charset=utf-8")
      .header("cache-control", "no-cache")
      .send(await readFile(join(pastaSite, "index.html")));
  });
}

const porta = Number(process.env.PORT ?? 3000);
const persistente = estadoPersistente;
if (persistente) {
  // Grava antes de responder quando algo mudou (no Cloud Run a CPU para depois da resposta).
  app.addHook("onSend", async (req, _reply, payload) => {
    // Sem mudança é instantâneo; com mudança grava no máximo a cada 2 s (o SIGTERM pega o resto).
    await persistente.gravarSePreciso().catch((e) => req.log.error(e, "falha ao gravar o estado"));
    return payload;
  });
  // Cloud Run manda SIGTERM antes de desligar a instância ociosa: última gravação.
  process.on("SIGTERM", () => {
    persistente
      .gravarAgora()
      .catch(() => {})
      .finally(() => process.exit(0));
  });
}
await app.listen({ port: porta, host: "0.0.0.0" });

// Primeira subida sem oportunidades: já busca a lista da Caixa em segundo plano (o radar diário mantém).
if (ativos.has("leiloes") && process.env.LEILOES_CARGA_INICIAL !== "0") {
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (site && !(await leiloes.repositorio.listarOportunidades(site.tenantId)).length) {
    leiloes.http
      .radarDiario(site.tenantId)
      .then((r) => app.log.info({ importacao: r.importacao }, "Leilões: carga inicial da lista da Caixa"))
      .catch((e) =>
        app.log.warn(`Leilões: carga inicial falhou (${(e as Error).message}); dá para enviar o arquivo pela tela.`),
      );
  }
}
