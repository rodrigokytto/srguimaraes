import type { CupomLoja } from "../../../api/src/erp-loja-operacao-modelo.ts";

export interface MetricasCupons {
  total: number;
  ativos: number;
  pausados: number;
  totalEconomizadoCentavos: number;
  totalVendasGeradasCentavos: number;
}

export function calcularMetricasCupons(cupons: CupomLoja[]): MetricasCupons {
  let ativos = 0;
  let pausados = 0;
  let totalEconomizadoCentavos = 0;
  let totalVendasGeradasCentavos = 0;

  for (const c of cupons) {
    if (c.status === "ativo") ativos++;
    if (c.status === "pausado") pausados++;
    totalEconomizadoCentavos += c.totalEconomizadoCentavos || 0;
    totalVendasGeradasCentavos += c.totalVendasGeradasCentavos || 0;
  }

  return {
    total: cupons.length,
    ativos,
    pausados,
    totalEconomizadoCentavos,
    totalVendasGeradasCentavos,
  };
}

export function gerarCsvCupons(cupons: CupomLoja[]): string {
  const cabecalho = [
    "Código",
    "Título",
    "Tipo Desconto",
    "Valor Desconto",
    "Pedido Mínimo (R$)",
    "Teto Desconto (R$)",
    "Início",
    "Fim",
    "Status",
    "Usos Atuais",
    "Economizado (R$)",
    "Vendas Geradas (R$)",
    "Bairros Restritos",
  ];

  const linhas = cupons.map((c) => [
    `"${(c.codigo || "").replace(/"/g, '""')}"`,
    `"${(c.titulo || "").replace(/"/g, '""')}"`,
    c.tipoDesconto,
    c.tipoDesconto === "porcentagem" ? `${c.valorDesconto}%` : (c.valorDesconto / 100).toFixed(2).replace(".", ","),
    (c.regras.valorMinimoPedidoCentavos / 100).toFixed(2).replace(".", ","),
    c.regras.valorMaximoDescontoCentavos !== null
      ? (c.regras.valorMaximoDescontoCentavos / 100).toFixed(2).replace(".", ",")
      : "Sem teto",
    c.regras.dataInicioIso || "",
    c.regras.dataFimIso || "",
    c.status,
    c.usosAtuais,
    (c.totalEconomizadoCentavos / 100).toFixed(2).replace(".", ","),
    (c.totalVendasGeradasCentavos / 100).toFixed(2).replace(".", ","),
    `"${(c.regras.bairrosPermitidos || []).join(", ").replace(/"/g, '""')}"`,
  ]);

  return `\uFEFF${cabecalho.join(";")}\n${linhas.map((l) => l.join(";")).join("\n")}`;
}

export interface ResultadoAvaliacaoCupom {
  valido: boolean;
  motivo?: string;
  descontoCentavos: number;
}

export function avaliarRegraCupomRapida(
  cupom: CupomLoja,
  valorPedidoCentavos: number,
  bairro?: string,
): ResultadoAvaliacaoCupom {
  if (cupom.status !== "ativo") {
    return {
      valido: false,
      motivo: `Cupom está ${cupom.status === "pausado" ? "pausado" : "em rascunho"}.`,
      descontoCentavos: 0,
    };
  }

  if (valorPedidoCentavos < cupom.regras.valorMinimoPedidoCentavos) {
    const minFormatado = (cupom.regras.valorMinimoPedidoCentavos / 100).toFixed(2).replace(".", ",");
    return { valido: false, motivo: `Valor mínimo do pedido é R$ ${minFormatado}.`, descontoCentavos: 0 };
  }

  if (cupom.regras.bairrosPermitidos.length > 0) {
    if (!bairro) {
      return { valido: false, motivo: "Cupom restrito a bairros específicos. Informe o bairro.", descontoCentavos: 0 };
    }
    const bairroLimpo = bairro.trim().toLowerCase();
    const permitido = cupom.regras.bairrosPermitidos.some((b) => b.trim().toLowerCase() === bairroLimpo);
    if (!permitido) {
      return { valido: false, motivo: `Bairro "${bairro}" não é atendido por este cupom.`, descontoCentavos: 0 };
    }
  }

  let desconto = 0;
  if (cupom.tipoDesconto === "porcentagem") {
    desconto = Math.round((valorPedidoCentavos * cupom.valorDesconto) / 100);
    if (cupom.regras.valorMaximoDescontoCentavos !== null && desconto > cupom.regras.valorMaximoDescontoCentavos) {
      desconto = cupom.regras.valorMaximoDescontoCentavos;
    }
  } else if (cupom.tipoDesconto === "valor_fixo") {
    desconto = Math.min(valorPedidoCentavos, cupom.valorDesconto);
  } else if (cupom.tipoDesconto === "frete_gratis") {
    desconto = 0; // Desconto incide no frete
  }

  return { valido: true, descontoCentavos: desconto };
}
