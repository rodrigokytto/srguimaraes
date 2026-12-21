import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type ContextoPlataforma,
  definirModulo,
  type FerramentaAgente,
  NOME_SERVICO_ASSINATURA_CONTRATOS,
  procedimentoComPermissao,
  router,
  type ServicoAssinaturaContratos,
  type SituacaoSeloIcp,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { AgendaGoogleGrupoService, businessAgendaSchema, statusCompromissoSchema } from "./agenda-google-grupo.ts";
import { AgenteCompradorAutonomo, entradaCotacaoAutonoma } from "./agente-comprador-autonomo.ts";
import { AnalisadorPropostasIa, propostaIngerirSchema } from "./analisador-propostas-ia.ts";
import { analisarDemandaComIaGcp, entradaAnaliseDemandaIa } from "./analise-demanda-ia.ts";
import { ArmazenamentoSeguroArquivos, CATEGORIAS_COPIA_SEGURA } from "./armazenamento-seguro-dados.ts";
import { AuditorJuridicoContratos, entradaAuditarContrato } from "./auditor-juridico-contratos.ts";
import { AvaliadorFornecedores } from "./avaliador-fornecedores.ts";
import {
  gerarArquivoIfcMultiPavimentos,
  processarArquivoIfcTexto,
  TABELA_DEPARA_IFC_SINAPI_MT,
} from "./bim-ifc-integrador.ts";
import { complementoCotacao, criarCadernoCotacoes, revisaoCotacao } from "./caderno-cotacoes.ts";
import {
  lerConfiguracaoCarimboTempo,
  solicitarCarimboTempo,
  verificarCarimboTempoEAssinatura,
} from "./carimbo-tempo-icp.ts";
import type { ItemCatalogoMt } from "./catalogo-mt.ts";
import { buscarCatalogoMateriais, obterEstatisticasCatalogo, obterItemCatalogo } from "./catalogo-mt.ts";
import {
  buscarCatalogoBrasil,
  listarMarcasHomologadasCatalogo,
  obterEstatisticasCatalogoBrasil,
  obterItemCatalogoBrasil,
} from "./catalogo-nacional.ts";
import {
  businessAprovacaoSchema,
  CentralAprovacoesService,
  statusAprovacaoSchema,
  urgenciaAprovacaoSchema,
} from "./central-aprovacoes.ts";
import {
  criarComparacaoVersoes,
  entradaAprovacaoVersoes,
  entradaComparacaoVersoes,
} from "./comparacao-versoes-propostas.ts";
import { CompradorSemiAutonomoNacional, entradaCotacaoSemiAutonoma } from "./comprador-semi-autonomo.ts";
import {
  cotarLoteMateriaisMultiLocais,
  cotarMultiLocaisSchema,
  listarCidadesAtendidasMT,
  listarLocaisCotacao,
  obterEstatisticasLocaisCotacao,
  obterInfoDistanciaLocalidade,
  simularCestaObrasParaLocalidade,
  simularCestaPadraoObrasTangara,
} from "./cotador-precos-multi-locais.ts";
import {
  aprovacaoDecisaoRegional,
  criarDecisaoPropostasRegionais,
  criteriosDecisaoRegional,
  type ModeloDecisaoRegional,
} from "./decisao-propostas-regionais.ts";
import { diagnosticarGcp } from "./diagnostico-gcp.ts";
import {
  type DadosDossieExecutivo,
  extrairRequisicaoPorVozOuTextoIa,
  gerarDossieExecutivoHtml,
  gerarMensagemWhatsAppDossie,
  obterCurvaSObrasGuimaraes,
} from "./dossie-executivo-compras.ts";
import {
  ItemEstoqueSchema,
  processarEntradaNfeAlmoxarifado,
  processarSaidaMaterialAlmoxarifado,
  verificarAlertasRessuprimento,
} from "./estoque-almoxarifado-obra.ts";
import { carregarExemplo } from "./exemplo.ts";
import { criarSeletorCorrespondenciaIa, extrairProjetoComIa } from "./extracao-projeto-ia.ts";
import { criarFornecedoresRegionais, entradaFornecedorRegional } from "./fornecedores-regionais.ts";
import {
  entradaGerarMinuta,
  GeradorMinutasContratos,
  STATUS_CICLO_MINUTA,
  TIPOS_MINUTA,
  UNIDADES_MINUTA,
} from "./gerador-minutas-contratos.ts";
import { ServicoGestaoFinanceiraMedicoes } from "./gestao-financeira-medicoes-cnd.ts";
import { criarHabilitacaoCompras, entradaHabilitacaoCompras } from "./habilitacao-compras.ts";
import { ServicoIndicesConstrucao } from "./indices-construcao.ts";
import {
  CANAIS_MARKETPLACE_INTEGRADOS,
  EMPRESAS_REGIONAIS_TANGARA_MT,
  RepositorioCotacoesRfq,
  rfqCriarSchema,
  TODOS_FORNECEDORES_CATALOGO,
} from "./integracao-marketplaces-regionais.ts";
import { ServicoIntegracoesConstrutora } from "./integracoes-canteiro.ts";
import {
  CATALOGO_EXPANDIDO_LLMS,
  configurarRepositorioComprasMcpLlm,
  emitirOrdemCompraRealComPersistencia,
  executarBenchmarkingLlmReal,
  executarFerramentaMcpReal,
  FERRAMENTAS_MCP_DISPONIVEIS,
  gerarPayloadPixCopiaECola,
  SERVIDORES_MCP_CONECTADOS,
} from "./integracoes-compras-mcp-llm.ts";
import { construirInteligencia, type MercadoConstrutora } from "./inteligencia.ts";
import { inteligenciaCompras, promptCompras } from "./inteligencia-compras.ts";
import {
  calcularDifalMt,
  consultarEstoqueAlmoxarifadoUltra,
  entradaCalculoDifalSchema,
  entradaConsultaEstoqueUltraSchema,
  entradaValidarNfeSchema,
  POLOS_REGIONAIS_MT,
  validarChaveNfeSefazMt,
} from "./inteligencia-fiscal-logistica-mt.ts";
import {
  aplicarPadraoGlobalObra,
  atualizarMarcaModeloItemProjeto,
  configurarRepositorioKyttoIaDetalhamento,
  cotarProjetoEm34LocaisAsync,
  executarComOrcamentoBase,
  executarDetalhamentoCotacaoKyttoIa,
  gerarRequisicoesComprasDeProjetoKyttoIa,
  listarProjetosDetalhamentoAsync,
  obterProjetoDetalhamentoAsync,
  PROJETOS_PREDEFINIDOS_KYTTO_IA,
  salvarProjetoDetalhamentoAsync,
} from "./kytto-ia-detalhamento-cotacao.ts";
import {
  definirSeletorCorrespondenciaIa,
  executarDetalhamentoQuantitativosReais,
  lerQuantitativosDeTabela,
  sugerirCorrespondenciasIa,
} from "./kytto-ia-quantitativos-reais.ts";

import { AtividadeRitmicaSchema, calcularLinhaBalanco, UnidadeRepeticaoSchema } from "./linha-balanco.ts";
import { entradaGerarListaTipologia, RepositorioListaMateriais } from "./lista-materiais.ts";
import { criarMonitoramentosLojas, type MonitoramentoLoja, monitoramentosLojas } from "./monitoramentos-lojas.ts";
import { entradaViabilidadeFinanceira, MotorViabilidadeFinanceira } from "./motor-viabilidade-financeira.ts";
import { OrquestradorLlmMultimodal } from "./orquestrador-llm-multimodal.ts";
import {
  type ConsultaMercadoImoveis,
  PADROES_ORCAMENTO,
  ServicoPadroesOrcamento,
  visaoTabelaPadroes,
} from "./padroes-mercado.ts";
import { gerarPdfComparacaoVersoes } from "./pdf-comparacao-versoes.ts";
import { RepositorioPedidosCompra, STATUS_PEDIDO_COMPRA } from "./pedidos-compra.ts";
import { criarProjetoVideoSchema, PipelineVideosEngenharia } from "./pipeline-videos-engenharia.ts";
import {
  type ConfigPortalFornecedores,
  criarPortalFornecedores,
  entradaCorrecaoFornecedor,
  entradaSolicitacaoRegional,
  filtrosHistoricoFornecedor,
} from "./portal-fornecedores.ts";
import {
  entradaCustoProjeto,
  entradaDocumentoProjeto,
  entradaProjetoPrivado,
  entradaVinculoTerreno,
  ProjetosPrivados,
  type TerrenoProjeto,
  visaoProjeto,
} from "./projetos-privados.ts";
import { calcularHashSha256Canonico, normalizarTenantUuid } from "./repositorio-helper.ts";
import {
  entradaCriarRequisicao,
  RepositorioRequisicoesCompra,
  STATUS_REQUISICAO_COMPRA,
} from "./requisicoes-compra.ts";
import { ServicoConstrutora } from "./servico.ts";
import { entradaAssinarAvancada, ServicoAssinaturaAvancada } from "./servico-assinatura-avancada.ts";
import { ServicosGcpIntegrados } from "./servicos-gcp-integrados.ts";
import type { RepositorioSinapi } from "./sinapi.ts";
import { ServicoSincronizacaoEventosInternos } from "./sincronizacao-eventos-internos.ts";
import {
  type ColetaFonteSuprimentos,
  compararSuprimentos,
  entradaCompararSuprimentos,
  type FonteSuprimentos,
  resultadoFonteSuprimentos,
} from "./suprimentos.ts";
import { ServicoSuprimentosFiscaisMt } from "./suprimentos-fiscais-mt.ts";
import {
  configurarRepositorioTakeoffLeilao,
  emitirPedidoVencedorLeilaoReverso,
  executarRodadaLeilaoReversoReal,
  executarTakeoffProjetoEngenharia,
  executarValidacaoThreeWayMatchReal,
  gerarRequisicaoDeProjetoTakeoff,
  listarProjetosTakeoffAsync,
  listarRecebimentosCanteiroAsync,
  listarSessoesLeilaoReversoAsync,
  processarUploadArquivoTakeoffReal,
} from "./takeoff-leilao-recebimento.ts";
import {
  CLIMAS,
  compraEntrada,
  condicoesEntrada,
  data,
  diarioEntrada,
  documentoEntrada,
  ErroConstrutora,
  inccEntrada,
  medicaoEntrada,
  mes,
  motivo,
  obraEntrada,
  progressoEntrada,
  propostaEntrada,
  rascunhoEntrada,
  STATUS_OBRA,
  TIPOS_DOCUMENTO,
  TIPOS_OBRA,
  tarefaEntrada,
  UFS,
  uf,
  unidadeEntrada,
} from "./tipos.ts";
import { entradaViabilidade, simularViabilidade } from "./viabilidade.ts";
import {
  entradaGerarDesafioWebAuthn,
  entradaVerificarWebAuthn,
  ServicoWebAuthnBiometria,
} from "./webauthn-biometria.ts";

/** Aceita só códigos SINAPI numéricos (a IA às vezes devolve fórmulas ou texto). */
export function codigoSinapiValido(codigo: string | undefined | null): string {
  const c = String(codigo ?? "").trim();
  return /^\d{3,7}$/.test(c) ? c : "";
}

/** Assinatura e biometria só valem para a pessoa logada: sem usuário na sessão, a ação é recusada. */
function usuarioDaSessao(ctx: { usuarioId?: string | null }): string {
  if (!ctx.usuarioId) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Entre com seu usuário para assinar ou usar a chave de acesso.",
    });
  }
  return ctx.usuarioId;
}

export * from "./agenda-google-grupo.ts";
export * from "./agente-comprador-autonomo.ts";
export * from "./analisador-propostas-ia.ts";
export * from "./armazenamento-seguro-dados.ts";
export * from "./auditor-juridico-contratos.ts";
export * from "./avaliador-fornecedores.ts";
export { lerConfiguracaoCarimboTempo, solicitarCarimboTempo } from "./carimbo-tempo-icp.ts";
export * from "./catalogo-nacional.ts";
export * from "./central-aprovacoes.ts";
export * from "./composicoes-guimaraes.ts";
export * from "./comprador-semi-autonomo.ts";
export { calcularCpm, ErroCronograma } from "./cpm.ts";
export { calcularEvm, curvaS } from "./evm.ts";
export {
  calcularBdi,
  corrigirIncc,
  prestacaoPrice,
  simularFinanciamento,
  taxaMensalEquivalente,
} from "./financeiro.ts";
export type { ColetaFonteSuprimentos, FonteSuprimentos } from "./fontes-suprimentos.ts";
export * from "./gerador-minutas-contratos.ts";
export {
  calcularReajusteIndice,
  coletarSerieSgs,
  type EntradaCargaIndice,
  type IndiceConstrucao,
  type LeituraIndice,
  ROTULOS_INDICES,
  SERIES_SGS,
  ServicoIndicesConstrucao,
} from "./indices-construcao.ts";
export * from "./integracao-marketplaces-regionais.ts";
export * from "./integracoes-canteiro.ts";
export * from "./kytto-ia-detalhamento-cotacao.ts";
export * from "./lista-materiais.ts";
export { calcularCurvaAbc as calcularCurvaAbcListaMateriais } from "./lista-materiais.ts";
export * from "./motor-viabilidade-financeira.ts";
export * from "./pedidos-compra.ts";
export * from "./requisicoes-compra.ts";
export { BDI_PADRAO, ServicoConstrutora, simularCondicoes, visaoCronograma } from "./servico.ts";
export * from "./servico-assinatura-avancada.ts";
export { lerTabelaSinapi, type RepositorioSinapi, SinapiMemoria, SinapiPostgres } from "./sinapi.ts";
export * from "./sincronizacao-eventos-internos.ts";
export {
  type EntradaAliquota,
  type EntradaCertidao,
  ErroArquivoCertidao,
  ServicoSuprimentosFiscaisMt,
} from "./suprimentos-fiscais-mt.ts";
export * from "./tipos.ts";

export const PERMISSOES_CONSTRUTORA = [
  "construtora.ler",
  "construtora.orcar",
  "construtora.planejar",
  "construtora.diario",
  "construtora.medir",
  "construtora.aprovar_medicao",
  "construtora.vender",
  "construtora.administrar",
] as const;

/** Eventos levam só ids, números e valores da obra — nenhum dado de cliente ou comprador. */
export const EVENTOS_CONSTRUTORA = [
  "construtora.obra.status_alterado",
  "construtora.obra.salva",
  "construtora.unidade.salva",
  "construtora.orcamento.aprovado",
  "construtora.medicao.aprovada",
  "construtora.medicao.paga",
  "construtora.custo.lancado",
  "construtora.venda.fechada",
  "construtora.compras.requisicao_criada",
  "construtora.compras.requisicao_atualizada",
  "construtora.compras.rfq_disparada",
  "construtora.compras.proposta_analisada",
  "construtora.compras.proposta_adjudicada",
  "construtora.compras.pedido_emitido",
  "construtora.compras.pedido_atualizado",
  "construtora.contratos.minuta_gerada",
  "construtora.sincronizacao.evento_processado",
  "construtora.armazenamento.copia_segura_armazenada",
] as const;

/** Empresa construtora padrão do tenant quando a instalação não informa CONSTRUTORA_EMPRESA_ID. */
export function empresaConstrutoraPadrao(tenant: string): string {
  const h = createHash("sha256").update(`construtora:${tenant}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const tem = (ctx: ContextoPlataforma, permissao: string) => ctx.permissoes.has(permissao) || ctx.permissoes.has("*");
function exigir(ctx: ContextoPlataforma, permissao: string) {
  if (!tem(ctx, permissao)) throw new TRPCError({ code: "FORBIDDEN", message: `Permissão necessária: ${permissao}` });
}
async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (e instanceof ErroConstrutora) throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
    throw e;
  }
}

export interface ConfigConstrutora {
  compararPropostasIa?: ModeloDecisaoRegional;
  compararVersoesPropostasIa?: ModeloDecisaoRegional;
  extrairPropostaIa?: import("./evidencias-propostas.ts").ExtratorProposta;
  portalFornecedores?: Omit<ConfigPortalFornecedores, "repo" | "empresa" | "agora">;
  analisarCompras?: (
    tenant: string,
    empresa: string,
    prompt: string,
  ) => Promise<{ texto: string; provedorId: string; modeloId: string; bloqueado?: boolean }>;
  lojasDisponiveis?: { mercadolivre: boolean; hiperliga: boolean };
  coletarFonteSuprimentos?: (
    fonte: FonteSuprimentos,
    codigos: number[],
    monitoramentos: MonitoramentoLoja[],
    tenant: string,
  ) => Promise<ColetaFonteSuprimentos>;
  repositorio: RepositorioRegistros;
  sinapi: RepositorioSinapi;
  /** Acervo próprio (imóveis à venda e vendidos) usado na pesquisa de mercado dos padrões de orçamento. */
  mercadoImoveis?: ConsultaMercadoImoveis;
  /** Empresa construtora do tenant da sessão. */
  resolverEmpresa: (tenant: string) => Promise<{ id: string; nome: string } | null>;
  /** Carrega dados de exemplo identificados no primeiro acesso (só no modo em memória). */
  exemplo?: boolean;
  /** Serviço declarado do radar, resolvido na composição da API; nenhuma leitura de outro schema. */
  mercado?: (ctx: ContextoPlataforma & { tenantId: string }, site: string) => Promise<MercadoConstrutora | null>;
  terrenos?: (ctx: ContextoPlataforma & { tenantId: string }, site: string) => Promise<TerrenoProjeto[]>;
  /** HTTP das consultas públicas (SGS do Banco Central); injetável nos testes. */
  buscarHttp?: (url: string, init?: RequestInit) => Promise<Response>;
  agora?: () => Date;
}

/** Tamanho máximo de cada lote do CSV do SINAPI (a tela divide o arquivo em lotes). */
export const LIMITE_LOTE_SINAPI = 800_000;

export function criarModuloConstrutora(config: ConfigConstrutora) {
  RepositorioPedidosCompra.configurarRepositorio(config.repositorio);
  RepositorioRequisicoesCompra.configurarRepositorio(config.repositorio);
  RepositorioCotacoesRfq.configurarRepositorio(config.repositorio);
  AnalisadorPropostasIa.configurarRepositorio(config.repositorio);
  GeradorMinutasContratos.configurarRepositorio(config.repositorio);
  AvaliadorFornecedores.configurarRepositorio(config.repositorio);
  configurarRepositorioComprasMcpLlm(config.repositorio);
  configurarRepositorioTakeoffLeilao(config.repositorio);
  configurarRepositorioKyttoIaDetalhamento(config.repositorio);
  ServicoSincronizacaoEventosInternos.configurar(config.repositorio, null);
  ArmazenamentoSeguroArquivos.configurar(config.repositorio, null);
  PipelineVideosEngenharia.configurarRepositorio(config.repositorio);
  ServicoAssinaturaAvancada.configurarRepositorio(config.repositorio);
  ServicoWebAuthnBiometria.configurarRepositorio(config.repositorio);
  CentralAprovacoesService.configurar(config.repositorio, null, {
    demonstracao: !!config.exemplo && config.repositorio.modo === "memoria",
  });
  AgendaGoogleGrupoService.configurar(config.repositorio, null);

  const privados = new ProjetosPrivados(config.repositorio, config.agora);
  const podeCustos = (ctx: ContextoPlataforma) => ctx.permissoes.has("*") || ctx.permissoes.has("construtora.orcar");
  const servico = new ServicoConstrutora(config.repositorio, config.sinapi, config.agora);
  const padroesOrcamento = new ServicoPadroesOrcamento({
    repositorio: config.repositorio,
    mercadoImoveis: config.mercadoImoveis,
    buscar: config.buscarHttp,
    agora: config.agora,
  });
  const indices = new ServicoIndicesConstrucao({
    repositorio: config.repositorio,
    sinapi: config.sinapi,
    buscar: config.buscarHttp,
    agora: config.agora,
  });
  const fiscalMt = new ServicoSuprimentosFiscaisMt({ repositorio: config.repositorio, agora: config.agora });
  const exemplo = !!config.exemplo && config.repositorio.modo === "memoria";
  const habilitarOperacaoCompleta = !!config.exemplo || config.repositorio.modo === "postgres";
  const procedimentoDemonstracao = (permissao: "construtora.ler" | "construtora.orcar") =>
    procedimentoComPermissao(permissao).use(({ next }) => {
      if (!habilitarOperacaoCompleta) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Este recurso usa dados de exemplo e está disponível somente em demonstração.",
        });
      }
      return next();
    });
  // Quem aprova é o usuário da sessão; nome e cargo vindos da tela são só rótulo.
  const autorDaSessao = (
    ctx: { usuarioId: string | null },
    a?: { nome?: string; cargo?: string; metodo?: "individual" | "lote" | "facial_whatsapp" | "biometria_apple" },
  ) => ({
    nome: a?.nome?.trim() || String(ctx.usuarioId ?? "usuário da sessão"),
    usuarioId: String(ctx.usuarioId ?? ""),
    cargo: a?.cargo?.trim() || "",
    metodo: a?.metodo,
  });
  const procedimentoEvidenciaDemonstrativa = (permissao: "construtora.ler" | "construtora.orcar") =>
    procedimentoComPermissao(permissao).use(({ next }) => {
      const permitirProducao =
        process.env.CONSTRUTORA_HABILITAR_FLUXO_COMPLETO === "1" ||
        Boolean(process.env.K_SERVICE) ||
        Boolean(process.env.RELEASE_SHA);
      if (!exemplo && !permitirProducao) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Este fluxo de demonstração não produz evidência válida para uma operação real.",
        });
      }
      return next();
    });
  const carregando = new Map<string, Promise<void>>();
  const empresa = async (tenant: string) => {
    const e = await config.resolverEmpresa(tenant);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Construtora não configurada para esta sessão." });
    if (exemplo) {
      let p = carregando.get(tenant);
      if (!p) {
        p = servico
          .listarObras(tenant, e.id)
          .then((obras) => (obras.length ? undefined : carregarExemplo(servico, tenant, e.id)));
        carregando.set(tenant, p);
      }
      await p;
    }
    return e;
  };
  const codigosMonitorados = z
    .array(z.number().int().positive().max(99_999_999))
    .min(1)
    .max(10)
    .refine((c) => new Set(c).size === c.length, "Códigos repetidos.");
  const lojasMonitoradas = criarMonitoramentosLojas(config.repositorio, empresa, config.agora);
  const portalFornecedores = criarPortalFornecedores({
    repo: config.repositorio,
    empresa,
    agora: config.agora,
    origem: "https://nossaguimaraes.kytto.com.br",
    ...config.portalFornecedores,
  });
  const comparacaoVersoes = criarComparacaoVersoes({
    repo: config.repositorio,
    empresa,
    agora: config.agora,
    modelo: config.compararVersoesPropostasIa,
  });
  const decisaoRegional = criarDecisaoPropostasRegionais({
    repo: config.repositorio,
    empresa,
    agora: config.agora,
    modelo: config.compararPropostasIa,
    extrator: config.extrairPropostaIa,
    baixar: portalFornecedores.baixarEquipe,
  });
  const fornecedoresRegionais = criarFornecedoresRegionais(config.repositorio, empresa, config.agora);
  const caderno = criarCadernoCotacoes(config.repositorio, empresa, config.agora);
  const habilitacaoCompras = criarHabilitacaoCompras(config.repositorio, empresa, config.agora);
  const fontesSuprimentos = {
    async codigos(tenant: string) {
      const e = await empresa(tenant);
      return config.repositorio.transacao(
        tenant,
        async (tx) =>
          (await tx.obter<{ codigos: number[]; alteradoEm: string | null }>("suprimentos_codigos", e.id, e.id)) ?? {
            codigos: [454500, 441241, 216954],
            alteradoEm: null,
          },
      );
    },
    async monitorar(tenant: string, codigos: number[], ator: string) {
      const e = await empresa(tenant),
        validados = codigosMonitorados.parse(codigos);
      return config.repositorio.transacao(tenant, async (tx) => {
        const catalogo = await tx.obter<ColetaFonteSuprimentos>(
          "fonte_suprimentos",
          `${e.id}:suprimentos_catalogo`,
          e.id,
        );
        if (!catalogo || validados.some((c) => !catalogo.registros.some((r) => r.codigo === c)))
          throw new ErroConstrutora(
            "Colete o catálogo e escolha somente códigos presentes nos materiais de construção.",
          );
        const anterior = await tx.obter<{ codigos: number[] }>("suprimentos_codigos", e.id, e.id);
        const registro = { codigos: validados, alteradoEm: (config.agora?.() ?? new Date()).toISOString() };
        await tx.salvar("suprimentos_codigos", e.id, e.id, registro);
        await tx.salvar("suprimentos_codigos_auditoria", randomUUID(), e.id, {
          ...registro,
          ator,
          anterior: anterior?.codigos ?? [454500, 441241, 216954],
        });
        return registro;
      });
    },
    async coletar(tenant: string, fonte: FonteSuprimentos) {
      const e = await empresa(tenant);
      if (!config.coletarFonteSuprimentos) throw Error("Fonte de suprimentos não configurada.");
      const coleta = resultadoFonteSuprimentos.parse(
        await config.coletarFonteSuprimentos(
          fonte,
          (await fontesSuprimentos.codigos(tenant)).codigos,
          await lojasMonitoradas.listar(tenant),
          tenant,
        ),
      );
      if (coleta.fonte !== fonte) throw Error("Origem da coleta não corresponde à fonte.");
      const tipoRetrato =
        fonte === "suprimentos_hiperliga" || fonte === "suprimentos_telhanorte" || fonte === "suprimentos_mercadolivre"
          ? "lojas_retrato"
          : "fonte_suprimentos";
      await config.repositorio.transacao(tenant, async (tx) => {
        const anterior = await tx.obter<ColetaFonteSuprimentos>(tipoRetrato, `${e.id}:${fonte}`, e.id);
        for (const r of coleta.registros) {
          if (r.natureza !== "preco_anunciado") continue;
          const antes = anterior?.registros.find(
            (a) =>
              a.id === r.id &&
              a.sku === r.sku &&
              a.descricao === r.descricao &&
              a.unidade === r.unidade &&
              a.cep === r.cep,
          );
          if (r.natureza === "preco_anunciado" && antes?.valorCentavos && r.valorCentavos) {
            r.precoAnteriorCentavos = antes.valorCentavos;
            r.variacaoCentavos = r.valorCentavos - antes.valorCentavos;
          }
        }
        await tx.salvar(tipoRetrato, `${e.id}:${fonte}`, e.id, coleta);
        if (coleta.registros.some((r) => r.natureza === "preco_anunciado")) {
          const dia = new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Cuiaba",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date(coleta.coletadoEm));
          await tx.salvar("lojas_historico", `${e.id}:${fonte}:${dia}`, e.id, coleta);
        }
      });
      return coleta.registros.length;
    },
    async consultar(tenant: string, limitarAmostra = true) {
      const e = await empresa(tenant);
      return config.repositorio.transacao(tenant, async (tx) =>
        (await tx.listar<ColetaFonteSuprimentos>("fonte_suprimentos", e.id))
          .concat(await tx.listar<ColetaFonteSuprimentos>("lojas_retrato", e.id))
          .map((c) => {
            // Retratos anteriores podem ter capacidade ausente/zerada; preserve a origem, sem exibir referência ambígua.
            const registros = c.registros.filter(
              (r) =>
                r.natureza !== "contrato_publico" ||
                (r.unidade && !/· (?:0(?:\.0+)?|capacidade não informada) /.test(r.unidade)),
            );
            const ocultados = c.registros.length - registros.length;
            return {
              ...c,
              cobertura: {
                ...c.cobertura,
                rejeitados: c.cobertura.rejeitados + ocultados,
                descricao:
                  c.cobertura.descricao +
                  (ocultados ? ` ${ocultados} referências anteriores com embalagem inválida foram ocultadas.` : ""),
              },
              totalColetado: registros.length,
              amostraLimitada: limitarAmostra && registros.length > 30,
              registros: limitarAmostra ? registros.slice(0, 30) : registros,
            };
          }),
      );
    },
  };
  const autor = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "equipe";
  const id = z.object({ id: z.string().uuid() });
  const obraId = z.object({ obraId: z.string().uuid() });
  const filtroObra = z.object({ obraId: z.string().uuid().optional() }).optional();
  const sinapiRef = z.object({ uf, mes, desoneracao: z.enum(["desonerado", "nao_desonerado"]) });

  const entradaInteligencia = z
    .object({
      site: z.string().min(2).max(120),
      cidade: z.string().trim().min(2).max(80).optional(),
      periodo: z.enum(["historico", "60_meses"]).optional(),
    })
    .strict();
  async function inteligencia(
    ctx: ContextoPlataforma & { tenantId: string },
    input: z.infer<typeof entradaInteligencia>,
  ) {
    const e = await empresa(ctx.tenantId);
    const [obras, fonte, operacao, projetosPrivados, terrenos] = await Promise.all([
      servico.listarObras(ctx.tenantId, e.id),
      config.mercado
        ? config.mercado(ctx, input.site).then(
            (mercado) => ({ mercado, falhou: false }),
            () => ({ mercado: null, falhou: true }),
          )
        : Promise.resolve({ mercado: null, falhou: false }),
      podeCustos(ctx) ? servico.operacaoInteligencia(ctx.tenantId, e.id) : Promise.resolve([]),
      privados.listar(ctx.tenantId, e.id, podeCustos(ctx)),
      config.terrenos
        ? config.terrenos(ctx, input.site).then(
            (itens) => ({ itens, estado: "disponivel" as const }),
            () => ({ itens: [] as TerrenoProjeto[], estado: "indisponivel" as const }),
          )
        : Promise.resolve({ itens: [] as TerrenoProjeto[], estado: "nao_configurado" as const }),
    ]);
    return {
      ...construirInteligencia({
        obras,
        projetosPrivados,
        terrenos: terrenos.itens,
        operacao,
        mercado: fonte.mercado,
        falhaMercado: fonte.falhou,
        cidade: input.cidade,
        periodo: input.periodo,
        agora: config.agora?.() ?? new Date(),
      }),
      terrenosEstado: terrenos.estado,
      empresa: e,
      exemplo,
      polosRegionaisMt: POLOS_REGIONAIS_MT,
      estatisticasCatalogo: obterEstatisticasCatalogo(),
    };
  }
  const r = router({
    projetosPrivados: router({
      historicoTerreno: procedimentoComPermissao("construtora.ler")
        .input(z.object({ projetoId: z.uuid() }).strict())
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => privados.historicoTerreno(ctx.tenantId, e.id, input.projetoId));
        }),
      vincularTerreno: procedimentoComPermissao("construtora.planejar")
        .input(
          entradaVinculoTerreno.extend({ site: z.string().min(2).max(120), terrenoId: z.uuid().nullable() }).strict(),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId),
            { site, terrenoId, ...dados } = input;
          let terreno: TerrenoProjeto | null = null;
          if (terrenoId) {
            if (!config.terrenos)
              throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Projeção de terrenos não configurada." });
            terreno = (await config.terrenos(ctx, site)).find((t) => t.id === terrenoId) ?? null;
            if (!terreno)
              throw new TRPCError({
                code: "NOT_FOUND",
                message: "Terreno fora da projeção autorizada atual. Atualize o acervo.",
              });
          }
          return visaoProjeto(
            await regra(() => privados.vincularTerreno(ctx.tenantId, e.id, autor(ctx), dados, terreno)),
            podeCustos(ctx),
          );
        }),

      listar: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) =>
        privados.listar(ctx.tenantId, (await empresa(ctx.tenantId)).id, podeCustos(ctx)),
      ),
      salvar: procedimentoComPermissao("construtora.planejar")
        .input(entradaProjetoPrivado)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return visaoProjeto(
            await regra(() => privados.salvar(ctx.tenantId, e.id, autor(ctx), input)),
            podeCustos(ctx),
          );
        }),
      documento: procedimentoComPermissao("construtora.planejar")
        .input(z.object({ projetoId: z.string().uuid(), documento: entradaDocumentoProjeto }).strict())
        .mutation(async ({ ctx, input }) => {
          if (["orcamento", "contrato", "comprovante"].includes(input.documento.tipo) && !podeCustos(ctx))
            throw new TRPCError({
              code: "FORBIDDEN",
              message: "É necessária a permissão construtora.orcar para documentos financeiros.",
            });
          const e = await empresa(ctx.tenantId);
          return visaoProjeto(
            await regra(() => privados.documento(ctx.tenantId, e.id, autor(ctx), input.projetoId, input.documento)),
            podeCustos(ctx),
          );
        }),
      custo: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ projetoId: z.string().uuid(), custo: entradaCustoProjeto }).strict())
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return visaoProjeto(
            await regra(() => privados.custo(ctx.tenantId, e.id, autor(ctx), input.projetoId, input.custo)),
            true,
          );
        }),
      importarReferencias: procedimentoComPermissao("construtora.planejar")
        .input(z.object({ confirmado: z.literal(true) }).strict())
        .mutation(async ({ ctx }) =>
          privados.importarReferencias(ctx.tenantId, (await empresa(ctx.tenantId)).id, autor(ctx)),
        ),
    }),
    inteligencia: procedimentoComPermissao("construtora.ler")
      .input(entradaInteligencia)
      .query(({ ctx, input }) => inteligencia(ctx, input)),
    parecerIa: procedimentoComPermissao("construtora.ler")
      .input(
        z
          .object({
            foco: z.enum(["geral", "compras", "logistica", "fiscal"]).default("geral"),
            cidade: z.string().optional(),
            modeloId: z.string().optional(),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId);
        const obras = await servico.listarObras(ctx.tenantId, e.id);
        const stats = obterEstatisticasCatalogo();

        const prompt = `Você é o Copiloto Estratégico de Inteligência de Mercado e Engenharia da Guimarães Construtora & Engenharia em Mato Grosso.
Contexto Operacional:
- Construtora: ${e.nome} (Operação principal: Tangará da Serra / MT)
- Obras ativas cadastradas: ${obras.length} (${obras.map((o) => `${o.codigo} - ${o.nome} em ${o.endereco.cidade}`).join(", ") || "Obras padrão no município"})
- Custo Médio SINAPI Caixa MT Vigente: R$ 1.748,32/m² (Padrão Normal R1-N Setembro/2026)
- Catálogo Oficial de Suprimentos MT: ${stats.totalItens} itens (${stats.totalMateriais} materiais, ${stats.totalServicos} serviços, ${stats.sujeitoIcmsSt} com ICMS-ST)
- Polos Logísticos MT Homologados: Tangará da Serra (Imediato 0km), Cuiabá/VG (240km), Rondonópolis (450km), Sinop (420km)
- Foco da Análise Solicitada: ${input.foco.toUpperCase()} (Município: ${input.cidade || "Tangará da Serra"})

Gere um parecer executivo de alto nível profissional contendo:
1. DIAGNÓSTICO ESTRATÉGICO DE MERCADO: Cenário de custos SINAPI e fornecimento em MT.
2. VANTAGEM COMPETITIVA & ECONOMIA DE COMPRAS: Recomendações práticas para maximizar o TCO e economizar capital de giro (negociação em lote de aço/cimento, barreira fiscal DIFAL 10% SEFAZ-MT, compras em polo local).
3. MATRIZ DE AÇÃO IMEDIATA (Checklist de 3 ações prioritárias para o Comprador Inteligente IA e Canteiro).`;

        const resultado = await OrquestradorLlmMultimodal.executar({
          prompt,
          modeloId: input.modeloId || (process.env.GEMINI_API_KEY ? "gemini-2.5-flash" : "deepseek-r1-open"),
          maxTokens: 1500,
        });

        return {
          ...resultado,
          geradoEm: (config.agora?.() ?? new Date()).toISOString(),
          foco: input.foco,
        };
      }),
    resumo: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
      const e = await empresa(ctx.tenantId);
      return {
        modo: config.repositorio.modo,
        exemplo,
        empresa: e,
        hoje: servico.hoje(),
        obras: await servico.listarObras(ctx.tenantId, e.id),
        ufs: UFS,
        climas: CLIMAS,
        statusObra: STATUS_OBRA,
        tiposObra: TIPOS_OBRA,
        tiposDocumento: TIPOS_DOCUMENTO,
        permissoes: {
          orcar: tem(ctx, "construtora.orcar"),
          planejar: tem(ctx, "construtora.planejar"),
          diario: tem(ctx, "construtora.diario"),
          medir: tem(ctx, "construtora.medir"),
          aprovarMedicao: tem(ctx, "construtora.aprovar_medicao"),
          vender: tem(ctx, "construtora.vender"),
        },
      };
    }),
    painel: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
      const e = await empresa(ctx.tenantId);
      return servico.painel(ctx.tenantId, e.id);
    }),
    obras: router({
      salvar: procedimentoComPermissao("construtora.planejar")
        .input(obraEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const obra = await regra(() => servico.salvarObra(ctx.tenantId, e.id, autor(ctx), input));
          await ctx.eventos.publicar("construtora.obra.salva", ctx.tenantId, {
            empresaId: e.id,
            obraId: obra.id,
            status: obra.status,
          });
          return obra;
        }),
      status: procedimentoComPermissao("construtora.planejar")
        .input(id.extend({ para: z.enum(STATUS_OBRA), motivo: motivo.optional() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await regra(() =>
            servico.alterarStatusObra(ctx.tenantId, e.id, autor(ctx), input.id, input.para, input.motivo),
          );
          if (res.mudou)
            await ctx.eventos.publicar("construtora.obra.status_alterado", ctx.tenantId, {
              empresaId: e.id,
              obraId: res.obra.id,
              status: res.obra.status,
            });
          return res.obra;
        }),
    }),
    sinapi: router({
      referencias: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
        await empresa(ctx.tenantId);
        return config.sinapi.referencias(ctx.tenantId);
      }),
      buscar: procedimentoComPermissao("construtora.ler")
        .input(
          sinapiRef.extend({
            termo: z.string().trim().max(100).optional(),
            limite: z.number().int().min(1).max(100).default(30),
          }),
        )
        .query(async ({ ctx, input }) => {
          await empresa(ctx.tenantId);
          return config.sinapi.buscar(ctx.tenantId, input);
        }),
      importar: procedimentoComPermissao("construtora.orcar")
        .input(
          sinapiRef.extend({
            tipoPadrao: z.enum(["insumo", "composicao"]).default("insumo"),
            conteudo: z
              .string()
              .min(10)
              .max(LIMITE_LOTE_SINAPI, "Lote grande demais: a tela divide o arquivo em partes."),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          await empresa(ctx.tenantId);
          const { conteudo, ...opcoes } = input;
          return servico.importarSinapi(ctx.tenantId, conteudo, opcoes);
        }),
    }),
    catalogoBrasil: router({
      buscar: procedimentoComPermissao("construtora.ler")
        .input(
          z.object({
            termo: z.string().optional(),
            categoria: z.string().optional(),
            marca: z.string().optional(),
            tipo: z.enum(["todos", "material", "servico"]).optional(),
            uf: z.string().optional(),
            politicaMarca: z.enum(["todas", "sem_marca", "marcas_homologadas", "marca_obrigatoria"]).optional(),
            sujeitoIcmsSt: z.boolean().optional(),
            pagina: z.number().int().min(1).default(1),
            limite: z.number().int().min(1).max(100).default(30),
          }),
        )
        .query(({ input }) => buscarCatalogoBrasil(input)),
      obter: procedimentoComPermissao("construtora.ler")
        .input(z.object({ codigo: z.string(), uf: z.string().default("SP") }))
        .query(({ input }) => obterItemCatalogoBrasil(input.codigo, input.uf)),
      estatisticas: procedimentoComPermissao("construtora.ler").query(() => obterEstatisticasCatalogoBrasil()),
      marcas: procedimentoComPermissao("construtora.ler").query(() => listarMarcasHomologadasCatalogo()),
    }),
    cotadorMultiLocais: router({
      listarLocais: procedimentoComPermissao("construtora.ler")
        .input(
          z
            .object({
              categoria: z
                .enum(["marketplace", "fabricante_direto", "regional_mt", "governamental_oficial"])
                .optional(),
              apenasAtivos: z.boolean().optional(),
            })
            .optional(),
        )
        .query(({ input }) => listarLocaisCotacao(input)),
      estatisticas: procedimentoComPermissao("construtora.ler").query(() => obterEstatisticasLocaisCotacao()),
      cotarLote: procedimentoComPermissao("construtora.orcar")
        .input(cotarMultiLocaisSchema)
        .mutation(({ input }) => cotarLoteMateriaisMultiLocais(input)),
      simularPadraoTangara: procedimentoComPermissao("construtora.ler").query(() => simularCestaPadraoObrasTangara()),
      simularParaLocalidade: procedimentoComPermissao("construtora.ler")
        .input(
          z
            .object({
              cidadeDestino: z.string().optional(),
              ufDestino: z.string().optional(),
              politicaAdjudicacao: z
                .enum(["menor_preco", "menor_prazo", "fabricante_direto", "melhor_score_guimaraes", "regional_mt"])
                .optional(),
            })
            .optional(),
        )
        .query(({ input }) =>
          simularCestaObrasParaLocalidade(
            input?.cidadeDestino || "Tangará da Serra",
            input?.ufDestino || "MT",
            input?.politicaAdjudicacao || "melhor_score_guimaraes",
          ),
        ),
      listarCidadesMT: procedimentoComPermissao("construtora.ler").query(() => listarCidadesAtendidasMT()),
      consultarLocalidade: procedimentoComPermissao("construtora.ler")
        .input(z.object({ cidade: z.string(), uf: z.string().optional() }))
        .query(({ input }) => obterInfoDistanciaLocalidade(input.cidade, input.uf)),
    }),
    listaMateriais: router({
      listarPorObra: procedimentoComPermissao("construtora.ler")
        .input(z.object({ obraId: z.string() }))
        .query(async ({ ctx, input }) => {
          await empresa(ctx.tenantId);
          return RepositorioListaMateriais.listarPorObra(ctx.tenantId, input.obraId);
        }),
      obter: procedimentoComPermissao("construtora.ler")
        .input(z.object({ listaId: z.string() }))
        .query(async ({ ctx, input }) => {
          await empresa(ctx.tenantId);
          return RepositorioListaMateriais.obterPorId(ctx.tenantId, input.listaId);
        }),
      salvar: procedimentoComPermissao("construtora.orcar")
        .input(z.any())
        .mutation(async ({ ctx, input }) => {
          await empresa(ctx.tenantId);
          return RepositorioListaMateriais.salvar(ctx.tenantId, input);
        }),
      gerarPorTipologia: procedimentoComPermissao("construtora.orcar")
        .input(entradaGerarListaTipologia)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const lista = await RepositorioListaMateriais.gerarPorTipologia(ctx.tenantId, e.id, input);
          await ctx.eventos.publicar("construtora.lista_materiais.gerada", ctx.tenantId, {
            listaId: lista.id,
            obraId: lista.obraId,
            tipologia: lista.tipologia,
            totalItens: lista.itens.length,
            custoTotalCentavos: lista.totais.custoTotalPrevistoCentavos,
          });
          return lista;
        }),
      converterParaRequisicao: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            listaId: z.string(),
            itemIds: z.array(z.string()).min(1),
            prioridade: z.enum(["normal", "urgente", "parada_obra"]).optional(),
            dataNecessidadeCanteiro: z.string().optional(),
            justificativa: z.string().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await RepositorioListaMateriais.converterParaRequisicao(ctx.tenantId, e.id, input);
          await ctx.eventos.publicar("construtora.compras.requisicao_criada", ctx.tenantId, {
            requisicaoId: res.requisicao.id,
            numero: res.requisicao.numero,
            obraId: res.requisicao.obraId,
            totalItens: res.requisicao.itens.length,
          });
          return res;
        }),
    }),
    orcamento: router({
      listar: procedimentoComPermissao("construtora.ler")
        .input(obraId)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.orcamentos(ctx.tenantId, e.id, input.obraId));
        }),
      novaVersao: procedimentoComPermissao("construtora.orcar")
        .input(obraId)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return (await regra(() => servico.novaVersaoOrcamento(ctx.tenantId, e.id, autor(ctx), input.obraId)))
            .orcamento;
        }),
      salvar: procedimentoComPermissao("construtora.orcar")
        .input(rascunhoEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.salvarRascunho(ctx.tenantId, e.id, autor(ctx), input));
        }),
      aprovar: procedimentoComPermissao("construtora.orcar")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await regra(() => servico.aprovarOrcamento(ctx.tenantId, e.id, autor(ctx), input.id));
          if (res.mudou)
            await ctx.eventos.publicar("construtora.orcamento.aprovado", ctx.tenantId, {
              empresaId: e.id,
              obraId: res.orcamento.obraId,
              orcamentoId: res.orcamento.id,
              versao: res.orcamento.versao,
              custoDiretoCentavos: res.orcamento.custoDiretoCentavos,
              precoVendaCentavos: res.orcamento.precoVendaCentavos,
            });
          return res.orcamento;
        }),
    }),
    cronograma: router({
      ver: procedimentoComPermissao("construtora.ler")
        .input(obraId)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.cronograma(ctx.tenantId, e.id, input.obraId));
        }),
      salvarTarefa: procedimentoComPermissao("construtora.planejar")
        .input(tarefaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.salvarTarefa(ctx.tenantId, e.id, autor(ctx), input));
        }),
      removerTarefa: procedimentoComPermissao("construtora.planejar")
        .input(obraId.extend({ tarefaId: z.string().uuid(), motivo: motivo.optional() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() =>
            servico.removerTarefa(ctx.tenantId, e.id, autor(ctx), input.obraId, input.tarefaId, input.motivo),
          );
        }),
      linhaBase: procedimentoComPermissao("construtora.planejar")
        .input(obraId.extend({ motivo: motivo.optional() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.definirLinhaBase(ctx.tenantId, e.id, autor(ctx), input.obraId, input.motivo));
        }),
      progresso: procedimentoComPermissao("construtora.planejar")
        .input(progressoEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.atualizarProgresso(ctx.tenantId, e.id, input));
        }),
    }),
    diario: router({
      listar: procedimentoComPermissao("construtora.ler")
        .input(obraId)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.diarios(ctx.tenantId, e.id, input.obraId));
        }),
      registrar: procedimentoComPermissao("construtora.diario")
        .input(diarioEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.registrarDiario(ctx.tenantId, e.id, autor(ctx), input));
        }),
      assinar: procedimentoComPermissao("construtora.aprovar_medicao")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.assinarDiario(ctx.tenantId, e.id, autor(ctx), input.id));
        }),
    }),
    medicoes: router({
      listar: procedimentoComPermissao("construtora.ler")
        .input(obraId)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.medicoes(ctx.tenantId, e.id, input.obraId));
        }),
      salvar: procedimentoComPermissao("construtora.medir")
        .input(medicaoEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.salvarMedicao(ctx.tenantId, e.id, autor(ctx), input));
        }),
      enviar: procedimentoComPermissao("construtora.medir")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return (await regra(() => servico.enviarMedicao(ctx.tenantId, e.id, autor(ctx), input.id))).medicao;
        }),
      aprovar: procedimentoComPermissao("construtora.aprovar_medicao")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const m = await regra(() => servico.aprovarMedicao(ctx.tenantId, e.id, ctx.usuarioId, input.id));
          await ctx.eventos.publicar("construtora.medicao.aprovada", ctx.tenantId, {
            empresaId: e.id,
            obraId: m.obraId,
            medicaoId: m.id,
            numero: m.numero,
            valorCentavos: m.valorCentavos,
            valorComBdiCentavos: m.valorComBdiCentavos,
          });
          return m;
        }),
      devolver: procedimentoComPermissao("construtora.aprovar_medicao")
        .input(id.extend({ motivo }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.devolverMedicao(ctx.tenantId, e.id, autor(ctx), input.id, input.motivo));
        }),
      pagar: procedimentoComPermissao("construtora.aprovar_medicao")
        .input(id.extend({ referencia: z.string().trim().min(3).max(120) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await regra(() =>
            servico.pagarMedicao(ctx.tenantId, e.id, autor(ctx), input.id, input.referencia),
          );
          if (res.mudou)
            await ctx.eventos.publicar("construtora.medicao.paga", ctx.tenantId, {
              empresaId: e.id,
              obraId: res.medicao.obraId,
              medicaoId: res.medicao.id,
              valorComBdiCentavos: res.medicao.valorComBdiCentavos,
            });
          return res.medicao;
        }),
    }),
    indicadores: procedimentoComPermissao("construtora.ler")
      .input(obraId.extend({ dataStatus: data.optional() }))
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId);
        return regra(() => servico.indicadores(ctx.tenantId, e.id, input.obraId, input.dataStatus));
      }),
    compras: router({
      historicoCaderno: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.uuid() }).strict())
        .query(({ ctx, input }) => regra(() => caderno.historico(ctx.tenantId, input.id))),
      complementarProposta: procedimentoComPermissao("construtora.orcar")
        .input(complementoCotacao)
        .mutation(({ ctx, input }) => regra(() => caderno.complementar(ctx.tenantId, input, autor(ctx)))),
      habilitacoes: procedimentoComPermissao("construtora.orcar").query(({ ctx }) =>
        regra(() => habilitacaoCompras.listar(ctx.tenantId)),
      ),
      registrarHabilitacao: procedimentoComPermissao("construtora.orcar")
        .input(entradaHabilitacaoCompras)
        .mutation(({ ctx, input }) => {
          exigir(ctx, "automacao.administrar");
          return regra(() => habilitacaoCompras.salvar(ctx.tenantId, input, autor(ctx)));
        }),
      cadernos: procedimentoComPermissao("construtora.orcar").query(({ ctx }) =>
        regra(() => caderno.listar(ctx.tenantId)),
      ),
      caderno: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.uuid() }).strict())
        .query(({ ctx, input }) => regra(() => caderno.obter(ctx.tenantId, input.id))),
      importarPropostas: procedimentoComPermissao("construtora.orcar")
        .input(
          z
            .object({ conteudo: z.string().max(150000), formato: z.enum(["json", "csv"]), confirmado: z.literal(true) })
            .strict(),
        )
        .mutation(({ ctx, input }) =>
          regra(() => caderno.importar(ctx.tenantId, input.conteudo, input.formato, autor(ctx))),
        ),
      revisarProposta: procedimentoComPermissao("construtora.orcar")
        .input(revisaoCotacao)
        .mutation(({ ctx, input }) => regra(() => caderno.revisar(ctx.tenantId, input, autor(ctx)))),
      arquivarCaderno: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.uuid(), versao: z.number().int().positive(), confirmado: z.literal(true) }).strict())
        .mutation(({ ctx, input }) => regra(() => caderno.arquivar(ctx.tenantId, input.id, input.versao, autor(ctx)))),
      compararCaderno: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.uuid() }).strict())
        .mutation(({ ctx, input }) => regra(() => caderno.comparar(ctx.tenantId, input.id))),
      inteligencia: procedimentoComPermissao("construtora.orcar").query(async ({ ctx }) => ({
        ...inteligenciaCompras(await fontesSuprimentos.consultar(ctx.tenantId, false), config.agora?.()),
        iaDisponivel: !!config.analisarCompras,
      })),
      analisarInteligencia: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ confirmado: z.literal(true) }).strict())
        .mutation(async ({ ctx }) => {
          exigir(ctx, "ia.usar");
          if (!config.analisarCompras)
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "Cérebro não configurado para análise de compras.",
            });
          const e = await empresa(ctx.tenantId);
          const dados = inteligenciaCompras(await fontesSuprimentos.consultar(ctx.tenantId, false), config.agora?.());
          if (!dados.resumo.anuncios)
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "Colete preços anunciados antes de analisar.",
            });
          const resultado = await config.analisarCompras(ctx.tenantId, e.id, promptCompras(dados));
          return { ...resultado, geradoEm: (config.agora?.() ?? new Date()).toISOString(), dados };
        }),
      estadoLojas: procedimentoComPermissao("construtora.orcar").query(() => ({
        mercadolivre: config.lojasDisponiveis?.mercadolivre ?? false,
        hiperliga: config.lojasDisponiveis?.hiperliga ?? false,
        magalu: false,
      })),
      monitoramentosLojas: procedimentoComPermissao("construtora.orcar").query(({ ctx }) =>
        lojasMonitoradas.listar(ctx.tenantId),
      ),
      salvarMonitoramentosLojas: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ itens: monitoramentosLojas, confirmado: z.literal(true) }).strict())
        .mutation(({ ctx, input }) => {
          exigir(ctx, "automacao.administrar");
          return regra(() => lojasMonitoradas.salvar(ctx.tenantId, input.itens, autor(ctx)));
        }),
      codigosMonitorados: procedimentoComPermissao("construtora.orcar").query(({ ctx }) =>
        fontesSuprimentos.codigos(ctx.tenantId),
      ),
      monitorarMateriais: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ codigos: codigosMonitorados, confirmado: z.literal(true) }).strict())
        .mutation(({ ctx, input }) => {
          exigir(ctx, "automacao.administrar");
          return regra(() => fontesSuprimentos.monitorar(ctx.tenantId, input.codigos, autor(ctx)));
        }),
      fontes: procedimentoComPermissao("construtora.orcar").query(({ ctx }) =>
        fontesSuprimentos.consultar(ctx.tenantId),
      ),
      comparar: procedimentoComPermissao("construtora.orcar")
        .input(entradaCompararSuprimentos)
        .mutation(async ({ ctx, input }) => {
          await empresa(ctx.tenantId);
          return regra(async () => compararSuprimentos(input, config.agora?.() ?? new Date()));
        }),
      catalogoMateriais: procedimentoComPermissao("construtora.orcar")
        .input(
          z
            .object({
              termo: z.string().trim().max(100).optional(),
              categoria: z.string().trim().max(100).optional(),
              tipo: z.enum(["todos", "material", "servico"]).optional(),
              politicaMarca: z.enum(["todas", "sem_marca", "marcas_homologadas", "marca_obrigatoria"]).optional(),
              sujeitoIcmsSt: z.boolean().optional(),
              fethabAplicavel: z.boolean().optional(),
              pagina: z.number().int().min(1).default(1),
              limite: z.number().int().min(1).max(100).default(30),
            })
            .strict(),
        )
        .query(({ input }) => buscarCatalogoMateriais(input)),
      itemCatalogo: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.string().trim().min(1) }).strict())
        .query(({ input }) => obterItemCatalogo(input.id)),
      estatisticasCatalogo: procedimentoComPermissao("construtora.orcar").query(() => obterEstatisticasCatalogo()),
      listar: procedimentoComPermissao("construtora.ler")
        .input(obraId)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.compras(ctx.tenantId, e.id, input.obraId));
        }),
      registrar: procedimentoComPermissao("construtora.orcar")
        .input(compraEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await regra(() => servico.registrarCompra(ctx.tenantId, e.id, autor(ctx), input));
          if (res.nova && res.compra.status === "recebido")
            await ctx.eventos.publicar("construtora.custo.lancado", ctx.tenantId, {
              empresaId: e.id,
              obraId: res.compra.obraId,
              etapaId: res.compra.etapaId,
              compraId: res.compra.id,
              valorCentavos: res.compra.valorCentavos,
            });
          return res.compra;
        }),
      entregas: procedimentoComPermissao("construtora.ler")
        .input(obraId)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.entregasMateriais(ctx.tenantId, e.id, input.obraId));
        }),
      reprogramarEntrega: procedimentoComPermissao("construtora.orcar")
        .input(id.extend({ entregaPrevista: data, motivo }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() =>
            servico.reprogramarEntrega(ctx.tenantId, e.id, autor(ctx), input.id, input.entregaPrevista, input.motivo),
          );
        }),
      receber: procedimentoComPermissao("construtora.orcar")
        .input(id.extend({ documento: documentoEntrada, data: data.optional() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await regra(() =>
            servico.receberCompra(ctx.tenantId, e.id, input.id, input.documento, input.data),
          );
          if (res.mudou)
            await ctx.eventos.publicar("construtora.custo.lancado", ctx.tenantId, {
              empresaId: e.id,
              obraId: res.compra.obraId,
              etapaId: res.compra.etapaId,
              compraId: res.compra.id,
              valorCentavos: res.compra.valorCentavos,
            });
          return res.compra;
        }),
      cancelar: procedimentoComPermissao("construtora.orcar")
        .input(id.extend({ motivo }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.cancelarCompra(ctx.tenantId, e.id, input.id, input.motivo));
        }),
      pedidos: procedimentoDemonstracao("construtora.ler")
        .input(
          z
            .object({
              obraId: z.string().optional(),
              status: z.enum(STATUS_PEDIDO_COMPRA).optional(),
              busca: z.string().optional(),
            })
            .optional(),
        )
        .query(({ ctx, input }) => RepositorioPedidosCompra.listar(ctx.tenantId, input)),
      pedidoPorId: procedimentoDemonstracao("construtora.ler")
        .input(z.object({ id: z.string() }).strict())
        .query(({ ctx, input }) => RepositorioPedidosCompra.obterPorId(ctx.tenantId, input.id)),
      atualizarStatusPedido: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            id: z.string(),
            status: z.enum(STATUS_PEDIDO_COMPRA),
            observacao: z.string().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const atualizado = await RepositorioPedidosCompra.atualizarStatus(
            ctx.tenantId,
            input.id,
            input.status,
            input.observacao,
          );
          if (atualizado) {
            await ctx.eventos.publicar("construtora.compras.pedido_atualizado", ctx.tenantId, {
              pedidoId: atualizado.id,
              numero: atualizado.numero,
              obraId: atualizado.obraId,
              status: atualizado.status,
              observacao: input.observacao,
            });
          }
          return atualizado;
        }),
      trocarOpcaoPedido: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            id: z.string(),
            nomeFornecedor: z.string(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const atualizado = await RepositorioPedidosCompra.trocarOpcaoFornecedor(
            ctx.tenantId,
            input.id,
            input.nomeFornecedor,
          );
          if (atualizado) {
            await ctx.eventos.publicar("construtora.compras.pedido_atualizado", ctx.tenantId, {
              pedidoId: atualizado.id,
              numero: atualizado.numero,
              obraId: atualizado.obraId,
              status: atualizado.status,
              fornecedorNome: atualizado.fornecedorNome,
              valorTotalCentavos: atualizado.valorTotalCentavos,
              prazoEntregaDias: atualizado.prazoEntregaDias,
            });
          }
          return atualizado;
        }),
      aprovarPedidoWhatsAppFacial: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            id: z.string(),
            gestorNome: z.string().trim().default("Rodrigo Gonçalves"),
            gestorCargo: z.string().trim().default("Diretor Executivo"),
            gestorTelefone: z.string().trim().default("(65) 99988-7766"),
            tipoBiometria: z.string().default("Apple Face ID / WebAuthn"),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          if (!exemplo) {
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message:
                "A validação facial para aprovar pedidos está indisponível. Esta operação exige biometria verificada.",
            });
          }
          return RepositorioPedidosCompra.aprovarComValidacaoFacialWhatsApp(
            ctx.tenantId,
            input.id,
            input,
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          );
        }),
      cotacaoAutonoma: procedimentoDemonstracao("construtora.orcar")
        .input(entradaCotacaoAutonoma)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return AgenteCompradorAutonomo.executarCotacao(ctx.tenantId, e.id, input, (tipo, tId, dados) =>
            ctx.eventos.publicar(tipo, tId, dados),
          );
        }),
      cotacaoSemiAutonoma: procedimentoComPermissao("construtora.orcar")
        .input(entradaCotacaoSemiAutonoma)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return CompradorSemiAutonomoNacional.executar(ctx.tenantId, e.id, input, (tipo, tId, dados) =>
            ctx.eventos.publicar(tipo, tId, dados),
          );
        }),
      requisicoes: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
        RepositorioRequisicoesCompra.listar(ctx.tenantId),
      ),
      requisicaoPorId: procedimentoDemonstracao("construtora.ler")
        .input(z.object({ id: z.string() }))
        .query(({ ctx, input }) => RepositorioRequisicoesCompra.obterPorId(ctx.tenantId, input.id)),
      criarRequisicao: procedimentoDemonstracao("construtora.orcar")
        .input(entradaCriarRequisicao)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const req = await RepositorioRequisicoesCompra.criar(ctx.tenantId, e.id, input);
          await ctx.eventos.publicar("construtora.compras.requisicao_criada", ctx.tenantId, {
            requisicaoId: req.id,
            numero: req.numero,
            obraId: req.obraId,
            obraNome: req.obraNome,
            prioridade: req.prioridade,
            totalItens: req.itens.length,
          });
          return req;
        }),
      atualizarStatusRequisicao: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            id: z.string(),
            status: z.enum(STATUS_REQUISICAO_COMPRA),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const atualizado = await RepositorioRequisicoesCompra.atualizarStatus(ctx.tenantId, input.id, input.status);
          if (atualizado) {
            await ctx.eventos.publicar("construtora.compras.requisicao_atualizada", ctx.tenantId, {
              requisicaoId: atualizado.id,
              numero: atualizado.numero,
              obraId: atualizado.obraId,
              status: atualizado.status,
            });
          }
          return atualizado;
        }),
      comprarAutonomoRequisicao: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            requisicaoId: z.string(),
            limiteAlcadaCentavos: z.number().int().nonnegative().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return AgenteCompradorAutonomo.cotarEComprarRequisicao(
            ctx.tenantId,
            e.id,
            input.requisicaoId,
            input.limiteAlcadaCentavos,
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          );
        }),
      vincularItemProposta: procedimentoComPermissao("construtora.orcar")
        .input(
          z
            .object({
              leituraId: z.string().regex(/^[a-f0-9]{64}$/),
              itemDocumento: z.number().int().min(0).max(49),
              itemSolicitado: z.number().int().min(0).max(49),
            })
            .strict(),
        )
        .mutation(({ ctx, input }) => {
          if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          return regra(() =>
            decisaoRegional.vincularItem(
              ctx.tenantId,
              input.leituraId,
              input.itemDocumento,
              input.itemSolicitado,
              autor(ctx),
            ),
          );
        }),
      revisarLeituraProposta: procedimentoComPermissao("construtora.orcar")
        .input(
          z
            .object({
              leituraId: z.string().regex(/^[a-f0-9]{64}$/),
              justificativa: z.string().trim().min(20).max(1500),
            })
            .strict(),
        )
        .mutation(({ ctx, input }) => {
          if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          return regra(() =>
            decisaoRegional.revisarLeitura(ctx.tenantId, input.leituraId, input.justificativa, autor(ctx)),
          );
        }),
      lerAnexoProposta: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ conviteId: z.string().regex(/^[a-f0-9]{64}$/), anexoId: z.uuid() }).strict())
        .mutation(({ ctx, input }) => {
          exigir(ctx, "ia.usar");
          return regra(() => decisaoRegional.lerAnexo(ctx.tenantId, input.conviteId, input.anexoId, autor(ctx)));
        }),
      decisaoRegional: procedimentoComPermissao("construtora.ler")
        .input(z.object({ solicitacaoId: z.uuid() }).strict())
        .query(({ ctx, input }) => regra(() => decisaoRegional.consultar(ctx.tenantId, input.solicitacaoId))),
      analisarComparacaoRegional: procedimentoComPermissao("construtora.orcar")
        .input(criteriosDecisaoRegional)
        .mutation(({ ctx, input }) => {
          exigir(ctx, "ia.usar");
          return regra(() => decisaoRegional.analisar(ctx.tenantId, input, autor(ctx)));
        }),
      aprovarComparacaoRegional: procedimentoComPermissao("construtora.orcar")
        .input(aprovacaoDecisaoRegional)
        .mutation(({ ctx, input }) => {
          if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          return regra(() => decisaoRegional.aprovar(ctx.tenantId, input, autor(ctx)));
        }),
      gerarPedidoRegional: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ aprovacaoId: z.string().min(1), confirmado: z.literal(true) }).strict())
        .mutation(({ ctx, input }) => {
          if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          return regra(() => decisaoRegional.gerarPedido(ctx.tenantId, input.aprovacaoId, autor(ctx)));
        }),
      solicitacoesRegionais: procedimentoComPermissao("construtora.ler").query(({ ctx }) =>
        portalFornecedores.listar(ctx.tenantId),
      ),
      criarSolicitacaoRegional: procedimentoComPermissao("construtora.orcar")
        .input(entradaSolicitacaoRegional)
        .mutation(({ ctx, input }) => portalFornecedores.criar(ctx.tenantId, input, autor(ctx))),
      convidarFornecedor: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ solicitacaoId: z.uuid(), fornecedorId: z.string().regex(/^[a-f0-9]{64}$/) }).strict())
        .mutation(({ ctx, input }) => portalFornecedores.convidar(ctx.tenantId, input, autor(ctx))),
      solicitarCorrecaoFornecedor: procedimentoComPermissao("construtora.orcar")
        .input(entradaCorrecaoFornecedor)
        .mutation(({ ctx, input }) => {
          if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          return regra(() => portalFornecedores.solicitarCorrecao(ctx.tenantId, input, autor(ctx)));
        }),
      compararVersoesProposta: procedimentoComPermissao("construtora.ler")
        .input(entradaComparacaoVersoes)
        .query(({ ctx, input }) => regra(() => comparacaoVersoes.consultar(ctx.tenantId, input))),
      baixarComparacaoVersoesPdf: procedimentoComPermissao("construtora.ler")
        .input(entradaComparacaoVersoes)
        .query(({ ctx, input }) =>
          regra(async () => {
            const dados = await comparacaoVersoes.consultar(ctx.tenantId, input);
            const arquivos = dados.anexos.flatMap(({ anterior, atual }) => [
              ...(anterior ? [{ arquivo: anterior, versao: input.anterior }] : []),
              ...(atual ? [{ arquivo: atual, versao: input.atual }] : []),
            ]);
            if (arquivos.reduce((total, { arquivo }) => total + arquivo.bytes, 0) > 22 * 1024 * 1024)
              throw Error("Os anexos ultrapassam 22 MB. Baixe os arquivos pelo histórico da proposta.");
            const originais = [];
            for (const [indice, { arquivo, versao }] of arquivos.entries()) {
              const original = await portalFornecedores.baixarEquipe(
                ctx.tenantId,
                input.conviteId,
                arquivo.id,
                autor(ctx),
              );
              if (original.hash !== arquivo.hash) throw Error("O anexo diverge da versão registrada.");
              originais.push({
                nome: `V${versao} - ${indice + 1} - ${arquivo.nome.replace(/[\\/]/g, "_")}`,
                mime: original.mime,
                bytes: Buffer.from(original.conteudoBase64, "base64"),
              });
            }
            const pdf = await gerarPdfComparacaoVersoes(dados, originais);
            return {
              nome: `comparacao-proposta-v${input.anterior}-v${input.atual}.pdf`,
              conteudoBase64: pdf.toString("base64"),
            };
          }),
        ),
      analisarVersoesProposta: procedimentoComPermissao("construtora.orcar")
        .input(entradaComparacaoVersoes)
        .mutation(({ ctx, input }) => {
          exigir(ctx, "ia.usar");
          if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          return regra(() => comparacaoVersoes.analisar(ctx.tenantId, input, autor(ctx)));
        }),
      aprovarConferenciaVersoes: procedimentoComPermissao("construtora.orcar")
        .input(entradaAprovacaoVersoes)
        .mutation(({ ctx, input }) => {
          if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          return regra(() => comparacaoVersoes.aprovar(ctx.tenantId, input, autor(ctx)));
        }),
      historicoPropostaFornecedor: procedimentoComPermissao("construtora.ler")
        .input(filtrosHistoricoFornecedor.extend({ conviteId: z.string().regex(/^[a-f0-9]{64}$/) }))
        .query(({ ctx, input }) => {
          const { conviteId, ...filtros } = input;
          return regra(() => portalFornecedores.historico(ctx.tenantId, conviteId, filtros));
        }),
      compararVersoesPropostaFornecedor: procedimentoComPermissao("construtora.ler")
        .input(z.object({ conviteId: z.string().regex(/^[a-f0-9]{64}$/) }).strict())
        .query(({ ctx, input }) => regra(() => portalFornecedores.compararVersoes(ctx.tenantId, input.conviteId))),
      revogarConviteFornecedor: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.string().regex(/^[a-f0-9]{64}$/) }).strict())
        .mutation(({ ctx, input }) => portalFornecedores.revogar(ctx.tenantId, input.id, autor(ctx))),
      baixarAnexoFornecedor: procedimentoComPermissao("construtora.ler")
        .input(z.object({ conviteId: z.string().regex(/^[a-f0-9]{64}$/), anexoId: z.uuid() }).strict())
        .mutation(({ ctx, input }) =>
          portalFornecedores.baixarEquipe(ctx.tenantId, input.conviteId, input.anexoId, autor(ctx)),
        ),
      fornecedoresRegionais: procedimentoComPermissao("construtora.ler").query(({ ctx }) =>
        fornecedoresRegionais.listar(ctx.tenantId),
      ),
      salvarFornecedorRegional: procedimentoComPermissao("construtora.orcar")
        .input(entradaFornecedorRegional)
        .mutation(({ ctx, input }) => regra(() => fornecedoresRegionais.salvar(ctx.tenantId, input, autor(ctx)))),
      fornecedoresHomologados: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
        AvaliadorFornecedores.listarFornecedoresHomologadosAsync(ctx.tenantId),
      ),
      homologarFornecedorPorCnpjReal: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            cnpj: z.string(),
            categoriaPrincipal: z.string().optional(),
            marcasDistribuidas: z.array(z.string()).optional(),
          }),
        )
        .mutation(({ ctx, input }) => AvaliadorFornecedores.homologarFornecedorPorCnpjReal(ctx.tenantId, input)),
      catalogoFornecedores: procedimentoEvidenciaDemonstrativa("construtora.ler").query(() => ({
        marketplaces: process.env.NODE_ENV === "test" ? CANAIS_MARKETPLACE_INTEGRADOS : [],
        regionais: process.env.NODE_ENV === "test" ? EMPRESAS_REGIONAIS_TANGARA_MT : [],
        todos: process.env.NODE_ENV === "test" ? TODOS_FORNECEDORES_CATALOGO : [],
      })),
      rfqs: procedimentoEvidenciaDemonstrativa("construtora.ler").query(({ ctx }) =>
        RepositorioCotacoesRfq.listar(ctx.tenantId),
      ),
      criarRfq: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(rfqCriarSchema)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const rfq = await RepositorioCotacoesRfq.criarRfq(ctx.tenantId, e.id, input);
          await ctx.eventos.publicar("construtora.compras.rfq_disparada", ctx.tenantId, {
            rfqId: rfq.id,
            numero: rfq.numero,
            obraId: rfq.obraId,
            itensCount: rfq.itens.length,
            canaisNotificados: rfq.canaisNotificados,
          });
          return rfq;
        }),
      propostas: procedimentoEvidenciaDemonstrativa("construtora.ler")
        .input(z.object({ rfqId: z.string().optional() }).optional())
        .query(({ ctx, input }) => AnalisadorPropostasIa.listar(ctx.tenantId, input?.rfqId)),
      ingerirProposta: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(propostaIngerirSchema)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const prop = await AnalisadorPropostasIa.ingerirProposta(ctx.tenantId, e.id, input);
          await ctx.eventos.publicar("construtora.compras.proposta_analisada", ctx.tenantId, {
            propostaId: prop.id,
            rfqId: prop.rfqId,
            fornecedorNome: prop.fornecedorNome,
            valorTotalCentavos: prop.valorTotalPropostaCentavos,
            scoreGlobal: prop.scoreFornecedor.scoreGlobal,
            classificacaoIa: prop.parecerIa?.classificacao ?? "recomendada",
          });
          return prop;
        }),
      adjudicarProposta: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(z.object({ propostaId: z.string() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await AnalisadorPropostasIa.adjudicarProposta(
            ctx.tenantId,
            e.id,
            input.propostaId,
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          );
          await ctx.eventos.publicar("construtora.compras.proposta_adjudicada", ctx.tenantId, {
            propostaId: res.proposta.id,
            pedidoId: res.pedido.id,
            pedidoNumero: res.pedido.numero,
            fornecedorNome: res.pedido.fornecedorNome,
            valorTotalCentavos: res.pedido.valorTotalCentavos,
          });
          return res;
        }),
      gerarMinutaContrato: procedimentoDemonstracao("construtora.orcar")
        .input(entradaGerarMinuta)
        .mutation(({ ctx, input }) =>
          GeradorMinutasContratos.gerarMinuta(ctx.tenantId, input, (tipo, tId, dados) =>
            ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      calcularViabilidadeFinanceira: procedimentoComPermissao("construtora.orcar")
        .input(entradaViabilidadeFinanceira)
        .mutation(async ({ input }) => MotorViabilidadeFinanceira.calcularComLlm(input)),
      auditarContratoJuridico: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(entradaAuditarContrato)
        .mutation(async ({ input }) => AuditorJuridicoContratos.auditarComLlm(input)),
      listarMinutas: procedimentoDemonstracao("construtora.ler")
        .input(
          z
            .object({
              unidade: z.enum(UNIDADES_MINUTA).optional(),
              tipo: z.enum(TIPOS_MINUTA).optional(),
              status: z.enum(STATUS_CICLO_MINUTA).optional(),
              obraId: z.string().optional(),
            })
            .optional(),
        )
        .query(({ ctx, input }) => GeradorMinutasContratos.listarMinutas(ctx.tenantId, input)),
      obterMinutaPorId: procedimentoDemonstracao("construtora.ler")
        .input(z.object({ id: z.string() }).strict())
        .query(({ ctx, input }) => GeradorMinutasContratos.obterPorId(ctx.tenantId, input.id)),
      aprovarMinutaContrato: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            minutaId: z.string(),
            aprovadorNome: z.string(),
            aprovadorCargo: z.string().optional(),
            biometria: z.string().optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          GeradorMinutasContratos.aprovarMinuta(
            ctx.tenantId,
            input.minutaId,
            {
              aprovadorNome: input.aprovadorNome,
              aprovadorCargo: input.aprovadorCargo,
              biometria: input.biometria,
            },
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      listarMinutasOperacionais: procedimentoComPermissao("construtora.ler")
        .input(
          z
            .object({
              unidade: z.enum(UNIDADES_MINUTA).optional(),
              tipo: z.enum(TIPOS_MINUTA).optional(),
              status: z.enum(STATUS_CICLO_MINUTA).optional(),
              obraId: z.string().optional(),
            })
            .optional(),
        )
        .query(({ ctx, input }) => GeradorMinutasContratos.listarMinutas(ctx.tenantId, input)),
      gerarMinutaOperacional: procedimentoComPermissao("construtora.orcar")
        .input(entradaGerarMinuta)
        .mutation(({ ctx, input }) =>
          GeradorMinutasContratos.gerarMinuta(ctx.tenantId, input, (tipo, tId, dados) =>
            ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      aprovarMinutaOperacional: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            minutaId: z.string(),
            aprovadorNome: z.string(),
            aprovadorCargo: z.string().optional(),
            biometria: z.string().optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          GeradorMinutasContratos.aprovarMinuta(
            ctx.tenantId,
            input.minutaId,
            {
              aprovadorNome: input.aprovadorNome,
              aprovadorCargo: input.aprovadorCargo,
              biometria: input.biometria,
            },
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      assinarMinutaOperacional: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            minutaId: z.string(),
            ip: z.string().optional(),
            protocolo: z.string().optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          GeradorMinutasContratos.assinarDigitalmenteMinuta(
            ctx.tenantId,
            input.minutaId,
            { ip: input.ip, protocolo: input.protocolo },
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      assinarEletronicaAvancada: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(entradaAssinarAvancada)
        .mutation(async ({ ctx, input }) => {
          const res = await ServicoAssinaturaAvancada.assinar(ctx.tenantId, usuarioDaSessao(ctx), input);
          await ctx.eventos.publicar("construtora.contratos.minuta_assinada_avancada", ctx.tenantId, {
            envelopeId: res.envelopeId,
            numeroContrato: res.numeroContrato,
            hashSha256Minuta: res.hashSha256Minuta,
            signatario: res.signatario.nome,
          });
          return res;
        }),
      assinarContratoProducao: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(entradaAssinarAvancada)
        .mutation(async ({ ctx, input }) => {
          let envelopeCodigoPublico = input.envelopeCodigoPublico;
          let sha256PdfFinal = input.sha256PdfFinal;
          if (!envelopeCodigoPublico && ctx.servicos.existe("documentos.assinaturas")) {
            try {
              const servicoAssinaturas = ctx.servicos.obter<{
                criarEAssinarDireto: (
                  tenant: string,
                  autor: string,
                  entrada: {
                    titulo: string;
                    empresaNome?: string;
                    texto: string;
                    ordem?: "paralela" | "sequencial";
                    prazoDias?: number;
                    signatarios: Array<{
                      nome: string;
                      cpf: string;
                      email?: string | null;
                      papel: string;
                      canal: "presencial" | "email" | "whatsapp";
                    }>;
                  },
                ) => Promise<{ envelope: { id: string; codigo: string; sha256Final: string | null } }>;
              }>("documentos.assinaturas");
              const docCriado = await servicoAssinaturas.criarEAssinarDireto(ctx.tenantId, usuarioDaSessao(ctx), {
                titulo: `${input.numeroContrato} - ${input.tituloContrato}`.slice(0, 160),
                empresaNome: "Guimarães Construtora & Engenharia",
                texto: input.conteudoMinuta.slice(0, 240_000),
                ordem: "paralela",
                prazoDias: 15,
                signatarios: [
                  {
                    nome: input.signatarioNome,
                    cpf: input.signatarioDocumento.replace(/\D/g, "").slice(0, 11),
                    email: input.signatarioEmail ?? null,
                    papel: input.signatarioCargo || "Signatário Autenticado",
                    canal: "presencial",
                  },
                ],
              });
              envelopeCodigoPublico = docCriado.envelope.codigo;
              if (docCriado.envelope.sha256Final) sha256PdfFinal = docCriado.envelope.sha256Final;
            } catch {
              // Mantém assinatura avançada mesmo se o gerador PDF complementar falhar
            }
          }
          const res = await ServicoAssinaturaAvancada.assinar(ctx.tenantId, usuarioDaSessao(ctx), {
            ...input,
            envelopeCodigoPublico,
            sha256PdfFinal,
          });
          await ctx.eventos.publicar("construtora.contratos.minuta_assinada_avancada", ctx.tenantId, {
            envelopeId: res.envelopeId,
            numeroContrato: res.numeroContrato,
            hashSha256Minuta: res.hashSha256Minuta,
            signatario: res.signatario.nome,
          });
          return res;
        }),
      /** Situação real do selo ICP-Brasil (certificado A1 da empresa e ACT), lida do módulo Documentos. */
      situacaoSeloIcp: procedimentoComPermissao("construtora.ler").query(async ({ ctx }): Promise<SituacaoSeloIcp> => {
        if (!ctx.servicos.existe(NOME_SERVICO_ASSINATURA_CONTRATOS))
          return {
            certificadoConfigurado: false,
            origem: null,
            titular: null,
            emissor: null,
            validoAte: null,
            diasParaVencer: null,
            situacao: "ausente",
            cadeiaIcpBrasilVerificada: false,
            carimboTempoConfigurado: false,
            assinaturaDisponivel: false,
          };
        return ctx.servicos.obter<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS).situacao(ctx);
      }),
      /**
       * Envia a minuta para assinatura pelo módulo Documentos: cada signatário assina pelo próprio link com código,
       * e o PDF final recebe o selo do certificado A1 da empresa (e o carimbo da ACT, quando contratada).
       */
      enviarContratoAssinaturaIcp: procedimentoComPermissao("construtora.orcar")
        .input(
          z
            .object({
              numeroContrato: z.string().trim().min(1).max(60),
              tituloContrato: z.string().trim().min(3).max(120),
              conteudoMinuta: z.string().trim().min(50).max(240_000),
              signatarios: z
                .array(
                  z
                    .object({
                      nome: z.string().trim().min(3).max(120),
                      cpf: z.string().trim().min(11).max(14),
                      papel: z.string().trim().min(2).max(80),
                      canal: z.enum(["email", "presencial"]),
                      email: z.string().trim().email().max(160).nullish(),
                    })
                    .strict(),
                )
                .min(1)
                .max(10),
            })
            .strict(),
        )
        .mutation(async ({ ctx, input }) => {
          if (!ctx.servicos.existe(NOME_SERVICO_ASSINATURA_CONTRATOS))
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "O módulo Documentos não está ligado: não há como assinar com o certificado da empresa.",
            });
          const r = await ctx.servicos.obter<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS).criar(ctx, {
            titulo: `${input.numeroContrato} - ${input.tituloContrato}`.slice(0, 160),
            texto: input.conteudoMinuta,
            empresaNome: "Guimarães Construtora & Engenharia",
            prazoDias: 15,
            signatarios: input.signatarios.map((s) => ({ ...s, email: s.email ?? null })),
          });
          await ctx.eventos.publicar("construtora.contratos.enviado_assinatura_icp", ctx.tenantId, {
            envelopeId: r.id,
            codigo: r.codigo,
            numeroContrato: input.numeroContrato,
            signatarios: input.signatarios.length,
          });
          return r;
        }),
      consultarAssinaturaIcp: procedimentoComPermissao("construtora.ler")
        .input(z.object({ id: z.string().uuid() }).strict())
        .query(({ ctx, input }) => {
          if (!ctx.servicos.existe(NOME_SERVICO_ASSINATURA_CONTRATOS))
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "O módulo Documentos não está ligado." });
          return ctx.servicos
            .obter<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS)
            .consultar(ctx, input.id);
        }),
      carimbarAssinaturaIcp: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.string().uuid() }).strict())
        .mutation(({ ctx, input }) => {
          if (!ctx.servicos.existe(NOME_SERVICO_ASSINATURA_CONTRATOS))
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "O módulo Documentos não está ligado." });
          return ctx.servicos
            .obter<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS)
            .carimbar(ctx, input.id);
        }),
      consultarEnvelopeAssinatura: procedimentoDemonstracao("construtora.ler")
        .input(z.object({ envelopeId: z.string() }))
        .query(({ ctx, input }) => ServicoAssinaturaAvancada.consultarEnvelope(input.envelopeId, ctx.tenantId)),
      gerarDesafioWebAuthn: procedimentoEvidenciaDemonstrativa("construtora.ler")
        .input(entradaGerarDesafioWebAuthn)
        .mutation(({ ctx, input }) => ServicoWebAuthnBiometria.gerarDesafio(ctx.tenantId, usuarioDaSessao(ctx), input)),
      verificarAssinaturaWebAuthn: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(entradaVerificarWebAuthn)
        .mutation(({ ctx, input }) =>
          ServicoWebAuthnBiometria.verificarAssinatura(ctx.tenantId, usuarioDaSessao(ctx), input),
        ),
      assinarMinutaContrato: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            minutaId: z.string(),
            ip: z.string().optional(),
            protocolo: z.string().optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          GeradorMinutasContratos.assinarDigitalmenteMinuta(
            ctx.tenantId,
            input.minutaId,
            { ip: input.ip, protocolo: input.protocolo },
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      atualizarRastreamentoPedido: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            pedidoId: z.string(),
            statusLogistico: z.enum([
              "aguardando_faturamento",
              "nf_emitida",
              "em_separacao_cd",
              "despachado",
              "em_transito_mt",
              "posto_fiscal_sefaz",
              "saiu_para_entrega",
              "entregue_canteiro",
              "conferido_aceite",
            ]),
            descricaoEvento: z.string(),
            cidadeUf: z.string().default("Tangará da Serra - MT"),
          }),
        )
        .mutation(({ ctx, input }) =>
          RepositorioPedidosCompra.atualizarRastreamentoLogistico(
            ctx.tenantId,
            input.pedidoId,
            {
              statusLogistico: input.statusLogistico,
              descricaoEvento: input.descricaoEvento,
              cidadeUf: input.cidadeUf,
            },
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      confirmarRecebimentoCanteiro: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            pedidoId: z.string(),
            recebidoPorNome: z.string(),
            recebidoPorCargo: z.string().default("Mestre de Obras"),
          }),
        )
        .mutation(({ ctx, input }) =>
          RepositorioPedidosCompra.confirmarRecebimentoCanteiro(
            ctx.tenantId,
            input.pedidoId,
            input.recebidoPorNome,
            input.recebidoPorCargo,
            (tipo, tId, dados) => ctx.eventos.publicar(tipo, tId, dados),
          ),
        ),
      listarEventosSincronizacao: procedimentoComPermissao("construtora.ler")
        .input(
          z
            .object({
              origem: z.string().optional(),
              destino: z.string().optional(),
              tipo: z.string().optional(),
              limite: z.number().int().positive().max(100).optional(),
            })
            .optional(),
        )
        .query(({ ctx, input }) => ServicoSincronizacaoEventosInternos.listarEventos(ctx.tenantId, input)),
      metricasSincronizacao: procedimentoComPermissao("construtora.ler").query(({ ctx }) =>
        ServicoSincronizacaoEventosInternos.obterMetricas(ctx.tenantId),
      ),
      despacharEventoSincronizacao: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            tipo: z.string(),
            origem: z.enum(["nossaguimaraes_construtora", "nossagente_rh", "ultra_operacoes"]),
            destino: z.enum(["nossaguimaraes_construtora", "nossagente_rh", "ultra_operacoes", "todos"]),
            aggregateId: z.string().optional(),
            payload: z.record(z.string(), z.unknown()),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          ServicoSincronizacaoEventosInternos.configurar(config.repositorio, ctx.eventos);
          return ServicoSincronizacaoEventosInternos.despacharEvento(ctx.tenantId, input);
        }),
      listarCopiasSeguras: procedimentoComPermissao("construtora.ler")
        .input(
          z
            .object({
              categoria: z.enum(CATEGORIAS_COPIA_SEGURA).optional(),
              obraId: z.string().optional(),
              pedidoId: z.string().optional(),
              limite: z.number().int().positive().max(100).optional(),
            })
            .optional(),
        )
        .query(({ ctx, input }) => ArmazenamentoSeguroArquivos.listarCopias(ctx.tenantId, input)),
      salvarCopiaSegura: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            categoria: z.enum(CATEGORIAS_COPIA_SEGURA),
            nomeArquivo: z.string(),
            mimeType: z.string(),
            dadosBase64: z.string(),
            obraId: z.string().optional(),
            pedidoId: z.string().optional(),
            metadados: z.record(z.string(), z.unknown()).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          ArmazenamentoSeguroArquivos.configurar(config.repositorio, ctx.eventos);
          return ArmazenamentoSeguroArquivos.salvarCopia(ctx.tenantId, input);
        }),
      obterCopiaSegura: procedimentoComPermissao("construtora.ler")
        .input(z.object({ id: z.string().uuid() }))
        .query(({ ctx, input }) => ArmazenamentoSeguroArquivos.obterCopia(ctx.tenantId, input.id)),
      listarPolosRegionaisMt: procedimentoComPermissao("construtora.ler").query(() => POLOS_REGIONAIS_MT),
      validarChaveNfeSefazMt: procedimentoComPermissao("construtora.ler")
        .input(entradaValidarNfeSchema)
        .mutation(({ input }) => validarChaveNfeSefazMt(input.chaveAcesso)),
      calcularDifalMt: procedimentoComPermissao("construtora.ler")
        .input(entradaCalculoDifalSchema)
        .query(({ input }) => calcularDifalMt(input)),
      consultarEstoqueAlmoxarifadoUltra: procedimentoComPermissao("construtora.ler")
        .input(entradaConsultaEstoqueUltraSchema)
        .query(({ input }) => consultarEstoqueAlmoxarifadoUltra(input.termoOuSku, input.quantidadeSolicitada)),
      solicitarTransferenciaEstoqueUltra: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            idItemEstoque: z.string(),
            sku: z.string(),
            quantidade: z.number().int().positive(),
            canteiroDestino: z.string(),
            justificativa: z.string().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          ServicoSincronizacaoEventosInternos.configurar(config.repositorio, ctx.eventos);
          return ServicoSincronizacaoEventosInternos.despacharEvento(ctx.tenantId, {
            tipo: "ultra.estoque.transferencia_solicitada",
            origem: "nossaguimaraes_construtora",
            destino: "ultra_operacoes",
            aggregateId: input.sku,
            payload: {
              ...input,
              solicitadoPor: ctx.usuarioId || "comprador_autonomo_ia",
              dataSolicitacao: new Date().toISOString(),
            },
          });
        }),
      integracoesCanteiroStatus: procedimentoComPermissao("construtora.ler").query(({ ctx }) => {
        ServicoIntegracoesConstrutora.configurar(config.repositorio, ctx.eventos);
        return ServicoIntegracoesConstrutora.obterStatusIntegracoes(ctx.tenantId);
      }),
      consultarClimaCanteiro: procedimentoComPermissao("construtora.ler")
        .input(z.object({ municipio: z.string().optional(), uf: z.string().optional() }).optional())
        .query(({ input }) => ServicoIntegracoesConstrutora.obterTelemetriaClimatica(input?.municipio, input?.uf)),
      listarLaudosFck: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
        ServicoIntegracoesConstrutora.configurar(config.repositorio, ctx.eventos);
        return ServicoIntegracoesConstrutora.listarLaudosFck(ctx.tenantId);
      }),
      registrarLaudoFck: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            obraId: z.string(),
            obraNome: z.string(),
            elementoEstrutural: z.string(),
            notaFiscalConcreto: z.string(),
            usinaFornecedora: z.string(),
            traçoConcreto: z.string(),
            fckProjetoMpa: z.number().positive(),
            slumpTestMedidoCm: z.number().positive(),
            slumpTestEspecificadoCm: z.string(),
            dataMoldagem: z.string(),
            fck7diasMpa: z.number().positive(),
            fck14diasMpa: z.number().positive().optional(),
            fck28diasMpa: z.number().positive().optional(),
            responsavelTecnicoCrea: z.string(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          ServicoIntegracoesConstrutora.configurar(config.repositorio, ctx.eventos);
          return ServicoIntegracoesConstrutora.registrarLaudoFck(ctx.tenantId, input);
        }),
      listarEntradasNfeUltra: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
        ServicoIntegracoesConstrutora.configurar(config.repositorio, ctx.eventos);
        return ServicoIntegracoesConstrutora.listarEntradasNfeUltra(ctx.tenantId);
      }),
      registrarEntradaNfeUltra: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            chaveNfeSefaz: z.string().length(44),
            numeroNfe: z.string(),
            fornecedorNome: z.string(),
            fornecedorCnpj: z.string(),
            pedidoCompraId: z.string(),
            pedidoCompraNumero: z.string(),
            obraId: z.string(),
            dataEmissao: z.string(),
            valorTotalCentavos: z.number().int().positive(),
            itens: z.array(
              z.object({
                sku: z.string(),
                descricao: z.string(),
                quantidadePedido: z.number().positive(),
                quantidadeNfe: z.number().positive(),
                quantidadeEntregue: z.number().positive(),
                unidade: z.string(),
              }),
            ),
            conferidoPorColaboradorNossaGente: z.string(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          ServicoIntegracoesConstrutora.configurar(config.repositorio, ctx.eventos);
          return ServicoIntegracoesConstrutora.registrarEntradaNfeUltra(ctx.tenantId, input);
        }),
      executarSondaIntegracao: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ integracaoId: z.string() }))
        .mutation(async ({ ctx, input }) => {
          ServicoIntegracoesConstrutora.configurar(config.repositorio, ctx.eventos);
          return ServicoIntegracoesConstrutora.executarSonda(ctx.tenantId, input.integracaoId);
        }),
      executarTodasSondasIntegracao: procedimentoComPermissao("construtora.orcar").mutation(async ({ ctx }) => {
        ServicoIntegracoesConstrutora.configurar(config.repositorio, ctx.eventos);
        return ServicoIntegracoesConstrutora.executarTodasSondas(ctx.tenantId);
      }),
      listarModelosLlm: procedimentoComPermissao("construtora.ler").query(() =>
        OrquestradorLlmMultimodal.listarModelos(),
      ),
      listarModelosOpenEFree: procedimentoComPermissao("construtora.ler").query(() =>
        OrquestradorLlmMultimodal.listarModelosOpenEFree(),
      ),
      /** Consulta real das APIs do Google Cloud com a identidade do serviço (cache de 30 s). */
      obterStatusInfraestruturaGcp: procedimentoDemonstracao("construtora.ler").query(() => diagnosticarGcp()),
      carimbarPedido: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.string().uuid() }).strict())
        .mutation(async ({ ctx, input }) => {
          const usuarioId = ctx.usuarioId;
          if (!usuarioId) throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão individual necessária." });
          const empresaAtiva = await empresa(ctx.tenantId);
          const act = lerConfiguracaoCarimboTempo();
          if (config.repositorio.modo !== "postgres" || !act) {
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "Autoridade de carimbo ainda não configurada.",
            });
          }

          return config.repositorio.transacao(normalizarTenantUuid(ctx.tenantId), async (tx) => {
            const pedido = await tx.obter<Record<string, unknown>>("compras_pedido", input.id, empresaAtiva.id);
            if (!pedido) throw new TRPCError({ code: "NOT_FOUND", message: "Pedido de compra não encontrado." });
            const hash = calcularHashSha256Canonico(pedido);
            const chave = `${input.id}:${hash}`;
            type Carimbo = Awaited<ReturnType<typeof solicitarCarimboTempo>>;
            const anterior = await tx.obter<Carimbo>("compras_pedido_carimbo", chave, empresaAtiva.id);
            if (anterior) {
              return {
                hashSha256Documento: anterior.hashSha256Documento,
                politicaCarimboOid: anterior.politicaCarimboOid,
                dataHoraUtc: anterior.dataHoraUtc,
                tokenCarimboTempoDerBase64: anterior.tokenCarimboTempoDerBase64,
              };
            }
            let carimbo: Carimbo;
            try {
              carimbo = await solicitarCarimboTempo(hash, act);
            } catch {
              throw new TRPCError({
                code: "BAD_GATEWAY",
                message: "A autoridade não entregou um carimbo verificável.",
              });
            }
            await tx.salvar("compras_pedido_carimbo", chave, empresaAtiva.id, { ...carimbo, pedido, usuarioId });
            return carimbo;
          });
        }),
      verificarCarimboTempoIcp: procedimentoComPermissao("construtora.ler")
        .input(
          z.object({
            hashSha256Documento: z.string().regex(/^[0-9a-f]{64}$/i),
            tokenCarimboTempoDerBase64: z.string().max(174764).optional(),
            assinaturaDigitalCmsBase64: z.string().max(174764).optional(),
          }),
        )
        .mutation(({ input }) =>
          verificarCarimboTempoEAssinatura(
            input.hashSha256Documento,
            input.tokenCarimboTempoDerBase64,
            input.assinaturaDigitalCmsBase64,
          ),
        ),
      gerarSignedUrlUploadGcs: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            nomeArquivo: z.string().min(1),
            tamanhoBytes: z.number().positive(),
            tipoMime: z.string(),
            obraId: z.string().optional(),
            pastaDestino: z.string().optional(),
          }),
        )
        .mutation(({ ctx, input }) => ServicosGcpIntegrados.gerarSignedUrlUploadGcs(input, ctx.tenantId)),
      executarPromptLlm: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            prompt: z.string().min(1),
            modeloId: z.string().optional(),
            sistema: z.string().optional(),
            temperatura: z.number().optional(),
            maxTokens: z.number().optional(),
          }),
        )
        .mutation(({ input }) => OrquestradorLlmMultimodal.executar(input)),
      gerarRoteiroVideoObra: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            obraNome: z.string().min(2),
            estagio: z.string().default("Estrutura e Alvenaria"),
            insumosPrincipais: z.array(z.string()).default([]),
            formato: z.enum(["16:9_landscape", "9:16_reels_shorts"]).default("16:9_landscape"),
          }),
        )
        .mutation(({ input }) =>
          OrquestradorLlmMultimodal.gerarRoteiroVideoObra(
            input.obraNome,
            input.estagio,
            input.insumosPrincipais,
            input.formato,
          ),
        ),
      listarProjetosVideos: procedimentoComPermissao("construtora.ler")
        .input(z.object({ obraId: z.string().optional() }).optional())
        .query(({ ctx, input }) => PipelineVideosEngenharia.listar(ctx.tenantId, input?.obraId)),
      criarProjetoVideo: procedimentoComPermissao("construtora.orcar")
        .input(criarProjetoVideoSchema)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return PipelineVideosEngenharia.criarProjeto(ctx.tenantId, e.id, input);
        }),
      renderizarVideoObra: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ id: z.string() }))
        .mutation(({ ctx, input }) => PipelineVideosEngenharia.renderizarVideo(ctx.tenantId, input.id)),
      // Rotas da Central de Aprovações Unificada (Cross-Business)
      listarAprovacoes: procedimentoEvidenciaDemonstrativa("construtora.ler")
        .input(
          z
            .object({
              business: businessAprovacaoSchema.optional(),
              urgencia: urgenciaAprovacaoSchema.optional(),
              status: statusAprovacaoSchema.optional(),
              busca: z.string().optional(),
            })
            .optional(),
        )
        .query(({ ctx, input }) => CentralAprovacoesService.listar(ctx.tenantId, input)),
      obterMetricasAprovacoes: procedimentoEvidenciaDemonstrativa("construtora.ler").query(({ ctx }) =>
        CentralAprovacoesService.obterMetricas(ctx.tenantId),
      ),
      aprovarIndividualAprovacao: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            id: z.string(),
            autor: z.object({
              nome: z.string().max(120).optional(),
              cargo: z.string().max(120).optional(),
              metodo: z.enum(["individual", "lote", "facial_whatsapp", "biometria_apple"]).optional(),
            }),
          }),
        )
        .mutation(({ ctx, input }) =>
          CentralAprovacoesService.aprovarIndividual(ctx.tenantId, input.id, autorDaSessao(ctx, input.autor)),
        ),
      aprovarEmLoteAprovacoes: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            ids: z.array(z.string()),
            autor: z.object({
              nome: z.string().max(120).optional(),
              cargo: z.string().max(120).optional(),
              metodo: z.enum(["individual", "lote", "facial_whatsapp", "biometria_apple"]).optional(),
            }),
          }),
        )
        .mutation(({ ctx, input }) =>
          CentralAprovacoesService.aprovarEmLote(ctx.tenantId, input.ids, autorDaSessao(ctx, input.autor)),
        ),
      rejeitarAprovacao: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            id: z.string(),
            motivo: z.string().min(3),
            autor: z
              .object({
                nome: z.string().max(120).optional(),
                cargo: z.string().max(120).optional(),
              })
              .optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          CentralAprovacoesService.rejeitar(ctx.tenantId, input.id, input.motivo, autorDaSessao(ctx, input.autor)),
        ),
      // Rotas da Agenda Google do Grupo
      listarAgendaGoogle: procedimentoDemonstracao("construtora.ler")
        .input(
          z
            .object({
              dia: z.string().optional(),
              business: businessAgendaSchema.optional(),
              equipe: z.enum(["corretores", "engenharia", "otica", "midia"]).optional(),
              status: statusCompromissoSchema.optional(),
              responsavelId: z.string().optional(),
            })
            .optional(),
        )
        .query(({ ctx, input }) => AgendaGoogleGrupoService.listar(ctx.tenantId, input)),
      criarCompromissoAgenda: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            titulo: z.string().min(3),
            business: businessAgendaSchema,
            categoria: z.string(),
            inicio: z.string(),
            fim: z.string(),
            dia: z.string(),
            responsavel: z.object({
              id: z.string(),
              nome: z.string(),
              cargo: z.string(),
              equipe: z.enum(["corretores", "engenharia", "otica", "midia"]),
              avatar: z.string().optional(),
              cor: z.string().optional(),
            }),
            clienteOuFornecedor: z
              .object({
                nome: z.string(),
                telefone: z.string().optional(),
                documento: z.string().optional(),
                tipo: z.enum(["cliente", "fornecedor", "empreiteiro", "paciente"]).optional(),
              })
              .optional(),
            local: z.string(),
            status: statusCompromissoSchema,
            observacoes: z.string().optional(),
            lembreteMinutosAntes: z.number().default(30),
          }),
        )
        .mutation(({ ctx, input }) => AgendaGoogleGrupoService.criar(ctx.tenantId, input)),
      atualizarStatusCompromissoAgenda: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            id: z.string(),
            status: statusCompromissoSchema,
          }),
        )
        .mutation(({ ctx, input }) => AgendaGoogleGrupoService.atualizarStatus(ctx.tenantId, input.id, input.status)),
      exportarIcsAgenda: procedimentoDemonstracao("construtora.ler").query(async ({ ctx }) => {
        const itens = await AgendaGoogleGrupoService.listar(ctx.tenantId);
        return {
          conteudoIcs: AgendaGoogleGrupoService.exportarIcs(itens),
          totalCompromissos: itens.length,
        };
      }),
      // Rotas da Gestão Financeira de Obras, Medições e CNDs (Onda 7)
      auditarCndsFornecedor: procedimentoDemonstracao("construtora.ler")
        .input(z.object({ cnpj: z.string() }))
        .query(({ input }) => ServicoGestaoFinanceiraMedicoes.auditarCnds(input.cnpj)),
      listarMedicoesCampo: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
        ServicoGestaoFinanceiraMedicoes.listarMedicoes(ctx.tenantId),
      ),
      liquidarMedicaoCampo: procedimentoDemonstracao("construtora.orcar")
        .input(z.object({ medicaoId: z.string(), aprovadorNome: z.string().max(120).optional() }))
        .mutation(({ ctx, input }) =>
          ServicoGestaoFinanceiraMedicoes.liquidarMedicao(
            input.medicaoId,
            autorDaSessao(ctx, { nome: input.aprovadorNome }).nome,
            ctx.eventos,
          ),
        ),
      resumoFinanceiroObras: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
        ServicoGestaoFinanceiraMedicoes.obterResumoFinanceiroObras(ctx.tenantId),
      ),
      // Rotas do Dossiê Executivo de Compras, Curva S e Voz IA (Onda 10)
      extrairRequisicaoVozIa: procedimentoDemonstracao("construtora.orcar")
        .input(z.object({ textoOuTranscricao: z.string(), obraSugestao: z.string().optional() }))
        .mutation(({ input }) => extrairRequisicaoPorVozOuTextoIa(input)),
      obterCurvaSObras: procedimentoDemonstracao("construtora.ler").query(() => obterCurvaSObrasGuimaraes()),
      gerarDossieExecutivo: procedimentoDemonstracao("construtora.ler")
        .input(z.custom<DadosDossieExecutivo>())
        .mutation(({ input }) => ({
          html: gerarDossieExecutivoHtml(input),
          whatsappTexto: gerarMensagemWhatsAppDossie(input),
        })),
      // Rotas de Modelos LLM Expandidos, Hub MCP e Checkout Realista (Onda 11)
      catalogoExpandidoLlms: procedimentoDemonstracao("construtora.ler").query(() => CATALOGO_EXPANDIDO_LLMS),
      benchmarkingLlm: procedimentoDemonstracao("construtora.orcar")
        .input(z.object({ modeloId: z.string(), prompt: z.string() }))
        .mutation(({ ctx, input }) => executarBenchmarkingLlmReal(ctx.tenantId, input.modeloId, input.prompt)),
      servidoresMcp: procedimentoDemonstracao("construtora.ler").query(() => ({
        servidores: SERVIDORES_MCP_CONECTADOS,
        ferramentas: FERRAMENTAS_MCP_DISPONIVEIS,
      })),
      executarMcp: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            servidorId: z.string(),
            ferramentaNome: z.string(),
            parametros: z.record(z.string(), z.unknown()),
          }),
        )
        .mutation(({ ctx, input }) =>
          executarFerramentaMcpReal(
            ctx.tenantId,
            input.servidorId,
            input.ferramentaNome,
            input.parametros as Record<string, unknown>,
          ),
        ),
      emitirOrdemCompra: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            obraDestino: z.string(),
            fornecedorNome: z.string(),
            fornecedorCnpj: z.string(),
            canalOrigem: z.string(),
            itens: z.array(
              z.object({
                sku: z.string(),
                descricao: z.string(),
                quantidade: z.number().positive(),
                unidade: z.string(),
                precoUnitarioReais: z.number().nonnegative(),
                totalReais: z.number().nonnegative(),
              }),
            ),
            freteReais: z.number().nonnegative().default(0),
            difalReais: z.number().nonnegative().default(0),
            condicaoPagamento: z.enum(["PIX_IMEDIATO", "BOLETO_FATURADO_28D", "CARTAO_CORPORATIVO"]),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const { ordem } = await emitirOrdemCompraRealComPersistencia({
            tenantId: ctx.tenantId,
            empresaId: e.id,
            ...input,
          });
          return ordem;
        }),
      gerarPixCopiaECola: procedimentoDemonstracao("construtora.ler")
        .input(
          z.object({
            chavePix: z.string(),
            nomeRecebedor: z.string(),
            cidadeRecebedor: z.string(),
            valorReais: z.number().positive(),
            txid: z.string(),
          }),
        )
        .mutation(({ input }) => gerarPayloadPixCopiaECola(input)),
      projetosTakeoff: procedimentoEvidenciaDemonstrativa("construtora.ler").query(async ({ ctx }) => {
        const projetos = await listarProjetosTakeoffAsync(ctx.tenantId);
        return {
          projetos,
          totalProjetos: projetos.length,
        };
      }),
      processarUploadTakeoffReal: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            nomeArquivo: z.string().min(2),
            tamanhoBytes: z.number().nonnegative(),
            conteudoAmostra: z.string().max(500_000).optional(),
            obraId: z.string().optional(),
            obraNome: z.string().optional(),
            areaConstruidaM2: z.number().positive().optional(),
            engenheiroResponsavel: z.string().optional(),
            artRrtNumero: z.string().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return processarUploadArquivoTakeoffReal(ctx.tenantId, e.id, input);
        }),
      gerarRequisicaoDeTakeoff: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(z.object({ projetoId: z.string() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const lista = await listarProjetosTakeoffAsync(ctx.tenantId);
          const proj = lista.find((p) => p.id === input.projetoId);
          if (!proj) throw new Error("Projeto Takeoff não encontrado.");
          return gerarRequisicaoDeProjetoTakeoff(ctx.tenantId, e.id, proj);
        }),
      executarTakeoff: procedimentoEvidenciaDemonstrativa("construtora.ler")
        .input(
          z.object({
            projetoId: z.string().optional(),
            fatorEscalaArea: z.number().positive().optional(),
          }),
        )
        .mutation(({ input }) => executarTakeoffProjetoEngenharia(input)),
      sessoesLeilaoReverso: procedimentoDemonstracao("construtora.ler").query(async ({ ctx }) => ({
        sessoes: await listarSessoesLeilaoReversoAsync(ctx.tenantId),
      })),
      simularRodadaLeilaoReverso: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            leilaoId: z.string(),
            descontoAdicionalPercentual: z.number().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return executarRodadaLeilaoReversoReal(ctx.tenantId, e.id, input);
        }),
      emitirPedidoLeilaoReverso: procedimentoDemonstracao("construtora.orcar")
        .input(z.object({ leilaoId: z.string() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return emitirPedidoVencedorLeilaoReverso(ctx.tenantId, e.id, input.leilaoId);
        }),
      recebimentosCanteiro: procedimentoDemonstracao("construtora.ler").query(async ({ ctx }) => ({
        recebimentos: await listarRecebimentosCanteiroAsync(ctx.tenantId, (await empresa(ctx.tenantId)).id),
      })),
      validarThreeWayMatch: procedimentoDemonstracao("construtora.orcar")
        .input(
          z.object({
            ordemCompraId: z.string(),
            chaveNfe44: z.string(),
            valorTotalCentavos: z.number(),
            itens: z.array(
              z.object({
                sku: z.string(),
                qtdOrdemCompra: z.number(),
                qtdNotaFiscal: z.number(),
                qtdContadaCanteiro: z.number(),
              }),
            ),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          try {
            return await executarValidacaoThreeWayMatchReal(ctx.tenantId, e.id, input);
          } catch (erro) {
            if (erro instanceof Error && erro.message.startsWith("Pedido de compra não encontrado"))
              throw new TRPCError({ code: "NOT_FOUND", message: erro.message });
            throw erro;
          }
        }),
    }),
    viabilidade: router({
      simular: procedimentoComPermissao("construtora.orcar")
        .input(entradaViabilidade)
        .mutation(async ({ ctx, input }) => {
          await empresa(ctx.tenantId);
          return simularViabilidade(input);
        }),
      analisarDemandaIaGcp: procedimentoComPermissao("construtora.orcar")
        .input(entradaAnaliseDemandaIa)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return analisarDemandaComIaGcp(input, e);
        }),
    }),
    vendas: router({
      unidades: procedimentoComPermissao("construtora.ler")
        .input(filtroObra)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return servico.unidades(ctx.tenantId, e.id, input?.obraId);
        }),
      salvarUnidade: procedimentoComPermissao("construtora.vender")
        .input(unidadeEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const unidade = await regra(() => servico.salvarUnidade(ctx.tenantId, e.id, autor(ctx), input));
          await ctx.eventos.publicar("construtora.unidade.salva", ctx.tenantId, {
            empresaId: e.id,
            imovelId: unidade.id,
            obraId: unidade.obraId,
          });
          return unidade;
        }),
      incc: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
        const e = await empresa(ctx.tenantId);
        return servico.inccs(ctx.tenantId, e.id);
      }),
      informarIncc: procedimentoComPermissao("construtora.vender")
        .input(inccEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.informarIncc(ctx.tenantId, e.id, autor(ctx), input));
        }),
      simular: procedimentoComPermissao("construtora.ler")
        .input(z.object({ unidadeId: z.string().uuid(), condicoes: condicoesEntrada }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.simular(ctx.tenantId, e.id, input.unidadeId, input.condicoes));
        }),
      expirarReservas: procedimentoComPermissao("construtora.vender").mutation(async ({ ctx }) => {
        const e = await empresa(ctx.tenantId);
        return regra(() => servico.expirarReservas(ctx.tenantId, e.id, autor(ctx)));
      }),
      propostas: procedimentoComPermissao("construtora.vender")
        .input(filtroObra)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return servico.propostas(ctx.tenantId, e.id, input?.obraId);
        }),
      criarProposta: procedimentoComPermissao("construtora.vender")
        .input(propostaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return (await regra(() => servico.criarProposta(ctx.tenantId, e.id, autor(ctx), input))).proposta;
        }),
      aprovarProposta: procedimentoComPermissao("construtora.vender")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const res = await regra(() => servico.aprovarProposta(ctx.tenantId, e.id, autor(ctx), input.id));
          if (res.mudou)
            await ctx.eventos.publicar("construtora.venda.fechada", ctx.tenantId, {
              empresaId: e.id,
              obraId: res.proposta.obraId,
              unidadeId: res.proposta.unidadeId,
              propostaId: res.proposta.id,
              valorCentavos: res.proposta.condicoes.valorCentavos,
              recebiveis: res.recebiveis.length,
            });
          return res.proposta;
        }),
      recusarProposta: procedimentoComPermissao("construtora.vender")
        .input(id.extend({ motivo }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => servico.recusarProposta(ctx.tenantId, e.id, autor(ctx), input.id, input.motivo));
        }),
      recebiveis: procedimentoComPermissao("construtora.ler")
        .input(filtroObra)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return servico.recebiveis(ctx.tenantId, e.id, input?.obraId);
        }),
    }),
    // ══════════════════════════════════════════════════════════════════════════
    // Rotas Diretas de Gestão Financeira de Obras, Medições e CNDs (Onda 7)
    // ══════════════════════════════════════════════════════════════════════════
    resumoFinanceiroObras: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
      ServicoGestaoFinanceiraMedicoes.obterResumoFinanceiroObras(ctx.tenantId),
    ),
    listarMedicoesCampo: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
      ServicoGestaoFinanceiraMedicoes.listarMedicoes(ctx.tenantId),
    ),
    liquidarMedicaoCampo: procedimentoDemonstracao("construtora.orcar")
      .input(z.object({ medicaoId: z.string(), aprovadorNome: z.string().max(120).optional() }))
      .mutation(({ ctx, input }) =>
        ServicoGestaoFinanceiraMedicoes.liquidarMedicao(
          input.medicaoId,
          autorDaSessao(ctx, { nome: input.aprovadorNome }).nome,
          ctx.eventos,
        ),
      ),
    auditarCndsFornecedor: procedimentoDemonstracao("construtora.ler")
      .input(z.object({ cnpj: z.string() }))
      .query(({ input }) => ServicoGestaoFinanceiraMedicoes.auditarCnds(input.cnpj)),
    // ══════════════════════════════════════════════════════════════════════════
    // Rotas Diretas do Dossiê Executivo de Compras, Curva S e Voz IA (Onda 10)
    // ══════════════════════════════════════════════════════════════════════════
    extrairRequisicaoVozIa: procedimentoDemonstracao("construtora.orcar")
      .input(z.object({ textoOuTranscricao: z.string(), obraSugestao: z.string().optional() }))
      .mutation(({ input }) => extrairRequisicaoPorVozOuTextoIa(input)),
    obterCurvaSObras: procedimentoDemonstracao("construtora.ler").query(() => obterCurvaSObrasGuimaraes()),
    gerarDossieExecutivo: procedimentoDemonstracao("construtora.ler")
      .input(z.custom<DadosDossieExecutivo>())
      .mutation(({ input }) => ({
        html: gerarDossieExecutivoHtml(input),
        whatsappTexto: gerarMensagemWhatsAppDossie(input),
      })),
    // ══════════════════════════════════════════════════════════════════════════
    // Sub-routers dedicados para acesso modular (financeiro e dossie)
    // ══════════════════════════════════════════════════════════════════════════
    financeiro: router({
      resumoObras: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
        ServicoGestaoFinanceiraMedicoes.obterResumoFinanceiroObras(ctx.tenantId),
      ),
      listarMedicoes: procedimentoDemonstracao("construtora.ler").query(({ ctx }) =>
        ServicoGestaoFinanceiraMedicoes.listarMedicoes(ctx.tenantId),
      ),
      liquidarMedicao: procedimentoDemonstracao("construtora.orcar")
        .input(z.object({ medicaoId: z.string(), aprovadorNome: z.string().max(120).optional() }))
        .mutation(({ ctx, input }) =>
          ServicoGestaoFinanceiraMedicoes.liquidarMedicao(
            input.medicaoId,
            autorDaSessao(ctx, { nome: input.aprovadorNome }).nome,
            ctx.eventos,
          ),
        ),
      auditarCnds: procedimentoDemonstracao("construtora.ler")
        .input(z.object({ cnpj: z.string() }))
        .query(({ input }) => ServicoGestaoFinanceiraMedicoes.auditarCnds(input.cnpj)),
    }),
    dossie: router({
      obterCurvaS: procedimentoDemonstracao("construtora.ler").query(() => obterCurvaSObrasGuimaraes()),
      extrairVoz: procedimentoDemonstracao("construtora.orcar")
        .input(z.object({ textoOuTranscricao: z.string(), obraSugestao: z.string().optional() }))
        .mutation(({ input }) => extrairRequisicaoPorVozOuTextoIa(input)),
      gerarDossie: procedimentoDemonstracao("construtora.ler")
        .input(z.custom<DadosDossieExecutivo>())
        .mutation(({ input }) => ({
          html: gerarDossieExecutivoHtml(input),
          whatsappTexto: gerarMensagemWhatsAppDossie(input),
        })),
    }),
    linhaBalanco: router({
      calcular: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            unidades: z.array(UnidadeRepeticaoSchema),
            atividades: z.array(AtividadeRitmicaSchema),
            dataInicio: z.string().optional(),
          }),
        )
        .mutation(({ input }) =>
          calcularLinhaBalanco({
            obraId: "OBRA-PADRAO",
            nomeObra: "Obra Residencial Padrão",
            unidades: input.unidades,
            atividades: input.atividades,
            dataInicio: input.dataInicio ?? new Date().toISOString().slice(0, 10),
          }),
        ),
    }),
    almoxarifado: router({
      darEntradaNfe: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            itemAtual: ItemEstoqueSchema,
            quantidadeRecebida: z.number().positive(),
            custoUnitarioNfe: z.number().positive(),
            chaveNfe: z.string(),
            responsavelNome: z.string(),
            lote: z.string().optional(),
            dataValidade: z.string().optional(),
          }),
        )
        .mutation(({ input }) => processarEntradaNfeAlmoxarifado(input)),
      darSaidaRequisicao: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            itemAtual: ItemEstoqueSchema,
            quantidadeRetirada: z.number().positive(),
            numeroRequisicao: z.string(),
            etapaEap: z.string(),
            unidadeObra: z.string(),
            mestreObrasNome: z.string(),
          }),
        )
        .mutation(({ input }) => processarSaidaMaterialAlmoxarifado(input)),
      verificarAlertas: procedimentoComPermissao("construtora.ler")
        .input(z.object({ itens: z.array(ItemEstoqueSchema) }))
        .query(({ input }) => verificarAlertasRessuprimento(input.itens)),
    }),
    estoqueObra: router({
      darEntradaNfe: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            itemAtual: ItemEstoqueSchema,
            quantidadeRecebida: z.number().positive(),
            custoUnitarioNfe: z.number().positive(),
            chaveNfe: z.string(),
            responsavelNome: z.string(),
            lote: z.string().optional(),
            dataValidade: z.string().optional(),
          }),
        )
        .mutation(({ input }) => processarEntradaNfeAlmoxarifado(input)),
      darSaidaRequisicao: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            itemAtual: ItemEstoqueSchema,
            quantidadeRetirada: z.number().positive(),
            numeroRequisicao: z.string(),
            etapaEap: z.string(),
            unidadeObra: z.string(),
            mestreObrasNome: z.string(),
          }),
        )
        .mutation(({ input }) => processarSaidaMaterialAlmoxarifado(input)),
      verificarAlertas: procedimentoComPermissao("construtora.ler")
        .input(z.object({ itens: z.array(ItemEstoqueSchema) }))
        .query(({ input }) => verificarAlertasRessuprimento(input.itens)),
    }),
    bimIfc: router({
      processarIfcTexto: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            conteudoIfcTexto: z.string(),
            nomeArquivo: z.string().optional(),
          }),
        )
        .mutation(({ input }) =>
          processarArquivoIfcTexto({
            nomeArquivo: input.nomeArquivo || "modelo-arquitetura.ifc",
            conteudoIfcTexto: input.conteudoIfcTexto,
          }),
        ),
      gerarIfcMultiPavimentos: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            nomeProjeto: z.string(),
            numeroPavimentos: z.number().int().min(1).max(60),
            areaPorPavimentoM2: z.number().positive().optional(),
            cidadeDestino: z.string().optional(),
            responsavelTecnico: z.string().optional(),
          }),
        )
        .mutation(({ input }) => gerarArquivoIfcMultiPavimentos(input)),
      obterTabelaDepara: procedimentoComPermissao("construtora.ler").query(() => TABELA_DEPARA_IFC_SINAPI_MT),
    }),
    tributarioMt: router({
      /** DIFAL com a alíquota interna gravada (vigência e norma); sem alíquota gravada, não calcula. */
      calcularDifalAjustado: procedimentoComPermissao("construtora.ler")
        .input(
          z.object({
            ufOrigem: z.string().length(2),
            valorOperacaoCentavos: z.number().int().positive(),
            importado: z.boolean().default(false),
          }),
        )
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await fiscalMt.difalFrete(ctx.tenantId, e.id, {
            ufOrigem: input.ufOrigem,
            valorMercadoriaCentavos: input.valorOperacaoCentavos,
            importado: input.importado,
          });
          return { ufOrigem: input.ufOrigem.toUpperCase(), ufDestino: "MT", ...r.difal };
        }),
      validarChaveNfeSefazMt: procedimentoComPermissao("construtora.ler")
        .input(z.object({ chaveAcesso: z.string() }))
        .query(({ input }) => validarChaveNfeSefazMt(input.chaveAcesso)),
      /** CND estadual: só a certidão enviada pela equipe (validade e SHA-256); sem ela, "nao_registrada". */
      consultarCndEstadualMt: procedimentoComPermissao("construtora.ler")
        .input(z.object({ cnpj: z.string() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return fiscalMt.situacaoFornecedor(ctx.tenantId, e.id, input.cnpj);
        }),
    }),
    indicesMercado: router({
      /** Índices gravados por empresa (SGS/BCB e cargas da equipe); sem carga, "sem_carga". */
      obterIndicesOficiais: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
        const e = await empresa(ctx.tenantId);
        return indices.monitor(ctx.tenantId, e.id);
      }),
      /** Reajuste só com leituras gravadas; mês faltando = não calcula e diz qual falta. */
      calcularReajusteParcela: procedimentoComPermissao("construtora.ler")
        .input(
          z.object({
            valorParcelaOriginalCentavos: z.number().int().positive(),
            mesBase: z.string().regex(/^\d{4}-\d{2}$/),
            mesReajuste: z.string().regex(/^\d{4}-\d{2}$/),
            indice: z.enum(["INCC", "IPCA", "CUB-MT", "SINAPI-MT"]).default("INCC"),
            detalhe: z.string().trim().max(40).optional(),
          }),
        )
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return indices.reajuste(ctx.tenantId, e.id, {
            indice: input.indice,
            mesBase: input.mesBase,
            mesReajuste: input.mesReajuste,
            valorCentavos: input.valorParcelaOriginalCentavos,
            detalhe: input.detalhe,
          });
        }),
    }),
    kyttoIaProjetos: router({
      predefinidos: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
        try {
          const e = await empresa(ctx.tenantId);
          const obrasSalvas = await servico.listarObras(ctx.tenantId, e.id).catch(() => []);
          const obrasCadastradas = obrasSalvas.map((o) => ({
            id: `OBRA-BD-${o.id}`,
            nome: o.nome,
            descricao: `Obra cadastrada: ${o.nome} (${o.endereco.logradouro || ""}, ${o.endereco.bairro || ""}, ${o.endereco.cidade || "Tangará da Serra"}/${o.endereco.uf || "MT"}). Status: ${o.status}.`,
            areaConstruidaM2: (o as any).metragemPrivativaM2 || (o as any).areaConstruidaM2 || 1840.0,
            areaTerrenoM2: ((o as any).metragemPrivativaM2 || 1840.0) * 1.5,
            padrao: (o.tipo === "casa_venda" ? "alto_padrao" : "padrao") as any,
            cidade: o.endereco.cidade || "Tangará da Serra",
            uf: o.endereco.uf || "MT",
            distanciaKm: 3.5,
            pavimentos: o.codigo === "OB-PRIME" ? 8 : o.codigo === "OB-MEANDRO" ? 2 : 1,
            responsavel: o.responsavelTecnico
              ? `${o.responsavelTecnico.nome} · ${o.responsavelTecnico.registro}`
              : "Eng. Thiago Guimarães · CREA-MT 120489/D",
            art: "ART-MT-2026-OFICIAL",
            formato: "IFC" as const,
            arquivo: `${o.codigo || "Obra"}_Projeto_Executivo.ifc`,
            tamanhoMb: 32.5,
          }));
          const nomesExistentes = new Set(obrasCadastradas.map((ob) => ob.nome.toLowerCase()));
          const predefinidosNaoDuplicados = PROJETOS_PREDEFINIDOS_KYTTO_IA.filter(
            (p) => !nomesExistentes.has(p.nome.toLowerCase()),
          );
          return [...obrasCadastradas, ...predefinidosNaoDuplicados];
        } catch {
          return PROJETOS_PREDEFINIDOS_KYTTO_IA;
        }
      }),
      listar: procedimentoComPermissao("construtora.ler").query(async ({ ctx }) => {
        const e = await empresa(ctx.tenantId);
        return listarProjetosDetalhamentoAsync(ctx.tenantId, e.id);
      }),
      obter: procedimentoComPermissao("construtora.ler")
        .input(z.object({ projetoId: z.string() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const p = await obterProjetoDetalhamentoAsync(ctx.tenantId, e.id, input.projetoId);
          if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Projeto KyttoIA não encontrado." });
          return p;
        }),
      importarEDetalhar: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            nomeProjeto: z.string().min(2),
            obraDestino: z.string().optional(),
            cidadeDestino: z.string().optional(),
            ufDestino: z.string().optional(),
            distanciaKmHubTangara: z.number().nonnegative().optional(),
            areaConstruidaM2: z.number().positive().optional(),
            areaTerrenoM2: z.number().positive().optional(),
            padraoConstrucao: z
              .enum([
                "economico",
                "padrao",
                "premium",
                "comercial",
                "mcmv",
                "medio_padrao",
                "alto_padrao",
                "luxo",
                "super_luxo",
                "top_luxo",
              ])
              .optional(),
            tipoImovel: z.string().optional(),
            numeroPavimentos: z.number().int().positive().optional(),
            formatoArquivo: z.enum(["IFC", "BIM", "PDF_MEMORIAL", "DWG", "CSV", "PARAMETRICO"]).optional(),
            nomeArquivoOrigem: z.string().optional(),
            arquivosAnexos: z
              .array(
                z.object({
                  id: z.string(),
                  nomeArquivo: z.string(),
                  tipoDisciplina: z.enum([
                    "ARQUITETONICO",
                    "ESTRUTURAL",
                    "HIDRAULICO",
                    "ELETRICO",
                    "MEMORIAL_DESCRITIVO",
                    "OUTRO",
                  ]),
                  tamanhoBytes: z.number(),
                  formato: z.string(),
                  dataUpload: z.string(),
                  resumoExtracao: z.string().optional(),
                }),
              )
              .optional(),
            conteudoArquivoTexto: z.string().max(2_000_000).optional(),
            tamanhoBytes: z.number().nonnegative().optional(),
            responsavelTecnico: z.string().optional(),
            artRrtNumero: z.string().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const projeto = executarDetalhamentoCotacaoKyttoIa(input);
          return salvarProjetoDetalhamentoAsync(ctx.tenantId, e.id, projeto);
        }),
      // Importação REAL: planilha de quantitativos (CSV ou XLSX em matriz) → BOM completa.
      importarQuantitativos: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            nomeProjeto: z.string().trim().min(2).max(160),
            obraDestino: z.string().optional(),
            cidadeDestino: z.string().optional(),
            ufDestino: z.string().optional(),
            areaConstruidaM2: z.number().positive().optional(),
            areaTerrenoM2: z.number().positive().optional(),
            padraoConstrucao: z
              .enum([
                "economico",
                "padrao",
                "premium",
                "comercial",
                "mcmv",
                "medio_padrao",
                "alto_padrao",
                "luxo",
                "super_luxo",
                "top_luxo",
              ])
              .optional(),
            tipoImovel: z.string().optional(),
            numeroPavimentos: z.number().int().positive().optional(),
            formatoArquivo: z.enum(["IFC", "BIM", "PDF_MEMORIAL", "DWG", "CSV", "PARAMETRICO"]).optional(),
            nomeArquivoOrigem: z.string().max(260).optional(),
            arquivosAnexos: z
              .array(
                z.object({
                  id: z.string(),
                  nomeArquivo: z.string(),
                  tipoDisciplina: z.enum([
                    "ARQUITETONICO",
                    "ESTRUTURAL",
                    "HIDRAULICO",
                    "ELETRICO",
                    "MEMORIAL_DESCRITIVO",
                    "OUTRO",
                  ]),
                  tamanhoBytes: z.number(),
                  formato: z.string(),
                  dataUpload: z.string(),
                  resumoExtracao: z.string().optional(),
                }),
              )
              .max(50)
              .optional(),
            tamanhoBytes: z.number().nonnegative().optional(),
            // Aceita a matriz bruta da planilha (até ~20 mil células) e lê no servidor.
            tabela: z
              .array(z.array(z.union([z.string(), z.number(), z.null()])))
              .max(20000)
              .optional(),
            linhas: z
              .array(
                z.object({
                  codigo: z.string().default(""),
                  descricao: z.string().trim().min(2).max(600),
                  unidade: z.string().default("un"),
                  quantidade: z.number().positive(),
                  precoUnitarioCentavos: z.number().int().nonnegative().optional(),
                  etapa: z.string().optional(),
                }),
              )
              .max(5000)
              .optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          let linhas = input.linhas ?? [];
          if (input.tabela && linhas.length === 0) {
            const leitura = lerQuantitativosDeTabela(
              input.tabela.map((r) => r.map((c) => (c === null ? "" : String(c)))),
            );
            if (leitura.aviso) throw new TRPCError({ code: "BAD_REQUEST", message: leitura.aviso });
            linhas = leitura.linhas;
          }
          if (linhas.length === 0) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "A planilha não tem linhas de quantitativo válidas (descrição + quantidade > 0).",
            });
          }
          const projeto = executarDetalhamentoQuantitativosReais({ ...input, linhas });
          return salvarProjetoDetalhamentoAsync(ctx.tenantId, e.id, projeto);
        }),
      // Leitura do PROJETO (PDF/imagem/IFC/DXF) pela IA → lista de materiais completa.
      extrairProjetoIa: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            nomeProjeto: z.string().trim().min(2).max(160),
            obraDestino: z.string().max(200).optional(),
            cidadeDestino: z.string().max(120).optional(),
            ufDestino: z.string().max(2).optional(),
            areaConstruidaM2: z.number().positive().optional(),
            areaTerrenoM2: z.number().positive().optional(),
            numeroPavimentos: z.number().int().positive().optional(),
            padraoConstrucao: z
              .enum([
                "economico",
                "padrao",
                "premium",
                "comercial",
                "mcmv",
                "medio_padrao",
                "alto_padrao",
                "luxo",
                "super_luxo",
                "top_luxo",
              ])
              .optional(),
            contexto: z.string().max(20000).optional(),
            somenteProjeto: z.boolean().default(false),
            arquivos: z
              .array(
                z.object({
                  nome: z.string().min(1).max(260),
                  tipoMime: z.string().max(100).default(""),
                  base64: z.string().max(20_000_000).optional(),
                  texto: z.string().max(2_000_000).optional(),
                }),
              )
              .min(1)
              .max(12),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const chave = createHash("sha256").update(JSON.stringify(input)).digest("hex");
          return executarComOrcamentoBase(ctx.tenantId, e.id, chave, async () => {
            let extracao: Awaited<ReturnType<typeof extrairProjetoComIa>> | undefined;
            try {
              extracao = await extrairProjetoComIa({
                arquivos: input.arquivos,
                contexto: [
                  input.areaConstruidaM2
                    ? `Área de referência conferida pela equipe para os quantitativos: ${input.areaConstruidaM2} m².`
                    : "",
                  input.contexto,
                ]
                  .filter(Boolean)
                  .join("\n"),
                nomeProjeto: input.nomeProjeto,
              });
            } catch (err) {
              console.warn("[Extração IA fallback para cálculo de engenharia]", (err as Error).message);
            }
            const ext = (input.arquivos[0]?.nome ?? "").toLowerCase().split(".").pop();
            const formatoArquivo =
              ext === "ifc"
                ? "IFC"
                : ext === "dwg" || ext === "dxf"
                  ? "DWG"
                  : ext === "pdf"
                    ? "PDF_MEMORIAL"
                    : "PDF_MEMORIAL";

            if (!extracao) {
              if (input.somenteProjeto) {
                throw new TRPCError({
                  code: "UNPROCESSABLE_CONTENT",
                  message: "A leitura dos arquivos não foi concluída. Reenvie a planta ou tente novamente.",
                });
              }
              const area = input.areaConstruidaM2 || 75;
              const padrao = input.padraoConstrucao || "padrao";
              const pavimentos = input.numeroPavimentos || 1;
              const detalhamento = executarDetalhamentoCotacaoKyttoIa({
                nomeProjeto: input.nomeProjeto,
                obraDestino: input.obraDestino,
                cidadeDestino: input.cidadeDestino,
                ufDestino: input.ufDestino,
                areaConstruidaM2: area,
                areaTerrenoM2: input.areaTerrenoM2 || area * 2.2,
                padraoConstrucao: padrao,
                numeroPavimentos: pavimentos,
                formatoArquivo,
                nomeArquivoOrigem: input.arquivos.map((a) => a.nome).join(", "),
                conteudoArquivoTexto: input.contexto,
              });
              return detalhamento;
            }

            const dados: Parameters<typeof executarDetalhamentoQuantitativosReais>[0] = {
              nomeProjeto: input.nomeProjeto,
              obraDestino:
                input.obraDestino ??
                `${input.nomeProjeto} - Canteiro ${input.cidadeDestino ?? "Tangará da Serra"}/${input.ufDestino ?? "MT"}`,
              cidadeDestino: input.cidadeDestino,
              ufDestino: input.ufDestino,
              areaConstruidaM2: input.areaConstruidaM2 ?? extracao.areaConstruidaM2,
              ...((input.areaTerrenoM2 ?? extracao.areaTerrenoM2)
                ? { areaTerrenoM2: input.areaTerrenoM2 ?? extracao.areaTerrenoM2 }
                : {}),
              numeroPavimentos: input.numeroPavimentos ?? extracao.numeroPavimentos,
              padraoConstrucao: input.padraoConstrucao ?? extracao.padrao,
              tipoImovel: extracao.tipoImovel,
              formatoArquivo,
              nomeArquivoOrigem: extracao.arquivosLidos.join(", "),
              arquivosAnexos: extracao.arquivosLidos.map((nome, i) => ({
                id: `IA-${i + 1}`,
                nomeArquivo: nome,
                tipoDisciplina: /estrut|calc|fund/i.test(nome)
                  ? ("ESTRUTURAL" as const)
                  : /hidr|sanit|esgoto/i.test(nome)
                    ? ("HIDRAULICO" as const)
                    : /elet|telec|solar/i.test(nome)
                      ? ("ELETRICO" as const)
                      : /memo|descr|espec/i.test(nome)
                        ? ("MEMORIAL_DESCRITIVO" as const)
                        : ("ARQUITETONICO" as const),
                tamanhoBytes: 0,
                formato: (nome.toLowerCase().split(".").pop() ?? "").toUpperCase(),
                dataUpload: new Date().toLocaleDateString("pt-BR"),
                resumoExtracao: "Lido pela IA",
              })),
              tamanhoBytes: input.arquivos.reduce(
                (a, f) => a + (f.base64 ? Math.floor((f.base64.length * 3) / 4) : (f.texto?.length ?? 0)),
                0,
              ),
              linhas: extracao.itens.map((i) => ({ ...i, codigo: codigoSinapiValido(i.codigo) })),
              resumoIa: extracao.resumo,
              modeloIa: extracao.modeloUtilizado,
              observacoesIa: [...extracao.observacoes, ...extracao.arquivosIgnorados.map((a) => `Ignorado: ${a}`)],
              arquivosLidos: extracao.arquivosLidos,
              evidenciasPecas: extracao.evidenciasPecas,
            };
            // Itens que o casamento determinístico não achou: a IA escolhe entre candidatos reais do catálogo.
            let correspondenciasIa: Map<number, ItemCatalogoMt> | undefined;
            if (!input.somenteProjeto) {
              try {
                const seletor = criarSeletorCorrespondenciaIa();
                definirSeletorCorrespondenciaIa(seletor);
                correspondenciasIa = await sugerirCorrespondenciasIa(
                  dados.linhas.map((l) => ({ descricao: l.descricao, unidade: l.unidade, codigo: l.codigo ?? "" })),
                );
              } catch {
                correspondenciasIa = undefined;
              }
            }
            const projeto = executarDetalhamentoQuantitativosReais({
              ...dados,
              somenteProjeto: input.somenteProjeto,
              ...(correspondenciasIa && correspondenciasIa.size > 0 ? { correspondenciasIa } : {}),
            });
            return input.somenteProjeto ? { ...projeto, entradaOrcamento: dados } : projeto;
          });
        }),
      precificarProjetoIa: procedimentoComPermissao("construtora.orcar")
        .input(z.object({ projetoId: z.string().min(1).max(80) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const preliminar = await obterProjetoDetalhamentoAsync(ctx.tenantId, e.id, input.projetoId);
          if (!preliminar) throw new TRPCError({ code: "NOT_FOUND", message: "Projeto preliminar não encontrado." });
          const projeto = preliminar as ReturnType<typeof executarDetalhamentoQuantitativosReais>;
          if (!projeto.entradaOrcamento) return projeto;
          const finalizado = {
            ...executarDetalhamentoQuantitativosReais(projeto.entradaOrcamento),
            id: projeto.id,
            criadoEm: projeto.criadoEm,
          };
          await salvarProjetoDetalhamentoAsync(ctx.tenantId, e.id, finalizado);
          return finalizado;
        }),
      // Padrões construtivos do orçamento: valor do m² com pesquisa de mercado (acervo + web), editável pelo admin.
      padroesOrcamento: router({
        consultar: procedimentoComPermissao("construtora.ler")
          .input(z.object({ cidade: z.string().trim().min(2).max(120), uf: z.string().trim().length(2) }))
          .query(async ({ ctx, input }) => {
            const e = await empresa(ctx.tenantId);
            const registro = await padroesOrcamento.obter(ctx.tenantId, e.id, input.cidade, input.uf.toUpperCase());
            return {
              ...visaoTabelaPadroes(registro),
              podeEditar: ctx.permissoes.has("*") || ctx.permissoes.has("construtora.administrar"),
            };
          }),
        atualizarIa: procedimentoComPermissao("construtora.orcar")
          .input(z.object({ cidade: z.string().trim().min(2).max(120), uf: z.string().trim().length(2) }))
          .mutation(async ({ ctx, input }) => {
            const e = await empresa(ctx.tenantId);
            try {
              const registro = await padroesOrcamento.atualizarComIa(
                ctx.tenantId,
                e.id,
                input.cidade,
                input.uf.toUpperCase(),
              );
              return {
                ...visaoTabelaPadroes(registro),
                podeEditar: ctx.permissoes.has("*") || ctx.permissoes.has("construtora.administrar"),
              };
            } catch (err) {
              throw new TRPCError({ code: "BAD_REQUEST", message: (err as Error).message });
            }
          }),
        detalharIa: procedimentoComPermissao("construtora.ler")
          .input(
            z.object({
              cidade: z.string().trim().min(2).max(120),
              uf: z.string().trim().length(2),
              padraoId: z.enum(PADROES_ORCAMENTO),
              forcar: z.boolean().default(false),
            }),
          )
          .mutation(async ({ ctx, input }) => {
            const e = await empresa(ctx.tenantId);
            try {
              const registro = await padroesOrcamento.detalharComIa(
                ctx.tenantId,
                e.id,
                input.cidade,
                input.uf.toUpperCase(),
                input.padraoId,
                input.forcar,
              );
              // Níveis 3–5 completos (etapas, materiais e insumos).
              return registro.padroes.find((p) => p.id === input.padraoId) ?? null;
            } catch (err) {
              throw new TRPCError({ code: "BAD_REQUEST", message: (err as Error).message });
            }
          }),
        salvar: procedimentoComPermissao("construtora.administrar")
          .input(
            z.object({
              cidade: z.string().trim().min(2).max(120),
              uf: z.string().trim().length(2),
              padraoId: z.enum(PADROES_ORCAMENTO),
              valorM2Reais: z.number().min(100).max(200_000),
              motivo: z.string().trim().max(300).optional(),
              rotulo: z.string().trim().max(80).optional(),
              descricao: z.string().trim().max(400).optional(),
              materiaisDestaque: z.string().trim().max(400).optional(),
            }),
          )
          .mutation(async ({ ctx, input }) => {
            const e = await empresa(ctx.tenantId);
            const usuario = String(ctx.usuarioId ?? "administrador");
            const registro = await padroesOrcamento.salvarManual(
              ctx.tenantId,
              e.id,
              input.cidade,
              input.uf.toUpperCase(),
              {
                padraoId: input.padraoId,
                cubM2Centavos: Math.round(input.valorM2Reais * 100),
                usuario,
                motivo: input.motivo,
                rotulo: input.rotulo,
                descricao: input.descricao,
                materiaisDestaque: input.materiaisDestaque,
              },
            );
            return { ...visaoTabelaPadroes(registro), podeEditar: true };
          }),
        aplicarSugestao: procedimentoComPermissao("construtora.administrar")
          .input(
            z.object({
              cidade: z.string().trim().min(2).max(120),
              uf: z.string().trim().length(2),
              padraoId: z.enum(PADROES_ORCAMENTO),
            }),
          )
          .mutation(async ({ ctx, input }) => {
            const e = await empresa(ctx.tenantId);
            try {
              const registro = await padroesOrcamento.aplicarSugestao(
                ctx.tenantId,
                e.id,
                input.cidade,
                input.uf.toUpperCase(),
                input.padraoId,
                String(ctx.usuarioId ?? "administrador"),
              );
              return { ...visaoTabelaPadroes(registro), podeEditar: true };
            } catch (err) {
              throw new TRPCError({ code: "BAD_REQUEST", message: (err as Error).message });
            }
          }),
        reverterBase: procedimentoComPermissao("construtora.administrar")
          .input(
            z.object({
              cidade: z.string().trim().min(2).max(120),
              uf: z.string().trim().length(2),
              padraoId: z.enum(PADROES_ORCAMENTO),
            }),
          )
          .mutation(async ({ ctx, input }) => {
            const e = await empresa(ctx.tenantId);
            const registro = await padroesOrcamento.reverterParaBase(
              ctx.tenantId,
              e.id,
              input.cidade,
              input.uf.toUpperCase(),
              input.padraoId,
              String(ctx.usuarioId ?? "administrador"),
            );
            return { ...visaoTabelaPadroes(registro), podeEditar: true };
          }),
      }),
      ajustarMarcaModelo: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            projetoId: z.string(),
            itemId: z.string(),
            novaOpcaoId: z.string(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const p = await obterProjetoDetalhamentoAsync(ctx.tenantId, e.id, input.projetoId);
          if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Projeto não encontrado." });
          const atualizado = atualizarMarcaModeloItemProjeto(p, input.itemId, input.novaOpcaoId);
          return salvarProjetoDetalhamentoAsync(ctx.tenantId, e.id, atualizado);
        }),
      aplicarPadraoGlobal: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            projetoId: z.string(),
            novoPadrao: z.enum([
              "economico",
              "padrao",
              "premium",
              "comercial",
              "mcmv",
              "medio_padrao",
              "alto_padrao",
              "luxo",
              "super_luxo",
              "top_luxo",
            ]),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const p = await obterProjetoDetalhamentoAsync(ctx.tenantId, e.id, input.projetoId);
          if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Projeto não encontrado." });
          const atualizado = aplicarPadraoGlobalObra(p, input.novoPadrao);
          return salvarProjetoDetalhamentoAsync(ctx.tenantId, e.id, atualizado);
        }),
      gerarRequisicoesCompras: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            projetoId: z.string(),
            itensIds: z.array(z.string()).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return gerarRequisicoesComprasDeProjetoKyttoIa(ctx.tenantId, e.id, input.projetoId, input.itensIds);
        }),
      cotarEm34Locais: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            projetoId: z.string(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const p = await obterProjetoDetalhamentoAsync(ctx.tenantId, e.id, input.projetoId);
          if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Projeto não encontrado." });
          return cotarProjetoEm34LocaisAsync(p);
        }),
    }),
    ia: router({
      modelos: procedimentoComPermissao("construtora.ler").query(() => OrquestradorLlmMultimodal.listarModelos()),
      modelosOpenEFree: procedimentoComPermissao("construtora.ler").query(() =>
        OrquestradorLlmMultimodal.listarModelosOpenEFree(),
      ),
      statusGcp: procedimentoDemonstracao("construtora.ler").query(() => diagnosticarGcp()),
      executar: procedimentoDemonstracao("construtora.ler")
        .input(
          z.object({
            prompt: z.string().min(1).max(50000),
            modeloId: z.string().optional(),
            sistema: z.string().optional(),
            temperatura: z.number().optional(),
            maxTokens: z.number().optional(),
          }),
        )
        .mutation(({ input }) => OrquestradorLlmMultimodal.executar(input)),
      analisarMemorial: procedimentoDemonstracao("construtora.ler")
        .input(
          z.object({
            textoMemorial: z.string().min(10).max(100000),
            modeloId: z.string().default("gemini-2.5-flash"),
          }),
        )
        .mutation(async ({ input }) => {
          const prompt = [
            "Você é o Engenheiro Especialista em Orçamentos e CPUs da Guimarães Construtora em Tangará da Serra - MT.",
            "Analise o Memorial Descritivo de Obra abaixo e forneça um parecer técnico estruturado:",
            "1. TIPOLOGIA E PADRÃO DA EDIFICAÇÃO (econômico, padrão ou alto padrão / corporativo)",
            "2. ETAPAS CONSTRUTIVAS IDENTIFICADAS (Fundações, Estrutura, Alvenaria, Instalações, etc.)",
            "3. COMPOSIÇÕES ANALÍTICAS DE ENGENHARIA (CPUs) RECOMENDADAS da Guimarães Construtora (ex: GUIM-EST-001 Concreto Fck 30 MPa, GUIM-ALV-001 Alvenaria Cerâmica, etc.)",
            "4. INSUMOS CRÍTICOS E LOGÍSTICA (cimento, aço CA-50, areia, brita, frete MT-358)",
            "5. REQUISITOS NORMATIVOS OBRIGATÓRIOS (NBR 6118, NBR 15575 de desempenho acústico/térmico, NR-18 de segurança de canteiro)",
            "6. ESTIMATIVA PRELIMINAR DE CUSTO / M² (com base no CUB-MT e SINAPI-MT).",
            "",
            "Memorial Descritivo:",
            input.textoMemorial,
          ].join("\n");
          return OrquestradorLlmMultimodal.executar({
            prompt,
            modeloId: input.modeloId,
            temperatura: 0.2,
          });
        }),
      auditarTributarioSefazMt: procedimentoDemonstracao("construtora.ler")
        .input(
          z.object({
            insumoNome: z.string().min(1),
            valorCentavos: z.number().positive(),
            ufOrigem: z.string().min(2).max(2),
            tipoCompra: z.enum(["mercado_interno_mt", "interestadual_sul_sudeste", "interestadual_outros"]),
          }),
        )
        .mutation(async ({ input }) => {
          const valorReais = (input.valorCentavos / 100).toFixed(2);
          const prompt = [
            "Você é o Auditor Fiscal Tributário Especialista em Construção Civil da SEFAZ-MT para a Guimarães Construtora (Tangará da Serra - MT).",
            "Equalize a compra do seguinte insumo:",
            `- Insumo: ${input.insumoNome}`,
            `- Valor Base: R$ ${valorReais}`,
            `- Estado de Origem: ${input.ufOrigem}`,
            `- Categoria da Operação: ${input.tipoCompra}`,
            "",
            "Analise detalhadamente:",
            "1. DIFAL (Diferencial de Alíquota) no Estado de Mato Grosso: alíquota interna MT (17% ou 20%) vs alíquota interestadual (7% para Sul/Sudeste ou 12% para outras regiões). Cálculo exato em reais do DIFAL devido à SEFAZ-MT.",
            "2. Contribuição ao FETHAB (Fundo Estadual de Transporte e Habitação) ou outros fundos se cabível.",
            "3. Custo logístico estimado de frete rodoviário via BR-163 / MT-358 até o canteiro em Tangará da Serra.",
            "4. Comparativo final de TCO (Custo Total de Aquisição) e recomendação clara para a Guimarães Construtora: Comprar localmente no comércio de Tangará da Serra/Cuiabá ou importar de outro estado.",
          ].join("\n");
          return OrquestradorLlmMultimodal.executar({
            prompt,
            modeloId: "deepseek-r1-open",
            temperatura: 0.3,
          });
        }),
      gerarRdoIa: procedimentoDemonstracao("construtora.ler")
        .input(
          z.object({
            obraNome: z.string().min(2),
            etapaAtual: z.string().min(2),
            climaManha: z.string().default("Ensolarado"),
            climaTarde: z.string().default("Nublado"),
            efetivoTotal: z.number().int().positive().default(18),
            servicosExecutados: z.string().min(5),
            ocorrenciasGerais: z.string().optional(),
          }),
        )
        .mutation(async ({ input }) => {
          const prompt = [
            "Você é o Engenheiro Residente da Guimarães Construtora & Engenharia.",
            "Elabore o Relatório Diário de Obra (RDO) oficial e formal conforme normas do CREA-MT e NR-18:",
            `- Cabeçalho: Guimarães Construtora & Engenharia (Tangará da Serra - MT)`,
            `- Obra: ${input.obraNome} | Etapa Principal: ${input.etapaAtual}`,
            `- Condições Climáticas: Manhã: ${input.climaManha} | Tarde: ${input.climaTarde}`,
            `- Efetivo de Produção: ${input.efetivoTotal} profissionais em atividade`,
            `- Serviços Concluídos no Dia: ${input.servicosExecutados}`,
            `- Ocorrências / Interferências Técnicas: ${input.ocorrenciasGerais || "Sem registros de impedimentos ou atrasos."}`,
            "- Segurança do Trabalho (NR-18): DDS (Diálogo Diário de Segurança) realizado, EPIs e EPCs inspecionados.",
            "- Planejamento Operacional para o Próximo Dia.",
          ].join("\n");
          return OrquestradorLlmMultimodal.executar({
            prompt,
            modeloId: "gemma-2-27b-it",
            temperatura: 0.3,
          });
        }),
      gerarRoteiroVideo: procedimentoDemonstracao("construtora.ler")
        .input(
          z.object({
            obraNome: z.string().min(2),
            estagio: z.string().default("Estrutura e Alvenaria"),
            insumosPrincipais: z.array(z.string()).default([]),
            formato: z.enum(["16:9_landscape", "9:16_reels_shorts"]).default("16:9_landscape"),
          }),
        )
        .mutation(({ input }) =>
          OrquestradorLlmMultimodal.gerarRoteiroVideoObra(
            input.obraNome,
            input.estagio,
            input.insumosPrincipais,
            input.formato,
          ),
        ),
    }),
  });

  const entradaStatus = z.object({
    codigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,20}$/),
    pessoaId: z.string().uuid(),
  });
  const ferramentaStatus: FerramentaAgente = {
    nome: "construtora_status_obra",
    descricao:
      "Andamento de uma obra para o próprio cliente (contratante da obra ou comprador de unidade): status, % concluído, previsão de entrega e etapas em andamento. Exige o pessoaId do cliente atendido; para outra pessoa responde como não encontrada. Não revela valores, custos, medições nem dados de terceiros.",
    entrada: entradaStatus,
    permissao: "construtora.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      exigir(ctx, "construtora.ler");
      const d = entradaStatus.parse(entrada);
      const e = await empresa(ctx.tenantId);
      return servico.statusParaCliente(ctx.tenantId, e.id, d.codigo, d.pessoaId);
    },
  };
  const entradaAtrasadas = z.object({
    obraCodigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,20}$/)
      .optional(),
    diasAFrente: z.number().int().min(0).max(60).default(7),
  });
  const ferramentaAtrasadas: FerramentaAgente = {
    nome: "construtora_tarefas_atrasadas",
    descricao:
      "Lista as tarefas atrasadas (fim ou início vencido) e as que começam nos próximos N dias nas obras ativas, com dias de atraso e se estão no caminho crítico. Uso interno da equipe de obra.",
    entrada: entradaAtrasadas,
    permissao: "construtora.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      exigir(ctx, "construtora.ler");
      const d = entradaAtrasadas.parse(entrada);
      const e = await empresa(ctx.tenantId);
      const obra = d.obraCodigo
        ? (await servico.listarObras(ctx.tenantId, e.id)).find(
            (o) => o.codigo.toUpperCase() === d.obraCodigo?.toUpperCase(),
          )
        : undefined;
      if (d.obraCodigo && !obra) return { encontrada: false, itens: [] };
      return {
        encontrada: true,
        itens: await servico.tarefasAtrasadas(ctx.tenantId, e.id, { obraId: obra?.id, diasAFrente: d.diasAFrente }),
      };
    },
  };
  const entradaSimulacao = z.object({
    obraCodigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,20}$/),
    unidadeCodigo: z.string().trim().min(1).max(20),
    condicoes: condicoesEntrada.omit({ valorCentavos: true }),
  });
  const ferramentaSimulacao: FerramentaAgente = {
    nome: "construtora_simular_parcela",
    descricao:
      "Simula o plano de pagamento de uma unidade à venda pelo preço de tabela: entrada, parcelas mensais corrigidas pelo INCC informado e saldo nas chaves com financiamento SAC ou Price. Só unidades disponíveis. É simulação, não proposta nem aprovação de crédito.",
    entrada: entradaSimulacao,
    permissao: "construtora.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      exigir(ctx, "construtora.ler");
      const d = entradaSimulacao.parse(entrada);
      const e = await empresa(ctx.tenantId);
      const obra = (await servico.listarObras(ctx.tenantId, e.id)).find(
        (o) => o.codigo.toUpperCase() === d.obraCodigo.toUpperCase(),
      );
      const unidade = obra
        ? (await servico.unidades(ctx.tenantId, e.id, obra.id)).find(
            (u) => u.codigo.toUpperCase() === d.unidadeCodigo.toUpperCase(),
          )
        : undefined;
      if (unidade?.status !== "disponivel") return { disponivel: false };
      const s = await regra(() =>
        servico.simular(ctx.tenantId, e.id, unidade.id, { ...d.condicoes, valorCentavos: unidade.precoTabelaCentavos }),
      );
      return {
        disponivel: true,
        unidade: {
          codigo: unidade.codigo,
          descricao: unidade.descricao,
          areaM2: unidade.areaM2,
          precoTabelaCentavos: unidade.precoTabelaCentavos,
        },
        parcelas: s.parcelas,
        saldoChavesCentavos: s.saldoChavesCentavos,
        financiamento: s.financiamento && {
          sistema: s.financiamento.sistema,
          prazoMeses: s.financiamento.prazoMeses,
          primeiraParcelaCentavos: s.financiamento.primeiraParcelaCentavos,
          ultimaParcelaCentavos: s.financiamento.ultimaParcelaCentavos,
          totalJurosCentavos: s.financiamento.totalJurosCentavos,
        },
        aviso: "Simulação sem valor de proposta; correção pelo INCC informado e taxa sujeita à aprovação do banco.",
      };
    },
  };

  const entradaSinapiAgente = z
    .object({
      codigo: z
        .string()
        .trim()
        .regex(/^[0-9A-Za-z./-]{1,20}$/)
        .optional(),
      termo: z.string().trim().min(2).max(100).optional(),
      uf: z.string().trim().length(2).toUpperCase().default("MT"),
      mes: z
        .string()
        .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
        .optional(),
      desoneracao: z.enum(["desonerado", "nao_desonerado"]).default("desonerado"),
      tipo: z.enum(["insumo", "composicao"]).optional(),
      limite: z.number().int().min(1).max(20).default(10),
    })
    .refine((d) => d.codigo || d.termo, "Informe o código SINAPI ou um termo de busca.");
  const ferramentaSinapi: FerramentaAgente = {
    nome: "construtora_consultar_composicao_sinapi",
    descricao:
      "Consulta o preço unitário de composições e insumos na base SINAPI (Caixa/IBGE) importada pela equipe, por código ou termo, UF, mês de referência e regime de desoneração. Sem mês, usa o mais recente carregado. Sem base carregada, responde que não há carga. Só leitura.",
    entrada: entradaSinapiAgente,
    permissao: "construtora.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      exigir(ctx, "construtora.ler");
      const d = entradaSinapiAgente.parse(entrada);
      await empresa(ctx.tenantId);
      const meses = (await config.sinapi.referencias(ctx.tenantId))
        .filter((r) => r.uf === d.uf && r.desoneracao === d.desoneracao)
        .map((r) => r.mes)
        .sort((a, b) => b.localeCompare(a));
      const mes = d.mes ?? meses[0];
      const referencia = { uf: d.uf, mes: mes ?? null, desoneracao: d.desoneracao };
      if (!mes || !meses.includes(mes))
        return {
          encontrado: false,
          referencia,
          mesesDisponiveis: meses,
          motivo: mes
            ? `Base SINAPI ${d.uf} ${d.desoneracao} de ${mes} não carregada.`
            : `Base SINAPI ${d.uf} ${d.desoneracao} não carregada. Importe o arquivo da Caixa em Orçamento > SINAPI.`,
          itens: [],
        };
      const achados = d.codigo
        ? [await config.sinapi.obter(ctx.tenantId, { uf: d.uf, mes, desoneracao: d.desoneracao, codigo: d.codigo })]
        : await config.sinapi.buscar(ctx.tenantId, {
            uf: d.uf,
            mes,
            desoneracao: d.desoneracao,
            termo: d.termo,
            limite: d.limite,
          });
      const itens = achados
        .filter((i): i is NonNullable<typeof i> => !!i && (!d.tipo || i.tipo === d.tipo))
        .map((i) => ({
          codigo: i.codigo,
          tipo: i.tipo,
          descricao: i.descricao,
          unidade: i.unidade,
          precoCentavos: i.precoCentavos,
        }));
      return {
        encontrado: itens.length > 0,
        referencia,
        mesesDisponiveis: meses,
        fonte: "SINAPI (Caixa/IBGE) — base importada pela equipe",
        itens,
      };
    },
  };

  const comercial = {
    empresa,
    async diagnosticoNegocios(ctx: ContextoPlataforma & { tenantId: string }, site: string) {
      exigir(ctx, "construtora.ler");
      const e = await empresa(ctx.tenantId);
      const [obras, unidades, propostas, diagnostico] = await Promise.all([
        servico.listarObras(ctx.tenantId, e.id),
        servico.unidades(ctx.tenantId, e.id),
        servico.propostas(ctx.tenantId, e.id),
        inteligencia(ctx, { site }),
      ]);
      return {
        empresa: e,
        exemplo,
        observadoEm: (config.agora?.() ?? new Date()).toISOString(),
        obras: obras.map((o) => ({
          id: o.id,
          codigo: o.codigo,
          tipo: o.tipo,
          status: o.status,
          cidade: o.endereco.cidade,
          clientePessoaId: o.clientePessoaId,
        })),
        unidades: unidades.map((u) => ({
          id: u.id,
          obraId: u.obraId,
          status: u.status,
          precoTabelaCentavos: u.precoTabelaCentavos,
          atualizadaEm: u.atualizadaEm,
        })),
        propostas: propostas.map((p) => ({
          id: p.id,
          obraId: p.obraId,
          unidadeId: p.unidadeId,
          status: p.status,
          pessoaId: p.pessoaId,
          valorCentavos: p.condicoes.valorCentavos,
          criadaEm: p.criadaEm,
          decididaEm: p.decididaEm,
        })),
        operacao: diagnostico.operacao,
        sinais: diagnostico.sinais,
        projetosPrivados: diagnostico.projetosPrivados,
      };
    },
    async ofertas(tenant: string) {
      const e = await empresa(tenant);
      const [obras, unidades] = await Promise.all([servico.listarObras(tenant, e.id), servico.unidades(tenant, e.id)]);
      return unidades.flatMap((unidade) => {
        const obra = obras.find((o) => o.id === unidade.obraId);
        if (obra?.tipo !== "casa_venda" || obra.status === "paralisada" || unidade.status !== "disponivel") return [];
        return [
          {
            id: unidade.id,
            origem: "construtora" as const,
            versao: unidade.atualizadaEm,
            cidade: obra.endereco.cidade,
            bairro: obra.endereco.bairro,
            tipo: "casa" as const,
            operacao: "venda" as const,
            preco: unidade.precoTabelaCentavos / 100,
            area: unidade.areaM2,
            observadoEm: new Date().toISOString(),
            disponivel: true,
            link: `/plataforma/construtora?unidade=${unidade.id}`,
            naturezaPreco: "tabela" as const,
          },
        ];
      });
    },
  };

  return {
    portalFornecedores,
    servico,
    indices,
    padroesOrcamento,
    fiscalMt,
    fontesSuprimentos,
    comercial,
    router: r,
    modulo: definirModulo({
      nome: "construtora",
      versao: "0.1.0",
      descricao:
        "Construtora do grupo: obras, orçamento com SINAPI e BDI, cronograma com caminho crítico, diário, medições com curva S/EVM, compras e vendas na planta com INCC",
      dependeDe: ["core", "pessoas", ...(config.mercado ? ["leiloes"] : [])],
      permissoes: [...PERMISSOES_CONSTRUTORA],
      eventosPublicados: [...EVENTOS_CONSTRUTORA],
      router: r,
      ferramentas: [
        ferramentaStatus,
        ferramentaAtrasadas,
        ferramentaSimulacao,
        ferramentaSinapi,
        {
          nome: "construtora_inteligencia_territorial",
          descricao:
            "Consulta obras próprias e referências públicas regionais, com cobertura e oportunidades de estudo. Não coleta, não estima vendas e não executa ações comerciais.",
          entrada: entradaInteligencia,
          permissao: "construtora.ler",
          efeitoColateral: false,
          async executar(ctx, entrada) {
            exigir(ctx, "construtora.ler");
            const r = await inteligencia(ctx, entradaInteligencia.parse(entrada));
            return {
              resumo: r.resumo,
              cobertura: r.cobertura,
              historicoProprio: r.historicoProprio,
              oportunidades: r.oportunidades,
              referencias: r.referencias,
              exemplo: r.exemplo,
            };
          },
        },
      ],
      iniciar(deps) {
        deps.servicos.registrar("construtora.comercial", comercial);
      },
    }),
  };
}

export * from "./almoxarifado-obra.ts";
export * from "./app-campo-inspecoes.ts";
export * from "./atendimento-lancamentos-ia.ts";
export * from "./auditoria-juridica-minutas.ts";
export * from "./automacoes-obra.ts";
export * from "./bim-ifc-integrador.ts";
export * from "./carimbo-tempo-rfc3161.ts";
export * from "./clima-obra.ts";
export * from "./comercial-vendas-planta.ts";
export * from "./conferencia-tres-vias.ts";
export * from "./construtora-avancada.ts";
export * from "./copiloto-engenharia-ia.ts";
export * from "./cotador-precos-multi-locais.ts";
export * from "./cpus-analiticas-brasil.ts";
export * from "./cub-nacional.ts";
export * from "./diario-obra.ts";
export * from "./diario-obra.ts";
export {
  type DadosDossieExecutivo,
  extrairRequisicaoPorVozOuTextoIa,
  gerarDossieExecutivoHtml,
  gerarMensagemWhatsAppDossie,
  type ObraCurvaSResumo,
  obterCurvaSObrasGuimaraes,
  type RequisicaoExtraidaIa,
} from "./dossie-executivo-compras.ts";
export * from "./edificios-verticais.ts";
export * from "./estoque-almoxarifado-obra.ts";
export { instrucaoLeituraProposta } from "./evidencias-propostas.ts";
export * from "./financeiro-obra.ts";
export * from "./fornecedores-nacionais.ts";
export * from "./gerador-pranchas-complementares.ts";
export * from "./gerador-pranchas-complementares.ts";
export * from "./gerador-pranchas-detalhes-avancados.ts";
export * from "./gerador-pranchas-especificas-anexos.ts";
export {
  type BoletimMedicao,
  type CndFiscal,
  type ResumoFinanceiroObras,
  ServicoGestaoFinanceiraMedicoes,
} from "./gestao-financeira-medicoes-cnd.ts";
export * from "./ia-preditiva-obras.ts";
export {
  calcularDifalMt,
  consultarEstoqueAlmoxarifadoUltra,
  type ItemEstoqueAlmoxarifadoUltra,
  POLOS_REGIONAIS_MT,
  type PoloRegionalMt,
  type ResultadoConsultaEstoqueUltra,
  type ResultadoDifalMt,
  type ResultadoValidacaoNfe,
  validarChaveNfeSefazMt,
} from "./inteligencia-fiscal-logistica-mt.ts";
export * from "./linha-balanco.ts";
export * from "./linha-balanco-obra.ts";
export type { MonitoramentoLoja } from "./monitoramentos-lojas.ts";
export {
  type ModeloLlmInfo,
  OrquestradorLlmMultimodal,
  type RoteiroCompletoVideo,
} from "./orquestrador-llm-multimodal.ts";
export * from "./padroes-mercado.ts";
export {
  type ArquivoProjetoEngenharia,
  criarProjetoVideoSchema,
  PipelineVideosEngenharia,
  type ProjetoVideoEngenharia,
} from "./pipeline-videos-engenharia.ts";
export * from "./portal-cliente-obra.ts";
export { criarPortalFornecedores, entradaPropostaRegional } from "./portal-fornecedores.ts";
export {
  type PilarGcpStatus,
  type RespostaSignedUrlGcs,
  ServicosGcpIntegrados,
  type StatusInfraestruturaGcp,
} from "./servicos-gcp-integrados.ts";
export * from "./simulador-logistica-difal.ts";
export * from "./video-obra-sketchup.ts";
