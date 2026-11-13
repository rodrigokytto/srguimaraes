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

export const BANCOS_CORBAN: Record<string, BancoCorbanConfig> = {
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
