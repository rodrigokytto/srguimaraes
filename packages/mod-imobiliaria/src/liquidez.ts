import { areaHedonica, estimarHedonico, type ModeloHedonico, treinarHedonico } from "./hedonico.ts";
import type { RegistroBusca } from "./inteligencia.ts";
import { indicadoresMercado } from "./mercado.ts";
import { atendeFiltros, normalizarTexto, precoReferencia } from "./regras.ts";
import type { Finalidade, Imovel, Lead } from "./tipos.ts";

/**
 * Score de liquidez explicável por imóvel publicado: probabilidade de vender (ou alugar) em 30, 60 e 90 dias
 * e os fatores que puxam para cima ou para baixo.
 *
 * Dois métodos, sempre declarados no resultado:
 *  - "modelo": com 200 ou mais negócios fechados (imóveis que saíram do ar como vendidos/alugados) na finalidade,
 *    regressão logística de tempo discreto (hazard por período de 30 dias), ajustada por gradiente, com validação
 *    em 20% dos imóveis separados por hash do id (Brier score contra a taxa média);
 *  - "estimativa_preliminar": com menos eventos, fórmula de sobrevivência exponencial explícita. A taxa mensal de
 *    base vem dos próprios negócios fechados (eventos ÷ meses de exposição) com uma premissa inicial que pesa
 *    como 1 evento em 6 meses (venda) ou em 2 meses (aluguel); os fatores multiplicam essa taxa pelos pesos
 *    declarados em PESOS_PRELIMINARES.
 * Base: anúncios e negócios do próprio acervo; a data de saída é a última atualização do imóvel vendido/alugado.
 */

export const MINIMO_EVENTOS_MODELO = 200;
export const TEXTO_PRELIMINAR = "estimativa preliminar: poucos negócios fechados para calibrar";
const DIA = 86_400_000;
const PERIODO = 30;

/** Pesos (no log da taxa) da estimativa preliminar. Premissas declaradas, não calibradas. */
export const PESOS_PRELIMINARES = {
  /** Por meia largura da faixa de 80% acima do estimado (1 = no teto da faixa). */
  preco: -0.7,
  /** Percentil de dias no mercado entre os pares do bairro, centrado em 0,5. */
  dias: -0.6,
  fotosPoucas: -0.3,
  fotosMuitas: 0.1,
  /** Por unidade de log da razão entre visualizações e a mediana do acervo. */
  visualizacoes: 0.15,
  /** Por pedido no imóvel (até 5). */
  pedidos: 0.2,
  /** Por visita (até 3). */
  visitas: 0.35,
  /** Por unidade de log(1 + buscas dos últimos 30 dias que o imóvel atende). */
  procura: 0.1,
} as const;

/** Premissa inicial da taxa mensal: pesa como 1 negócio em N meses de exposição. */
const PRIOR_MESES: Record<Finalidade, number> = { venda: 6, aluguel: 2 };

export type MetodoLiquidez = "modelo" | "estimativa_preliminar";

export interface FatorLiquidez {
  fator: "preco" | "dias_no_mercado" | "fotos" | "visualizacoes" | "pedidos" | "visitas" | "procura";
  efeito: "aumenta" | "reduz" | "neutro";
  /** Efeito multiplicativo na taxa (ou nas chances, no método "modelo"), em %. */
  impactoPct: number;
  texto: string;
}

export interface LiquidezImovel {
  imovelId: string;
  codigo: string;
  titulo: string;
  bairro: string;
  finalidade: Finalidade;
  preco: number | null;
  diasNoMercado: number;
  probabilidade: { d30: number; d60: number; d90: number };
  /** 0 a 100: probabilidade em 90 dias. */
  score: number;
  fatores: FatorLiquidez[];
  metodo: MetodoLiquidez;
  observacao: string | null;
}

export interface ResumoMetodo {
  metodo: MetodoLiquidez;
  eventos: number;
  observacao: string | null;
  /** Só no método "modelo": Brier na validação e o da taxa média, para comparar. */
  validacao: { brier: number; brierReferencia: number; linhas: number } | null;
}

export interface ResultadoLiquidez {
  itens: LiquidezImovel[];
  metodos: Record<Finalidade, ResumoMetodo>;
  aviso: string;
}

export interface EntradaLiquidez {
  imoveis: Imovel[];
  leads: Lead[];
  buscas?: RegistroBusca[];
  agora: Date;
  minimoEventos?: number;
}

interface Caracteristicas {
  posicaoPreco: number | null;
  referenciaPreco: "hedonico" | "mediana" | null;
  fotos: number;
  visualizacoes: number;
  pedidos: number;
  visitas: number;
  procura: number | null;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pct = (v: number) => `${v >= 0 ? "+" : "-"}${Math.abs(Math.round(v))}%`;
const sigmoide = (z: number) => 1 / (1 + Math.exp(-z));

function finalidadeDe(i: Imovel): Finalidade | null {
  if (i.status === "vendido") return "venda";
  if (i.status === "alugado") return "aluguel";
  if (precoReferencia(i, "venda")) return "venda";
  if (precoReferencia(i, "aluguel")) return "aluguel";
  return null;
}

const mediana = (v: number[]) => {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** Duração (dias) e se terminou em negócio. Null quando não há data de publicação ou é rascunho. */
function duracao(i: Imovel, agora: Date): { dias: number; evento: boolean } | null {
  if (!i.publicadoEm) return null;
  const inicio = i.publicadoEm.getTime();
  if (i.status === "vendido" || i.status === "alugado")
    return { dias: Math.max(0, (i.atualizadoEm.getTime() - inicio) / DIA), evento: true };
  if (i.status === "publicado" || i.status === "reservado")
    return { dias: Math.max(0, (agora.getTime() - inicio) / DIA), evento: false };
  if (i.status === "inativo") return { dias: Math.max(0, (i.atualizadoEm.getTime() - inicio) / DIA), evento: false };
  return null;
}

function hashFracao(id: string): number {
  let h = 2166136261;
  for (let k = 0; k < id.length; k++) {
    h ^= id.charCodeAt(k);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/** Regressão logística com gradiente (lote inteiro), L2 pequeno; X já padronizado, X[k][0] = 1. */
function ajustarLogistica(X: number[][], y: number[], iteracoes = 800, taxa = 0.5, l2 = 1e-3): number[] {
  const p = X[0]?.length ?? 0;
  const w = new Array<number>(p).fill(0);
  const media = y.reduce((s, v) => s + v, 0) / Math.max(1, y.length);
  w[0] = Math.log(clamp(media, 1e-4, 1 - 1e-4) / (1 - clamp(media, 1e-4, 1 - 1e-4)));
  const n = X.length;
  for (let it = 0; it < iteracoes; it++) {
    const g = new Array<number>(p).fill(0);
    for (let k = 0; k < n; k++) {
      const x = X[k]!;
      let z = 0;
      for (let j = 0; j < p; j++) z += w[j]! * x[j]!;
      const erro = sigmoide(z) - y[k]!;
      for (let j = 0; j < p; j++) g[j]! += erro * x[j]!;
    }
    for (let j = 0; j < p; j++) w[j]! -= taxa * (g[j]! / n + (j ? l2 * w[j]! : 0));
  }
  return w;
}

const NOMES_MODELO = ["intercepto", "duracao", "preco", "fotos", "visualizacoes", "pedidos", "visitas", "procura"];

function vetorModelo(c: Caracteristicas, periodo: number): number[] {
  return [
    1,
    Math.log(1 + periodo),
    clamp(c.posicaoPreco ?? 0, -3, 3),
    Math.log(1 + c.fotos),
    Math.log(1 + c.visualizacoes),
    Math.min(c.pedidos, 10),
    Math.min(c.visitas, 5),
    Math.log(1 + (c.procura ?? 0)),
  ];
}

interface ModeloLiquidez {
  w: number[];
  medias: number[];
  desvios: number[];
  validacao: { brier: number; brierReferencia: number; linhas: number };
}

function padronizar(X: number[][], medias: number[], desvios: number[]) {
  return X.map((x) => x.map((v, j) => (j === 0 ? 1 : (v - medias[j]!) / desvios[j]!)));
}

function treinarModeloLiquidez(linhas: { x: number[]; y: number; id: string }[]): ModeloLiquidez {
  const p = NOMES_MODELO.length;
  const medidas = (conj: { x: number[] }[]) => {
    const medias = new Array<number>(p).fill(0);
    const desvios = new Array<number>(p).fill(1);
    for (let j = 1; j < p; j++) {
      const v = conj.map((l) => l.x[j]!);
      const m = v.reduce((s, a) => s + a, 0) / Math.max(1, v.length);
      const dp = Math.sqrt(v.reduce((s, a) => s + (a - m) ** 2, 0) / Math.max(1, v.length));
      medias[j] = m;
      desvios[j] = dp > 1e-9 ? dp : 1;
    }
    return { medias, desvios };
  };
  const treino = linhas.filter((l) => hashFracao(l.id) >= 0.2);
  const valida = linhas.filter((l) => hashFracao(l.id) < 0.2);
  const mt = medidas(treino);
  const wt = ajustarLogistica(
    padronizar(
      treino.map((l) => l.x),
      mt.medias,
      mt.desvios,
    ),
    treino.map((l) => l.y),
  );
  const taxaTreino = treino.reduce((s, l) => s + l.y, 0) / Math.max(1, treino.length);
  let brier = 0;
  let brierReferencia = 0;
  const Xv = padronizar(
    valida.map((l) => l.x),
    mt.medias,
    mt.desvios,
  );
  for (let k = 0; k < valida.length; k++) {
    const prob = sigmoide(Xv[k]!.reduce((s, v, j) => s + v * wt[j]!, 0));
    brier += (prob - valida[k]!.y) ** 2;
    brierReferencia += (taxaTreino - valida[k]!.y) ** 2;
  }
  const nv = Math.max(1, valida.length);
  // Modelo final com todos os imóveis; a validação acima é a estimativa honesta do erro.
  const m = medidas(linhas);
  const w = ajustarLogistica(
    padronizar(
      linhas.map((l) => l.x),
      m.medias,
      m.desvios,
    ),
    linhas.map((l) => l.y),
  );
  return {
    w,
    medias: m.medias,
    desvios: m.desvios,
    validacao: { brier: brier / nv, brierReferencia: brierReferencia / nv, linhas: valida.length },
  };
}

export function calcularLiquidez(e: EntradaLiquidez): ResultadoLiquidez {
  const minimo = e.minimoEventos ?? MINIMO_EVENTOS_MODELO;
  const hedonicos: Record<Finalidade, ModeloHedonico | null> = {
    venda: treinarHedonico(e.imoveis, "venda"),
    aluguel: treinarHedonico(e.imoveis, "aluguel"),
  };
  const mercado = indicadoresMercado(e.imoveis);
  const pedidos = new Map<string, number>();
  const visitas = new Map<string, number>();
  for (const l of e.leads) {
    if (!l.imovelId || l.tipo === "simulacao") continue;
    pedidos.set(l.imovelId, (pedidos.get(l.imovelId) ?? 0) + 1);
    if (l.visita || ["visita_agendada", "proposta", "ganho"].includes(l.status))
      visitas.set(l.imovelId, (visitas.get(l.imovelId) ?? 0) + 1);
  }
  const buscas = e.buscas ?? null;

  const caracteristicas = (i: Imovel, fin: Finalidade): Caracteristicas => {
    let posicaoPreco: number | null = null;
    let referenciaPreco: Caracteristicas["referenciaPreco"] = null;
    const preco = precoReferencia(i, fin);
    const modelo = hedonicos[fin];
    const area = areaHedonica(i);
    const est = preco && modelo && area ? estimarHedonico(modelo, { ...i, area }) : null;
    if (preco && est) {
      // Em meias larguras da faixa de 80%: 0 = no estimado, 1 = no teto (ou no piso, se negativo).
      const meia = Math.log(est.faixa80.max / est.valorEstimado);
      posicaoPreco = meia > 0 ? Math.log(preco / est.valorEstimado) / meia : 0;
      referenciaPreco = "hedonico";
    } else if (fin === "venda") {
      const m = mercado.get(i.id);
      if (m) {
        posicaoPreco = Math.log(1 + m.diferencaPct / 100) / Math.log(1.25);
        referenciaPreco = "mediana";
      }
    }
    return {
      posicaoPreco,
      referenciaPreco,
      fotos: i.fotos.length,
      visualizacoes: i.visualizacoes,
      pedidos: pedidos.get(i.id) ?? 0,
      visitas: visitas.get(i.id) ?? 0,
      procura: buscas ? buscas.filter((b) => atendeFiltros(i, b.filtros)).length : null,
    };
  };

  const metodos = {} as Record<Finalidade, ResumoMetodo>;
  const modelos: Partial<Record<Finalidade, ModeloLiquidez>> = {};
  const taxaBase: Record<Finalidade, number> = { venda: 0, aluguel: 0 };
  for (const fin of ["venda", "aluguel"] as const) {
    const historico = e.imoveis
      .filter((i) => finalidadeDe(i) === fin)
      .map((i) => ({ i, d: duracao(i, e.agora) }))
      .filter((x): x is { i: Imovel; d: { dias: number; evento: boolean } } => x.d !== null);
    const eventos = historico.filter((x) => x.d.evento).length;
    const exposicaoMeses = historico.reduce((s, x) => s + x.d.dias / PERIODO, 0);
    taxaBase[fin] = (eventos + 1) / (exposicaoMeses + PRIOR_MESES[fin]);
    if (eventos >= minimo) {
      const linhas: { x: number[]; y: number; id: string }[] = [];
      for (const { i, d } of historico) {
        const c = caracteristicas(i, fin);
        const ultimo = Math.floor(d.dias / PERIODO);
        // Períodos completos sem negócio contam como 0; o período em que vendeu conta como 1.
        for (let k = 0; k < ultimo; k++) linhas.push({ x: vetorModelo(c, k), y: 0, id: i.id });
        if (d.evento) linhas.push({ x: vetorModelo(c, ultimo), y: 1, id: i.id });
      }
      const m = treinarModeloLiquidez(linhas);
      modelos[fin] = m;
      metodos[fin] = { metodo: "modelo", eventos, observacao: null, validacao: m.validacao };
    } else {
      metodos[fin] = { metodo: "estimativa_preliminar", eventos, observacao: TEXTO_PRELIMINAR, validacao: null };
    }
  }

  // Percentil de dias no mercado entre os publicados do mesmo bairro (com 3 ou mais); senão, do acervo todo.
  const publicados = e.imoveis.filter((i) => i.status === "publicado" && finalidadeDe(i));
  const diasDe = (i: Imovel) => Math.max(0, (e.agora.getTime() - (i.publicadoEm ?? i.criadoEm).getTime()) / DIA);
  const porBairro = new Map<string, number[]>();
  for (const i of publicados) {
    const b = normalizarTexto(i.bairro);
    porBairro.set(b, [...(porBairro.get(b) ?? []), diasDe(i)]);
  }
  const todosDias = publicados.map(diasDe);
  const medianaViews = mediana(publicados.map((i) => i.visualizacoes));
  const percentil = (i: Imovel) => {
    const pares =
      (porBairro.get(normalizarTexto(i.bairro))?.length ?? 0) >= 3
        ? porBairro.get(normalizarTexto(i.bairro))!
        : todosDias;
    const d = diasDe(i);
    const abaixo = pares.filter((x) => x < d).length;
    const iguais = pares.filter((x) => x === d).length;
    return { valor: (abaixo + iguais / 2) / Math.max(1, pares.length), noBairro: pares !== todosDias };
  };

  const itens: LiquidezImovel[] = publicados.map((i) => {
    const fin = finalidadeDe(i)!;
    const c = caracteristicas(i, fin);
    const dias = Math.round(diasDe(i));
    const pd = percentil(i);
    const metodo = metodos[fin].metodo;
    const fatores: FatorLiquidez[] = [];
    const fator = (f: FatorLiquidez["fator"], termo: number, texto: string) =>
      fatores.push({
        fator: f,
        efeito: Math.abs(termo) < 0.01 ? "neutro" : termo > 0 ? "aumenta" : "reduz",
        impactoPct: Math.round((Math.exp(termo) - 1) * 1000) / 10,
        texto,
      });
    const textoPreco =
      c.posicaoPreco === null
        ? "Sem referência de preço no acervo para comparar"
        : c.referenciaPreco === "hedonico"
          ? c.posicaoPreco > 1
            ? "Preço acima da faixa de 80% do modelo hedônico"
            : c.posicaoPreco < -1
              ? "Preço abaixo da faixa de 80% do modelo hedônico"
              : "Preço dentro da faixa de 80% do modelo hedônico"
          : "Preço comparado com a mediana do m² do bairro (amostra insuficiente para o modelo hedônico)";
    const textoDias = `${dias} dias no mercado (percentil ${Math.round(pd.valor * 100)} ${pd.noBairro ? "do bairro" : "do acervo"})`;
    const textoFotos = `${c.fotos} ${c.fotos === 1 ? "foto" : "fotos"}`;
    const textoViews = `${c.visualizacoes} visualizações (mediana do acervo: ${Math.round(medianaViews)})`;
    const textoPedidos = `${c.pedidos} ${c.pedidos === 1 ? "pedido" : "pedidos"} no imóvel`;
    const textoVisitas = `${c.visitas} ${c.visitas === 1 ? "visita" : "visitas"}`;
    const textoProcura =
      c.procura === null
        ? null
        : `${c.procura} ${c.procura === 1 ? "busca" : "buscas"} no site nos últimos 30 dias que ele atende`;

    let probabilidade: LiquidezImovel["probabilidade"];
    const modelo = modelos[fin];
    if (modelo) {
      const k0 = Math.floor(dias / PERIODO);
      const hazard = (k: number) => {
        const x = vetorModelo(c, k).map((v, j) => (j === 0 ? 1 : (v - modelo.medias[j]!) / modelo.desvios[j]!));
        return sigmoide(x.reduce((s, v, j) => s + v * modelo.w[j]!, 0));
      };
      const h = [hazard(k0), hazard(k0 + 1), hazard(k0 + 2)];
      probabilidade = {
        d30: h[0]!,
        d60: 1 - (1 - h[0]!) * (1 - h[1]!),
        d90: 1 - (1 - h[0]!) * (1 - h[1]!) * (1 - h[2]!),
      };
      const contrib = (j: number, k = k0) => {
        const x = vetorModelo(c, k);
        return (modelo.w[j]! * (x[j]! - modelo.medias[j]!)) / modelo.desvios[j]!;
      };
      fator("preco", c.posicaoPreco === null ? 0 : contrib(2), textoPreco);
      fator("dias_no_mercado", contrib(1), textoDias);
      fator("fotos", contrib(3), textoFotos);
      fator("visualizacoes", contrib(4), textoViews);
      fator("pedidos", contrib(5), textoPedidos);
      fator("visitas", contrib(6), textoVisitas);
      if (textoProcura) fator("procura", contrib(7), textoProcura);
    } else {
      const P = PESOS_PRELIMINARES;
      const termos = {
        preco: c.posicaoPreco === null ? 0 : P.preco * clamp(c.posicaoPreco, -2, 3),
        dias: P.dias * (pd.valor - 0.5),
        fotos: c.fotos < 5 ? P.fotosPoucas : c.fotos >= 10 ? P.fotosMuitas : 0,
        visualizacoes: P.visualizacoes * clamp(Math.log((1 + c.visualizacoes) / (1 + medianaViews)), -2, 2),
        pedidos: P.pedidos * Math.min(c.pedidos, 5),
        visitas: P.visitas * Math.min(c.visitas, 3),
        procura: c.procura === null ? 0 : P.procura * Math.log(1 + c.procura),
      };
      const taxa = taxaBase[fin] * Math.exp(Object.values(termos).reduce((s, v) => s + v, 0));
      const prob = (dd: number) => 1 - Math.exp((-taxa * dd) / PERIODO);
      probabilidade = { d30: prob(30), d60: prob(60), d90: prob(90) };
      fator("preco", termos.preco, textoPreco);
      fator("dias_no_mercado", termos.dias, textoDias);
      fator("fotos", termos.fotos, textoFotos);
      fator("visualizacoes", termos.visualizacoes, textoViews);
      fator("pedidos", termos.pedidos, textoPedidos);
      fator("visitas", termos.visitas, textoVisitas);
      if (textoProcura) fator("procura", termos.procura, textoProcura);
    }
    const arred = (v: number) => Math.round(clamp(v, 0, 1) * 1000) / 1000;
    fatores.sort((a, b) => Math.abs(b.impactoPct) - Math.abs(a.impactoPct));
    for (const f of fatores) f.texto = `${f.texto} (${pct(f.impactoPct)})`;
    return {
      imovelId: i.id,
      codigo: i.codigo,
      titulo: i.titulo,
      bairro: i.bairro,
      finalidade: fin,
      preco: precoReferencia(i, fin),
      diasNoMercado: dias,
      probabilidade: { d30: arred(probabilidade.d30), d60: arred(probabilidade.d60), d90: arred(probabilidade.d90) },
      score: Math.round(clamp(probabilidade.d90, 0, 1) * 100),
      fatores,
      metodo,
      observacao: metodos[fin].observacao,
    };
  });

  return {
    itens,
    metodos,
    aviso:
      "Probabilidade estimada com anúncios e negócios do próprio acervo; preços anunciados, não transações. Use como prioridade de trabalho, não como promessa ao proprietário.",
  };
}
