import type { Oportunidade } from "./tipos.ts";

/**
 * Análise automática de uma oportunidade: números e motivos explicados.
 *
 * IMPORTANTE: desconto sobre a avaliação NÃO é promessa de retorno. A avaliação é do vendedor,
 * o imóvel pode estar ocupado, ter débitos, exigir reforma ou ter restrição na matrícula.
 * A nota só ordena a fila de quem vai analisar; a decisão é sempre humana.
 */
export const AVISO_DESCONTO =
  "Desconto sobre a avaliação da fonte não é promessa de retorno: a avaliação é do vendedor e o imóvel pode ter ocupação, débitos, reforma ou restrições na matrícula. A nota só organiza a fila de análise; a decisão é humana.";

/** Grupo usado para comparar preço do m² com o acervo (mesmos grupos de mod-imobiliaria/mercado.ts). */
export type GrupoMercado = "casas" | "apartamentos" | "terrenos";

/** Referência de preço do m² do bairro, vinda do acervo da imobiliária (serviço declarado). */
export interface ReferenciaMercado {
  medianaM2: number;
  amostra: number;
}

export interface ConsultaMercado {
  uf: string;
  cidade: string;
  bairro: string;
  grupo: GrupoMercado;
}

/**
 * Serviço opcional que a API liga ao acervo da imobiliária (sem ler tabelas de outro módulo).
 * Prepara uma consulta por requisição e devolve a função de busca por bairro.
 * Sem ele, a comparação com o bairro fica de fora e o motivo diz isso.
 */
export type ServicoReferenciaMercado = (
  tenantId: string,
  empresaId: string,
) => Promise<(consulta: ConsultaMercado) => ReferenciaMercado | null>;

export interface Motivo {
  /** Pontos somados (positivos) ou descontados (negativos) da nota. */
  pontos: number;
  texto: string;
}

export interface AnaliseOportunidade {
  descontoPct: number | null;
  /** De onde veio o desconto: calculado (preço × avaliação) ou o informado pela fonte. */
  origemDesconto: "calculado" | "fonte" | null;
  areaBase: number | null;
  tipoArea: "privativa" | "total" | "terreno" | null;
  precoM2: number | null;
  grupo: GrupoMercado | null;
  mercado: (ReferenciaMercado & { diferencaPct: number }) | null;
  nota: number;
  prioridade: "alta" | "media" | "baixa";
  motivos: Motivo[];
  aviso: string;
}

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function grupoDoTipo(tipo: string | null): GrupoMercado | null {
  const t = normalizar(tipo ?? "");
  if (t.startsWith("casa") || t.startsWith("sobrado")) return "casas";
  if (t.startsWith("apartamento") || t.startsWith("kitnet") || t.startsWith("flat")) return "apartamentos";
  if (t.startsWith("terreno") || t.startsWith("lote")) return "terrenos";
  return null;
}

/** Desconto (%) do preço sobre a avaliação, com uma casa decimal. */
export function calcularDesconto(preco: number | null, avaliacao: number | null): number | null {
  if (!preco || !avaliacao || avaliacao <= 0) return null;
  return Math.round(((avaliacao - preco) / avaliacao) * 1000) / 10;
}

type Base = Pick<
  Oportunidade,
  | "preco"
  | "valorAvaliacao"
  | "descontoFonte"
  | "tipo"
  | "areaPrivativa"
  | "areaTotal"
  | "areaTerreno"
  | "financiamento"
  | "modalidade"
  | "situacaoLista"
>;

export function areaParaM2(o: Base): { area: number | null; tipoArea: AnaliseOportunidade["tipoArea"] } {
  if (grupoDoTipo(o.tipo) === "terrenos")
    return { area: o.areaTerreno ?? o.areaTotal, tipoArea: o.areaTerreno ? "terreno" : o.areaTotal ? "total" : null };
  if (o.areaPrivativa) return { area: o.areaPrivativa, tipoArea: "privativa" };
  if (o.areaTotal) return { area: o.areaTotal, tipoArea: "total" };
  return { area: null, tipoArea: null };
}

const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/**
 * Calcula desconto, R$/m², comparação com o bairro e uma nota de 0 a 100 com os motivos.
 * Função pura: mesma entrada, mesma saída; não consulta rede, banco nem IA.
 */
export function analisarOportunidade(o: Base, referencia: ReferenciaMercado | null = null): AnaliseOportunidade {
  const motivos: Motivo[] = [];
  const calculado = calcularDesconto(o.preco, o.valorAvaliacao);
  const descontoPct = calculado ?? o.descontoFonte;
  const origemDesconto = calculado !== null ? "calculado" : o.descontoFonte !== null ? "fonte" : null;
  const { area, tipoArea } = areaParaM2(o);
  const precoM2 = o.preco && area && area >= 10 ? Math.round(o.preco / area) : null;
  const grupo = grupoDoTipo(o.tipo);

  if (o.situacaoLista === "saiu_da_lista") {
    motivos.push({
      pontos: 0,
      texto: "Saiu da lista da fonte: pode ter sido vendido ou retirado. Confirme antes de agir.",
    });
  }

  if (descontoPct === null) {
    motivos.push({ pontos: 0, texto: "Sem valor de avaliação na fonte: desconto não calculado." });
  } else if (descontoPct >= 40) {
    motivos.push({ pontos: 40, texto: `Desconto de ${pct(descontoPct)} sobre a avaliação da fonte (40% ou mais).` });
  } else if (descontoPct >= 25) {
    motivos.push({
      pontos: 25,
      texto: `Desconto de ${pct(descontoPct)} sobre a avaliação da fonte (entre 25% e 40%).`,
    });
  } else if (descontoPct >= 10) {
    motivos.push({
      pontos: 10,
      texto: `Desconto de ${pct(descontoPct)} sobre a avaliação da fonte (entre 10% e 25%).`,
    });
  } else {
    motivos.push({ pontos: 0, texto: `Desconto pequeno (${pct(descontoPct)}) sobre a avaliação da fonte.` });
  }
  if (calculado !== null && o.descontoFonte !== null && Math.abs(calculado - o.descontoFonte) > 1) {
    motivos.push({
      pontos: 0,
      texto: `Desconto informado pela fonte (${pct(o.descontoFonte)}) difere do calculado (${pct(calculado)}). Confira no edital.`,
    });
  }

  let mercado: AnaliseOportunidade["mercado"] = null;
  if (precoM2 === null) {
    motivos.push({ pontos: 0, texto: "Sem área informada na fonte: R$/m² não calculado." });
  } else if (!grupo) {
    motivos.push({ pontos: 0, texto: "Tipo de imóvel sem comparação no acervo (só casas, apartamentos e terrenos)." });
  } else if (!referencia) {
    motivos.push({ pontos: 0, texto: "Sem amostra suficiente no acervo da imobiliária para comparar o bairro." });
  } else {
    const diferencaPct = Math.round(((precoM2 - referencia.medianaM2) / referencia.medianaM2) * 100);
    mercado = { ...referencia, diferencaPct };
    const base = `R$/m² ${diferencaPct <= 0 ? `${Math.abs(diferencaPct)}% abaixo` : `${diferencaPct}% acima`} da mediana do bairro no acervo (${referencia.amostra} imóveis)`;
    if (diferencaPct <= -20) motivos.push({ pontos: 25, texto: `${base}.` });
    else if (diferencaPct <= -5) motivos.push({ pontos: 10, texto: `${base}.` });
    else if (diferencaPct > 10)
      motivos.push({ pontos: -10, texto: `${base}: o desconto pode refletir uma avaliação alta.` });
    else motivos.push({ pontos: 0, texto: `${base}: em linha com o mercado.` });
  }

  if (o.financiamento === true) motivos.push({ pontos: 10, texto: "Aceita financiamento, segundo a fonte." });
  else if (o.financiamento === false)
    motivos.push({ pontos: 0, texto: "Não aceita financiamento: pagamento à vista ou com recursos próprios." });

  const modalidade = normalizar(o.modalidade);
  if (modalidade.includes("venda direta") || modalidade.includes("venda online")) {
    motivos.push({ pontos: 10, texto: `Modalidade “${o.modalidade}”: compra sem disputa de lances.` });
  } else if (modalidade.includes("leilao") || modalidade.includes("licitacao")) {
    motivos.push({
      pontos: 5,
      texto: `Modalidade “${o.modalidade}”: depende de disputa e de datas do edital.`,
    });
  }

  const soma = motivos.reduce((t, m) => t + m.pontos, 0);
  const nota = o.situacaoLista === "saiu_da_lista" ? 0 : Math.max(0, Math.min(100, soma));
  const prioridade = nota >= 60 ? "alta" : nota >= 35 ? "media" : "baixa";
  return {
    descontoPct,
    origemDesconto,
    areaBase: area,
    tipoArea,
    precoM2,
    grupo,
    mercado,
    nota,
    prioridade,
    motivos,
    aviso: AVISO_DESCONTO,
  };
}
