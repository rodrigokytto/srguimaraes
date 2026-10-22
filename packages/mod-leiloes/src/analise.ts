import { normalizarNome } from "./localidades.ts";
import { populacaoDe } from "./populacao.ts";
import {
  type FiltrosOportunidade,
  NOME_FONTE,
  NOME_MODALIDADE,
  NOME_TIPO,
  type Oportunidade,
  type ParametrosCusto,
  parametrosCusto,
  type TipoBem,
} from "./tipos.ts";

/**
 * Análise de cada oportunidade: custo total de arrematação, margem até o valor de avaliação,
 * riscos e uma nota de 0 a 100. Tudo calculado com os dados da fonte e parâmetros editáveis;
 * não substitui a leitura do edital e da matrícula.
 */

const DIA = 86_400_000;
const mediana = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length ? (s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2) : null;
};

export function areaReferencia(o: Pick<Oportunidade, "tipo" | "areaPrivativa" | "areaTerreno">): number | null {
  const a =
    o.tipo === "terreno" || o.tipo === "rural"
      ? (o.areaTerreno ?? o.areaPrivativa)
      : (o.areaPrivativa ?? o.areaTerreno);
  return a && a >= 10 ? a : null;
}

export const precoM2 = (o: Oportunidade) => {
  const a = areaReferencia(o);
  return a ? Math.round(o.preco / a) : null;
};

/** Leilão tem comissão do leiloeiro (em geral 5%); venda direta e licitação da Caixa, não. */
export function temComissao(o: Pick<Oportunidade, "modalidade">) {
  return ["leilao_sfi", "leilao_judicial", "leilao_extrajudicial"].includes(o.modalidade);
}

export interface Custos {
  preco: number;
  itbi: number;
  registro: number;
  comissao: number;
  debitos: number;
  desocupacao: number;
  reforma: number;
  total: number;
  /** Até onde se compara: avaliação da fonte ou referência de mercado. */
  referencia: number | null;
  referenciaFonte: "avaliacao" | "mercado" | null;
  margem: number | null;
  margemPct: number | null;
  parametros: ParametrosCusto;
}

/** Referência de mercado de fora da fonte (ex.: m² mediano do acervo da imobiliária na mesma cidade e tipo). */
/** Referência de mercado de fora da fonte; com bairro, tenta primeiro a mediana do bairro. */
export type ReferenciaMercado = (
  cidade: string,
  uf: string,
  tipo: TipoBem,
  bairro?: string,
) => { m2: number; amostra: number; fonte: string } | null;

export function calcularCustos(
  o: Oportunidade,
  parametros: Partial<ParametrosCusto> = {},
  mercado?: ReferenciaMercado,
): Custos {
  const p = parametrosCusto.parse(parametros);
  const pct = (v: number) => Math.round((o.preco * v) / 100);
  const itbi = pct(p.itbiPct);
  const registro = pct(p.registroPct);
  const comissao = temComissao(o) ? pct(p.comissaoLeiloeiroPct) : 0;
  const reforma = pct(p.reformaPct);
  const total = o.preco + itbi + registro + comissao + reforma + p.debitosEstimados + p.desocupacao;
  const area = areaReferencia(o);
  const m = mercado && area ? mercado(o.cidade, o.uf, o.tipo, o.bairro) : null;
  const referencia = m ? Math.round(m.m2 * area!) : o.avaliacao;
  const margem = referencia ? referencia - total : null;
  return {
    preco: o.preco,
    itbi,
    registro,
    comissao,
    debitos: p.debitosEstimados,
    desocupacao: p.desocupacao,
    reforma,
    total,
    referencia,
    referenciaFonte: m ? "mercado" : o.avaliacao ? "avaliacao" : null,
    margem,
    margemPct: margem !== null && referencia ? Math.round((margem / referencia) * 1000) / 10 : null,
    parametros: p,
  };
}

export interface Risco {
  nivel: "alto" | "medio" | "baixo";
  texto: string;
}

export function riscos(o: Oportunidade): Risco[] {
  const r: Risco[] = [];
  const d = o.descricao.toLowerCase();
  if (o.ocupado === true || (o.ocupado !== false && /(?<!des)ocupad/.test(d)))
    r.push({ nivel: "alto", texto: "Imóvel ocupado: a desocupação é por conta do comprador (prazo e custo de ação)." });
  else if (o.ocupado === null)
    r.push({ nivel: "medio", texto: "Ocupação não informada na lista: confirmar no edital ou na página da fonte." });
  if (/regulariza|averba|irregular|sem habite|inventário|usucapi/.test(d))
    r.push({ nivel: "alto", texto: "A descrição cita pendência de documentação ou regularização." });
  if (o.aceitaFinanciamento === false)
    r.push({ nivel: "medio", texto: "Não aceita financiamento: pagamento à vista." });
  if (o.modalidade === "leilao_sfi" || o.modalidade === "leilao_extrajudicial")
    r.push({
      nivel: "medio",
      texto: "Leilão com data marcada e regras do edital (lances, caução e prazo de pagamento).",
    });
  if (o.modalidade === "leilao_judicial")
    r.push({
      nivel: "alto",
      texto: "Leilão judicial: conferir débitos que acompanham o imóvel, recursos no processo e eventual meação.",
    });
  if ((o.descontoPct ?? 0) === 0) r.push({ nivel: "baixo", texto: "Sem desconto sobre a avaliação." });
  if (o.avaliacao && o.descontoPct !== null && o.avaliacao > 0) {
    const calculado = (1 - o.preco / o.avaliacao) * 100;
    if (Math.abs(calculado - o.descontoPct) > 1)
      r.push({
        nivel: "baixo",
        texto: `Desconto informado pela fonte (${o.descontoPct.toLocaleString("pt-BR")}%) diverge do calculado (${calculado.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%).`,
      });
  }
  if (!areaReferencia(o)) r.push({ nivel: "baixo", texto: "Área não informada: não dá para comparar o preço do m²." });
  if (!o.codigoIbge) r.push({ nivel: "baixo", texto: "Município não identificado no IBGE: confira a cidade." });
  if (o.modalidade === "leilao_publico")
    r.push({
      nivel: "medio",
      texto: "Leilão da União: regras, caução e pagamento pelo edital; o ocupante pode ter direito de preferência.",
    });
  const det = o.detalhes;
  const semLimite = (t: string | null | undefined) => !!t && /responsabilidade do comprador\.?$/i.test(t.trim());
  if (det && (semLimite(det.despesasCondominio) || semLimite(det.despesasTributos)))
    r.push({
      nivel: "medio",
      texto: "Condomínio e tributos atrasados ficam com o comprador, sem limite: levante os valores antes da proposta.",
    });
  else if (det && /10%/.test(`${det.despesasCondominio ?? ""} ${det.despesasTributos ?? ""}`))
    r.push({
      nivel: "baixo",
      texto:
        "Débitos de condomínio e tributos: o comprador paga até 10% da avaliação; a Caixa paga o que passar disso.",
    });
  else
    r.push({
      nivel: "medio",
      texto: "Débitos de IPTU e condomínio: conferir no edital quem paga e o valor atualizado.",
    });
  for (const obs of det?.observacoes ?? [])
    if (/pend[eê]ncia|d[eé]bito/i.test(obs)) r.push({ nivel: "alto", texto: `A fonte registra: ${obs}` });
  return r;
}

export interface MotivoNota {
  pontos: number;
  texto: string;
}

/**
 * Nota de 0 a 100 com o motivo de cada ponto (para a equipe entender a ordem da fila):
 * desconto, margem até a referência, pagamento, modalidade, tipo, área, liquidez da cidade e riscos.
 * A nota só ordena a análise; desconto sobre a avaliação da fonte não é promessa de retorno.
 */
export function motivosDaNota(o: Oportunidade, custos: Custos, rs: Risco[]): MotivoNota[] {
  const m: MotivoNota[] = [];
  const add = (pontos: number, texto: string) => pontos && m.push({ pontos: Math.round(pontos * 10) / 10, texto });
  add(
    Math.min(35, ((o.descontoPct ?? 0) / 50) * 35),
    `Desconto de ${(o.descontoPct ?? 0).toLocaleString("pt-BR")}% sobre a avaliação da fonte.`,
  );
  if (custos.margemPct !== null)
    add(
      Math.max(0, Math.min(25, (custos.margemPct / 40) * 25)),
      `Margem de ${custos.margemPct.toLocaleString("pt-BR")}% até ${custos.referenciaFonte === "mercado" ? "o m² do acervo da imobiliária" : "a avaliação"}, já com ITBI, registro e comissão.`,
    );
  if (o.aceitaFinanciamento) add(10, "Aceita financiamento.");
  if (o.aceitaFgts) add(3, "Aceita FGTS.");
  if (o.modalidade === "venda_direta" || o.modalidade === "venda_online")
    add(10, "Venda direta: compra sem disputa de lances.");
  else if (o.modalidade === "licitacao") add(6, "Licitação aberta.");
  else add(4, "Leilão: disputa de lances e regras do edital.");
  if (o.tipo === "casa" || o.tipo === "apartamento") add(10, "Casa ou apartamento: mais fácil de revender ou alugar.");
  else if (o.tipo === "terreno") add(6, "Terreno.");
  else add(3, "Imóvel comercial, rural ou outro: liquidez menor.");
  if (areaReferencia(o)) add(4, "Área informada (dá para comparar o m²).");
  const pop = populacaoDe(o.codigoIbge);
  if (pop !== null)
    add(
      pop >= 500_000 ? 5 : pop >= 100_000 ? 4 : pop >= 30_000 ? 2 : 0,
      `Cidade com ${pop.toLocaleString("pt-BR")} habitantes (IBGE).`,
    );
  add(1, "Base.");
  for (const r of rs)
    if (r.nivel !== "baixo")
      add(r.nivel === "alto" ? -10 : -2, `Risco ${r.nivel === "alto" ? "alto" : "médio"}: ${r.texto}`);
  return m;
}

/** A conta da nota sem montar texto (roda para as 23 mil oportunidades a cada carga). */
export function pontuar(o: Oportunidade, custos: Custos, rs: Risco[]): number {
  let n = Math.min(35, ((o.descontoPct ?? 0) / 50) * 35);
  if (custos.margemPct !== null) n += Math.max(0, Math.min(25, (custos.margemPct / 40) * 25));
  if (o.aceitaFinanciamento) n += 10;
  if (o.aceitaFgts) n += 3;
  n += o.modalidade === "venda_direta" || o.modalidade === "venda_online" ? 10 : o.modalidade === "licitacao" ? 6 : 4;
  n += o.tipo === "casa" || o.tipo === "apartamento" ? 10 : o.tipo === "terreno" ? 6 : 3;
  if (areaReferencia(o)) n += 4;
  const pop = populacaoDe(o.codigoIbge);
  if (pop !== null) n += pop >= 500_000 ? 5 : pop >= 100_000 ? 4 : pop >= 30_000 ? 2 : 0;
  n += 1;
  for (const r of rs) n -= r.nivel === "alto" ? 10 : r.nivel === "medio" ? 2 : 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export interface OportunidadeAnalisada extends Oportunidade {
  precoM2: number | null;
  custos: Custos;
  riscos: Risco[];
  pontuacao: number;
  baixouPreco: boolean;
  precoAnterior: number | null;
  nomeTipo: string;
  nomeModalidade: string;
  nomeFonte: string;
  populacao: number | null;
}

export function analisar(
  o: Oportunidade,
  parametros?: Partial<ParametrosCusto>,
  mercado?: ReferenciaMercado,
): OportunidadeAnalisada {
  const custos = calcularCustos(o, parametros, mercado);
  const rs = riscos(o);
  const anterior = o.historicoPreco.length > 1 ? o.historicoPreco[o.historicoPreco.length - 2]!.preco : null;
  return {
    ...o,
    precoM2: precoM2(o),
    custos,
    riscos: rs,
    pontuacao: pontuar(o, custos, rs),
    baixouPreco: anterior !== null && o.preco < anterior,
    precoAnterior: anterior,
    nomeTipo: NOME_TIPO[o.tipo],
    nomeModalidade: NOME_MODALIDADE[o.modalidade],
    nomeFonte: NOME_FONTE[o.fonte],
    populacao: populacaoDe(o.codigoIbge),
  };
}

const contem = (lista: string[] | undefined, valor: string | null) =>
  !lista?.length || (valor !== null && lista.some((x) => normalizarNome(x) === normalizarNome(valor)));

/**
 * Data da primeira carga de cada fonte: o que veio nela não conta como "novo"
 * (senão, no dia em que uma fonte entra no radar, tudo dela seria novidade).
 */
export function dataPrimeiraCarga(todas: Oportunidade[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const o of todas) {
    const t = o.primeiraVezEm.getTime();
    if (t < (m.get(o.fonte) ?? Number.POSITIVE_INFINITY)) m.set(o.fonte, t);
  }
  return m;
}

const ehNovo = (o: Oportunidade, desde: number, primeiraCarga?: Map<string, number>) =>
  o.primeiraVezEm.getTime() >= desde &&
  o.primeiraVezEm.getTime() > (primeiraCarga?.get(o.fonte) ?? Number.NEGATIVE_INFINITY);

export function atende(
  o: OportunidadeAnalisada,
  f: FiltrosOportunidade,
  agora: Date,
  primeiraCarga?: Map<string, number>,
): boolean {
  const naFonte = f.situacaoFonte ?? "na_lista";
  if (naFonte === "na_lista" ? !o.ativo : naFonte === "saiu" ? o.ativo : false) return false;
  if (f.ufs?.length && !f.ufs.includes(o.uf)) return false;
  if (!contem(f.regioes, o.regiao)) return false;
  if (!contem(f.mesorregioes, o.mesorregiao)) return false;
  if (!contem(f.regioesIntermediarias, o.regiaoIntermediaria)) return false;
  if (!contem(f.cidades, o.cidade)) return false;
  if (f.bairro && !normalizarNome(o.bairro).includes(normalizarNome(f.bairro))) return false;
  if (f.tipos?.length && !f.tipos.includes(o.tipo)) return false;
  if (f.modalidades?.length && !f.modalidades.includes(o.modalidade)) return false;
  if (f.fontes?.length && !f.fontes.includes(o.fonte)) return false;
  if (f.precoMin !== undefined && o.preco < f.precoMin) return false;
  if (f.precoMax !== undefined && o.preco > f.precoMax) return false;
  if (f.descontoMin !== undefined && (o.descontoPct ?? 0) < f.descontoMin) return false;
  if (f.areaMin !== undefined && (areaReferencia(o) ?? 0) < f.areaMin) return false;
  if (f.quartosMin !== undefined && (o.quartos ?? 0) < f.quartosMin) return false;
  if (f.aceitaFinanciamento !== undefined && o.aceitaFinanciamento !== f.aceitaFinanciamento) return false;
  if (f.aceitaFgts && !o.aceitaFgts) return false;
  if (f.baixouPreco && !o.baixouPreco) return false;
  if (f.pontuacaoMin !== undefined && o.pontuacao < f.pontuacaoMin) return false;
  if (f.novosDias) {
    const limite = agora.getTime() - f.novosDias * DIA;
    const mudouPreco = o.historicoPreco.length > 1 && (o.historicoPreco.at(-1)?.em.getTime() ?? 0) >= limite;
    if (!ehNovo(o, limite, primeiraCarga) && !mudouPreco) return false;
  }
  if (f.populacaoMin !== undefined && (o.populacao ?? 0) < f.populacaoMin) return false;
  if (f.leilaoEmDias) {
    const d = o.dataLeilao?.getTime() ?? o.detalhes?.primeiroLeilao?.getTime();
    if (!d || d < agora.getTime() - DIA || d > agora.getTime() + f.leilaoEmDias * DIA) return false;
  }
  if (f.texto) {
    const t = normalizarNome(f.texto);
    if (![o.codigoFonte, o.cidade, o.bairro, o.endereco, o.descricao].some((x) => normalizarNome(x).includes(t)))
      return false;
  }
  return true;
}

const contar = <T extends string>(v: (T | null)[]) => {
  const m = new Map<T, number>();
  for (const x of v) if (x) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()]
    .map(([valor, total]) => ({ valor, total }))
    .sort((a, b) => b.total - a.total || a.valor.localeCompare(b.valor, "pt-BR"));
};

export interface ResultadoBusca {
  total: number;
  pagina: number;
  paginas: number;
  itens: OportunidadeAnalisada[];
  resumo: {
    valorTotal: number;
    descontoMedio: number | null;
    comFinanciamento: number;
    novos7Dias: number;
    baixaramPreco: number;
  };
  facetas: {
    ufs: { valor: string; total: number }[];
    regioes: { valor: string; total: number }[];
    mesorregioes: { valor: string; total: number }[];
    cidades: { valor: string; total: number }[];
    tipos: { valor: string; total: number }[];
    modalidades: { valor: string; total: number }[];
    fontes: { valor: string; total: number }[];
  };
  porCidade: {
    cidade: string;
    uf: string;
    total: number;
    melhorPontuacao: number;
    descontoMedio: number;
    menorPreco: number;
  }[];
}

export function buscar(todas: OportunidadeAnalisada[], entrada: FiltrosOportunidade, agora: Date): ResultadoBusca {
  const f = { ordem: "pontuacao", pagina: 1, porPagina: 30, ...entrada } as Required<
    Pick<FiltrosOportunidade, "ordem" | "pagina" | "porPagina">
  > &
    FiltrosOportunidade;
  const primeira = dataPrimeiraCarga(todas);
  const sel = todas.filter((o) => atende(o, f, agora, primeira));
  const ordem: Record<string, (a: OportunidadeAnalisada, b: OportunidadeAnalisada) => number> = {
    pontuacao: (a, b) => b.pontuacao - a.pontuacao || (b.descontoPct ?? 0) - (a.descontoPct ?? 0),
    desconto: (a, b) => (b.descontoPct ?? 0) - (a.descontoPct ?? 0),
    menor_preco: (a, b) => a.preco - b.preco,
    maior_preco: (a, b) => b.preco - a.preco,
    recentes: (a, b) => b.primeiraVezEm.getTime() - a.primeiraVezEm.getTime(),
    preco_m2: (a, b) => (a.precoM2 ?? Number.MAX_SAFE_INTEGER) - (b.precoM2 ?? Number.MAX_SAFE_INTEGER),
  };
  sel.sort(ordem[f.ordem!] ?? ordem.pontuacao);
  const porPagina = f.porPagina!;
  const paginas = Math.max(1, Math.ceil(sel.length / porPagina));
  const pagina = Math.min(f.pagina!, paginas);
  const descontos = sel.map((o) => o.descontoPct).filter((d): d is number => d !== null && d > 0);
  const semana = agora.getTime() - 7 * DIA;
  const cidades = new Map<string, OportunidadeAnalisada[]>();
  for (const o of sel) {
    const k = `${o.uf}|${o.cidade}`;
    cidades.set(k, [...(cidades.get(k) ?? []), o]);
  }
  return {
    total: sel.length,
    pagina,
    paginas,
    itens: sel.slice((pagina - 1) * porPagina, pagina * porPagina),
    resumo: {
      valorTotal: sel.reduce((a, o) => a + o.preco, 0),
      descontoMedio: descontos.length
        ? Math.round((descontos.reduce((a, b) => a + b, 0) / descontos.length) * 10) / 10
        : null,
      comFinanciamento: sel.filter((o) => o.aceitaFinanciamento).length,
      novos7Dias: sel.filter((o) => ehNovo(o, semana, primeira)).length,
      baixaramPreco: sel.filter((o) => o.baixouPreco).length,
    },
    facetas: {
      ufs: contar(sel.map((o) => o.uf)),
      regioes: contar(sel.map((o) => o.regiao)),
      mesorregioes: contar(sel.map((o) => o.mesorregiao)).slice(0, 40),
      cidades: contar(sel.map((o) => o.cidade)).slice(0, 60),
      tipos: contar(sel.map((o) => o.tipo)),
      modalidades: contar(sel.map((o) => o.modalidade)),
      fontes: contar(sel.map((o) => o.fonte)),
    },
    porCidade: [...cidades.values()]
      .map((l) => ({
        cidade: l[0]!.cidade,
        uf: l[0]!.uf,
        total: l.length,
        melhorPontuacao: Math.max(...l.map((o) => o.pontuacao)),
        descontoMedio: Math.round((l.reduce((a, o) => a + (o.descontoPct ?? 0), 0) / l.length) * 10) / 10,
        menorPreco: Math.min(...l.map((o) => o.preco)),
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 30),
  };
}

/** Mediana do m² da avaliação por cidade e tipo, dentro da própria fonte (para comparar quando não há referência de mercado). */
export function m2AvaliacaoPorCidade(todas: Oportunidade[]): Map<string, number> {
  const grupos = new Map<string, number[]>();
  for (const o of todas) {
    const a = areaReferencia(o);
    if (!a || !o.avaliacao) continue;
    const k = `${o.uf}|${normalizarNome(o.cidade)}|${o.tipo}`;
    grupos.set(k, [...(grupos.get(k) ?? []), o.avaliacao / a]);
  }
  const r = new Map<string, number>();
  for (const [k, v] of grupos) if (v.length >= 3) r.set(k, Math.round(mediana(v)!));
  return r;
}

export type NivelRegional = "regiao" | "uf" | "regiaoIntermediaria" | "mesorregiao" | "cidade";

export interface GrupoRegional {
  chave: string;
  nome: string;
  uf: string | null;
  total: number;
  valorTotal: number;
  descontoMedio: number;
  menorPreco: number;
  medianaPreco: number;
  medianaM2: number | null;
  comFinanciamento: number;
  melhorPontuacao: number;
  porTipo: Record<string, number>;
  /** Só no nível cidade: população do IBGE e oportunidades por 100 mil habitantes. */
  populacao: number | null;
  por100MilHab: number | null;
}

/** Agrega as oportunidades por região, UF, região intermediária, mesorregião ou cidade (IBGE). */
export function agrupar(sel: OportunidadeAnalisada[], nivel: NivelRegional): GrupoRegional[] {
  const grupos = new Map<string, OportunidadeAnalisada[]>();
  for (const o of sel) {
    const nome = nivel === "uf" ? o.uf : (o[nivel] ?? "Não identificado");
    const chave = nivel === "uf" || nivel === "regiao" ? nome : `${o.uf}|${nome}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), o]);
  }
  return [...grupos.entries()]
    .map(([chave, l]) => {
      const porTipo: Record<string, number> = {};
      for (const o of l) porTipo[o.tipo] = (porTipo[o.tipo] ?? 0) + 1;
      const m2 = l.map((o) => o.precoM2).filter((x): x is number => x !== null);
      return {
        chave,
        nome: nivel === "uf" ? l[0]!.uf : (l[0]![nivel] ?? "Não identificado"),
        uf: nivel === "regiao" ? null : l[0]!.uf,
        total: l.length,
        valorTotal: l.reduce((a, o) => a + o.preco, 0),
        descontoMedio: Math.round((l.reduce((a, o) => a + (o.descontoPct ?? 0), 0) / l.length) * 10) / 10,
        menorPreco: Math.min(...l.map((o) => o.preco)),
        medianaPreco: Math.round(mediana(l.map((o) => o.preco))!),
        medianaM2: m2.length ? Math.round(mediana(m2)!) : null,
        comFinanciamento: l.filter((o) => o.aceitaFinanciamento).length,
        melhorPontuacao: Math.max(...l.map((o) => o.pontuacao)),
        porTipo,
        populacao: nivel === "cidade" ? l[0]!.populacao : null,
        por100MilHab:
          nivel === "cidade" && l[0]!.populacao ? Math.round((l.length / l[0]!.populacao) * 1_000_000) / 10 : null,
      };
    })
    .sort((a, b) => b.total - a.total);
}

/** O que conferir antes de dar lance ou fazer proposta. */
export const CHECKLIST = [
  { chave: "edital", texto: "Ler o edital ou as regras da venda (prazos, caução, forma de pagamento)" },
  { chave: "matricula", texto: "Tirar a matrícula atualizada no cartório (ônus, penhoras, averbações)" },
  { chave: "iptu", texto: "Conferir débitos de IPTU na prefeitura e quem paga" },
  { chave: "condominio", texto: "Conferir débitos de condomínio (quando houver) e quem paga" },
  { chave: "ocupacao", texto: "Confirmar se está ocupado e estimar prazo e custo de desocupação" },
  { chave: "vistoria", texto: "Ver o imóvel por fora e o entorno (estado, vizinhança, acesso)" },
  { chave: "financiamento", texto: "Simular financiamento ou FGTS, quando aceito" },
  { chave: "itbi", texto: "Confirmar a alíquota do ITBI e o valor venal na prefeitura" },
  { chave: "documentos", texto: "Separar os documentos do comprador exigidos pela fonte" },
] as const;
