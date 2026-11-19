import type { FreteLoja } from "../../../api/src/erp-loja-operacao-modelo.ts";

/** Aceita moeda pt-BR e decimal com ponto; nunca presume zero para campo vazio/inválido. */
export function moedaParaCentavos(valor: string): number | null {
  const texto = valor
    .trim()
    .replace(/^R\$\s*/, "")
    .replace(/\s/g, "");
  if (!texto) return null;
  let normalizado: string;
  if (texto.includes(",")) {
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{0,2}$/.test(texto)) return null;
    normalizado = texto.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+(?:\.\d{0,2})?$/.test(texto)) {
    normalizado = texto;
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(texto)) {
    normalizado = texto.replace(/\./g, "");
  } else {
    return null;
  }
  const centavos = Math.round(Number(normalizado) * 100);
  return Number.isSafeInteger(centavos) && centavos >= 0 ? centavos : null;
}

export function moedaParaEdicao(centavos: number | null): string {
  return centavos === null ? "" : (centavos / 100).toFixed(2).replace(".", ",");
}

export interface MetricasFretes {
  total: number;
  ativos: number;
  comTarifa: number;
  aConfigurar: number;
}

export function calcularMetricasFretes(fretes: FreteLoja[]): MetricasFretes {
  let ativos = 0;
  let comTarifa = 0;
  let aConfigurar = 0;

  for (const f of fretes) {
    if (f.status === "ativo") ativos++;
    const configurado = f.tipoCalculo === "sob_consulta" || f.valorFixoCentavos !== null || f.valorKmCentavos !== null;
    if (configurado) {
      comTarifa++;
    } else {
      aConfigurar++;
    }
  }

  return {
    total: fretes.length,
    ativos,
    comTarifa,
    aConfigurar,
  };
}

export function gerarCsvFretes(fretes: FreteLoja[]): string {
  const cabecalho = [
    "Código",
    "Nome",
    "Região",
    "Município",
    "Bairros / Localidades",
    "Modalidade",
    "Tipo Cálculo",
    "Valor Fixo (R$)",
    "Valor Km (R$)",
    "Prazo Min (Horas)",
    "Prazo Max (Horas)",
    "Veículo",
    "Prioridade",
    "Status",
    "Início Vigência",
    "Fim Vigência",
  ];

  const linhas = fretes.map((f) => [
    `"${(f.codigo || "").replace(/"/g, '""')}"`,
    `"${(f.nome || "").replace(/"/g, '""')}"`,
    f.regiao,
    `"${(f.municipio || "").replace(/"/g, '""')}"`,
    `"${[...(f.bairros || []), ...(f.localidades || [])].join(", ").replace(/"/g, '""')}"`,
    f.modalidade,
    f.tipoCalculo,
    f.valorFixoCentavos !== null ? (f.valorFixoCentavos / 100).toFixed(2).replace(".", ",") : "A configurar",
    f.valorKmCentavos !== null ? (f.valorKmCentavos / 100).toFixed(2).replace(".", ",") : "A configurar",
    f.prazoMinHoras !== null ? String(f.prazoMinHoras) : "",
    f.prazoMaxHoras !== null ? String(f.prazoMaxHoras) : "",
    `"${(f.veiculo || "").replace(/"/g, '""')}"`,
    String(f.prioridade),
    f.status,
    f.inicioVigencia || "",
    f.fimVigencia || "",
  ]);

  return `\uFEFF${cabecalho.join(";")}\n${linhas.map((l) => l.join(";")).join("\n")}`;
}

export interface ResultadoSimulacaoFreteRapida {
  encontrado: boolean;
  faixa?: FreteLoja;
  tarifaFormatada?: string;
  motivo?: string;
}

export function simularFreteRapido(fretes: FreteLoja[], bairroOuLocalidade: string): ResultadoSimulacaoFreteRapida {
  const busca = bairroOuLocalidade.trim().toLowerCase();
  if (!busca) {
    return { encontrado: false, motivo: "Informe o bairro ou localidade." };
  }

  // Filtrar faixas ativas que cobrem o bairro ou localidade
  const candidatas = fretes.filter((f) => {
    if (f.status !== "ativo") return false;
    const matchBairro = (f.bairros || []).some((b: string) => b.trim().toLowerCase() === busca);
    const matchLocalidade = (f.localidades || []).some((l: string) => l.trim().toLowerCase() === busca);
    return matchBairro || matchLocalidade;
  });

  if (candidatas.length === 0) {
    return {
      encontrado: false,
      motivo: `Nenhuma faixa de frete ativa encontrada para "${bairroOuLocalidade}".`,
    };
  }

  // Selecionar de maior prioridade
  candidatas.sort((a, b) => b.prioridade - a.prioridade);
  const escolhida = candidatas[0];
  if (!escolhida) {
    return { encontrado: false, motivo: "Faixa não identificada." };
  }

  if (
    escolhida.tipoCalculo === "sob_consulta" ||
    (escolhida.valorFixoCentavos === null && escolhida.valorKmCentavos === null)
  ) {
    return {
      encontrado: true,
      faixa: escolhida,
      tarifaFormatada: "Sob consulta (tarifa a configurar)",
    };
  }

  let tarifa = "";
  if (escolhida.tipoCalculo === "fixo" && escolhida.valorFixoCentavos !== null) {
    tarifa = `R$ ${(escolhida.valorFixoCentavos / 100).toFixed(2).replace(".", ",")}`;
  } else if (escolhida.tipoCalculo === "por_km" && escolhida.valorKmCentavos !== null) {
    tarifa = `R$ ${(escolhida.valorKmCentavos / 100).toFixed(2).replace(".", ",")}/km`;
  } else if (escolhida.valorFixoCentavos !== null && escolhida.valorKmCentavos !== null) {
    tarifa = `R$ ${(escolhida.valorFixoCentavos / 100).toFixed(2).replace(".", ",")} + R$ ${(escolhida.valorKmCentavos / 100).toFixed(2).replace(".", ",")}/km`;
  } else {
    tarifa = "Tarifa sob consulta";
  }

  const prazoTexto = escolhida.prazoMaxHoras ? ` (até ${escolhida.prazoMaxHoras}h)` : "";

  return {
    encontrado: true,
    faixa: escolhida,
    tarifaFormatada: `${tarifa}${prazoTexto}`,
  };
}
