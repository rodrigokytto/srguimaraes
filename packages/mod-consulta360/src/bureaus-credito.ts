import type {
  ResultadoCndtTrabalhista,
  ResultadoProtestoNacional,
  SaldoCreditosBureau,
} from "./gateway-bureaus-creditos.ts";

export interface ApontamentoPefin {
  credor: string;
  cnpjCredor: string;
  valorCentavos: number;
  dataVencimento: string;
  contrato: string;
  natureza: string;
}

export interface ApontamentoRefin {
  instituicaoFinanceira: string;
  codigoCompe: string;
  valorCentavos: number;
  dataVencimento: string;
  contrato: string;
  tipoOperacao: "CARTAO_CREDITO" | "EMPRESTIMO" | "FINANCIAMENTO" | "CHEQUE_ESPECIAL";
}

export interface SerasaExperianConsulta {
  scoreSerasa: number; // 0 a 1000
  faixaRisco: "MUITO_BAIXO" | "BAIXO" | "MEDIO" | "ALTO";
  probabilidadeInadimplenciaPercentual: number;
  pefin: {
    totalOcorrencias: number;
    valorTotalCentavos: number;
    apontamentos: ApontamentoPefin[];
  };
  refin: {
    totalOcorrencias: number;
    valorTotalCentavos: number;
    apontamentos: ApontamentoRefin[];
  };
  ccfChequesSemFundo: {
    totalCheques: number;
    ultimoChequeData?: string;
    bancoOrigem?: string;
  };
  falenciasAcoesJudiciais: {
    totalAcoes: number;
    acoesDescricao: string[];
  };
  cadastroPositivoSerasa: {
    status: "ATIVO" | "SUSPENSO" | "INEXISTENTE";
    indicePontualidadePercentual: number;
    compromissoMensalCentavos: number;
    tempoRelacionamentoMeses: number;
    contasMonitoradas: {
      energiaTelecom: "PONTUAL" | "ATRASO" | "SEM_REGISTRO";
      bancarioCartoes: "PONTUAL" | "ATRASO" | "SEM_REGISTRO";
      consorcioFinanciamento: "PONTUAL" | "ATRASO" | "SEM_REGISTRO";
    };
  };
  consultasRecentes30Dias: number;
}

export interface SpcBrasilConsulta {
  scoreSpc: number; // 0 a 1000
  totalInadimplenciasComercio: number;
  valorTotalInadimplenciasCentavos: number;
  ocorrenciasLojistas: Array<{
    associado: string;
    cidadeUf: string;
    valorCentavos: number;
    dataInclusao: string;
  }>;
  consultasUltimos90Dias: number;
}

export interface BoaVistaScpcConsulta {
  scoreBoaVista: number; // 0 a 1000
  registrosDebito: number;
  valorTotalDebitosCentavos: number;
  protestosCartoriosTotal: number;
  consultasUltimos30Dias: number;
}

export interface QuodConsulta {
  scoreQuod: number; // 0 a 1000
  indiceComprometimentoRendaPercentual: number;
  pontualidadeOperacoesBancariasPercentual: number;
  totalOperacoesAtivasSfn: number;
  limitesCreditoTomadosCentavos: number;
  limitesCreditoDisponiveisCentavos: number;
  bancosParticipantes: string[];
}

export interface DossieBureausCredito {
  documentoConsultado: string;
  tipoPessoa: "PF" | "PJ";
  consultadoEm: string;
  serasaExperian: SerasaExperianConsulta;
  spcBrasil: SpcBrasilConsulta;
  boaVistaScpc: BoaVistaScpcConsulta;
  quod: QuodConsulta;
  protestosNacionaisIeptb: ResultadoProtestoNacional;
  cndtTrabalhistaTst: ResultadoCndtTrabalhista;
  gatewayCreditos: SaldoCreditosBureau;
  resumoConsolidado: {
    scoreMedioMercado: number;
    faixaMercadoConsolidada: "EXCELENTE" | "BOM" | "REGULAR" | "RESTRITIVO";
    totalDividasNegativadasCentavos: number;
    totalApontamentosNegativos: number;
    cadastroPositivoAtivoEmTodos: boolean;
    classificacaoRiscoGeral: "ADIMPLENTE_TOTAL" | "BAIXO_RISCO" | "RISCO_MODERADO" | "ALTO_RISCO_RESTRICOES";
    parecerBureauMesaCredito: string;
  };
}

/**
 * Bureaus somente podem retornar dados obtidos do produto contratado.
 * A versão anterior fabricava scores, ausência de dívidas e cadastro positivo.
 * Até homologar os produtos oficiais, o dossiê não inclui um relatório de bureau.
 */
export class ConectorBureausCredito {
  async consultarBureaus(
    _documentoLimpo: string,
    _tipoPessoa: "PF" | "PJ" = "PF",
    _nome?: string,
  ): Promise<DossieBureausCredito | undefined> {
    return undefined;
  }
}
