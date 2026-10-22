import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { conectar } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, montarPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { type FastifyTRPCPluginOptions, fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { emitirToken, lerToken, senhaConfere } from "./acesso.ts";
import { autorizarExecucao } from "./autorizacao-agentes.ts";
import {
  type AppRouter,
  appRouter,
  automacao,
  catalogoModulos,
  conexaoPostgres,
  dadosIniciais,
  estadoPersistente,
  imobiliaria,
  leiloes,
  poolGrupo,
  registros,
} from "./catalogo.ts";
import { aplicarMigracoes } from "./migracoes.ts";
import { mudancaUsuario, novoUsuario, ServicoUsuarios, type UsuarioPublico } from "./usuarios.ts";

const urlBanco = process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma";
const habilitados = (
  process.env.MODULOS_HABILITADOS ??
  "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,oportunidades,otica,leiloes"
)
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
if (poolGrupo) {
  await aplicarMigracoes(poolGrupo, [
    ...["dados", "fiscal", "integracoes", "automacao", "oportunidades", "otica"].map((modulo) => ({
      modulo,
      dir: process.env.GRUPO_MIGRATIONS_DIR
        ? join(process.env.GRUPO_MIGRATIONS_DIR, modulo)
        : fileURLToPath(new URL(`../../../packages/mod-${modulo}/migrations`, import.meta.url)),
    })),
    {
      modulo: "acesso",
      dir: process.env.GRUPO_MIGRATIONS_DIR
        ? join(process.env.GRUPO_MIGRATIONS_DIR, "acesso")
        : fileURLToPath(new URL("../migrations/acesso", import.meta.url)),
    },
  ]);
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
  "dados.ler",
  "dados.importar",
  "integracoes.ler",
  "integracoes.verificar",
  "fiscal.ler",
  "fiscal.rascunho.gravar",
  "fiscal.recibo.confirmar",
  "fiscal.recibo.cancelar",
  "fiscal.nfse.homologacao",
  "oportunidades.ler",
  "oportunidades.importar",
  "oportunidades.analisar",
  "leiloes.ler",
  "leiloes.gravar",
];
const usuarios = new ServicoUsuarios(registros("acesso"));
const senhaInicial = process.env.IMOB_SENHA_PAINEL ?? (process.env.NODE_ENV === "production" ? null : "casanova2026");
if (senhaInicial) {
  for (const site of dadosIniciais().sites)
    await usuarios.inicializar(site.tenantId, site.chave, process.env.IMOB_USUARIO_PAINEL ?? "admin", senhaInicial);
}
/** Receita oftalmológica só nos perfis da ótica; o administrador do grupo não recebe acesso a ela. */
const PERMISSOES_OTICA_GESTAO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os"];
function permissoesUsuario(u: UsuarioPublico): string[] {
  if (u.perfil === "otica_atendente") return ["otica.ler", "otica.vender", "otica.os", "otica.receita.ler"];
  if (u.perfil === "otica_optometrista") return ["otica.ler", "otica.os", "otica.receita.ler", "otica.receita.gravar"];
  if (u.perfil === "administrador")
    return [
      ...PERMISSOES_EQUIPE,
      "acesso.gerenciar",
      "ia.usar",
      "automacao.ler",
      "automacao.executar",
      "automacao.aprovar",
      "automacao.administrar",
      ...PERMISSOES_OTICA_GESTAO,
    ];
  const leitura = [
    "automacao.ler",
    "imobiliaria.ler",
    "imobiliaria.lead.ler",
    "dados.ler",
    "fiscal.ler",
    "integracoes.ler",
    "oportunidades.ler",
  ];
  if (u.perfil === "consulta") return leitura;
  if (u.perfil === "financeiro") return [...leitura, ...PERMISSOES_EQUIPE.filter((p) => p.startsWith("fiscal."))];
  return ["automacao.ler", ...PERMISSOES_EQUIPE.filter((p) => !p.startsWith("fiscal.") || p === "fiscal.ler")];
}
automacao.motor.definirAutorizador((ctx) =>
  autorizarExecucao(ctx, {
    resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
    listarUsuarios: (tenant, site) => usuarios.listar(tenant, site),
    permissoes: permissoesUsuario,
    agendadorLiberado: () => process.env.AUTOMACAO_AGENDADA === "1" && automacao.motor.modo === "postgres",
  }),
);
async function sessaoVigente(cabecalho: string | undefined): Promise<Sessao | null> {
  const sessao = lerToken(cabecalho);
  if (!sessao || sessao.versaoUsuario === undefined) return null;
  const u = await usuarios.validar(sessao.tenantId, sessao.site, sessao.usuarioId, sessao.versaoUsuario);
  return u ? { ...sessao, permissoes: permissoesUsuario(u) } : null;
}
const tentativasLogin = new Map<string, number[]>();
app.post("/painel/entrar", async (req, reply) => {
  const corpo = z
    .object({
      site: z.string().min(2).max(120),
      usuario: z.string().min(3).max(100).optional(),
      senha: z.string().min(1).max(200),
    })
    .safeParse(req.body);
  if (!corpo.success) return reply.code(400).send({ erro: "Informe usuário e senha." });
  const recentes = (tentativasLogin.get(req.ip) ?? []).filter((t) => t > Date.now() - 15 * 60_000);
  if (recentes.length >= 8) return reply.code(429).send({ erro: "Muitas tentativas. Aguarde 15 minutos." });
  if (tentativasLogin.size > 10000)
    for (const [ip, datas] of tentativasLogin)
      if (!datas.some((t) => t > Date.now() - 15 * 60_000)) tentativasLogin.delete(ip);
  recentes.push(Date.now());
  tentativasLogin.set(req.ip, recentes);
  const site = await imobiliaria.repositorio.resolverSite(corpo.data.site);
  const u = site
    ? await usuarios.autenticar(site.tenantId, site.chave, corpo.data.usuario ?? "admin", corpo.data.senha)
    : null;
  if (!site || !u) return reply.code(401).send({ erro: "Usuário ou senha incorretos." });
  tentativasLogin.delete(req.ip);
  return {
    ...emitirToken({
      tenantId: site.tenantId,
      usuarioId: u.id,
      permissoes: permissoesUsuario(u),
      site: site.chave,
      versaoUsuario: u.versao,
    }),
    usuario: u.nome,
  };
});
app.get("/painel/sessao", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  return {
    usuario: (await usuarios.listar(s.tenantId, s.site)).find((u) => u.id === s.usuarioId),
    gerenciar: s.permissoes.includes("acesso.gerenciar"),
    persistente: usuarios.persistente,
  };
});
app.get("/painel/usuarios", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if (!s.permissoes.includes("acesso.gerenciar")) return reply.code(403).send({ erro: "Somente administrador." });
  return usuarios.listar(s.tenantId, s.site);
});
app.post("/painel/usuarios", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if (!s.permissoes.includes("acesso.gerenciar")) return reply.code(403).send({ erro: "Somente administrador." });
  const dados = novoUsuario.safeParse(req.body);
  if (!dados.success)
    return reply.code(400).send({ erro: "Confira nome, usuário, perfil e senha com pelo menos 12 caracteres." });
  try {
    return await usuarios.criar(s.tenantId, s.site, s.usuarioId, dados.data);
  } catch (e) {
    return reply.code(400).send({ erro: (e as Error).message });
  }
});
app.patch<{ Params: { id: string } }>("/painel/usuarios/:id", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if (!s.permissoes.includes("acesso.gerenciar")) return reply.code(403).send({ erro: "Somente administrador." });
  const dados = mudancaUsuario.safeParse(req.body);
  if (!dados.success) return reply.code(400).send({ erro: "Dados inválidos." });
  try {
    return await usuarios.alterar(s.tenantId, s.site, s.usuarioId, req.params.id, dados.data);
  } catch (e) {
    return reply.code(400).send({ erro: (e as Error).message });
  }
});
app.post("/painel/minha-senha", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  const dados = z.object({ atual: z.string().max(200), nova: z.string().min(12).max(200) }).safeParse(req.body);
  if (!dados.success) return reply.code(400).send({ erro: "Nova senha precisa de pelo menos 12 caracteres." });
  try {
    return await usuarios.trocarSenha(s.tenantId, s.site, s.usuarioId, dados.data.atual, dados.data.nova);
  } catch (e) {
    return reply.code(400).send({ erro: (e as Error).message });
  }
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
  if (process.env.AUTOMACAO_AGENDADA === "1" && automacao.motor.modo === "postgres") {
    const chave = process.env.IMOB_SITE_PADRAO ?? "casanova";
    const site = await imobiliaria.repositorio.resolverSite(chave);
    if (site) {
      const contexto = {
        tenantId: site.tenantId,
        empresaId: site.empresaId,
        site: chave,
        ator: "agendador",
        permissoes: ["dados.ler", "dados.importar", "integracoes.verificar", "fiscal.ler"],
      };
      for (const fluxo of ["sentinela_dados", "sentinela_integracoes", "auditor_documentos"])
        await automacao.motor.enfileirar(contexto, fluxo, `hora-${new Date().toISOString().slice(0, 13)}`);
      const inicio = Date.now();
      for (let i = 0; i < 5 && Date.now() - inicio < 30_000; i++)
        if (!(await automacao.motor.processarUma(site.tenantId, site.empresaId))) break;
    }
  }
  return r;
});

// Radar de leilões: o Cloud Scheduler chama uma vez por dia (Caixa e União; a lista da Caixa sai de madrugada).
app.post("/leiloes/radar", async (req, reply) => {
  const esperado = process.env.AGENDADOR_TOKEN;
  const recebido = req.headers["x-agendador-token"];
  if (!esperado || typeof recebido !== "string" || !senhaConfere(recebido, esperado))
    return reply.code(401).send({ erro: "Não autorizado." });
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (!site) return reply.code(404).send({ erro: "Site não encontrado." });
  return leiloes.http.radarTodasFontes(site.tenantId);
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
    async createContext({ req }): Promise<ContextoPlataforma> {
      const sessao = await sessaoVigente(req.headers.authorization);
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
      .radarTodasFontes(site.tenantId)
      .then((r) => app.log.info({ resultados: r.resultados }, "Leilões: carga inicial das fontes oficiais"))
      .catch((e) =>
        app.log.warn(`Leilões: carga inicial falhou (${(e as Error).message}); dá para enviar o arquivo pela tela.`),
      );
  }
}
