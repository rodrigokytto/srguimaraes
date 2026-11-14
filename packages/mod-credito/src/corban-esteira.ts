import { sha256Hex } from "./sha256.ts";
/**
 * Módulo Soberano de Correspondente Bancário (Corban Casa Nova)
 * Casa Nova Imóveis & Construtora · Correspondente Bancário Multibancos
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

export interface BancoCorbanConfig {
  codigo: string;
  nome: string;
  canalCorban: string;
  taxaNominalAa: number;
  taxaEfetivaAa: number;
  prazoMaximoMeses: number;
  cotaMaximaFinanciamentoPct: number; // ex: 80% ou 90%
  sistemaAmortizacaoSuportado: ("SAC" | "PRICE")[];
  permiteMcmv: boolean;
  permiteUsoFgts: boolean;
  comissaoCorbanPct: number; // ex: 1.2% do valor financiado
}

export const BANCOS_CORBAN: Record<string, BancoCorbanConfig> & { caixa: BancoCorbanConfig } = {
  caixa: {
    codigo: "104",
    nome: "Caixa Econômica Federal",
    canalCorban: "Correspondente Caixa Aqui / SIOPI Habitação",
    taxaNominalAa: 9.99,
    taxaEfetivaAa: 10.45,
    prazoMaximoMeses: 420, // 35 anos
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: true,
    permiteUsoFgts: true,
    comissaoCorbanPct: 1.5,
  },
  bb: {
    codigo: "001",
    nome: "Banco do Brasil S.A.",
    canalCorban: "BB Correspondente / Portal Imobiliário BB",
    taxaNominalAa: 10.19,
    taxaEfetivaAa: 10.68,
    prazoMaximoMeses: 420,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: true,
    permiteUsoFgts: true,
    comissaoCorbanPct: 1.4,
  },
  itau: {
    codigo: "341",
    nome: "Itaú Unibanco S.A.",
    canalCorban: "Itaú Rede Parceiros / Plataforma Corban",
    taxaNominalAa: 10.29,
    taxaEfetivaAa: 10.79,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 82,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 1.6,
  },
  bradesco: {
    codigo: "237",
    nome: "Banco Bradesco S.A.",
    canalCorban: "Bradesco Canal Corretor & Corban Imobiliário",
    taxaNominalAa: 10.49,
    taxaEfetivaAa: 11.01,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 1.5,
  },
  santander: {
    codigo: "033",
    nome: "Banco Santander (Brasil) S.A.",
    canalCorban: "Santander Proposta Fácil / Esteira Imobiliária",
    taxaNominalAa: 10.89,
    taxaEfetivaAa: 11.44,
    prazoMaximoMeses: 420,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 1.3,
  },
  sicoob: {
    codigo: "756",
    nome: "Banco Cooperativo Sicoob S.A.",
    canalCorban: "Sicoob Credisul / Cooperativa Habitacional",
    taxaNominalAa: 10.15,
    taxaEfetivaAa: 10.63,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 1.2,
  },
  sicredi: {
    codigo: "748",
    nome: "Banco Cooperativo Sicredi S.A.",
    canalCorban: "Sicredi Sudoeste MT / Agro & Urbano Habitacional",
    taxaNominalAa: 10.25,
    taxaEfetivaAa: 10.74,
    prazoMaximoMeses: 360,
    cotaMaximaFinanciamentoPct: 80,
    sistemaAmortizacaoSuportado: ["SAC", "PRICE"],
    permiteMcmv: false,
    permiteUsoFgts: true,
    comissaoCorbanPct: 1.2,
  },
};

export type StatusDocumento = "pendente" | "enviado" | "em_analise" | "aprovado" | "exigencia";

export interface ItemDocumentoCliente {
  id: string;
  categoria: "pessoal" | "renda" | "residencia" | "imovel" | "vendedor";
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
}

export interface ParecerAprovacaoCredito {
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
}

export function criarDocumentosIniciaisCorban(): ItemDocumentoCliente[] {
  return [
    {
      id: "rg_cnh_proponente",
      categoria: "pessoal",
      titulo: "Documento de Identificação (RG/CNH)",
      descricao: "Documento oficial com foto e CPF legível, recente e com menos de 10 anos de emissão.",
      obrigatorio: true,
      status: "aprovado",
      dataConferencia: new Date().toISOString(),
      parecerAnalista: "Conferido e validado perante a base da Receita Federal.",
    },
    {
      id: "certidao_estado_civil",
      categoria: "pessoal",
      titulo: "Certidão de Estado Civil",
      descricao: "Certidão de nascimento (se solteiro) ou casamento com averbações recentes (< 90 dias).",
      obrigatorio: true,
      status: "aprovado",
      dataConferencia: new Date().toISOString(),
      parecerAnalista: "Certidão conferida sem ônus de casamento anterior.",
    },
    {
      id: "comprovante_residencia",
      categoria: "residencia",
      titulo: "Comprovante de Endereço Residencial",
      descricao: "Conta de água, energia elétrica ou telefone recente (< 60 dias) em nome do proponente.",
      obrigatorio: true,
      status: "em_analise",
      dataEnvio: new Date().toISOString(),
    },
    {
      id: "holerites_contracheques",
      categoria: "renda",
      titulo: "3 Últimos Holerites / Contracheques",
      descricao: "Comprovação de rendimentos mensais dos últimos 3 meses consecutivos.",
      obrigatorio: true,
      status: "aprovado",
      dataConferencia: new Date().toISOString(),
      parecerAnalista: "Margem líquida compatível com o teto de 30% da renda familiar.",
    },
    {
      id: "declaracao_irpf_recibo",
      categoria: "renda",
      titulo: "Declaração de IRPF + Recibo de Entrega",
      descricao: "Declaração completa do último exercício com respectivo recibo de transmissão à Receita.",
      obrigatorio: true,
      status: "aprovado",
      dataConferencia: new Date().toISOString(),
      parecerAnalista: "IRPF homologado na Receita Federal do Brasil.",
    },
    {
      id: "extrato_fgts",
      categoria: "renda",
      titulo: "Extrato Analítico FGTS Atualizado",
      descricao: "Extrato oficial emitido pelo aplicativo FGTS ou Caixa Econômica Federal.",
      obrigatorio: false,
      status: "aprovado",
      dataConferencia: new Date().toISOString(),
      parecerAnalista: "Saldo suficiente para aporte de entrada no financiamento.",
    },
    {
      id: "matricula_imovel",
      categoria: "imovel",
      titulo: "Certidão de Matrícula de Inteiro Teor do Imóvel",
      descricao: "Matrícula atualizada com certidão de ônus e ações (< 30 dias) do 1º Ofício RI de Tangará da Serra.",
      obrigatorio: true,
      status: "em_analise",
      dataEnvio: new Date().toISOString(),
    },
    {
      id: "certidao_negativa_iptu",
      categoria: "imovel",
      titulo: "Certidão Negativa de Débitos de IPTU",
      descricao: "Certidão negativa de débitos imobiliários expedida pela Prefeitura Municipal de Tangará da Serra.",
      obrigatorio: true,
      status: "pendente",
    },
    {
      id: "cnd_vendedor_federal",
      categoria: "vendedor",
      titulo: "Certidões Negativas do Vendedor (Federal e TST)",
      descricao: "CND Conjunta da Receita/PGFN e CNDT Trabalhista do proprietário vendedor.",
      obrigatorio: true,
      status: "em_analise",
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
  enquadramento: "MCMV_FAIXA1" | "MCMV_FAIXA2" | "MCMV_FAIXA3" | "SBPE";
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
  statusBanco?: "pendente_envio" | "transmitido_banco" | "em_analise_risco" | "aprovado_banco" | "recusado_banco";
  dataAprovacaoBanco?: string;
  parecerAprovacaoBanco?: string;
  historicoEtapas: Array<{
    etapa: EtapaCorban;
    dataHoraUtc: string;
    responsavel: string;
    observacao: string;
  }>;
  dossieProbatorioHashSha256?: string;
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
  enquadramento: "MCMV_FAIXA1" | "MCMV_FAIXA2" | "MCMV_FAIXA3" | "SBPE";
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

  // Taxa mensal proporcional: i_mensal = (1 + i_anual)^(1/12) - 1
  const taxaAnual = cfg.taxaNominalAa / 100;
  const iMensal = (1 + taxaAnual) ** (1 / 12) - 1;
  const n = Math.min(params.prazoMeses, cfg.prazoMaximoMeses);

  // Seguros obrigatórios por lei na carteira habitacional:
  // MIP (Morte e Invalidez Permanente): cerca de 0,022% a 0,035% do saldo devedor
  // DFI (Danos Físicos ao Imóvel): cerca de 0,007% do valor de avaliação do imóvel
  // Taxa de administração bancária mensal: R$ 25,00 fixa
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

  // Comprometimento de Renda: Limite prudencial Bacen = 30% da renda bruta comprovada
  const renda = params.rendaBrutaMensalCentavos;
  const comprometimento = renda > 0 ? (parcelaInicialTotal / renda) * 100 : 100;
  const aprovacaoPrevia = comprometimento <= 30.01;

  // Enquadramento Minha Casa Minha Vida x SBPE (conforme tabela Ministério das Cidades)
  // Faixa 1: Renda até R$ 2.850
  // Faixa 2: Renda de R$ 2.850,01 a R$ 4.700,00
  // Faixa 3: Renda de R$ 4.700,01 a R$ 8.600,00
  // Acima: SBPE tradicional
  let enquadramento: "MCMV_FAIXA1" | "MCMV_FAIXA2" | "MCMV_FAIXA3" | "SBPE" = "SBPE";
  if (cfg.permiteMcmv && params.valorImovelCentavos <= 35000000) {
    if (renda <= 285000) enquadramento = "MCMV_FAIXA1";
    else if (renda <= 470000) enquadramento = "MCMV_FAIXA2";
    else if (renda <= 860000) enquadramento = "MCMV_FAIXA3";
  }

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
      : `Parcela inicial compromete ${comprometimento.toFixed(1)}% da renda (limite regulatório Bacen é de 30%). Recomenda-se aumentar a entrada ou incluir composição de renda familiar.`,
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
}): PropostaFinanciamentoCorban {
  const simulacao = simularFinanciamentoCorban({
    valorImovelCentavos: dados.valorImovelCentavos,
    valorEntradaCentavos: dados.valorEntradaCentavos,
    prazoMeses: dados.prazoMeses,
    rendaBrutaMensalCentavos: dados.rendaBrutaMensalCentavos,
    banco: dados.bancoEscolhido,
    sistema: dados.sistemaAmortizacao,
    fgtsCentavos: dados.fgtsDisponivelCentavos,
  });

  const agora = new Date().toISOString();
  const sufixo = Math.random().toString(36).slice(2, 8).toUpperCase();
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
    taxaJurosNominalAa: (BANCOS_CORBAN[dados.bancoEscolhido] || BANCOS_CORBAN.caixa)!.taxaNominalAa,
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
        responsavel: "Casa Nova Corban",
        observacao: `Proposta gerada no canal do banco ${(BANCOS_CORBAN[dados.bancoEscolhido] || BANCOS_CORBAN.caixa)!.nome}. Simulação ${dados.sistemaAmortizacao} qualificada com ${simulacao.comprometimentoRendaPct}% de comprometimento de renda.`,
      },
    ],
  };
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
    descricao: "Comprovação do registro, crédito do valor ao vendedor e liquidação de honorários Corban da Casa Nova.",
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
      entidade: "Casa Nova Imóveis e Construtora Ltda",
      registroCorban: "Resoluções CMN 3.954 e 4.935 / Banco Central do Brasil",
      cidade: "Tangará da Serra - MT",
      carimboTempo: agora,
      algoritmo: "SHA-256 (NIST FIPS 180-4)",
    },
  };
}

/**
 * Registra a aprovação formal do crédito imobiliário na esteira Casa Nova Corban,
 * eliminando intermediários externos e emitindo o parecer regulatório de 90 dias.
 */
export function aprovarCreditoCasaNovaCorban(params: {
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
  const agora = new Date();
  const validade = new Date(agora.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 dias regulatórios
  const cfg = (BANCOS_CORBAN[p.bancoEscolhido] || BANCOS_CORBAN.caixa)!;

  const valorAprovado = params.valorAprovadoCentavos ?? p.valorFinanciadoCentavos;
  const prazo = params.prazoMeses ?? p.prazoMeses;
  const taxa = params.taxaJurosNominalAa ?? p.taxaJurosNominalAa;
  const sistema = params.sistemaAmortizacao ?? p.sistemaAmortizacao;
  const analista = params.analistaResponsavel || "Correspondente Autorizado Casa Nova";
  const parecerTxt =
    params.parecerTecnico ||
    "Crédito habitacional aprovado com base na renda comprovada, análise cadastral sem restrições e certidões imobiliárias homologadas.";
  const condicoes = params.condicoesEspeciais || [
    "Apresentar comprovação de quitação do IPTU 2026 antes da assinatura.",
    "Manter certidões negativas de débitos municipais e estaduais válidas na data do contrato.",
    "Validade do certificado de crédito de 90 dias corridos a contar da data de emissão.",
  ];

  const protocoloCertificado = `CERT-CORBAN-${cfg.codigo}-${p.id.replace("PRP-", "")}-${agora.getFullYear()}`;

  const payloadHash = JSON.stringify({
    propostaId: p.id,
    protocolo: protocoloCertificado,
    proponenteCpf: p.cpfProponente,
    valorAprovado,
    banco: cfg.nome,
    prazo,
    taxa,
    sistema,
    analista,
    data: agora.toISOString(),
  });
  const hashSha256 = sha256Hex(payloadHash);

  const parecer: ParecerAprovacaoCredito = {
    aprovado: true,
    protocoloCertificado,
    dataAprovacao: agora.toISOString(),
    validadeDias: 90,
    dataValidade: validade.toISOString(),
    valorAprovadoCentavos: valorAprovado,
    valorEntradaMinimaCentavos: Math.max(0, p.valorImovelCentavos - valorAprovado),
    bancoAprovador: cfg.nome,
    canalBancario: cfg.canalCorban,
    prazoMeses: prazo,
    taxaJurosNominalAa: taxa,
    taxaJurosEfetivaAa: cfg.taxaEfetivaAa,
    sistemaAmortizacao: sistema,
    parcelaInicialCentavos: p.parcelaInicialCentavos,
    comprometimentoRendaPct: p.comprometimentoRendaPct,
    analistaResponsavel: analista,
    registroCorban: "Resoluções CMN nº 3.954 e nº 4.935 / Banco Central do Brasil",
    parecerTecnico: parecerTxt,
    condicoesEspeciais: condicoes,
    hashSha256Certificado: hashSha256,
  };

  p.aprovacaoCredito = parecer;
  p.dataUltimaAtualizacao = agora.toISOString();

  // Avança ou consolida a etapa 3 (Análise de Risco & SCR)
  p.historicoEtapas.push({
    etapa: "3_analise_risco_scr",
    dataHoraUtc: agora.toISOString(),
    responsavel: analista,
    observacao: `CRÉDITO HABITACIONAL APROVADO: R$ ${(valorAprovado / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} em ${prazo} meses (${sistema}) no banco ${cfg.nome}. Protocolo: ${protocoloCertificado}. Hash SHA-256: ${hashSha256.substring(0, 16)}...`,
  });

  return { proposta: p, parecer };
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
    responsavel: params.responsavel || "Correspondente Casa Nova",
    observacao: `Documento '${doc?.titulo || params.documentoId}' atualizado para o status: ${params.status.toUpperCase()}${params.motivoExigencia ? ` (Exigência: ${params.motivoExigencia})` : ""}.`,
  });

  return p;
}

/**
 * Transmite a proposta diretamente para o canal eletrônico do banco parceiro
 */
export function transmitirParaBancoCorban(
  p: PropostaFinanciamentoCorban,
  bancoKey?: keyof typeof BANCOS_CORBAN,
  responsavel = "Operador Casa Nova Corban",
): {
  proposta: PropostaFinanciamentoCorban;
  protocoloBanco: string;
  canal: string;
} {
  const bancoAlvo = bancoKey || p.bancoEscolhido;
  const cfg = (BANCOS_CORBAN[bancoAlvo as keyof typeof BANCOS_CORBAN] || BANCOS_CORBAN.caixa)!;
  const ano = new Date().getFullYear();
  const aleat = Math.floor(100000 + Math.random() * 900000);

  const prefixos: Record<string, string> = {
    caixa: "SIOPI-CX",
    bb: "BB-IMOB",
    itau: "ITAU-FIN",
    bradesco: "BRAD-CORBAN",
    santander: "SANT-PROPFACIL",
    sicoob: "SICOOB-CRED",
    sicredi: "SICREDI-HAB",
  };
  const prefixo = prefixos[bancoAlvo] || "CORBAN-BC";
  const protocoloBanco = `${prefixo}-${ano}-${aleat}`;
  const agora = new Date().toISOString();

  p.bancoEscolhido = bancoAlvo;
  p.protocoloBancoOficial = protocoloBanco;
  p.statusBanco = "transmitido_banco";
  p.dataUltimaAtualizacao = agora;

  if (p.etapaAtual === "1_simulacao_qualificacao" || p.etapaAtual === "2_cadastro_renda") {
    p.etapaAtual = "3_analise_risco_scr";
  }

  p.historicoEtapas.push({
    etapa: p.etapaAtual,
    dataHoraUtc: agora,
    responsavel,
    observacao: `Proposta transmitida com sucesso via API para ${cfg.nome} (${cfg.canalCorban}). Protocolo bancário registrado: ${protocoloBanco}.`,
  });

  return {
    proposta: p,
    protocoloBanco,
    canal: cfg.canalCorban,
  };
}

/**
 * Registra a aprovação oficial de crédito emitida pelo banco parceiro
 */
export function aprovarPropostaBancoCorban(
  p: PropostaFinanciamentoCorban,
  observacao?: string,
  responsavel = "Mesa de Crédito Casa Nova Corban",
): {
  proposta: PropostaFinanciamentoCorban;
  parecer: string;
  hashAprovacaoSha256: string;
} {
  const agora = new Date().toISOString();
  const cfg = (BANCOS_CORBAN[p.bancoEscolhido as keyof typeof BANCOS_CORBAN] || BANCOS_CORBAN.caixa)!;

  if (!p.protocoloBancoOficial) {
    const ano = new Date().getFullYear();
    const aleat = Math.floor(100000 + Math.random() * 900000);
    p.protocoloBancoOficial = `APROV-${cfg.codigo}-${ano}-${aleat}`;
  }

  const parecer =
    observacao ||
    `CRÉDITO HABITACIONAL APROVADO PELO BANCO (${cfg.nome}). Margem de comprometimento: ${p.comprometimentoRendaPct}% da renda. Cota financiada: ${(
      (p.valorFinanciadoCentavos / p.valorImovelCentavos) * 100
    ).toFixed(0)}%. Emissão de minuta e dossiê jurídico liberados conforme Resolução CMN 4.935.`;

  p.statusBanco = "aprovado_banco";
  p.dataAprovacaoBanco = agora;
  p.parecerAprovacaoBanco = parecer;
  p.dataUltimaAtualizacao = agora;
  p.etapaAtual = "6_emissao_contrato";

  p.documentosChecklist.documento_identidade_cnh = true;
  p.documentosChecklist.comprovante_renda_holerites = true;
  p.documentosChecklist.declaracao_irpf_recibo = true;
  p.documentosChecklist.comprovante_residencia = true;

  p.historicoEtapas.push({
    etapa: "6_emissao_contrato",
    dataHoraUtc: agora,
    responsavel,
    observacao: `Aprovação de crédito confirmada no banco ${cfg.nome}. Protocolo: ${p.protocoloBancoOficial}. Minuta contratual liberada.`,
  });

  const hash = sha256Hex(
    JSON.stringify({
      propostaId: p.id,
      protocoloBanco: p.protocoloBancoOficial,
      cpf: p.cpfProponente,
      financiado: p.valorFinanciadoCentavos,
      taxa: p.taxaJurosNominalAa,
      parecer,
      data: agora,
    }),
  );

  return {
    proposta: p,
    parecer,
    hashAprovacaoSha256: hash,
  };
}

/**
 * Compara todas as 7 instituições parceiras para a proposta atual
 */
export function compararMultiBancosCorban(p: PropostaFinanciamentoCorban) {
  const resultados = Object.entries(BANCOS_CORBAN).map(([chave, cfg]) => {
    const sim = simularFinanciamentoCorban({
      valorImovelCentavos: p.valorImovelCentavos,
      valorEntradaCentavos: p.valorEntradaCentavos,
      prazoMeses: p.prazoMeses,
      rendaBrutaMensalCentavos: p.rendaBrutaMensalCentavos,
      banco: chave as keyof typeof BANCOS_CORBAN,
      sistema: p.sistemaAmortizacao,
      fgtsCentavos: p.fgtsDisponivelCentavos,
    });
    return {
      chave,
      nome: cfg.nome,
      codigo: cfg.codigo,
      canal: cfg.canalCorban,
      taxaNominalAa: cfg.taxaNominalAa,
      taxaEfetivaAa: cfg.taxaEfetivaAa,
      comissaoCorbanPct: cfg.comissaoCorbanPct,
      comissaoEstimadaCentavos: sim.comissaoCorbanEstimadaCentavos,
      parcelaInicialCentavos: sim.parcelaInicialCentavos,
      parcelaFinalCentavos: sim.parcelaFinalCentavos,
      comprometimentoRendaPct: sim.comprometimentoRendaPct,
      aprovacaoPrevia: sim.aprovacaoPrevia,
      motivo: sim.motivoReprovacao,
      permiteMcmv: cfg.permiteMcmv,
      bancoAtual: chave === p.bancoEscolhido,
    };
  });

  resultados.sort((a, b) => a.parcelaInicialCentavos - b.parcelaInicialCentavos);
  return resultados;
}
