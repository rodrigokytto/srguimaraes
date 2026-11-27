import { normalizarTexto, precoReferencia } from "./regras.ts";
import { type Finalidade, type Imovel, STATUS_VISIVEIS, TIPOS_IMOVEL, type TipoImovel } from "./tipos.ts";

/**
 * Modelo hedônico de preços anunciados do próprio acervo.
 *
 * Regressão linear por mínimos quadrados do log do preço por m² sobre:
 *   log da área, quartos, suítes, vagas, tipo (dummies) e bairro (dummies só para bairros
 *   com pelo menos 3 amostras; os demais formam o grupo "outros").
 * As equações normais (X'X + λD) β = X'y são resolvidas por eliminação de Gauss com pivoteamento
 * parcial; λD é uma regularização ridge pequena (0,01% da diagonal, sem tocar no intercepto)
 * que só existe para estabilizar dummies quase colineares.
 *
 * O intervalo de predição de 80% usa o erro-padrão dos resíduos e o quantil t de Student com
 * n − p graus de liberdade: ln(m²) ± t₀,₉₀ · s · √(1 + h), com h = x'(X'X + λD)⁻¹x.
 * Base: preços pedidos (anúncios), não transações. Não é laudo (NBR 14653).
 */

export const MINIMO_AMOSTRAS_HEDONICO = 15;
/** Bairros com menos amostras que isso entram no grupo "outros". */
export const MINIMO_POR_BAIRRO = 3;
/** Tipos com menos amostras que isso ficam fora do modelo (não há como estimar o efeito). */
export const MINIMO_POR_TIPO = 3;
/** Graus de liberdade mínimos para o erro-padrão dos resíduos ter algum sentido. */
const GL_MINIMO = 5;
const RIDGE = 1e-4;
const NIVEL = 0.8;

/** Tipos rurais e "outro" não entram: preço por m² de terra não se compara com área construída. */
const TIPOS_FORA: readonly TipoImovel[] = ["chacara", "sitio", "fazenda", "outro"];

export interface AmostraHedonica {
  tipo: TipoImovel;
  bairro: string;
  area: number;
  quartos: number;
  suites: number;
  vagas: number;
  preco: number;
}

export interface EntradaHedonica {
  tipo: TipoImovel;
  bairro: string;
  area: number;
  quartos?: number;
  suites?: number;
  vagas?: number;
}

export interface CoeficienteExplicado {
  variavel: string;
  /** Efeito multiplicativo no preço, em %. */
  efeitoPct: number;
  texto: string;
}

export interface ModeloHedonico {
  finalidade: Finalidade;
  variaveis: string[];
  beta: number[];
  /** (X'X + λD)⁻¹, para a alavancagem da predição. */
  inversa: number[][];
  /** Erro-padrão dos resíduos (escala log). */
  s: number;
  gl: number;
  r2: number;
  amostra: number;
  tipos: TipoImovel[];
  tipoReferencia: TipoImovel;
  /** Bairros com dummy própria (nome normalizado → nome exibido). */
  bairros: Map<string, string>;
  /** Referência dos bairros: "outros" ou o bairro mais frequente quando todos têm amostra. */
  bairroReferencia: string;
  temOutros: boolean;
  medias: { quartos: number; suites: number; vagas: number };
  coeficientes: CoeficienteExplicado[];
}

export interface EstimativaHedonica {
  valorEstimado: number;
  faixa80: { min: number; max: number };
  precoM2: number;
  r2: number;
  amostra: number;
  coeficientes: CoeficienteExplicado[];
  metodo: string;
  aviso: string;
}

export const AVISO_HEDONICO = "Baseado em preços anunciados, não em transações. Não é laudo de avaliação (NBR 14653).";
export const SEM_AMOSTRA_HEDONICO = "amostra insuficiente para o modelo hedônico";

/**
 * Quantil p da t de Student com gl graus de liberdade pela expansão de Cornish-Fisher
 * (Abramowitz & Stegun 26.7.5, quatro termos). Erro < 0,002 para gl ≥ 3 com p = 0,90;
 * converge para o quantil da normal (≈ 1,2816) com n grande.
 */
export function quantilT(p: number, gl: number): number {
  const z = quantilNormal(p);
  if (!Number.isFinite(gl) || gl > 1e6) return z;
  const z2 = z * z;
  const g1 = (z2 * z + z) / 4;
  const g2 = (5 * z2 ** 2 * z + 16 * z2 * z + 3 * z) / 96;
  const g3 = (3 * z2 ** 3 * z + 19 * z2 ** 2 * z + 17 * z2 * z - 15 * z) / 384;
  const g4 = (79 * z2 ** 4 * z + 776 * z2 ** 3 * z + 1482 * z2 ** 2 * z - 1920 * z2 * z - 945 * z) / 92160;
  return z + g1 / gl + g2 / gl ** 2 + g3 / gl ** 3 + g4 / gl ** 4;
}

/** Quantil da normal padrão (Acklam, erro relativo < 1,2e-9). */
function quantilNormal(p: number): number {
  const a = [
    -39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239,
  ];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [
    -0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968,
    2.938163982698783,
  ];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const baixo = 0.02425;
  if (p < baixo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0]! * q + c[1]!) * q + c[2]!) * q + c[3]!) * q + c[4]!) * q + c[5]!) /
      ((((d[0]! * q + d[1]!) * q + d[2]!) * q + d[3]!) * q + 1)
    );
  }
  if (p > 1 - baixo) return -quantilNormal(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return (
    ((((((a[0]! * r + a[1]!) * r + a[2]!) * r + a[3]!) * r + a[4]!) * r + a[5]!) * q) /
    (((((b[0]! * r + b[1]!) * r + b[2]!) * r + b[3]!) * r + b[4]!) * r + 1)
  );
}

/** Inverte a matriz por Gauss-Jordan com pivoteamento parcial. Null se for singular. */
export function inverter(m: number[][]): number[][] | null {
  const n = m.length;
  const a = m.map((linha, i) => [...linha, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let i = col + 1; i < n; i++) if (Math.abs(a[i]![col]!) > Math.abs(a[piv]![col]!)) piv = i;
    if (Math.abs(a[piv]![col]!) < 1e-12) return null;
    [a[col], a[piv]] = [a[piv]!, a[col]!];
    const linhaPiv = a[col]!;
    const v = linhaPiv[col]!;
    for (let j = 0; j < 2 * n; j++) linhaPiv[j]! /= v;
    for (let i = 0; i < n; i++) {
      if (i === col) continue;
      const linha = a[i]!;
      const f = linha[col]!;
      if (f === 0) continue;
      for (let j = 0; j < 2 * n; j++) linha[j]! -= f * linhaPiv[j]!;
    }
  }
  return a.map((linha) => linha.slice(n));
}

const pct = (v: number) =>
  `${v >= 0 ? "+" : "-"}${Math.abs(v).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
const efeito = (b: number) => (Math.exp(b) - 1) * 100;

/** Área usada no m²: terreno para terrenos; construída para os demais. */
export function areaHedonica(i: Pick<Imovel, "tipo" | "areaConstruida" | "areaTerreno">): number | null {
  const a = i.tipo === "terreno" ? i.areaTerreno : i.areaConstruida;
  return a && a > 0 && Number.isFinite(a) ? a : null;
}

/** Imóveis visíveis do acervo com preço > 0 e área > 0 na finalidade pedida. */
export function amostrasDoAcervo(imoveis: Imovel[], fin: Finalidade): AmostraHedonica[] {
  const saida: AmostraHedonica[] = [];
  for (const i of imoveis) {
    if (!STATUS_VISIVEIS.includes(i.status) || TIPOS_FORA.includes(i.tipo)) continue;
    const preco = precoReferencia(i, fin);
    const area = areaHedonica(i);
    if (!preco || !area || !Number.isFinite(preco)) continue;
    saida.push({
      tipo: i.tipo,
      bairro: i.bairro,
      area,
      quartos: i.quartos ?? 0,
      suites: i.suites ?? 0,
      vagas: i.vagas ?? 0,
      preco,
    });
  }
  return saida;
}

export function treinarHedonico(imoveis: Imovel[], fin: Finalidade): ModeloHedonico | null {
  return treinarHedonicoAmostras(amostrasDoAcervo(imoveis, fin), fin);
}

function contar<T>(itens: T[], chave: (x: T) => string) {
  const m = new Map<string, number>();
  for (const x of itens) m.set(chave(x), (m.get(chave(x)) ?? 0) + 1);
  return m;
}

const maisFrequente = (m: Map<string, number>) =>
  [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];

export function treinarHedonicoAmostras(todas: AmostraHedonica[], fin: Finalidade): ModeloHedonico | null {
  const porTipo = contar(todas, (a) => a.tipo);
  const amostras = todas.filter(
    (a) => (porTipo.get(a.tipo) ?? 0) >= MINIMO_POR_TIPO && a.area > 0 && a.preco > 0 && !TIPOS_FORA.includes(a.tipo),
  );
  const n = amostras.length;
  if (n < MINIMO_AMOSTRAS_HEDONICO) return null;

  const contagemTipos = contar(amostras, (a) => a.tipo);
  const tipoReferencia = maisFrequente(contagemTipos) as TipoImovel;
  const tipos = [...contagemTipos.keys()].sort() as TipoImovel[];
  const nomeBairro = new Map<string, string>();
  for (const a of amostras)
    if (!nomeBairro.has(normalizarTexto(a.bairro))) nomeBairro.set(normalizarTexto(a.bairro), a.bairro);
  const contagemBairros = contar(amostras, (a) => normalizarTexto(a.bairro));
  let comDummy = [...contagemBairros.entries()]
    .filter(([, c]) => c >= MINIMO_POR_BAIRRO)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([b]) => b);

  const candidatas = ["intercepto", "logArea", "quartos", "suites", "vagas"];
  // Variáveis sem variação (ex.: nenhuma suíte no acervo) saem: seriam colineares com o intercepto.
  const varia = (f: (a: AmostraHedonica) => number) => amostras.some((a) => f(a) !== f(amostras[0]!));
  const continuas = candidatas.filter(
    (v) =>
      v === "intercepto" ||
      varia((a) =>
        v === "logArea" ? Math.log(a.area) : v === "quartos" ? a.quartos : v === "suites" ? a.suites : a.vagas,
      ),
  );
  const dummiesTipo = tipos.filter((t) => t !== tipoReferencia).map((t) => `tipo:${t}`);

  // Bairro de referência: "outros" quando existe; senão, o bairro mais frequente.
  // Se faltar grau de liberdade, os bairros com menos amostras voltam para "outros".
  let temOutros: boolean;
  let bairroReferencia: string;
  let bairrosDummy: string[];
  for (;;) {
    temOutros = comDummy.length < contagemBairros.size;
    bairroReferencia = temOutros ? "outros" : comDummy[0]!;
    bairrosDummy = temOutros ? comDummy : comDummy.slice(1);
    const p = continuas.length + dummiesTipo.length + bairrosDummy.length;
    if (n - p >= GL_MINIMO || !comDummy.length) break;
    comDummy = comDummy.slice(0, -1);
  }
  const variaveis = [...continuas, ...dummiesTipo, ...bairrosDummy.map((b) => `bairro:${nomeBairro.get(b)}`)];
  const p = variaveis.length;
  const gl = n - p;
  if (gl < GL_MINIMO) return null;

  const medias = {
    quartos: amostras.reduce((s, a) => s + a.quartos, 0) / n,
    suites: amostras.reduce((s, a) => s + a.suites, 0) / n,
    vagas: amostras.reduce((s, a) => s + a.vagas, 0) / n,
  };
  const linha = (a: {
    tipo: TipoImovel;
    bairro: string;
    area: number;
    quartos: number;
    suites: number;
    vagas: number;
  }) => vetor(variaveis, bairrosDummy, a);
  const X = amostras.map(linha);
  const y = amostras.map((a) => Math.log(a.preco / a.area));

  const xtx = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const xty = new Array<number>(p).fill(0);
  for (let k = 0; k < n; k++) {
    const x = X[k]!;
    for (let i = 0; i < p; i++) {
      xty[i]! += x[i]! * y[k]!;
      for (let j = i; j < p; j++) xtx[i]![j]! += x[i]! * x[j]!;
    }
  }
  for (let i = 0; i < p; i++) for (let j = 0; j < i; j++) xtx[i]![j] = xtx[j]![i]!;
  for (let i = 1; i < p; i++) xtx[i]![i]! += RIDGE * xtx[i]![i]! + 1e-9;
  const inversa = inverter(xtx);
  if (!inversa) return null;
  const beta = inversa.map((l) => l.reduce((s, v, j) => s + v * xty[j]!, 0));

  const media = y.reduce((s, v) => s + v, 0) / n;
  let ssr = 0;
  let sst = 0;
  for (let k = 0; k < n; k++) {
    const prev = X[k]!.reduce((s, v, j) => s + v * beta[j]!, 0);
    ssr += (y[k]! - prev) ** 2;
    sst += (y[k]! - media) ** 2;
  }
  const s = Math.sqrt(ssr / gl);
  const r2 = sst > 0 ? Math.max(0, 1 - ssr / sst) : 0;

  const coeficientes: CoeficienteExplicado[] = [];
  const b = (v: string) => beta[variaveis.indexOf(v)];
  const la = b("logArea");
  if (la !== undefined) {
    const e = (1.1 ** (1 + la) - 1) * 100;
    coeficientes.push({ variavel: "logArea", efeitoPct: e, texto: `+10% de área: ${pct(e)} no preço` });
  }
  for (const [v, rotulo] of [
    ["quartos", "quarto"],
    ["suites", "suíte"],
    ["vagas", "vaga"],
  ] as const) {
    const c = b(v);
    if (c !== undefined)
      coeficientes.push({ variavel: v, efeitoPct: efeito(c), texto: `+1 ${rotulo}: ${pct(efeito(c))} no preço` });
  }
  for (const t of dummiesTipo) {
    const c = b(t)!;
    const tipo = t.slice(5) as TipoImovel;
    coeficientes.push({
      variavel: t,
      efeitoPct: efeito(c),
      texto: `${TIPOS_IMOVEL[tipo].nome} em vez de ${TIPOS_IMOVEL[tipoReferencia].nome.toLowerCase()}: ${pct(efeito(c))} no preço`,
    });
  }
  for (const bd of bairrosDummy) {
    const nome = nomeBairro.get(bd)!;
    const c = b(`bairro:${nome}`)!;
    const ref = temOutros ? "os demais bairros" : nomeBairro.get(bairroReferencia)!;
    coeficientes.push({
      variavel: `bairro:${nome}`,
      efeitoPct: efeito(c),
      texto: `${nome} em vez de ${ref}: ${pct(efeito(c))} no preço`,
    });
  }

  return {
    finalidade: fin,
    variaveis,
    beta,
    inversa,
    s,
    gl,
    r2,
    amostra: n,
    tipos,
    tipoReferencia,
    bairros: new Map(bairrosDummy.map((bd) => [bd, nomeBairro.get(bd)!])),
    bairroReferencia,
    temOutros,
    medias,
    coeficientes,
  };
}

function vetor(
  variaveis: string[],
  bairrosDummy: string[],
  a: { tipo: TipoImovel; bairro: string; area: number; quartos: number; suites: number; vagas: number },
): number[] {
  const bairro = normalizarTexto(a.bairro);
  const comDummy = bairrosDummy.includes(bairro);
  return variaveis.map((v) => {
    if (v === "intercepto") return 1;
    if (v === "logArea") return Math.log(a.area);
    if (v === "quartos") return a.quartos;
    if (v === "suites") return a.suites;
    if (v === "vagas") return a.vagas;
    if (v.startsWith("tipo:")) return a.tipo === v.slice(5) ? 1 : 0;
    return comDummy && normalizarTexto(v.slice(7)) === bairro ? 1 : 0;
  });
}

/**
 * Valor estimado (mediana na escala de preço) e intervalo de predição de 80%.
 * Null quando o tipo não está no modelo ou quando o bairro não tem amostra e não há grupo "outros".
 * Quartos, suítes e vagas não informados entram pela média do acervo.
 */
export function estimarHedonico(m: ModeloHedonico, e: EntradaHedonica): EstimativaHedonica | null {
  if (!m.tipos.includes(e.tipo) || !(e.area > 0)) return null;
  const bairro = normalizarTexto(e.bairro);
  const conhecido = m.bairros.has(bairro) || (!m.temOutros && bairro === m.bairroReferencia);
  if (!conhecido && !m.temOutros) return null;
  const x = vetor(m.variaveis, [...m.bairros.keys()], {
    tipo: e.tipo,
    bairro: e.bairro,
    area: e.area,
    quartos: e.quartos ?? m.medias.quartos,
    suites: e.suites ?? m.medias.suites,
    vagas: e.vagas ?? m.medias.vagas,
  });
  const lnm2 = x.reduce((s, v, j) => s + v * m.beta[j]!, 0);
  let h = 0;
  for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) h += x[i]! * m.inversa[i]![j]! * x[j]!;
  const meia = quantilT(1 - (1 - NIVEL) / 2, m.gl) * m.s * Math.sqrt(1 + Math.max(0, h));
  const precoM2 = Math.exp(lnm2);
  return {
    valorEstimado: precoM2 * e.area,
    faixa80: { min: Math.exp(lnm2 - meia) * e.area, max: Math.exp(lnm2 + meia) * e.area },
    precoM2,
    r2: m.r2,
    amostra: m.amostra,
    coeficientes: m.coeficientes,
    metodo: `Modelo hedônico: regressão do log do preço por m² (${m.amostra} anúncios de ${m.finalidade === "venda" ? "venda" : "aluguel"} do acervo, R² ${m.r2.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}), intervalo de predição de 80%`,
    aviso: AVISO_HEDONICO,
  };
}
