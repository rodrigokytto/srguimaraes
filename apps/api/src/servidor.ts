import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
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
  integracoes,
  leiloes,
  poolGrupo,
  portal,
  registros,
} from "./catalogo.ts";
import { aplicarMigracoes, verificarMigracoes } from "./migracoes.ts";
import { pastasMigracoes } from "./pastas-migracoes.ts";
import { registrarPortal } from "./portal.ts";
import { serializarRequisicao } from "./privacidade-http.ts";
import { prontidao, validarPapelBanco, validarProducao } from "./producao.ts";
import { mudancaUsuario, novoUsuario, ServicoUsuarios, type UsuarioPublico } from "./usuarios.ts";

validarProducao(process.env);
const producaoEstrita = process.env.AMBIENTE_IMPLANTACAO === "producao";
const urlBanco = process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma";
const habilitados = (
  process.env.MODULOS_HABILITADOS ??
  "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,oportunidades,otica,construtora,c360,leiloes"
)
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

const { banco, pool: poolBase } = conectar(urlBanco);
const eventos = new BarramentoMemoria();
const servicos = new RegistroServicos();
if (conexaoPostgres) {
  const pastas = pastasMigracoes().filter((p) => p.modulo === "imobiliaria");
  await (process.env.MIGRACOES_MODO === "verificar" ? verificarMigracoes : aplicarMigracoes)(conexaoPostgres, pastas);
  if (producaoEstrita) {
    await validarPapelBanco(conexaoPostgres);
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
    if (!site) throw new Error("Site não inicializado. Execute o bootstrap explícito antes do runtime de produção.");
  } else {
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
}
if (poolGrupo) {
  const pastas = pastasMigracoes().filter((p) => p.modulo !== "imobiliaria");
  await (process.env.MIGRACOES_MODO === "verificar" ? verificarMigracoes : aplicarMigracoes)(poolGrupo, pastas);
  if (producaoEstrita) await validarPapelBanco(poolGrupo);
}
if (estadoPersistente) {
  const voltou = await estadoPersistente.carregar();
  console.log(voltou ? "Estado do piloto carregado do Cloud Storage." : "Sem estado salvo: começando do acervo.");
}
const plataforma = await montarPlataforma(catalogoModulos, habilitados, { db: banco, eventos, servicos });
const ativos = new Set(plataforma.modulos.map((m) => m.nome));

const app = Fastify({
  logger: {
    serializers: {
      req: serializarRequisicao,
    },
    redact: [
      "req.headers.authorization",
      "req.headers.cookie",
      'req.headers["asaas-access-token"]',
      'res.headers["set-cookie"]',
    ],
  },
  routerOptions: { maxParamLength: 5000 },
  bodyLimit: 20 * 1024 * 1024,
});
app.get("/saude/pronto", async (_req, reply) => {
  const ok = await prontidao([...(conexaoPostgres ? [conexaoPostgres] : []), ...(poolGrupo ? [poolGrupo] : [])]);
  return reply.code(ok ? 200 : 503).send({ ok, persistente: !!conexaoPostgres && !!poolGrupo });
});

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
  "portal.financeiro",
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
imobiliaria.definirValidadorResponsavel(async (site, id) =>
  (await usuarios.listar(site.tenantId, site.chave)).some(
    (u) => u.id === id && u.ativo && ["administrador", "operacao"].includes(u.perfil),
  ),
);
const senhaInicial = process.env.IMOB_SENHA_PAINEL ?? (process.env.NODE_ENV === "production" ? null : "casanova2026");
if (senhaInicial && !producaoEstrita) {
  for (const site of dadosIniciais().sites)
    await usuarios.inicializar(site.tenantId, site.chave, process.env.IMOB_USUARIO_PAINEL ?? "admin", senhaInicial);
}
/** Receita oftalmológica só nos perfis da ótica; o administrador do grupo não recebe acesso a ela. */
const PERMISSOES_OTICA_GESTAO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os"];
/** Cliente 360: CPF, telefone e e-mail sem máscara (c360.identidade.ver) só para o administrador. */
const PERMISSOES_C360_EQUIPE = ["c360.ler", "c360.importar", "c360.revisar", "c360.consentimento.gravar"];
const PERMISSOES_C360_ADMIN = [
  ...PERMISSOES_C360_EQUIPE,
  "c360.identidade.ver",
  "c360.unificar",
  "c360.segmento.gravar",
];
function permissoesUsuario(u: UsuarioPublico): string[] {
  if (u.perfil === "otica_atendente") return ["otica.ler", "otica.vender", "otica.os", "otica.receita.ler", "c360.ler"];
  if (u.perfil === "otica_optometrista")
    return ["otica.ler", "otica.os", "otica.receita.ler", "otica.receita.gravar", "c360.ler"];
  if (u.perfil === "administrador")
    return [
      ...PERMISSOES_EQUIPE,
      "acesso.gerenciar",
      "portal.gerenciar",
      "ia.usar",
      // Cérebro e IA: rotas, instruções, avaliações, rastros e caixa de aprovações.
      "ia.administrar",
      "ia.aprovar",
      "automacao.ler",
      "automacao.executar",
      "automacao.aprovar",
      "automacao.administrar",
      ...PERMISSOES_OTICA_GESTAO,
      ...PERMISSOES_C360_ADMIN,
      "construtora.ler",
      "construtora.obra.gravar",
      "construtora.etapa.gravar",
      "construtora.compra.gravar",
      "construtora.medicao.gravar",
      "construtora.medicao.aprovar",
      "construtora.unidade.publicar",
    ];
  const leitura = [
    "automacao.ler",
    "imobiliaria.ler",
    "imobiliaria.lead.ler",
    "dados.ler",
    "fiscal.ler",
    "integracoes.ler",
    "oportunidades.ler",
    "construtora.ler",
    "c360.ler",
  ];
  if (u.perfil === "consulta") return leitura;
  if (u.perfil === "financeiro")
    return [...leitura, ...PERMISSOES_EQUIPE.filter((p) => p.startsWith("fiscal.") || p === "portal.financeiro")];
  return [
    "automacao.ler",
    ...PERMISSOES_C360_EQUIPE,
    ...PERMISSOES_EQUIPE.filter((p) => p !== "portal.financeiro" && (!p.startsWith("fiscal.") || p === "fiscal.ler")),
  ];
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
await registrarPortal(app, {
  origensPermitidas: (
    process.env.PORTAL_ORIGENS_PERMITIDAS ?? (producaoEstrita ? new URL(process.env.SITE_URL_PUBLICA!).origin : "")
  )
    .split(",")
    .filter(Boolean),
  portal,
  producao: process.env.NODE_ENV === "production",
  habilitado: () => ativos.has("portal"),
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessaoEquipe: sessaoVigente,
});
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
app.get("/painel/ambiente", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  return {
    revisao: process.env.K_REVISION ?? "local",
    commit: process.env.RELEASE_SHA ?? "nao-informado",
    armazenamento: {
      imobiliaria: conexaoPostgres ? "postgres" : estadoPersistente ? "arquivo" : "memoria",
      grupo: poolGrupo ? "postgres" : "memoria",
    },
    modulos: [...ativos],
    permissoes: s.permissoes,
    agendamentoSolicitado: process.env.AUTOMACAO_AGENDADA === "1",
  };
});
app.get("/painel/equipe", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s?.permissoes.includes("imobiliaria.lead.gravar"))
    return reply.code(403).send({ erro: "Sem permissão para atribuir atendimento." });
  return (await usuarios.listar(s.tenantId, s.site))
    .filter((u) => u.ativo && ["administrador", "operacao"].includes(u.perfil))
    .map((u) => ({ id: u.id, nome: u.nome }));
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
  const [resultadoLeiloes, resultadoMercado] = await Promise.allSettled([
    integracoes.coletas.executarAdicionais(site.tenantId, site.empresaId),
    integracoes.radar.coletar(site.tenantId, site.empresaId),
  ]);
  return {
    leiloes: resultadoLeiloes.status === "fulfilled" ? resultadoLeiloes.value : { erro: "Falha no radar de leilões." },
    mercado:
      resultadoMercado.status === "fulfilled"
        ? {
            total: resultadoMercado.value.anuncios.length,
            execucoes: resultadoMercado.value.execucoes.slice(-4),
            grafo: resultadoMercado.value.grafo,
          }
        : { erro: "Falha no radar regional; resultados anteriores preservados." },
  };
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
        : `User-agent: *\nDisallow: /painel\nDisallow: /plataforma\nDisallow: /cliente\nDisallow: /api/cliente\nSitemap: ${req.protocol}://${req.hostname}/sitemap.xml\n`,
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
    allowMethodOverride: true,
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
      app.log.error({ path, codigo: error.code });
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
    if (req.method !== "GET" || req.url.startsWith("/api/"))
      return reply.code(404).send({ erro: "Rota não encontrada." });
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
}
app.addHook("onClose", async () => {
  if (persistente) await persistente.gravarAgora();
  await Promise.all(
    [...new Set([poolBase, ...(conexaoPostgres ? [conexaoPostgres] : []), ...(poolGrupo ? [poolGrupo] : [])])].map(
      (p) => p.end(),
    ),
  );
});
let encerrando = false;
for (const sinal of ["SIGTERM", "SIGINT"] as const)
  process.on(sinal, () => {
    if (encerrando) return;
    encerrando = true;
    app
      .close()
      .then(() => {
        process.exitCode = 0;
      })
      .catch(() => {
        process.exitCode = 1;
      });
  });
await app.listen({ port: porta, host: "0.0.0.0" });

// Primeira subida sem oportunidades: já busca a lista da Caixa em segundo plano (o radar diário mantém).
if (ativos.has("leiloes") && process.env.LEILOES_CARGA_INICIAL !== "0") {
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (site && !(await leiloes.repositorio.listarOportunidades(site.tenantId)).length) {
    integracoes.coletas
      .executarAdicionais(site.tenantId, site.empresaId, ["leiloes_caixa", "leiloes_uniao"])
      .then((r) =>
        app.log.info(
          { fontes: r.map((f) => ({ id: f.id, executado: f.executado })) },
          "Leilões: carga inicial controlada pela central",
        ),
      )
      .catch((e) =>
        app.log.warn(`Leilões: carga inicial falhou (${(e as Error).message}); dá para enviar o arquivo pela tela.`),
      );
  }
}
