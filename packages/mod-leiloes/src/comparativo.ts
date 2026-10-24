/**
 * Comparativo de mercado: nossas unidades × anúncios públicos do radar, no mesmo padrão.
 * Funções puras. Comparam preços ANUNCIADOS: não comprovam valor de venda efetivada nem substituem laudo.
 */

import type { AnuncioMercado } from "./anuncio-mercado.ts";
import { custoMensal, custoReposicao, custosAquisicao, REFERENCIAS_CUSTO } from "./custos-proprietario.ts";

export type AnuncioComparavel = AnuncioMercado & {
  primeiraVezEm?: string;
  historico?: { em: string; preco: number }[];
};
export interface ParametrosComparativo {
  agora: Date;
  /** Taxa média do financiamento imobiliário (% a.a.) e a referência (mês) do Banco Central. */
  taxaAa: number | null;
  taxaReferencia: string | null;
  /** Custo médio do m² da construção em MT (SINAPI/IBGE) e o mês de referência. */
  custoM2: number | null;
  custoM2Referencia: string | null;
}

const DIA = 86_400_000;
const RECENTE_DIAS = 30;
const MAX_COMPARAVEIS = 12;
const AMOSTRA_MINIMA = 3;
const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas;
const normalizarTexto = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
const mesmo = (a: string, b: string) => normalizarTexto(a) === normalizarTexto(b);
const m2 = (a: AnuncioMercado) => (a.area && a.baseArea ? a.preco / a.area : null);
// Uma mediana só representa grandezas com a mesma definição de área.
const baseUnica = (itens: AnuncioMercado[]) => {
  const bases = new Set(itens.filter((a) => m2(a) !== null).map((a) => a.baseArea));
  return bases.size === 1 ? [...bases][0] : null;
};
const chave = (a: AnuncioMercado) => `${a.fonte}:${a.referencia}`;
const NOME_TIPO: Record<AnuncioMercado["tipo"], [string, string]> = {
  casa: ["casa", "casas"],
  apartamento: ["apartamento", "apartamentos"],
  terreno: ["terreno", "terrenos"],
  rural: ["imóvel rural", "imóveis rurais"],
  comercial: ["imóvel comercial", "imóveis comerciais"],
  galpao: ["galpão", "galpões"],
  outro: ["imóvel", "imóveis"],
};
const plural = (t: AnuncioMercado["tipo"], n: number) => NOME_TIPO[t][n === 1 ? 0 : 1];
// m² de aluguel com centavos; os demais valores, inteiros.
const reais = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0,
  }).format(v);
const pct = (v: number) => `${String(Math.abs(arred(v, 1))).replace(".", ",")}%`;

/** Mediana e quartis por interpolação linear; nada com menos de um valor. */
export function estatisticaPrecos(valores: number[]) {
  const v = valores.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const q = (p: number) => {
    const pos = (v.length - 1) * p;
    const i = Math.floor(pos);
    return v[i]! + (v[Math.min(i + 1, v.length - 1)]! - v[i]!) * (pos - i);
  };
  return {
    n: v.length,
    mediana: arred(q(0.5)),
    p25: arred(q(0.25)),
    p75: arred(q(0.75)),
    min: arred(v[0]!),
    max: arred(v.at(-1)!),
  };
}

export type SituacaoCampo = "igual" | "proximo" | "diferente" | "sem_dado";
export interface CampoComparado {
  campo: "bairro" | "area" | "quartos" | "suites" | "banheiros" | "vagas";
  nosso: string | number | null;
  deles: string | number | null;
  situacao: SituacaoCampo;
  pontos: number;
}
/** Pesos da nota (somam 100). Campo sem dado em algum lado vale zero e aparece como "sem dado". */
export const PESOS_SEMELHANCA = { bairro: 30, area: 30, quartos: 15, banheiros: 8, suites: 7, vagas: 10 } as const;

/** Mesmo padrão: mesma operação, tipo e cidade/UF; área (quando as duas têm) dentro de ±30% na mesma base. */
export function mesmoPadrao(alvo: AnuncioMercado, c: AnuncioMercado) {
  if (c.operacao === "leilao" || alvo.operacao === "leilao") return false;
  if (c.operacao !== alvo.operacao || c.tipo !== alvo.tipo || c.uf !== alvo.uf) return false;
  if (!mesmo(c.cidade, alvo.cidade)) return false;
  if (alvo.area && c.area && alvo.baseArea && c.baseArea) {
    if (alvo.baseArea !== c.baseArea) return false;
    const d = Math.abs(c.area - alvo.area) / alvo.area;
    if (d > 0.3) return false;
  }
  return true;
}

export function semelhanca(alvo: AnuncioMercado, c: AnuncioMercado) {
  const campos: CampoComparado[] = [];
  const bairro = !!alvo.bairro && !!c.bairro && mesmo(alvo.bairro, c.bairro);
  campos.push({
    campo: "bairro",
    nosso: alvo.bairro || null,
    deles: c.bairro || null,
    situacao: !alvo.bairro || !c.bairro ? "sem_dado" : bairro ? "igual" : "diferente",
    pontos: bairro ? PESOS_SEMELHANCA.bairro : 0,
  });
  if (alvo.area && c.area && alvo.baseArea && alvo.baseArea === c.baseArea) {
    const d = Math.abs(c.area - alvo.area) / alvo.area;
    const pontos = d <= 0.1 ? 30 : d <= 0.2 ? 20 : d <= 0.3 ? 10 : 0;
    campos.push({
      campo: "area",
      nosso: alvo.area,
      deles: c.area,
      situacao: d <= 0.05 ? "igual" : d <= 0.3 ? "proximo" : "diferente",
      pontos,
    });
  } else campos.push({ campo: "area", nosso: alvo.area, deles: c.area, situacao: "sem_dado", pontos: 0 });
  for (const campo of ["quartos", "banheiros", "suites", "vagas"] as const) {
    const a = alvo[campo] ?? null,
      b = c[campo] ?? null,
      peso = PESOS_SEMELHANCA[campo];
    if (a === null || b === null) {
      campos.push({ campo, nosso: a, deles: b, situacao: "sem_dado", pontos: 0 });
      continue;
    }
    const d = Math.abs(a - b);
    campos.push({
      campo,
      nosso: a,
      deles: b,
      situacao: d === 0 ? "igual" : d === 1 ? "proximo" : "diferente",
      pontos: d === 0 ? peso : d === 1 ? Math.round(peso / 2) : 0,
    });
  }
  return { nota: campos.reduce((s, x) => s + x.pontos, 0), campos };
}

const recente = (a: AnuncioMercado, agora: Date) => {
  const idade = agora.getTime() - Date.parse(a.observadoEm);
  return idade >= 0 && idade <= RECENTE_DIAS * DIA;
};
/** Uma página por operação: conserva somente a observação mais recente, inclusive entre conectores. */
function observacoesUnicas<T extends AnuncioMercado>(itens: T[]): T[] {
  return [
    ...new Map(
      [...itens]
        .sort((a, b) => Date.parse(a.observadoEm) - Date.parse(b.observadoEm))
        .map((a) => [`${a.operacao}|${a.url.replace(/\/+$/, "")}`, a]),
    ).values(),
  ];
}
const diasAnunciado = (a: AnuncioComparavel, agora: Date) => {
  const desde = a.anunciadoDesde ?? a.primeiraVezEm;
  if (!desde) return null;
  const d = Math.floor((agora.getTime() - Date.parse(desde)) / DIA);
  return d >= 0 ? d : null;
};
const quedaPreco = (a: AnuncioComparavel) => {
  const h = a.historico ?? [];
  const primeiro = h[0]?.preco,
    atual = h.at(-1)?.preco;
  return primeiro && atual && atual < primeiro ? arred((atual / primeiro - 1) * 100, 1) : null;
};

/** Custos de quem compra (venda) ou de quem aluga (locação), com as referências usadas. */
export function custosDoAnuncio(a: AnuncioMercado, p: ParametrosComparativo) {
  if (a.operacao === "locacao") {
    const iptu = a.iptuAnual ? arred(a.iptuAnual / 12) : null;
    return {
      aquisicao: null,
      mensal: {
        parcela: null,
        aluguel: a.preco,
        condominio: a.condominioMensal ?? null,
        iptu,
        total: arred(a.preco + (a.condominioMensal ?? 0) + (iptu ?? 0)),
        avisos: [
          ...(iptu === null ? ["IPTU não informado no anúncio."] : []),
          ...(a.condominioMensal == null ? ["Condomínio não informado (pode não existir)."] : []),
        ],
      },
      reposicao: null,
    };
  }
  const mensal = custoMensal({
    preco: a.preco,
    taxaAa: p.taxaAa,
    condominioMensal: a.condominioMensal,
    iptuAnual: a.iptuAnual,
  });
  return {
    aquisicao: custosAquisicao({ preco: a.preco, cidade: a.cidade }),
    mensal: { ...mensal, aluguel: null },
    reposicao: custoReposicao({ area: a.area, baseArea: a.baseArea, tipo: a.tipo, custoM2: p.custoM2 }),
  };
}

export interface InsightMercado {
  tipo: "preco" | "tempo" | "especificacao" | "custo" | "oferta" | "tendencia" | "alerta" | "rendimento";
  nivel: "atencao" | "oportunidade" | "info";
  texto: string;
}

/** Comparativo de uma unidade nossa (uma operação) com o mercado do mesmo padrão. */
export function compararImovel(p: {
  alvo: AnuncioComparavel;
  mercado: AnuncioComparavel[];
  parametros: ParametrosComparativo;
}) {
  const { alvo, parametros } = p;
  const agora = parametros.agora;
  const externos = observacoesUnicas(
    p.mercado.filter((c) => c.fonte !== "acervo" && chave(c) !== chave(alvo) && recente(c, agora)),
  );
  const iguais = externos.filter(
    (c) => c.operacao === alvo.operacao && c.preco === alvo.preco && !!alvo.area && c.area === alvo.area,
  );
  const candidatos = externos
    .filter((c) => mesmoPadrao(alvo, c) && !iguais.includes(c))
    .map((c) => {
      const s = semelhanca(alvo, c);
      const valorM2 = m2(c);
      return {
        anuncio: c,
        nota: s.nota,
        campos: s.campos,
        precoM2: valorM2 === null ? null : arred(valorM2),
        diasAnunciado: diasAnunciado(c, agora),
        quedaPrecoPct: quedaPreco(c),
        custos: custosDoAnuncio(c, parametros),
      };
    })
    .sort((a, b) => b.nota - a.nota || a.anuncio.preco - b.anuncio.preco);

  // Faixa de mercado: primeiro o bairro; com menos de 3 com área, a cidade inteira (mesmo padrão).
  const comArea = (lista: typeof candidatos) =>
    lista.filter(
      (c) => c.precoM2 !== null && alvo.area && alvo.baseArea !== null && c.anuncio.baseArea === alvo.baseArea,
    );
  const doBairro = comArea(candidatos.filter((c) => c.campos[0]!.situacao === "igual"));
  const amostra = doBairro.length >= AMOSTRA_MINIMA ? doBairro : comArea(candidatos);
  const escopo = doBairro.length >= AMOSTRA_MINIMA ? ("bairro" as const) : ("cidade" as const);
  const est = amostra.length >= AMOSTRA_MINIMA ? estatisticaPrecos(amostra.map((c) => c.precoM2!)) : null;
  const nossoM2 = m2(alvo);
  const posicao: "abaixo" | "dentro" | "acima" | null =
    est && nossoM2 !== null ? (nossoM2 < est.p25 ? "abaixo" : nossoM2 > est.p75 ? "acima" : "dentro") : null;
  const diferencaMedianaPct = est && nossoM2 !== null ? arred((nossoM2 / est.mediana - 1) * 100, 1) : null;
  const faixaPreco =
    est && alvo.area
      ? { p25: arred(est.p25 * alvo.area), mediana: arred(est.mediana * alvo.area), p75: arred(est.p75 * alvo.area) }
      : null;

  const comparaveis = candidatos.slice(0, MAX_COMPARAVEIS);
  const media = (campo: "quartos" | "vagas" | "suites" | "banheiros") => {
    const v = comparaveis.map((c) => c.anuncio[campo]).filter((x): x is number => typeof x === "number");
    return v.length ? arred(v.reduce((s, x) => s + x, 0) / v.length, 1) : null;
  };
  const especificacoes = {
    quartos: media("quartos"),
    suites: media("suites"),
    banheiros: media("banheiros"),
    vagas: media("vagas"),
  };
  const diasMercado = estatisticaPrecos(candidatos.map((c) => c.diasAnunciado).filter((d): d is number => d !== null));
  const nossosDias = diasAnunciado(alvo, agora);
  const quedas = candidatos.filter((c) => c.quedaPrecoPct !== null);
  const custos = custosDoAnuncio(alvo, parametros);

  // Aluguel do mesmo padrão, para comparar a parcela de quem compra com o aluguel.
  const aluguel =
    alvo.operacao === "venda"
      ? estatisticaPrecos(
          externos
            .filter((c) => mesmoPadrao({ ...alvo, operacao: "locacao" }, c) && c.operacao === "locacao")
            .map((c) => c.preco),
        )
      : null;

  const insights: InsightMercado[] = [];
  const tipoN = (n: number) => plural(alvo.tipo, n);
  if (!est)
    insights.push({
      tipo: "alerta",
      nivel: "info",
      texto: `Amostra insuficiente: ${amostra.length} ${tipoN(amostra.length)} com área no mesmo padrão em ${alvo.cidade} (mínimo ${AMOSTRA_MINIMA}). Sem faixa de mercado.`,
    });
  else if (posicao && diferencaMedianaPct !== null && faixaPreco) {
    const onde = escopo === "bairro" ? `no ${alvo.bairro}` : `em ${alvo.cidade}`;
    insights.push({
      tipo: "preco",
      nivel: posicao === "acima" ? "atencao" : posicao === "abaixo" ? "oportunidade" : "info",
      texto:
        posicao === "dentro"
          ? `Preço dentro da faixa do mercado: o m² está ${pct(diferencaMedianaPct)} ${diferencaMedianaPct >= 0 ? "acima" : "abaixo"} da mediana de ${est.n} ${tipoN(est.n)} do mesmo padrão ${onde}.`
          : `O m² está ${pct(diferencaMedianaPct)} ${posicao} da mediana de ${est.n} ${tipoN(est.n)} do mesmo padrão ${onde}. Faixa de mercado para esta área: ${reais(faixaPreco.p25)} a ${reais(faixaPreco.p75)}.`,
    });
  }
  // Só compara tempo de anúncio quando o radar já acompanha o mercado há pelo menos uma semana.
  if (diasMercado && nossosDias !== null && diasMercado.n >= AMOSTRA_MINIMA && diasMercado.max >= 7)
    insights.push({
      tipo: "tempo",
      nivel: nossosDias > diasMercado.mediana * 1.5 ? "atencao" : "info",
      texto: `Anunciado há ${nossosDias} dias; os do mesmo padrão estão no radar há uma mediana de ${Math.round(diasMercado.mediana)} dias.`,
    });
  if (quedas.length)
    insights.push({
      tipo: "tendencia",
      nivel: "info",
      texto: `${quedas.length} ${quedas.length === 1 ? "concorrente baixou" : "concorrentes baixaram"} o preço desde que entraram no radar (maior queda ${pct(Math.min(...quedas.map((q) => q.quedaPrecoPct!)))}).`,
    });
  for (const campo of ["quartos", "suites", "vagas"] as const) {
    const nosso = alvo[campo],
      deles = especificacoes[campo];
    if (typeof nosso !== "number" || deles === null) continue;
    if (Math.abs(nosso - deles) >= 0.8)
      insights.push({
        tipo: "especificacao",
        nivel: nosso > deles ? "oportunidade" : "atencao",
        texto: `${nosso > deles ? "Diferencial" : "Ponto fraco"}: ${nosso} ${campo} contra média de ${String(deles).replace(".", ",")} nos anúncios do mesmo padrão que informam.`,
      });
  }
  if (custos.reposicao && alvo.operacao === "venda")
    insights.push({
      tipo: "custo",
      nivel: "info",
      texto: `Construir a área hoje custaria cerca de ${reais(custos.reposicao)} (custo médio SINAPI-MT ${parametros.custoM2Referencia ?? ""}, sem terreno): o preço equivale a ${String(arred(alvo.preco / custos.reposicao, 2)).replace(".", ",")} vezes esse custo.`,
    });
  if (custos.aquisicao)
    insights.push({
      tipo: "custo",
      nivel: "info",
      texto: `Quem compra paga ainda cerca de ${reais(custos.aquisicao.total)} de ITBI, escritura e registro (${String(custos.aquisicao.percentualDoPreco).replace(".", ",")}% do preço).`,
    });
  if (alvo.operacao === "venda" && custos.mensal.parcela && aluguel && aluguel.n >= AMOSTRA_MINIMA)
    insights.push({
      tipo: "rendimento",
      nivel: "info",
      texto: `Financiando 80%, a parcela estimada é ${reais(custos.mensal.parcela)}; o aluguel mediano do mesmo padrão em ${alvo.cidade} é ${reais(aluguel.mediana)} (${aluguel.n} anúncios). Rendimento bruto de aluguel: ${pct(((aluguel.mediana * 12) / alvo.preco) * 100)} ao ano.`,
    });
  if (iguais.length)
    insights.push({
      tipo: "alerta",
      nivel: "atencao",
      texto: `${iguais.length} anúncio(s) com o mesmo preço e área em outra fonte (${[...new Set(iguais.map((i) => i.fonte))].join(", ")}): pode ser o mesmo imóvel anunciado por terceiros.`,
    });

  return {
    alvo: {
      anuncio: alvo,
      precoM2: nossoM2 === null ? null : arred(nossoM2),
      diasAnunciado: nossosDias,
      custos,
    },
    comparaveis,
    totalNoPadrao: candidatos.length,
    faixa: est ? { ...est, escopo } : null,
    amostra: amostra.length,
    posicao,
    diferencaMedianaPct,
    faixaPreco,
    especificacoesMercado: especificacoes,
    diasMercado,
    aluguelMercado: aluguel,
    possiveisMesmoImovel: iguais.map((i) => ({ fonte: i.fonte, url: i.url })),
    insights,
  };
}

export interface LinhaIndice {
  /** Ausente nos índices antigos: não podem sustentar evolução comparável. */
  baseArea?: AnuncioMercado["baseArea"];
  cidade: string;
  bairro: string;
  tipo: AnuncioMercado["tipo"];
  operacao: AnuncioMercado["operacao"];
  n: number;
  mediana: number;
  p25: number;
  p75: number;
}
/** Índice do dia: m² anunciado por cidade (bairro vazio) e por bairro, a partir de 3 anúncios com área. */
export function indiceDoDia(anuncios: AnuncioMercado[], agora: Date): LinhaIndice[] {
  const grupos = new Map<
    string,
    { base: Omit<LinhaIndice, "n" | "mediana" | "p25" | "p75">; v: number[]; bases: Set<AnuncioMercado["baseArea"]> }
  >();
  const vistos = new Set<string>();
  for (const a of observacoesUnicas(anuncios)) {
    if (a.operacao === "leilao" || !recente(a, agora)) continue;
    const valor = m2(a);
    if (valor === null) continue;
    const assinatura = `${a.tipo}|${a.operacao}|${normalizarTexto(a.cidade)}|${normalizarTexto(a.bairro)}|${a.preco}|${a.area}`;
    if (vistos.has(assinatura)) continue;
    vistos.add(assinatura);
    for (const bairro of ["", a.bairro]) {
      const k = `${normalizarTexto(a.cidade)}|${normalizarTexto(bairro)}|${a.tipo}|${a.operacao}`;
      const g = grupos.get(k) ?? {
        base: { cidade: a.cidade, bairro, tipo: a.tipo, operacao: a.operacao },
        v: [],
        bases: new Set<AnuncioMercado["baseArea"]>(),
      };
      g.bases.add(a.baseArea);
      g.v.push(valor);
      grupos.set(k, g);
      if (!a.bairro) break;
    }
  }
  return [...grupos.values()]
    .filter((g) => g.v.length >= AMOSTRA_MINIMA && g.bases.size === 1)
    .map((g) => {
      const e = estatisticaPrecos(g.v)!;
      return { ...g.base, baseArea: [...g.bases][0]!, n: e.n, mediana: e.mediana, p25: e.p25, p75: e.p75 };
    });
}

/** Comparativo do bairro: por tipo e operação, nossas unidades × mercado, com posição de cada unidade nossa. */
export function compararBairro(p: {
  bairro: string;
  cidade: string;
  nossos: AnuncioComparavel[];
  mercado: AnuncioComparavel[];
  indices: { dia: string; itens: LinhaIndice[] }[];
  parametros: ParametrosComparativo;
}) {
  const agora = p.parametros.agora;
  const doBairro = (a: AnuncioMercado) => mesmo(a.bairro, p.bairro) && mesmo(a.cidade, p.cidade);
  const externos = observacoesUnicas(
    p.mercado.filter((a) => a.fonte !== "acervo" && a.operacao !== "leilao" && recente(a, agora) && doBairro(a)),
  );
  const nossos = p.nossos.filter(doBairro);
  const chaves = new Set([...externos, ...nossos].map((a) => `${a.tipo}|${a.operacao}`));
  const grupos = [...chaves].map((k) => {
    const [tipo, operacao] = k.split("|") as [AnuncioMercado["tipo"], AnuncioMercado["operacao"]];
    const nossosG = nossos.filter((a) => a.tipo === tipo && a.operacao === operacao);
    const mercadoG = externos.filter((a) => a.tipo === tipo && a.operacao === operacao);
    const base = baseUnica([...mercadoG, ...nossosG]);
    const estMercado = base ? estatisticaPrecos(mercadoG.map(m2).filter((x): x is number => x !== null)) : null;
    const estNossos = base ? estatisticaPrecos(nossosG.map(m2).filter((x): x is number => x !== null)) : null;
    const serie = p.indices
      .map((d) => ({
        dia: d.dia,
        linha: d.itens.find(
          (l) =>
            !!base &&
            l.baseArea === base &&
            l.tipo === tipo &&
            l.operacao === operacao &&
            mesmo(l.cidade, p.cidade) &&
            mesmo(l.bairro, p.bairro),
        ),
      }))
      .filter((x) => x.linha)
      .sort((a, b) => a.dia.localeCompare(b.dia))
      .map((x) => ({ dia: x.dia, mediana: x.linha!.mediana, n: x.linha!.n }));
    const unidades = nossosG.map((a) => {
      const c = compararImovel({ alvo: a, mercado: p.mercado, parametros: p.parametros });
      return {
        id: a.id,
        titulo: a.titulo,
        url: a.url,
        preco: a.preco,
        precoM2: c.alvo.precoM2,
        posicao: c.posicao,
        diferencaMedianaPct: c.diferencaMedianaPct,
        amostra: c.amostra,
      };
    });
    return {
      tipo,
      operacao,
      nossos: nossosG.length,
      mercado: mercadoG.length,
      participacaoPct:
        nossosG.length + mercadoG.length ? arred((nossosG.length / (nossosG.length + mercadoG.length)) * 100, 1) : 0,
      medianaM2Mercado: estMercado && estMercado.n >= AMOSTRA_MINIMA ? estMercado : null,
      medianaM2Nossos: estNossos,
      precoMedianoMercado: estatisticaPrecos(mercadoG.map((a) => a.preco)),
      unidades,
      evolucao: serie,
      fontes: [...new Set(mercadoG.map((a) => a.fonte))],
    };
  });
  grupos.sort((a, b) => b.nossos + b.mercado - (a.nossos + a.mercado));

  const insights: InsightMercado[] = [];
  for (const g of grupos) {
    const nome = plural(g.tipo, 2);
    const op = g.operacao === "venda" ? "à venda" : "para alugar";
    if (g.mercado && g.nossos)
      insights.push({
        tipo: "oferta",
        nivel: "info",
        texto: `${nome[0]!.toUpperCase()}${nome.slice(1)} ${op} no ${p.bairro}: ${g.nossos} nossas e ${g.mercado} no radar dos concorrentes (participação de ${pct(g.participacaoPct)}).`,
      });
    else if (g.mercado && !g.nossos)
      insights.push({
        tipo: "oferta",
        nivel: "oportunidade",
        texto: `Nenhuma unidade nossa de ${nome} ${op} no ${p.bairro}, com ${g.mercado} no mercado: espaço para captar.`,
      });
    for (const u of g.unidades)
      if (u.posicao === "acima" && u.diferencaMedianaPct !== null)
        insights.push({
          tipo: "preco",
          nivel: "atencao",
          texto: `${u.titulo}: m² ${pct(u.diferencaMedianaPct)} acima da mediana do mesmo padrão (amostra ${u.amostra}).`,
        });
    if (g.evolucao.length >= 2) {
      const primeiro = g.evolucao[0]!,
        ultimo = g.evolucao.at(-1)!;
      const v = arred((ultimo.mediana / primeiro.mediana - 1) * 100, 1);
      if (Math.abs(v) >= 2)
        insights.push({
          tipo: "tendencia",
          nivel: "info",
          texto: `Mediana do m² de ${nome} ${op} ${v > 0 ? "subiu" : "caiu"} ${pct(v)} entre ${primeiro.dia} e ${ultimo.dia}.`,
        });
    }
  }
  // Rendimento bruto: aluguel × 12 ÷ preço de venda, pelo m² mediano do mesmo tipo no bairro.
  const rendimentos = [...new Set(grupos.map((g) => g.tipo))].flatMap((tipo) => {
    if (!baseUnica([...externos, ...nossos].filter((a) => a.tipo === tipo))) return [];
    const todos = (operacao: "venda" | "locacao") =>
      estatisticaPrecos(
        [...externos, ...nossos]
          .filter((a) => a.tipo === tipo && a.operacao === operacao)
          .map(m2)
          .filter((x): x is number => x !== null),
      );
    const venda = todos("venda"),
      locacao = todos("locacao");
    if (!venda || !locacao || venda.n < AMOSTRA_MINIMA || locacao.n < AMOSTRA_MINIMA) return [];
    const aa = arred(((locacao.mediana * 12) / venda.mediana) * 100, 2);
    insights.push({
      tipo: "rendimento",
      nivel: "info",
      texto: `Rendimento bruto de aluguel de ${plural(tipo, 2)} no ${p.bairro}: ${pct(aa)} ao ano (m² mediano de ${venda.n} à venda e ${locacao.n} para alugar).`,
    });
    return [{ tipo, rendimentoAaPct: aa, amostraVenda: venda.n, amostraLocacao: locacao.n }];
  });
  return {
    bairro: p.bairro,
    cidade: p.cidade,
    grupos,
    rendimentos,
    totalMercado: externos.length,
    totalNossos: nossos.length,
    insights,
  };
}

/** Região do radar: ranking de cidades e bairros pela mediana do m², por tipo e operação. */
export function compararRegiao(p: {
  nossos: AnuncioComparavel[];
  mercado: AnuncioComparavel[];
  parametros: ParametrosComparativo;
}) {
  const agora = p.parametros.agora;
  const externos = observacoesUnicas(
    p.mercado.filter((a) => a.fonte !== "acervo" && a.operacao !== "leilao" && recente(a, agora)),
  );
  const linhas = indiceDoDia([...externos], agora);
  const nossosM2 = (l: LinhaIndice) =>
    estatisticaPrecos(
      p.nossos
        .filter(
          (a) =>
            a.baseArea === l.baseArea &&
            a.tipo === l.tipo &&
            a.operacao === l.operacao &&
            mesmo(a.cidade, l.cidade) &&
            (!l.bairro || mesmo(a.bairro, l.bairro)),
        )
        .map(m2)
        .filter((x): x is number => x !== null),
    );
  const ranking = linhas
    .map((l) => ({ ...l, nossos: nossosM2(l) }))
    .sort((a, b) => a.tipo.localeCompare(b.tipo) || a.operacao.localeCompare(b.operacao) || b.mediana - a.mediana);
  const porCidade = [...new Set(externos.concat(p.nossos).map((a) => a.cidade))].map((cidade) => ({
    cidade,
    mercado: externos.filter((a) => mesmo(a.cidade, cidade)).length,
    nossos: p.nossos.filter((a) => mesmo(a.cidade, cidade)).length,
  }));
  const porFonte = [...new Set(externos.map((a) => a.fonte))].map((fonte) => ({
    fonte,
    anuncios: externos.filter((a) => a.fonte === fonte).length,
  }));
  const insights: InsightMercado[] = [];
  for (const operacao of ["venda", "locacao"] as const)
    for (const tipo of ["casa", "apartamento", "terreno"] as const) {
      const bairros = ranking.filter((r) => r.bairro && r.tipo === tipo && r.operacao === operacao);
      if (bairros.length >= 2) {
        const topo = bairros[0]!,
          base = bairros.at(-1)!;
        insights.push({
          tipo: "preco",
          nivel: "info",
          texto: `${plural(tipo, 2)[0]!.toUpperCase()}${plural(tipo, 2).slice(1)} ${operacao === "venda" ? "à venda" : "para alugar"}: m² mediano mais alto em ${topo.bairro} (${reais(topo.mediana)}) e mais baixo em ${base.bairro} (${reais(base.mediana)}).`,
        });
      }
    }
  for (const c of porCidade)
    if (c.mercado >= 10 && c.nossos === 0)
      insights.push({
        tipo: "oferta",
        nivel: "oportunidade",
        texto: `${c.cidade}: ${c.mercado} anúncios no radar e nenhuma unidade nossa publicada.`,
      });
  return { ranking, porCidade, porFonte, totalMercado: externos.length, totalNossos: p.nossos.length, insights };
}

/** Fontes e referências exibidas na tela, com a data de cada uma. */
export function referenciasDoComparativo(p: ParametrosComparativo) {
  return [
    {
      id: "financiamento",
      nome: "Juros do financiamento imobiliário (Banco Central)",
      valor: p.taxaAa === null ? null : `${String(p.taxaAa).replace(".", ",")}% a.a.`,
      referencia: p.taxaReferencia,
      fonte: REFERENCIAS_CUSTO.financiamento.fonte,
    },
    {
      id: "sinapi",
      nome: "Custo médio do m² da construção em MT (SINAPI/IBGE)",
      valor: p.custoM2 === null ? null : reais(p.custoM2),
      referencia: p.custoM2Referencia,
      fonte: REFERENCIAS_CUSTO.reposicao.fonte,
    },
    {
      id: "itbi",
      nome: "ITBI de Tangará da Serra",
      valor: "2% (SFH: 1% sobre o financiado)",
      referencia: "LC 22/1996, art. 37",
      fonte: REFERENCIAS_CUSTO.itbiTangara.fonte,
    },
    {
      id: "iptu",
      nome: "IPTU de Tangará da Serra",
      valor: "0,3% a 0,5% do valor venal (residencial)",
      referencia: "LC 22/1996, art. 14",
      fonte: REFERENCIAS_CUSTO.iptuTangara.fonte,
    },
    {
      id: "emolumentos",
      nome: "Escritura e registro (emolumentos MT)",
      valor: "Tabela 2026",
      referencia: "Provimento TJMT/CGJ 80/2025",
      fonte: REFERENCIAS_CUSTO.emolumentosMt.fonte,
    },
  ];
}
