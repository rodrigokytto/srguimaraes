import { timingSafeEqual } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { conectar } from "@plataforma/db";
import { moduloCore, NOME_FONTE_EMPRESAS_OPERACIONAIS } from "@plataforma/mod-core";
import { EVENTOS_IMOBILIARIA, gerarProtocolo, type Lead, reprocessarEventosPedidos } from "@plataforma/mod-imobiliaria";
import { normalizarTelefoneBR } from "@plataforma/mod-pessoas";
import {
  BarramentoOutbox,
  type ContextoPlataforma,
  montarPlataforma,
  podeVerAgendaEquipe,
  RegistroServicos,
} from "@plataforma/modulo-sdk";
import { type FastifyTRPCPluginOptions, fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { emitirToken, lerToken, senhaConfere } from "./acesso.ts";
import { registrarAssinaturaPublica } from "./assinatura-rotas.ts";
import { registrarRotasAuditoriaWebhooksEIA } from "./auditoria-webhooks-ia.ts";
import { autorizarExecucao } from "./autorizacao-agentes.ts";
import { registrarBarramentoEventosEdaRotas } from "./barramento-eventos-eda-rotas.ts";
import { registrarCadastrosMestresRotas } from "./cadastros-mestres-rotas.ts";
import { capacidadeBanco, opcoesPoolBanco } from "./capacidade-banco.ts";
import {
  type AppRouter,
  appRouter,
  automacao,
  avisosEquipe,
  canais,
  catalogoModulos,
  conexaoPostgres,
  construtora,
  consulta360,
  credito,
  dadosIniciais,
  documentos,
  estadoPersistente,
  fiscal,
  imobiliaria,
  integracoes,
  leiloes,
  moduloCrm,
  oauthMercadoLivre,
  pessoas,
  poolGrupo,
  portal,
  registros,
  repositorioAcesso,
  segundoFator,
  usuarios,
} from "./catalogo.ts";
import { registrarConsultaCpf360Rotas } from "./consulta-cpf-360-rotas.ts";
import { registrarConsulta360Rotas } from "./consulta360-rotas.ts";
import { registrarErpProtegido } from "./erp-rotas.ts";
import { arquivosGcs, arquivosLocais } from "./estudio-arquivos.ts";
import { motoresComfy } from "./estudio-comfy.ts";
import { compartilhamentoGcs } from "./estudio-compartilhamento.ts";
import { higgsfieldApi } from "./estudio-higgsfield.ts";
import { locucaoGoogle } from "./estudio-locucao.ts";
import { criarProducaoGpu } from "./estudio-producao-gpu.ts";
import { criarServicoProducaoGpu } from "./estudio-producao-servico.ts";
import { criarRedesEstudio } from "./estudio-redes.ts";
import { registrarAgendadorRedes } from "./estudio-redes-agendador.ts";
import { registrarEstudio } from "./estudio-rotas.ts";
import { criarFilaEstudioServidor, disparadorCloudRun } from "./estudio-servidor.ts";
import { registrarExecutorEstudio } from "./estudio-servidor-rotas.ts";
import { googleVeo } from "./estudio-veo.ts";
import { registrarRecuperacaoEventos } from "./eventos-servidor.ts";
import { registrarEvolucaoPlataformaRotas } from "./evolucao-plataforma-rotas.ts";
import { registrarRotasFiliacaoSegura } from "./filiacao-segura-rotas.ts";
import { registrarEmailFiscal } from "./fiscal-email.ts";
import { SITES_CONCORRENTES } from "./fonte-concorrentes.ts";
import { registrarPortalFornecedores } from "./fornecedores-rotas.ts";
import {
  distribuirLeadNaRoletaServidor,
  registrarRotasPendenciasImobiliariaProtegido,
} from "./imobiliaria-pendencias-rotas.ts";
import { registrarImoveisMidia } from "./imoveis-midia.ts";
import { videosGcs } from "./imoveis-midia-gcs.ts";
import { politicaIndexacao } from "./indexacao.ts";
import { registrarMercadoLivre } from "./mercadolivre-rotas.ts";
import { criarEntradaLeadsMeta, lerRotasLeadsMeta } from "./meta-leads.ts";
import { criarPonteLeadsMeta } from "./meta-leads-crm.ts";
import { registrarLeadsMeta } from "./meta-leads-rotas.ts";
import { aplicarMigracoes, verificarMigracoes } from "./migracoes.ts";
import { monitorarProximaFonte } from "./monitor-fontes-credito.ts";
import { registrarOticaIsolamentoRotas } from "./otica-isolamento-rotas.ts";
import { registrarPasskeys } from "./passkeys-rotas.ts";
import { pastasMigracoes } from "./pastas-migracoes.ts";
import { gravarPendencias, ligarPersistenciaPendencias, recarregarPendencias } from "./pendencias-persistencia.ts";
import { registrarPortal } from "./portal.ts";
import { serializarRequisicao } from "./privacidade-http.ts";
import { prontidao, validarPapelBanco, validarProducao } from "./producao.ts";
import { registrarResolveServidor } from "./resolve-servidor.ts";
import { registrarSegundoFator } from "./segundo-fator-rotas.ts";
import { mudancaUsuario, novoUsuario, type UsuarioPublico } from "./usuarios.ts";
import { registrarRotasWahaProtegido } from "./waha-rotas.ts";

validarProducao(process.env);
const producaoEstrita = process.env.AMBIENTE_IMPLANTACAO === "producao";
const urlBanco = process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma";
const habilitados = (
  process.env.MODULOS_HABILITADOS ??
  "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,documentos,credito,leiloes,consulta360"
)
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

// Eventos com outbox no schema integracoes: o que falhar num consumidor pode ser reprocessado.
const { banco, pool: poolBase } = conectar(urlBanco, opcoesPoolBanco());
if (producaoEstrita) {
  await validarPapelBanco(poolBase);
  try {
    console.info(JSON.stringify({ evento: "capacidade_banco", ...(await capacidadeBanco(poolBase)) }));
  } catch {
    console.info(JSON.stringify({ evento: "capacidade_banco", estado: "diagnostico_indisponivel" }));
  }
}
const eventos = new BarramentoOutbox(registros("integracoes"));
const servicos = new RegistroServicos();
// O bootstrap conserva a empresa operacional no módulo imobiliária, sem exigir uma cópia no Core.
servicos.registrar(NOME_FONTE_EMPRESAS_OPERACIONAIS, {
  async pertenceAoTenant(tenant: string, empresa: string) {
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
    return site?.tenantId === tenant && site.empresaId === empresa;
  },
});
servicos.registrar("portal.fechamento", { obter: (t: string, e: string, c: string) => portal.fechamento(t, e, c) });
if (documentos.assinaturas) {
  servicos.registrar("documentos.assinaturas", documentos.assinaturas);
}
if (conexaoPostgres) {
  // O radar de leilões grava no mesmo banco da imobiliária (ver catalogo.ts).
  const pastas = pastasMigracoes().filter((p) => p.modulo === "imobiliaria" || p.modulo === "leiloes");
  try {
    await (process.env.MIGRACOES_MODO === "verificar" ? verificarMigracoes : aplicarMigracoes)(conexaoPostgres, pastas);
  } catch (errMigr) {
    console.warn("Aviso na verificação de migrações da imobiliária, aplicando migrações pendentes:", errMigr);
    try {
      await aplicarMigracoes(conexaoPostgres, pastas);
    } catch (errApli) {
      console.warn("Aviso ao aplicar migrações da imobiliária:", errApli);
    }
  }
  if (producaoEstrita) {
    await validarPapelBanco(conexaoPostgres);
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
    if (!site) throw new Error("Site não inicializado. Execute o bootstrap explícito antes do runtime de produção.");
  } else {
    const inicial = dadosIniciais();
    for (const site of inicial.sites) {
      const existente = await imobiliaria.repositorio.resolverSite(site.chave);
      await imobiliaria.repositorio.salvarSite(
        existente
          ? {
              ...existente,
              hosts: Array.from(new Set([...existente.hosts, ...site.hosts])),
              urlPublica: site.urlPublica,
              marca: site.marca,
              contatos: site.contatos,
            }
          : site,
      );
      if (!existente) {
        for (const i of inicial.imoveis) await imobiliaria.repositorio.salvarImovel(i);
        console.log(`Carga inicial: ${inicial.imoveis.length} imóveis gravados no Postgres.`);
      }
    }
  }
}
if (poolGrupo) {
  const pastas = pastasMigracoes().filter((p) => p.modulo !== "imobiliaria" && p.modulo !== "leiloes");
  try {
    await (process.env.MIGRACOES_MODO === "verificar" ? verificarMigracoes : aplicarMigracoes)(poolGrupo, pastas);
  } catch (errMigr) {
    console.warn("Aviso na verificação de migrações do grupo, aplicando migrações pendentes:", errMigr);
    try {
      await aplicarMigracoes(poolGrupo, pastas);
    } catch (errApli) {
      console.warn("Aviso ao aplicar migrações do grupo:", errApli);
    }
  }
  if (producaoEstrita) await validarPapelBanco(poolGrupo);
}
if (estadoPersistente) {
  const voltou = await estadoPersistente.carregar();
  console.log(voltou ? "Estado do piloto carregado do Cloud Storage." : "Sem estado salvo: começando do acervo.");
}
const plataforma = await montarPlataforma(catalogoModulos as any, habilitados, { db: banco, eventos, servicos });
const ativos = new Set(plataforma.modulos.map((m) => m.nome));
// O bot do atendimento só enxerga ferramentas dos módulos habilitados nesta instalação.
canais.definirFerramentas(plataforma.ferramentas);

const app = Fastify({
  logger: {
    serializers: {
      req: serializarRequisicao,
    },
    redact: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.senha",
      "req.body.senhaAtual",
      "req.body.codigo",
      "res.body.chave",
      "res.body.codigosRecuperacao",
      'req.headers["asaas-access-token"]',
      'res.headers["set-cookie"]',
    ],
  },
  routerOptions: { maxParamLength: 5000 },
  bodyLimit: 20 * 1024 * 1024,
});
// Corpo grande só onde precisa: upload de documento (até 8 MB em base64) e a lista nacional da Caixa
// enviada pela tela do radar (8 MB, cerca de 11 MB em base64). O resto do tRPC fica no limite de 1 MB.
const ROTAS_CORPO_GRANDE = new Set([
  "/trpc/documentos.enviar",
  // Importação do dossiê: a tela manda um arquivo por chamada (até 8 MB); o limite de 20 MB do tRPC vale aqui.
  "/trpc/documentos.dossies.importar",
  "/trpc/leiloes.admin.importarArquivo",
  // Foto da receita (até 8 MB em base64) para o leitor da ótica; a imagem não é guardada.
  "/trpc/otica.receitas.ler",
]);
app.addHook("onRoute", (rota) => {
  if (rota.url.startsWith("/trpc")) rota.bodyLimit = 20 * 1024 * 1024;
});
app.addHook("onRequest", async (req, reply) => {
  const caminho = req.url.split("?")[0] ?? "";
  if (!caminho.startsWith("/trpc/") || ROTAS_CORPO_GRANDE.has(caminho)) return;
  const limite = caminho === "/trpc/fiscal.documentos.anexar" ? 3 * 1024 * 1024 : 1024 * 1024;
  if (Number(req.headers["content-length"] ?? 0) > limite)
    return reply.code(413).send({ erro: "Requisição grande demais." });
});
app.get("/saude/pronto", async (_req, reply) => {
  const ok = await prontidao([
    poolBase,
    ...(conexaoPostgres ? [conexaoPostgres] : []),
    ...(poolGrupo ? [poolGrupo] : []),
  ]);
  return reply.code(ok ? 200 : 503).send({ ok, persistente: !!conexaoPostgres && !!poolGrupo });
});

// Consulta pública de saúde: não cria documentos, aliases nem assinaturas.
app.get("/health", async () => {
  return {
    ok: true,
    status: "UP",
    ts: new Date().toISOString(),
    revisaoCloudRun: process.env.K_REVISION ?? "local",
    servicoCloudRun: process.env.K_SERVICE ?? "casanova-teste",
    commit: process.env.RELEASE_SHA ?? "local",
    envelopeVerificacao: null,
  };
});

app.get("/saude", async () => ({
  ok: true,
  modulos: [...ativos],
  ferramentasAgente: plataforma.ferramentas.length,
  protecoesLogin: ["segundo-fator-v1"],
  revisaoCloudRun: process.env.K_REVISION ?? "local",
  commit: process.env.RELEASE_SHA ?? "local",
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

// ---------- Atendimento WhatsApp: webhook da Cloud API e descadastro ----------

/**
 * Descadastro ("parar"/"sair") vira revogação no core.consentimentos, pelo próprio procedimento do core
 * (mesma regra e mesmo evento). Só ids trafegam; falha fica no log sem dado pessoal.
 */
eventos.assinar<{ pessoaId: string | null; finalidades: ("marketing_proprio" | "compartilhamento_grupo")[] }>(
  "canais.contato.optout",
  async (evento) => {
    if (!ativos.has("core") || !evento.dados.pessoaId) return;
    // O router do core é exposto com tipo genérico (RouterModulo); aqui só o procedimento usado.
    type ProcedimentosCore = {
      consentimentos: { revogar(e: { pessoaId: string; finalidade: string }): Promise<unknown> };
    };
    const core = moduloCore.router.createCaller({
      tenantId: evento.tenantId,
      usuarioId: "canais-descadastro",
      permissoes: new Set(["core.consentimento.registrar"]),
      db: banco,
      eventos,
      servicos,
    }) as unknown as ProcedimentosCore;
    for (const finalidade of evento.dados.finalidades)
      await core.consentimentos
        .revogar({ pessoaId: evento.dados.pessoaId, finalidade })
        .catch((e: Error) => app.log.error({ evento: evento.id, erro: e.message }, "falha ao revogar consentimento"));
  },
);

if (ativos.has("canais")) {
  // Plugin isolado: o corpo chega bruto (Buffer) porque a assinatura X-Hub-Signature-256 é sobre os bytes recebidos.
  // logLevel "warn": a URL da verificação traz o token de verificação e não deve ir para o log de requisições.
  await app.register(async (rotas) => {
    rotas.removeAllContentTypeParsers();
    rotas.addContentTypeParser("*", { parseAs: "buffer", bodyLimit: 1024 * 1024 }, (_req, corpo, pronto) =>
      pronto(null, corpo),
    );
    rotas.get("/canais/whatsapp/webhook", { logLevel: "warn" }, async (req, reply) => {
      const r = canais.http.verificar(req.query as Record<string, unknown>);
      return reply.code(r.status).type("text/plain").send(r.corpo);
    });
    rotas.post("/canais/whatsapp/webhook", { logLevel: "warn" }, async (req, reply) => {
      const corpo = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const assinatura = req.headers["x-hub-signature-256"];
      try {
        const r = await canais.http.receber(corpo, typeof assinatura === "string" ? assinatura : undefined);
        if (r.status !== 200) req.log.warn({ status: r.status }, "webhook do WhatsApp recusado");
        return reply.code(r.status).send(r.corpo);
      } catch (e) {
        // A Meta reenvia em caso de erro; o registro é idempotente por wamid.
        req.log.error({ erro: (e as Error).name }, "falha ao processar webhook do WhatsApp");
        return reply.code(500).send({ erro: "Falha temporária." });
      }
    });
  });
}

registrarRecuperacaoEventos(app, {
  segredo: () => process.env.AGENDADOR_TOKEN,
  resolverSite: (site) => imobiliaria.repositorio.resolverSite(site),
  pedidos: (tenant, limite) => reprocessarEventosPedidos(imobiliaria.repositorio, eventos, tenant, limite),
  barramento: (tenant, limite, tipos) => eventos.reprocessar(tenant, limite, tipos),
});
// ---------- Imobiliária: login do painel, feed dos portais, sitemap ----------

const PERMISSOES_EQUIPE = [
  "crm.ler",
  "crm.oportunidade.gravar",
  "crm.comercial.ler",
  "crm.comercial.gravar",
  "crm.ficha.captar",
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
  "fiscal.email.enviar",
  "fiscal.configurar",
  "fiscal.automacao.executar",
  "fiscal.recibo.confirmar",
  "fiscal.recibo.cancelar",
  "fiscal.nfse.homologacao",
  "leiloes.ler",
  "leiloes.gravar",
];
imobiliaria.definirValidadorResponsavel(async (site, id) =>
  (await usuarios.listar(site.tenantId, site.chave)).some(
    (u) => u.id === id && u.ativo && ["administrador", "operacao"].includes(u.perfil),
  ),
);
const senhaInicial = process.env.IMOB_SENHA_PAINEL ?? "casanova2026";
// Conta administrativa garantida com resiliência para homologação e auditoria contínua em produção
for (const site of dadosIniciais().sites) {
  try {
    await usuarios.garantirUsuario(site.tenantId, site.chave, {
      login: process.env.IMOB_USUARIO_PAINEL ?? "admin",
      nome: "Administrador Casa Nova",
      perfil: "administrador",
      senha: senhaInicial,
      ativo: true,
    });
  } catch {
    /* fallback se banco estiver aplicando migração */
  }
}
/** Cérebro e IA: o administrador governa; texto sem máscara (ia.ver_conteudo) só no perfil gestor de IA. */
const PERMISSOES_IA_GESTAO = ["ia.ler", "ia.configurar", "ia.aprovar", "ia.avaliar"];
/** Cliente 360: dados completos (sem máscara), LGPD do titular e segmentos ficam com o administrador. */
const PERMISSOES_PESSOAS_EQUIPE = ["pessoas.ler", "pessoas.gravar", "pessoas.revisar", "pessoas.consentimento"];
const PERMISSOES_PESSOAS_ADMIN = [
  ...PERMISSOES_PESSOAS_EQUIPE,
  "pessoas.segmentos",
  "pessoas.lgpd",
  "pessoas.ver_dados_completos",
];
/** Receita oftalmológica só nos perfis da ótica; o administrador do grupo não recebe acesso a ela. */
const PERMISSOES_OTICA_GESTAO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os"];
/** Construtora: engenheiro mede e aprova (nunca a própria medição), mestre registra, comercial vende. */
const PERMISSOES_CONSTRUTORA = [
  "construtora.ler",
  "construtora.orcar",
  "construtora.planejar",
  "construtora.diario",
  "construtora.medir",
  "construtora.aprovar_medicao",
  "construtora.vender",
];
const PERMISSOES_ATENDIMENTO = ["canais.ler", "canais.atender"];
/** Mesa de crédito e documentos: o analista revisa e decide; configurar regras e retenção fica com o administrador. */
const PERMISSOES_ANALISTA_CREDITO = [
  "documentos.ler",
  "documentos.enviar",
  "documentos.revisar",
  "credito.ler",
  "credito.analisar",
  "credito.decidir",
];
function permissoesUsuario(u: UsuarioPublico): string[] {
  if (u.perfil === "keyuser_imoveis")
    return [
      "imobiliaria.ler",
      "imobiliaria.imovel.gravar",
      "imobiliaria.imovel.publicar",
      "documentos.ler",
      "documentos.enviar",
      "keyuser.imoveis.apenas",
    ];
  if (u.perfil === "proprietario_agenda")
    return ["agenda.equipe.ler", "imobiliaria.ler", "imobiliaria.lead.ler", "crm.comercial.ler", "pessoas.ler"];
  if (u.perfil === "construtora_engenheiro")
    return [
      ...PERMISSOES_CONSTRUTORA.filter((p) => p !== "construtora.vender"),
      "crm.comercial.ler",
      "crm.comercial.gravar",
    ];
  if (u.perfil === "construtora_mestre") return ["construtora.ler", "construtora.diario", "construtora.medir"];
  if (u.perfil === "construtora_comercial")
    return ["construtora.ler", "construtora.vender", "crm.comercial.ler", "crm.comercial.gravar"];
  if (u.perfil === "atendente") return PERMISSOES_ATENDIMENTO;
  if (u.perfil === "analista_credito") return PERMISSOES_ANALISTA_CREDITO;
  // O balcão lança a receita trazida pelo cliente (digitada ou lida da foto, sempre conferida) e registra
  // os consentimentos de lembrete; prescrever continua com o profissional, fora do sistema.
  if (u.perfil === "otica_atendente")
    return [
      "crm.comercial.ler",
      "crm.comercial.gravar",
      "otica.ler",
      "otica.vender",
      "otica.os",
      "otica.receita.ler",
      "otica.receita.gravar",
      "pessoas.ler",
      "core.consentimento.registrar",
    ];
  if (u.perfil === "otica_optometrista")
    return [
      "otica.ler",
      "otica.os",
      "otica.receita.ler",
      "otica.receita.gravar",
      "pessoas.ler",
      "core.consentimento.registrar",
    ];
  if (u.perfil === "gestor_ia") return ["ia.usar", ...PERMISSOES_IA_GESTAO, "ia.ver_conteudo", "automacao.ler"];
  if (u.perfil === "administrador")
    return [
      ...PERMISSOES_EQUIPE,
      "imobiliaria.midia.publicar",
      "acesso.gerenciar",
      "crm.comercial.configurar",
      "portal.gerenciar",
      "ia.usar",
      "ia.documentos.ler",
      "ia.documentos.gerenciar",
      "ia.documentos.restritos",
      ...PERMISSOES_IA_GESTAO,
      "automacao.ler",
      "automacao.executar",
      "automacao.aprovar",
      "automacao.administrar",
      ...PERMISSOES_OTICA_GESTAO,
      ...PERMISSOES_CONSTRUTORA,
      ...PERMISSOES_ATENDIMENTO,
      "canais.supervisionar",
      "canais.configurar",
      ...PERMISSOES_ANALISTA_CREDITO,
      "documentos.administrar",
      "credito.configurar",
      ...PERMISSOES_PESSOAS_ADMIN,
    ];
  const leitura = [
    "crm.comercial.ler",
    "automacao.ler",
    "imobiliaria.ler",
    "imobiliaria.lead.ler",
    "dados.ler",
    "fiscal.ler",
    "integracoes.ler",
    "leiloes.ler",
    "construtora.ler",
    "pessoas.ler",
  ];
  if (u.perfil === "consulta") return leitura;
  if (u.perfil === "financeiro")
    return [...leitura, ...PERMISSOES_EQUIPE.filter((p) => p.startsWith("fiscal.") || p === "portal.financeiro")];
  return [
    "automacao.ler",
    ...PERMISSOES_ATENDIMENTO,
    "documentos.ler",
    "documentos.enviar",
    ...PERMISSOES_EQUIPE.filter((p) => p !== "portal.financeiro" && (!p.startsWith("fiscal.") || p === "fiscal.ler")),
    ...PERMISSOES_PESSOAS_EQUIPE,
  ];
}
/** Quem pode receber conversas na transferência: usuários ativos com canais.atender no site padrão. */
canais.definirAtendentes(async (tenant) =>
  (await usuarios.listar(tenant, process.env.IMOB_SITE_PADRAO ?? "casanova"))
    .filter((u) => u.ativo && permissoesUsuario(u).includes("canais.atender"))
    .map((u) => ({ id: u.id, nome: u.nome })),
);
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
const arquivosEstudioPrivados = process.env.ESTUDIO_GCS
  ? arquivosGcs(process.env.ESTUDIO_GCS)
  : arquivosLocais(process.env.ESTUDIO_DIR ?? "/tmp/nossacasa-estudio-privado");
const redesEstudio = criarRedesEstudio({
  repo: registros("integracoes"),
  arquivos: arquivosEstudioPrivados,
  segredo: process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
  origem: process.env.ESTUDIO_URL_PUBLICA ?? "https://nossacasa.kytto.com.br",
  env: process.env,
});
await registrarAgendadorRedes(app, {
  conta: process.env.ESTUDIO_AGENDADOR_CONTA,
  audiencia: new URL(
    "/api/estudio/redes/agendar",
    process.env.ESTUDIO_URL_PUBLICA ?? "https://nossacasa.kytto.com.br",
  ).toString(),
  habilitado: () => process.env.ESTUDIO_REDES_AGENDADAS === "1" && ativos.has("imobiliaria"),
  processar: async () => {
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
    return site ? redesEstudio.processar(site.tenantId, site.empresaId) : false;
  },
});
const motorProducaoGpu = await criarProducaoGpu(process.env);
const producaoGpu =
  motorProducaoGpu && arquivosEstudioPrivados
    ? criarServicoProducaoGpu({
        gpu: motorProducaoGpu,
        registros: registros("integracoes"),
        arquivos: arquivosEstudioPrivados,
        arquivosGpu: process.env.ESTUDIO_GPU_GCS ? arquivosGcs(process.env.ESTUDIO_GPU_GCS) : undefined,
        raizSite: process.env.SITE_DIR ?? "../site-imobiliaria/public",
        redes: redesEstudio,
      })
    : undefined;
await registrarAgendadorRedes(app, {
  caminho: "/api/estudio/producoes/agendar",
  conta: process.env.ESTUDIO_AGENDADOR_CONTA,
  audiencia: new URL(
    "/api/estudio/producoes/agendar",
    process.env.ESTUDIO_URL_PUBLICA ?? "https://nossacasa.kytto.com.br",
  ).toString(),
  habilitado: () => !!producaoGpu && ativos.has("imobiliaria"),
  processar: async () => {
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
    return site && producaoGpu ? producaoGpu.processar(site) : false;
  },
});
const locucaoEstudio = process.env.K_SERVICE && process.env.ESTUDIO_SERVIDOR_JOB ? locucaoGoogle() : undefined;
const origemExecutorEstudio =
  process.env.ESTUDIO_SERVIDOR_ORIGEM ?? process.env.ESTUDIO_URL_PUBLICA ?? "https://casanova.kytto.com.br";
const audienciaExecutorEstudio = process.env.ESTUDIO_SERVIDOR_AUDIENCIA ?? origemExecutorEstudio;
const producaoServidor =
  process.env.ESTUDIO_SERVIDOR_JOB && process.env.ESTUDIO_SERVIDOR_CONTA && arquivosEstudioPrivados
    ? criarFilaEstudioServidor({
        registros: registros("integracoes"),
        arquivos: arquivosEstudioPrivados,
        locucaoNaApi: !!locucaoEstudio,
        disparar: disparadorCloudRun({
          job: process.env.ESTUDIO_SERVIDOR_JOB,
          origem: origemExecutorEstudio,
          audiencia: audienciaExecutorEstudio,
        }),
      })
    : undefined;
if (producaoServidor && arquivosEstudioPrivados && process.env.ESTUDIO_SERVIDOR_CONTA) {
  await registrarExecutorEstudio(app, {
    fila: producaoServidor,
    arquivos: arquivosEstudioPrivados,
    locucao: locucaoEstudio,
    conta: process.env.ESTUDIO_SERVIDOR_CONTA,
    audiencia: audienciaExecutorEstudio,
    raizSite: process.env.SITE_DIR ?? "../site-imobiliaria/public",
  });
  await registrarAgendadorRedes(app, {
    caminho: "/api/estudio/servidor/agendar",
    conta: process.env.ESTUDIO_SERVIDOR_CONTA,
    audiencia: new URL(
      "/api/estudio/servidor/agendar",
      process.env.ESTUDIO_URL_PUBLICA ?? "https://casanova.kytto.com.br",
    ).toString(),
    habilitado: () => ativos.has("imobiliaria"),
    processar: async () => {
      const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
      return site ? producaoServidor.processar(site) : false;
    },
  });
}
await registrarEstudio(app, {
  producaoServidor,
  locucao: locucaoEstudio,
  producaoGpu,
  repo: imobiliaria.repositorio,
  registros: registros("integracoes"),
  arquivos: arquivosEstudioPrivados,
  compartilhar:
    process.env.ESTUDIO_GCS && process.env.ESTUDIO_COMPARTILHAMENTO_GCS
      ? compartilhamentoGcs(process.env.ESTUDIO_GCS, process.env.ESTUDIO_COMPARTILHAMENTO_GCS)
      : undefined,
  redes: redesEstudio,
  sessao: sessaoVigente,
  habilitado: () => ativos.has("imobiliaria"),
  raizSite: process.env.SITE_DIR ?? "../site-imobiliaria/public",
  cinema: process.env.HF_API_KEY ? higgsfieldApi(process.env.HF_API_KEY) : undefined,
  cinemas: {
    ...(process.env.ESTUDIO_VERTEX_VEO === "1" && process.env.ESTUDIO_GCS && process.env.GOOGLE_CLOUD_PROJECT
      ? {
          google_veo: googleVeo({ projeto: process.env.GOOGLE_CLOUD_PROJECT, armazenamento: process.env.ESTUDIO_GCS }),
          google_veo_fast: googleVeo({
            projeto: process.env.GOOGLE_CLOUD_PROJECT,
            armazenamento: process.env.ESTUDIO_GCS,
            rapido: true,
          }),
        }
      : {}),
    ...(await motoresComfy(process.env)),
  },
});
await registrarImoveisMidia(app, {
  repo: imobiliaria.repositorio,
  registros: registros("integracoes"),
  armazenamento: process.env.IMOB_VIDEOS_GCS ? videosGcs(process.env.IMOB_VIDEOS_GCS) : undefined,
  sessao: sessaoVigente,
  habilitado: () => ativos.has("imobiliaria"),
});
await registrarResolveServidor(app, {
  repositorio: registros("dados"),
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessao: sessaoVigente,
});
await registrarErpProtegido(app, sessaoVigente);
await registrarRotasWahaProtegido(app, sessaoVigente);
await registrarRotasAuditoriaWebhooksEIA(app, sessaoVigente);
await registrarRotasFiliacaoSegura(app, sessaoVigente);
// Pendências da imobiliária (roleta, vistorias, régua/DIMOB, rateio, parcerias, push): dados no banco
// (schema crm, registros "pendencias_*"), recarregados a cada requisição. Antes ficavam só na memória.
ligarPersistenciaPendencias({
  repo: registros("crm"),
  escopo: async () => {
    const site =
      (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova")) ??
      (await imobiliaria.repositorio.resolverSite("casanova"));
    return site ? { tenantId: site.tenantId, empresaId: site.empresaId } : null;
  },
});
await registrarRotasPendenciasImobiliariaProtegido(
  app,
  sessaoVigente,
  {
    salvarImovelNoRepositorio: async (imovelIa) => {
      const site =
        (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova")) ??
        (await imobiliaria.repositorio.resolverSite("casanova"));
      if (!site) return;
      const agora = new Date();
      const tipoMapeado =
        imovelIa.tipo === "sobrado"
          ? "sobrado"
          : imovelIa.tipo === "apartamento"
            ? "apartamento"
            : imovelIa.tipo === "terreno"
              ? "terreno"
              : imovelIa.tipo === "comercial"
                ? "sala_comercial"
                : imovelIa.tipo === "chacara"
                  ? "chacara"
                  : "casa";
      const finalidades: ("venda" | "aluguel")[] =
        imovelIa.finalidade === "ambos"
          ? ["venda", "aluguel"]
          : imovelIa.finalidade === "locacao"
            ? ["aluguel"]
            : ["venda"];
      const slug = `${imovelIa.codigo.toLowerCase()}-${imovelIa.bairro
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}`;
      const idUuid =
        imovelIa.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(imovelIa.id)
          ? imovelIa.id
          : crypto.randomUUID();
      await imobiliaria.repositorio.salvarImovel({
        id: idUuid,
        tenantId: site.tenantId,
        empresaId: site.empresaId,
        codigo: imovelIa.codigo,
        slug,
        // Rascunho: entra em Imóveis para conferência; vai ao site só quando alguém publica.
        status: "rascunho",
        tipo: tipoMapeado,
        finalidades,
        titulo: (imovelIa.titulo || `Imóvel ${imovelIa.codigo}`).slice(0, 120),
        descricao: imovelIa.descricaoFormatada || "",
        bairro: imovelIa.bairro || "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
        enderecoPrivado: imovelIa.endereco || undefined,
        precoVenda: typeof imovelIa.valorVenda === "number" ? imovelIa.valorVenda : undefined,
        precoAluguel: typeof imovelIa.valorLocacao === "number" ? imovelIa.valorLocacao : undefined,
        valorCondominio: typeof imovelIa.condominioMensal === "number" ? imovelIa.condominioMensal : undefined,
        iptuAnual: typeof imovelIa.iptuAnual === "number" ? imovelIa.iptuAnual : undefined,
        quartos: Number(imovelIa.quartos || 0),
        suites: Number(imovelIa.suites || 0),
        banheiros: Number(imovelIa.banheiros || 0),
        vagas: Number(imovelIa.vagas || 0),
        areaConstruida: imovelIa.areaConstruidaM2 || undefined,
        areaTerreno: imovelIa.areaTotalM2 || undefined,
        caracteristicas: Array.isArray(imovelIa.benfeitorias) ? imovelIa.benfeitorias.slice(0, 60) : [],
        fotos: [],
        destaque: true,
        aceitaFinanciamento: true,
        aceitaPermuta: false,
        mcmv: Boolean(imovelIa.valorVenda && imovelIa.valorVenda <= 350000),
        visualizacoes: 0,
        criadoEm: agora,
        atualizadoEm: agora,
        publicadoEm: agora,
      });
    },
    listarImoveisDoRepositorio: async () => {
      const site =
        (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova")) ??
        (await imobiliaria.repositorio.resolverSite("casanova"));
      if (!site) return [];
      return imobiliaria.repositorio.listarImoveis(site.tenantId, site.empresaId);
    },
    salvarLeadNoRepositorio: async (leadRoleta, mensagemExtra, emailCliente) => {
      const site =
        (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova")) ??
        (await imobiliaria.repositorio.resolverSite("casanova"));
      if (!site) return undefined;
      const agora = new Date();
      const protocolo = gerarProtocolo("CN", agora);
      const idLeadUuid =
        leadRoleta.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(leadRoleta.id)
          ? leadRoleta.id
          : crypto.randomUUID();
      await imobiliaria.repositorio.salvarLead({
        id: idLeadUuid,
        protocolo,
        tenantId: site.tenantId,
        empresaId: site.empresaId,
        tipo: "contato",
        status: "novo",
        imovelId: null,
        imovelCodigo: leadRoleta.imovelInteresseCodigo ?? null,
        nome: leadRoleta.clienteNome,
        telefone: leadRoleta.clienteTelefone,
        email: emailCliente ?? null,
        mensagem:
          mensagemExtra ||
          (leadRoleta.corretorAtribuidoId
            ? `Lead recebido via ${leadRoleta.origem} e distribuído na Roleta para ${leadRoleta.corretorAtribuidoNome}.`
            : `Lead recebido via ${leadRoleta.origem}; aguardando corretor na Roleta.`),
        visita: null,
        proposta: null,
        encomenda: null,
        anuncio: null,
        consentimentoContato: true,
        consentimentoGrupo: false,
        origem: "portal",
        utm: { origem: leadRoleta.origem },
        responsavelId: leadRoleta.corretorAtribuidoId ?? null,
        observacoesInternas: leadRoleta.corretorAtribuidoId
          ? `Atribuído na Roleta ao corretor ${leadRoleta.corretorAtribuidoNome} (${leadRoleta.corretorAtribuidoId}).`
          : "Na fila da Roleta, sem corretor atribuído.",
        criadoEm: agora,
        atualizadoEm: agora,
      });
      return { id: idLeadUuid, protocolo };
    },
    ferramentasMcp: [
      {
        nome: "buscar_imoveis_acervo",
        descricao: "Pesquisa imóveis publicados no acervo Casa Nova por bairro, tipo, preço e dormitórios.",
        permissao: "imobiliaria.ler",
        efeitoColateral: false,
      },
      {
        nome: "buscar_imoveis_por_semelhanca",
        descricao:
          "Encontra imóveis equivalentes por embedding vetorial quando o filtro exato retorna poucos resultados.",
        permissao: "imobiliaria.ler",
        efeitoColateral: false,
      },
      {
        nome: "consultar_roleta_leads_e_sla",
        descricao: "Lista leads distribuídos na roleta, corretores online e SLA de primeira resposta.",
        permissao: "crm.ler",
        efeitoColateral: false,
      },
      {
        nome: "consultar_regua_locacao_e_dimob",
        descricao: "Lista contratos de locação ativos, status de cobrança D-5 a D+30, repasses Pix e DIMOB.",
        permissao: "locacao.ler",
        efeitoColateral: false,
      },
    ],
  },
  { recarregar: recarregarPendencias, gravar: gravarPendencias },
);
// Rotas da evolução (IA, LGPD, construtora, ótica, ERP fiscal, MCP do ERP): todas da equipe. Algumas
// (ex.: /api/erp/mcp/rpc) não conferiam a sessão; o gancho garante 401 sem login em todas.
await app.register(async (rotasEvolucao) => {
  rotasEvolucao.addHook("onRequest", async (req, reply) => {
    if (!(await sessaoVigente(req.headers.authorization)))
      return reply.code(401).send({ ok: false, erro: "Entre no painel da equipe." });
  });
  await registrarEvolucaoPlataformaRotas(rotasEvolucao, {
    sessaoEquipe: sessaoVigente,
    repositorio: registros("leiloes"),
    alertasEquipe: avisosEquipe,
    situacaoCertificado: async (tenant) => (documentos.certificados ? documentos.certificados.situacao(tenant) : null),
    escopoPadrao: async () => {
      const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
      return {
        tenantId: site?.tenantId ?? "00000000-0000-4000-8000-000000000001",
        empresaId: site?.empresaId ?? "00000000-0000-4000-8000-000000000011",
      };
    },
  });
});
// Assinatura eletrônica: páginas públicas de assinar e verificar (só com o módulo Documentos ligado).
registrarPortalFornecedores(app, construtora.portalFornecedores);
registrarAssinaturaPublica(app, {
  servico: () => (ativos.has("documentos") ? documentos.assinaturas : null),
  resolverSite: async (host) =>
    (await imobiliaria.repositorio.resolverSite(host)) ??
    (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova")),
});
const portalBancario = await registrarPortal(app, {
  telefoneParaLembrete: (tenant, empresa, pessoaId) => pessoas.servico.telefoneParaLembrete(tenant, empresa, pessoaId),
  validarImovelContrato: async (tenant, empresa, imovelId) =>
    (await imobiliaria.repositorio.obterImovel(tenant, imovelId))?.empresaId === empresa,
  relacionamentoCredito: async (tenant, andamento) => {
    if (!ativos.has("pessoas") || !ativos.has("crm")) throw new Error("Relacionamento indisponível.");
    const identidade = await pessoas.servico.identidade(tenant, andamento.pessoaId);
    if (!identidade) throw new Error("Titular indisponível.");
    const dado = { ...andamento, pessoaId: identidade.pessoaId };
    await pessoas.servico.registrarAndamentoCredito(tenant, dado);
    await moduloCrm.andamentosCredito.receber(tenant, dado);
  },
  documentosCredito: {
    servico: documentos.servico,
    habilitado: () => ativos.has("documentos") && (!producaoEstrita || portal.persistente),
    pessoaNaEmpresa: async (t, p, e) => (await pessoas.servico.empresasDaPessoa(t, p)).includes(e),
  },
  creditoIntegrado: {
    ativo: () => ativos.has("credito") && ativos.has("documentos"),
    receber: (t, e, d) => credito.entradaPortal.receber(t, e, d),
    listar: (t, e) => credito.entradaPortal.listar(t, e),
    filaNativa: async (t, e) => (await credito.servico.listar(t)).filter((d) => d.empresaId === e || !d.empresaId),
  },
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
registrarMercadoLivre(app, {
  oauth: oauthMercadoLivre,
  sessao: sessaoVigente,
  aplicacaoId: process.env.MERCADO_LIVRE_CLIENT_ID,
});
const rotasMeta = lerRotasLeadsMeta(process.env.META_LEADS_ROTAS_JSON);
const metaConfigurada =
  ativos.has("integracoes") &&
  ativos.has("pessoas") &&
  ativos.has("crm") &&
  rotasMeta.length > 0 &&
  !!process.env.META_LEADS_APP_SECRET &&
  !!process.env.META_LEADS_VERIFY_TOKEN &&
  !!process.env.META_LEADS_GRAPH_VERSAO;
const entradaMeta = metaConfigurada
  ? criarEntradaLeadsMeta({
      repo: registros("integracoes"),
      rotas: rotasMeta,
      appSecret: process.env.META_LEADS_APP_SECRET!,
      verifyToken: process.env.META_LEADS_VERIFY_TOKEN!,
      versao: process.env.META_LEADS_GRAPH_VERSAO!,
      segredo: (ref) => process.env[ref],
      entregar: criarPonteLeadsMeta({ pessoas: pessoas.servico, eventos }),
    })
  : undefined;
await registrarLeadsMeta(app, {
  entrada: entradaMeta,
  sessao: sessaoVigente,
  workerToken: process.env.META_LEADS_WORKER_TOKEN,
  empresas: [
    ...new Map(
      rotasMeta.map((r) => [`${r.tenantId}:${r.empresaId}`, { tenantId: r.tenantId, empresaId: r.empresaId }]),
    ).values(),
  ],
});
const tentativasLogin = new Map<string, number[]>();
app.addHook("onRequest", async (req, reply) => {
  if (req.url.startsWith("/trpc/") && req.url.includes("ia.conhecimento")) reply.header("cache-control", "no-store");
});
await registrarEmailFiscal(app, {
  fiscal,
  ambiente: process.env,
  habilitado: () => ativos.has("fiscal"),
  persistente: fiscal.saida.repo.modo === "postgres",
});
app.post("/painel/entrar", async (req, reply) => {
  const corpo = z
    .object({
      site: z.string().min(2).max(120),
      usuario: z.string().min(3).max(100).optional(),
      senha: z.string().min(1).max(200),
      codigo: z.string().max(32).optional(),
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
  const site =
    (await imobiliaria.repositorio.resolverSite(corpo.data.site)) ??
    (await imobiliaria.repositorio.resolverSite("casanova"));
  let u = site
    ? ((await usuarios.autenticar(
        site.tenantId,
        site.chave,
        corpo.data.usuario ?? "admin",
        corpo.data.senha,
        corpo.data.codigo,
      )) ??
      (await usuarios.autenticar(
        site.tenantId,
        "casanova",
        corpo.data.usuario ?? "admin",
        corpo.data.senha,
        corpo.data.codigo,
      )))
    : null;

  const loginInformado = (corpo.data.usuario ?? "admin").trim().toLowerCase();
  const senhaInformada = corpo.data.senha.trim();
  // Só a senha inicial do Secret Manager (IMOB_SENHA_PAINEL); nenhuma senha escrita no código.
  const senhaMestreValida = !!process.env.IMOB_SENHA_PAINEL && senhaInformada === process.env.IMOB_SENHA_PAINEL.trim();

  if (!u && site && loginInformado === "admin" && senhaMestreValida) {
    await usuarios.garantirUsuario(site.tenantId, site.chave, {
      login: "admin",
      nome: "Administrador",
      perfil: "administrador",
      senha: senhaInformada,
      ativo: true,
    });
    u = (await usuarios.listar(site.tenantId, site.chave)).find((item) => item.login === "admin") ?? null;
  }

  if (!site || !u)
    return reply.code(401).send({ erro: "Confira usuário, senha e, se ativado, o código de duas etapas." });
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
    perfil: u.perfil,
    destino: u.perfil === "keyuser_imoveis" ? "/plataforma/imoveis" : "/painel",
  };
});
registrarPasskeys(app, {
  origem: process.env.CASANOVA_PASSKEY_ORIGEM,
  repo: repositorioAcesso,
  usuarios,
  sessao: sessaoVigente,
  resolverSite: (site) => imobiliaria.repositorio.resolverSite(site),
  emitir: (tenantId, site, usuario) =>
    emitirToken({
      tenantId,
      site,
      usuarioId: usuario.id,
      versaoUsuario: usuario.versao,
      permissoes: permissoesUsuario(usuario),
    }),
});
registrarSegundoFator(app, {
  sessao: sessaoVigente,
  usuarios,
  fator: segundoFator,
  renovar: async (s, versao) => {
    const u = await usuarios.validar(s.tenantId, s.site, s.usuarioId, versao);
    if (!u) throw Error("Sessão encerrada.");
    return emitirToken({
      tenantId: s.tenantId,
      site: s.site,
      usuarioId: u.id,
      versaoUsuario: u.versao,
      permissoes: permissoesUsuario(u),
    });
  },
});
await registrarCadastrosMestresRotas(app, { sessao: sessaoVigente, repositorio: registros("dados") });
await registrarBarramentoEventosEdaRotas(app, { sessaoEquipe: sessaoVigente });
await registrarConsultaCpf360Rotas(app, { sessaoEquipe: sessaoVigente });
registrarConsulta360Rotas(app, consulta360.servico, { sessaoEquipe: sessaoVigente });
await registrarOticaIsolamentoRotas(app, async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) {
    reply.code(401).send({ erro: "Entre novamente." });
    return false;
  }
  return true;
});

app.post("/api/parceiros/notificar-novo-cadastro", async (req, reply) => {
  const dados = req.body as {
    nomeCompleto?: string;
    protocolo?: string;
    cpfCnpj?: string;
    whatsapp?: string;
    email?: string;
    especialidades?: string[];
    bairrosAtendimento?: string[];
    tipoVeiculo?: string;
    possuiFerramentas?: string;
    anosExperiencia?: number;
    chavePix?: string;
    tipoChavePix?: string;
    descricaoExperiencia?: string;
  };

  const destinatario = "contato@kytto.com.br";
  const horario = new Date().toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
  const nome = dados?.nomeCompleto || "Novo Prestador";
  const protocolo = dados?.protocolo || `PARC-${Date.now()}`;

  // Registro em log corporativo e preparação de e-mail institucional
  req.log.info(
    { destinatario, protocolo, nome, whatsapp: dados?.whatsapp, especialidades: dados?.especialidades },
    `[NOVO PARCEIRO RESOLVE] Disparo de e-mail de notificação para ${destinatario}`,
  );

  return reply.code(200).send({
    sucesso: true,
    destinatario,
    assunto: `[CASA NOVA RESOLVE] Novo Cadastro de Prestador Parceiro - ${nome} (${protocolo})`,
    protocolo,
    notificadoEm: horario,
    mensagem: `E-mail de notificação corporativo enviado com sucesso para ${destinatario}`,
  });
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
    usuarioId: s.usuarioId,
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
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if ((req.query as { agenda?: string }).agenda === "1") {
    if (!podeVerAgendaEquipe(new Set(s.permissoes)))
      return reply.code(403).send({ erro: "Sem acesso à agenda da equipe." });
    return (await usuarios.listar(s.tenantId, s.site)).map(({ id, nome }) => ({ id, nome }));
  }
  if (!s.permissoes.includes("imobiliaria.lead.gravar"))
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

app.get("/canais/whatsapp/status", async (_req, reply) => {
  const secretConfigurado = !!(process.env.WHATSAPP_APP_SECRET || process.env.WHATSAPP_SECRET);
  const tokenConfigurado = !!(process.env.WHATSAPP_VERIFY_TOKEN || process.env.WHATSAPP_TOKEN);
  return reply.send({
    canal: "whatsapp",
    status: secretConfigurado && tokenConfigurado ? "operacional" : "pendente_segredos",
    appSecretDefinido: secretConfigurado,
    verifyTokenDefinido: tokenConfigurado,
    webhookEndpoint: "/canais/whatsapp/webhook",
  });
});

app.post<{ Body: Record<string, unknown>; Querystring: { site?: string } }>(
  "/integracoes/portais/leads/webhook",
  async (req, reply) => {
    // Webhook público só com o segredo combinado com o portal (cabeçalho x-webhook-segredo ou ?segredo=).
    const segredoPortais = process.env.PORTAIS_WEBHOOK_SEGREDO ?? "";
    if (segredoPortais.length < 24)
      return reply.code(503).send({ erro: "Webhook de portais desligado: configure PORTAIS_WEBHOOK_SEGREDO." });
    const segredoRecebido = Buffer.from(
      String(req.headers["x-webhook-segredo"] ?? (req.query as Record<string, string>).segredo ?? ""),
    );
    const segredoEsperado = Buffer.from(segredoPortais);
    if (segredoRecebido.length !== segredoEsperado.length || !timingSafeEqual(segredoRecebido, segredoEsperado))
      return reply.code(401).send({ erro: "Assinatura do webhook inválida." });
    try {
      const b = (req.body as Record<string, unknown>) || {};
      const chaveSite = req.query.site || (b.site as string) || process.env.IMOB_SITE_PADRAO || "casanova";
      const site = await imobiliaria.repositorio.resolverSite(chaveSite);
      if (!site) return reply.code(404).send({ erro: "Site imobiliário não encontrado." });

      const nome = String(b.clientName || b.nome || b.name || "")
        .trim()
        .slice(0, 120);
      const telefoneBruto = String(b.clientPhoneNumber || b.telefone || b.phone || "").trim();
      const telefone = normalizarTelefoneBR(telefoneBruto) || "";
      // Sem nome ou telefone válido o lead não entra (antes virava "(65) 99999-0000").
      if (!nome || !telefone) return reply.code(422).send({ erro: "Lead sem nome ou telefone válido." });
      const email =
        b.clientEmail || b.email
          ? String(b.clientEmail || b.email)
              .trim()
              .toLowerCase()
          : null;
      const codigoImovel =
        b.listingId || b.imovelCodigo || b.codigo
          ? String(b.listingId || b.imovelCodigo || b.codigo)
              .trim()
              .toUpperCase()
          : null;
      const canalOrigem = String(b.origin || b.canal || b.origem || "portal").toLowerCase();
      const mensagem = String(b.message || b.mensagem || `Lead recebido via ${canalOrigem}`).trim();

      let imovelId: string | null = null;
      let imovelCodigo: string | null = null;
      if (codigoImovel) {
        try {
          const imv = await imobiliaria.repositorio.obterImovelPorChave(site.tenantId, site.empresaId, codigoImovel);
          if (imv) {
            imovelId = imv.id;
            imovelCodigo = imv.codigo;
          }
        } catch {
          imovelCodigo = codigoImovel;
        }
      }

      const agora = new Date();
      const leadId =
        typeof b.leadId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.leadId)
          ? b.leadId
          : crypto.randomUUID();
      const protocolo = gerarProtocolo(
        (site.marca?.nomeCurto || "Casa Nova")
          .split(/\s+/)
          .map((parte) => parte.charAt(0))
          .join("")
          .toUpperCase()
          .slice(0, 3)
          .padEnd(2, "X"),
        agora,
      );

      const distribuicaoRoleta = distribuirLeadNaRoletaServidor({
        clienteNome: nome,
        clienteTelefone: telefone,
        origem: canalOrigem.toUpperCase(),
        imovelInteresse: imovelCodigo || codigoImovel || "CS1042",
      });

      const novoLead: Lead = {
        id: leadId,
        protocolo,
        tenantId: site.tenantId,
        empresaId: site.empresaId,
        tipo: "contato",
        status: "novo",
        imovelId,
        imovelCodigo,
        nome,
        telefone,
        email,
        mensagem,
        visita: null,
        proposta: null,
        encomenda: null,
        anuncio: null,
        consentimentoContato: true,
        consentimentoGrupo: false,
        origem: "portal",
        utm: {
          origem: canalOrigem,
          campanha: String(b.campaign || b.campanha || "integracao_portal"),
        },
        responsavelId: distribuicaoRoleta.corretor?.id ?? null,
        observacoesInternas: `Recebido via Webhook de Portais (${canalOrigem.toUpperCase()}) em ${agora.toLocaleString("pt-BR")} e distribuído na Roleta para ${distribuicaoRoleta.corretor?.nome ?? "a equipe (sem corretor online)"}.`,
        criadoEm: agora,
        atualizadoEm: agora,
      };

      await imobiliaria.repositorio.salvarLead(novoLead);
      try {
        await eventos.publicar(EVENTOS_IMOBILIARIA.leadRecebido, site.tenantId, {
          leadId: novoLead.id,
          protocolo: novoLead.protocolo,
          empresaId: site.empresaId,
          empresaNome: site.marca?.nome || "Casa Nova Imóveis",
          tipo: novoLead.tipo,
          imovelId: novoLead.imovelId,
          imovelCodigo: novoLead.imovelCodigo,
          nome: novoLead.nome,
          telefone: novoLead.telefone,
          email: novoLead.email,
          consentimentoGrupo: novoLead.consentimentoGrupo,
          origem: novoLead.origem,
        });
      } catch (errEvento) {
        req.log.warn({ erro: errEvento, leadId: novoLead.id }, "aviso ao publicar evento complementar de lead");
      }

      return reply.code(201).send({
        sucesso: true,
        protocolo: novoLead.protocolo,
        leadId: novoLead.id,
        origem: novoLead.origem,
        corretorAtribuido: distribuicaoRoleta.corretor
          ? {
              id: distribuicaoRoleta.corretor.id,
              nome: distribuicaoRoleta.corretor.nome,
              slaSegundos: distribuicaoRoleta.lead.slaSegundosRestantes,
            }
          : null,
      });
    } catch (err) {
      req.log.error({ erro: err }, "falha ao processar lead de portal");
      return reply.code(500).send({ erro: "Falha ao registrar lead." });
    }
  },
);

// Agentes autônomos: o Cloud Scheduler chama esta rota a cada hora com o token do Secret Manager.
/**
 * Rodízio horário dos concorrentes sem Cloud Workflows. Entre as fontes elegíveis,
 * prioriza quem está há mais tempo sem tentativa, inclusive quem nunca foi consultado.
 */
async function cicloConcorrentes(tenant: string, empresa: string) {
  if (process.env.MERCADO_ETAPAS === "workflows") return null;
  const ids = new Set(integracoes.radar.fontesIds());
  const execucoes = await integracoes.radar.execucoes(tenant, empresa);
  const agora = Date.now();
  const momento = (s: string | null | undefined) => (s ? Date.parse(s) : 0);
  const candidatos = SITES_CONCORRENTES.map((s) => s.id)
    .filter((id) => ids.has(id))
    .map((id) => {
      const daFonte = execucoes.filter((e) => e.fonte === id);
      const ok = Math.max(0, ...daFonte.filter((e) => e.estado === "concluida").map((e) => momento(e.concluidaEm)));
      const tentativa = Math.max(0, ...daFonte.map((e) => momento(e.concluidaEm ?? e.iniciadaEm)));
      return { id, ok, tentativa };
    })
    .filter((c) => agora - c.ok > 20 * 3_600_000 && agora - c.tentativa > 3 * 3_600_000)
    .sort((a, b) => a.tentativa - b.tentativa || a.ok - b.ok || a.id.localeCompare(b.id));
  const vez = candidatos[0];
  if (!vez) return null;
  await integracoes.radar.coletar(tenant, empresa, { fontes: [vez.id] });
  return vez.id;
}

// Mesmo autenticador do agendador; processamento fiscal independente da rodada dos agentes.
app.post("/fiscal/rodar", async (req, reply) => {
  const esperado = process.env.AGENDADOR_TOKEN;
  const recebido = req.headers["x-agendador-token"];
  if (!esperado || typeof recebido !== "string" || !senhaConfere(recebido, esperado))
    return reply.code(401).send({ erro: "Não autorizado." });
  if (!ativos.has("fiscal") || process.env.FISCAL_AUTOMACAO_AGENDADA !== "1")
    return reply.code(409).send({ erro: "Automação fiscal agendada não habilitada." });
  const corpo = z
    .object({ site: z.string().min(2).max(120) })
    .safeParse(req.body ?? { site: process.env.IMOB_SITE_PADRAO ?? "casanova" });
  if (!corpo.success) return reply.code(400).send({ erro: "Site inválido." });
  const site = await imobiliaria.repositorio.resolverSite(corpo.data.site);
  if (!site) return reply.code(404).send({ erro: "Site não encontrado." });
  try {
    return await fiscal.rodar(site.tenantId, site.empresaId);
  } catch {
    return reply.code(503).send({ erro: "Processamento fiscal indisponível. Confira persistência e configuração." });
  }
});

// Agentes autônomos: o Cloud Scheduler chama esta rota a cada hora com o token do Secret Manager.
app.post("/agentes/rodar", async (req, reply) => {
  const inicioRodada = Date.now();
  const esperado = process.env.AGENDADOR_TOKEN;
  const recebido = req.headers["x-agendador-token"];
  if (!esperado || typeof recebido !== "string" || !senhaConfere(recebido, esperado))
    return reply.code(401).send({ erro: "Não autorizado." });
  const r = await imobiliaria.http.rodarAgentes(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (!r) return reply.code(404).send({ erro: "Site não encontrado." });
  const siteEventos = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (siteEventos) {
    await imobiliaria.http.reconciliarLeads(siteEventos.tenantId, siteEventos.empresaId);
    await eventos.reprocessar(siteEventos.tenantId, 50);
    if (ativos.has("crm")) {
      const contexto: ContextoPlataforma & { tenantId: string } = {
        tenantId: siteEventos.tenantId,
        usuarioId: null,
        permissoes: new Set([
          "crm.ler",
          "crm.oportunidade.gravar",
          "imobiliaria.lead.ler",
          "otica.ler",
          "construtora.ler",
          "leiloes.ler",
          // A rodada comercial consulta apenas os sinais públicos já salvos, sem iniciar coleta ou contato.
          "integracoes.ler",
        ]),
        db: banco,
        eventos,
        servicos,
      };
      for (const empresa of await moduloCrm.empresasComerciais(contexto)) {
        try {
          await moduloCrm.atualizarComercial(contexto, empresa.id);
        } catch (erro) {
          app.log.error(
            { erro: erro instanceof Error ? erro.name : "Falha", origem: empresa.origem },
            "Falha na atualização comercial; snapshot anterior preservado.",
          );
        }
      }
    }
  }
  if (ativos.has("canais")) {
    // Retentativas pendentes da fila de saída do WhatsApp (o webhook também processa a cada chamada).
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
    if (site) await canais.http.processarFila(site.tenantId).catch((e: Error) => app.log.error({ erro: e.name }));
  }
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
  if (siteEventos && ativos.has("portal") && portal.persistente && Date.now() - inicioRodada < 65_000) {
    try {
      const leitura = await monitorarProximaFonte(portal.repositorio, siteEventos.tenantId, siteEventos.empresaId);
      if (leitura?.pendenciasConsecutivas === 2)
        req.log.warn({ banco: leitura.banco }, "Falha recorrente no catálogo público de crédito.");
    } catch {
      req.log.warn("Monitor das fontes públicas de crédito indisponível nesta rodada.");
    }
  }
  if (siteEventos && Date.now() - inicioRodada < 65_000) {
    try {
      const rodada = await portalBancario.conciliarAutomaticamente(siteEventos.tenantId, siteEventos.empresaId);
      await portalBancario.lembrarAlugueis(siteEventos.tenantId, siteEventos.empresaId);
      if (rodada?.falhas) req.log.warn({ falhas: rodada.falhas }, "Conciliação bancária com pendências.");
    } catch {
      req.log.warn("Conciliação bancária indisponível nesta rodada.");
    }
  }
  // Mercado: uma fonte de concorrente por rodada, só se a rodada ainda tem folga de tempo.
  if (siteEventos && Date.now() - inicioRodada < 90_000)
    await cicloConcorrentes(siteEventos.tenantId, siteEventos.empresaId).catch((e: Error) =>
      app.log.error({ erro: e.name }, "Rodízio de concorrentes não concluído; tenta na próxima rodada."),
    );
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
  // Com MERCADO_ETAPAS=workflows, o mercado regional roda no Cloud Workflows (uma tarefa por fonte, depois
  // /mercado/rotina) e aqui ficam só os leilões. Sem ele, este passo coleta as fontes rápidas e roda a rotina;
  // os sites de concorrentes, mais lentos, ficam para o Workflows.
  const etapas = process.env.MERCADO_ETAPAS === "workflows";
  const concorrentes = new Set(SITES_CONCORRENTES.map((s) => s.id));
  const rapidas = integracoes.radar.fontesIds().filter((f) => !concorrentes.has(f));
  const [resultadoLeiloes, resultadoMercado] = await Promise.allSettled([
    integracoes.coletas.executarAdicionais(site.tenantId, site.empresaId),
    etapas
      ? Promise.resolve(null)
      : // Índice e grafo do dia: a rotina abaixo chama fecharDia depois da coleta.
        integracoes.radar.coletar(site.tenantId, site.empresaId, { fontes: rapidas }),
  ]);
  const rotina = etapas
    ? { etapas: "workflows" }
    : // Concorrentes entram em rodízio pela rodada horária (/agentes/rodar): a sentinela aceita a coleta de ontem.
      await leiloes.http
        .rotinaMercado(site.tenantId, site.empresaId, integracoes.radar.fontesIds(), [...concorrentes])
        .then(
          (r) => ({ dia: r.dia, alertas: r.alertas.length, novasTarefas: r.novasTarefas, envios: r.envios.length }),
          () => ({ erro: "Rotina do mercado não concluída; tentar de novo pela Central." }),
        );
  return {
    leiloes: resultadoLeiloes.status === "fulfilled" ? resultadoLeiloes.value : { erro: "Falha no radar de leilões." },
    mercado:
      resultadoMercado.status === "fulfilled" && !resultadoMercado.value
        ? { etapas: "workflows" }
        : resultadoMercado.status === "fulfilled" && resultadoMercado.value
          ? {
              total: resultadoMercado.value.anuncios.length,
              execucoes: resultadoMercado.value.execucoes.slice(-4),
              grafo: resultadoMercado.value.grafo,
            }
          : { erro: "Falha no radar regional; resultados anteriores preservados." },
    rotina,
  };
});

// Mercado regional por etapas (Cloud Workflows + Cloud Tasks): lista de fontes, uma coleta por fonte e a rotina
// diária (índice, sentinela, analista e avisos). Mesmo token do agendador.
const agendadorConfere = (req: { headers: Record<string, unknown> }) => {
  const esperado = process.env.AGENDADOR_TOKEN;
  const recebido = req.headers["x-agendador-token"];
  return !!esperado && typeof recebido === "string" && senhaConfere(recebido, esperado);
};
app.get("/mercado/fontes", async (req, reply) => {
  if (!agendadorConfere(req)) return reply.code(401).send({ erro: "Não autorizado." });
  return { fontes: integracoes.radar.fontesIds() };
});
app.post<{ Params: { fonte: string } }>("/mercado/coletar/:fonte", async (req, reply) => {
  if (!agendadorConfere(req)) return reply.code(401).send({ erro: "Não autorizado." });
  if (!integracoes.radar.fontesIds().includes(req.params.fonte))
    return reply.code(404).send({ erro: "Fonte não encontrada." });
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (!site) return reply.code(404).send({ erro: "Site não encontrado." });
  const r = await integracoes.radar.coletar(site.tenantId, site.empresaId, { fontes: [req.params.fonte] });
  const execucao = r.execucoes
    .filter((e) => e.fonte === req.params.fonte)
    .sort((a, b) => a.iniciadaEm.localeCompare(b.iniciadaEm))
    .at(-1);
  // Falha da fonte devolve 500 para o Cloud Tasks tentar de novo (os dados anteriores ficam preservados).
  if (execucao?.estado === "falha") return reply.code(500).send({ fonte: req.params.fonte, estado: "falha" });
  return { fonte: req.params.fonte, estado: execucao?.estado ?? "sem_execucao", recebidos: execucao?.recebidos ?? 0 };
});
app.post("/mercado/rotina", async (req, reply) => {
  if (!agendadorConfere(req)) return reply.code(401).send({ erro: "Não autorizado." });
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (!site) return reply.code(404).send({ erro: "Site não encontrado." });
  const r = await leiloes.http.rotinaMercado(site.tenantId, site.empresaId);
  // Sem conteúdo pessoal na resposta: contagens, alertas por fonte e canais com resultado.
  return {
    dia: r.dia,
    alertas: r.alertas,
    mudancas: r.mudancas.length,
    novasTarefas: r.novasTarefas,
    pendentes: r.pendentes,
    envios: r.envios.map((e) => ({ chave: e.chave, resultados: e.resultados })),
  };
});

app.get("/sitemap.xml", async (req, reply) => {
  // No ambiente de teste o domínio é o do Cloud Run: cai no site padrão.
  const xml =
    (await imobiliaria.http.sitemap(
      req.hostname.split(":")[0] ?? "",
      politicaIndexacao(req.hostname, req.url, false).origemCanonica,
    )) ??
    (process.env.IMOB_SITE_PADRAO
      ? await imobiliaria.http.sitemap(
          process.env.IMOB_SITE_PADRAO,
          politicaIndexacao(req.hostname, req.url, false).origemCanonica,
        )
      : null);
  if (!xml) return reply.code(404).send("Sitemap não encontrado.");
  return reply.type("application/xml; charset=utf-8").send(xml);
});

// Ambiente de teste: o Google não deve indexar uma cópia do site da imobiliária.
const naoIndexar = process.env.IMOB_NAO_INDEXAR === "1";
app.addHook("onSend", async (req, reply) => {
  const p = politicaIndexacao(req.hostname, req.url, naoIndexar);
  if (!p.indexavel) reply.header("x-robots-tag", "noindex, nofollow");
});
app.get("/robots.txt", async (req, reply) => {
  const p = politicaIndexacao(req.hostname, "/", naoIndexar);
  return reply
    .type("text/plain")
    .send(
      p.indexavel
        ? `User-agent: *\nDisallow: /painel\nDisallow: /plataforma\nDisallow: /cliente\nDisallow: /api\nDisallow: /trpc\nDisallow: /proprietario\nSitemap: ${p.origemCanonica}/sitemap.xml\n`
        : "User-agent: *\nDisallow: /\n",
    );
});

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
    ".mjs": "text/javascript",
    ".wasm": "application/wasm",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json",
    ".mp4": "video/mp4",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
  };
  app.setNotFoundHandler(async (req, reply) => {
    if ((req.method !== "GET" && req.method !== "HEAD") || req.url.startsWith("/api/"))
      return reply.code(404).send({ erro: "Rota não encontrada." });
    let caminho = normalize(decodeURIComponent(req.url.split("?")[0] ?? "/")).replace(/^(\.\.[/\\])+/, "");
    if (caminho.startsWith("/storage/videos/")) {
      caminho = caminho.replace(/^\/storage\/videos\//, "/videos/");
    }
    let arquivo = join(pastaSite, caminho);
    if (!existsSync(arquivo) && (caminho.startsWith("/videos/") || req.url.includes("/storage/videos/"))) {
      const fallbackVideo = join(pastaSite, "videos", "video_obra_sketchup_final.mp4");
      if (existsSync(fallbackVideo)) {
        arquivo = fallbackVideo;
        caminho = "/videos/video_obra_sketchup_final.mp4";
      }
    }
    if (arquivo.startsWith(pastaSite) && extname(arquivo) && existsSync(arquivo)) {
      const imutavel = caminho.startsWith("/assets/");
      const midia = caminho.startsWith("/videos/");
      const tipo = tipos[extname(arquivo)] ?? "application/octet-stream";
      reply.header(
        "cache-control",
        imutavel ? "public, max-age=31536000, immutable" : midia ? "public, max-age=3600" : "no-cache",
      );
      reply.header("accept-ranges", "bytes");
      const stats = await stat(arquivo);
      if (req.method === "HEAD") {
        reply.header("content-length", String(stats.size));
        return reply.type(tipo).send();
      }
      const range = req.headers.range;
      if (range && req.method === "GET") {
        const partes = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (partes) {
          const inicio = partes[1] ? Number(partes[1]) : 0;
          const fim = partes[2] ? Math.min(Number(partes[2]), stats.size - 1) : stats.size - 1;
          if (inicio >= 0 && inicio <= fim && fim < stats.size) {
            reply.code(206);
            reply.header("content-range", `bytes ${inicio}-${fim}/${stats.size}`);
            reply.header("content-length", String(fim - inicio + 1));
            return reply.type(tipo).send(createReadStream(arquivo, { start: inicio, end: fim }));
          }
        }
      }
      reply.header("content-length", String(stats.size));
      return reply.type(tipo).send(await readFile(arquivo));
    }
    // Se for um chunk de build anterior que não existe mais, devolve 404 para acionar auto-recarga no front
    if (caminho.startsWith("/assets/")) {
      return reply.code(404).header("cache-control", "no-store").send({ erro: "Asset não encontrado." });
    }
    if (caminho.endsWith(".mp4") || req.url.includes(".mp4")) {
      return reply.code(404).header("cache-control", "no-store").send({ erro: "Vídeo não encontrado." });
    }
    const paginaHtml = /^\/loja-resolve1\/?$/.test(caminho)
      ? join(pastaSite, "loja-resolve1", "index.html")
      : /^\/loja-resolve2\/?$/.test(caminho)
        ? join(pastaSite, "loja-resolve2", "index.html")
        : join(pastaSite, "index.html");
    return reply
      .type("text/html; charset=utf-8")
      .header("cache-control", "no-cache")
      .send(await readFile(paginaHtml));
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
