/**
 * Motor de Decisão e Aprovação Autônoma de Crédito Imobiliário (Crédito Inteligente 360°)
 * Casa Nova Imóveis & Construtora · Correspondente Multibancos Soberano
 *
 * Mapeamento e Normativos Regulatórios:
 * - Resolução CMN nº 3.954/2011 e Resolução CMN nº 4.935/2021 (Contratação 100% Digital)
 * - Resolução CMN nº 5.037/2022 (SCR Bacen e Matriz de Riscos de Crédito)
 * - Lei nº 9.514/1997 (Alienação Fiduciária de Coisa Imóvel e LTV Máximo de 80%)
 * - Sistema de Amortização Constante (SAC) e Tabela Price
 */

import type { PropostaFinanciamentoCorban } from "./corban-esteira.ts";
import { sha256Hex } from "./sha256.ts";

export interface IndicadoresRisco360 {
  scoreGeral: number; // 0 a 1000
  rating: "AAA" | "AA" | "A" | "BBB" | "BB" | "B" | "C";
  decisao: "APROVADO_DIRETO" | "APROVADO_COM_CONDICOES" | "ANALISE_MANUAL_MESA" | "RECUSADO";
  dtiPercentual: number; // Debt-to-income (máx 30% da renda)
  ltvPercentual: number; // Loan-to-value (máx 80% do valor do imóvel)
  capacidadeMaxParcelaCentavos: number;
  pontosFortes: string[];
  pontosAtencao: string[];
}

export interface CertificadoAprovacaoAutonoma {
  numeroCertificado: string;
  dataEmissaoUtc: string;
  validadeDias: number;
  dataValidadeUtc: string;
  proponente: {
    nome: string;
    cpf: string;
    rendaFamiliarBrutaCentavos: number;
  };
  imovelGarantia: {
    titulo: string;
    bairro: string;
    valorAvaliacaoCentavos: number;
  };
  condicoesAprovadas: {
    valorFinanciadoCentavos: number;
    valorEntradaMinimaCentavos: number;
    prazoMeses: number;
    bancoRecomendado: string;
    sistemaAmortizacao: "SAC" | "PRICE";
    taxaJurosEfetivaAa: number;
    primeiraParcelaCentavos: number;
    ultimaParcelaCentavos: number;
    comprometimentoRendaPct: number;
  };
  indicadores: IndicadoresRisco360;
  parecerColegiadoMesa: string;
  qrCodeValidacaoUrl: string;
  hashCriptograficoSha256: string;
}

export class MotorAprovacaoAutonomaCorban {
  /**
   * Avalia a proposta em 360 graus calculando os indicadores DTI, LTV, pontuação preditiva e parecer
   */
  public static analisarProposta(p: PropostaFinanciamentoCorban): IndicadoresRisco360 {
    const renda = Math.max(1, p.rendaBrutaMensalCentavos);
    const valorImovel = Math.max(1, p.valorImovelCentavos);
    const valorFinanciado = p.valorFinanciadoCentavos || Math.max(0, valorImovel - p.valorEntradaCentavos);
    const parcela = p.parcelaInicialCentavos || Math.round((valorFinanciado / Math.max(12, p.prazoMeses)) * 1.5);

    const dti = Number(((parcela / renda) * 100).toFixed(2));
    const ltv = Number(((valorFinanciado / valorImovel) * 100).toFixed(2));

    let score = 750;
    const pontosFortes: string[] = [];
    const pontosAtencao: string[] = [];

    // Avaliação DTI
    if (dti <= 25) {
      score += 120;
      pontosFortes.push(`Excelente margem DTI de ${dti}%, bem abaixo do teto regulatório de 30% do BACEN.`);
    } else if (dti <= 30) {
      score += 40;
      pontosFortes.push(`Comprometimento de renda em ${dti}%, compatível com as regras do SFH Caixa.`);
    } else {
      score -= 150;
      pontosAtencao.push(
        `Comprometimento de renda (${dti}%) excede a margem recomendada de 30%. Necessária composição de renda familiar.`,
      );
    }

    // Avaliação LTV
    if (ltv <= 70) {
      score += 80;
      pontosFortes.push(`Entrada robusta de ${100 - ltv}%, resultando em LTV conservador de ${ltv}%.`);
    } else if (ltv <= 80) {
      score += 30;
      pontosFortes.push(`LTV em ${ltv}%, perfeitamente aderente ao limite do SFH e alienação fiduciária.`);
    } else {
      score -= 90;
      pontosAtencao.push(`LTV de ${ltv}% ultrapassa o limite padrão de 80% do SBPE.`);
    }

    // Avaliação de FGTS
    if (p.fgtsDisponivelCentavos && p.fgtsDisponivelCentavos > 0) {
      score += 40;
      pontosFortes.push(
        `Saldo de FGTS disponível (R$ ${(p.fgtsDisponivelCentavos / 100).toLocaleString("pt-BR")}) apto para abater a entrada.`,
      );
    }

    // Normalizar score entre 300 e 980
    score = Math.max(350, Math.min(960, score));

    let rating: "AAA" | "AA" | "A" | "BBB" | "BB" | "B" | "C" = "A";
    let decisao: "APROVADO_DIRETO" | "APROVADO_COM_CONDICOES" | "ANALISE_MANUAL_MESA" | "RECUSADO" = "APROVADO_DIRETO";

    if (score >= 900) {
      rating = "AAA";
      decisao = "APROVADO_DIRETO";
    } else if (score >= 820) {
      rating = "AA";
      decisao = "APROVADO_DIRETO";
    } else if (score >= 740) {
      rating = "A";
      decisao = "APROVADO_DIRETO";
    } else if (score >= 650) {
      rating = "BBB";
      decisao = "APROVADO_COM_CONDICOES";
    } else if (score >= 550) {
      rating = "BB";
      decisao = "ANALISE_MANUAL_MESA";
    } else {
      rating = "C";
      decisao = "RECUSADO";
    }

    const capacidadeMax = Math.round(renda * 0.3);

    return {
      scoreGeral: score,
      rating,
      decisao,
      dtiPercentual: dti,
      ltvPercentual: ltv,
      capacidadeMaxParcelaCentavos: capacidadeMax,
      pontosFortes,
      pontosAtencao,
    };
  }

  /**
   * Emite o resumo da pré-análise interna (não é aprovação do banco)
   */
  public static emitirCertificado(
    p: PropostaFinanciamentoCorban,
    indicadores: IndicadoresRisco360,
    bancoNome = "Caixa Econômica Federal",
  ): CertificadoAprovacaoAutonoma {
    const agora = new Date();
    const dataValidade = new Date(agora.getTime() + 90 * 86400000); // 90 dias regulatórios
    const ano = agora.getFullYear();

    const dadosCripto = `${p.cpfProponente}_${p.valorFinanciadoCentavos}_${indicadores.scoreGeral}_${agora.toISOString()}`;
    const hashCertificado = sha256Hex(dadosCripto);
    const numeroCert = `CERT-CORBAN-${ano}-${hashCertificado.substring(0, 8).toUpperCase()}`;

    // Até 26/11/2026 o texto dizia "Crédito homologado pela Mesa Soberana" e a rota marcava a proposta como aprovada
    // pelo banco. É uma pré-análise interna com os dados da proposta; a decisão de crédito é do banco.
    const parecer =
      `Pré-análise interna da Casa Nova, feita com os dados da proposta; não é aprovação do banco. Rating ${indicadores.rating}, ` +
      `score ${indicadores.scoreGeral}/1000, DTI de ${indicadores.dtiPercentual}% e LTV de ${indicadores.ltvPercentual}%. ` +
      `A decisão de crédito é do ${bancoNome}.`;

    return {
      numeroCertificado: numeroCert,
      dataEmissaoUtc: agora.toISOString(),
      validadeDias: 90,
      dataValidadeUtc: dataValidade.toISOString(),
      proponente: {
        nome: p.nomeProponente,
        cpf: p.cpfProponente,
        rendaFamiliarBrutaCentavos: p.rendaBrutaMensalCentavos,
      },
      imovelGarantia: {
        titulo: p.tituloImovel || "Imóvel Residencial Selecionado",
        bairro: p.bairroImovel || "Residencial Manancial - Tangará da Serra/MT",
        valorAvaliacaoCentavos: p.valorImovelCentavos,
      },
      condicoesAprovadas: {
        valorFinanciadoCentavos: p.valorFinanciadoCentavos,
        valorEntradaMinimaCentavos: p.valorEntradaCentavos,
        prazoMeses: p.prazoMeses || 360,
        bancoRecomendado: bancoNome,
        sistemaAmortizacao: p.sistemaAmortizacao || "SAC",
        taxaJurosEfetivaAa: p.taxaJurosNominalAa || 9.99,
        primeiraParcelaCentavos: p.parcelaInicialCentavos,
        ultimaParcelaCentavos: p.parcelaFinalCentavos,
        comprometimentoRendaPct: indicadores.dtiPercentual,
      },
      indicadores,
      parecerColegiadoMesa: parecer,
      qrCodeValidacaoUrl: "", // não existe página de validação: o endereço antigo levava a lugar nenhum
      hashCriptograficoSha256: `sha256_${hashCertificado}`,
    };
  }

  /**
   * Executa a análise autônoma de ponta a ponta gerando indicadores 360 e certificado
   */
  public static executarAnaliseAutonoma(params: {
    proposta: PropostaFinanciamentoCorban;
    analistaSoberano?: string;
    bancoNome?: string;
  }) {
    const ind = this.analisarProposta(params.proposta);
    const cert = this.emitirCertificado(params.proposta, ind, params.bancoNome);
    return {
      indicadores: {
        ...ind,
        scoreFinal360: ind.scoreGeral,
        ratingInstitucional: ind.rating,
        decisaoMotor: ind.decisao === "APROVADO_DIRETO" ? "APROVADO_AUTONOMO" : ind.decisao,
      },
      certificado: {
        ...cert,
        hashSha256Certificado: cert.hashCriptograficoSha256,
        qrCodeValidacao: cert.qrCodeValidacaoUrl.replace("/validar/credito", "/validar-credito"),
      },
    };
  }
}
