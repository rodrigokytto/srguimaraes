export type ModalidadePagamentoTef = "debito" | "credito_avista" | "credito_parcelado" | "pix";

export interface RegraAdquirente {
  id: string;
  nome: string;
  taxaDebitoPadrao: number;
  taxaCreditoAvistaPadrao: number;
  taxaCreditoParceladoBase: number;
  taxaParcelaAdicional: number;
  taxaPix: number;
  prazoDebito: string;
  prazoCreditoAvista: string;
  prazoCreditoParcelado: string;
  prazoPix: string;
}

export const REGRA_PADRAO_INFINITEPAY: RegraAdquirente = {
  id: "infinitepay",
  nome: "InfinitePay (CloudWalk)",
  taxaDebitoPadrao: 1.19,
  taxaCreditoAvistaPadrao: 2.49,
  taxaCreditoParceladoBase: 3.49,
  taxaParcelaAdicional: 0.4,
  taxaPix: 0.0,
  prazoDebito: "D+1",
  prazoCreditoAvista: "D+1",
  prazoCreditoParcelado: "D+1",
  prazoPix: "D+0",
};

export const ADQUIRENTES_SUPORTADOS: Record<string, RegraAdquirente> = {
  infinitepay: REGRA_PADRAO_INFINITEPAY,
  stone: {
    id: "stone",
    nome: "Stone / Ton",
    taxaDebitoPadrao: 1.25,
    taxaCreditoAvistaPadrao: 2.65,
    taxaCreditoParceladoBase: 3.75,
    taxaParcelaAdicional: 0.45,
    taxaPix: 0.0,
    prazoDebito: "D+1",
    prazoCreditoAvista: "D+30",
    prazoCreditoParcelado: "D+30",
    prazoPix: "D+0",
  },
  pagbank: {
    id: "pagbank",
    nome: "PagBank / PagSeguro",
    taxaDebitoPadrao: 1.39,
    taxaCreditoAvistaPadrao: 2.89,
    taxaCreditoParceladoBase: 4.1,
    taxaParcelaAdicional: 0.5,
    taxaPix: 0.0,
    prazoDebito: "D+0",
    prazoCreditoAvista: "D+30",
    prazoCreditoParcelado: "D+30",
    prazoPix: "D+0",
  },
  cielo: {
    id: "cielo",
    nome: "Cielo",
    taxaDebitoPadrao: 1.45,
    taxaCreditoAvistaPadrao: 2.95,
    taxaCreditoParceladoBase: 4.25,
    taxaParcelaAdicional: 0.55,
    taxaPix: 0.49,
    prazoDebito: "D+1",
    prazoCreditoAvista: "D+30",
    prazoCreditoParcelado: "D+30",
    prazoPix: "D+0",
  },
};

export interface CalculoMdrResultado {
  adquirenteId: string;
  modalidade: ModalidadePagamentoTef;
  parcelas: number;
  valorBruto: number;
  taxaPercentual: number;
  valorTaxaMdr: number;
  valorLiquidoReceber: number;
  previsaoLiquidacao: string;
}

export function calcularTaxaMdr(
  adquirenteId: string,
  modalidade: ModalidadePagamentoTef,
  valorBruto: number,
  parcelas = 1,
  taxaCustomizada?: { debito?: number; creditoAvista?: number },
): CalculoMdrResultado {
  const adq: RegraAdquirente = ADQUIRENTES_SUPORTADOS[adquirenteId] ?? REGRA_PADRAO_INFINITEPAY;
  let taxa = 0;
  let prazo = "D+1";

  if (modalidade === "pix") {
    taxa = adq.taxaPix;
    prazo = adq.prazoPix;
  } else if (modalidade === "debito") {
    taxa = taxaCustomizada?.debito ?? adq.taxaDebitoPadrao;
    prazo = adq.prazoDebito;
  } else if (modalidade === "credito_avista" || parcelas <= 1) {
    taxa = taxaCustomizada?.creditoAvista ?? adq.taxaCreditoAvistaPadrao;
    prazo = adq.prazoCreditoAvista;
  } else {
    // Crédito parcelado
    const n = Math.min(12, Math.max(2, parcelas));
    taxa = adq.taxaCreditoParceladoBase + (n - 2) * adq.taxaParcelaAdicional;
    prazo = adq.prazoCreditoParcelado;
  }

  const taxaPercentual = Math.round(taxa * 100) / 100;
  const valorTaxaMdr = Math.round(((valorBruto * taxaPercentual) / 100) * 100) / 100;
  const valorLiquidoReceber = Math.round((valorBruto - valorTaxaMdr) * 100) / 100;

  return {
    adquirenteId: adq.id,
    modalidade,
    parcelas,
    valorBruto,
    taxaPercentual,
    valorTaxaMdr,
    valorLiquidoReceber,
    previsaoLiquidacao: prazo,
  };
}
