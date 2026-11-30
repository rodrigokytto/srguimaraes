import { z } from "zod";
import { diasEntre, hojeCuiaba, somarDias } from "./datas.ts";

/*
 * Inteligência da ótica em funções puras: previsão de estoque, recompra, recomendação de armação,
 * crediário e métricas. Nenhuma função recebe valores de receita — só ids, datas, quantidades e preços.
 */

const arred = (v: number, casas = 1) => Math.round(v * 10 ** casas) / 10 ** casas;

// ---------- Estoque: demanda intermitente (Croston/SBA) ----------

/**
 * Croston com a correção de Syntetos–Boylan (SBA): adequada para itens que vendem pouco e de vez em quando,
 * como armações. Recebe a demanda por período (ex.: semana) e devolve a previsão por período.
 */
export function crostonSba(serie: number[], alfa = 0.1): number {
  let z: number | null = null;
  let p: number | null = null;
  let q = 1;
  for (const d of serie) {
    if (d > 0) {
      z = z === null ? d : z + alfa * (d - z);
      p = p === null ? q : p + alfa * (q - p);
      q = 1;
    } else q++;
  }
  if (z === null || p === null) return 0;
  return (1 - alfa / 2) * (z / p);
}

export interface MovimentoEstoque {
  lojaId: string;
  produtoId: string;
  tipo: "entrada" | "venda" | "devolucao" | "transferencia" | "ajuste";
  quantidade: number;
  referencia: string;
  em: string;
}
export interface ProdutoEstoque {
  id: string;
  codigo: string;
  descricao: string;
  tipo: "armacao" | "lente";
  custoCentavos: number;
  precoVendaCentavos: number;
  ativo: boolean;
}
export interface SaldoLoja {
  lojaId: string;
  produtoId: string;
  quantidade: number;
}

export interface ItemInteligencia {
  lojaId: string;
  produtoId: string;
  codigo: string;
  descricao: string;
  tipo: ProdutoEstoque["tipo"];
  saldo: number;
  vendidos90Dias: number;
  /** Previsão de unidades por semana. */
  demandaSemanal: number;
  /** Dias que o saldo cobre no ritmo previsto (null = sem venda prevista). */
  coberturaDias: number | null;
  pontoPedido: number;
  comprarSugerido: number;
  ultimaVenda: string | null;
  diasSemVenda: number | null;
  parado: boolean;
  valorParadoCentavos: number;
  situacao: "falta" | "repor" | "ok" | "excesso" | "parado" | "sem_giro";
}
export interface TransferenciaSugerida {
  produtoId: string;
  codigo: string;
  descricao: string;
  origemId: string;
  destinoId: string;
  quantidade: number;
  motivo: string;
}

/**
 * Estoque inteligente por loja e produto: demanda prevista, cobertura, ponto de pedido, itens parados
 * (sem venda há mais de 180 dias com saldo) e transferências entre lojas antes de comprar.
 */
export function inteligenciaEstoque(p: {
  hoje: string;
  produtos: ProdutoEstoque[];
  saldos: SaldoLoja[];
  movimentos: MovimentoEstoque[];
  /** Prazo médio de reposição do fornecedor, em dias corridos. */
  prazoReposicaoDias?: number;
  semanas?: number;
}): { itens: ItemInteligencia[]; transferencias: TransferenciaSugerida[] } {
  const semanas = p.semanas ?? 26;
  const lt = p.prazoReposicaoDias ?? 15;
  const produtos = new Map(p.produtos.map((x) => [x.id, x]));
  const series = new Map<string, number[]>();
  const vendidos90 = new Map<string, number>();
  const ultimaVenda = new Map<string, string>();
  const ultimaEntrada = new Map<string, string>();
  const inicio = somarDias(p.hoje, -semanas * 7);
  const k = (lojaId: string, produtoId: string) => `${lojaId}:${produtoId}`;
  for (const m of p.movimentos) {
    const chave = k(m.lojaId, m.produtoId);
    const dia = hojeCuiaba(new Date(m.em));
    if (m.tipo === "entrada" && (!ultimaEntrada.get(chave) || dia > ultimaEntrada.get(chave)!))
      ultimaEntrada.set(chave, dia);
    // Venda líquida: a devolução de cancelamento/devolução desfaz a venda na semana em que acontece.
    const vendido =
      m.tipo === "venda"
        ? -m.quantidade
        : m.tipo === "devolucao" && /^(cancelamento|devolucao):/.test(m.referencia)
          ? -m.quantidade
          : 0;
    if (!vendido) continue;
    if (m.tipo === "venda" && (!ultimaVenda.get(chave) || dia > ultimaVenda.get(chave)!)) ultimaVenda.set(chave, dia);
    if (dia > somarDias(p.hoje, -90)) vendidos90.set(chave, (vendidos90.get(chave) ?? 0) + vendido);
    if (dia <= inicio || dia > p.hoje) continue;
    const semana = Math.min(semanas - 1, Math.floor(diasEntre(inicio, dia) / 7));
    const s = series.get(chave) ?? new Array(semanas).fill(0);
    s[semana] = (s[semana] ?? 0) + vendido;
    series.set(chave, s);
  }
  const itens: ItemInteligencia[] = [];
  for (const saldo of p.saldos) {
    const prod = produtos.get(saldo.produtoId);
    if (!prod) continue;
    const chave = k(saldo.lojaId, saldo.produtoId);
    const serie = (series.get(chave) ?? new Array(semanas).fill(0)).map((v) => Math.max(0, v));
    const demanda = crostonSba(serie);
    const diaria = demanda / 7;
    const cobertura = diaria > 0 ? Math.floor(saldo.quantidade / diaria) : null;
    const pontoPedido = Math.ceil(diaria * (lt + 7));
    const comprar =
      diaria > 0 && saldo.quantidade < pontoPedido ? Math.ceil(pontoPedido + diaria * 30 - saldo.quantidade) : 0;
    const uv = ultimaVenda.get(chave) ?? null;
    const referenciaIdade = uv ?? ultimaEntrada.get(chave) ?? null;
    const diasSem = referenciaIdade ? diasEntre(referenciaIdade, p.hoje) : null;
    const parado = saldo.quantidade > 0 && diasSem !== null && diasSem > 180;
    const situacao: ItemInteligencia["situacao"] = parado
      ? "parado"
      : saldo.quantidade <= 0 && diaria > 0
        ? "falta"
        : comprar > 0
          ? "repor"
          : cobertura !== null && cobertura > 120
            ? "excesso"
            : diaria === 0 && saldo.quantidade > 0
              ? "sem_giro"
              : "ok";
    if (saldo.quantidade <= 0 && diaria === 0 && !prod.ativo) continue;
    itens.push({
      lojaId: saldo.lojaId,
      produtoId: prod.id,
      codigo: prod.codigo,
      descricao: prod.descricao,
      tipo: prod.tipo,
      saldo: saldo.quantidade,
      vendidos90Dias: vendidos90.get(chave) ?? 0,
      demandaSemanal: arred(demanda, 2),
      coberturaDias: cobertura,
      pontoPedido,
      comprarSugerido: comprar,
      ultimaVenda: uv,
      diasSemVenda: diasSem,
      parado,
      valorParadoCentavos: parado ? saldo.quantidade * prod.custoCentavos : 0,
      situacao,
    });
  }
  // Transferência antes de compra: quem sobra (parado, excesso ou sem giro) cede para quem falta.
  const transferencias: TransferenciaSugerida[] = [];
  const porProduto = new Map<string, ItemInteligencia[]>();
  for (const i of itens) porProduto.set(i.produtoId, [...(porProduto.get(i.produtoId) ?? []), i]);
  for (const [, lista] of porProduto) {
    const precisam = lista
      .filter((i) => i.situacao === "falta" || i.situacao === "repor")
      .map((i) => ({ i, falta: Math.max(1, Math.ceil((i.demandaSemanal / 7) * 60) - i.saldo) }))
      .sort((a, b) => b.falta - a.falta);
    const sobram = lista
      .filter((i) => i.situacao === "parado" || i.situacao === "excesso" || i.situacao === "sem_giro")
      .map((i) => ({
        i,
        sobra: i.saldo - Math.max(i.tipo === "armacao" ? 1 : 0, Math.ceil((i.demandaSemanal / 7) * 60)),
      }))
      .filter((x) => x.sobra > 0)
      .sort((a, b) => b.sobra - a.sobra);
    for (const n of precisam)
      for (const s of sobram) {
        if (n.falta <= 0) break;
        const q = Math.min(n.falta, s.sobra);
        if (q <= 0) continue;
        transferencias.push({
          produtoId: n.i.produtoId,
          codigo: n.i.codigo,
          descricao: n.i.descricao,
          origemId: s.i.lojaId,
          destinoId: n.i.lojaId,
          quantidade: q,
          motivo:
            s.i.situacao === "parado"
              ? `Parado há ${s.i.diasSemVenda} dias na origem; vende no destino.`
              : `Sobra na origem (${s.i.coberturaDias ?? "sem"} dias de cobertura); falta no destino.`,
        });
        n.falta -= q;
        s.sobra -= q;
        n.i.comprarSugerido = Math.max(0, n.i.comprarSugerido - q);
      }
  }
  const ordem = { falta: 0, repor: 1, parado: 2, excesso: 3, sem_giro: 4, ok: 5 } as const;
  itens.sort(
    (a, b) =>
      ordem[a.situacao] - ordem[b.situacao] ||
      b.valorParadoCentavos - a.valorParadoCentavos ||
      a.codigo.localeCompare(b.codigo),
  );
  return { itens, transferencias };
}

// ---------- Recompra preditiva ----------

export interface CompraCliente {
  pessoaId: string;
  lojaId: string;
  criadaEm: string;
  status: "aberta" | "paga" | "cancelada" | "devolvida";
  totalCentavos: number;
}
export interface PrevisaoRecompra {
  pessoaId: string;
  lojaId: string;
  ultimaCompra: string;
  compras: number;
  intervaloTipicoDias: number;
  diasDesdeUltima: number;
  /** Chance de o cliente estar na janela de troca agora (0 a 1). */
  probabilidade: number;
  momento: "agora" | "em_breve" | "cedo" | "reativar";
  ticketMedioCentavos: number;
  motivos: string[];
}

/** Janela de troca de óculos quando o cliente só comprou uma vez (cerca de 21 meses). */
export const INTERVALO_PADRAO_DIAS = 640;
/** Intervalos menores que isto são complemento da mesma compra (ex.: solar depois do grau), não recompra. */
const INTERVALO_MINIMO_DIAS = 60;
/** Abaixo deste número de intervalos gravados, o ajuste não é confiável: usa a regra simples, rotulada. */
export const AMOSTRAS_MINIMAS_WEIBULL = 20;

export type ModeloRecompra =
  | { origem: "mle"; beta: number; eta: number; amostras: number; descricao: string }
  | { origem: "regra"; amostras: number; minimoAmostras: number; descricao: string };

/**
 * Ajuste de Weibull (forma β, escala η) por máxima verossimilhança aos intervalos entre compras gravados.
 * Resolve ∂ℓ/∂β = 0 por Newton-Raphson: Σxᵝ·ln x / Σxᵝ − 1/β − média(ln x) = 0, e η = (Σxᵝ/n)^(1/β).
 * Intervalos em dias (> 0). Retorna null se não convergir.
 */
export function ajustarWeibull(intervalos: number[]): { beta: number; eta: number } | null {
  const x = intervalos.filter((v) => Number.isFinite(v) && v > 0);
  if (x.length < 2) return null;
  // Escala pela média para estabilidade numérica; η volta na escala original no fim.
  const media = x.reduce((s, v) => s + v, 0) / x.length;
  const y = x.map((v) => v / media);
  const ln = y.map((v) => Math.log(v));
  const mediaLn = ln.reduce((s, v) => s + v, 0) / y.length;
  if (ln.every((v) => Math.abs(v - mediaLn) < 1e-12)) return null; // todos iguais: forma indefinida
  let beta = 1.2;
  for (let i = 0; i < 100; i++) {
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    for (let k = 0; k < y.length; k++) {
      const p = y[k]! ** beta;
      s0 += p;
      s1 += p * ln[k]!;
      s2 += p * ln[k]! * ln[k]!;
    }
    const g = s1 / s0 - 1 / beta - mediaLn;
    const dg = (s2 * s0 - s1 * s1) / (s0 * s0) + 1 / (beta * beta);
    const proximo = Math.min(50, Math.max(0.05, beta - g / dg));
    if (Math.abs(proximo - beta) < 1e-9) {
      beta = proximo;
      const eta = media * (y.reduce((s, v) => s + v ** beta, 0) / y.length) ** (1 / beta);
      return { beta, eta };
    }
    beta = proximo;
  }
  return null;
}

/** Intervalos entre compras (dias) de todos os clientes, um por par de compras consecutivas em dias distintos. */
export function intervalosDeRecompra(compras: CompraCliente[]): number[] {
  const porPessoa = new Map<string, Set<string>>();
  for (const c of compras) {
    if (c.status === "cancelada" || c.status === "devolvida") continue;
    const dias = porPessoa.get(c.pessoaId) ?? new Set<string>();
    dias.add(hojeCuiaba(new Date(c.criadaEm)));
    porPessoa.set(c.pessoaId, dias);
  }
  const saida: number[] = [];
  for (const dias of porPessoa.values()) {
    const d = [...dias].sort();
    for (let i = 1; i < d.length; i++) {
      const intervalo = diasEntre(d[i - 1]!, d[i]!);
      if (intervalo >= INTERVALO_MINIMO_DIAS) saida.push(intervalo);
    }
  }
  return saida;
}

/** Modelo da empresa: Weibull ajustado com amostra suficiente; senão a regra simples, dita como regra. */
export function modeloDeRecompra(compras: CompraCliente[], minimo = AMOSTRAS_MINIMAS_WEIBULL): ModeloRecompra {
  const intervalos = intervalosDeRecompra(compras);
  const ajuste = intervalos.length >= minimo ? ajustarWeibull(intervalos) : null;
  if (ajuste)
    return {
      origem: "mle",
      beta: Math.round(ajuste.beta * 1000) / 1000,
      eta: Math.round(ajuste.eta),
      amostras: intervalos.length,
      descricao: `Weibull ajustado por máxima verossimilhança a ${intervalos.length} intervalos de recompra gravados (forma ${ajuste.beta.toFixed(2).replace(".", ",")}, escala ${Math.round(ajuste.eta)} dias).`,
    };
  return {
    origem: "regra",
    amostras: intervalos.length,
    minimoAmostras: minimo,
    descricao: `Regra simples: só ${intervalos.length} intervalo(s) de recompra gravado(s) (mínimo ${minimo} para ajustar). Usa o intervalo típico de cada cliente com forma 2, ou ${INTERVALO_PADRAO_DIAS} dias na primeira compra.`,
  };
}

/**
 * Probabilidade de recompra P = 1 − e^(−(t/η)^β), com t = dias desde a última compra.
 * Com o modelo ajustado ("mle"), β e η vêm dos intervalos gravados da empresa. Na regra simples, β = 2 e
 * η = intervalo típico do próprio cliente (ou a janela padrão na primeira compra).
 * Muito além do dobro da escala, o cliente vira "reativar".
 */
export function preverRecompra(p: {
  hoje: string;
  compras: CompraCliente[];
  lojaId?: string;
  modelo?: ModeloRecompra;
}): PrevisaoRecompra[] {
  const modelo = p.modelo ?? {
    origem: "regra" as const,
    amostras: 0,
    minimoAmostras: AMOSTRAS_MINIMAS_WEIBULL,
    descricao: "",
  };
  const porPessoa = new Map<string, CompraCliente[]>();
  for (const c of p.compras) {
    if (c.status === "cancelada" || c.status === "devolvida") continue;
    porPessoa.set(c.pessoaId, [...(porPessoa.get(c.pessoaId) ?? []), c]);
  }
  const saida: PrevisaoRecompra[] = [];
  for (const [pessoaId, lista] of porPessoa) {
    const datas = [...new Set(lista.map((c) => hojeCuiaba(new Date(c.criadaEm))))].sort();
    const ultima = datas.at(-1)!;
    const ultimaCompra = lista.filter((c) => hojeCuiaba(new Date(c.criadaEm)) === ultima).at(-1)!;
    if (p.lojaId && ultimaCompra.lojaId !== p.lojaId) continue;
    const intervalos = datas
      .slice(1)
      .map((d, i) => diasEntre(datas[i]!, d))
      .filter((d) => d >= INTERVALO_MINIMO_DIAS);
    const ordenados = [...intervalos].sort((a, b) => a - b);
    const mediana = ordenados.length ? ordenados[Math.floor(ordenados.length / 2)]! : INTERVALO_PADRAO_DIAS;
    const lambda = modelo.origem === "mle" ? modelo.eta : Math.min(1500, Math.max(180, mediana));
    const forma = modelo.origem === "mle" ? modelo.beta : 2;
    const t = diasEntre(ultima, p.hoje);
    const prob = 1 - Math.exp(-((t / lambda) ** forma));
    const momento: PrevisaoRecompra["momento"] =
      t > 2 * lambda ? "reativar" : prob >= 0.6 ? "agora" : prob >= 0.35 ? "em_breve" : "cedo";
    const ticket = Math.round(lista.reduce((s, c) => s + c.totalCentavos, 0) / lista.length);
    const motivos = [
      `Última compra há ${t} dias.`,
      modelo.origem === "mle"
        ? `Modelo da ótica: metade dos clientes volta em cerca de ${Math.round(lambda * Math.LN2 ** (1 / forma))} dias.`
        : intervalos.length
          ? `Costuma voltar a cada ${mediana} dias (${datas.length} compras).`
          : "Primeira compra: usa a janela típica de troca, cerca de 21 meses.",
    ];
    if (momento === "reativar") motivos.push("Passou do dobro do intervalo: campanha de reativação, não de lembrete.");
    saida.push({
      pessoaId,
      lojaId: ultimaCompra.lojaId,
      ultimaCompra: ultima,
      compras: datas.length,
      intervaloTipicoDias: lambda,
      diasDesdeUltima: t,
      probabilidade: Math.round(prob * 100) / 100,
      momento,
      ticketMedioCentavos: ticket,
      motivos,
    });
  }
  const ordem = { agora: 0, em_breve: 1, reativar: 2, cedo: 3 } as const;
  return saida.sort(
    (a, b) =>
      ordem[a.momento] - ordem[b.momento] || b.probabilidade - a.probabilidade || a.pessoaId.localeCompare(b.pessoaId),
  );
}

// ---------- Atributos de armação, recomendação e parecidas ----------

export const FORMATOS_ARMACAO = [
  "retangular",
  "quadrado",
  "redondo",
  "oval",
  "gatinho",
  "aviador",
  "hexagonal",
  "geometrico",
] as const;
export const MATERIAIS_ARMACAO = ["acetato", "metal", "titanio", "tr90", "misto"] as const;
export const ESTILOS_ARMACAO = ["classico", "moderno", "esportivo", "minimalista", "marcante"] as const;
export const PUBLICOS_ARMACAO = ["feminino", "masculino", "unissex", "infantil"] as const;
export const FORMATOS_ROSTO = ["oval", "redondo", "quadrado", "coracao", "losango", "oblongo"] as const;
export type FormatoRosto = (typeof FORMATOS_ROSTO)[number];

export const atributosArmacao = z
  .object({
    formato: z.enum(FORMATOS_ARMACAO),
    material: z.enum(MATERIAIS_ARMACAO),
    estilo: z.enum(ESTILOS_ARMACAO),
    publico: z.enum(PUBLICOS_ARMACAO),
    cor: z.string().trim().min(2).max(40),
    larguraTotalMm: z.number().min(100).max(170).optional(),
    aroVerticalMm: z.number().min(15).max(70).optional(),
    /** Foto de frente com fundo transparente (PNG), usada no provador. Endereço https público do catálogo. */
    imagemUrl: z
      .string()
      .url()
      .refine((u) => u.startsWith("https://"), "Use um endereço https.")
      .optional(),
  })
  .strict();
export type AtributosArmacao = z.output<typeof atributosArmacao>;

/**
 * Formatos que costumam equilibrar cada rosto (convenção de visagismo do varejo óptico).
 * É sugestão de estilo da armação — nunca de lente ou de grau.
 */
export const EQUILIBRA: Record<FormatoRosto, readonly (typeof FORMATOS_ARMACAO)[number][]> = {
  oval: ["retangular", "quadrado", "aviador", "geometrico", "redondo", "gatinho"],
  redondo: ["retangular", "quadrado", "geometrico", "hexagonal"],
  quadrado: ["redondo", "oval", "aviador"],
  coracao: ["redondo", "oval", "aviador"],
  losango: ["oval", "gatinho", "redondo"],
  oblongo: ["quadrado", "redondo", "aviador"],
};
export const NOME_ROSTO: Record<FormatoRosto, string> = {
  oval: "oval",
  redondo: "redondo",
  quadrado: "quadrado",
  coracao: "coração (testa mais larga)",
  losango: "losango (maçãs largas)",
  oblongo: "alongado",
};

export interface ArmacaoCatalogo {
  id: string;
  codigo: string;
  descricao: string;
  marca: string;
  precoVendaCentavos: number;
  atributos: AtributosArmacao;
  saldoNaLoja: number;
}
export interface Recomendacao {
  produtoId: string;
  codigo: string;
  descricao: string;
  marca: string;
  precoVendaCentavos: number;
  saldoNaLoja: number;
  pontos: number;
  motivos: string[];
  imagemUrl: string | null;
  /** Para o provador desenhar a armação quando não há foto. */
  formato: AtributosArmacao["formato"];
  cor: string;
}

export const pedidoRecomendacao = z
  .object({
    lojaId: z.string().uuid(),
    formatoRosto: z.enum(FORMATOS_ROSTO).optional(),
    estilo: z.enum(ESTILOS_ARMACAO).optional(),
    publico: z.enum(PUBLICOS_ARMACAO).optional(),
    precoMaxCentavos: z.number().int().positive().optional(),
    /** Largura do rosto entre as têmporas, medida com régua na loja (opcional). */
    larguraRostoMm: z.number().min(100).max(170).optional(),
    /** Lente com adição pede aro mais alto: a tela informa o tipo, nunca o grau. */
    tipoLente: z.enum(["monofocal", "multifocal"]).optional(),
    somenteEmEstoque: z.boolean().default(true),
  })
  .strict();

/** Ranking explicado de armações. O vendedor e o cliente decidem; a lista só ordena e diz por quê. */
export function recomendarArmacoes(
  p: z.output<typeof pedidoRecomendacao>,
  catalogo: ArmacaoCatalogo[],
  limite = 8,
): Recomendacao[] {
  const saida: Recomendacao[] = [];
  for (const a of catalogo) {
    if (p.somenteEmEstoque && a.saldoNaLoja <= 0) continue;
    let pontos = 0;
    const motivos: string[] = [];
    const at = a.atributos;
    if (p.formatoRosto) {
      const lista = EQUILIBRA[p.formatoRosto];
      const pos = lista.indexOf(at.formato);
      if (pos >= 0) {
        pontos += 40 - pos * 4;
        motivos.push(`Formato ${at.formato} costuma equilibrar rosto ${NOME_ROSTO[p.formatoRosto]}.`);
      }
    }
    if (p.estilo && at.estilo === p.estilo) {
      pontos += 20;
      motivos.push(`Estilo ${at.estilo}, como pedido.`);
    }
    if (p.publico) {
      if (at.publico === p.publico) pontos += 15;
      else if (at.publico === "unissex" && p.publico !== "infantil") pontos += 10;
      else pontos -= 30;
    }
    if (p.precoMaxCentavos) {
      if (a.precoVendaCentavos <= p.precoMaxCentavos) {
        pontos += 15;
        motivos.push("Dentro da faixa de preço.");
      } else pontos -= 25;
    }
    if (p.larguraRostoMm && at.larguraTotalMm) {
      const dif = Math.abs(at.larguraTotalMm - p.larguraRostoMm);
      if (dif <= 5) {
        pontos += 10;
        motivos.push(`Largura de ${at.larguraTotalMm} mm acompanha o rosto (${p.larguraRostoMm} mm).`);
      } else pontos -= Math.min(20, dif);
    }
    if (p.tipoLente === "multifocal") {
      if (at.aroVerticalMm && at.aroVerticalMm >= 30) {
        pontos += 10;
        motivos.push(`Aro de ${at.aroVerticalMm} mm de altura comporta lente com adição.`);
      } else if (at.aroVerticalMm) pontos -= 30;
    }
    if (a.saldoNaLoja > 0) {
      pontos += 5;
      motivos.push(`${a.saldoNaLoja} em estoque na loja.`);
    }
    saida.push({
      produtoId: a.id,
      codigo: a.codigo,
      descricao: a.descricao,
      marca: a.marca,
      precoVendaCentavos: a.precoVendaCentavos,
      saldoNaLoja: a.saldoNaLoja,
      pontos,
      motivos,
      imagemUrl: at.imagemUrl ?? null,
      formato: at.formato,
      cor: at.cor,
    });
  }
  return saida.sort((x, y) => y.pontos - x.pontos || x.precoVendaCentavos - y.precoVendaCentavos).slice(0, limite);
}

/** "Parecidas com esta": similaridade por atributos, com o motivo de cada aproximação. */
export function armacoesParecidas(base: ArmacaoCatalogo, catalogo: ArmacaoCatalogo[], limite = 6): Recomendacao[] {
  const b = base.atributos;
  return catalogo
    .filter((a) => a.id !== base.id)
    .map((a) => {
      const at = a.atributos;
      let pontos = 0;
      const motivos: string[] = [];
      if (at.formato === b.formato) {
        pontos += 3;
        motivos.push(`Mesmo formato (${at.formato}).`);
      }
      if (at.material === b.material) {
        pontos += 2;
        motivos.push(`Mesmo material (${at.material}).`);
      }
      if (at.estilo === b.estilo) {
        pontos += 2;
        motivos.push(`Mesmo estilo (${at.estilo}).`);
      }
      if (at.cor.toLowerCase() === b.cor.toLowerCase()) {
        pontos += 1;
        motivos.push(`Mesma cor (${at.cor}).`);
      }
      if (at.publico === b.publico || at.publico === "unissex") pontos += 1;
      if (at.larguraTotalMm && b.larguraTotalMm && Math.abs(at.larguraTotalMm - b.larguraTotalMm) <= 4) {
        pontos += 1;
        motivos.push("Largura parecida.");
      }
      if (Math.abs(a.precoVendaCentavos - base.precoVendaCentavos) <= base.precoVendaCentavos * 0.2) {
        pontos += 1;
        motivos.push("Preço parecido.");
      }
      return {
        produtoId: a.id,
        codigo: a.codigo,
        descricao: a.descricao,
        marca: a.marca,
        precoVendaCentavos: a.precoVendaCentavos,
        saldoNaLoja: a.saldoNaLoja,
        pontos,
        motivos,
        imagemUrl: at.imagemUrl ?? null,
        formato: at.formato,
        cor: at.cor,
      };
    })
    .filter((r) => r.pontos >= 3)
    .sort((x, y) => y.pontos - x.pontos || y.saldoNaLoja - x.saldoNaLoja)
    .slice(0, limite);
}

// ---------- Crediário no balcão (CDC art. 52) ----------

export interface CondicoesCrediario {
  /** Juros ao mês, em %, para o crediário da ótica. */
  taxaMensalPercent: number;
  parcelasMaximas: number;
  /** Até quantas parcelas sai sem juros (cartão da loja / promoção). */
  parcelasSemJuros: number;
}
export const CONDICOES_PADRAO: CondicoesCrediario = {
  taxaMensalPercent: 2.99,
  parcelasMaximas: 12,
  parcelasSemJuros: 3,
};

export const pedidoSimulacao = z
  .object({
    valorCentavos: z.number().int().positive().max(100_000_000),
    entradaCentavos: z.number().int().nonnegative().default(0),
    parcelas: z.number().int().min(1).max(36),
  })
  .strict();

/**
 * Simulação com as informações que o CDC (art. 52) exige na venda a prazo: preço à vista, juros ao mês,
 * taxa efetiva anual, número e valor das parcelas e total a pagar com e sem financiamento.
 * Não usa dado de saúde nem decide crédito: a análise segue na mesa de crédito.
 */
export function simularCrediario(entrada: z.input<typeof pedidoSimulacao>, c: CondicoesCrediario) {
  const p = pedidoSimulacao.parse(entrada);
  if (p.entradaCentavos >= p.valorCentavos) throw new Error("A entrada cobre o valor todo: não há o que parcelar.");
  if (p.parcelas > c.parcelasMaximas) throw new Error(`O crediário vai até ${c.parcelasMaximas} parcelas.`);
  const financiado = p.valorCentavos - p.entradaCentavos;
  const semJuros = p.parcelas <= c.parcelasSemJuros || c.taxaMensalPercent === 0;
  const i = semJuros ? 0 : c.taxaMensalPercent / 100;
  const parcela = i === 0 ? financiado / p.parcelas : (financiado * i) / (1 - (1 + i) ** -p.parcelas);
  const parcelaCentavos = Math.ceil(parcela);
  const totalPrazo = p.entradaCentavos + parcelaCentavos * p.parcelas;
  const taxaAnual = i === 0 ? 0 : ((1 + i) ** 12 - 1) * 100;
  return {
    precoAVistaCentavos: p.valorCentavos,
    entradaCentavos: p.entradaCentavos,
    valorFinanciadoCentavos: financiado,
    parcelas: p.parcelas,
    parcelaCentavos,
    jurosMensalPercent: semJuros ? 0 : c.taxaMensalPercent,
    taxaEfetivaAnualPercent: arred(taxaAnual, 2),
    jurosTotalCentavos: totalPrazo - p.valorCentavos,
    totalAPrazoCentavos: totalPrazo,
    semJuros,
    aviso:
      "Simulação para informar o cliente (CDC art. 52). Sem tarifas e seguros; a aprovação do crediário depende da análise de crédito.",
  };
}

// ---------- Métricas ----------

export interface Metrica {
  chave: string;
  nome: string;
  valor: number | null;
  unidade: "%" | "dias" | "R$" | "vezes/ano" | "un";
  meta: string;
  referencia: string;
  ok: boolean | null;
  detalhe: string;
}

export function calcularMetricas(p: {
  hoje: string;
  periodoDias: number;
  vendas: CompraCliente[];
  vendasComLente: { pessoaId: string; criadaEm: string }[];
  receitasGravadas: { pessoaId: string; em: string }[];
  os: {
    status: string;
    prazoPrometido: string;
    criadaEm: string;
    historico: { acao: string; em: string }[];
    remontagem?: unknown;
  }[];
  estoque: ItemInteligencia[];
  custoVendido12mArmacoesCentavos: number;
  valorEstoqueArmacoesCentavos: number;
}): Metrica[] {
  const inicio = somarDias(p.hoje, -p.periodoDias);
  const dia = (iso: string) => hojeCuiaba(new Date(iso));
  const vendasPeriodo = p.vendas.filter(
    (v) => v.status !== "cancelada" && v.status !== "devolvida" && dia(v.criadaEm) > inicio,
  );
  const ticket = vendasPeriodo.length
    ? vendasPeriodo.reduce((s, v) => s + v.totalCentavos, 0) / vendasPeriodo.length
    : null;
  const receitas = p.receitasGravadas.filter((r) => dia(r.em) > inicio && dia(r.em) <= somarDias(p.hoje, -1));
  const convertidas = receitas.filter((r) =>
    p.vendasComLente.some(
      (v) => v.pessoaId === r.pessoaId && dia(v.criadaEm) >= dia(r.em) && diasEntre(dia(r.em), dia(v.criadaEm)) <= 30,
    ),
  );
  const conversao = receitas.length ? (convertidas.length / receitas.length) * 100 : null;
  const entregues = p.os.filter((o) => {
    const e = o.historico.find((h) => h.acao === "entregue");
    return e && dia(e.em) > inicio;
  });
  const noPrazo = entregues.filter((o) => {
    const recebida = o.historico.find((h) => h.acao === "conferida") ?? o.historico.find((h) => h.acao === "entregue");
    return recebida && dia(recebida.em) <= o.prazoPrometido;
  });
  const prazo = entregues.length ? (noPrazo.length / entregues.length) * 100 : null;
  const abertasPeriodo = p.os.filter((o) => dia(o.criadaEm) > inicio);
  const remontagens = abertasPeriodo.filter((o) => o.remontagem);
  const remontagem = abertasPeriodo.length ? (remontagens.length / abertasPeriodo.length) * 100 : null;
  const giro =
    p.valorEstoqueArmacoesCentavos > 0 ? p.custoVendido12mArmacoesCentavos / p.valorEstoqueArmacoesCentavos : null;
  const parados = p.estoque.filter((i) => i.parado);
  const valorParado = parados.reduce((s, i) => s + i.valorParadoCentavos, 0);
  const porPessoa = new Map<string, string[]>();
  for (const v of p.vendas)
    if (v.status !== "cancelada" && v.status !== "devolvida")
      porPessoa.set(v.pessoaId, [...(porPessoa.get(v.pessoaId) ?? []), dia(v.criadaEm)]);
  const elegiveis = [...porPessoa.values()].filter((d) => d.sort()[0]! <= somarDias(p.hoje, -365));
  const voltaram = elegiveis.filter((d) => d.some((x) => x > d[0]! && diasEntre(d[0]!, x) <= 730));
  const recompra = elegiveis.length ? (voltaram.length / elegiveis.length) * 100 : null;
  const pct = (v: number | null) => (v === null ? null : arred(v, 1));
  return [
    {
      chave: "conversao_receita",
      nome: "Receita que vira venda em 30 dias",
      valor: pct(conversao),
      unidade: "%",
      meta: "≥ 60%",
      referencia: "50% a 67% é bom no varejo óptico (EUA)",
      ok: conversao === null ? null : conversao >= 60,
      detalhe: `${convertidas.length} de ${receitas.length} receitas lançadas no período.`,
    },
    {
      chave: "os_no_prazo",
      nome: "OS pronta no prazo prometido",
      valor: pct(prazo),
      unidade: "%",
      meta: "≥ 95%",
      referencia: "sem referência pública no Brasil",
      ok: prazo === null ? null : prazo >= 95,
      detalhe: `${noPrazo.length} de ${entregues.length} OS entregues no período.`,
    },
    {
      chave: "remontagem",
      nome: "Remontagem",
      valor: pct(remontagem),
      unidade: "%",
      meta: "< 5%",
      referencia: "meta de 5%; média dos EUA perto de 15%",
      ok: remontagem === null ? null : remontagem < 5,
      detalhe: `${remontagens.length} de ${abertasPeriodo.length} OS abertas no período.`,
    },
    {
      chave: "ticket_medio",
      nome: "Ticket médio",
      valor: ticket === null ? null : Math.round(ticket) / 100,
      unidade: "R$",
      meta: "crescer sobre a linha de base",
      referencia: "medir na própria base",
      ok: null,
      detalhe: `${vendasPeriodo.length} vendas no período.`,
    },
    {
      chave: "giro_armacoes",
      nome: "Giro de armações",
      valor: giro === null ? null : arred(giro, 1),
      unidade: "vezes/ano",
      meta: "≥ 3",
      referencia: "pelo menos 3 vezes por ano",
      ok: giro === null ? null : giro >= 3,
      detalhe: "Custo das armações vendidas em 12 meses ÷ estoque atual a custo.",
    },
    {
      chave: "parados",
      nome: "Itens parados há mais de 180 dias",
      valor: parados.length,
      unidade: "un",
      meta: "−30% em 6 meses",
      referencia: "sem referência pública",
      ok: null,
      detalhe: `${(valorParado / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} a custo.`,
    },
    {
      chave: "recompra_24m",
      nome: "Clientes que voltaram em até 24 meses",
      valor: pct(recompra),
      unidade: "%",
      meta: "+20% sobre a linha de base",
      referencia: "sem referência pública no Brasil",
      ok: null,
      detalhe: `${voltaram.length} de ${elegiveis.length} clientes com a primeira compra há mais de 1 ano.`,
    },
  ];
}
