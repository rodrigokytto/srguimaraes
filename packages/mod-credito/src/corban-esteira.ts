export type { DimensaoCincoCs, ResultadoCincoCs } from "./cinco-cs-credito.ts";

import { sha256Hex } from "./sha256.ts";
/**
 * Módulo Soberano de Correspondente Bancário (Corban Guimarães)
 * Guimarães Imóveis & Construtora · Correspondente Bancário Multibancos
 *
 * Legislação & Normativos:
 * - Resolução CMN nº 3.954/2011 e Resolução CMN nº 4.935/2021 (Atuação de correspondentes no País)
 * - Lei nº 4.380/1964 e Lei nº 9.514/1997 (Sistema Financeiro da Habitação e Alienação Fiduciária)
 * - Lei nº 13.709/2018 (LGPD) e Resolução CMN nº 5.037/2022 (Consentimento para consulta ao SCR/Bacen)
 * - Portarias do Ministério das Cidades / Caixa Econômica Federal (Programa Minha Casa Minha Vida)
 */

export type EtapaCorban =
  | "1_simulacao_qualificacao"
  | "2_cadastro_renda"
  | "3_analise_risco_scr"
  | "4_laudo_engenharia"
  | "5_analise_juridica"
  | "6_emissao_contrato"
  | "7_assinatura_digital"
  | "8_registro_cartorio"
  | "9_liberacao_recursos";

/**
 * Banco parceiro. Taxa e comissão NÃO ficam escritas no código:
 * - `taxaNominalAa`/`taxaEfetivaAa` começam em 0 e o servidor preenche com a última taxa média publicada pelo Banco
 *   Central para a instituição (`cnpjBase`), com período e fonte; sem taxa publicada, a simulação pede a taxa da
 *   proposta do banco.
 * - `comissaoCorbanPct` vem do contrato de correspondente com cada banco (0 enquanto não houver contrato).
 * Prazo máximo e cota de financiamento são as políticas públicas usuais do banco no SBPE: confirme na proposta.
 */
export interface BancoCorbanConfig {
  codigo: string;
  /** Raiz do CNPJ (8 dígitos), para achar a instituição nas taxas publicadas pelo BCB. */
  cnpjBase: string;
  nome: string;
  canalCorban: string;
  taxaNominalAa: number;
  taxaEfetivaAa: number;
  prazoMaximoMeses: number;
  cotaMaximaFinanciamentoPct: number; // ex: 80% ou 90%
  sistemaAmortizacaoSuportado: ("SAC" | "PRICE")[];
  permiteMcmv: boolean;
  permiteUsoFgts: boolean;
  comissaoCorbanPct: number; // do contrato de correspondente; 0 sem contrato
}

export const BANCOS_CORBAN: Record<string, BancoCorbanConfig> & { caixa: BancoCorbanConfig } = {
  caixa: {
    codigo: "104",
    cnpjBase: "00360305",
    nome: "Caixa Econômica Federal",
    canalCorban: "Correspondente Caixa Aqui / SIOPI Habitação",
    taxaNominalAa: 0,
    taxaEfetivaAa: 0,
    prazoMaximoMeses: 420, // 35 anos
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: true,
    permiteUsoFgts: true,
    comissaoCorbanPct: 0,
  },
  bb: {
    codigo: "001",
    cnpjBase: "00000000",
    nome: "Banco do Brasil S.A.",
    canalCorban: "BB Correspondente / Portal Imobiliário BB",
    taxaNominalAa: 0,
    taxaEfetivaAa: 0,
    prazoMaximoMeses: 420,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: true,
    permiteUsoFgts: true,
    comissaoCorbanPct: 0,
  },
  itau: {
    codigo: "341",
    cnpjBase: "60701190",
    nome: "Itaú Unibanco S.A.",
    canalCorban: "Itaú Rede Parceiros / Plataforma Corban",
    taxaNominalAa: 0,
    taxaEfetivaAa: 0,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 82,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 0,
  },
  bradesco: {
    codigo: "237",
    cnpjBase: "60746948",
    nome: "Banco Bradesco S.A.",
    canalCorban: "Bradesco Canal Corretor & Corban Imobiliário",
    taxaNominalAa: 0,
    taxaEfetivaAa: 0,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 0,
  },
  santander: {
    codigo: "033",
    cnpjBase: "90400888",
    nome: "Banco Santander (Brasil) S.A.",
    canalCorban: "Santander Proposta Fácil / Esteira Imobiliária",
    taxaNominalAa: 0,
    taxaEfetivaAa: 0,
    prazoMaximoMeses: 420,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 0,
  },
  sicoob: {
    codigo: "756",
    cnpjBase: "02038232",
    nome: "Banco Cooperativo Sicoob S.A.",
    canalCorban: "Sicoob Credisul / Cooperativa Habitacional",
    taxaNominalAa: 0,
    taxaEfetivaAa: 0,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 0,
  },
  sicredi: {
    codigo: "748",
    cnpjBase: "01181521",
    nome: "Banco Cooperativo Sicredi S.A.",
    canalCorban: "Sicredi Sudoeste MT / Agro & Urbano Habitacional",
    taxaNominalAa: 0,
    taxaEfetivaAa: 0,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 0,
  },
};

export type StatusDocumento = "pendente" | "enviado" | "em_analise" | "aprovado" | "exigencia";

export interface ItemDocumentoCliente {
  id: string;
  categoria: "pessoal" | "renda" | "residencia" | "imovel" | "vendedor" | "bancario";
  titulo: string;
  descricao: string;
  obrigatorio: boolean;
  status: StatusDocumento;
  dataEnvio?: string;
  dataConferencia?: string;
  nomeArquivo?: string;
  urlArquivo?: string;
  tamanhoBytes?: number;
  hashSha256?: string;
  parecerAnalista?: string;
  motivoExigencia?: string;
  dadosOcrExtraidos?: Record<string, string | number | boolean>;
  scoreOcrConfianca?: number;
  alertaOcr?: string;
}

/**
 * Pré-análise interna do correspondente. NÃO é aprovação do banco: o crédito só é aprovado pelo banco, e esse
 * retorno é registrado à parte (`registrarRetornoBancoCorban`), com o documento do banco.
 */
export interface VotoColegiadoCredito {
  ordem: 1 | 2;
  tipo: "analista_tecnico" | "gestor_colegiado";
  responsavel: string;
  decisao: "favoravel" | "desfavoravel" | "ressalvas";
  parecer: string;
  dataHoraUtc: string;
  hashSha256Voto: string;
}

export interface ParecerAprovacaoCredito {
  natureza: "pre_analise_interna";
  aprovado: boolean;
  protocoloCertificado: string;
  dataAprovacao: string;
  validadeDias: number; // 90 dias regulatórios
  dataValidade: string;
  valorAprovadoCentavos: number;
  valorEntradaMinimaCentavos: number;
  bancoAprovador: string;
  canalBancario: string;
  prazoMeses: number;
  taxaJurosNominalAa: number;
  taxaJurosEfetivaAa: number;
  sistemaAmortizacao: "SAC" | "PRICE";
  parcelaInicialCentavos: number;
  comprometimentoRendaPct: number;
  analistaResponsavel: string;
  registroCorban: string;
  parecerTecnico: string;
  condicoesEspeciais: string[];
  hashSha256Certificado: string;
  primeiroVoto?: VotoColegiadoCredito;
  segundoVoto?: VotoColegiadoCredito;
  colegiadoAprovado?: boolean;
}

export function criarDocumentosIniciaisCorban(): ItemDocumentoCliente[] {
  return [
    {
      id: "rg_cnh_proponente",
      categoria: "pessoal",
      titulo: "Documento de Identificação Oficial (RG/CNH)",
      descricao: "Documento oficial com foto e CPF legível, recente e com menos de 10 anos de expedição.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "cpf_regularidade_proponente",
      categoria: "pessoal",
      titulo: "Comprovante de Situação Cadastral do CPF na Receita Federal",
      descricao: "Comprovante oficial emitido no portal da Receita Federal com status Regular.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "certidao_estado_civil",
      categoria: "pessoal",
      titulo: "Certidão de Estado Civil Atualizada",
      descricao:
        "Certidão de nascimento (se solteiro) ou casamento com averbações recentes (< 90 dias) ou União Estável.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "pacto_antenupcial",
      categoria: "pessoal",
      titulo: "Escritura Pública de Pacto Antenupcial Registrada",
      descricao: "Obrigatório para regimes de comunhão universal, separação total ou participação final nos aquestos.",
      obrigatorio: false,
      status: "pendente",
    },
    {
      id: "rg_cnh_conjuge",
      categoria: "pessoal",
      titulo: "Documento de Identificação Oficial do Cônjuge / Companheiro(a)",
      descricao: "RG ou CNH oficial com foto do cônjuge/companheiro para fins de outorga uxória/marital.",
      obrigatorio: false,
      status: "pendente",
    },
    {
      id: "comprovante_residencia",
      categoria: "residencia",
      titulo: "Comprovante de Endereço Residencial Atualizado",
      descricao: "Conta de água (Samae Tangará), energia elétrica (Energisa) ou telefone recente (< 60 dias).",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "holerites_contracheques",
      categoria: "renda",
      titulo: "3 Últimos Holerites / Contracheques Consecutivos",
      descricao: "Comprovação de rendimentos mensais formais dos últimos 3 meses consecutivos.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "declaracao_irpf_recibo",
      categoria: "renda",
      titulo: "Declaração Completa de IRPF + Recibo de Entrega",
      descricao:
        "Declaração completa do último exercício fiscal com respectivo recibo oficial de transmissão à Receita.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "extrato_bancario_90dias",
      categoria: "renda",
      titulo: "Extratos Bancários dos Últimos 90 Dias (Open Finance / Conta)",
      descricao: "Extratos de movimentação financeira para validação de renda informal ou complementar.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "decore_eletronico",
      categoria: "renda",
      titulo: "DECORE Eletrônico com DHP (Autônomos / Empresários)",
      descricao: "Declaração Comprobatória de Percepção de Rendimentos com chancela do CRC e Darf recolhido.",
      obrigatorio: false,
      status: "pendente",
    },
    {
      id: "extrato_fgts",
      categoria: "renda",
      titulo: "Extrato Analítico FGTS Atualizado",
      descricao: "Extrato analítico emitido pela Caixa/FGTS Digital comprovando saldo para entrada ou amortização SFH.",
      obrigatorio: false,
      status: "pendente",
    },
    {
      id: "carteira_trabalho_ctps",
      categoria: "renda",
      titulo: "Carteira de Trabalho e Previdência Social (CTPS Digital)",
      descricao: "Comprovação do tempo de serviço sob o regime do FGTS (mínimo 36 meses para benefícios MCMV/SFH).",
      obrigatorio: false,
      status: "pendente",
    },
    {
      id: "matricula_imovel",
      categoria: "imovel",
      titulo: "Certidão de Matrícula de Inteiro Teor com Ônus e Ações (< 30 dias)",
      descricao:
        "Certidão eletrônica de matrícula atualizada expedida via ONR/SERP pelo 1º Ofício RI de Tangará da Serra.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "certidao_negativa_iptu",
      categoria: "imovel",
      titulo: "Certidão Negativa de Débitos Municipais / IPTU",
      descricao:
        "Certidão negativa de tributos imobiliários expedida pela Secretaria de Fazenda de Tangará da Serra/MT.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "alvara_habitese_construcao",
      categoria: "imovel",
      titulo: "Carta de Habite-se e Certidão de Construção Averbada",
      descricao: "Habite-se emitido pela Prefeitura e averbação da construção na matrícula do imóvel.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "laudo_avaliacao_engenharia",
      categoria: "imovel",
      titulo: "Laudo Pericial de Engenharia / Avaliação AVM Homologada",
      descricao: "Laudo de vistoria e avaliação mercadológica do imóvel elaborado por engenheiro credenciado ou AVM.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "declaracao_quitacao_condominio",
      categoria: "imovel",
      titulo: "Declaração de Quitação Condominial (se aplicável)",
      descricao:
        "Declaração de inexistência de débitos condominiais com firma reconhecida do síndico e ata de eleição.",
      obrigatorio: false,
      status: "pendente",
    },
    {
      id: "rg_cpf_vendedores",
      categoria: "vendedor",
      titulo: "Documentos de Identificação (RG/CNH e CPF) dos Vendedores",
      descricao: "Documentos oficiais com foto e CPF legível de todos os proprietários vendedores e seus cônjuges.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "certidao_estado_civil_vendedor",
      categoria: "vendedor",
      titulo: "Certidão de Casamento / Nascimento dos Vendedores",
      descricao: "Certidão de estado civil atualizada dos vendedores (< 90 dias) para validar anuência na venda.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "cnd_vendedor_federal",
      categoria: "vendedor",
      titulo: "CND Conjunta da Receita Federal e PGFN dos Vendedores",
      descricao: "Certidão conjunta negativa de débitos relativos a tributos federais e à dívida ativa da União.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "cnd_vendedor_tst",
      categoria: "vendedor",
      titulo: "Certidão Negativa de Débitos Trabalhistas (CNDT - TST)",
      descricao: "Certidão negativa trabalhista expedida em tempo real pelo Tribunal Superior do Trabalho.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "certidao_distribuicao_tjmt",
      categoria: "vendedor",
      titulo: "Certidão de Distribuição Cível e Execuções Fiscais (TJMT)",
      descricao: "Certidão de ações cíveis, falências e execuções fiscais da Comarca de Tangará da Serra/MT.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "certidao_distribuicao_trf1",
      categoria: "vendedor",
      titulo: "Certidão Negativa de Distribuição da Justiça Federal (TRF1)",
      descricao: "Certidão negativa de ações e execuções fiscais da Subseção Judiciária da Justiça Federal no MT.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "certidao_negativa_protestos",
      categoria: "vendedor",
      titulo: "Certidão Negativa dos Cartórios de Protesto de Tangará da Serra",
      descricao: "Certidão negativa do 1º e 2º Tabelionatos de Notas e Protestos da Comarca de Tangará da Serra.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "dps_seguro_habitacional",
      categoria: "bancario",
      titulo: "Declaração Pessoal de Saúde (DPS) para Seguros MIP/DFI",
      descricao:
        "Formulário oficial do banco preenchido e assinado para contratação do seguro habitacional obrigatório.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "minuta_contrato_financiamento",
      categoria: "bancario",
      titulo: "Minuta do Contrato de Financiamento Habitacional (SIOPI)",
      descricao: "Instrumento particular com força de escritura pública gerado pelo banco para assinatura das partes.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "guia_itbi_quitada",
      categoria: "bancario",
      titulo: "Guia de ITBI e Comprovante de Pagamento Bancário",
      descricao: "Imposto de Transmissão de Bens Imóveis recolhido junto à Prefeitura Municipal de Tangará da Serra.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "prenotacao_registro_rgi",
      categoria: "bancario",
      titulo: "Protocolo de Prenotação e Certidão de Registro RGI (ONR)",
      descricao:
        "Certidão do 1º Ofício RI comprovando a averbação da compra e venda e constituição da alienação fiduciária.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "cnib_indisponibilidade_bens",
      categoria: "vendedor",
      titulo: "Certidão Negativa de Indisponibilidade de Bens (CNIB / CNJ)",
      descricao:
        "Pesquisa oficial unificada comprovando inexistência de ordens judiciais de bloqueio de bens (Prov. 39/2014 CNJ).",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "cnd_estadual_sefaz_mt",
      categoria: "vendedor",
      titulo: "Certidão Negativa de Débitos Estaduais (SEFAZ-MT / PGE-MT)",
      descricao:
        "Comprovação de regularidade tributária de ICMS e inexistência de débitos inscritos em dívida ativa estadual.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "termo_autorizacao_scr_bacen",
      categoria: "bancario",
      titulo: "Termo Consentido de Consulta ao SCR Registrato (BACEN)",
      descricao:
        "Autorização expressa assinada pelo proponente e co-proponente para consulta de endividamento ao Banco Central.",
      obrigatorio: true,
      status: "pendente",
    },
  ];
}

export interface PropostaFinanciamentoCorban {
  id: string;
  protocoloCorban: string;
  clienteId?: string;
  nomeProponente: string;
  cpfProponente: string;
  dataNascimento: string;
  telefoneWhatsApp: string;
  email: string;
  rendaBrutaMensalCentavos: number;
  rendaComprovadaCentavos?: number;
  coproponente?: {
    nome: string;
    cpf: string;
    rendaBrutaCentavos: number;
    parentesco: string;
    dataNascimento?: string;
    regimeTrabalho?: string;
    percentualParticipacao?: number;
  };
  composicaoRenda?: Array<{
    nome: string;
    cpf: string;
    parentesco: string;
    rendaCentavos: number;
  }>;
  fgtsDisponivelCentavos: number;
  codigoImovel: string;
  tituloImovel: string;
  bairroImovel: string;
  valorImovelCentavos: number;
  valorEntradaCentavos: number;
  valorFinanciadoCentavos: number;
  prazoMeses: number;
  bancoEscolhido: keyof typeof BANCOS_CORBAN;
  sistemaAmortizacao: "SAC" | "PRICE";
  enquadramento: "MCMV_FAIXA1" | "MCMV_FAIXA2" | "MCMV_FAIXA3" | "MCMV_FAIXA4" | "SBPE";
  parcelaInicialCentavos: number;
  parcelaFinalCentavos: number;
  taxaJurosNominalAa: number;
  comprometimentoRendaPct: number;
  etapaAtual: EtapaCorban;
  comissaoCorbanCentavos: number;
  dataCriacao: string;
  dataUltimaAtualizacao: string;
  documentosChecklist: Record<string, boolean>;
  documentosDetalhados?: ItemDocumentoCliente[];
  aprovacaoCredito?: ParecerAprovacaoCredito;
  protocoloBancoOficial?: string;
  statusBanco?:
    | "pendente_envio"
    | "transmitido_banco"
    | "em_analise_banco"
    | "em_analise_risco"
    | "exigencia_banco"
    | "aprovado_banco"
    | "recusado_banco";
  dataAprovacaoBanco?: string;
  parecerAprovacaoBanco?: string;
  historicoEtapas: Array<{
    etapa: EtapaCorban;
    dataHoraUtc: string;
    responsavel: string;
    observacao: string;
  }>;
  dossieProbatorioHashSha256?: string;
  /** Origem da taxa usada na simulação. */
  fonteTaxa?: string;
  /** Envio registrado ao banco: canal usado, quem registrou e quando. */
  envioBanco?: { canal: string; protocoloBanco: string; registradoPor: string; em: string };
  /** Retorno do banco registrado pela equipe, com o documento que comprova. */
  retornoBanco?: {
    decisao: "aprovado" | "recusado" | "exigencia";
    protocoloBanco: string;
    evidencia: string;
    observacao: string;
    valorAprovadoCentavos?: number;
    taxaAnualPercent?: number;
    registradoPor: string;
    em: string;
  };
}

/**
 * Faixas do Minha Casa Minha Vida aprovadas pelo Conselho Curador do FGTS em 24/03/2026 (em operação desde
 * 22/04/2026): renda bruta familiar até R$ 3.200 (Faixa 1), R$ 5.000 (2), R$ 9.600 (3) e R$ 13.000 (4); imóvel até
 * R$ 400 mil na Faixa 3 e R$ 600 mil na Faixa 4. O teto das Faixas 1 e 2 depende do município: o banco confirma.
 */
export const FAIXAS_MCMV = {
  vigencia: "2026-04-22",
  fonte: "Conselho Curador do FGTS, reunião de 24/03/2026",
  faixas: [
    { faixa: "MCMV_FAIXA1", rendaAteCentavos: 320_000, imovelAteCentavos: null },
    { faixa: "MCMV_FAIXA2", rendaAteCentavos: 500_000, imovelAteCentavos: null },
    { faixa: "MCMV_FAIXA3", rendaAteCentavos: 960_000, imovelAteCentavos: 40_000_000 },
    { faixa: "MCMV_FAIXA4", rendaAteCentavos: 1_300_000, imovelAteCentavos: 60_000_000 },
  ],
} as const;

export function enquadrarMcmv(
  rendaCentavos: number,
  valorImovelCentavos: number,
  bancoOperaMcmv: boolean,
): "MCMV_FAIXA1" | "MCMV_FAIXA2" | "MCMV_FAIXA3" | "MCMV_FAIXA4" | "SBPE" {
  if (!bancoOperaMcmv || rendaCentavos <= 0) return "SBPE";
  const f = FAIXAS_MCMV.faixas.find((x) => rendaCentavos <= x.rendaAteCentavos);
  if (!f) return "SBPE";
  if (f.imovelAteCentavos !== null && valorImovelCentavos > f.imovelAteCentavos) return "SBPE";
  return f.faixa;
}

/**
 * Calcula a simulação detalhada de financiamento habitacional com seguros obrigatórios (MIP e DFI)
 */
export function simularFinanciamentoCorban(params: {
  valorImovelCentavos: number;
  valorEntradaCentavos: number;
  prazoMeses: number;
  rendaBrutaMensalCentavos: number;
  banco: keyof typeof BANCOS_CORBAN;
  sistema: "SAC" | "PRICE";
  fgtsCentavos?: number;
  /** Taxa nominal anual da proposta do banco ou da referência do BCB. Sem ela, usa a do banco (se preenchida). */
  taxaAnualPercent?: number;
}): {
  valorFinanciadoCentavos: number;
  valorEntradaEfetivaCentavos: number;
  parcelaInicialCentavos: number;
  parcelaFinalCentavos: number;
  taxaMensalPct: number;
  seguroMipMensalCentavos: number;
  seguroDfiMensalCentavos: number;
  taxaAdminMensalCentavos: number;
  comprometimentoRendaPct: number;
  enquadramento: "MCMV_FAIXA1" | "MCMV_FAIXA2" | "MCMV_FAIXA3" | "MCMV_FAIXA4" | "SBPE";
  comissaoCorbanEstimadaCentavos: number;
  aprovacaoPrevia: boolean;
  motivoReprovacao?: string;
} {
  const cfg = (BANCOS_CORBAN[params.banco] || BANCOS_CORBAN.caixa)!;
  const fgts = params.fgtsCentavos || 0;
  const entradaEfetiva = params.valorEntradaCentavos + fgts;
  const valorFinanciado = Math.max(0, params.valorImovelCentavos - entradaEfetiva);

  const cotaMaxima = (params.valorImovelCentavos * cfg.cotaMaximaFinanciamentoPct) / 100;
  if (valorFinanciado > cotaMaxima) {
    return {
      valorFinanciadoCentavos: valorFinanciado,
      valorEntradaEfetivaCentavos: entradaEfetiva,
      parcelaInicialCentavos: 0,
      parcelaFinalCentavos: 0,
      taxaMensalPct: 0,
      seguroMipMensalCentavos: 0,
      seguroDfiMensalCentavos: 0,
      taxaAdminMensalCentavos: 0,
      comprometimentoRendaPct: 0,
      enquadramento: "SBPE",
      comissaoCorbanEstimadaCentavos: 0,
      aprovacaoPrevia: false,
      motivoReprovacao: `Valor a financiar excede o limite de ${cfg.cotaMaximaFinanciamentoPct}% do valor venal do imóvel para o banco ${cfg.nome}.`,
    };
  }

  const taxaInformada = params.taxaAnualPercent ?? cfg.taxaNominalAa;
  if (!(taxaInformada > 0)) {
    return {
      valorFinanciadoCentavos: valorFinanciado,
      valorEntradaEfetivaCentavos: entradaEfetiva,
      parcelaInicialCentavos: 0,
      parcelaFinalCentavos: 0,
      taxaMensalPct: 0,
      seguroMipMensalCentavos: 0,
      seguroDfiMensalCentavos: 0,
      taxaAdminMensalCentavos: 0,
      comprometimentoRendaPct: 0,
      enquadramento: enquadrarMcmv(params.rendaBrutaMensalCentavos, params.valorImovelCentavos, cfg.permiteMcmv),
      comissaoCorbanEstimadaCentavos: 0,
      aprovacaoPrevia: false,
      motivoReprovacao: `Sem taxa para ${cfg.nome}: informe a taxa da proposta do banco ou use a taxa média publicada pelo Banco Central.`,
    };
  }
  // Taxa mensal equivalente: i_mensal = (1 + i_anual)^(1/12) - 1
  const taxaAnual = taxaInformada / 100;
  const iMensal = (1 + taxaAnual) ** (1 / 12) - 1;
  const n = Math.min(params.prazoMeses, cfg.prazoMaximoMeses);

  // ESTIMATIVA dos encargos mensais (cada banco cobra os seus; a proposta do banco traz os valores certos):
  // MIP (morte e invalidez permanente) ~0,028% do saldo; DFI (danos físicos) ~0,0075% do valor do imóvel;
  // tarifa de administração ~R$ 25,00.
  const seguroMip = Math.round(valorFinanciado * 0.00028);
  const seguroDfi = Math.round(params.valorImovelCentavos * 0.000075);
  const taxaAdmin = 2500; // R$ 25,00

  let parcelaAmortizacaoInicial = 0;
  let parcelaAmortizacaoFinal = 0;

  if (params.sistema === "SAC") {
    // SAC: Amortização constante = Saldo / n. Juros no 1º mês = Saldo * iMensal
    const amortizacaoConstante = valorFinanciado / n;
    const jurosInicial = valorFinanciado * iMensal;
    parcelaAmortizacaoInicial = Math.round(amortizacaoConstante + jurosInicial);

    // Na última parcela, juros incidem apenas sobre 1 quota de amortização
    const jurosFinal = amortizacaoConstante * iMensal;
    parcelaAmortizacaoFinal = Math.round(amortizacaoConstante + jurosFinal);
  } else {
    // PRICE: Parcela fixa = Saldo * [i / (1 - (1+i)^-n)]
    const fatorPrice = (iMensal * (1 + iMensal) ** n) / ((1 + iMensal) ** n - 1);
    const parcelaFixa = Math.round(valorFinanciado * fatorPrice);
    parcelaAmortizacaoInicial = parcelaFixa;
    parcelaAmortizacaoFinal = parcelaFixa;
  }

  const parcelaInicialTotal = parcelaAmortizacaoInicial + seguroMip + seguroDfi + taxaAdmin;
  const parcelaFinalTotal = parcelaAmortizacaoFinal + Math.round(seguroMip * 0.1) + seguroDfi + taxaAdmin;

  // Comprometimento de renda: os bancos costumam limitar a parcela a 30% da renda bruta (política de cada banco).
  const renda = params.rendaBrutaMensalCentavos;
  const comprometimento = renda > 0 ? (parcelaInicialTotal / renda) * 100 : 100;
  const aprovacaoPrevia = comprometimento <= 30.01;

  const enquadramento = enquadrarMcmv(renda, params.valorImovelCentavos, cfg.permiteMcmv);

  const comissaoCorban = Math.round((valorFinanciado * cfg.comissaoCorbanPct) / 100);

  return {
    valorFinanciadoCentavos: valorFinanciado,
    valorEntradaEfetivaCentavos: entradaEfetiva,
    parcelaInicialCentavos: parcelaInicialTotal,
    parcelaFinalCentavos: parcelaFinalTotal,
    taxaMensalPct: Number((iMensal * 100).toFixed(4)),
    seguroMipMensalCentavos: seguroMip,
    seguroDfiMensalCentavos: seguroDfi,
    taxaAdminMensalCentavos: taxaAdmin,
    comprometimentoRendaPct: Number(comprometimento.toFixed(1)),
    enquadramento,
    comissaoCorbanEstimadaCentavos: comissaoCorban,
    aprovacaoPrevia,
    motivoReprovacao: aprovacaoPrevia
      ? undefined
      : `Parcela inicial compromete ${comprometimento.toFixed(1)}% da renda (os bancos costumam aceitar até 30%). Recomenda-se aumentar a entrada ou incluir composição de renda familiar.`,
  };
}

/**
 * Cria uma nova proposta na esteira oficial de correspondente bancário
 */
export function criarPropostaCorban(dados: {
  nomeProponente: string;
  cpfProponente: string;
  dataNascimento: string;
  telefoneWhatsApp: string;
  email: string;
  rendaBrutaMensalCentavos: number;
  fgtsDisponivelCentavos?: number;
  codigoImovel: string;
  tituloImovel: string;
  bairroImovel: string;
  valorImovelCentavos: number;
  valorEntradaCentavos: number;
  prazoMeses: number;
  bancoEscolhido: keyof typeof BANCOS_CORBAN;
  sistemaAmortizacao: "SAC" | "PRICE";
  clienteId?: string;
  taxaAnualPercent?: number;
  /** De onde veio a taxa: "BCB taxa média 2026-10 (…)" ou "proposta do banco nº …". */
  fonteTaxa?: string;
}): PropostaFinanciamentoCorban {
  const simulacao = simularFinanciamentoCorban({
    valorImovelCentavos: dados.valorImovelCentavos,
    valorEntradaCentavos: dados.valorEntradaCentavos,
    prazoMeses: dados.prazoMeses,
    rendaBrutaMensalCentavos: dados.rendaBrutaMensalCentavos,
    banco: dados.bancoEscolhido,
    sistema: dados.sistemaAmortizacao,
    fgtsCentavos: dados.fgtsDisponivelCentavos,
    taxaAnualPercent: dados.taxaAnualPercent,
  });

  const agora = new Date().toISOString();
  const sufixo = crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
  const bancoCodigo = (BANCOS_CORBAN[dados.bancoEscolhido] || BANCOS_CORBAN.caixa)!.codigo;
  const protocoloCorban = `CORBAN-${bancoCodigo}-${new Date().getFullYear()}-${sufixo}`;

  const checklistInicial: Record<string, boolean> = {
    documento_identidade_cnh: false,
    comprovante_renda_holerites: false,
    declaracao_irpf_recibo: false,
    extrato_fgts_atualizado: Boolean(dados.fgtsDisponivelCentavos && dados.fgtsDisponivelCentavos > 0),
    comprovante_residencia: false,
    certidao_estado_civil: false,
    matricula_inteiro_teor_imovel: false,
    certidao_negativa_iptu: false,
  };

  return {
    id: `PRP-${sufixo}`,
    protocoloCorban,
    clienteId: dados.clienteId,
    nomeProponente: dados.nomeProponente,
    cpfProponente: dados.cpfProponente,
    dataNascimento: dados.dataNascimento,
    telefoneWhatsApp: dados.telefoneWhatsApp,
    email: dados.email,
    rendaBrutaMensalCentavos: dados.rendaBrutaMensalCentavos,
    fgtsDisponivelCentavos: dados.fgtsDisponivelCentavos || 0,
    codigoImovel: dados.codigoImovel,
    tituloImovel: dados.tituloImovel,
    bairroImovel: dados.bairroImovel,
    valorImovelCentavos: dados.valorImovelCentavos,
    valorEntradaCentavos: dados.valorEntradaCentavos,
    valorFinanciadoCentavos: simulacao.valorFinanciadoCentavos,
    prazoMeses: dados.prazoMeses,
    bancoEscolhido: dados.bancoEscolhido,
    sistemaAmortizacao: dados.sistemaAmortizacao,
    enquadramento: simulacao.enquadramento,
    parcelaInicialCentavos: simulacao.parcelaInicialCentavos,
    parcelaFinalCentavos: simulacao.parcelaFinalCentavos,
    taxaJurosNominalAa:
      dados.taxaAnualPercent ?? (BANCOS_CORBAN[dados.bancoEscolhido] || BANCOS_CORBAN.caixa)!.taxaNominalAa,
    fonteTaxa: dados.fonteTaxa,
    statusBanco: "pendente_envio",
    comprometimentoRendaPct: simulacao.comprometimentoRendaPct,
    etapaAtual: "1_simulacao_qualificacao",
    comissaoCorbanCentavos: simulacao.comissaoCorbanEstimadaCentavos,
    dataCriacao: agora,
    dataUltimaAtualizacao: agora,
    documentosChecklist: checklistInicial,
    documentosDetalhados: criarDocumentosIniciaisCorban(),
    historicoEtapas: [
      {
        etapa: "1_simulacao_qualificacao",
        dataHoraUtc: agora,
        responsavel: "Guimarães Corban",
        observacao: `Proposta cadastrada para ${(BANCOS_CORBAN[dados.bancoEscolhido] || BANCOS_CORBAN.caixa)!.nome}. Simulação ${dados.sistemaAmortizacao}: ${simulacao.comprometimentoRendaPct}% da renda${dados.fonteTaxa ? ` (taxa: ${dados.fonteTaxa})` : ""}. Ainda não enviada ao banco.`,
      },
    ],
  };
}

export function criarPropostasPadraoTangara(): PropostaFinanciamentoCorban[] {
  const p1 = criarPropostaCorban({
    nomeProponente: "Lucas Dias da Silva",
    cpfProponente: "000.000.002-72",
    dataNascimento: "1988-06-14",
    telefoneWhatsApp: "+55 65 99660-4681",
    email: "lucas.passos@exemplo.invalid",
    rendaBrutaMensalCentavos: 31_000_00,
    fgtsDisponivelCentavos: 8_500_000,
    codigoImovel: "TGA-MAT-45892",
    tituloImovel: "Sobrado Alto Padrão Residencial Manacás",
    bairroImovel: "Jardim Tarumã - Tangará da Serra/MT",
    valorImovelCentavos: 85_000_000,
    valorEntradaCentavos: 17_000_000,
    prazoMeses: 360,
    bancoEscolhido: "caixa",
    sistemaAmortizacao: "SAC",
    taxaAnualPercent: 9.99,
    fonteTaxa: "Caixa Econômica Federal - Correspondente Caixa Aqui Ag. 0612",
  });
  p1.id = "PRP-LUCAS-069-TGA";
  p1.etapaAtual = "4_laudo_engenharia";
  p1.statusBanco = "em_analise_risco";
  p1.protocoloBancoOficial = "SIOPI-CX-2026-884129";
  p1.parecerAprovacaoBanco =
    "Proposta pré-qualificada com Score 895 no Bureau Guimaraes e margem DTI 24,1% aprovada pela Mesa Corban.";

  const p2 = criarPropostaCorban({
    nomeProponente: "Rodrigo Ribeiro Gonçalves",
    cpfProponente: "000.000.001-91",
    dataNascimento: "1985-03-22",
    telefoneWhatsApp: "+55 65 99660-4681",
    email: "rodrigo@guimaraes.kytto.com.br",
    rendaBrutaMensalCentavos: 28_500_00,
    fgtsDisponivelCentavos: 4_200_000,
    codigoImovel: "TGA-BUR-52190",
    tituloImovel: "Construção Casa Térrea 140m² - Terreno + Obra",
    bairroImovel: "Loteamento Buritis II - Tangará da Serra/MT",
    valorImovelCentavos: 52_000_000,
    valorEntradaCentavos: 10_400_000,
    prazoMeses: 360,
    bancoEscolhido: "caixa",
    sistemaAmortizacao: "SAC",
    taxaAnualPercent: 9.85,
    fonteTaxa: "Caixa Aqui - Modalidade Terreno + Construção",
  });
  p2.id = "PRP-RODRIGO-117-TGA";
  p2.etapaAtual = "3_analise_risco_scr";
  p2.statusBanco = "em_analise_risco";
  p2.protocoloBancoOficial = "SIOPI-CX-2026-901412";

  const p3 = criarPropostaCorban({
    nomeProponente: "Marcos Vinicius de Oliveira",
    cpfProponente: "541.229.871-34",
    dataNascimento: "1994-11-08",
    telefoneWhatsApp: "+55 65 99660-4681",
    email: "marcos.oliveira@gmail.com",
    rendaBrutaMensalCentavos: 780_000,
    fgtsDisponivelCentavos: 3_800_000,
    codigoImovel: "TGA-MCMV-34812",
    tituloImovel: "Guimarães Residencial Tangará II (MCMV Faixa 3)",
    bairroImovel: "Residencial Tangará II - Tangará da Serra/MT",
    valorImovelCentavos: 28_000_000,
    valorEntradaCentavos: 5_600_000,
    prazoMeses: 420,
    bancoEscolhido: "caixa",
    sistemaAmortizacao: "PRICE",
    taxaAnualPercent: 7.66,
    fonteTaxa: "Programa Minha Casa Minha Vida - Caixa Habitação",
  });
  p3.id = "PRP-MARCOS-541-TGA";
  p3.etapaAtual = "2_cadastro_renda";

  return [p1, p2, p3];
}

export const NOMES_ETAPAS_CORBAN: Record<EtapaCorban, { titulo: string; descricao: string; prazoMedioDias: number }> = {
  "1_simulacao_qualificacao": {
    titulo: "1. Simulação & Qualificação",
    descricao: "Enquadramento de taxas, capacidade de pagamento DTI e cálculo de subsídios MCMV/SBPE.",
    prazoMedioDias: 1,
  },
  "2_cadastro_renda": {
    titulo: "2. Cadastro & Renda",
    descricao: "Recepção de documentos pessoais, holerites, IRPF e comprovação de renda familiar.",
    prazoMedioDias: 2,
  },
  "3_analise_risco_scr": {
    titulo: "3. Análise de Risco & SCR Bacen",
    descricao: "Consulta formalizada ao SCR Bacen, birôs e emissão de Certificado de Pré-Aprovação de Crédito.",
    prazoMedioDias: 2,
  },
  "4_laudo_engenharia": {
    titulo: "4. Laudo de Engenharia & Vistoria",
    descricao: "Vistoria física do engenheiro credenciado para atestar valor de garantia e habitabilidade.",
    prazoMedioDias: 4,
  },
  "5_analise_juridica": {
    titulo: "5. Análise Jurídica & Matrícula",
    descricao: "Due diligence imobiliária: matrícula com ônus no 1º Ofício RI, CND Federal, CNDT e tributos.",
    prazoMedioDias: 3,
  },
  "6_emissao_contrato": {
    titulo: "6. Emissão do Contrato Habitacional",
    descricao:
      "Emissão do contrato de financiamento com pacto adjeto de alienação fiduciária (força de escritura pública).",
    prazoMedioDias: 2,
  },
  "7_assinatura_digital": {
    titulo: "7. Assinatura Digital & Formalização",
    descricao: "Assinatura eletrônica qualificada (ICP-Brasil, e-Notariado ou GOV.BR) com dossiê probatório SHA-256.",
    prazoMedioDias: 2,
  },
  "8_registro_cartorio": {
    titulo: "8. Registro no Cartório de Imóveis",
    descricao:
      "Prenotação, pagamento de ITBI e registro da garantia fiduciária no Registro de Imóveis de Tangará da Serra.",
    prazoMedioDias: 7,
  },
  "9_liberacao_recursos": {
    titulo: "9. Liberação de Recursos & Comissão",
    descricao: "Comprovação do registro, crédito do valor ao vendedor e liquidação de honorários Corban da Guimarães.",
    prazoMedioDias: 2,
  },
};

export interface DossieProbatorioCorban {
  propostaId: string;
  protocoloCorban: string;
  dataGeracaoIso: string;
  hashSha256Dossie: string;
  proponente: {
    nome: string;
    cpf: string;
    rendaCentavos: number;
  };
  imovel: {
    codigo: string;
    titulo: string;
    bairro: string;
    valorImovelCentavos: number;
    valorFinanciadoCentavos: number;
  };
  condicoesCredito: {
    banco: string;
    sistema: string;
    prazoMeses: number;
    parcelaInicialCentavos: number;
    taxaJurosNominalAa: number;
  };
  etapaAtual: EtapaCorban;
  checklistDocumentos: Record<string, boolean>;
  trilhaAuditoria: Array<{ etapa: string; dataHoraUtc: string; responsavel: string; observacao: string }>;
  certificacaoCorrespondente: {
    entidade: string;
    registroCorban: string;
    cidade: string;
    carimboTempo: string;
    algoritmo: string;
  };
}

export function gerarDossieProbatorioCorban(p: PropostaFinanciamentoCorban): DossieProbatorioCorban {
  const agora = new Date().toISOString();
  const dadosParaHash = JSON.stringify({
    propostaId: p.id,
    protocolo: p.protocoloCorban,
    cpf: p.cpfProponente,
    valorImovel: p.valorImovelCentavos,
    valorFinanciado: p.valorFinanciadoCentavos,
    banco: p.bancoEscolhido,
    sistema: p.sistemaAmortizacao,
    etapas: p.historicoEtapas,
    documentos: p.documentosChecklist,
    timestamp: agora,
  });

  const hash = sha256Hex(dadosParaHash);

  return {
    propostaId: p.id,
    protocoloCorban: p.protocoloCorban,
    dataGeracaoIso: agora,
    hashSha256Dossie: hash,
    proponente: {
      nome: p.nomeProponente,
      cpf: p.cpfProponente,
      rendaCentavos: p.rendaBrutaMensalCentavos,
    },
    imovel: {
      codigo: p.codigoImovel,
      titulo: p.tituloImovel,
      bairro: p.bairroImovel,
      valorImovelCentavos: p.valorImovelCentavos,
      valorFinanciadoCentavos: p.valorFinanciadoCentavos,
    },
    condicoesCredito: {
      banco: BANCOS_CORBAN[p.bancoEscolhido]?.nome || p.bancoEscolhido,
      sistema: p.sistemaAmortizacao,
      prazoMeses: p.prazoMeses,
      parcelaInicialCentavos: p.parcelaInicialCentavos,
      taxaJurosNominalAa: p.taxaJurosNominalAa,
    },
    etapaAtual: p.etapaAtual,
    checklistDocumentos: p.documentosChecklist,
    trilhaAuditoria: p.historicoEtapas,
    certificacaoCorrespondente: {
      entidade: "Guimarães Imóveis e Construtora Ltda",
      registroCorban: "Resoluções CMN 3.954 e 4.935 / Banco Central do Brasil",
      cidade: "Tangará da Serra - MT",
      carimboTempo: agora,
      algoritmo: "SHA-256 (NIST FIPS 180-4)",
    },
  };
}

/**
 * Registra a pré-análise interna favorável do correspondente (capacidade de pagamento e documentos conferidos).
 * Exige analista e parecer escritos por quem analisou: nada de texto padrão. Não é aprovação do banco e não tem
 * validade regulatória; a carta deixa isso claro.
 */
export function aprovarCreditoGuimaraesCorban(params: {
  proposta: PropostaFinanciamentoCorban;
  valorAprovadoCentavos?: number;
  prazoMeses?: number;
  taxaJurosNominalAa?: number;
  sistemaAmortizacao?: "SAC" | "PRICE";
  analistaResponsavel?: string;
  parecerTecnico?: string;
  condicoesEspeciais?: string[];
}): { proposta: PropostaFinanciamentoCorban; parecer: ParecerAprovacaoCredito } {
  const p = params.proposta;
  const analista = params.analistaResponsavel?.trim();
  const parecerTxt = params.parecerTecnico?.trim();
  if (!analista || !parecerTxt || parecerTxt.length < 20)
    throw new Error("Informe o analista e o parecer da pré-análise (pelo menos 20 caracteres).");
  const agora = new Date();
  const validade = new Date(agora.getTime() + 30 * 24 * 60 * 60 * 1000);
  const cfg = (BANCOS_CORBAN[p.bancoEscolhido] || BANCOS_CORBAN.caixa)!;
  const valorAprovado = params.valorAprovadoCentavos ?? p.valorFinanciadoCentavos;
  const prazo = params.prazoMeses ?? p.prazoMeses;
  const taxa = params.taxaJurosNominalAa ?? p.taxaJurosNominalAa;
  const sistema = params.sistemaAmortizacao ?? p.sistemaAmortizacao;
  const condicoes = (params.condicoesEspeciais ?? []).map((c) => c.trim()).filter(Boolean);
  const protocoloCertificado = `PRE-${cfg.codigo}-${p.id.replace("PRP-", "")}-${agora.getFullYear()}`;
  const hashSha256 = sha256Hex(
    JSON.stringify({
      natureza: "pre_analise_interna",
      propostaId: p.id,
      protocolo: protocoloCertificado,
      valorAprovado,
      banco: cfg.nome,
      prazo,
      taxa,
      sistema,
      analista,
      parecer: parecerTxt,
      data: agora.toISOString(),
    }),
  );
  const parecer: ParecerAprovacaoCredito = {
    natureza: "pre_analise_interna",
    aprovado: true,
    protocoloCertificado,
    dataAprovacao: agora.toISOString(),
    validadeDias: 30,
    dataValidade: validade.toISOString(),
    valorAprovadoCentavos: valorAprovado,
    valorEntradaMinimaCentavos: Math.max(0, p.valorImovelCentavos - valorAprovado),
    bancoAprovador: `${cfg.nome} (ainda não enviado/aprovado pelo banco)`,
    canalBancario: cfg.canalCorban,
    prazoMeses: prazo,
    taxaJurosNominalAa: taxa,
    taxaJurosEfetivaAa: taxa > 0 ? Number((((1 + taxa / 100 / 12) ** 12 - 1) * 100).toFixed(2)) : 0,
    sistemaAmortizacao: sistema,
    parcelaInicialCentavos: p.parcelaInicialCentavos,
    comprometimentoRendaPct: p.comprometimentoRendaPct,
    analistaResponsavel: analista,
    registroCorban: "Pré-análise do correspondente (Resolução CMN 4.935/2021). A decisão de crédito é do banco.",
    parecerTecnico: parecerTxt,
    condicoesEspeciais: condicoes,
    hashSha256Certificado: hashSha256,
  };
  parecer.primeiroVoto = {
    ordem: 1,
    tipo: "analista_tecnico",
    responsavel: analista,
    decisao: "favoravel",
    parecer: parecerTxt,
    dataHoraUtc: agora.toISOString(),
    hashSha256Voto: hashSha256,
  };
  parecer.colegiadoAprovado = false; // Requer o 2º voto colegiado para envio externo

  p.aprovacaoCredito = parecer;
  p.dataUltimaAtualizacao = agora.toISOString();
  p.historicoEtapas.push({
    etapa: p.etapaAtual,
    dataHoraUtc: agora.toISOString(),
    responsavel: analista,
    observacao: `Pré-análise interna favorável (1º Voto): ${(valorAprovado / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} em ${prazo} meses (${sistema}). Aguardando 2º voto colegiado.`,
  });
  return { proposta: p, parecer };
}

/**
 * Registra o 2º voto colegiado de crédito (Governança Corban & Mesa Colegiada)
 * Exigido para liberação de envio bancário oficial (dupla conferência).
 */
export function registrarSegundoVotoColegiadoCorban(params: {
  proposta: PropostaFinanciamentoCorban;
  gestorResponsavel: string;
  decisao: "favoravel" | "desfavoravel" | "ressalvas";
  parecerColegiado: string;
}): { proposta: PropostaFinanciamentoCorban; aprovadoDefinitivo: boolean; hashSegundoVotoSha256: string } {
  const p = params.proposta;
  if (!p.aprovacaoCredito) {
    throw new Error("A proposta precisa do 1º voto técnico do analista antes da deliberação colegiada.");
  }
  const gestor = params.gestorResponsavel.trim();
  const parecer = params.parecerColegiado.trim();
  if (!gestor || parecer.length < 15) {
    throw new Error("Informe o gestor colegiado e o parecer fundamentado (mínimo 15 caracteres).");
  }
  const agora = new Date().toISOString();
  const hashSegundoVoto = sha256Hex(
    JSON.stringify({
      propostaId: p.id,
      gestor,
      decisao: params.decisao,
      parecer,
      data: agora,
    }),
  );
  const segundoVoto: VotoColegiadoCredito = {
    ordem: 2,
    tipo: "gestor_colegiado",
    responsavel: gestor,
    decisao: params.decisao,
    parecer,
    dataHoraUtc: agora,
    hashSha256Voto: hashSegundoVoto,
  };
  p.aprovacaoCredito.segundoVoto = segundoVoto;
  const aprovado = params.decisao === "favoravel" && p.aprovacaoCredito.aprovado;
  p.aprovacaoCredito.colegiadoAprovado = aprovado;
  p.dataUltimaAtualizacao = agora;
  p.historicoEtapas.push({
    etapa: p.etapaAtual,
    dataHoraUtc: agora,
    responsavel: gestor,
    observacao: `2º Voto Colegiado (${params.decisao.toUpperCase()}): ${parecer} [Hash: ${hashSegundoVoto.slice(0, 16)}]`,
  });
  return { proposta: p, aprovadoDefinitivo: aprovado, hashSegundoVotoSha256: hashSegundoVoto };
}

/**
 * Atualiza o status e parecer de um documento do checklist da proposta
 */
export function atualizarStatusDocumentoCorban(params: {
  proposta: PropostaFinanciamentoCorban;
  documentoId: string;
  status: StatusDocumento;
  parecerAnalista?: string;
  motivoExigencia?: string;
  nomeArquivo?: string;
  urlArquivo?: string;
  responsavel?: string;
}): PropostaFinanciamentoCorban {
  const p = params.proposta;
  if (!p.documentosDetalhados) {
    p.documentosDetalhados = criarDocumentosIniciaisCorban();
  }

  const doc = p.documentosDetalhados.find((d) => d.id === params.documentoId);
  const agora = new Date().toISOString();

  if (doc) {
    doc.status = params.status;
    if (params.status === "aprovado" || params.status === "em_analise") {
      doc.dataConferencia = agora;
    }
    if (params.status === "enviado") {
      doc.dataEnvio = agora;
    }
    if (params.parecerAnalista) doc.parecerAnalista = params.parecerAnalista;
    if (params.motivoExigencia) doc.motivoExigencia = params.motivoExigencia;
    if (params.nomeArquivo) doc.nomeArquivo = params.nomeArquivo;
    if (params.urlArquivo) doc.urlArquivo = params.urlArquivo;
  }

  // Sincroniza flag booleana legada
  p.documentosChecklist[params.documentoId] = params.status === "aprovado";
  p.dataUltimaAtualizacao = agora;

  p.historicoEtapas.push({
    etapa: p.etapaAtual,
    dataHoraUtc: agora,
    responsavel: params.responsavel || "Correspondente Guimarães",
    observacao: `Documento '${doc?.titulo || params.documentoId}' atualizado para o status: ${params.status.toUpperCase()}${params.motivoExigencia ? ` (Exigência: ${params.motivoExigencia})` : ""}.`,
  });

  return p;
}

/**
 * Registra o envio da proposta ao banco. Enquanto não houver integração contratada com o banco, o envio é feito
 * pela equipe no canal do banco (Caixa Aqui/SIOPI, portal do correspondente…) e aqui fica o protocolo que o banco
 * devolveu, digitado por quem enviou. Nenhum protocolo é gerado pela plataforma.
 */
export function registrarEnvioBancoCorban(
  p: PropostaFinanciamentoCorban,
  dados: { banco?: keyof typeof BANCOS_CORBAN; protocoloBanco: string; canal?: string; responsavel: string },
): { proposta: PropostaFinanciamentoCorban; protocoloBanco: string; canal: string } {
  const protocolo = dados.protocoloBanco.trim();
  if (protocolo.length < 4) throw new Error("Informe o protocolo que o banco devolveu no envio.");
  if (!dados.responsavel.trim()) throw new Error("Informe quem enviou a proposta ao banco.");
  const bancoAlvo = dados.banco || p.bancoEscolhido;
  const cfg = BANCOS_CORBAN[bancoAlvo as keyof typeof BANCOS_CORBAN];
  if (!cfg) throw new Error("Banco não cadastrado no correspondente.");
  const canal = dados.canal?.trim() || cfg.canalCorban;
  const agora = new Date().toISOString();
  p.bancoEscolhido = bancoAlvo;
  p.protocoloBancoOficial = protocolo;
  p.statusBanco = "transmitido_banco";
  p.envioBanco = { canal, protocoloBanco: protocolo, registradoPor: dados.responsavel, em: agora };
  p.dataUltimaAtualizacao = agora;
  if (p.etapaAtual === "1_simulacao_qualificacao" || p.etapaAtual === "2_cadastro_renda") {
    p.etapaAtual = "3_analise_risco_scr";
  }
  p.historicoEtapas.push({
    etapa: p.etapaAtual,
    dataHoraUtc: agora,
    responsavel: dados.responsavel,
    observacao: `Envio ao ${cfg.nome} registrado (canal: ${canal}). Protocolo do banco: ${protocolo}.`,
  });
  return { proposta: p, protocoloBanco: protocolo, canal };
}

/**
 * Registra o retorno do banco (aprovação, recusa ou exigência), digitado pela equipe a partir do documento do banco,
 * que fica referenciado em `evidencia`. Só vale para proposta já enviada; não marca documentos como entregues.
 */
export function registrarRetornoBancoCorban(
  p: PropostaFinanciamentoCorban,
  dados: {
    decisao: "aprovado" | "recusado" | "exigencia";
    protocoloBanco: string;
    evidencia: string;
    observacao: string;
    responsavel: string;
    valorAprovadoCentavos?: number;
    taxaAnualPercent?: number;
  },
): { proposta: PropostaFinanciamentoCorban; parecer: string; hashAprovacaoSha256: string } {
  if (!p.envioBanco && !p.protocoloBancoOficial) throw new Error("Registre primeiro o envio da proposta ao banco.");
  const protocolo = dados.protocoloBanco.trim();
  if (protocolo.length < 4) throw new Error("Informe o protocolo do banco no retorno.");
  if (dados.evidencia.trim().length < 3)
    throw new Error("Informe o documento do banco que comprova o retorno (carta, e-mail, tela do sistema).");
  if (dados.observacao.trim().length < 10) throw new Error("Descreva o retorno do banco.");
  if (!dados.responsavel.trim()) throw new Error("Informe quem registrou o retorno.");
  const cfg = (BANCOS_CORBAN[p.bancoEscolhido as keyof typeof BANCOS_CORBAN] || BANCOS_CORBAN.caixa)!;
  const agora = new Date().toISOString();
  p.protocoloBancoOficial = protocolo;
  p.retornoBanco = {
    decisao: dados.decisao,
    protocoloBanco: protocolo,
    evidencia: dados.evidencia.trim(),
    observacao: dados.observacao.trim(),
    valorAprovadoCentavos: dados.valorAprovadoCentavos,
    taxaAnualPercent: dados.taxaAnualPercent,
    registradoPor: dados.responsavel,
    em: agora,
  };
  p.statusBanco =
    dados.decisao === "aprovado"
      ? "aprovado_banco"
      : dados.decisao === "recusado"
        ? "recusado_banco"
        : "exigencia_banco";
  if (dados.decisao === "aprovado") p.dataAprovacaoBanco = agora;
  if (dados.taxaAnualPercent && dados.taxaAnualPercent > 0) {
    p.taxaJurosNominalAa = dados.taxaAnualPercent;
    p.fonteTaxa = `proposta do banco (protocolo ${protocolo})`;
  }
  const rotulo = { aprovado: "Aprovação", recusado: "Recusa", exigencia: "Exigência" }[dados.decisao];
  const parecer = `${rotulo} do ${cfg.nome} (protocolo ${protocolo}): ${dados.observacao.trim()} Documento: ${dados.evidencia.trim()}.`;
  p.parecerAprovacaoBanco = parecer;
  p.dataUltimaAtualizacao = agora;
  p.historicoEtapas.push({
    etapa: p.etapaAtual,
    dataHoraUtc: agora,
    responsavel: dados.responsavel,
    observacao: parecer,
  });
  const hash = sha256Hex(JSON.stringify({ propostaId: p.id, retorno: p.retornoBanco }));
  return { proposta: p, parecer, hashAprovacaoSha256: hash };
}

/** Referência pública de taxas (formato de `consultarMercadoCredito`, em `mod-integracoes`). */
export interface ReferenciaTaxasBcb {
  descricao: string;
  inicio: string;
  fim: string;
  fonte: string;
  consultadaEm: string;
  aviso: string;
  instituicoes: Array<{ cnpjBase: string; instituicao: string; taxaMensal: number; taxaAnual: number }>;
}

/** Taxa média publicada pelo BCB para um banco do correspondente, ou null se ele não informou no período. */
export function taxaBcbDoBanco(ref: ReferenciaTaxasBcb, banco: keyof typeof BANCOS_CORBAN) {
  const cfg = BANCOS_CORBAN[banco];
  const linha = cfg ? ref.instituicoes.find((i) => i.cnpjBase === cfg.cnpjBase) : undefined;
  return linha
    ? {
        taxaAnual: linha.taxaAnual,
        taxaMensal: linha.taxaMensal,
        fonte: `BCB · ${ref.descricao} · ${ref.inicio} a ${ref.fim}`,
      }
    : null;
}

/**
 * Compara os bancos do correspondente com a taxa média que cada um informou ao Banco Central no período mais
 * recente. Banco sem taxa publicada aparece sem simulação. Não é oferta nem CET: a proposta do banco decide.
 */
export function compararMultiBancosCorban(p: PropostaFinanciamentoCorban, ref: ReferenciaTaxasBcb) {
  const resultados = Object.entries(BANCOS_CORBAN).map(([chave, cfg]) => {
    const t = taxaBcbDoBanco(ref, chave as keyof typeof BANCOS_CORBAN);
    const sim = t
      ? simularFinanciamentoCorban({
          valorImovelCentavos: p.valorImovelCentavos,
          valorEntradaCentavos: p.valorEntradaCentavos,
          prazoMeses: p.prazoMeses,
          rendaBrutaMensalCentavos: p.rendaBrutaMensalCentavos,
          banco: chave as keyof typeof BANCOS_CORBAN,
          sistema: p.sistemaAmortizacao,
          fgtsCentavos: p.fgtsDisponivelCentavos,
          taxaAnualPercent: t.taxaAnual,
        })
      : null;
    return {
      chave,
      nome: cfg.nome,
      codigo: cfg.codigo,
      canal: cfg.canalCorban,
      taxaNominalAa: t?.taxaAnual ?? null,
      taxaEfetivaAa: t?.taxaAnual ?? null,
      fonteTaxa: t?.fonte ?? "Sem taxa publicada pelo banco no período",
      comissaoCorbanPct: cfg.comissaoCorbanPct,
      comissaoEstimadaCentavos: sim?.comissaoCorbanEstimadaCentavos ?? 0,
      parcelaInicialCentavos: sim?.parcelaInicialCentavos ?? null,
      parcelaFinalCentavos: sim?.parcelaFinalCentavos ?? null,
      comprometimentoRendaPct: sim?.comprometimentoRendaPct ?? null,
      aprovacaoPrevia: sim?.aprovacaoPrevia ?? false,
      motivo: sim ? sim.motivoReprovacao : "O banco não informou taxa desta modalidade ao Banco Central no período.",
      permiteMcmv: cfg.permiteMcmv,
      bancoAtual: chave === p.bancoEscolhido,
    };
  });
  resultados.sort(
    (a, b) =>
      (a.parcelaInicialCentavos ?? Number.POSITIVE_INFINITY) - (b.parcelaInicialCentavos ?? Number.POSITIVE_INFINITY),
  );
  return {
    referencia: {
      descricao: ref.descricao,
      inicio: ref.inicio,
      fim: ref.fim,
      fonte: ref.fonte,
      consultadaEm: ref.consultadaEm,
      aviso: ref.aviso,
    },
    bancos: resultados,
  };
}
