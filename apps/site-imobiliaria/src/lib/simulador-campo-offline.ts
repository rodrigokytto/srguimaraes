/**
 * Biblioteca de Cálculos e Simulações Offline para Corretor e Gestor de Campo
 * Guimarães Construtora - Tangará da Serra / MT
 * Suporta Tabela SAC, Tabela PRICE, Garantias Locatícias e Validações de Campo
 */

export interface ParametrosFinanciamento {
  valorImovel: number;
  valorEntrada: number;
  prazoMeses: number;
  taxaJurosAnual: number; // Ex: 9.99 (% ao ano)
}

export interface ResultadoSimulacaoSAC {
  valorFinanciado: number;
  amortizacaoMensal: number;
  primeiraParcela: number;
  ultimaParcela: number;
  totalJuros: number;
  totalPago: number;
  rendaMinimaRecomendada: number;
}

export interface ResultadoSimulacaoPRICE {
  valorFinanciado: number;
  parcelaFixa: number;
  totalJuros: number;
  totalPago: number;
  rendaMinimaRecomendada: number;
}

export interface ResultadoSimulacaoCompleta {
  sac: ResultadoSimulacaoSAC;
  price: ResultadoSimulacaoPRICE;
  economiaSAC: number; // Diferença de juros entre PRICE e SAC
  percentualEntrada: number;
}

export interface ParametrosLocacao {
  valorAluguel: number;
  taxaAdministracaoPercentual?: number; // Padrão 8% a 10%
  taxaSeguroFiancaMensalPercentual?: number; // Padrão 10%
}

export interface ResultadoLocacao {
  valorAluguel: number;
  caucaoDinheiro3x: number; // Art. 38 da Lei 8.245/91 (máximo 3 aluguéis)
  seguroFiancaMensal: number;
  taxaAdministracaoValor: number;
  repasseLiquidoProprietario: number;
}

export interface RegistroCheckinGps {
  corretorId: string;
  imovelCodigo: string;
  latitude: number;
  longitude: number;
  precisaoMetros: number;
  timestamp: string;
  distanciaMetrosImovel?: number;
}

/**
 * Converte taxa de juros anual para taxa mensal equivalente (juros compostos)
 * i_mensal = (1 + i_anual)^(1/12) - 1
 */
export function converterTaxaAnualParaMensal(taxaAnualPercentual: number): number {
  if (taxaAnualPercentual <= 0) return 0;
  const taxaAnualDecimal = taxaAnualPercentual / 100;
  return (1 + taxaAnualDecimal) ** (1 / 12) - 1;
}

/**
 * Calcula simulação pelo Sistema de Amortização Constante (SAC)
 */
export function calcularSimulacaoSAC(params: ParametrosFinanciamento): ResultadoSimulacaoSAC {
  const { valorImovel, valorEntrada, prazoMeses, taxaJurosAnual } = params;
  const valorFinanciado = Math.max(0, valorImovel - valorEntrada);

  if (valorFinanciado === 0 || prazoMeses <= 0) {
    return {
      valorFinanciado: 0,
      amortizacaoMensal: 0,
      primeiraParcela: 0,
      ultimaParcela: 0,
      totalJuros: 0,
      totalPago: 0,
      rendaMinimaRecomendada: 0,
    };
  }

  const taxaMensal = converterTaxaAnualParaMensal(taxaJurosAnual);
  const amortizacaoMensal = valorFinanciado / prazoMeses;

  // No SAC:
  // Juros no mês 1 = valorFinanciado * taxaMensal
  // Parcela 1 = amortizacaoMensal + Juros_1
  const jurosMes1 = valorFinanciado * taxaMensal;
  const primeiraParcela = amortizacaoMensal + jurosMes1;

  // Juros no último mês = amortizacaoMensal * taxaMensal
  // Parcela N = amortizacaoMensal + Juros_N
  const jurosMesN = amortizacaoMensal * taxaMensal;
  const ultimaParcela = amortizacaoMensal + jurosMesN;

  // Soma dos juros da PA decrescente:
  // Total Juros = prazoMeses * (jurosMes1 + jurosMesN) / 2
  const totalJuros = (prazoMeses * (jurosMes1 + jurosMesN)) / 2;
  const totalPago = valorFinanciado + totalJuros;

  // Pela regra de prudência bancária (Caixa/Bancos), comprometimento máximo de 30% da renda na 1ª parcela
  const rendaMinimaRecomendada = primeiraParcela / 0.3;

  return {
    valorFinanciado: Math.round(valorFinanciado * 100) / 100,
    amortizacaoMensal: Math.round(amortizacaoMensal * 100) / 100,
    primeiraParcela: Math.round(primeiraParcela * 100) / 100,
    ultimaParcela: Math.round(ultimaParcela * 100) / 100,
    totalJuros: Math.round(totalJuros * 100) / 100,
    totalPago: Math.round(totalPago * 100) / 100,
    rendaMinimaRecomendada: Math.round(rendaMinimaRecomendada * 100) / 100,
  };
}

/**
 * Calcula simulação pela Tabela PRICE (Prestações Fixas)
 */
export function calcularSimulacaoPRICE(params: ParametrosFinanciamento): ResultadoSimulacaoPRICE {
  const { valorImovel, valorEntrada, prazoMeses, taxaJurosAnual } = params;
  const valorFinanciado = Math.max(0, valorImovel - valorEntrada);

  if (valorFinanciado === 0 || prazoMeses <= 0) {
    return {
      valorFinanciado: 0,
      parcelaFixa: 0,
      totalJuros: 0,
      totalPago: 0,
      rendaMinimaRecomendada: 0,
    };
  }

  const taxaMensal = converterTaxaAnualParaMensal(taxaJurosAnual);

  // Fórmula PRICE: P = VF * [i * (1+i)^n] / [(1+i)^n - 1]
  const fator = (1 + taxaMensal) ** prazoMeses;
  const parcelaFixaCalculada = (valorFinanciado * (taxaMensal * fator)) / (fator - 1);
  const parcelaFixa = Math.round(parcelaFixaCalculada * 100) / 100;
  const totalPago = Math.round(parcelaFixa * prazoMeses * 100) / 100;
  const totalJuros = totalPago - valorFinanciado;
  const rendaMinimaRecomendada = parcelaFixa / 0.3;

  return {
    valorFinanciado: Math.round(valorFinanciado * 100) / 100,
    parcelaFixa,
    totalJuros: Math.round(totalJuros * 100) / 100,
    totalPago,
    rendaMinimaRecomendada: Math.round(rendaMinimaRecomendada * 100) / 100,
  };
}

/**
 * Simulação comparativa completa entre SAC e PRICE
 */
export function calcularSimulacaoComparativa(params: ParametrosFinanciamento): ResultadoSimulacaoCompleta {
  const sac = calcularSimulacaoSAC(params);
  const price = calcularSimulacaoPRICE(params);
  const economiaSAC = Math.round((price.totalJuros - sac.totalJuros) * 100) / 100;
  const percentualEntrada = params.valorImovel > 0 ? (params.valorEntrada / params.valorImovel) * 100 : 0;

  return {
    sac,
    price,
    economiaSAC,
    percentualEntrada: Math.round(percentualEntrada * 10) / 10,
  };
}

/**
 * Cálculos para Garantias Locatícias e Repasse da Locação
 */
export function calcularParametrosLocacao(params: ParametrosLocacao): ResultadoLocacao {
  const valorAluguel = Math.max(0, params.valorAluguel);
  const taxaAdminPct = params.taxaAdministracaoPercentual ?? 10;
  const taxaFiancaPct = params.taxaSeguroFiancaMensalPercentual ?? 10;

  // Caução em dinheiro máxima de 3 meses conforme art. 38 § 2º da Lei do Inquilinato (Lei 8.245/91)
  const caucaoDinheiro3x = valorAluguel * 3;
  const seguroFiancaMensal = (valorAluguel * taxaFiancaPct) / 100;
  const taxaAdministracaoValor = (valorAluguel * taxaAdminPct) / 100;
  const repasseLiquidoProprietario = valorAluguel - taxaAdministracaoValor;

  return {
    valorAluguel,
    caucaoDinheiro3x: Math.round(caucaoDinheiro3x * 100) / 100,
    seguroFiancaMensal: Math.round(seguroFiancaMensal * 100) / 100,
    taxaAdministracaoValor: Math.round(taxaAdministracaoValor * 100) / 100,
    repasseLiquidoProprietario: Math.round(repasseLiquidoProprietario * 100) / 100,
  };
}

/**
 * Calcula a distância em metros entre duas coordenadas geográficas usando fórmula de Haversine
 */
export function calcularDistanciaMetros(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Raio da Terra em metros
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Validação de dados de captação de campo antes de salvar
 */
export function validarCaptacaoCampo(dados: {
  tipoImovel?: string;
  bairro?: string;
  valorVenda?: number;
  proprietarioNome?: string;
  proprietarioTelefone?: string;
  areaTerreno?: number;
}): { valido: boolean; erros: string[] } {
  const erros: string[] = [];

  if (!dados.tipoImovel || dados.tipoImovel.trim() === "") {
    erros.push("Tipo de imóvel é obrigatório.");
  }
  if (!dados.bairro || dados.bairro.trim() === "") {
    erros.push("Bairro em Tangará da Serra é obrigatório.");
  }
  if (!dados.valorVenda || dados.valorVenda <= 0) {
    erros.push("Valor pretendido deve ser maior que zero.");
  }
  if (!dados.proprietarioNome || dados.proprietarioNome.trim().length < 3) {
    erros.push("Nome do proprietário deve ter no mínimo 3 caracteres.");
  }
  if (!dados.proprietarioTelefone || dados.proprietarioTelefone.replace(/\D/g, "").length < 10) {
    erros.push("Telefone do proprietário deve conter DDD e número válido.");
  }

  return {
    valido: erros.length === 0,
    erros,
  };
}
