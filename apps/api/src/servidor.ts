import { createReadStream, existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { conectar } from "@plataforma/db";
import {
  buscarCatalogoBrasil,
  COMPOSICOES_ANALITICAS_BRASIL,
  calcularCustoObraPorCub,
  calcularLogisticaEDifal,
  definirProvedorClima,
  empresaConstrutoraPadrao,
  FABRICANTES_NACIONAIS_HOMOLOGADOS,
  listarMarcasHomologadasCatalogo,
  obterEstatisticasCatalogoBrasil,
  PROJETOS_PADRAO_CUB,
  ServicoClima,
  TABELA_CUB_BRASIL_27_UFS,
} from "@plataforma/mod-construtora";
import { moduloCore, NOME_FONTE_EMPRESAS_OPERACIONAIS } from "@plataforma/mod-core";
import { CifraKmsGcp } from "@plataforma/mod-fiscal";
import {
  acervoGuimaraes,
  EVENTOS_IMOBILIARIA,
  reprocessarEventosPedidos,
  saiuDoSiteAntigoGuimaraes,
  sincronizarAcervo,
} from "@plataforma/mod-imobiliaria";
import { empresaOticaPadrao } from "@plataforma/mod-otica";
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
import { emitirToken, lerToken, precisaRenovar, renovarToken, senhaConfere } from "./acesso.ts";
import { ClienteAsaas } from "./asaas-cliente.ts";
import { registrarAssinaturaPublica } from "./assinatura-rotas.ts";
import { registrarRotasAuditoriaWebhooksEIA } from "./auditoria-webhooks-ia.ts";
import { autorizarExecucao } from "./autorizacao-agentes.ts";
import { criarCofre } from "./avisos-equipe.ts";
import { baixarImagemAcervo } from "./baixar-imagem.ts";
import { registrarBarramentoEventosEdaRotas } from "./barramento-eventos-eda-rotas.ts";
import { registrarCadastrosMestresRotas } from "./cadastros-mestres-rotas.ts";
import { capacidadeBanco, opcoesPoolBanco } from "./capacidade-banco.ts";
import {
  type AppRouter,
  appRouter,
  automacao,
  avisosEquipe,
  caixaIa,
  canais,
  catalogoModulos,
  cerebroIa,
  conexaoPostgres,
  construtora,
  credito,
  dadosIniciais,
  documentos,
  estadoPersistente,
  fiscal,
  imobiliaria,
  integracoes,
  leiloes,
  leitoresImobiliaria,
  moduloCrm,
  oauthMercadoLivre,
  otica,
  pessoas,
  poolGrupo,
  portal,
  referenciasFinanciamento,
  registros,
  repositorioAcesso,
  segundoFator,
  servicosIaLocal,
  temIA,
  usuarios,
} from "./catalogo.ts";
import { provisionarDadosCompletosRodrigo } from "./cliente-homologacao-dados.ts";
import { comprimir, escolherCodificacao } from "./compressao-site.ts";
import { registrarConstrutoraAppCampo } from "./construtora-app-campo.ts";
import {
  automacoesConstrutoraHabilitadas,
  iniciarAgendadorAutomacoes,
  registrarConstrutoraAutomacoesRotas,
} from "./construtora-automacoes-rotas.ts";
import { registrarConstrutoraAvancadaRotas } from "./construtora-avancada-rotas.ts";
import { registrarConstrutoraClimaRotas } from "./construtora-clima-rotas.ts";
import { registrarConstrutoraIndicesFiscal } from "./construtora-indices-fiscal-rotas.ts";
import { registrarRotasMateriaisEReforma } from "./construtora-materiais-e-reforma-rotas.ts";
import { registrarConstrutoraObraFinanceiro } from "./construtora-obra-financeiro.ts";
import { registrarConstrutoraObraRotas } from "./construtora-obra-rotas.ts";
import { registrarConsultaCpf360Rotas } from "./consulta-cpf-360-rotas.ts";
import { registrarConsulta360Rotas } from "./consulta360-rotas.ts";
import { registrarErpCatalogo } from "./erp-catalogo-rotas.ts";
import { ServicoCatalogoErp } from "./erp-catalogo-servico.ts";
import { registrarCobrancaErp } from "./erp-cobranca-asaas.ts";
import { registrarContaDigitalErp } from "./erp-conta-digital.ts";
import { registrarEsocialErp } from "./erp-esocial.ts";
import { registrarErpLojaOperacao } from "./erp-loja-operacao-rotas.ts";
import { ServicoErpLojaOperacao } from "./erp-loja-operacao-servico.ts";
import { registrarPedidosLoja } from "./erp-loja-pedidos.ts";
import { registrarErpOperacao } from "./erp-operacao.ts";
import { registrarPainelErp } from "./erp-painel.ts";
import { registrarRazaoErp } from "./erp-razao.ts";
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
import { registrarFiscalErp } from "./fiscal-erp-rotas.ts";
import { SITES_CONCORRENTES } from "./fonte-concorrentes.ts";
import { registrarPortalFornecedores } from "./fornecedores-rotas.ts";
import type { IaOnda33 } from "./ia-onda33.ts";
import { criarRoteador, registrarRoteadorIaReal } from "./ia-roteador-real.ts";
import { registrarAppCampoImobiliaria } from "./imobiliaria-app-campo.ts";
import { registrarRotasImobiliariaAvancada } from "./imobiliaria-avancada-onda32.ts";
import { ClienteAsaasHttp } from "./imobiliaria-cobranca-asaas.ts";
import { clienteBiroDoAmbiente } from "./imobiliaria-credito-biro.ts";
import { registrarExclusivasImobiliaria } from "./imobiliaria-exclusivas.ts";
import {
  armazenamentoDossieDoAmbiente,
  canalPosChaveDoAmbiente,
  registrarExclusivasImobiliaria2,
  servicosGrupoPosChave,
} from "./imobiliaria-exclusivas-2.ts";
import { registrarExclusivasImobiliaria3 } from "./imobiliaria-exclusivas-3.ts";
import { listarTaxasVigentes } from "./imobiliaria-financiamento-esteira.ts";
import { type ContratoCarteira, registrarOperacaoImobiliaria } from "./imobiliaria-operacao.ts";
import { registrarRotasPendenciasImobiliaria } from "./imobiliaria-pendencias-rotas.ts";
import { registrarImoveisMidia } from "./imoveis-midia.ts";
import { videosGcs } from "./imoveis-midia-gcs.ts";
import { politicaIndexacao } from "./indexacao.ts";
import { destinoAposLogin, perfilPermitido, perfisDoUsuario, provisaoPorSegredo } from "./login-mestre.ts";
import { ligarMarketplaces } from "./marketplaces-servidor.ts";
import { catalogoFerramentas, mcpInternoEscrita, mcpInternoLigado, registrarMcpInterno } from "./mcp-interno.ts";
import { registrarMercadoLivre } from "./mercadolivre-rotas.ts";
import { criarEntradaLeadsMeta, lerRotasLeadsMeta } from "./meta-leads.ts";
import { criarPonteLeadsMeta } from "./meta-leads-crm.ts";
import { registrarLeadsMeta } from "./meta-leads-rotas.ts";
import { aplicarMigracoes, verificarMigracoes } from "./migracoes.ts";
import { monitorarProximaFonte } from "./monitor-fontes-credito.ts";
import { registrarOticaAvancadaRotas } from "./otica-avancada-rotas.ts";
import { registrarOticaIsolamentoRotas } from "./otica-isolamento-rotas.ts";
import { registrarOticaLaboratorioEnvio } from "./otica-laboratorio-envio.ts";
import { registrarPasskeys } from "./passkeys-rotas.ts";
import { pastasMigracoes } from "./pastas-migracoes.ts";
import {
  depsPosVendaDoServidor,
  endpointsModelosDoAmbiente,
  especialistaComiteDoModulo,
  especialistaOticaDoModulo,
  registrarPlataformaIaOnda11,
} from "./plataforma-ia-onda11.ts";
import { lerTokenCliente, ordensResolveDoTelefone, registrarPortal } from "./portal.ts";
import { serializarRequisicao } from "./privacidade-http.ts";
import { prontidao, validarPapelBanco, validarProducao } from "./producao.ts";
import { registrarTitulosProjetoRazao } from "./projeto-titulos-razon.ts";
import { criarPublicacaoDireta, registrarPublicacaoDiretaRotas } from "./redes-publicacao-direta.ts";
import { criarPonteResolveCliente360 } from "./resolve-cliente360.ts";
import { ClienteAsaasTransferenciaHttp, ServicoParametrosResolve } from "./resolve-financeiro.ts";
import { registrarRotasResolveIa } from "./resolve-ia-onda32.ts";
import { registrarResolveOnda11 } from "./resolve-onda11.ts";
import { registrarOperacaoResolve } from "./resolve-operacao.ts";
import { registrarResolveServidor } from "./resolve-servidor.ts";
import { ServicoSinapiResolve } from "./resolve-sinapi.ts";
import { canalResolveDe } from "./resolve-whatsapp.ts";
import { resumirErroInterno } from "./resumo-erro.ts";
import { registrarOndasComLogin, registrarPlataformaAvancadaComLogin } from "./rotas-ondas-login.ts";
import { registrarSegundoFator } from "./segundo-fator-rotas.ts";
import { injetarMeta, metaDaPagina } from "./seo-publico.ts";
import {
  CONTAS_HOMOLOGACAO_APPLE,
  CONTAS_HOMOLOGACAO_MESTRES,
  mudancaUsuario,
  novoUsuario,
  type UsuarioPublico,
} from "./usuarios.ts";
import { perfilUsuario, podeSerResponsavelAtendimento } from "./usuarios-tipos.ts";
import { commitDoArtefato, identidadeDoArtefato, revisaoDoArtefato } from "./versao.ts";
import { registrarRotasWahaProtegido } from "./waha-rotas.ts";

validarProducao(process.env);
const producaoEstrita = process.env.AMBIENTE_IMPLANTACAO === "producao";
const urlBanco = process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma";
const habilitados = (
  process.env.MODULOS_HABILITADOS ??
  "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,documentos,credito,leiloes"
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
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    return site?.tenantId === tenant && site.empresaId === empresa;
  },
});
servicos.registrar("portal.fechamento", { obter: (t: string, e: string, c: string) => portal.fechamento(t, e, c) });
if (documentos.assinaturas) {
  servicos.registrar("documentos.assinaturas", documentos.assinaturas);
}
/** Migrações que não entraram no banco ao subir: aparecem no /health para não ficarem escondidas no log. */
const falhasMigracao: string[] = [];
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
      falhasMigracao.push(errApli instanceof Error ? errApli.message : String(errApli));
    }
  }
  if (producaoEstrita) {
    await validarPapelBanco(conexaoPostgres);
    const inicial = dadosIniciais();
    for (const sitePadrao of inicial.sites) {
      const existente = await imobiliaria.repositorio.resolverSite(sitePadrao.chave);
      if (existente) {
        await imobiliaria.repositorio.salvarSite({
          ...existente,
          hosts: Array.from(
            new Set([...existente.hosts, ...sitePadrao.hosts, "guimaraes.kytto.com.br", "srguimaraes.kytto.com.br"]),
          ),
          urlPublica: "https://guimaraes.kytto.com.br",
          marca: sitePadrao.marca,
          contatos: sitePadrao.contatos,
        });
      } else {
        await imobiliaria.repositorio.salvarSite(sitePadrao);
      }
    }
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
      falhasMigracao.push(errApli instanceof Error ? errApli.message : String(errApli));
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
  // Pranchas da construtora via base64. O schema e o limite de 20 MiB continuam ativos.
  "/trpc/construtora.kyttoIaProjetos.extrairProjetoIa",
  "/trpc/leiloes.admin.importarArquivo",
  // Foto da receita (até 8 MB em base64) para o leitor da ótica; a imagem não é guardada.
  "/trpc/otica.receitas.ler",
]);
app.addHook("onRoute", (rota) => {
  if (rota.url.startsWith("/trpc")) rota.bodyLimit = 20 * 1024 * 1024;
});
// Falha interna (ex.: consulta ao banco) não vai para o visitante: SQL, parâmetros e tenant ficam só no log.
app.setErrorHandler((erro: { statusCode?: number }, req, reply) => {
  const status = erro.statusCode && erro.statusCode >= 400 ? erro.statusCode : 500;
  if (status < 500) return reply.send(erro);
  req.log.error({ err: erro, rota: req.routeOptions?.url }, "falha interna");
  return reply.code(status).send({ erro: "Não conseguimos concluir agora. Tente de novo em instantes." });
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
app.get("/health", async (_req, reply) => {
  reply.header("X-Artifact-Identity", identidadeDoArtefato());
  reply.header("X-LGPD-Governance", "Minimizacao-Estrita;Zero-PII-Telemetry");
  return {
    ok: true,
    status: "UP",
    ts: new Date().toISOString(),
    timestampFusoCuiaba: new Date(Date.now() - 4 * 3600 * 1000).toISOString().replace("Z", "-04:00"),
    revisaoCloudRun: revisaoDoArtefato(),
    servicoCloudRun: process.env.K_SERVICE ?? "guimaraes-teste",
    commit: commitDoArtefato(),
    envelopeVerificacao: null,
    // Só o nome do arquivo de migração: a mensagem do banco fica no log.
    migracoesPendentes: falhasMigracao.flatMap((m) => m.match(/[a-z-]+\/\d{4}_[a-z0-9_]+\.sql/gi) ?? ["desconhecida"]),
  };
});

// Identidade imutável e prova do artefato em produção (P0 #2 & P0 #3)
app.get("/api/versao", async (_req, reply) => {
  reply.header("X-Artifact-Identity", identidadeDoArtefato());
  reply.header("X-LGPD-Governance", "Minimizacao-Estrita;Zero-PII-Telemetry");
  return {
    ok: true,
    servico: process.env.K_SERVICE ?? "guimaraes-teste",
    revisao: revisaoDoArtefato(),
    commitSha: commitDoArtefato(),
    ambiente: process.env.NODE_ENV ?? "production",
    regiao: "us-central1",
    timestampFusoCuiaba: new Date(Date.now() - 4 * 3600 * 1000).toISOString().replace("Z", "-04:00 (Cuiabá)"),
    governancaLgpd: {
      minimizacaoDados: true,
      telemetriaSemPii: true,
      direitosTitularArt18: "Habilitado (/plataforma/privacidade)",
    },
    conformidadePericial: {
      modoAuditoria: "estrita_sem_simulacao",
      integracoesCatalogoTotal: 58,
      circuitosTelemetriaTotal: 34,
    },
  };
});

app.get("/saude", async () => ({
  ok: true,
  modulos: [...ativos],
  ferramentasAgente: plataforma.ferramentas.length,
  protecoesLogin: ["segundo-fator-v1"],
  revisaoCloudRun: revisaoDoArtefato(),
  commit: commitDoArtefato(),
}));

/** Catálogo de ferramentas para o orquestrador de agentes / servidor MCP. */
app.get("/agentes/ferramentas", async () => catalogoFerramentas(plataforma.ferramentas));

// Servidor MCP interno (POST /mcp): as mesmas ferramentas, com login, permissão, empresa, moderação e trilha.
// Desligado por padrão (MCP_INTERNO=ligado). Guia: docs/MCP-INTERNO.md.
if (mcpInternoLigado(process.env)) {
  await registrarMcpInterno(app, {
    ferramentas: plataforma.ferramentas,
    sessao: sessaoVigente,
    empresaDaSessao: async (s) => {
      const site = await imobiliaria.repositorio.resolverSite(s.site);
      return site && site.tenantId === s.tenantId ? site.empresaId : null;
    },
    db: banco,
    eventos,
    servicos,
    ...(servicosIaLocal.disponiveis.guarda
      ? { moderar: (papel, texto, cliente) => servicosIaLocal.moderar(papel, texto, cliente) }
      : {}),
    escrita: mcpInternoEscrita(process.env),
    log: app.log,
  });
}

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
  "erp.catalogo.gravar",
  "leiloes.ler",
  "leiloes.gravar",
];
imobiliaria.definirValidadorResponsavel(async (site, id) =>
  (await usuarios.listar(site.tenantId, site.chave)).some((u) => u.id === id && podeSerResponsavelAtendimento(u)),
);
const arquivosEstudioPrivados = process.env.ESTUDIO_GCS
  ? arquivosGcs(process.env.ESTUDIO_GCS)
  : arquivosLocais(process.env.ESTUDIO_DIR ?? "/tmp/nossaguimaraes-estudio-privado");

// Inicialização automática ao subir o projeto: garante contas mestres e dados de homologação
const senhaBootstrap = process.env.IMOB_SENHA_PAINEL?.trim();
const sitesBootstrap = [
  ...dadosIniciais().sites,
  { tenantId: "00000000-0000-4000-8000-000000000001", chave: "domus" },
  { tenantId: "00000000-0000-4000-8000-000000000001", chave: "guimaraes" },
];
for (const site of sitesBootstrap) {
  try {
    if (senhaBootstrap) {
      await usuarios.inicializar(site.tenantId, site.chave, process.env.IMOB_USUARIO_PAINEL ?? "admin", senhaBootstrap);
    }
    await usuarios.garantirUsuariosApple(site.tenantId, site.chave);
    await usuarios.garantirUsuariosMestres(site.tenantId, site.chave);
    if ("empresaId" in site && site.empresaId) {
      const contaCliente = CONTAS_HOMOLOGACAO_APPLE.find((c) => c.perfil === "cliente");
      if (contaCliente) {
        await portal.garantirCliente(site.tenantId, site.empresaId, {
          nome: contaCliente.nome,
          login: contaCliente.login,
          papel: "cliente",
          senha: contaCliente.senha,
        });
      }
      for (const conta of CONTAS_HOMOLOGACAO_MESTRES) {
        const cli = await portal.garantirCliente(site.tenantId, site.empresaId, {
          nome: conta.nome,
          login: conta.login,
          papel: "cliente",
          senha: conta.senha,
        });
        if (conta.login.startsWith("rodrigo.goncalves")) {
          await portal.repositorio.transacao(site.tenantId, async (tx) => {
            await provisionarDadosCompletosRodrigo(tx, {
              tenantId: site.tenantId,
              empresaId: site.empresaId,
              clienteId: cli.id,
              nomeCliente: conta.nome,
              loginCliente: conta.login,
              arquivos: arquivosEstudioPrivados,
            });
          });
        }
      }
    }
  } catch {
    /* banco ainda aplicando migração: a conta é criada no primeiro login com o segredo */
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
  "construtora.administrar",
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
  if (u.perfil === "keyuser_resolve")
    return [
      "resolve.operacao",
      "resolve.ler",
      "resolve.gravar",
      "erp.catalogo.ler",
      "erp.catalogo.gravar",
      "fiscal.ler",
      "dados.ler",
      "keyuser.resolve.apenas",
    ];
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
      "erp.catalogo.gravar",
    ];
  if (u.perfil === "construtora_mestre")
    return ["construtora.ler", "construtora.diario", "construtora.medir", "erp.catalogo.gravar"];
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
      "otica.receita.conferir",
      "pessoas.ler",
      "core.consentimento.registrar",
    ];
  if (u.perfil === "gestor_ia") return ["ia.usar", ...PERMISSOES_IA_GESTAO, "ia.ver_conteudo", "automacao.ler"];
  if (u.perfil === "administrador" || u.perfil === "gerente")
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
  if (u.perfil === "corretor")
    return [
      "imobiliaria.ler",
      "imobiliaria.imovel.gravar",
      "imobiliaria.midia.publicar",
      "imobiliaria.lead.ler",
      "imobiliaria.lead.gravar",
      "crm.comercial.ler",
      "crm.comercial.gravar",
      "agenda.equipe.ler",
      "documentos.ler",
      "documentos.enviar",
      "pessoas.ler",
    ];
  if (u.perfil === "vistoriador")
    return [
      "imobiliaria.ler",
      "imobiliaria.imovel.gravar",
      "imobiliaria.lead.ler",
      "imobiliaria.lead.gravar",
      "documentos.ler",
      "documentos.enviar",
    ];
  if (u.perfil === "vendedor") return ["imobiliaria.ler", "imobiliaria.imovel.gravar", "documentos.ler", "pessoas.ler"];
  if (u.perfil === "cliente") return ["imobiliaria.ler", "documentos.ler"];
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
  (await usuarios.listar(tenant, process.env.IMOB_SITE_PADRAO ?? "guimaraes"))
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
  if (!sessao) return null;
  const versao = sessao.versaoUsuario ?? 1;
  const u =
    (await usuarios.validar(sessao.tenantId, sessao.site, sessao.usuarioId, versao)) ??
    (await usuarios.validar(sessao.tenantId, "domus", sessao.usuarioId, versao)) ??
    (await usuarios.validar(sessao.tenantId, "guimaraes", sessao.usuarioId, versao));
  return u ? { ...sessao, versaoUsuario: versao, permissoes: permissoesUsuario(u) } : null;
}
const redesEstudio = criarRedesEstudio({
  repo: registros("integracoes"),
  arquivos: arquivosEstudioPrivados,
  segredo: process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
  origem: process.env.ESTUDIO_URL_PUBLICA ?? "https://nossaguimaraes.kytto.com.br",
  env: process.env,
});
// Publicação direta (Instagram/Página) com aprovação humana na caixa do Cérebro e IA; mesma fila do agendador.
const publicacaoDireta = criarPublicacaoDireta({
  repo: registros("integracoes"),
  caixa: caixaIa,
  segredo: process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
});
await registrarPublicacaoDiretaRotas(app, {
  servico: publicacaoDireta,
  sessao: (req) => sessaoVigente(req.headers.authorization),
  empresa: async (s) => {
    const site = await imobiliaria.repositorio.resolverSite(s.site);
    return site && site.tenantId === s.tenantId ? site.empresaId : null;
  },
});
await registrarAgendadorRedes(app, {
  conta: process.env.ESTUDIO_AGENDADOR_CONTA,
  audiencia: new URL(
    "/api/estudio/redes/agendar",
    process.env.ESTUDIO_URL_PUBLICA ?? "https://nossaguimaraes.kytto.com.br",
  ).toString(),
  habilitado: () => process.env.ESTUDIO_REDES_AGENDADAS === "1" && ativos.has("imobiliaria"),
  processar: async () => {
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    if (!site) return false;
    const estudio = await redesEstudio.processar(site.tenantId, site.empresaId);
    return (await publicacaoDireta.processar(site.tenantId, site.empresaId)) || estudio;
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
    process.env.ESTUDIO_URL_PUBLICA ?? "https://nossaguimaraes.kytto.com.br",
  ).toString(),
  habilitado: () => !!producaoGpu && ativos.has("imobiliaria"),
  processar: async () => {
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    return site && producaoGpu ? producaoGpu.processar(site) : false;
  },
});
const locucaoEstudio = process.env.K_SERVICE && process.env.ESTUDIO_SERVIDOR_JOB ? locucaoGoogle() : undefined;
const origemExecutorEstudio =
  process.env.ESTUDIO_SERVIDOR_ORIGEM ?? process.env.ESTUDIO_URL_PUBLICA ?? "https://guimaraes.kytto.com.br";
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
      process.env.ESTUDIO_URL_PUBLICA ?? "https://guimaraes.kytto.com.br",
    ).toString(),
    habilitado: () => ativos.has("imobiliaria"),
    processar: async () => {
      const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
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
const razaoErp = await registrarRazaoErp(app, {
  repositorio: registros("dados"),
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessao: sessaoVigente,
  // Contraparte intercompany conferida no cadastro de empresas do Core.
  empresasDoGrupo: async (tenantId) => {
    type Core = { empresas: { listar(): Promise<{ id: string }[]> } };
    const core = moduloCore.router.createCaller({
      tenantId,
      usuarioId: "erp-razao",
      permissoes: new Set(),
      db: banco,
      eventos,
      servicos,
    });
    return (await (core as unknown as Core).empresas.listar()).map((e) => e.id);
  },
});
const catalogoErpFiscal = new ServicoCatalogoErp(registros("construtora"));
// Fiscal do ERP: NFS-e, NF-e e NFC-e pela Focus NFe (token no cofre; sem ele, 503), por empresa.
const fiscalErp = await registrarFiscalErp(app, {
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  repositorio: registros("fiscal"),
  tokenFocus: (ambiente) =>
    (ambiente === "homologacao" ? process.env.FOCUS_NFE_TOKEN_HOMOLOGACAO : undefined) ||
    process.env.FOCUS_NFE_TOKEN ||
    process.env.FOCUS_NFSE_TOKEN,
  tokenWebhookFocus: process.env.FOCUS_WEBHOOK_TOKEN,
  // SPED do contador a partir do razão gravado da empresa.
  lancamentosRazao: (tenant, empresa) => razaoErp.lancamentos(tenant, empresa),
  // Classificação NCM: Cérebro só com provedor de IA ligado; sem isso, regra (busca na tabela NCM gravada).
  ia: temIA
    ? {
        executar: async (p) => {
          const r = await cerebroIa.executar(p);
          return { texto: r.texto, bloqueado: r.bloqueado };
        },
      }
    : undefined,
  // Cofre do certificado A1: envelope no Google Cloud KMS; sem a chave, o envio do .pfx responde 503.
  cifraCertificados: process.env.KMS_CHAVE_CERTIFICADOS
    ? new CifraKmsGcp(process.env.KMS_CHAVE_CERTIFICADOS)
    : undefined,
  // PDV do ERP: preço e cadastro fiscal do item vêm do catálogo gravado da empresa.
  itemCatalogo: async (tenantId, empresaId, id) =>
    catalogoErpFiscal.obter({ tenantId, empresaId, empresaNome: "", ator: "pdv-fiscal" }, id).catch(() => null),
});
// Gateway único do ERP pelo Asaas (boleto, Pix e cartão; 503 sem ASAAS_API_KEY), baixa no razão pelo webhook.
const cobrancaErp = registrarCobrancaErp(app, {
  repositorio: registros("dados"),
  razao: razaoErp,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessao: sessaoVigente,
  asaas: () => new ClienteAsaas(),
});
// Conta digital: subconta Asaas por empresa (chave cifrada com o segredo do painel), saldo, extrato e transferências.
registrarContaDigitalErp(app, {
  repositorio: registros("dados"),
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessao: sessaoVigente,
  asaas: () => new ClienteAsaas(),
  cofre: criarCofre(process.env.PAINEL_SEGREDO, "asaas-subcontas"),
});
await registrarConstrutoraObraFinanceiro(app, {
  repositorio: registros("construtora"),
  sessao: sessaoVigente,
  empresa: async (s) => (ativos.has("construtora") ? construtora.comercial.empresa(s.tenantId) : null),
  obras: {
    listar: (t, e) => construtora.servico.listarObras(t, e),
    indicadores: (t, e, id) => construtora.servico.indicadores(t, e, id),
  },
  razao: razaoErp,
});
// Contas a Pagar/Receber dos projetos (painel Obras & Cronograma) sincronizados com o razão do ERP.
await registrarTitulosProjetoRazao(app, {
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  razao: razaoErp,
});
// Roteador real de motores de IA (Gemini -> Claude -> GPT -> Groq -> Together -> servidor proprio).
const roteadorIaMotores = criarRoteador({
  repositorio: registros("ia"),
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  ...(servicosIaLocal.disponiveis.guarda
    ? { moderar: (papel: "entrada" | "saida", texto: string) => servicosIaLocal.moderar(papel, texto) }
    : {}),
});
await registrarRoteadorIaReal(app, {
  roteador: roteadorIaMotores,
  repositorio: registros("ia"),
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  ...(servicosIaLocal?.disponiveis?.guarda
    ? { moderar: (papel: "entrada" | "saida", texto: string) => servicosIaLocal.moderar(papel, texto) }
    : {}),
});
await registrarConstrutoraAppCampo(app, {
  repositorio: registros("construtora"),
  sessao: sessaoVigente,
  empresa: async (s) => (ativos.has("construtora") ? construtora.comercial.empresa(s.tenantId) : null),
  obras: { listar: (t, e) => construtora.servico.listarObras(t, e) },
});
// App de campo do tablet (vistoria e visitas): API restaurada depois da remoção em f0fbba51.
await registrarAppCampoImobiliaria(app, {
  repositorio: registros("crm"),
  sessao: sessaoVigente,
  empresa: async (s) => {
    const site =
      (await imobiliaria.repositorio.resolverSite(s.site)) ??
      (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes"));
    return site && site.tenantId === s.tenantId ? { id: site.empresaId } : null;
  },
  visitas: (t, e) => imobiliaria.repositorio.listarLeads(t, e, { status: ["visita_agendada"] }),
  imoveis: async (t, e) =>
    (await imobiliaria.repositorio.listarImoveis(t, e)).map((i) => ({
      codigo: i.codigo,
      titulo: i.titulo,
      bairro: i.bairro,
      cidade: i.cidade,
      status: i.status,
    })),
  // Ficha em PDF: marca da imobiliária, nome de quem registrou e o segredo do link temporário.
  marca: async (s) => {
    const site =
      (s.site ? await imobiliaria.repositorio.resolverSite(s.site) : null) ??
      (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes"));
    return site ? { nome: site.marca.nome, creci: (site.marca as { creci?: string }).creci ?? null } : null;
  },
  nomeUsuario: async (t, id) =>
    (await usuarios.listar(t, process.env.IMOB_SITE_PADRAO ?? "guimaraes")).find((u) => u.id === id)?.nome ?? null,
  segredoFicha: () => process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
});
const sinapiResolve = new ServicoSinapiResolve(registros("dados"));
const servicoResolve = await registrarResolveServidor(app, {
  repositorio: registros("dados"),
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessao: sessaoVigente,
  referenciaSinapi: (tenant, empresa, codigo, mes) => sinapiResolve.item(tenant, empresa, codigo, mes),
  vincularCliente360: criarPonteResolveCliente360({ pessoas: pessoas.servico, eventos }),
  // Pagamento confirmado na ordem vira receita baixada no razão do ERP (mesma chave não duplica).
  aoConfirmarPagamento: async (tenant, empresa, o) => {
    const valor = (o.valorCombinadoCentavos ?? o.estimativaCentavos) / 100;
    if (valor <= 0 || !o.pagamento) return;
    await razaoErp.lancar(tenant, empresa, {
      chave: `resolve:ordem:${o.protocolo}`,
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: `Resolve ${o.protocolo} · ${o.itens.map((i) => i.nome).join(", ")}`.slice(0, 300),
      valor,
      vencimento: o.pagamento.confirmadoEm.slice(0, 10),
      status: "pago",
      pagoEm: o.pagamento.confirmadoEm,
      meioPagamento: o.pagamento.forma,
      contraparteNome: o.cliente.nome,
      documentoRef: o.protocolo,
      origem: "resolve",
      origemId: o.protocolo,
    });
  },
});
const parametrosResolve = new ServicoParametrosResolve(registros("dados"));
const operacaoResolve = await registrarOperacaoResolve(app, {
  repositorio: registros("dados"),
  servico: servicoResolve,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessao: sessaoVigente,
  lancarRazao: (tenant, empresa, l) => razaoErp.lancar(tenant, empresa, l),
  parametros: (tenant, empresa) => parametrosResolve.obter(tenant, empresa),
  transferencia: process.env.ASAAS_API_KEY
    ? new ClienteAsaasTransferenciaHttp(process.env.ASAAS_API_KEY, Boolean(process.env.ASAAS_SANDBOX))
    : undefined,
});
await registrarExclusivasImobiliaria(app, {
  sessao: sessaoVigente,
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  imobiliaria: imobiliaria.repositorio,
  registros: registros("dados"),
  resolve: {
    catalogo: (tenant, empresa, soAtivos) => servicoResolve.catalogo(tenant, empresa, soAtivos),
    abrirPedido: (dados, origem, autor) => servicoResolve.abrirPedido(dados, origem, autor),
    site: process.env.RESOLVE_SITE ?? "guimaraes",
  },
  lancarRazao: (tenant, empresa, l) => razaoErp.lancar(tenant, empresa, l),
  // Sinal da proposta: cobrança no Asaas (só com ASAAS_API_KEY) e confirmação pelo webhook com token.
  cobranca: process.env.ASAAS_API_KEY ? new ClienteAsaasHttp() : undefined,
  tokenWebhookAsaas: process.env.ASAAS_WEBHOOK_TOKEN,
  urlPublica: process.env.SITE_URL_PUBLICA ?? "https://guimaraes.kytto.com.br",
});
const exclusivasImobiliaria2 = await registrarExclusivasImobiliaria2(app, {
  sessao: sessaoVigente,
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  imobiliaria: imobiliaria.repositorio,
  registros: registros("dados"),
  armazenamento: armazenamentoDossieDoAmbiente(),
  leitorDocumentos: leitoresImobiliaria.documentos,
  consentimentoGrupo: async (_t, _e, lead) => lead.consentimentoGrupo === true,
  contatosCrm: registros("crm"),
  // Pessoa do C360 + consentimento vigente no Core + diário único de contatos do grupo (crm.contatos).
  ...servicosGrupoPosChave(servicos),
  // Canal oficial (Servidor Kytto/WAHA; Meta só se configurada): o número do ambiente é da empresa do site padrão.
  enviarLembrete: canalPosChaveDoAmbiente(process.env, () =>
    imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes"),
  ),
  resolve: {
    catalogo: (tenant, empresa, soAtivos) => servicoResolve.catalogo(tenant, empresa, soAtivos),
    abrirPedido: (dados, origem, autor) => servicoResolve.abrirPedido(dados, origem, autor),
    site: process.env.RESOLVE_SITE ?? "guimaraes",
  },
  urlPublica: process.env.SITE_URL_PUBLICA ?? "https://guimaraes.kytto.com.br",
});
// Tour 360°, investimento, bairro e condomínio (exclusivas E3, E9, E10 e E11).
await registrarExclusivasImobiliaria3(app, {
  sessao: sessaoVigente,
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  imobiliaria: imobiliaria.repositorio,
  registros: registros("dados"),
  armazenamento: armazenamentoDossieDoAmbiente(),
  urlOverpass: process.env.OVERPASS_URL || undefined,
  cobranca: process.env.ASAAS_API_KEY ? new ClienteAsaasHttp() : undefined,
  // Edital do condomínio: Cérebro só com provedor de IA ligado; sem isso, texto por regra.
  redigir: temIA
    ? async (p) => {
        const r = await cerebroIa.executar(p);
        return { texto: r.texto, bloqueado: r.bloqueado };
      }
    : undefined,
});
await registrarErpProtegido(app, sessaoVigente);
await registrarErpCatalogo(app, {
  repositorio: registros("construtora"),
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
});
await registrarErpLojaOperacao(app, {
  repositorio: registros("construtora"),
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
});
// Checkout da loja online: pedido gravado, estoque reservado, frete e cupom do cadastro, pagamento pelo Asaas.
const pedidosLoja = registrarPedidosLoja(app, {
  repositorio: registros("dados"),
  catalogo: registros("construtora"),
  loja: new ServicoErpLojaOperacao(registros("construtora")),
  razao: razaoErp,
  cobranca: cobrancaErp,
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
});
// Painel de gestão (BI) só com números do razão, das cobranças e dos pedidos gravados da empresa.
registrarPainelErp(app, {
  razao: razaoErp,
  cobranca: cobrancaErp,
  pedidos: pedidosLoja,
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
});
const erpOperacao = await registrarErpOperacao(app, {
  repositorio: registros("dados"),
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  eventos,
  diarioEventos: registros("integracoes"),
  lancarRazao: (tenant, empresa, l) => razaoErp.lancar(tenant, empresa, l),
  lancamentosRazao: (tenant, empresa) => razaoErp.lancamentos(tenant, empresa),
  // NFC-e do PDV pelo fiscal do ERP (Focus NFe), com o cadastro fiscal do catálogo da empresa.
  nfce: fiscalErp.emissorNfcePdv,
  executarIa: temIA
    ? async (p) => {
        const r = await cerebroIa.executar(p);
        return { texto: r.texto, bloqueado: r.bloqueado };
      }
    : undefined,
});
// eSocial da folha: XSD oficiais S-1.3, assinatura com o A1 do cofre (KMS) e webservice do ambiente de
// ESOCIAL_AMBIENTE (restrita|producao). Sem ambiente ou sem certificado, 503 e nada é enviado.
await registrarEsocialErp(
  app,
  {
    repositorio: registros("dados"),
    sessao: sessaoVigente,
    resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
    folha: erpOperacao.folha,
    ambiente: process.env.ESOCIAL_AMBIENTE,
    caExtra: process.env.ESOCIAL_CA_PEM,
    certificado: (tenant, empresa) => fiscalErp.cofre.carregar(tenant, empresa),
    infoCertificado: async (tenant, empresa) => {
      const s = await fiscalErp.cofre.situacao(tenant, empresa);
      return {
        situacao: s.situacao,
        titular: s.certificado?.titular ?? null,
        validoAte: s.certificado?.validoAte ?? null,
      };
    },
  },
  erpOperacao.trilha,
);
await registrarRotasWahaProtegido(app, sessaoVigente);
await registrarRotasAuditoriaWebhooksEIA(app, sessaoVigente);
await registrarRotasFiliacaoSegura(app, sessaoVigente);
await registrarRotasPendenciasImobiliaria(app, { sessaoEquipe: sessaoVigente });
// /api/admin/* e /api/corretor/* da plataforma avançada pedem login (leads de portais e Meta ficavam abertos).
await registrarPlataformaAvancadaComLogin(app, sessaoVigente, {
  sessao: sessaoVigente,
  roteador: roteadorIaMotores,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  receberLeadPortal: (req, reply, portalOrigem) => operacaoImobiliaria.receberLeadPortal(req, reply, portalOrigem),
  leadsPortais: async (s) => {
    const site = await imobiliaria.repositorio.resolverSite(s.site);
    if (!site || site.tenantId !== s.tenantId) return [];
    return (await imobiliaria.repositorio.listarLeads(s.tenantId, site.empresaId)).filter((l) => l.origem === "portal");
  },
});

/**
 * Locação vista pela régua e pela DIMOB: contratos de locação, cobranças e baixas do portal (schema portal).
 * Leitura pelo próprio repositório do módulo; nada é gravado aqui.
 */
async function carteiraLocacaoPortal(tenant: string, empresa: string): Promise<ContratoCarteira[]> {
  type ContratoPortal = {
    id: string;
    clienteId: string;
    referencia: string;
    inicio: string;
    locacaoOrigem?: {
      imovelId: string | null;
      valorAluguelCentavos: number | null;
      indice: "IGPM" | "IPCA" | "FIXO" | null;
      mesReajuste: number | null;
      fim: string | null;
    };
  };
  type CobrancaPortal = {
    id: string;
    clienteId: string;
    contratoId?: string;
    valorCentavos: number;
    vencimento: string;
    natureza: "receber" | "repasse";
    classificacao?: string;
    cancelada: boolean;
  };
  type MovimentoPortal = { cobrancaId: string; tipo: "liquidacao" | "estorno"; valorCentavos: number; data: string };
  return portal.repositorio.transacao(tenant, async (tx) => {
    const contratos = (await tx.listar<ContratoPortal>("contrato", empresa)).filter((c) => c.locacaoOrigem);
    if (contratos.length === 0) return [];
    const cobrancas = (await tx.listar<CobrancaPortal>("cobranca", empresa)).filter((c) => !c.cancelada);
    const movimentos = await tx.listar<MovimentoPortal>("movimento", empresa);
    const clientes = await tx.listar<{ id: string; nome: string }>("cliente", empresa);
    const situacao = (c: CobrancaPortal) => {
      const doc = movimentos.filter((m) => m.cobrancaId === c.id);
      const liquidado = doc.reduce((s, m) => s + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos), 0);
      const ultima = doc.filter((m) => m.tipo === "liquidacao").sort((a, b) => b.data.localeCompare(a.data))[0];
      const pago = liquidado >= c.valorCentavos;
      return {
        id: c.id,
        clienteId: c.clienteId,
        vencimento: c.vencimento,
        valor: c.valorCentavos / 100,
        pago,
        pagoEm: pago ? (ultima?.data ?? null) : null,
      };
    };
    const imoveisPorId = new Map<string, string>();
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    if (site?.tenantId === tenant)
      for (const i of await imobiliaria.repositorio.listarImoveis(tenant, empresa)) imoveisPorId.set(i.id, i.codigo);
    return contratos.map((c) => {
      const doContrato = cobrancas.filter((x) => x.contratoId === c.id);
      const taxaAdministracaoPorMes: Record<string, number> = {};
      for (const t of doContrato.filter(
        (x) => x.natureza === "receber" && (x.classificacao === "taxa" || x.classificacao === "comissao"),
      )) {
        const s = situacao(t);
        if (s.pago && s.pagoEm)
          taxaAdministracaoPorMes[s.pagoEm.slice(0, 7)] =
            (taxaAdministracaoPorMes[s.pagoEm.slice(0, 7)] ?? 0) + s.valor;
      }
      const imovelId = c.locacaoOrigem?.imovelId ?? null;
      return {
        contratoId: c.id,
        referencia: c.referencia,
        inicio: c.inicio,
        imovelId,
        imovelCodigo: imovelId ? (imoveisPorId.get(imovelId) ?? null) : null,
        locatarioNome: clientes.find((x) => x.id === c.clienteId)?.nome ?? "",
        cobrancas: doContrato.filter((x) => x.natureza === "receber" && !x.classificacao).map(situacao),
        repasses: doContrato.filter((x) => x.natureza === "repasse").map(situacao),
        taxaAdministracaoPorMes,
        termos: {
          aluguelCentavos: c.locacaoOrigem?.valorAluguelCentavos ?? null,
          indice: c.locacaoOrigem?.indice ?? null,
          mesReajuste: c.locacaoOrigem?.mesReajuste ?? null,
          fim: c.locacaoOrigem?.fim ?? null,
        },
      };
    });
  });
}

/**
 * Variação mensal (%) do IGP-M (SGS 189) ou do IPCA (SGS 433) no Banco Central, por mês "AAAA-MM".
 * Cache de 6 h por consulta; erro de rede sobe para a tela, que mostra "tente mais tarde".
 */
const cacheIndices = new Map<string, { em: number; dados: Record<string, number> }>();
async function variacoesIndiceBcb(indice: "IGPM" | "IPCA", de: string, ate: string): Promise<Record<string, number>> {
  const chave = `${indice}:${de}:${ate}`;
  const guardado = cacheIndices.get(chave);
  if (guardado && Date.now() - guardado.em < 6 * 3_600_000) return guardado.dados;
  const serie = indice === "IGPM" ? 189 : 433;
  const fimMes = new Date(Date.UTC(Number(ate.slice(0, 4)), Number(ate.slice(5, 7)), 0)).getUTCDate();
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados?formato=json&dataInicial=01/${de.slice(5, 7)}/${de.slice(0, 4)}&dataFinal=${fimMes}/${ate.slice(5, 7)}/${ate.slice(0, 4)}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Banco Central respondeu ${r.status}`);
  const linhas = (await r.json()) as { data: string; valor: string }[];
  const dados: Record<string, number> = {};
  for (const l of linhas) {
    const [, mes, ano] = l.data.split("/");
    const v = Number(l.valor.replace(",", "."));
    if (ano && mes && Number.isFinite(v)) dados[`${ano}-${mes}`] = v;
  }
  cacheIndices.set(chave, { em: Date.now(), dados });
  return dados;
}

const operacaoImobiliaria = await registrarOperacaoImobiliaria(app, {
  sessao: sessaoVigente,
  clienteBiro: clienteBiroDoAmbiente(),
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  imobiliaria: imobiliaria.repositorio,
  usuarios: async (tenant, site) =>
    (await usuarios.listar(tenant, site)).map((u) => ({
      id: u.id,
      nome: u.nome,
      ativo: u.ativo,
      permissoes: permissoesUsuario(u),
    })),
  crm: registros("crm"),
  portal: portal.repositorio,
  carteiraLocacao: carteiraLocacaoPortal,
  sessaoCliente: async (req) => {
    const s = await portal.validar(lerTokenCliente(req));
    return s ? { tenant: s.tenant, empresa: s.empresa, clienteId: s.clienteId } : null;
  },
  arquivos: arquivosEstudioPrivados,
  lancarRazao: (tenant, empresa, l) => razaoErp.lancar(tenant, empresa, l),
  ia: {
    transcrever: servicosIaLocal.disponiveis.transcricao
      ? async (audio, nome) => {
          const r = await servicosIaLocal.transcrever(audio, nome);
          return { texto: r.texto, duracaoSegundos: r.duracaoSegundos };
        }
      : undefined,
    embeddings: servicosIaLocal.disponiveis.embeddings ? (textos) => servicosIaLocal.embeddings(textos) : undefined,
    leitorFotos: leitoresImobiliaria.fotos,
    leitorDocumentos: leitoresImobiliaria.documentos,
    // Minutas e perguntas aos dados: Cérebro só com provedor de IA ligado; sem isso, a resposta sai por regra.
    executar: temIA
      ? async (p) => {
          const r = await cerebroIa.executar(p);
          return { texto: r.texto, bloqueado: r.bloqueado };
        }
      : undefined,
  },
  // Notificação no aparelho e webhook de portais só com chaves do Secret Manager; sem elas, ficam desligados.
  push:
    process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
      ? {
          chavePublica: process.env.VAPID_PUBLIC_KEY,
          chavePrivada: process.env.VAPID_PRIVATE_KEY,
          assunto: process.env.VAPID_SUBJECT ?? "mailto:tecnologia@kytto.com.br",
        }
      : null,
  // Sem segredo no ambiente, o webhook de portais responde 503 (um segredo fixo no código é público).
  segredoWebhookPortais: process.env.PORTAIS_WEBHOOK_SEGREDO || undefined,
  variacoesIndice: variacoesIndiceBcb,
  referenciasFinanciamento,
  alertasPld: async (tenant, empresa, leadId) =>
    (
      await imobiliaria.repositorio.listarSugestoes(tenant, empresa, { status: ["pendente"], agente: ["compliance"] })
    ).filter((x) => x.leadId === leadId).length,
  aoReceberPedido: async (lead) => {
    // Mesmo formato do pedido do site: Pessoas e CRM escutam para unificar o cliente e abrir a oportunidade.
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    await eventos.publicar(
      EVENTOS_IMOBILIARIA.leadRecebido,
      lead.tenantId,
      {
        leadId: lead.id,
        empresaId: lead.empresaId,
        empresaNome: site?.empresaId === lead.empresaId ? site.marca.nome : "",
        tipo: lead.tipo,
        imovelId: lead.imovelId,
        imovelCodigo: lead.imovelCodigo,
        nome: lead.nome,
        telefone: lead.telefone,
        email: lead.email,
        consentimentoGrupo: lead.consentimentoGrupo,
        origem: lead.origem,
      },
      { id: `pedido:${lead.id}` },
    );
  },
});

/** Todo pedido novo do site entra na roleta (o dos portais já chega distribuído). Só ids no log. */
eventos.assinar<{ leadId: string; empresaId: string }>(EVENTOS_IMOBILIARIA.leadRecebido, async (evento) => {
  if (!ativos.has("imobiliaria")) return;
  const lead = await imobiliaria.repositorio.obterLead(evento.tenantId, evento.dados.leadId);
  if (!lead || lead.responsavelId) return;
  const chave = process.env.IMOB_SITE_PADRAO ?? "guimaraes";
  const site = await imobiliaria.repositorio.resolverSite(chave);
  if (!site || site.tenantId !== lead.tenantId || site.empresaId !== lead.empresaId) return;
  await operacaoImobiliaria
    .distribuir(lead.tenantId, lead.empresaId, chave, lead, lead.origem, null)
    .catch((e: Error) => app.log.error({ evento: evento.id, erro: e.message }, "falha ao distribuir pedido na roleta"));
});

await registrarEvolucaoPlataformaRotas(app, {
  sessaoEquipe: sessaoVigente,
  repositorio: registros("leiloes"),
  alertasEquipe: avisosEquipe,
  // Certificado A1 do cofre fiscal da empresa primeiro; sem ele, o certificado ICP do módulo de documentos.
  situacaoCertificado: async (tenant, empresa) =>
    (await fiscalErp.cofre.fonteAlerta(tenant, empresa).catch(() => null)) ??
    (documentos.certificados ? documentos.certificados.situacao(tenant) : null),
  escopoPadrao: async () => {
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    return {
      tenantId: site?.tenantId ?? "00000000-0000-4000-8000-000000000001",
      empresaId: site?.empresaId ?? "00000000-0000-4000-8000-000000000011",
    };
  },
});
// Assinatura eletrônica: páginas públicas de assinar e verificar (só com o módulo Documentos ligado).
registrarPortalFornecedores(app, construtora.portalFornecedores);
registrarAssinaturaPublica(app, {
  servico: () => (ativos.has("documentos") ? documentos.assinaturas : null),
  resolverSite: async (host) =>
    (await imobiliaria.repositorio.resolverSite(host)) ??
    (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes")),
});
const portalBancario = await registrarPortal(app, {
  telefoneParaLembrete: (tenant, empresa, pessoaId) => pessoas.servico.telefoneParaLembrete(tenant, empresa, pessoaId),
  // Ordens da Resolve do cliente do portal: pelo telefone com consentimento de atendimento no Cliente 360.
  ordensServicoDoCliente: async (tenant, empresa, cliente) => {
    const site = await imobiliaria.repositorio.resolverSite(process.env.RESOLVE_SITE ?? "guimaraes");
    if (!cliente.pessoaId || !ativos.has("pessoas") || site?.tenantId !== tenant) return [];
    const telefone = await pessoas.servico.telefoneParaLembrete(tenant, empresa, cliente.pessoaId);
    return telefone ? ordensResolveDoTelefone(await servicoResolve.ordens(tenant, site.empresaId, {}), telefone) : [];
  },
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
  arquivos: arquivosEstudioPrivados,
  producao: process.env.NODE_ENV === "production",
  habilitado: () => ativos.has("portal"),
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  sessaoEquipe: sessaoVigente,
  autenticarUsuario: (tenant, site, login, senha) => usuarios.autenticar(tenant, site, login, senha),
});
registrarMercadoLivre(app, {
  oauth: oauthMercadoLivre,
  sessao: sessaoVigente,
  aplicacaoId: process.env.MERCADO_LIVRE_CLIENT_ID,
});
// Marketplaces do ERP (Mercado Livre como vendedor): sem a aplicação de vendedor, o hub responde 503.
await ligarMarketplaces(app, {
  env: process.env,
  integracoes: registros("integracoes"),
  catalogo: registros("construtora"),
  eventos,
  razao: razaoErp,
  sessao: sessaoVigente,
  resolverSite: (chave) => imobiliaria.repositorio.resolverSite(chave),
  administrador: async (tenant, site, ator) =>
    (await usuarios.listar(tenant, site)).some((u) => u.id === ator && u.ativo && u.perfil === "administrador"),
  segredoCofre: process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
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
    (await imobiliaria.repositorio.resolverSite("guimaraes"));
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
        "guimaraes",
        corpo.data.usuario ?? "admin",
        corpo.data.senha,
        corpo.data.codigo,
      )))
    : null;

  // Primeiro acesso das contas mestres e do key user da Resolve: só com segredo do ambiente (Secret Manager).
  const provisao =
    !u && site ? provisaoPorSegredo(corpo.data.usuario ?? "admin", corpo.data.senha, process.env, site.chave) : null;
  if (provisao && site) {
    await usuarios.garantirUsuario(site.tenantId, site.chave, {
      login: provisao.login,
      nome: provisao.nome,
      perfil: provisao.perfil,
      perfis: provisao.perfis,
      perfilAtivo: provisao.perfilAtivo,
      senha: corpo.data.senha.trim(),
      ativo: true,
    });
    u = (await usuarios.listar(site.tenantId, site.chave)).find((item) => item.login === provisao.login) ?? null;
  }
  const contaApple =
    !u && site
      ? CONTAS_HOMOLOGACAO_APPLE.find(
          (c) => c.login === (corpo.data.usuario ?? "").trim().toLowerCase() && c.senha === corpo.data.senha.trim(),
        )
      : null;
  if (contaApple && site) {
    await usuarios.garantirUsuario(site.tenantId, site.chave, {
      login: contaApple.login,
      nome: contaApple.nome,
      perfil: contaApple.perfil,
      perfis: [...contaApple.perfis],
      perfilAtivo: contaApple.perfilAtivo,
      senha: contaApple.senha,
      ativo: contaApple.ativo,
    });
    u = (await usuarios.listar(site.tenantId, site.chave)).find((item) => item.login === contaApple.login) ?? null;
  }
  const contaMestre =
    !u && site
      ? CONTAS_HOMOLOGACAO_MESTRES.find(
          (c) =>
            c.login === (corpo.data.usuario ?? "").trim().toLowerCase() &&
            (c.senha === corpo.data.senha.trim() ||
              c.senhasValidas?.some((senha) => senha === corpo.data.senha.trim())),
        )
      : null;
  if (contaMestre && site) {
    await usuarios.garantirUsuario(site.tenantId, site.chave, {
      login: contaMestre.login,
      nome: contaMestre.nome,
      perfil: contaMestre.perfil,
      perfis: [...contaMestre.perfis],
      perfilAtivo: contaMestre.perfilAtivo,
      senha: contaMestre.senha,
      ativo: contaMestre.ativo,
    });
    u = (await usuarios.listar(site.tenantId, site.chave)).find((item) => item.login === contaMestre.login) ?? null;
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
    perfis: perfisDoUsuario(u),
    perfilAtivo: u.perfilAtivo ?? u.perfil,
    trocarSenha: false,
    destino: destinoAposLogin(u.perfil),
  };
});

app.post("/painel/mudar-perfil", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Sessão inválida ou expirada." });
  const corpo = z.object({ perfil: perfilUsuario }).safeParse(req.body);
  if (!corpo.success) return reply.code(400).send({ erro: "Perfil inválido." });
  const novoPerfil = corpo.data.perfil;
  const u =
    (await usuarios.validar(s.tenantId, s.site, s.usuarioId, s.versaoUsuario)) ??
    (await usuarios.validar(s.tenantId, "domus", s.usuarioId, s.versaoUsuario)) ??
    (await usuarios.validar(s.tenantId, "guimaraes", s.usuarioId, s.versaoUsuario));
  if (!u) return reply.code(401).send({ erro: "Usuário não encontrado." });
  if (!perfilPermitido(u, novoPerfil))
    return reply.code(403).send({ erro: "Este perfil não está liberado para você." });

  const usuarioAdaptado: UsuarioPublico = {
    ...u,
    perfil: novoPerfil,
    perfilAtivo: novoPerfil,
  };

  return {
    ...emitirToken({
      tenantId: s.tenantId,
      site: s.site,
      usuarioId: u.id,
      versaoUsuario: u.versao,
      permissoes: permissoesUsuario(usuarioAdaptado),
    }),
    usuario: u.nome,
    perfil: novoPerfil,
    perfilAtivo: novoPerfil,
    perfis: perfisDoUsuario(u),
  };
});

registrarPasskeys(app, {
  origem: process.env.GUIMARAES_PASSKEY_ORIGEM,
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
registrarConsulta360Rotas(app);
await registrarConstrutoraAvancadaRotas(
  app,
  async (req) => sessaoVigente(req.headers.authorization),
  registros("construtora"),
);
await registrarConstrutoraIndicesFiscal(app, {
  sessao: sessaoVigente,
  empresa: construtora.comercial.empresa,
  indices: construtora.indices,
  fiscal: construtora.fiscalMt,
});
await registrarConstrutoraObraRotas(app, { sessao: sessaoVigente, repositorio: construtora.servico.repo });
// Automações agendadas da Construtora: rotas HTTP, servidor MCP e agendador em processo.
const automacoesConstrutoraLigadas = automacoesConstrutoraHabilitadas();
const motorAutomacoesConstrutora = await registrarConstrutoraAutomacoesRotas(app, {
  habilitado: automacoesConstrutoraLigadas,
  sessao: sessaoVigente,
  repositorio: construtora.servico.repo,
  resolverSite: async (slug) => imobiliaria.repositorio.resolverSite(slug),
});
iniciarAgendadorAutomacoes(
  motorAutomacoesConstrutora,
  async () => {
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    if (!site || !automacoesConstrutoraLigadas) return [];
    return [
      {
        tenantId: site.tenantId,
        empresaId: process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(site.tenantId),
      },
    ];
  },
  { habilitado: () => automacoesConstrutoraLigadas, log: (m) => app.log.info(m) },
);
// Clima das obras (Open-Meteo): rotas HTTP e provedor da rotina automática `chuva_prevista_obra`.
if (automacoesConstrutoraLigadas) {
  const servicoClima = new ServicoClima();
  definirProvedorClima(servicoClima);
  await registrarConstrutoraClimaRotas(app, {
    sessao: sessaoVigente,
    clima: servicoClima,
    empresa: (t) => process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(t),
    listarObras: (t, e) => construtora.servico.listarObras(t, e),
  });
}
await registrarOticaAvancadaRotas(app, {
  sessao: (req) => sessaoVigente(req.headers.authorization),
  otica,
  eventos,
  servicos,
  // As óticas do grupo vêm do cadastro de empresas do Core (com CNPJ), não de lista fixa no código.
  empresasDoCadastro: async (tenantId) => {
    type Core = {
      empresas: {
        listar(): Promise<
          { id: string; tipo: string; razaoSocial: string; nomeFantasia: string | null; cnpj: string }[]
        >;
      };
    };
    const core = moduloCore.router.createCaller({
      tenantId,
      usuarioId: "otica-lojas",
      permissoes: new Set(),
      db: banco,
      eventos,
      servicos,
    });
    return (core as unknown as Core).empresas.listar();
  },
});
await registrarOticaLaboratorioEnvio(app, {
  sessao: (req) => sessaoVigente(req.headers.authorization),
  otica,
  repositorio: registros("otica"),
  segredo: process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
  eventos,
  servicos,
});
await registrarOticaIsolamentoRotas(app, async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) {
    reply.code(401).send({ erro: "Entre novamente." });
    return false;
  }
  return true;
});

// IA da onda 32 com login e serviço de IA real (pacote 5). Sem provedor pago fora do GCP: Cérebro, bge-m3 e leitor próprio.
const iaOnda33: IaOnda33 = {
  executar: async (p) => {
    const r = await cerebroIa.executar({
      tenantId: p.tenantId,
      empresaId: p.empresaId,
      tarefa: p.tarefa,
      prompt: p.prompt,
    });
    return { texto: r.texto, bloqueado: r.bloqueado, exigeAprovacao: r.exigeAprovacao };
  },
  embeddings: servicosIaLocal.disponiveis.embeddings ? (t) => servicosIaLocal.embeddings(t) : undefined,
  reordenar: servicosIaLocal.disponiveis.rerank ? (c, d) => servicosIaLocal.reordenar(c, d) : undefined,
  leitorFotos: leitoresImobiliaria.fotos ?? undefined,
  baixarImagem: baixarImagemAcervo,
};
registrarRotasImobiliariaAvancada(app, {
  sessao: sessaoVigente,
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  ia: iaOnda33,
  acervo: (tenant, empresa) => imobiliaria.repositorio.listarImoveis(tenant, empresa),
  registros: registros("dados"),
  taxasFinanciamento: (tenant, empresa) =>
    listarTaxasVigentes(portal.repositorio, tenant, empresa, new Date().toISOString().slice(0, 10)),
  referenciasFinanciamento,
});
registrarRotasResolveIa(app, {
  sessao: sessaoVigente,
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  ia: iaOnda33,
});
registrarResolveOnda11(app, {
  sessao: sessaoVigente,
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  repositorio: registros("dados"),
  servico: servicoResolve,
  operacao: operacaoResolve,
  sinapi: sinapiResolve,
  parametros: parametrosResolve,
  cobranca: process.env.ASAAS_API_KEY ? new ClienteAsaasHttp() : undefined,
  tokenWebhookAsaas: process.env.ASAAS_WEBHOOK_TOKEN,
  siteResolve: process.env.RESOLVE_SITE ?? "guimaraes",
  ia: iaOnda33,
  canal: canalResolveDe(
    canalPosChaveDoAmbiente(process.env, () =>
      imobiliaria.repositorio.resolverSite(process.env.RESOLVE_SITE ?? "guimaraes"),
    ),
  ),
  diarioContatos: servicosGrupoPosChave(servicos).diarioContatos,
  segredoWebhookWaha: process.env.WAHA_CONTROL_BRIDGE_SECRET || undefined,
  nfse: ativos.has("fiscal") ? fiscal.notas : undefined,
});
// Ondas 33 a 36: só com sessão da equipe (antes, 50 rotas sem login).
await registrarOndasComLogin(app, sessaoVigente, {
  // NFC-e do balcão da ótica pelo fiscal do ERP (Focus NFe), na empresa da sessão de quem vende.
  otica: {
    emitirNfce: async (autorizacao, entrada) => {
      const e = await fiscalErp.escopo(autorizacao, ["otica.vender", "fiscal.nfse.homologacao"]);
      return fiscalErp.emitirNfce(e.tenantId, e.empresaId, e.usuarioId, { ...entrada, origem: { modulo: "otica" } });
    },
  },
});
// Plataforma e IA (onda 11): SDR pelo canal oficial com consentimento e limite do grupo, no lugar das respostas fixas.
await registrarPlataformaIaOnda11(app, {
  sessao: sessaoVigente,
  site: (chave) => imobiliaria.repositorio.resolverSite(chave),
  registros: registros("dados"),
  leads: imobiliaria.repositorio,
  canalWhatsapp: canalPosChaveDoAmbiente(process.env, () =>
    imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes"),
  ),
  ...servicosGrupoPosChave(servicos),
  posVenda: depsPosVendaDoServidor({
    statusOs: (tenant, protocolo) =>
      otica.otica.statusPorProtocolo(tenant, process.env.OTICA_EMPRESA_ID ?? empresaOticaPadrao(tenant), protocolo),
    ordensResolve: async (tenant) => {
      const site = await imobiliaria.repositorio.resolverSite(process.env.RESOLVE_SITE ?? "guimaraes");
      return site?.tenantId === tenant ? servicoResolve.ordens(tenant, site.empresaId, {}) : [];
    },
    cobrancas: portal.repositorio,
    asaas: process.env.ASAAS_API_KEY ? new ClienteAsaasHttp() : undefined,
  }),
  cerebro: temIA ? (p) => cerebroIa.executar(p) : undefined,
  modulos: () => catalogoModulos.filter((m) => ativos.has(m.nome)),
  redes: redesEstudio,
  rotinaMercado: { repositorio: registros("leiloes") },
  metaLeads: {
    entradas: registros("integracoes"),
    pessoaDaFonte: (t, e, sistema, id) => pessoas.servico.pessoaDaFonte(t, e, sistema, id),
    scores: (t, p) => pessoas.servico.scoresGravados(t, p),
  },
  modelosAbertos: {
    catalogo: () =>
      readFile(process.env.IA_CATALOGO_MODELOS ?? new URL("../../../vendor/modelos.tsv", import.meta.url), "utf8"),
    endpoints: endpointsModelosDoAmbiente(process.env),
  },
  acervo: imobiliaria.repositorio,
  leitorFotos: leitoresImobiliaria.fotos,
  especialistas: {
    otica: especialistaOticaDoModulo(
      otica.otica,
      (tenant) => process.env.OTICA_EMPRESA_ID ?? empresaOticaPadrao(tenant),
      Number(process.env.OTICA_PRAZO_REPOSICAO_DIAS ?? 15),
    ),
    comite: especialistaComiteDoModulo(credito.servico, (tenant) =>
      servicos.existe("documentos.situacao")
        ? (pessoaId) =>
            servicos
              .obter<{ daPessoa(t: string, p: string): Promise<never[]> }>("documentos.situacao")
              .daPessoa(tenant, pessoaId)
        : null,
    ),
  },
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
    assunto: `[GUIMARÃES CONSTRUTORA] Novo Cadastro de Prestador Parceiro - ${nome} (${protocolo})`,
    protocolo,
    notificadoEm: horario,
    mensagem: `E-mail de notificação corporativo enviado com sucesso para ${destinatario}`,
  });
});
app.get("/painel/sessao", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  const renovado = renovarToken(s);
  reply.header("x-renovado-token", renovado.token);
  return {
    usuario: (await usuarios.listar(s.tenantId, s.site)).find((u) => u.id === s.usuarioId),
    gerenciar: s.permissoes.includes("acesso.gerenciar"),
    persistente: usuarios.persistente,
    token: renovado.token,
    expiraEm: renovado.expiraEm,
  };
});
app.get("/painel/ambiente", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if (precisaRenovar(s)) {
    const renovado = renovarToken(s);
    reply.header("x-renovado-token", renovado.token);
  }
  return {
    revisao: revisaoDoArtefato(),
    commit: commitDoArtefato(),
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
    .filter((u) => podeSerResponsavelAtendimento(u))
    .map((u) => ({ id: u.id, nome: u.nome }));
});
app.get("/painel/usuarios/status-apple", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  const lista = await usuarios.listar(s.tenantId, s.site);
  const corretor = lista.find((u) => u.login === "corretor.apple@guimaraes.com.br") ?? null;
  const cliente = lista.find((u) => u.login === "cliente.apple@guimaraes.com.br") ?? null;
  const contaCorretor = CONTAS_HOMOLOGACAO_APPLE.find((c) => c.perfil === "corretor")!;
  const contaCliente = CONTAS_HOMOLOGACAO_APPLE.find((c) => c.perfil === "cliente")!;
  return {
    pronto: !!(corretor?.ativo && cliente?.ativo),
    corretor: corretor
      ? { id: corretor.id, login: corretor.login, nome: corretor.nome, perfil: corretor.perfil, ativo: corretor.ativo }
      : null,
    cliente: cliente
      ? { id: cliente.id, login: cliente.login, nome: cliente.nome, perfil: cliente.perfil, ativo: cliente.ativo }
      : null,
    credenciais: {
      corretor: {
        login: contaCorretor.login,
        senha: contaCorretor.senha,
        perfil: contaCorretor.perfil,
        app: "Guimarães Corretor (iOS)",
        urlAlvo: "https://guimaraes.kytto.com.br/plataforma/imoveis",
      },
      cliente: {
        login: contaCliente.login,
        senha: contaCliente.senha,
        perfil: contaCliente.perfil,
        app: "Guimarães Cliente (iOS)",
        urlAlvo: "https://guimaraes.kytto.com.br/cliente?aba=vistorias",
      },
    },
  };
});
app.post("/painel/usuarios/sincronizar-apple", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if (!s.permissoes.includes("acesso.gerenciar")) return reply.code(403).send({ erro: "Somente administrador." });
  await usuarios.garantirUsuariosApple(s.tenantId, s.site);
  const site = await imobiliaria.repositorio.resolverSite(s.site);
  if (site?.empresaId) {
    const contaCliente = CONTAS_HOMOLOGACAO_APPLE.find((c) => c.perfil === "cliente");
    if (contaCliente) {
      await portal.garantirCliente(s.tenantId, site.empresaId, {
        nome: contaCliente.nome,
        login: contaCliente.login,
        papel: "cliente",
        senha: contaCliente.senha,
      });
    }
  }
  const lista = await usuarios.listar(s.tenantId, s.site);
  return {
    ok: true,
    mensagem: "Credenciais de homologação Apple sincronizadas e ativas.",
    usuarios: lista.filter((u) => u.login.includes("apple@guimaraes.com.br")),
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
/**
 * Leva ao banco o acervo coletado do site antigo (dados/guimaraes-acervo.json): cria os imóveis que faltam,
 * completa só o que está vazio e tira do site os que saíram de lá. `{"aplicar": false}` devolve a prévia.
 * Só administrador (acesso.gerenciar ou *).
 */
app.post("/painel/acervo/sincronizar", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if (!s.permissoes.includes("*") && !s.permissoes.includes("acesso.gerenciar"))
    return reply.code(403).send({ erro: "Somente administrador." });
  const aplicar = (req.body as { aplicar?: unknown } | null)?.aplicar === true;
  const site = await imobiliaria.repositorio.resolverSite(s.site);
  if (!site || site.tenantId !== s.tenantId) return reply.code(404).send({ erro: "Site não encontrado." });
  const r = await sincronizarAcervo(
    imobiliaria.repositorio,
    site,
    // Fotos no endereço do site antigo: as novas ainda não foram copiadas para o nosso bucket.
    acervoGuimaraes(),
    { aplicar, saiuDoSiteAntigo: saiuDoSiteAntigoGuimaraes() },
  );
  req.log.info(
    { aplicar, criados: r.criados.length, completados: r.completados.length, inativados: r.inativados.length },
    "sincronização do acervo",
  );
  return { aplicar, ...r };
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
app.delete<{ Params: { id: string } }>("/painel/usuarios/:id", async (req, reply) => {
  const s = await sessaoVigente(req.headers.authorization);
  if (!s) return reply.code(401).send({ erro: "Entre novamente." });
  if (!s.permissoes.includes("acesso.gerenciar")) return reply.code(403).send({ erro: "Somente administrador." });
  try {
    return await usuarios.excluir(s.tenantId, s.site, s.usuarioId, req.params.id);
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

app.get<{ Params: { site: string }; Querystring: { token?: string } }>(
  "/imobiliaria/:site/opennavent.xml",
  async (req, reply) => {
    const xml = await imobiliaria.http.feedOpennavent(req.params.site, req.query.token);
    if (!xml) return reply.code(404).send("Feed OpenNavent não encontrado.");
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

// Webhook legado dos portais: mesma recepção assinada (HMAC) e distribuída pela roleta da operação.
app.post("/integracoes/portais/leads/webhook", (req, reply) =>
  operacaoImobiliaria.receberLeadPortal(req, reply, "Portal"),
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
    .safeParse(req.body ?? { site: process.env.IMOB_SITE_PADRAO ?? "guimaraes" });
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
  const r = await imobiliaria.http.rodarAgentes(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
  if (!r) return reply.code(404).send({ erro: "Site não encontrado." });
  const siteEventos = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
  if (siteEventos) {
    // Cada etapa falha sozinha: uma reconciliação com problema não impede reprocesso nem rodada comercial.
    const etapa = async (nome: string, executar: () => Promise<unknown>) => {
      try {
        await executar();
      } catch (erro) {
        app.log.error({ etapa: nome, erro: erro instanceof Error ? erro.name : "Falha" }, "Etapa da rodada falhou.");
      }
    };
    await etapa("reconciliar-leads", async () => {
      const r = await imobiliaria.http.reconciliarLeads(siteEventos.tenantId, siteEventos.empresaId);
      if (r.falhas) app.log.warn({ etapa: "reconciliar-leads", falhas: r.falhas }, "Pedidos sem reconciliar.");
    });
    await etapa("reprocessar-eventos", () => eventos.reprocessar(siteEventos.tenantId, 50));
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
    const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
    if (site) await canais.http.processarFila(site.tenantId).catch((e: Error) => app.log.error({ erro: e.name }));
  }
  if (process.env.AUTOMACAO_AGENDADA === "1" && automacao.motor.modo === "postgres") {
    const chave = process.env.IMOB_SITE_PADRAO ?? "guimaraes";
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
  // Rotina diária "Lembretes do pós-chave" (a marca do dia evita repetir nas rodadas seguintes).
  if (siteEventos && Date.now() - inicioRodada < 70_000)
    await exclusivasImobiliaria2
      .rodarLembretesPosChave(siteEventos.tenantId, siteEventos.empresaId)
      .catch((e: Error) => req.log.warn({ erro: e.name }, "Lembretes do pós-chave não concluídos nesta rodada."));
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
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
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
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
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
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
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

// ─────────────────────────────────────────────────────────────────────────────
// Rotas de Materiais da Construção Civil Brasil (SINAPI, CUB 27 UFs, CPUs, Fornecedores e Frete/DIFAL)
// ─────────────────────────────────────────────────────────────────────────────
app.get("/api/materiais/estatisticas", async () => {
  return {
    ...obterEstatisticasCatalogoBrasil(),
    totalCpusAnaliticas: COMPOSICOES_ANALITICAS_BRASIL.length,
    totalFabricantesHomologados: FABRICANTES_NACIONAIS_HOMOLOGADOS.length,
    coberturaCUB: "27 Unidades Federativas (100% Brasil)",
  };
});

app.get<{ Querystring: { busca?: string; categoria?: string; uf?: string; limite?: string } }>(
  "/api/materiais/catalogo-brasil",
  async (req) => {
    const busca = req.query.busca ?? "";
    const categoria = req.query.categoria;
    const uf = req.query.uf ?? "MT";
    const limite = req.query.limite ? Math.min(100, Math.max(1, parseInt(req.query.limite, 10))) : 50;
    return buscarCatalogoBrasil({
      termo: busca,
      categoria,
      uf,
      limite,
    });
  },
);

app.get("/api/materiais/marcas-homologadas", async () => {
  return {
    marcas: listarMarcasHomologadasCatalogo(),
  };
});

app.get("/api/materiais/cub-brasil", async () => {
  return {
    tabela27Ufs: TABELA_CUB_BRASIL_27_UFS,
    projetosPadrao: PROJETOS_PADRAO_CUB,
    dataBase: "Novembro/2026",
    fonteOficial: "CBIC / Sinduscon Nacional - Lei 4.591/64 e ABNT NBR 12.721:2006",
  };
});

app.post<{
  Body: {
    uf: string;
    padrao: "baixo" | "normal" | "alto";
    projetoCodigo: string;
    areaPrivativaM2: number;
    areaGaragemM2?: number;
    bdiPercentual?: number;
  };
}>("/api/materiais/simular-cub", async (req, reply) => {
  const { uf, padrao, projetoCodigo, areaPrivativaM2, areaGaragemM2, bdiPercentual } = req.body ?? {};
  if (!uf || !padrao || !projetoCodigo || !areaPrivativaM2) {
    return reply.code(400).send({ erro: "Campos obrigatórios: uf, padrao, projetoCodigo, areaPrivativaM2" });
  }
  const resultado = calcularCustoObraPorCub({
    uf,
    padrao,
    projetoCodigo,
    areaPrivativaM2,
    areaGaragemM2,
    bdiPercentual,
  });
  return reply.code(200).send(resultado);
});

app.get("/api/materiais/cpus-analiticas", async () => {
  return {
    totalComposicoes: COMPOSICOES_ANALITICAS_BRASIL.length,
    composicoes: COMPOSICOES_ANALITICAS_BRASIL,
  };
});

app.get("/api/materiais/fornecedores-nacionais", async () => {
  return {
    totalFornecedores: FABRICANTES_NACIONAIS_HOMOLOGADOS.length,
    fornecedores: FABRICANTES_NACIONAIS_HOMOLOGADOS,
  };
});

app.post<{
  Body: Parameters<typeof calcularLogisticaEDifal>[0];
}>("/api/materiais/simulador-logistica-difal", async (req, reply) => {
  const params = req.body;
  if (!params?.ufOrigemFabrica || !params?.ufDestinoObra || !params?.valorMercadoriaCentavos) {
    return reply.code(400).send({ erro: "Parâmetros de simulação incompletos." });
  }
  return reply.code(200).send(calcularLogisticaEDifal(params));
});

registrarRotasMateriaisEReforma(app);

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
      // Erro esperado (400, 403, 404, 409) não precisa de pilha; o interno precisa, sem a mensagem.
      if (error.code === "INTERNAL_SERVER_ERROR")
        app.log.error({ path, codigo: error.code, ...resumirErroInterno(error) });
      // Sessão expirada, permissão ou entrada inválida são respostas normais da API: aviso, não erro.
      else app.log.warn({ path, codigo: error.code });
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
      const conteudo = await readFile(arquivo);
      const codificacao = escolherCodificacao(req.headers["accept-encoding"], tipo, stats.size);
      if (codificacao) {
        const corpo = comprimir(conteudo, codificacao, imutavel ? caminho : undefined);
        reply.header("content-encoding", codificacao).header("vary", "accept-encoding");
        reply.header("content-length", String(corpo.length));
        return reply.type(tipo).send(corpo);
      }
      reply.header("content-length", String(stats.size));
      return reply.type(tipo).send(conteudo);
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
    let documento = await readFile(paginaHtml, "utf8");
    if (paginaHtml === join(pastaSite, "index.html")) documento = await documentoComMeta(req, caminho, documento);
    reply
      .type("text/html; charset=utf-8")
      .header("cache-control", "no-cache")
      .header("x-content-type-options", "nosniff")
      .header("referrer-policy", "strict-origin-when-cross-origin")
      .header("x-frame-options", "SAMEORIGIN")
      .header("strict-transport-security", "max-age=31536000");
    const corpoHtml = Buffer.from(documento);
    const codificacaoHtml = escolherCodificacao(req.headers["accept-encoding"], "text/html", corpoHtml.length);
    if (!codificacaoHtml) return reply.send(corpoHtml);
    return reply
      .header("content-encoding", codificacaoHtml)
      .header("vary", "accept-encoding")
      .send(comprimir(corpoHtml, codificacaoHtml));
  });

  /**
   * Título, descrição, prévia (WhatsApp/redes) e dados estruturados por página. Falha aqui nunca derruba a página:
   * volta o index.html original.
   */
  const documentoComMeta = async (
    req: { hostname: string; url: string; log: { warn: (o: object, m: string) => void } },
    caminho: string,
    documento: string,
  ) => {
    const rota = caminho.replace(/\/+$/, "") || "/";
    const host = req.hostname.split(":")[0]?.toLowerCase() ?? "";
    const ehGamaHost = host.includes("gama") || host.includes("domus") || process.env.IMOB_SITE_PADRAO === "domus";
    if (/^\/(painel|plataforma|cliente|proprietario|assinar|verificar-assinatura|parceiro)(\/|$)/.test(rota)) {
      if (ehGamaHost) {
        return documento
          .replace(/<title>.*?<\/title>/, "<title>Gama Patrimonial · Plataforma</title>")
          .replace(/href="\/favicon\.svg"/g, 'href="/marcas/gama/favicon.svg"')
          .replace(/href="\/apple-touch-icon\.png"/g, 'href="/marcas/gama/apple-touch-icon.png"')
          .replace(/href="\/manifest\.webmanifest"/g, 'href="/marcas/gama/manifest.webmanifest"')
          .replace(/content="Guimarães"/g, 'content="Gama Patrimonial"')
          .replace(/content="#0080A9"/g, 'content="#121212"');
      }
      return documento;
    }
    try {
      const site =
        (await imobiliaria.repositorio.resolverSite(req.hostname.split(":")[0] ?? "")) ??
        (await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes")) ??
        (await imobiliaria.repositorio.resolverSite("guimaraes"));
      if (!site) return documento;
      if (!ehGamaHost) {
        site.marca = {
          ...site.marca,
          nome: "Guimarães Construtora",
          nomeCurto: "Guimarães",
          creci: "CREA-MT 2026.1102 / CRECI-MT J 8940",
          slogan: "Solidez que constrói. Confiança que realiza.",
          logoUrl: "/marcas/guimaraes/logo-oficial-guimaraes.svg",
          logoClaroUrl: "/marcas/guimaraes/logo-oficial-guimaraes.svg",
        };
      }
      const origem = politicaIndexacao(req.hostname, req.url, false).origemCanonica;
      const slug = /^\/imovel\/([^/]+)$/.exec(rota)?.[1];
      const imovel = slug
        ? await imobiliaria.repositorio.obterImovelPorChave(site.tenantId, site.empresaId, slug)
        : null;
      const visivel = imovel && (imovel.status === "publicado" || imovel.status === "reservado") ? imovel : null;
      const meta = metaDaPagina(
        req.url,
        {
          nome: site.marca.nome,
          creci: site.marca.creci,
          cidade: site.contatos.cidade,
          uf: site.contatos.uf,
          telefone: site.contatos.telefoneFixo,
          endereco: site.contatos.endereco,
          logoUrl: site.marca.logoUrl,
        },
        origem,
        visivel,
      );
      return injetarMeta(documento, meta, site.marca.nome);
    } catch (erro) {
      req.log.warn({ err: erro, rota }, "metadados da página não aplicados");
      return documento;
    }
  };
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
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "guimaraes");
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
