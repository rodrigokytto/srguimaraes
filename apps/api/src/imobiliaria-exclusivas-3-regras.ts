/**
 * Regras puras das exclusivas da Imobiliária (terceira leva): tour 360° com planta (E3), relatório de
 * investimento (E9), gêmeo digital do bairro (E10) e assistente de condomínio (E11). Sem rede e sem banco: as
 * rotas ficam em imobiliaria-exclusivas-3.ts.
 */
import { createHash } from "node:crypto";

export const sha256 = (dados: Uint8Array | string) => createHash("sha256").update(dados).digest("hex");

// ============================================================================================ E3 — tour 360°

export type MimeImagem = "image/jpeg" | "image/png";

/** O tipo declarado bate com a assinatura (magic bytes) do conteúdo? */
export function assinaturaConfere(bytes: Uint8Array, mime: MimeImagem): boolean {
  const comeca = (...b: number[]) => b.every((x, i) => bytes[i] === x);
  return mime === "image/png" ? comeca(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) : comeca(0xff, 0xd8, 0xff);
}

/** Largura e altura lidas do cabeçalho (IHDR do PNG, marcador SOF do JPEG); null quando não dá para ler. */
export function dimensoesImagem(bytes: Uint8Array, mime: MimeImagem): { largura: number; altura: number } | null {
  if (mime === "image/png") {
    if (bytes.length < 24) return null;
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { largura: v.getUint32(16), altura: v.getUint32(20) };
  }
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marcador = bytes[i + 1]!;
    if (marcador === 0xd8 || (marcador >= 0xd0 && marcador <= 0xd7) || marcador === 0x01) {
      i += 2;
      continue;
    }
    const tamanho = (bytes[i + 2]! << 8) | bytes[i + 3]!;
    // SOF0..SOF15, exceto DHT (C4), JPG (C8) e DAC (CC).
    if (marcador >= 0xc0 && marcador <= 0xcf && marcador !== 0xc4 && marcador !== 0xc8 && marcador !== 0xcc) {
      const altura = (bytes[i + 5]! << 8) | bytes[i + 6]!;
      const largura = (bytes[i + 7]! << 8) | bytes[i + 8]!;
      return largura > 0 && altura > 0 ? { largura, altura } : null;
    }
    i += 2 + tamanho;
  }
  return null;
}

/** Foto equirretangular (360° x 180°): largura igual a duas vezes a altura, com 1% de tolerância. */
export function ehEquirretangular(d: { largura: number; altura: number }): boolean {
  return d.altura > 0 && Math.abs(d.largura / d.altura - 2) <= 0.02 && d.largura >= 2000;
}

export interface ComodoTour {
  id: string;
  nome: string;
  fotoId: string | null;
  /** Posição do cômodo sobre a planta, de 0 a 1 (fração da largura e da altura). Null = fora da planta. */
  x: number | null;
  y: number | null;
}
export interface PontoNavegacao {
  de: string;
  para: string;
  /** Direção do ponto dentro da foto de origem, em graus (yaw −180..180, pitch −90..90). */
  yaw: number;
  pitch: number;
}

/** Confere as referências do roteiro do tour; devolve a lista de problemas (vazia = válido). */
export function problemasRoteiro(
  comodos: ComodoTour[],
  pontos: PontoNavegacao[],
  fotosIds: ReadonlySet<string>,
  comodoInicial: string | null,
): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();
  for (const c of comodos) {
    if (ids.has(c.id)) problemas.push(`Cômodo repetido: ${c.id}.`);
    ids.add(c.id);
    if (c.fotoId && !fotosIds.has(c.fotoId)) problemas.push(`Foto ${c.fotoId} do cômodo ${c.nome} não existe.`);
    if ((c.x === null) !== (c.y === null)) problemas.push(`Posição incompleta na planta: ${c.nome}.`);
  }
  for (const p of pontos) {
    if (!ids.has(p.de) || !ids.has(p.para)) problemas.push(`Ponto de navegação com cômodo inexistente (${p.de}).`);
    if (p.de === p.para) problemas.push("Ponto de navegação ligando o cômodo a ele mesmo.");
  }
  if (comodoInicial && !ids.has(comodoInicial)) problemas.push("Cômodo inicial não existe.");
  return problemas;
}

// ============================================================================================ E9 — investimento

const mediana = (v: number[]) => {
  if (!v.length) return null;
  const o = [...v].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2;
};
const arred = (n: number, casas = 2) => Math.round(n * 10 ** casas) / 10 ** casas;

/** O mínimo do acervo para usar uma mediana (abaixo disso, a resposta é "sem registro"). */
const AMOSTRA_MINIMA = 3;

export interface ImovelInvestimento {
  codigo: string;
  tipo: string;
  bairro: string;
  cidade: string;
  areaConstruida?: number;
  precoVenda?: number;
  precoAluguel?: number;
  /** AAAA-MM-DD de entrada na carteira. */
  entrada: string;
}

export interface AluguelReferencia {
  aluguelMensal: number | null;
  origem: "proprio_imovel" | "acervo_bairro_tipo" | "acervo_cidade_tipo" | "acervo_cidade" | "sem_registro";
  n: number;
  medianaM2: number | null;
}

/** Aluguel do próprio imóvel; sem ele, mediana do aluguel por m² do acervo da empresa (bairro e tipo, depois cidade). */
export function aluguelReferencia(alvo: ImovelInvestimento, acervo: ImovelInvestimento[]): AluguelReferencia {
  if (alvo.precoAluguel && alvo.precoAluguel > 0)
    return { aluguelMensal: alvo.precoAluguel, origem: "proprio_imovel", n: 1, medianaM2: null };
  const area = alvo.areaConstruida ?? 0;
  const base = acervo.filter(
    (i) =>
      i.codigo !== alvo.codigo && (i.precoAluguel ?? 0) > 0 && (i.areaConstruida ?? 0) > 0 && i.cidade === alvo.cidade,
  );
  const recortes: [AluguelReferencia["origem"], ImovelInvestimento[]][] = [
    ["acervo_bairro_tipo", base.filter((i) => i.bairro === alvo.bairro && i.tipo === alvo.tipo)],
    ["acervo_cidade_tipo", base.filter((i) => i.tipo === alvo.tipo)],
    ["acervo_cidade", base],
  ];
  for (const [origem, lista] of recortes) {
    if (lista.length < AMOSTRA_MINIMA || area <= 0) continue;
    const m2 = mediana(lista.map((i) => i.precoAluguel! / i.areaConstruida!))!;
    return { aluguelMensal: arred(m2 * area), origem, n: lista.length, medianaM2: arred(m2) };
  }
  return { aluguelMensal: null, origem: "sem_registro", n: 0, medianaM2: null };
}

export interface ValorizacaoAcervo {
  taxaAnualPct: number | null;
  recorte: "bairro_tipo" | "cidade_tipo" | "cidade" | "sem_registro";
  serie: { ano: number; n: number; medianaM2: number }[];
  n: number;
  aviso: string;
}

/**
 * Valorização pelo histórico do próprio acervo: mediana do preço pedido por m² por ano de entrada na carteira
 * (sem o próprio imóvel, só anos com pelo menos 3 imóveis) e taxa anual composta entre o primeiro e o último ano. Preço pedido, não
 * preço de fechamento: o aviso acompanha o número.
 */
export function valorizacaoAcervo(alvo: ImovelInvestimento, acervo: ImovelInvestimento[]): ValorizacaoAcervo {
  const aviso = "Preço pedido por m² dos imóveis do acervo por ano de entrada na carteira (não é preço de fechamento).";
  const base = acervo.filter(
    (i) =>
      i.codigo !== alvo.codigo && (i.precoVenda ?? 0) > 0 && (i.areaConstruida ?? 0) > 0 && i.cidade === alvo.cidade,
  );
  const recortes: [ValorizacaoAcervo["recorte"], ImovelInvestimento[]][] = [
    ["bairro_tipo", base.filter((i) => i.bairro === alvo.bairro && i.tipo === alvo.tipo)],
    ["cidade_tipo", base.filter((i) => i.tipo === alvo.tipo)],
    ["cidade", base],
  ];
  for (const [recorte, lista] of recortes) {
    const porAno = new Map<number, number[]>();
    for (const i of lista) {
      const ano = Number(i.entrada.slice(0, 4));
      if (!Number.isInteger(ano)) continue;
      porAno.set(ano, [...(porAno.get(ano) ?? []), i.precoVenda! / i.areaConstruida!]);
    }
    const serie = [...porAno.entries()]
      .filter(([, v]) => v.length >= AMOSTRA_MINIMA)
      .sort(([a], [b]) => a - b)
      .map(([ano, v]) => ({ ano, n: v.length, medianaM2: arred(mediana(v)!) }));
    if (serie.length < 2) continue;
    const primeiro = serie[0]!;
    const ultimo = serie.at(-1)!;
    const anos = ultimo.ano - primeiro.ano;
    const taxa = ((ultimo.medianaM2 / primeiro.medianaM2) ** (1 / anos) - 1) * 100;
    return { taxaAnualPct: arred(taxa), recorte, serie, n: serie.reduce((s, x) => s + x.n, 0), aviso };
  }
  return { taxaAnualPct: null, recorte: "sem_registro", serie: [], n: 0, aviso };
}

export interface Cdi {
  taxaAnualPct: number;
  /** Data do valor na série (AAAA-MM-DD). */
  data: string;
  fonte: string;
  serie: 4389;
  consultadoEm: string;
}
const FONTE_CDI = "Banco Central do Brasil, SGS 4389 (taxa DI anualizada, base 252)";
export const URL_SGS_4389 = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json";

/** Lê a resposta da série SGS 4389 (`[{data: "dd/mm/aaaa", valor: "14,90"}]`); null quando o formato não bate. */
export function lerSgs4389(corpo: unknown, consultadoEm: string): Cdi | null {
  if (!Array.isArray(corpo) || !corpo.length) return null;
  const u = corpo.at(-1) as { data?: unknown; valor?: unknown };
  const d = typeof u.data === "string" ? u.data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/) : null;
  const v = typeof u.valor === "string" ? Number(u.valor.replace(",", ".")) : Number(u.valor);
  if (!d || !Number.isFinite(v) || v <= 0 || v > 100) return null;
  return { taxaAnualPct: v, data: `${d[3]}-${d[2]}-${d[1]}`, fonte: FONTE_CDI, serie: 4389, consultadoEm };
}

export interface RelatorioInvestimento {
  imovel: {
    codigo: string;
    titulo: string;
    bairro: string;
    cidade: string;
    precoVenda: number;
    areaConstruida: number | null;
  };
  aluguel: AluguelReferencia;
  yieldBrutoAnualPct: number | null;
  valorizacao: ValorizacaoAcervo;
  cdi: (Cdi & { origem: "consulta" | "cache" }) | null;
  avisoCdi: string | null;
  comparacao: {
    retornoTotalAnualPct: number | null;
    diferencaParaCdiPp: number | null;
    leitura: string;
  };
  observacoes: string[];
}

export function montarRelatorioInvestimento(e: {
  imovel: RelatorioInvestimento["imovel"];
  aluguel: AluguelReferencia;
  valorizacao: ValorizacaoAcervo;
  cdi: RelatorioInvestimento["cdi"];
  avisoCdi: string | null;
}): RelatorioInvestimento {
  const y = e.aluguel.aluguelMensal ? arred(((e.aluguel.aluguelMensal * 12) / e.imovel.precoVenda) * 100) : null;
  const total = y !== null && e.valorizacao.taxaAnualPct !== null ? arred(y + e.valorizacao.taxaAnualPct) : null;
  const dif = total !== null && e.cdi ? arred(total - e.cdi.taxaAnualPct) : null;
  const leitura =
    dif === null
      ? "Sem os três números (aluguel, valorização e CDI) não há comparação."
      : dif >= 0
        ? `Aluguel mais valorização do acervo superam o CDI em ${dif} p.p. ao ano (antes de impostos e custos).`
        : `O CDI supera aluguel mais valorização do acervo em ${Math.abs(dif)} p.p. ao ano (antes de impostos e custos).`;
  return {
    imovel: e.imovel,
    aluguel: e.aluguel,
    yieldBrutoAnualPct: y,
    valorizacao: e.valorizacao,
    cdi: e.cdi,
    avisoCdi: e.avisoCdi,
    comparacao: { retornoTotalAnualPct: total, diferencaParaCdiPp: dif, leitura },
    observacoes: [
      "Yield bruto: aluguel de 12 meses sobre o preço de venda, sem IPTU, condomínio, vacância, taxa de administração e imposto de renda.",
      e.valorizacao.aviso,
      "Rentabilidade passada não garante rentabilidade futura.",
    ],
  };
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pct = (v: number | null) => (v === null ? "sem registro" : `${v.toLocaleString("pt-BR")}% a.a.`);
const brl = (v: number | null) =>
  v === null ? "sem registro" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** HTML do relatório para tela e impressão em PDF (o navegador imprime; nada de dado além do calculado). */
export function htmlRelatorioInvestimento(r: RelatorioInvestimento, hash: string, geradoEm: string, versao: number) {
  const serie = r.valorizacao.serie
    .map((s) => `<tr><td>${s.ano}</td><td>${s.n}</td><td>${brl(s.medianaM2)}</td></tr>`)
    .join("");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório de investimento ${esc(r.imovel.codigo)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:24px auto;color:#0f172a}table{border-collapse:collapse}td,th{border:1px solid #cbd5e1;padding:4px 8px}small{color:#475569}</style></head><body>
<h1>Relatório de investimento · ${esc(r.imovel.codigo)}</h1>
<p>${esc(r.imovel.titulo)} · ${esc(r.imovel.bairro)}, ${esc(r.imovel.cidade)} · preço de venda ${brl(r.imovel.precoVenda)}</p>
<h2>Renda (yield)</h2><p>Aluguel de referência: ${brl(r.aluguel.aluguelMensal)} por mês (${esc(r.aluguel.origem.replace(/_/g, " "))}, n = ${r.aluguel.n}). Yield bruto: ${pct(r.yieldBrutoAnualPct)}.</p>
<h2>Valorização pelo acervo</h2><p>${pct(r.valorizacao.taxaAnualPct)} (recorte ${esc(r.valorizacao.recorte.replace(/_/g, " "))}, n = ${r.valorizacao.n}).</p>
${serie ? `<table><thead><tr><th>Ano</th><th>n</th><th>Mediana R$/m²</th></tr></thead><tbody>${serie}</tbody></table>` : ""}
<h2>CDI</h2><p>${r.cdi ? `${pct(r.cdi.taxaAnualPct)} em ${r.cdi.data.split("-").reverse().join("/")} · fonte: ${esc(r.cdi.fonte)} · consultado em ${esc(r.cdi.consultadoEm)}` : `sem registro${r.avisoCdi ? ` (${esc(r.avisoCdi)})` : ""}`}</p>
<h2>Comparação</h2><p>${esc(r.comparacao.leitura)}</p>
<ul>${r.observacoes.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>
<p><small>Versão ${versao} · gerado em ${esc(geradoEm)} · SHA-256 do conteúdo ${hash}</small></p>
</body></html>`;
}

/** JSON com chaves em ordem, para o SHA-256 do conteúdo não depender da ordem dos campos. */
export function jsonCanonico(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(jsonCanonico).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v as object)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${jsonCanonico((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v);
}

// ============================================================================================ E10 — bairro (OSM)

const CATEGORIAS_BAIRRO = {
  escola: { rotulo: "Escolas e creches", filtros: [["amenity", "school|kindergarten|college|university"]] },
  saude: { rotulo: "Saúde", filtros: [["amenity", "hospital|clinic|doctors|pharmacy"]] },
  mercado: { rotulo: "Mercados e padarias", filtros: [["shop", "supermarket|convenience|bakery|greengrocer"]] },
  transporte: {
    rotulo: "Transporte público",
    filtros: [
      ["highway", "bus_stop"],
      ["amenity", "bus_station"],
    ],
  },
  lazer: { rotulo: "Praças e lazer", filtros: [["leisure", "park|playground|sports_centre|pitch"]] },
  seguranca: { rotulo: "Segurança", filtros: [["amenity", "police|fire_station"]] },
  banco: { rotulo: "Bancos e caixas", filtros: [["amenity", "bank|atm"]] },
} as const;
type CategoriaBairro = keyof typeof CATEGORIAS_BAIRRO;
export const FONTE_OSM = "OpenStreetMap (Overpass API) · © colaboradores do OpenStreetMap, licença ODbL";

/** Consulta Overpass QL dos equipamentos públicos num raio (metros) em volta do ponto. */
export function consultaOverpass(lat: number, lon: number, raioM: number): string {
  const partes = Object.values(CATEGORIAS_BAIRRO).flatMap((c) =>
    c.filtros.map(([chave, valores]) => `nwr(around:${Math.round(raioM)},${lat},${lon})["${chave}"~"^(${valores})$"];`),
  );
  return `[out:json][timeout:25];(${partes.join("")});out center tags;`;
}

/** Distância em metros entre dois pontos (haversine, raio médio da Terra). */
export function distanciaM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = (g: number) => (g * Math.PI) / 180;
  const a =
    Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(a)));
}

export interface EquipamentoBairro {
  osmId: string;
  categoria: CategoriaBairro;
  tipo: string;
  nome: string | null;
  lat: number;
  lon: number;
  distanciaM: number;
}

/** Lê a resposta do Overpass e classifica cada elemento; o que não cai em categoria nenhuma é descartado. */
export function lerOverpass(corpo: unknown, lat: number, lon: number): EquipamentoBairro[] | null {
  const elementos = (corpo as { elements?: unknown })?.elements;
  if (!Array.isArray(elementos)) return null;
  const saida: EquipamentoBairro[] = [];
  for (const bruto of elementos) {
    const e = bruto as {
      type?: string;
      id?: number;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    };
    const p = typeof e.lat === "number" ? { lat: e.lat, lon: e.lon! } : e.center;
    if (!p || typeof p.lat !== "number" || typeof p.lon !== "number" || !e.tags) continue;
    for (const [categoria, c] of Object.entries(CATEGORIAS_BAIRRO) as [
      CategoriaBairro,
      (typeof CATEGORIAS_BAIRRO)[CategoriaBairro],
    ][]) {
      const filtro = c.filtros.find(
        ([chave, valores]) => e.tags?.[chave] && valores.split("|").includes(e.tags[chave]!),
      );
      if (!filtro) continue;
      saida.push({
        osmId: `${e.type ?? "node"}/${e.id ?? ""}`,
        categoria,
        tipo: e.tags[filtro[0]]!,
        nome: e.tags.name?.slice(0, 120) ?? null,
        lat: p.lat,
        lon: p.lon,
        distanciaM: distanciaM(lat, lon, p.lat, p.lon),
      });
      break;
    }
  }
  return saida.sort((a, b) => a.distanciaM - b.distanciaM);
}

export interface ResumoCategoria {
  categoria: CategoriaBairro;
  rotulo: string;
  total: number;
  maisProximoM: number | null;
  proximos: { nome: string | null; tipo: string; distanciaM: number }[];
  situacao: "com_registro" | "sem_registro";
}

export function resumoBairro(equipamentos: EquipamentoBairro[]): ResumoCategoria[] {
  return (Object.keys(CATEGORIAS_BAIRRO) as CategoriaBairro[]).map((categoria) => {
    const lista = equipamentos.filter((e) => e.categoria === categoria);
    return {
      categoria,
      rotulo: CATEGORIAS_BAIRRO[categoria].rotulo,
      total: lista.length,
      maisProximoM: lista[0]?.distanciaM ?? null,
      proximos: lista.slice(0, 3).map(({ nome, tipo, distanciaM: d }) => ({ nome, tipo, distanciaM: d })),
      situacao: lista.length ? "com_registro" : "sem_registro",
    };
  });
}

// ============================================================================================ E11 — condomínio

export interface UnidadeRateio {
  id: string;
  fracaoIdeal: number;
}

/**
 * Rateio em centavos que fecha exatamente o total (maior resto): por fração ideal ou em partes iguais.
 * Devolve centavos por unidade, na ordem recebida.
 */
/** Rateio impossível com os dados gravados (ex.: frações ideais que somam zero). */
export class ErroRateio extends Error {}

export function ratear(totalCentavos: number, unidades: UnidadeRateio[], modo: "fracao" | "igual"): number[] {
  if (!unidades.length || totalCentavos <= 0) return unidades.map(() => 0);
  const pesos = unidades.map((u) => (modo === "igual" ? 1 : u.fracaoIdeal));
  const soma = pesos.reduce((s, p) => s + p, 0);
  if (pesos.some((p) => !Number.isFinite(p) || p < 0) || !(soma > 0))
    throw new ErroRateio(
      "Rateio por fração ideal impossível: as frações das unidades precisam ser positivas e somar mais que zero.",
    );
  const brutos = pesos.map((p) => (totalCentavos * p) / soma);
  const base = brutos.map(Math.floor);
  let falta = totalCentavos - base.reduce((s, v) => s + v, 0);
  const ordem = brutos.map((b, i) => ({ i, resto: b - Math.floor(b) })).sort((a, b) => b.resto - a.resto || a.i - b.i);
  for (const { i } of ordem) {
    if (falta <= 0) break;
    base[i]! += 1;
    falta--;
  }
  return base;
}

export interface DespesaCondominio {
  id: string;
  competencia: string;
  descricao: string;
  categoria: "ordinaria" | "extraordinaria" | "fundo_reserva";
  valorCentavos: number;
  rateio: "fracao" | "igual";
}

/** Soma o rateio de todas as despesas da competência por unidade. */
export function rateioCompetencia(unidades: UnidadeRateio[], despesas: DespesaCondominio[]) {
  const totais = unidades.map(() => 0);
  for (const d of despesas) {
    const partes = ratear(d.valorCentavos, unidades, d.rateio);
    for (const [i, v] of partes.entries()) totais[i]! += v;
  }
  return unidades.map((u, i) => ({ unidadeId: u.id, valorCentavos: totais[i]! }));
}

export interface ItemPauta {
  titulo: string;
  detalhe: string;
}

const centavosBr = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Pauta da assembleia por regra explícita: prestação de contas da competência, despesas extraordinárias para
 * aprovação, fundo de reserva, inadimplência (boletos vencidos sem baixa) e os assuntos pedidos pela equipe.
 */
export function pautaPorRegra(e: {
  competencia: string;
  despesas: DespesaCondominio[];
  boletosVencidos: number;
  valorVencidoCentavos: number;
  assuntosExtras: string[];
}): ItemPauta[] {
  const itens: ItemPauta[] = [];
  const total = e.despesas.reduce((s, d) => s + d.valorCentavos, 0);
  const mes = e.competencia.split("-").reverse().join("/");
  itens.push({
    titulo: `Prestação de contas de ${mes}`,
    detalhe: e.despesas.length
      ? `${e.despesas.length} despesa(s) gravada(s) somando ${centavosBr(total)}.`
      : "Sem despesas gravadas na competência.",
  });
  for (const d of e.despesas.filter((x) => x.categoria === "extraordinaria"))
    itens.push({
      titulo: `Aprovação de despesa extraordinária: ${d.descricao}`,
      detalhe: `Valor ${centavosBr(d.valorCentavos)}.`,
    });
  const reserva = e.despesas.filter((x) => x.categoria === "fundo_reserva").reduce((s, d) => s + d.valorCentavos, 0);
  if (reserva > 0)
    itens.push({ titulo: "Fundo de reserva", detalhe: `Contribuição de ${centavosBr(reserva)} na competência.` });
  if (e.boletosVencidos > 0)
    itens.push({
      titulo: "Inadimplência",
      detalhe: `${e.boletosVencidos} boleto(s) vencido(s) sem baixa, somando ${centavosBr(e.valorVencidoCentavos)}.`,
    });
  for (const a of e.assuntosExtras) itens.push({ titulo: a, detalhe: "Assunto incluído pela administração." });
  return itens;
}

export function textoPautaRegra(nome: string, dataAssembleia: string, itens: ItemPauta[]): string {
  const data = dataAssembleia.split("-").reverse().join("/");
  return [
    `Edital de convocação · ${nome}`,
    `Ficam convocados os condôminos para a assembleia geral em ${data}, para deliberar sobre a seguinte ordem do dia:`,
    ...itens.map((i, n) => `${n + 1}. ${i.titulo}. ${i.detalhe}`),
    "A administração.",
  ].join("\n");
}

/** Texto redigido pela IA só passa se citar apenas valores em reais que existem nos itens da pauta. */
export function redacaoPautaConfere(texto: string, itens: ItemPauta[]): boolean {
  if (!texto.trim() || texto.length > 6000) return false;
  const permitidos = new Set(
    itens.flatMap((i) =>
      [...`${i.titulo} ${i.detalhe}`.matchAll(/R\$\s?[\d.,]+/g)].map((m) => m[0].replace(/\s/g, "")),
    ),
  );
  const citados = [...texto.matchAll(/R\$\s?[\d.,]+/g)].map((m) => m[0].replace(/\s/g, "").replace(/[.,]$/, ""));
  return citados.every((c) => [...permitidos].some((p) => p.replace(/[.,]$/, "") === c));
}
