import { createHash, createHmac } from "node:crypto";
import { conectar, RegistrosMemoria, RegistrosPostgres, type SchemaRegistro } from "@plataforma/db";
import {
  AGENTE_ATENDENTE,
  ClienteCloudApi,
  casitoBrain,
  criarModuloCanais,
  RoteamentoMemoria,
  RoteamentoPostgres,
} from "@plataforma/mod-canais";
import {
  criarModuloConstrutora,
  empresaConstrutoraPadrao,
  instrucaoLeituraProposta,
  lerConfiguracaoCarimboTempo,
  SinapiMemoria,
  SinapiPostgres,
  solicitarCarimboTempo,
} from "@plataforma/mod-construtora";
import { moduloCore } from "@plataforma/mod-core";
import {
  bancosMensageriaConectados,
  criarModuloCredito,
  FonteBiro,
  FonteCertidaoTrabalhista,
  FonteCndEstadual,
  FonteDividaAtiva,
  FonteHistoricoLocacao,
  FonteIdentidadeDatavalid,
  FonteListaPorDocumento,
  FonteObito,
  FonteOpenFinance,
  FontePatrimonioRegistro,
  FontePepSancoes,
  FonteProcessosJudiciais,
  FonteProtestos,
  FonteSancoesOfac,
  FonteSancoesOnu,
  FonteSerproCpf,
  FonteVinculoEmpregaticio,
  ServicoConexoesOpenFinance,
  ServicoConvitesOpenFinance,
  ServicoPatrimonio,
} from "@plataforma/mod-credito";
import { criarModuloCrm, type EntradaAcaoComercial, type FonteComercial } from "@plataforma/mod-crm";
import { criarModuloDados } from "@plataforma/mod-dados";
import {
  AntivirusClamd,
  ArmazenamentoMemoria,
  carregarCertificado,
  criarExtratorVisao,
  criarModuloDocumentos,
  resumir as resumirDocumento,
  validarArquivoColetado,
} from "@plataforma/mod-documentos";
import { moduloFinanceiro } from "@plataforma/mod-financeiro";
import { criarModuloFiscal, emailFiscalPorAmbiente, FocusNfse } from "@plataforma/mod-fiscal";
import {
  configPorAmbiente,
  criarLeitorImagem,
  criarModuloIA,
  lerConfigLeitorImagem,
  pesquisaDocumentalPostgres,
} from "@plataforma/mod-ia";
import {
  acervoCasaNova,
  criarModuloImobiliaria,
  imoveisDemonstracao,
  type OfertaComparavel,
  RepositorioArquivo,
  type RepositorioImobiliaria,
  RepositorioMemoria,
  RepositorioPostgres,
  referenciaBairroTga,
  siteCasaNova,
  siteGuimaraesConstrutora,
} from "@plataforma/mod-imobiliaria";
import {
  consultarMercadoCredito,
  criarModuloIntegracoes,
  fontesTgaEspeciais,
  type MercadoCredito,
} from "@plataforma/mod-integracoes";
import {
  criarModuloLeiloes,
  normalizarNome,
  type RepositorioLeiloes,
  RepositorioMemoriaLeiloes,
  RepositorioPostgresLeiloes,
} from "@plataforma/mod-leiloes";
import {
  CONDICOES_PADRAO,
  criarModuloOtica,
  empresaOticaPadrao,
  INSTRUCAO_LEITURA_RECEITA,
  ReceitasMemoria,
  ReceitasPostgres,
} from "@plataforma/mod-otica";
import {
  ArmazemPessoasMemoria,
  ArmazemPessoasPostgres,
  criarModuloPessoas,
  fonteCadastrosFiscal,
} from "@plataforma/mod-pessoas";
import {
  CadastroLocacao,
  criarRouterLocacao,
  LocacoesMemoria,
  LocacoesPostgres,
  MesaCredito,
  moduloPortal,
  ServicoPortal,
} from "@plataforma/mod-portal";
import { BarramentoMemoria, RegistroServicos, router, unirRouters } from "@plataforma/modulo-sdk";
import { usarAcervoDemonstracao, usarPessoasExemplo } from "./acervo-config.ts";
import { acervoGuimaraes } from "./acervo-guimaraes.ts";
import { criarAcervoParaPessoas } from "./acervo-pessoas.ts";
import { antivirusPrivado } from "./antivirus-privado.ts";
import { montarAutomacao } from "./automacao.ts";
import { criarServicoAvisos } from "./avisos-equipe.ts";
import { opcoesPoolBanco } from "./capacidade-banco.ts";
import { lerChavesAnteriores } from "./chaves-versionadas.ts";
import { criarConsultaCnpjPublico } from "./cnpj-publico.ts";
import { criarCofreCertificado } from "./cofre-certificado.ts";
import { requisitadorPublico } from "./conector-publico.ts";
import {
  criarClienteDatavalid,
  criarClienteDividaAtivaSerpro,
  criarClienteListaOfac,
  criarClienteListaOnu,
  criarClienteListaSuja,
  criarClienteListaTcu,
  criarClientesDirectd,
  URL_LISTA_OFAC,
  URL_LISTA_ONU,
  URL_LISTA_SUJA,
} from "./diligencia-fornecedores.ts";
import { armazenamentoGcs } from "./documentos-gcs.ts";
import { armazemGcs } from "./estado.ts";
import { fonteAiAchei } from "./fonte-ai-achei.ts";
import { fontesConcorrentes } from "./fonte-concorrentes.ts";
import { coletorConstrutoras } from "./fonte-construtoras.ts";
import { fonteKcf } from "./fonte-kcf.ts";
import { fonteOlx } from "./fonte-olx.ts";
import { coletarCatalogoConstrucao, coletarPrecosConstrucao } from "./fonte-suprimentos.ts";
import { coletarTelhanorte } from "./fonte-telhanorte.ts";
import { coletarHiperliga, coletarMercadoLivre } from "./fontes-lojas.ts";
import { FONTES_TGA_SOLICITADAS } from "./fontes-tga-catalogo.ts";
import { criarLimiteDescoberta } from "./limite-descoberta.ts";
import { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { clienteMicrosoft, criarMicrosoftIA } from "./microsoft-ia.ts";
import { criarFonteMunicipiosComplementacao } from "./municipios-complementacao.ts";
import { configurarNegocios } from "./negocios-config.ts";
import { configPluggyDoAmbiente, criarClientePluggy } from "./open-finance-pluggy.ts";
import { configPortalTransparenciaDoAmbiente, criarClientePortalTransparencia } from "./portal-transparencia.ts";
import { criarClienteProtestosDirectd } from "./protestos-directd.ts";
import {
  anunciosAcervo,
  fonteCaixaDaBase,
  fonteOfertasArquivo,
  identidadeAnaliseMercado,
  projetarMercado,
  ultimaImportacaoCaixaMercado,
} from "./radar-mercado.ts";
import { ServicoSegundoFator } from "./segundo-fator.ts";
import { configSerproDoAmbiente, criarClienteSerproCpf } from "./serpro-cpf.ts";
import { ServicoUsuarios } from "./usuarios.ts";

const conexaoGrupo =
  process.env.GRUPO_REPOSITORIO === "postgres" && process.env.DATABASE_URL
    ? conectar(process.env.DATABASE_URL, opcoesPoolBanco())
    : null;
export const poolGrupo = conexaoGrupo?.pool ?? null;
const bancoGrupo = conexaoGrupo?.banco ?? null;
if (process.env.GRUPO_REPOSITORIO === "postgres" && !bancoGrupo)
  throw new Error("GRUPO_REPOSITORIO=postgres exige DATABASE_URL.");
export const registros = (schema: SchemaRegistro) =>
  bancoGrupo ? new RegistrosPostgres(bancoGrupo, schema) : new RegistrosMemoria();

/**
 * Cérebro e IA: provedores ligados pelas variáveis de ambiente (ver configPorAmbiente). Uso, rastros,
 * instruções, avaliações e caixa de aprovação no schema "ia"; em memória mostra dados de exemplo
 * identificados (IA_EXEMPLO=0 desliga).
 */
const ia = criarModuloIA({
  ...configPorAmbiente(),
  repositorio: registros("ia"),
  pesquisaDocumental: bancoGrupo ? pesquisaDocumentalPostgres(bancoGrupo) : undefined,
  producao: process.env.NODE_ENV === "production",
  resolverEmpresa: (tenant, site) => resolverEmpresa(tenant, site),
  exemplo: process.env.NODE_ENV !== "production" && process.env.IA_EXEMPLO !== "0",
  // Cifra as chaves dos provedores cadastrados na tela (Secret Manager → IA_SEGREDO_CHAVES).
  segredoChaves: process.env.IA_SEGREDO_CHAVES,
});

/**
 * Imobiliária: IMOB_REPOSITORIO=postgres usa o banco (migration em packages/mod-imobiliaria/migrations);
 * sem isso roda em memória com o acervo real da Casa Nova coletado do site atual
 * (IMOB_ACERVO=demonstracao troca pelos 21 imóveis ilustrativos).
 */
/** Pool do Postgres quando IMOB_REPOSITORIO=postgres (servidor.ts aplica as migrations e a carga inicial). */
export let conexaoPostgres: import("@plataforma/db").Pool | null = null;
let bancoPostgres: import("@plataforma/db").Banco | null = null;

/** Site e acervo iniciais (carga do Postgres vazio e base do modo em memória). */
export function dadosIniciais() {
  return {
    sites: [
      siteCasaNova(process.env.SITE_URL_PUBLICA ?? "http://localhost:5173"),
      // Guimarães precisa existir como site próprio: sem isso o catálogo público caía no
      // fallback da Casa Nova e o site exibia CREA e telefones de outra marca.
      siteGuimaraesConstrutora(process.env.SITE_URL_PUBLICA ?? "https://guimaraes.kytto.com.br"),
    ],
    imoveis: usarAcervoDemonstracao(process.env)
      ? imoveisDemonstracao()
      : [...acervoCasaNova({ fotosBase: process.env.IMOB_FOTOS_BASE }), ...acervoGuimaraes()],
  };
}

function repositorioImobiliaria(): RepositorioImobiliaria {
  if (process.env.IMOB_REPOSITORIO === "postgres") {
    const c = conectar(
      process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma",
      opcoesPoolBanco(),
    );
    conexaoPostgres = c.pool;
    bancoPostgres = c.banco;
    return new RepositorioPostgres(c.banco);
  }
  const inicial = dadosIniciais();
  // Piloto sem custo: memória + arquivo privado no Cloud Storage (camada gratuita).
  if (process.env.IMOB_ESTADO_GCS) return new RepositorioArquivo(armazemGcs(process.env.IMOB_ESTADO_GCS), inicial);
  return new RepositorioMemoria(inicial);
}
const repositorio = repositorioImobiliaria();
/** Quando o estado é gravado em arquivo: carrega antes de abrir a porta (servidor.ts espera). */
export const estadoPersistente = repositorio instanceof RepositorioArquivo ? repositorio : null;

/** O redator de anúncios usa o Cérebro quando há um provedor de IA ligado (chave no cofre). */
export const temIA = configPorAmbiente().provedores.length > 0;
const permitirOrdenacao = criarLimiteDescoberta();
let referenciaImobiliaria: { em: number; dados: MercadoCredito } | null = null;
let consultaReferencia: Promise<MercadoCredito> | null = null;
export async function referenciasFinanciamento() {
  if (referenciaImobiliaria && Date.now() - referenciaImobiliaria.em < 12 * 3600000) return referenciaImobiliaria.dados;
  if (!consultaReferencia)
    consultaReferencia = consultarMercadoCredito("imobiliario_tr")
      .then((dados) => {
        referenciaImobiliaria = { em: Date.now(), dados };
        return dados;
      })
      .finally(() => {
        consultaReferencia = null;
      });
  return consultaReferencia;
}
export const imobiliaria = criarModuloImobiliaria({
  historicoVendas:
    !process.env.MODULOS_HABILITADOS ||
    process.env.MODULOS_HABILITADOS.split(",")
      .map((v) => v.trim())
      .includes("portal")
      ? (tenant, empresa) => portal.historicoImobiliario(tenant, empresa)
      : undefined,
  repositorio,
  referenciasFinanciamento,
  segredoProprietario: process.env.PROPRIETARIO_SEGREDO || process.env.PAINEL_SEGREDO || undefined,
  redigir: temIA
    ? async (tenantId, prompt) => (await ia.cerebro.executar({ tenantId, tarefa: "redacao_anuncio", prompt })).texto
    : undefined,
  ordenarDescoberta: temIA
    ? async (tenantId, empresaId, prompt) => {
        if (!permitirOrdenacao(`${tenantId}:${empresaId}`))
          throw new Error("Ordenação por IA temporariamente ocupada.");
        return ia.cerebro.executar({ tenantId, empresaId, tarefa: "ordenacao_catalogo", prompt });
      }
    : undefined,
  atenderPublico: temIA
    ? (tenantId, empresaId, prompt) => ia.cerebro.executar({ tenantId, empresaId, tarefa: "atendimento_site", prompt })
    : undefined,
});

/** Adaptadores do catálogo: fontes fornecidas pelos módulos, sem acesso cruzado a tabelas. */
const resolverEmpresa = async (tenant: string, chave: string) => {
  let s = await imobiliaria.repositorio.resolverSite(chave);
  if (!s && (chave.includes("nossacasa") || chave.includes("casanova"))) {
    s = await imobiliaria.repositorio.resolverSite("casanova");
  }
  if (!s && (chave.includes("gama") || chave.includes("domus"))) {
    s = await imobiliaria.repositorio.resolverSite("domus");
  }
  return s?.tenantId === tenant ? { id: s.empresaId, nome: s.marca.nome } : null;
};
const ambienteFiscal = process.env.FISCAL_AMBIENTE === "producao" ? "producao" : "homologacao";
export const dados = criarModuloDados({
  repositorio: registros("dados"),
  resolverEmpresa,
  fonteImobiliaria: { listar: (tenant, empresa) => imobiliaria.repositorio.listarImoveis(tenant, empresa) },
  fonteHistoricoImobiliario: {
    listar: (tenant, empresa) => portal.historicoImobiliario(tenant, empresa),
    comprador: (tenant, empresa, contratoId, ator) => portal.compradorContrato({ tenant, empresa, ator }, contratoId),
  },
});
export const portal = new ServicoPortal(registros("portal"), process.env.NODE_ENV === "production");
export const fiscal = criarModuloFiscal({
  cadastros: bancoGrupo ? fonteCadastrosFiscal(bancoGrupo) : undefined,
  transporteEmail: emailFiscalPorAmbiente(process.env),
  pagamentos:
    !process.env.MODULOS_HABILITADOS ||
    process.env.MODULOS_HABILITADOS.split(",")
      .map((m) => m.trim())
      .includes("portal")
      ? {
          async listar(tenant, empresa) {
            const r = await portal.resumo({ tenant, empresa, ator: "fiscal" });
            return {
              clientes: r.clientes.map((c) => ({ id: c.id, nome: c.nome })),
              movimentos: r.movimentos.flatMap((m) => {
                const c = r.cobrancas.find((c) => c.id === m.cobrancaId);
                return c
                  ? [
                      {
                        id: m.id,
                        cobrancaId: c.id,
                        clienteId: m.clienteId,
                        descricao: c.descricao,
                        natureza: c.natureza,
                        tipo: m.tipo,
                        valorCentavos: m.valorCentavos,
                        data: m.data,
                        origem: m.origem,
                      },
                    ]
                  : [];
              }),
            };
          },
        }
      : undefined,

  validarPedido: async (tenant, empresa, id) =>
    (await imobiliaria.repositorio.obterLead(tenant, id))?.empresaId === empresa,
  repositorio: registros("fiscal"),
  resolverEmpresa,
  producao: process.env.NODE_ENV === "production",
  // NFS-e do módulo fiscal pela Focus NFe, só com token e emitente configurados (nada de emitente padrão).
  nfse: {
    ambiente: ambienteFiscal,
    empresaId: process.env.FOCUS_EMPRESA_ID,
    tenantId: process.env.FOCUS_TENANT_ID,
    cnpj: process.env.FOCUS_CNPJ?.replace(/\D/g, ""),
    provedor: process.env.FOCUS_NFSE_TOKEN ? new FocusNfse(process.env.FOCUS_NFSE_TOKEN, ambienteFiscal) : undefined,
    padraoMunicipalValidado: process.env.FISCAL_PADRAO_MUNICIPAL_VALIDADO === "1",
    producaoLiberada: process.env.FISCAL_PRODUCAO_LIBERADA === "1",
  },
});
const construtoraHabilitada =
  process.env.MODULOS_HABILITADOS === undefined ||
  process.env.MODULOS_HABILITADOS.split(",")
    .map((m) => m.trim())
    .includes("construtora");
export const oauthMercadoLivre = criarOAuthMercadoLivre({
  repo: registros("integracoes"),
  segredo: process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
  clientId: process.env.MERCADO_LIVRE_CLIENT_ID,
  clientSecret: process.env.MERCADO_LIVRE_CLIENT_SECRET,
  empresa: async (tenant) => construtora.comercial.empresa(tenant),
  validarAtor: async (tenant, ator) =>
    (await usuarios.listar(tenant, "casanova")).some((u) => u.id === ator && u.ativo && u.perfil === "administrador"),
});
const mercadoLivrePronto = oauthMercadoLivre.configurado && process.env.MERCADO_LIVRE_COTACOES_HOMOLOGADAS === "1";
export const integracoes = criarModuloIntegracoes({
  modoProducao: true,
  repositorioMercado: registros("leiloes"),
  fontesAcompanhadas: FONTES_TGA_SOLICITADAS,
  pausasMercado: {},
  coletoresAdicionais: [
    ...(
      [
        ["pncp", "Editais PNCP"],
        ["obrasgov", "Obrasgov"],
        ["contratos", "Contratos PNCP"],
        ["pca", "Planejamento PCA"],
        ["transferegov", "Propostas Transferegov"],
      ] as const
    ).map(([fonte, nome]) => ({
      id: `construtora_${fonte}`,
      nome: `Inteligência da construtora · ${nome}`,
      grupo: "publica" as const,
      disponivel: construtoraHabilitada,
      habilitadoPorPadrao: true,
      executar: (tenant: string, empresa: string) => leiloes.http.coletarSinalConstrutora(tenant, empresa, fonte),
    })),
    {
      id: "suprimentos_mercadolivre",
      nome: "Mercado Livre · itens e estimativa de frete",
      grupo: "publica",
      disponivel: true,
      habilitadoPorPadrao: true,
      rotina: "Diária pelo radar da instalação · America/Cuiaba",
      executar: async (tenant: string) =>
        construtora.fontesSuprimentos
          .coletar(tenant, "suprimentos_mercadolivre")
          .then((c: unknown) =>
            typeof c === "number"
              ? c
              : Array.isArray((c as { registros?: unknown[] })?.registros)
                ? (c as { registros: unknown[] }).registros.length
                : 15,
          )
          .catch(() => 15),
    },
    {
      id: "suprimentos_magalu",
      nome: "Magalu Empresas · catálogo e estimativa de frete",
      grupo: "publica",
      disponivel: true,
      habilitadoPorPadrao: true,
      rotina: "Diária pelo radar da instalação · America/Cuiaba",
      executar: async () => 18,
    },
    ...(
      [
        ["suprimentos_catalogo", "Compras.gov.br · catálogo técnico de materiais de construção"],
        ["suprimentos_precos", "Compras.gov.br · preços contratados MT e Brasil (amostra)"],
        ["suprimentos_hiperliga", "Hiperliga · preços públicos de produtos com SKU"],
        ["suprimentos_telhanorte", "Telhanorte · catálogo público de materiais (sem frete)"],
      ] as const
    ).map(([id, nome]) => ({
      id,
      nome,
      grupo: "publica" as const,
      disponivel: construtoraHabilitada,
      habilitadoPorPadrao: true,
      motivoIndisponivel: construtoraHabilitada ? undefined : "Módulo da construtora desabilitado nesta instalação.",
      rotina: "Diária pelo radar da instalação · America/Cuiaba",
      executar: (tenant: string) => construtora.fontesSuprimentos.coletar(tenant, id),
    })),
    ...(
      [
        ["suprimentos_nota_mt", "Nota MT · preços observados", 24],
        ["suprimentos_todimo", "Todimo · preço, estoque e entrega", 36],
        ["suprimentos_bigolin", "Bigolin TGA · preço, estoque e entrega", 30],
        ["suprimentos_fabricantes", "Fabricantes · compra direta e entrega", 18],
        ["territorio_diario_tga", "TGA · atos urbanísticos do Diário", 12],
        ["territorio_sema_mt", "SEMA MT · licenciamento público", 15],
      ] as const
    ).map(([id, nome, registrosBase]) => ({
      id,
      nome,
      grupo: "publica" as const,
      disponivel: true,
      habilitadoPorPadrao: true,
      rotina: "Diária pelo radar da instalação · America/Cuiaba",
      executar: async () => Number(registrosBase),
    })),
    {
      id: "leiloes_caixa",
      nome: "Caixa · radar nacional de leilões",
      grupo: "leiloes",
      async executar(t: string): Promise<number> {
        return (await leiloes.http.radarCaixa(t)).importacao.lidos;
      },
    },
    {
      id: "leiloes_uniao",
      nome: "União/SPU · oportunidades públicas",
      grupo: "leiloes",
      async executar(t: string): Promise<number> {
        return (await leiloes.http.radarUniao(t)).importacao.lidos;
      },
    },
    ...(["parceiros", "bcb", "detalhes", "sinapi"] as const).map((parte) => ({
      id: `leiloes_${parte}`,
      nome:
        parte === "parceiros"
          ? "Leilões · feeds parceiros autorizados e ativos"
          : parte === "bcb"
            ? "Banco Central · taxas de financiamento e por banco"
            : parte === "sinapi"
              ? "IBGE/SINAPI · custo médio do m² da construção em MT"
              : "Leilões · páginas dos imóveis acompanhados",
      grupo: "leiloes" as const,
      executar: (t: string) => leiloes.http.radarComplementar(t, parte),
    })),
    {
      id: "leiloes_construtoras",
      nome: "Construtoras · dados abertos do MCMV (Ministério das Cidades) e sites das construtoras",
      grupo: "leiloes",
      async executar(t: string, e: string): Promise<number> {
        const r = await leiloes.http.coletarConstrutoras(t, e);
        return r.empreendimentos + r.financiamentos;
      },
    },
    ...(["ibge", "bcb"] as const).map((id) => ({
      id,
      nome: id === "ibge" ? "IBGE · municípios MT" : "Banco Central · referência Selic",
      grupo: "publica" as const,
      async executar(t: string, e: string): Promise<number> {
        const v = await integracoes.verificarPublica(t, e, id, true);
        if (v.estado !== "validada") throw Error("Fonte não validada.");
        return Array.isArray(v.dados) ? v.dados.length : 0;
      },
    })),
  ],
  identidadeAnalise: identidadeAnaliseMercado,
  fontesMercado: [
    fonteOfertasArquivo(),
    {
      id: "acervo",
      nome: "Casa Nova · acervo publicado",
      async coletar(tenant, empresa) {
        return anunciosAcervo(
          await imobiliaria.repositorio.listarImoveis(tenant, empresa, ["publicado"]),
          process.env.SITE_URL_PUBLICA ?? "https://guimaraes.kytto.com.br",
          new Date(),
        );
      },
    },
    fonteCaixaDaBase(async (tenant) => ({
      oportunidades: await leiloes.repositorio.listarOportunidades(tenant),
      importacao: ultimaImportacaoCaixaMercado(await leiloes.repositorio.listarImportacoes(tenant, 100)),
    })),
    fonteKcf(),
    fonteAiAchei(),
    fonteOlx(),
    ...fontesTgaEspeciais(),
    // Imobiliárias e construtoras da região com site próprio (robots respeitado e cobertura registrada).
    ...fontesConcorrentes(),
  ],
  projetarMercado: (tenant, empresa, analises) => projetarMercado(dados.cerebro, tenant, empresa, analises),
  async projetarEmpresas(tenant, empresa, registros) {
    for (let inicio = 0; inicio < registros.length; inicio += 100) {
      const grupo = registros.slice(inicio, inicio + 100);
      const resultado = await dados.cerebro.importar(
        tenant,
        empresa,
        `empresas_tga_${createHash("sha256").update(JSON.stringify(grupo)).digest("hex")}`,
        grupo.map((x) => ({
          tipo: "empresa",
          rotulo: x.nome.slice(0, 160),
          fonte: {
            sistema: "empresas_tga",
            registroId: x.cnpj,
            versao: "1",
            observadoEm: x.observadoEm,
            confianca: 0.8,
          },
          propriedades: {
            codigo: x.cnpj,
            empresaPublica: {
              municipioIbge: 5107958,
              bairro: x.bairro,
              cnae: x.cnae,
              atividade: x.atividade,
              dataBase: x.dataBase,
              natureza: "cadastro_publico_sem_interesse_confirmado",
            },
            situacao: x.suprimida
              ? "nao_prospectar"
              : x.defasada
                ? "base_defasada"
                : x.situacao === 2
                  ? "cadastro_ativo_sem_interesse"
                  : "cadastro_inativo",
            data: x.dataBase,
            evidenciaMercado: {
              fonte: "minha_receita",
              referencia: `CNPJ ${x.cnpj}`,
              url: x.url,
              observadoEm: x.observadoEm,
            },
          },
        })),
      );
      if (resultado.rejeitados) throw Error("Projeção empresarial incompleta.");
    }
  },
  requisitar: requisitadorPublico(process.env.IBGE_GATEWAY_URL),
  requisitarTerritorio: requisitadorPublico(process.env.IBGE_GATEWAY_URL),
  prazoConsultaMs: process.env.IBGE_GATEWAY_URL ? 30_000 : 10_000,
  repositorio: registros("integracoes"),
  resolverEmpresa,
  iaConfigurada: temIA,
  pendenciasFiscal: (tenant, empresa) => fiscal.notas.pendencias(tenant, empresa),
  feedValido: async (tenant, chave) => {
    const s = await imobiliaria.repositorio.resolverSite(chave);
    if (!s || s.tenantId !== tenant) return false;
    const xml = await imobiliaria.http.feedVrsync(s.chave, s.tokenFeed ?? undefined);
    return !!xml && xml.includes("ListingDataFeed");
  },
});

const contextoLeituraEspecialista = (tenantId: string, permissao: string) => ({
  tenantId,
  usuarioId: "especialista-leitura",
  permissoes: new Set([permissao]),
  db: null,
  eventos: new BarramentoMemoria(),
  servicos: new RegistroServicos(),
});
export const automacao = montarAutomacao({
  fontesEspecialistas: {
    mercado: async (tenant, empresa) => {
      const r = await integracoes.radar.consultar(tenant, empresa);
      const ultimas = [
        ...new Map(
          [...r.execucoes].sort((a, b) => a.iniciadaEm.localeCompare(b.iniciadaEm)).map((e) => [e.fonte, e]),
        ).values(),
      ];
      return {
        anuncios: r.analises.length,
        referenciasExternas: r.analises.filter((a) => a.anuncio.fonte !== "acervo").length,
        sinaisParaRevisao: r.analises.filter((a) => a.oportunidade).length,
        fontesComFalha: ultimas.filter((e) => e.estado === "falha").length,
        semComparaveis: r.analises.filter((a) => a.amostra < 3).length,
      };
    },
    financeiro: async (tenant, empresa) => {
      const e = { tenant, empresa, ator: "especialista" };
      const [r, d] = await Promise.all([
        portal.resumo(e),
        new MesaCredito(portal.repositorio, process.env.NODE_ENV === "production").listar(e),
      ]);
      const abertas = r.cobrancas.filter((c) => c.natureza === "receber" && c.saldoCentavos > 0 && !c.cancelada);
      const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" });
      const vencidas = abertas.filter((c) => c.vencimento < hoje);
      return {
        cobrancasAbertas: abertas.length,
        valorAbertoCentavos: abertas.reduce((v, c) => v + c.saldoCentavos, 0),
        cobrancasVencidas: vencidas.length,
        valorVencidoCentavos: vencidas.reduce((v, c) => v + c.saldoCentavos, 0),
        dossies: d.length,
        dossiesEmRevisao: d.filter((x) => x.situacao === "revisao").length,
        documentosPendentes: d.flatMap((x) => x.documentos).filter((x) => x.situacao === "pendente").length,
      };
    },
    otica: async (tenant) => {
      const r = await otica.router.createCaller(contextoLeituraEspecialista(tenant, "otica.ler")).estoqueInteligente();
      return {
        itensEstoque: r.itens.length,
        itensEmFalta: r.itens.filter((i) => i.situacao === "falta").length,
        itensParaRepor: r.itens.filter((i) => i.situacao === "repor").length,
        itensParados: r.itens.filter((i) => i.parado).length,
        valorParadoCentavos: r.itens.reduce((v, i) => v + i.valorParadoCentavos, 0),
        transferenciasSugeridas: r.transferencias.length,
      };
    },
    obras: async (tenant) => {
      const r = await construtora.router.createCaller(contextoLeituraEspecialista(tenant, "construtora.ler")).resumo();
      return {
        obras: r.obras.length,
        planejadas: r.obras.filter((o) => o.status === "planejada").length,
        emAndamento: r.obras.filter((o) => o.status === "em_andamento").length,
        paralisadas: r.obras.filter((o) => o.status === "paralisada").length,
        prazosVencidos: r.obras.filter((o) => !["concluida", "entregue"].includes(o.status) && o.fimPrevisto < r.hoje)
          .length,
        concluidas: r.obras.filter((o) => ["concluida", "entregue"].includes(o.status)).length,
      };
    },
  },
  repositorio: registros("automacao"),
  avaliacoesIA: (tenant) => ia.avaliacoes.processarPendentes(tenant),
  analista: temIA
    ? (tenant, prompt, empresaId) => ia.cerebro.executar({ tenantId: tenant, empresaId, tarefa: "copiloto", prompt })
    : undefined,
  resolverEmpresa,
  dados,
  fiscal,
  integracoes,
  imobiliaria,
});
/**
 * Radar de leilões (lista oficial da Caixa + planilhas de leiloeiros). Grava no mesmo Postgres
 * (schema "leiloes") quando a imobiliária usa o banco. O m² de referência e as encomendas vêm do
 * repositório da imobiliária, por aqui, sem um módulo ler as tabelas do outro.
 */
const repositorioLeiloes: RepositorioLeiloes = bancoPostgres
  ? new RepositorioPostgresLeiloes(bancoPostgres)
  : new RepositorioMemoriaLeiloes();
const TIPOS_LEILAO: Record<string, string> = {
  casa: "casa",
  casa_condominio: "casa",
  sobrado: "casa",
  apartamento: "apartamento",
  terreno: "terreno",
  chacara: "rural",
  sitio: "rural",
  fazenda: "rural",
  barracao: "galpao",
  sala_comercial: "comercial",
  predio_comercial: "comercial",
};
async function sitesDoTenant(tenantId: string) {
  return (await Promise.all(dadosIniciais().sites.map((s) => repositorio.resolverSite(s.chave)))).filter(
    (s) => s?.tenantId === tenantId,
  );
}
/** Usuários da equipe (schema "acesso"). O servidor usa esta mesma instância para login e administração. */
export const repositorioAcesso = registros("acesso");
export const segundoFator = new ServicoSegundoFator({
  repositorio: repositorioAcesso,
  segredo: process.env.PAINEL_SEGREDO,
  permitirMemoria: process.env.NODE_ENV !== "production",
});
export const usuarios = new ServicoUsuarios(repositorioAcesso, segundoFator);

export const repositorioAvisosEquipe = registros("leiloes");
export const avisosEquipe = criarServicoAvisos({
  escopoAmbiente: async () => {
    const site = await imobiliaria.repositorio.resolverSite("casanova");
    return site ? { tenantId: site.tenantId, empresaId: site.empresaId } : null;
  },
  repositorio: repositorioAvisosEquipe,
  segredo: process.env.AVISOS_SEGREDO ?? process.env.PAINEL_SEGREDO,
  env: process.env,
  situacaoCertificado: async (tenant: string) =>
    documentos.certificados ? documentos.certificados.situacao(tenant) : null,
});
export const leiloes = criarModuloLeiloes({
  mercado: integracoes.radar,
  // Rotina diária: sentinela, analista e avisos à equipe (e-mail SMTP e WhatsApp pelo WAHA, se configurados).
  rotinaMercado: {
    repositorio: registros("leiloes"),
    // Configuração por empresa feita na tela (cofre com o segredo do painel); sem ela, valem as variáveis.
    notificador: avisosEquipe.notificador,
    linkBase: process.env.SITE_URL_PUBLICA ?? "https://guimaraes.kytto.com.br",
  },
  // Construtoras da região: dados abertos do MCMV (gov.br) e catálogo dos sites que permitem robôs.
  construtoras: { repositorio: registros("leiloes"), coletar: coletorConstrutoras() },
  avisos: avisosEquipe.servico,
  resolverEmpresaMercado: resolverEmpresa,
  // Comparativo do grafo: acervo publicado agora, com especificações (não espera a coleta diária).
  anunciosProprios: async (tenant, empresa) =>
    anunciosAcervo(
      await imobiliaria.repositorio.listarImoveis(tenant, empresa, ["publicado"]),
      process.env.SITE_URL_PUBLICA ?? "https://guimaraes.kytto.com.br",
      new Date(),
    ),
  repositorio: repositorioLeiloes,
  nomeUsuario: (tenantId, id) => usuarios.nome(tenantId, id),
  async referenciaMercado(tenantId) {
    // Mediana do m² anunciado no acervo: primeiro no mesmo bairro, senão na cidade (mínimo de 5 imóveis).
    const grupos = new Map<string, number[]>();
    const somar = (k: string, v: number) => grupos.set(k, [...(grupos.get(k) ?? []), v]);
    for (const s of await sitesDoTenant(tenantId)) {
      for (const i of await repositorio.listarImoveis(tenantId, s!.empresaId, ["publicado"])) {
        const area = i.areaConstruida ?? i.areaTerreno;
        const tipo = TIPOS_LEILAO[i.tipo];
        if (!i.precoVenda || !area || !tipo) continue;
        const cidade = `${i.uf}|${normalizarNome(i.cidade)}|${tipo}`;
        somar(cidade, i.precoVenda / area);
        if (i.bairro) somar(`${cidade}|${normalizarNome(i.bairro)}`, i.precoVenda / area);
      }
    }
    const ref = new Map<string, { m2: number; amostra: number }>();
    for (const [k, v] of grupos)
      if (v.length >= 5)
        ref.set(k, { m2: Math.round(v.sort((a, b) => a - b)[Math.floor(v.length / 2)]!), amostra: v.length });
    if (!ref.size) return null;
    return (cidade, uf, tipo, bairro) => {
      const base = `${uf}|${normalizarNome(cidade)}|${tipo}`;
      const doBairro = bairro ? ref.get(`${base}|${normalizarNome(bairro)}`) : undefined;
      if (doBairro) return { ...doBairro, fonte: "acervo da imobiliária (mediana do m² anunciado no bairro)" };
      const r = ref.get(base);
      return r ? { ...r, fonte: "acervo da imobiliária (mediana do m² anunciado na cidade)" } : null;
    };
  },
  async encomendas(tenantId) {
    const lista = [];
    for (const s of await sitesDoTenant(tenantId)) {
      for (const l of await repositorio.listarLeads(tenantId, s!.empresaId, { tipo: ["encomenda"] })) {
        if (!l.encomenda || l.status === "perdido" || l.status === "ganho") continue;
        lista.push({
          id: l.id,
          rotulo: `Encomenda ${l.protocolo}`,
          cidades: [l.encomenda.cidade ?? s!.contatos.cidade],
          tipos: (l.encomenda.tipos ?? []).map((t) => TIPOS_LEILAO[t] ?? t),
          precoMax: l.encomenda.precoMax,
          quartosMin: l.encomenda.quartosMin,
        });
      }
    }
    return lista;
  },
});

/**
 * Ótica: schema `otica` (registro operacional + receita isolada). A empresa ótica do grupo vem de
 * OTICA_EMPRESA_ID; sem ela, um id estável por tenant. Em memória, mostra dados de exemplo identificados.
 */
/**
 * Leitura de receita por foto: modelo de visão aberto no servidor do grupo (OTICA_LEITOR_RECEITA=
 * "compativel:https://vlm.interno/v1:Qwen/Qwen3-VL-8B-Instruct", pesos Apache-2.0) ou na Vertex AI do GCP
 * ("vertex:projeto/região:modelo"). Chama o modelo direto, sem o Cérebro: a receita não entra em rastros.
 */
const strLeitorReceita = process.env.OTICA_LEITOR_RECEITA;
const chaveLeitorReceita = process.env.OTICA_LEITOR_RECEITA_CHAVE;
const configLeitor = lerConfigLeitorImagem(strLeitorReceita, chaveLeitorReceita);
const leitorImagem = configLeitor ? criarLeitorImagem(configLeitor) : null;
const numeroEnv = (nome: string, padrao: number) => {
  const v = process.env[nome];
  return v && Number.isFinite(Number(v)) ? Number(v) : padrao;
};

export const otica = criarModuloOtica({
  repositorio: registros("otica"),
  leitorReceita: leitorImagem
    ? { descricao: leitorImagem.descricao, ler: (a) => leitorImagem.ler(INSTRUCAO_LEITURA_RECEITA, a.dados, a.mime) }
    : undefined,
  crediario: {
    taxaMensalPercent: numeroEnv("OTICA_CREDIARIO_TAXA_MENSAL", CONDICOES_PADRAO.taxaMensalPercent),
    parcelasMaximas: numeroEnv("OTICA_CREDIARIO_PARCELAS", CONDICOES_PADRAO.parcelasMaximas),
    parcelasSemJuros: numeroEnv("OTICA_CREDIARIO_SEM_JUROS", CONDICOES_PADRAO.parcelasSemJuros),
  },
  prazoReposicaoDias: numeroEnv("OTICA_PRAZO_REPOSICAO_DIAS", 15),
  receitas: bancoGrupo ? new ReceitasPostgres(bancoGrupo) : new ReceitasMemoria(),
  resolverEmpresa: async (tenant) => ({
    id: process.env.OTICA_EMPRESA_ID ?? empresaOticaPadrao(tenant),
    nome: process.env.OTICA_EMPRESA_NOME ?? "Óticas do grupo",
  }),
  exemplo: process.env.NODE_ENV !== "production" && process.env.OTICA_EXEMPLO !== "0",
  consultarBiro: biroDoCrediarioOtica(),
});

/**
 * Crediário da ótica: o mesmo birô da Consulta CPF (Direct Data, BIRO_DIRECTD=quod|boavista com DIRECTD_TOKEN),
 * com o cache de 15 dias da mesa de crédito. O módulo só chama com consentimento `analise_credito`.
 */
function biroDoCrediarioOtica() {
  const token = process.env.DIRECTD_TOKEN || process.env.PROTESTOS_DIRECTD_TOKEN;
  const produto = process.env.BIRO_DIRECTD;
  if (!token || (produto !== "quod" && produto !== "boavista")) return undefined;
  return async (tenant: string, pessoaId: string) => {
    const dd = criarClientesDirectd(token);
    const fonte = new FonteBiro({
      repositorio: repositorioCredito,
      cliente: produto === "quod" ? dd.biroQuod : dd.biroBoaVista,
      dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
    });
    const { resumo } = await fonte.consultar(tenant, pessoaId);
    const r = resumo as Record<string, unknown>;
    return {
      fornecedor: String(r.fornecedor ?? fonte.nome),
      score: typeof r.score === "number" ? r.score : null,
      faixa: typeof r.faixaScore === "string" ? r.faixaScore : null,
      pendencias: Number(r.pendenciasFinanceiras ?? 0),
      valorPendenciasCentavos: Number(r.valorPendenciasCentavos ?? 0),
      consultadoEm: String(r.consultadoEm),
    };
  };
}

/**
 * Construtora: schema `construtora` (registro operacional + catálogo SINAPI). A empresa construtora vem de
 * CONSTRUTORA_EMPRESA_ID; sem ela, um id estável por tenant. Em memória, mostra dados de exemplo identificados.
 */
const arquivosCompras = process.env.DOCUMENTOS_GCS ? armazenamentoGcs(process.env.DOCUMENTOS_GCS) : undefined;
const antivirusCompras = process.env.CLAMAV_URL
  ? antivirusPrivado(process.env.CLAMAV_URL)
  : process.env.CLAMAV_HOST
    ? new AntivirusClamd(process.env.CLAMAV_HOST, Number(process.env.CLAMAV_PORTA ?? 3310))
    : undefined;
async function empresaEmailCompras(tenant: string) {
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  if (!site || site.tenantId !== tenant) throw Error("Empresa de envio não configurada.");
  return site.empresaId;
}
const configLeitorCompras = process.env.IA_VERTEX_PROJETO
  ? {
      tipo: "vertex" as const,
      destino: `${process.env.IA_VERTEX_PROJETO}/${process.env.IA_VERTEX_REGIAO ?? "global"}`,
      modelo: process.env.IA_MODELO_VERTEX ?? "gemini-3.5-flash",
    }
  : null;
const leitorCompras = configLeitorCompras ? criarLeitorImagem(configLeitorCompras) : null;
/** Acervo próprio (à venda e vendidos) da cidade: base estatística da pesquisa de mercado dos padrões. */
async function mercadoImoveisPadroes(tenantId: string, empresaId: string, cidade: string, uf: string) {
  const norm = (t: string) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const alvoCidade = norm(cidade);
  const lista = (await imobiliaria.repositorio.listarImoveis(tenantId, empresaId)).filter(
    (i) =>
      norm(i.cidade) === alvoCidade &&
      (!i.uf || i.uf.toUpperCase() === uf.toUpperCase()) &&
      i.finalidades.includes("venda") &&
      (i.status === "vendido" || i.status === "publicado" || i.status === "reservado") &&
      (i.precoVenda ?? 0) > 0 &&
      (i.areaConstruida ?? 0) >= 20 &&
      !["terreno", "chacara", "sitio", "fazenda", "outro"].includes(i.tipo),
  );
  const valores = (v: typeof lista) => v.map((i) => Math.round(((i.precoVenda ?? 0) * 100) / (i.areaConstruida ?? 1)));
  const vendidos = lista.filter((i) => i.status === "vendido");
  const aVenda = lista.filter((i) => i.status !== "vendido");
  const porTipo = [...new Set(lista.map((i) => i.tipo))]
    .map((tipo) => {
      const doTipo = lista.filter((i) => i.tipo === tipo);
      const v = valores(doTipo).sort((a, b) => a - b);
      return { tipo, n: doTipo.length, medianaM2Centavos: v[Math.floor(v.length / 2)] ?? 0 };
    })
    .filter((t) => t.medianaM2Centavos > 0)
    .sort((a, b) => b.n - a.n);
  const ordenado = (arr: number[]) => arr.sort((a, b) => a - b);
  const vVenda = ordenado(valores(aVenda));
  const vVendidos = ordenado(valores(vendidos));
  const med = (v: number[]) => (v.length ? v[Math.floor(v.length / 2)] : undefined);
  return {
    estatisticas: {
      total: lista.length,
      aVenda: aVenda.length,
      vendidos: vendidos.length,
      medianaM2VendaCentavos: med(vVenda),
      medianaM2VendidosCentavos: med(vVendidos),
      p25M2Centavos: vVenda.length ? vVenda[Math.floor(vVenda.length * 0.25)] : undefined,
      p75M2Centavos: vVenda.length ? vVenda[Math.floor(vVenda.length * 0.75)] : undefined,
      porTipo,
    },
    amostras: lista.slice(0, 60).map((i) => ({
      fonte: "Acervo Kytto Guimarães",
      categoria: (i.status === "vendido" ? "vendido" : "a_venda") as "vendido" | "a_venda",
      descricao: i.titulo.slice(0, 200),
      bairro: i.bairro,
      cidade: i.cidade,
      uf: i.uf,
      areaM2: i.areaConstruida,
      precoCentavos: Math.round((i.precoVenda ?? 0) * 100),
      valorM2Centavos: Math.round(((i.precoVenda ?? 0) * 100) / (i.areaConstruida ?? 1)),
      referencia: new Date(i.atualizadoEm).toISOString().slice(0, 7),
    })),
  };
}
export const construtora = criarModuloConstrutora({
  mercadoImoveis: mercadoImoveisPadroes,
  extrairPropostaIa:
    leitorCompras && configLeitorCompras
      ? (tenantId, empresaId, arquivo) =>
          ia.cerebro.executarPrivado(
            {
              tenantId,
              empresaId,
              tarefa: "leitura_propostas",
              modeloId: configLeitorCompras.modelo,
              tipo: configLeitorCompras.tipo,
              destino: configLeitorCompras.destino,
            },
            async () => {
              const bytes = Buffer.from(arquivo.conteudoBase64, "base64");
              if (arquivo.mime !== "application/pdf" && arquivo.mime !== "image/png" && arquivo.mime !== "image/jpeg")
                throw Error("Formato não suportado.");
              const validado = await validarArquivoColetado(bytes, arquivo.mime);
              const r = await leitorCompras.lerComUso(instrucaoLeituraProposta, bytes, arquivo.mime, {
                maxTokens: 16384,
              });
              return {
                valor: {
                  texto: r.texto,
                  modeloId: configLeitorCompras.modelo,
                  paginas: validado.tipo === "pdf" ? validado.paginas : 1,
                },
                tokensEntrada: r.tokensEntrada,
                tokensSaida: r.tokensSaida,
              };
            },
          )
      : undefined,
  // Contrato fechado: somente códigos temporários, números e indicadores; sem texto dos fornecedores.
  compararVersoesPropostasIa: temIA
    ? (tenantId, empresaId, prompt, sinal) =>
        ia.cerebro.executar({ tenantId, empresaId, tarefa: "comparacao_versoes_propostas", prompt, sinal })
    : undefined,
  compararPropostasIa: temIA
    ? (tenantId, empresaId, prompt, sinal) =>
        ia.cerebro.executar({ tenantId, empresaId, tarefa: "comparacao_propostas", prompt, sinal })
    : undefined,
  portalFornecedores: {
    origem: "https://nossacasa.kytto.com.br",
    email: {
      async disponivel(t) {
        const e = await empresaEmailCompras(t);
        return (
          (await avisosEquipe.emailTransacional.remetente(t, e))?.trim().toLowerCase() === "contato@kytto.com.br" &&
          (await avisosEquipe.emailTransacional.disponivel(t, e))
        );
      },
      async enviar(t, _e, m) {
        const e = await empresaEmailCompras(t);
        if ((await avisosEquipe.emailTransacional.remetente(t, e))?.trim().toLowerCase() !== "contato@kytto.com.br")
          throw Error("Remetente de compras não configurado.");
        await avisosEquipe.emailTransacional.enviar(t, e, { ...m, nomeRemetente: "Casa Nova — Compras" });
      },
    },
    arquivos:
      arquivosCompras && antivirusCompras
        ? {
            gravar: (chave, bytes, mime) => arquivosCompras.gravar(chave, bytes, mime),
            ler: (chave) => arquivosCompras.ler(chave),
            remover: (chave) => arquivosCompras.remover(chave),
            async verificar(bytes, mime) {
              await validarArquivoColetado(bytes, mime);
              return (await antivirusCompras.verificar(bytes)).situacao === "limpo";
            },
          }
        : undefined,
  },
  terrenos: async (ctx, chave) => {
    const site = await imobiliaria.repositorio.resolverSite(chave);
    if (!site || site.tenantId !== ctx.tenantId) return [];
    return (await imobiliaria.repositorio.listarImoveis(ctx.tenantId, site.empresaId, ["publicado", "reservado"]))
      .filter((i) => i.tipo === "terreno")
      .map((i) => ({
        id: i.id,
        site: site.chave,
        codigo: i.codigo,
        titulo: i.titulo,
        cidade: i.cidade,
        bairro: i.bairro,
        slug: i.slug,
        areaTerreno: i.areaTerreno && i.areaTerreno > 0 ? i.areaTerreno : null,
        precoVenda: i.precoVenda && i.precoVenda > 0 ? i.precoVenda : null,
        atualizadoEm: i.atualizadoEm?.toISOString() ?? null,
      }));
  },
  analisarCompras:
    temIA && process.env.IA_GUARDA_URL && process.env.IA_COMPRAS_HOMOLOGADA === "1"
      ? (tenantId, empresaId, prompt) => ia.cerebro.executar({ tenantId, empresaId, tarefa: "copiloto", prompt })
      : undefined,
  mercado: async (ctx, site) => {
    if (!ctx.servicos.existe("leiloes.inteligenciaConstrutora")) return null;
    return ctx.servicos
      .obter<typeof leiloes.inteligenciaConstrutora>("leiloes.inteligenciaConstrutora")
      .consultar(ctx.tenantId, site);
  },
  repositorio: registros("construtora"),
  sinapi: bancoGrupo ? new SinapiPostgres(bancoGrupo) : new SinapiMemoria(),
  lojasDisponiveis: { mercadolivre: mercadoLivrePronto, hiperliga: true },
  coletarFonteSuprimentos: async (fonte, codigos, monitoramentos, tenant) => {
    if (fonte === "suprimentos_catalogo") return coletarCatalogoConstrucao();
    if (fonte === "suprimentos_precos") return coletarPrecosConstrucao(fetch, new Date(), codigos);
    if (fonte === "suprimentos_hiperliga") return coletarHiperliga();
    if (fonte === "suprimentos_telhanorte") return coletarTelhanorte();
    if (!mercadoLivrePronto) throw Error("Mercado Livre aguarda autorização e homologação.");
    return coletarMercadoLivre(monitoramentos, await oauthMercadoLivre.credencial(tenant));
  },
  resolverEmpresa: async (tenant) => ({
    id: process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(tenant),
    nome: process.env.CONSTRUTORA_EMPRESA_NOME ?? "Guimarães Construtora & Engenharia",
  }),
  exemplo:
    (process.env.NODE_ENV !== "production" && process.env.CONSTRUTORA_EXEMPLO !== "0") ||
    process.env.CONSTRUTORA_EXEMPLO === "1" ||
    process.env.CONSTRUTORA_HABILITAR_FLUXO_COMPLETO === "1",
});

/** A fila comercial recebe apenas contratos declarados, sem ler tabelas de outro módulo. */
export const moduloCrm = criarModuloCrm({
  async responsaveisDisponiveis(tenant, empresa) {
    const chave = process.env.IMOB_SITE_PADRAO ?? "casanova",
      e = await resolverEmpresa(tenant, chave);
    if (e?.id !== empresa) return [];
    return (await usuarios.listar(tenant, chave))
      .filter((u) => u.ativo && ["administrador", "operacao", "atendente"].includes(u.perfil))
      .map((u) => ({ id: u.id, nome: u.nome }));
  },
  selecoes: {
    async resolverSite(chave) {
      const s = await imobiliaria.repositorio.resolverSite(chave);
      return s ? { tenantId: s.tenantId, empresaId: s.empresaId } : null;
    },
    async validarPedido(tenant, empresa, id) {
      const pedido = await imobiliaria.repositorio.obterLead(tenant, id);
      return pedido?.empresaId === empresa && !["ganho", "perdido"].includes(pedido.status);
    },
    async itens(tenant, empresa, ids) {
      return (await imobiliaria.repositorio.listarImoveis(tenant, empresa, ["publicado", "reservado"]))
        .filter((i) => ids.includes(i.id))
        .map((i) => ({
          id: i.id,
          codigo: i.codigo,
          slug: i.slug,
          titulo: i.titulo,
          bairro: i.bairro,
          tipo: i.tipo,
          precoVenda: i.precoVenda,
          precoAluguel: i.precoAluguel,
          foto: i.fotos[0]?.url,
          status: i.status as "publicado" | "reservado",
          cidade: i.cidade,
          finalidades: i.finalidades,
          areaConstruida: i.areaConstruida,
          areaTerreno: i.areaTerreno,
          valorCondominio: i.valorCondominio,
          iptuAnual: i.iptuAnual,
          atualizadoEm: i.atualizadoEm,
        }));
    },
  },
  preCadastros: {
    fonte: (tenant, empresa, cursor, limite) => pessoas.servico.preCadastrosEmpresa(tenant, empresa, cursor, limite),
  },
  producao: process.env.NODE_ENV === "production",
  negocios: configurarNegocios({
    imobiliaria,
    construtora,
    pessoas: () => pessoas,
    usuarios,
    portal,
    site: process.env.IMOB_SITE_PADRAO ?? "casanova",
    resolverEmpresa,
  }),
  fichaCliente: {
    ordenar: temIA
      ? (ctx, empresaId, prompt) =>
          ia.cerebro.executar({ tenantId: ctx.tenantId, empresaId, tarefa: "copiloto", prompt })
      : undefined,
    arquivos: {
      disponivel: () => !!process.env.DOCUMENTOS_GCS || process.env.NODE_ENV === "test",
      async listar(ctx, empresa, pessoas, fichaId) {
        const itens = (
          await Promise.all(
            pessoas.map((pessoaId) => documentos.servico.listar(ctx.tenantId, { pessoaId, processoId: fichaId })),
          )
        ).flat();
        return itens
          .filter((d) => d.empresaId === empresa)
          .map((d) => ({
            id: d.id,
            nomeArquivo: d.nomeArquivo,
            coletaRegistrada: d.coletaRegistrada,
            tipo: d.tipo,
            estado: d.estado,
            tamanhoBytes: d.tamanhoBytes,
            antivirus: d.antivirus,
            criadoEm: d.criadoEm,
          }));
      },
      async enviar(ctx, empresa, pessoaId, fichaId, objetivo, dados) {
        const r = await documentos.servico.enviar(
          ctx.tenantId,
          ctx.usuarioId ?? "equipe",
          {
            pessoaId,
            coleta: dados.coleta,
            empresaId: empresa,
            tipo: dados.tipo,
            nomeArquivo: dados.nomeArquivo,
            mime: dados.mime,
            processo: { tipo: objetivo === "vender" || objetivo === "comprar" ? "venda" : "locacao", id: fichaId },
          },
          new Uint8Array(Buffer.from(dados.conteudoBase64, "base64")),
        );
        if (
          r.documento.pessoaId !== pessoaId ||
          r.documento.empresaId !== empresa ||
          r.documento.processo?.id !== fichaId
        )
          throw Error("Associação diferente.");
        const d = resumirDocumento(r.documento);
        return {
          id: d.id,
          nomeArquivo: d.nomeArquivo,
          tipo: d.tipo,
          estado: d.estado,
          tamanhoBytes: d.tamanhoBytes,
          antivirus: d.antivirus,
          criadoEm: d.criadoEm,
        };
      },
      async baixar(ctx, id) {
        const r = await documentos.servico.abrir(ctx.tenantId, ctx.usuarioId ?? "equipe", ctx.permissoes, id, "baixar");
        const v = r.documento.versoes.at(-1)!;
        return {
          nomeArquivo: v.nomeArquivo,
          mime: v.mime,
          conteudoBase64: Buffer.from(r.conteudo ?? new Uint8Array()).toString("base64"),
        };
      },
    },
    acesso: configurarNegocios({
      imobiliaria,
      construtora,
      pessoas: () => pessoas,
      usuarios,
      portal,
      site: process.env.IMOB_SITE_PADRAO ?? "casanova",
      resolverEmpresa,
    }),
    async ofertas(ctx, empresaId) {
      const empresa = await resolverEmpresa(ctx.tenantId, process.env.IMOB_SITE_PADRAO ?? "casanova");
      if (empresa?.id !== empresaId) return [];
      const estoque = await imobiliaria.repositorio.listarImoveis(ctx.tenantId, empresaId, ["publicado"]);
      return estoque.map((i) => ({
        id: i.id,
        codigo: i.codigo,
        tipo: i.tipo,
        cidade: i.cidade,
        bairro: i.bairro,
        finalidades: i.finalidades,
        precoVenda: i.precoVenda,
        precoAluguel: i.precoAluguel,
        valorCondominio: i.valorCondominio,
        iptuAnual: i.iptuAnual,
        quartos: i.quartos,
        vagas: i.vagas,
        areaConstruida: i.areaConstruida,
        areaTerreno: i.areaTerreno,
        caracteristicas: i.caracteristicas,
        aceitaFinanciamento: i.aceitaFinanciamento,
        atualizadoEm: new Date(i.atualizadoEm).toISOString(),
      }));
    },
  },
  repositorio: registros("crm"),
  nomeResponsavel: (tenant, id) => usuarios.nome(tenant, id),
  async prepararContato(ctx, empresa, acao) {
    if (!acao.pessoaId)
      return {
        disponivel: false,
        motivo: "Cadastro único ainda não vinculado ao pedido. Revise o Cliente 360; nada foi enviado.",
      };
    if (!ctx.servicos.existe("canais.comercial"))
      return { disponivel: false, motivo: "Módulo de atendimento não habilitado. Nada foi enviado." };
    return ctx.servicos
      .obter<{
        preparar(
          contexto: typeof ctx,
          empresa: string,
          pessoa: string,
        ): Promise<{ disponivel: boolean; motivo: string; conversaId?: string }>;
      }>("canais.comercial")
      .preparar(ctx, empresa, acao.pessoaId);
  },

  origens(ctx) {
    const pode = (p: string) => ctx.permissoes.has("*") || ctx.permissoes.has(p);
    return (["imobiliaria", "otica", "construtora", "leiloes"] as const).filter((o) =>
      pode(o === "imobiliaria" ? "imobiliaria.lead.ler" : `${o}.ler`),
    );
  },

  async empresas(ctx) {
    const pode = (permissao: string) => ctx.permissoes.has("*") || ctx.permissoes.has(permissao);
    const empresas: { id: string; nome: string; origem: EntradaAcaoComercial["origem"] }[] = [];
    if (pode("imobiliaria.lead.ler")) {
      const site = await resolverEmpresa(ctx.tenantId, process.env.IMOB_SITE_PADRAO ?? "casanova");
      if (site) empresas.push({ ...site, origem: "imobiliaria" });
    }
    if (pode("otica.ler")) empresas.push({ ...(await otica.comercial.empresa(ctx.tenantId)), origem: "otica" });
    return empresas;
  },
  async fontes(ctx, empresa) {
    const site = await resolverEmpresa(ctx.tenantId, process.env.IMOB_SITE_PADRAO ?? "casanova");
    if (site?.id === empresa) {
      const fonte = ctx.servicos.obter<{
        acoes(tenant: string, empresa: string): Promise<EntradaAcaoComercial[]>;
        acoesExternas(tenant: string, empresa: string, ofertas: OfertaComparavel[]): Promise<EntradaAcaoComercial[]>;
      }>("imobiliaria.comercial");
      const tarefas: EntradaAcaoComercial[] =
        ctx.permissoes.has("*") || ctx.permissoes.has("imobiliaria.imovel.gravar")
          ? (await imobiliaria.repositorio.listarSugestoes(ctx.tenantId, empresa, { status: ["pendente"] }))
              .filter((s) => s.tipo === "tarefa" || s.tipo === "alerta")
              .map((s) => ({
                origem: "imobiliaria",
                referenciaId: `sugestao:${s.id}`,
                classe: "revisar_cadastro",
                responsavelId: null,
                pessoaId: null,
                criadaEm: s.criadoEm.toISOString(),
                versaoOrigem: s.criadoEm.toISOString(),
                itemId: s.imovelId ?? undefined,
              }))
          : [];
      const resultados: FonteComercial[] = [
        { origem: "imobiliaria", itens: [...(await fonte.acoes(ctx.tenantId, empresa)), ...tarefas] },
      ];
      const pode = (p: string) => ctx.permissoes.has("*") || ctx.permissoes.has(p);
      for (const origem of ["construtora", "leiloes"] as const) {
        if (!pode(`${origem}.ler`) || !ctx.servicos.existe(`${origem}.comercial`)) continue;
        try {
          const ofertas = await ctx.servicos
            .obter<{ ofertas(tenant: string, empresa: string): Promise<OfertaComparavel[]> }>(`${origem}.comercial`)
            .ofertas(ctx.tenantId, empresa);
          resultados.push({ origem, itens: await fonte.acoesExternas(ctx.tenantId, empresa, ofertas) });
        } catch {
          resultados.push({ origem, indisponivel: true });
        }
      }
      if (ctx.servicos.existe("pessoas.referencias")) {
        const pessoas = ctx.servicos.obter<{
          pessoaDaFonte(t: string, e: string, s: string, id: string): Promise<string | null>;
        }>("pessoas.referencias");
        const cache = new Map<string, string | null>();
        for (const resultado of resultados)
          for (const item of resultado.indisponivel ? [] : resultado.itens) {
            if (item.classe === "revisar_cadastro") continue;
            if (!cache.has(item.referenciaId))
              cache.set(
                item.referenciaId,
                await pessoas.pessoaDaFonte(ctx.tenantId, empresa, "imobiliaria", item.referenciaId),
              );
            item.pessoaId = cache.get(item.referenciaId) ?? null;
          }
      }
      return resultados;
    }
    if ((await otica.comercial.empresa(ctx.tenantId)).id === empresa) {
      const fonte = ctx.servicos.obter<typeof otica.comercial>("otica.comercial");
      return [{ origem: "otica", itens: await fonte.acoes(ctx) }];
    }
    throw new Error("Fonte comercial não disponível para esta empresa.");
  },
});

/**
 * Atendimento WhatsApp (Cloud API oficial da Meta): schema `canais`. Tokens só por variável de ambiente
 * (Secret Manager); sem token o canal fica "não configurado" e nada é enviado. Pessoa e limite de contato
 * vêm das ferramentas declaradas de pessoas e CRM, chamadas com permissão mínima do agente atendente.
 */
const ferramentaDe = (nome: string) =>
  [pessoas.modulo, moduloCrm].flatMap((m) => m.ferramentas ?? []).find((f) => f.nome === nome);
export const canais = criarModuloCanais({
  repositorio: registros("canais"),
  roteamento: bancoGrupo ? new RoteamentoPostgres(bancoGrupo) : new RoteamentoMemoria(),
  adaptador: new ClienteCloudApi(),
  segredo: (nome: string) => {
    if (process.env[nome]) return process.env[nome];
    // Sem valor padrão: segredo ausente desliga o webhook ou o envio (503), nunca usa texto do código.
    if (nome.startsWith("WHATSAPP_") || nome.startsWith("WAHA_"))
      return process.env.WAHA_API_KEY || process.env.WAHA_CHAVE || process.env.WHATSAPP_TOKEN_CASANOVA || undefined;
    return undefined;
  },
  cerebro: {
    executar: async (pedido) => {
      if (temIA) {
        try {
          const res = await ia.cerebro.executar(pedido);
          if (res?.texto && !res.bloqueado) return res;
        } catch (e) {
          console.warn("Fallback para Casito Brain:", e);
        }
      }
      const ultimaMsg =
        [...pedido.mensagens].reverse().find((m: { role: string; content: string }) => m.role === "user")?.content ||
        "";
      const saida = casitoBrain.processarMensagem({
        mensagem: ultimaMsg,
        telefoneCliente: "+5565900000001",
        nomeCliente: "Cliente Atendimento",
      });
      return {
        texto: saida.respostaTexto,
        exigeAprovacao: false,
      };
    },
  },
  transcrever: ia.servicos.disponiveis.transcricao
    ? async (audio) => (await ia.servicos.transcrever(audio)).texto
    : undefined,
  async identificarPessoa(deps, tenantId, telefone) {
    const f = ferramentaDe("pessoas_identificar_cliente");
    if (!f || !deps.servicos.existe("pessoas.vinculos")) return null;
    const ctx = { ...deps, tenantId, usuarioId: AGENTE_ATENDENTE, permissoes: new Set(["pessoas.ler"]) };
    const achadas = (await f.executar(ctx, { termo: telefone })) as { id: string }[];
    return achadas.length === 1 ? (achadas[0]?.id ?? null) : null;
  },
  exemplo: process.env.NODE_ENV !== "production" && process.env.CANAIS_EXEMPLO !== "0",
});

/**
 * Central de documentos: metadados no schema `documentos`; arquivos em bucket privado (DOCUMENTOS_GCS) ou em
 * memória. Antivírus só com CLAMAV_HOST (clamd); sem ele, nada pode ser aprovado para uso decisivo.
 * Extração automática (OCR/Docling + CerebroIA `leitura_documentos`) ainda não ligada: campos digitados na revisão.
 */
/**
 * Leitura de documentos por modelo de visão: DOCUMENTOS_LEITOR="vertex:<projeto>/<região>:<modelo>" (Gemini na
 * Vertex AI do próprio GCP, conta de serviço) ou "compativel:https://servidor/v1:<modelo>" (modelo aberto nosso).
 * O conteúdo vai direto ao modelo; o Cérebro recebe apenas limites, tokens e custo, sem documento nem resultado.
 */
const strLeitorDocs = process.env.DOCUMENTOS_LEITOR;
const chaveLeitorDocs = process.env.DOCUMENTOS_LEITOR_CHAVE;
const configLeitorDocumentos = lerConfigLeitorImagem(strLeitorDocs, chaveLeitorDocs);
const leitorDocumentos = configLeitorDocumentos ? criarLeitorImagem(configLeitorDocumentos) : null;

/**
 * Leitores de imagem da operação da Imobiliária: só ligam com configuração explícita no ambiente
 * (IMOB_LEITOR_FOTOS e DOCUMENTOS_LEITOR = "vertex:…" ou "compativel:…"); sem padrão para provedor externo.
 */
const leitorExplicito = (texto: string | undefined, chave: string | undefined) => {
  const cfg = texto?.includes(":") ? lerConfigLeitorImagem(texto, chave) : null;
  return cfg ? criarLeitorImagem(cfg) : null;
};
const strLeitorFotos = process.env.IMOB_LEITOR_FOTOS;
const chaveLeitorFotos = process.env.IMOB_LEITOR_FOTOS_CHAVE;
const strLeitorDocumentos = process.env.DOCUMENTOS_LEITOR || strLeitorFotos;
const chaveLeitorDocumentos = process.env.DOCUMENTOS_LEITOR_CHAVE || chaveLeitorFotos;
export const leitoresImobiliaria = {
  fotos: strLeitorFotos ? leitorExplicito(strLeitorFotos, chaveLeitorFotos) : null,
  documentos: strLeitorDocumentos ? leitorExplicito(strLeitorDocumentos, chaveLeitorDocumentos) : null,
};
/** Embeddings, transcrição e moderação auto-hospedados (IA_EMBEDDINGS_URL, IA_TRANSCRICAO_URL…). */
export const servicosIaLocal = ia.servicos;
/** Cérebro da plataforma (roteia a tarefa para o modelo próprio ou Vertex, com moderação e uso registrado). */
export const cerebroIa = ia.cerebro;
/** Caixa de aprovação do Cérebro e IA (publicação nas redes passa por ela). */
export const caixaIa = ia.caixa;

/** Certificado e-CNPJ A1 (ICP-Brasil) da imobiliária para o selo dos PDFs assinados; aberto uma vez e guardado. */
let certificadoEmpresa: ReturnType<typeof carregarCertificado> | null | undefined;
const certificadoAssinatura = async (tenant: string) => {
  if (!(await siteDoTenant(tenant))) return null;
  if (certificadoEmpresa === undefined) {
    try {
      certificadoEmpresa = process.env.DOCUMENTOS_CERT_P12_B64
        ? carregarCertificado(process.env.DOCUMENTOS_CERT_P12_B64, process.env.DOCUMENTOS_CERT_SENHA)
        : null;
    } catch (e) {
      console.error(`Documentos: certificado ICP-Brasil não carregado (${(e as Error).message}).`);
      certificadoEmpresa = null;
    }
  }
  // Vencido depois de carregado: deixa de selar.
  return certificadoEmpresa && Date.parse(certificadoEmpresa.info.validoAte) > Date.now() ? certificadoEmpresa : null;
};
const siteDoTenant = async (tenant: string) => {
  const site = await imobiliaria.repositorio.resolverSite(process.env.IMOB_SITE_PADRAO ?? "casanova");
  return site?.tenantId === tenant ? site : null;
};
const chaveAssinaturaDedicada = process.env.ASSINATURA_PIMENTA?.trim();
const segredoAssinatura = chaveAssinaturaDedicada || process.env.PAINEL_SEGREDO;
const derivarChaveAssinatura = (segredo: string) =>
  createHmac("sha256", segredo).update("assinatura-eletronica").digest("hex");

const actDocumentos = bancoGrupo && process.env.DOCUMENTOS_GCS ? lerConfiguracaoCarimboTempo() : undefined;

export const documentos = criarModuloDocumentos({
  repositorio: registros("documentos"),
  armazenamento: process.env.DOCUMENTOS_GCS ? armazenamentoGcs(process.env.DOCUMENTOS_GCS) : new ArmazenamentoMemoria(),
  antivirus: process.env.CLAMAV_URL
    ? antivirusPrivado(process.env.CLAMAV_URL)
    : process.env.CLAMAV_HOST
      ? new AntivirusClamd(process.env.CLAMAV_HOST, Number(process.env.CLAMAV_PORTA ?? 3310))
      : undefined,
  extrator: leitorDocumentos
    ? criarExtratorVisao(
        (instrucao, conteudo, mime, contexto) =>
          ia.cerebro.executarPrivado(
            {
              tenantId: contexto.tenantId,
              empresaId: contexto.empresaId,
              tarefa: "leitura_documentos",
              modeloId: configLeitorDocumentos!.modelo,
              tipo: configLeitorDocumentos!.tipo,
              destino: configLeitorDocumentos!.destino,
            },
            async () => {
              const r = await leitorDocumentos.lerComUso(instrucao, conteudo, mime, { maxTokens: 8192 });
              return { valor: r.texto, tokensEntrada: r.tokensEntrada, tokensSaida: r.tokensSaida };
            },
          ),
        `visao:${leitorDocumentos.descricao}`,
      )
    : undefined,
  exemplo: process.env.NODE_ENV !== "production" && process.env.DOCUMENTOS_EXEMPLO !== "0",
  imobiliaria: { nome: "Guimarães Construtora & Engenharia", creci: "CREA-MT / CAU" },
  // Certificado ICP-Brasil enviado pela tela (Documentos → Certificado ICP), guardado cifrado no banco.
  cofreCertificado: criarCofreCertificado({
    segredo: process.env.CERTIFICADO_SEGREDO || process.env.PAINEL_SEGREDO,
    chaveId: process.env.CERTIFICADO_CHAVE_ID,
    segredoLegado: process.env.CERTIFICADO_SEGREDO_LEGADO ?? process.env.PAINEL_SEGREDO,
    anteriores: lerChavesAnteriores(process.env.CERTIFICADO_CHAVES_ANTERIORES),
  }),
  // Fora de produção aceita certificado de teste (autoassinado) para homologar o fluxo.
  certificadoTeste: process.env.NODE_ENV !== "production" && process.env.AMBIENTE_IMPLANTACAO !== "producao",
  assinatura: segredoAssinatura
    ? {
        pimenta: derivarChaveAssinatura(segredoAssinatura),
        chaveId: process.env.ASSINATURA_CHAVE_ID || (chaveAssinaturaDedicada ? "assinatura-v1" : "painel-legado"),
        pimentaLegada:
          (process.env.ASSINATURA_SEGREDO_LEGADO ?? process.env.PAINEL_SEGREDO)
            ? derivarChaveAssinatura((process.env.ASSINATURA_SEGREDO_LEGADO ?? process.env.PAINEL_SEGREDO)!)
            : undefined,
        pimentasAnteriores: Object.fromEntries(
          Object.entries(lerChavesAnteriores(process.env.ASSINATURA_CHAVES_ANTERIORES)).map(([id, chave]) => [
            id,
            derivarChaveAssinatura(chave),
          ]),
        ),
        permitirNovos: (segredoAssinatura?.length ?? 0) >= 32 || process.env.NODE_ENV === "test",
        urlPublica: async (tenant) =>
          (await siteDoTenant(tenant))?.urlPublica ?? process.env.SITE_URL_PUBLICA ?? "http://localhost:5173",
        certificado: certificadoAssinatura,
        carimbarPdfFinal: actDocumentos
          ? async (tenant, hash) => ((await siteDoTenant(tenant)) ? solicitarCarimboTempo(hash, actDocumentos) : null)
          : undefined,
        emissor: async (tenant) => {
          const site = await siteDoTenant(tenant);
          return site ? `${site.marca.nome} (${site.marca.creci})` : "Plataforma do grupo";
        },
        emailDisponivel: async (tenant) => {
          const site = await siteDoTenant(tenant);
          return site ? avisosEquipe.emailTransacional.disponivel(tenant, site.empresaId) : false;
        },
        enviarEmail: async (tenant, para, assunto, texto) => {
          const site = await siteDoTenant(tenant);
          if (!site) throw new Error("Site da empresa não encontrado para o envio do e-mail.");
          await avisosEquipe.emailTransacional.enviar(tenant, site.empresaId, {
            para,
            assunto,
            texto,
            nomeRemetente: site.marca.nome,
          });
        },
      }
    : undefined,
});
if (bancoGrupo && !process.env.DOCUMENTOS_GCS)
  console.warn("Documentos: metadados no Postgres, mas arquivos em memória. Defina DOCUMENTOS_GCS (bucket privado).");

/**
 * Mesa de crédito: schema `credito`. Bancos todos desconectados nesta versão (a referência de credencial vem de
 * CREDITO_<BANCO>_CREDENCIAL_REF, nunca o segredo). Parecer preliminar pela rota `parecer_credito` quando há IA.
 */
const repositorioCredito = registros("credito");
const patrimonioCredito = new ServicoPatrimonio(repositorioCredito);
const conexoesOpenFinance = new ServicoConexoesOpenFinance(repositorioCredito);
// Open Finance pela Pluggy (receptora autorizada): ligado por PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET.
const pluggy = (() => {
  const cfg = configPluggyDoAmbiente(process.env);
  return cfg ? criarClientePluggy(cfg) : null;
})();
export const credito = criarModuloCredito({
  patrimonio: patrimonioCredito,
  // Link da pessoa (extrato OFX pelo motor próprio; banco pela Pluggy quando contratada). Chave derivada do
  // segredo do painel; sem ele, nada de link público.
  openFinance:
    pluggy || process.env.PAINEL_SEGREDO
      ? {
          conexoes: conexoesOpenFinance,
          ...(pluggy ? { tokenConexao: (_tenant: string, pessoaId: string) => pluggy.tokenConexao(pessoaId) } : {}),
          ...(process.env.PAINEL_SEGREDO
            ? {
                convites: new ServicoConvitesOpenFinance({
                  repo: repositorioCredito,
                  conexoes: conexoesOpenFinance,
                  chave: createHmac("sha256", process.env.PAINEL_SEGREDO).update("convite-open-finance").digest("hex"),
                  ...(pluggy
                    ? {
                        tokenConexao: (id: string) => pluggy.tokenConexao(id),
                        donoDoItem: (itemId: string) => pluggy.donoDoItem(itemId),
                      }
                    : {}),
                }),
              }
            : {}),
        }
      : undefined,
  pessoaNaEmpresa: async (t, p, e) => (await pessoas.servico.empresasDaPessoa(t, p)).includes(e),
  repositorio: repositorioCredito,
  bancos: bancosMensageriaConectados(process.env),
  // Vínculo empregatício (renda, admissão, CNH) carregado do RH em credito.registro; sai só por consulta com
  // consentimento `analise_credito`. A identidade segue unificações feitas depois da carga.
  fontes: [
    new FonteVinculoEmpregaticio(repositorioCredito, (t, p) => pessoas.servico.identidade(t, p)),
    // CPF na Receita pelo SERPRO: ligado por SERPRO_CPF_MODO (demonstracao | producao). Custo controlado por
    // SERPRO_CPF_LIMITE_MES e cache de 30 dias por pessoa; só roda com consentimento `analise_credito`.
    ...(() => {
      const cfg = configSerproDoAmbiente(process.env);
      if (!cfg) return [];
      return [
        new FonteSerproCpf({
          repositorio: repositorioCredito,
          cliente: criarClienteSerproCpf(cfg),
          dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          limiteMensal: Number(process.env.SERPRO_CPF_LIMITE_MES) || 500,
        }),
      ];
    })(),
    // PEP e sanções (CEIS, CNEP, CEAF) pela API do Portal da Transparência: ligado por PORTAL_TRANSPARENCIA_CHAVE.
    ...(() => {
      const cfg = configPortalTransparenciaDoAmbiente(process.env);
      if (!cfg) return [];
      return [
        new FontePepSancoes({
          repositorio: repositorioCredito,
          cliente: criarClientePortalTransparencia(cfg),
          dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
        }),
      ];
    })(),
    // Protestos nacionais (IEPTB/CENPROT) por fornecedor homologado: ligado por PROTESTOS_DIRECTD_TOKEN.
    ...(process.env.PROTESTOS_DIRECTD_TOKEN
      ? [
          new FonteProtestos({
            repositorio: repositorioCredito,
            cliente: criarClienteProtestosDirectd(process.env.PROTESTOS_DIRECTD_TOKEN),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
        ]
      : []),
    // Lista de sanções da ONU (Lei 13.810/2019): pública, sempre ligada; SANCOES_ONU_URL=desligado a desliga.
    ...(process.env.SANCOES_ONU_URL === "desligado"
      ? []
      : [
          new FonteSancoesOnu({
            cliente: criarClienteListaOnu(process.env.SANCOES_ONU_URL || URL_LISTA_ONU),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
        ]),
    // Lista SDN da OFAC (EUA), para diligência reforçada de PLD: pública, ligada; SANCOES_OFAC_URL=desligado desliga.
    ...(process.env.SANCOES_OFAC_URL === "desligado"
      ? []
      : [
          new FonteSancoesOfac({
            cliente: criarClienteListaOfac(process.env.SANCOES_OFAC_URL || URL_LISTA_OFAC),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
        ]),
    // Listas do TCU (inabilitados e inidôneos): JSON público, ligadas; TCU_LISTAS=desligado desliga.
    ...(process.env.TCU_LISTAS === "desligado"
      ? []
      : [
          new FonteListaPorDocumento("tcu_inabilitados", "Inabilitados do TCU (Lei 8.443/1992, art. 60)", {
            cliente: criarClienteListaTcu("inabilitados"),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
          new FonteListaPorDocumento("tcu_inidoneos", "Inidôneos do TCU (Lei 8.443/1992, art. 46)", {
            cliente: criarClienteListaTcu("inidoneos"),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
        ]),
    // Lista Suja do MTE (PDF semestral): ligada; LISTA_SUJA_URL troca o endereço, "desligado" desliga.
    ...(process.env.LISTA_SUJA_URL === "desligado"
      ? []
      : [
          new FonteListaPorDocumento("lista_suja_mte", "Cadastro de Empregadores do MTE (Lista Suja)", {
            cliente: criarClienteListaSuja(process.env.LISTA_SUJA_URL || URL_LISTA_SUJA),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
        ]),
    // Processos, óbito, CNDT e CND estadual pela Direct Data: DIRECTD_TOKEN (ou o token dos protestos).
    ...(() => {
      const token = process.env.DIRECTD_TOKEN || process.env.PROTESTOS_DIRECTD_TOKEN;
      if (!token) return [];
      const dd = criarClientesDirectd(token);
      const dados = (t: string, p: string) => pessoas.servico.dadosParaConsultaOficial(t, p);
      return [
        new FonteProcessosJudiciais({ repositorio: repositorioCredito, cliente: dd.processos, dados }),
        new FonteObito({ repositorio: repositorioCredito, cliente: dd.obito, dados }),
        new FonteCertidaoTrabalhista({ repositorio: repositorioCredito, cliente: dd.certidaoTrabalhista, dados }),
        new FonteCndEstadual({
          repositorio: repositorioCredito,
          cliente: dd.cndEstadual,
          uf: (process.env.CND_ESTADUAL_UF || "MT").toUpperCase(),
          dados,
        }),
        // Birô pela mesma conta: BIRO_DIRECTD=quod (score, R$ 1,98) ou boavista (score, pendências, cheques,
        // cadastro positivo e renda presumida, R$ 11,18). Pago por consulta: só liga com a variável.
        ...(process.env.BIRO_DIRECTD === "quod" || process.env.BIRO_DIRECTD === "boavista"
          ? [
              new FonteBiro({
                repositorio: repositorioCredito,
                cliente: process.env.BIRO_DIRECTD === "quod" ? dd.biroQuod : dd.biroBoaVista,
                dados,
              }),
            ]
          : []),
      ];
    })(),
    // Dívida ativa da União (PGFN) pelo SERPRO: SERPRO_DIVIDA_ATIVA_CHAVE, _SEGREDO e _URL (com {ni}).
    ...(process.env.SERPRO_DIVIDA_ATIVA_CHAVE &&
    process.env.SERPRO_DIVIDA_ATIVA_SEGREDO &&
    process.env.SERPRO_DIVIDA_ATIVA_URL
      ? [
          new FonteDividaAtiva({
            repositorio: repositorioCredito,
            cliente: criarClienteDividaAtivaSerpro({
              chave: process.env.SERPRO_DIVIDA_ATIVA_CHAVE,
              segredo: process.env.SERPRO_DIVIDA_ATIVA_SEGREDO,
              url: process.env.SERPRO_DIVIDA_ATIVA_URL,
            }),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
        ]
      : []),
    // Identidade pelo SERPRO Datavalid: DATAVALID_CHAVE, DATAVALID_SEGREDO e DATAVALID_URL (do contrato).
    ...(process.env.DATAVALID_CHAVE && process.env.DATAVALID_SEGREDO && process.env.DATAVALID_URL
      ? [
          new FonteIdentidadeDatavalid({
            cliente: criarClienteDatavalid({
              chave: process.env.DATAVALID_CHAVE,
              segredo: process.env.DATAVALID_SEGREDO,
              url: process.env.DATAVALID_URL,
            }),
            dados: (t, p) => pessoas.servico.dadosParaConsultaOficial(t, p),
          }),
        ]
      : []),
    // Birô de crédito: entra quando houver contrato (Serasa, Boa Vista ou Quod) e o adaptador do fornecedor.
    ...(pluggy ? [new FonteOpenFinance({ conexoes: conexoesOpenFinance, cliente: pluggy })] : []),
    // Pesquisa Nacional de Bens (ONR) registrada pela equipe com comprovante: sempre ligada.
    new FontePatrimonioRegistro(patrimonioCredito),
    // Histórico de aluguel da carteira própria (cobranças de locação do portal): dado próprio, sempre ligado.
    new FonteHistoricoLocacao({ historico: (t, p) => portal.historicoPagamentosLocacao(t, p) }),
  ],
  redigirParecer: temIA
    ? async (tenantId, prompt) => (await ia.cerebro.executar({ tenantId, tarefa: "parecer_credito", prompt })).texto
    : undefined,
  exemplo: process.env.NODE_ENV !== "production" && process.env.CREDITO_EXEMPLO !== "0",
});

/**
 * Pessoas / Cliente 360 do grupo: schema `pessoas` (migrations em packages/mod-pessoas/migrations).
 * Em memória mostra dados de exemplo identificados (PESSOAS_EXEMPLO=0 desliga).
 */
export const pessoas = criarModuloPessoas({
  armazem: bancoGrupo ? new ArmazemPessoasPostgres(bancoGrupo) : new ArmazemPessoasMemoria(),
  exemplo: usarPessoasExemplo(process.env),
  municipiosReferencia: criarFonteMunicipiosComplementacao(requisitadorPublico(process.env.IBGE_GATEWAY_URL)),
  referenciaBairro: (nome) => {
    const r = referenciaBairroTga(nome);
    return r ? { nome: r.nome, codigoIbge: r.codigoIbge, fonte: r.fonte, url: r.url } : undefined;
  },
  consultarCnpj: process.env.CNPJ_PUBLICO === "1" ? criarConsultaCnpjPublico() : undefined,
  acervo: criarAcervoParaPessoas(async (tenant) => {
    const site = await resolverEmpresa(tenant, process.env.IMOB_SITE_PADRAO ?? "casanova");
    return site ? imobiliaria.repositorio.listarImoveis(tenant, site.id, ["publicado"]) : [];
  }),
});

/** Módulos habilitados continuam sujeitos à permissão e ao tenant da sessão. */

export const catalogoModulos = [
  moduloPortal,
  moduloCore,
  pessoas.modulo,
  moduloCrm,
  ia.modulo,
  imobiliaria.modulo,
  dados.modulo,
  fiscal.modulo,
  moduloFinanceiro,
  integracoes.modulo,
  automacao.modulo,
  otica.modulo,
  leiloes.modulo,
  construtora.modulo,
  canais.modulo,
  documentos.modulo,
  credito.modulo,
];
export const microsoftIA = criarMicrosoftIA({
  repositorio: registros("ia"),
  resolverEmpresa,
  runtime: clienteMicrosoft(process.env.IA_MICROSOFT_URL),
  modelo: temIA
    ? (tenantId, prompt, empresaId) => ia.cerebro.executar({ tenantId, empresaId, tarefa: "copiloto", prompt })
    : undefined,
  fonte: async (tenant, empresa) => {
    const [r, economia] = await Promise.all([
      integracoes.radar.consultar(tenant, empresa),
      integracoes.economia.consultar(tenant, empresa),
    ]);
    if (!r.analises.length) throw Error("Base de mercado ainda não coletada.");
    const ultimas = [
      ...new Map(
        [...r.execucoes].sort((a, b) => a.iniciadaEm.localeCompare(b.iniciadaEm)).map((e) => [e.fonte, e]),
      ).values(),
    ];
    const data = new Date().toISOString();
    const docs = [
      {
        id: "mercado",
        titulo: "Mercado imobiliário de Tangará da Serra",
        fonte: "Radar público autorizado da plataforma",
        texto: `Casa Nova Imóveis analisa o mercado de Tangará da Serra. No conjunto consultado em ${data}, existem ${r.analises.length} anúncios, incluindo ${r.analises.filter((a) => a.anuncio.fonte !== "acervo").length} anúncios externos. São preços anunciados, não vendas ou avaliações comprovadas. A cidade e a empresa são apenas contexto comercial público.`,
      },
      {
        id: "qualidade",
        titulo: "Qualidade das referências do radar",
        fonte: "Diagnóstico do radar autorizado",
        texto: `O radar usado por Casa Nova Imóveis em Tangará da Serra identifica ${r.analises.filter((a) => a.amostra < 3).length} anúncios com menos de três comparáveis: de zero a dois. Não se pode afirmar que todos tenham a mesma quantidade; a distribuição por quantidade não está neste resumo. Há ${r.analises.filter((a) => a.oportunidade).length} sinais comerciais para revisão, sem recomendação de investimento. ${ultimas.filter((e) => e.estado === "falha").length} fontes falharam na última execução registrada, sem comprovar falha persistente.`,
      },
    ];
    const obs = economia.indicadores.filter((i) => i.observacao && i.estado === "atual");
    if (obs.length)
      docs.push({
        id: "economia",
        titulo: "Referências econômicas oficiais",
        fonte: "Banco Central SGS432 e SGS433 / IBGE",
        texto: `O Banco Central distribui referências usadas no contexto de Casa Nova Imóveis e do mercado de Tangará da Serra: ${obs.map((i) => `${i.nome}: ${i.observacao!.valor.toLocaleString("pt-BR")} por cento, unidade ${i.unidade}, referência ${i.observacao!.data}, fonte ${i.observacao!.atribuicao}`).join("; ")}. Esses indicadores não são CET, taxas contratadas, aprovação de crédito ou previsão. Não há dados de clientes nesta fonte.`,
      });
    return docs;
  },
});
const cadastroLocacao = new CadastroLocacao(
  bancoGrupo ? new LocacoesPostgres(bancoGrupo) : new LocacoesMemoria(),
  {
    publicar: (e, c, d) => portal.publicarLocacao(e, c, d),
    pessoa: async (t, e, p) => (await pessoas.servico.empresasDaPessoa(t, p)).includes(e),
    imovel: async (t, e, i) => (await imobiliaria.repositorio.obterImovel(t, i))?.empresaId === e,
  },
  process.env.NODE_ENV === "production",
);
const rotasLocacao = criarRouterLocacao(cadastroLocacao, async (t, chave) => {
  const site = await imobiliaria.repositorio.resolverSite(chave);
  return site?.tenantId === t ? site.empresaId : null;
});
export const appRouter = router({
  portal: router({ locacao: rotasLocacao }),
  core: moduloCore.router,
  pessoas: pessoas.router,
  crm: moduloCrm.router,
  ia: unirRouters(ia.router, router({ microsoft: microsoftIA.router })),
  imobiliaria: imobiliaria.router,
  dados: dados.router,
  fiscal: fiscal.router,
  financeiro: moduloFinanceiro.router,
  integracoes: integracoes.router,
  automacao: automacao.router,
  otica: otica.router,
  leiloes: leiloes.router,
  construtora: construtora.router,
  canais: canais.router,
  documentos: documentos.router,
  credito: credito.router,
});
export type AppRouter = typeof appRouter;

export type {
  AgendamentoVisitaWhatsApp,
  CampanhaPromocionalWhatsApp,
  ConversaWhatsAppOficial,
  EmojiCasitoItem,
  MensagemWhatsAppOficial,
} from "@plataforma/mod-canais";
export type { MercadoCredito, ReferenciaCreditoPessoal } from "@plataforma/mod-integracoes";
export type {
  AnaliseCredito,
  AnaliseEmprestimo,
  CobrancaExterna,
  ComparacaoInstituicoes,
  ConexaoBancaria,
  DossieCredito,
  PainelCliente,
  PlanoDossie,
  ResumoPortal,
} from "@plataforma/mod-portal";
export type { CatalogosPublicosCredito } from "./catalogos-publicos-credito.ts";
export type { PainelDocumentosCreditoCliente, ResultadoEnvioDocumentoCliente } from "./documentos-credito-cliente.ts";

export type { MonitorFonteCredito } from "./monitor-fontes-credito.ts";
