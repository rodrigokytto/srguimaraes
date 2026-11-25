import bairrosMt from "../dados/censo2022/bairros-mt.json" with { type: "json" };
import fontesCenso from "../dados/censo2022/fontes.json" with { type: "json" };
import municipiosMt from "../dados/censo2022/municipios-mt.json" with { type: "json" };
import setoresMt from "../dados/censo2022/setores-mt.json" with { type: "json" };
import { chaveBairro } from "./geografia-tga.ts";
import { normalizarTexto } from "./regras.ts";

/**
 * Perfil do entorno a partir do Censo 2022 (IBGE), em três níveis: município, bairro oficial e setor
 * censitário (os 9.385 setores de MT). Base gerada por scripts/censo2022/gerar_base_territorial.py, com hash de cada arquivo em
 * dados/censo2022/fontes.json. São indicadores agregados do território: não dizem nada sobre a renda,
 * os hábitos ou o consumo de uma pessoa específica e não servem, sozinhos, para decisão de crédito.
 */

type Contagem = number | null;
interface IndicadoresBrutos {
  pessoas: Contagem;
  domicilios: Contagem;
  domiciliosOcupados: Contagem;
  mediaMoradores: number | null;
  domiciliosVagos: Contagem;
  domiciliosUsoOcasional: Contagem;
  responsaveis: Contagem;
  rendaMedia: number | null;
  rendaMediana: number | null;
  baseDomicilios: Contagem;
  especie: { casa: Contagem; condominio: Contagem; apartamento: Contagem };
  moradores: { um: Contagem; dois: Contagem };
  banheiros: { um: Contagem; dois: Contagem; tres: Contagem; quatroOuMais: Contagem; nenhum: Contagem };
  saneamento: { aguaRede: Contagem; esgotoRede: Contagem; lixoColetado: Contagem };
  idade: { base: Contagem; ate14: Contagem; de15a29: Contagem; de30a59: Contagem; de60mais: Contagem };
  entorno: {
    base: Contagem;
    pavimentada: Contagem;
    bueiro: Contagem;
    iluminacao: Contagem;
    pontoOnibus: Contagem;
    calcada: Contagem;
    arborizada: Contagem;
  } | null;
}
interface MunicipioBruto extends IndicadoresBrutos {
  codigo: string;
  nome: string | null;
  uf: string;
}
interface BairroBruto extends IndicadoresBrutos {
  codigo: string;
  nome: string | null;
  municipio: string | null;
  nomeMunicipio: string | null;
  uf: string;
  setoresComRenda: number;
  faixaMedianaSetores: number[] | null;
}
type Anel = number[][];
interface SetorBruto extends IndicadoresBrutos {
  codigo: string;
  situacao: string | null;
  municipio: string | null;
  bairro: string | null;
  areaKm2: number | null;
  caixa: [number, number, number, number];
  /** Polígonos em polyline codificada (pares [lng, lat], precisão 1e-5); decodificados sob demanda. */
  poligonosCodificados: string[][];
}

const MUNICIPIOS = municipiosMt as MunicipioBruto[];
const BAIRROS = bairrosMt as BairroBruto[];
const SETORES = lerSetores(setoresMt as { campos: string[]; setores: unknown[][] });
const UF_COBERTA = "MT";

/**
 * Lê o formato compacto do gerador: cabeçalho `campos` e uma linha por setor. Campos com ponto
 * ("especie.casa") voltam a ser objetos; `entorno` sem base vira null, como nos outros níveis.
 */
function lerSetores(bruto: { campos: string[]; setores: unknown[][] }): SetorBruto[] {
  return bruto.setores.map((linha) => {
    const o: Record<string, unknown> = {};
    bruto.campos.forEach((campo, i) => {
      const valor = linha.at(i) ?? null;
      const [grupo, chave] = campo.split(".");
      if (!chave) {
        o[campo] = valor;
        return;
      }
      const g = (o[grupo!] ?? {}) as Record<string, unknown>;
      g[chave] = valor;
      o[grupo!] = g;
    });
    if ((o.entorno as { base: number | null } | undefined)?.base == null) o.entorno = null;
    o.poligonosCodificados = o.poligonos;
    delete o.poligonos;
    return o as unknown as SetorBruto;
  });
}

/** Decodifica uma polyline (algoritmo do Google, precisão 1e-5) em pares [lng, lat]. */
export function decodificarPolyline(texto: string): Anel {
  const pontos: Anel = [];
  const atual = [0, 0];
  let i = 0;
  while (i < texto.length) {
    for (const eixo of [0, 1] as const) {
      let resultado = 0;
      let deslocamento = 0;
      let b: number;
      do {
        b = texto.charCodeAt(i++) - 63;
        resultado |= (b & 0x1f) << deslocamento;
        deslocamento += 5;
      } while (b >= 0x20);
      atual[eixo] = (atual[eixo] ?? 0) + (resultado & 1 ? ~(resultado >> 1) : resultado >> 1);
    }
    pontos.push([(atual[0] ?? 0) / 1e5, (atual[1] ?? 0) / 1e5]);
  }
  return pontos;
}

const poligonosDecodificados = new Map<string, Anel[][]>();
function poligonosDoSetor(s: SetorBruto): Anel[][] {
  let p = poligonosDecodificados.get(s.codigo);
  if (!p) {
    p = s.poligonosCodificados.map((pol) => pol.map(decodificarPolyline));
    poligonosDecodificados.set(s.codigo, p);
  }
  return p;
}
const URL_FONTE = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/";
/** Abaixo disso o IBGE já aplica sigilo em parte das variáveis; avisamos que a base é pequena. */
const BASE_MINIMA_RESPONSAVEIS = 50;

export const AVISO_PERFIL_TERRITORIAL =
  "Perfil agregado do território (IBGE, Censo 2022). Não é a renda, o hábito nem o consumo de nenhuma pessoa e não deve ser usado sozinho para decidir crédito, preço ou atendimento.";

export type NivelTerritorial = "setor" | "bairro" | "municipio";
export type FaixaComparada = "abaixo" | "na_media" | "acima";

export interface PerfilTerritorial {
  nivel: NivelTerritorial;
  codigo: string;
  nome: string;
  municipio: { codigo: string; nome: string; uf: string };
  bairro: { codigo: string; nome: string } | null;
  situacao: string | null;
  renda: {
    responsaveis: number | null;
    media: number | null;
    mediana: number | null;
    medianaMunicipio: number | null;
    /** Mediana do território ÷ mediana do município (1 = igual). */
    razaoMunicipio: number | null;
    faixa: FaixaComparada | null;
    /** Menor, mediana e maior mediana entre os setores do bairro. */
    faixaSetores: { minima: number; mediana: number; maxima: number; setores: number } | null;
  };
  populacao: {
    pessoas: number | null;
    domicilios: number | null;
    domiciliosOcupados: number | null;
    mediaMoradores: number | null;
    vagosPct: number | null;
    usoOcasionalPct: number | null;
    umMoradorPct: number | null;
    doisMoradoresPct: number | null;
  };
  moradia: {
    casaPct: number | null;
    condominioPct: number | null;
    apartamentoPct: number | null;
    doisOuMaisBanheirosPct: number | null;
  };
  saneamento: { aguaRedePct: number | null; esgotoRedePct: number | null; lixoColetadoPct: number | null };
  idade: { ate14Pct: number | null; de15a29Pct: number | null; de30a59Pct: number | null; de60maisPct: number | null };
  entorno: {
    pavimentadaPct: number | null;
    iluminacaoPct: number | null;
    calcadaPct: number | null;
    arborizadaPct: number | null;
    bueiroPct: number | null;
    pontoOnibusPct: number | null;
  } | null;
  /** Frases curtas, em pt-BR, com a leitura comercial do entorno. */
  leitura: string[];
  basePequena: boolean;
  fonte: { nome: string; url: string; ano: 2022; geradoEm: string };
  aviso: string;
}

export interface CoberturaTerritorial {
  uf: string;
  municipios: number;
  bairros: number;
  setoresComPoligono: number;
  regiaoSetores: string;
  geradoEm: string;
  fonte: string;
}

// ---------------------------------------------------------------------------

function pct(parte: Contagem, base: Contagem): number | null {
  if (parte === null || base === null || base <= 0) return null;
  return Math.round((parte / base) * 1000) / 10;
}
function somar(...v: Contagem[]): Contagem {
  return v.every((x) => x === null) ? null : v.reduce<number>((s, x) => s + (x ?? 0), 0);
}
function chaveMunicipio(nome: string) {
  return normalizarTexto(nome.trim()).replace(/\s+/g, " ");
}

const municipioPorCodigo = new Map(MUNICIPIOS.map((m) => [m.codigo, m]));
const municipioPorNome = new Map(MUNICIPIOS.map((m) => [chaveMunicipio(m.nome ?? ""), m]));
const bairroPorCodigo = new Map(BAIRROS.map((b) => [b.codigo, b]));
const bairrosPorMunicipio = new Map<string, Map<string, BairroBruto>>();
for (const b of BAIRROS) {
  if (!b.municipio || !b.nome) continue;
  const mapa = bairrosPorMunicipio.get(b.municipio) ?? new Map<string, BairroBruto>();
  mapa.set(chaveBairro(b.nome), b);
  bairrosPorMunicipio.set(b.municipio, mapa);
}

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function faixaDe(razao: number | null): FaixaComparada | null {
  if (razao === null) return null;
  if (razao < 0.85) return "abaixo";
  if (razao > 1.15) return "acima";
  return "na_media";
}

function montar(
  nivel: NivelTerritorial,
  bruto: IndicadoresBrutos,
  ident: {
    codigo: string;
    nome: string;
    municipio: MunicipioBruto;
    bairro: { codigo: string; nome: string } | null;
    situacao: string | null;
    faixaSetores?: number[] | null;
    setoresComRenda?: number;
  },
): PerfilTerritorial {
  const m = ident.municipio;
  const base = bruto.baseDomicilios;
  const razao =
    nivel !== "municipio" && bruto.rendaMediana !== null && m.rendaMediana
      ? Math.round((bruto.rendaMediana / m.rendaMediana) * 100) / 100
      : null;
  const fs = ident.faixaSetores;
  const perfil: PerfilTerritorial = {
    nivel,
    codigo: ident.codigo,
    nome: ident.nome,
    municipio: { codigo: m.codigo, nome: m.nome ?? m.codigo, uf: m.uf },
    bairro: ident.bairro,
    situacao: ident.situacao,
    renda: {
      responsaveis: bruto.responsaveis,
      media: bruto.rendaMedia,
      mediana: bruto.rendaMediana,
      medianaMunicipio: m.rendaMediana,
      razaoMunicipio: razao,
      faixa: faixaDe(razao),
      faixaSetores:
        fs && fs.length === 3
          ? { minima: fs[0]!, mediana: fs[1]!, maxima: fs[2]!, setores: ident.setoresComRenda ?? 0 }
          : null,
    },
    populacao: {
      pessoas: bruto.pessoas,
      domicilios: bruto.domicilios,
      domiciliosOcupados: bruto.domiciliosOcupados,
      mediaMoradores: bruto.mediaMoradores,
      vagosPct: pct(bruto.domiciliosVagos, bruto.domicilios),
      usoOcasionalPct: pct(bruto.domiciliosUsoOcasional, bruto.domicilios),
      umMoradorPct: pct(bruto.moradores.um, base),
      doisMoradoresPct: pct(bruto.moradores.dois, base),
    },
    moradia: {
      casaPct: pct(bruto.especie.casa, base),
      condominioPct: pct(bruto.especie.condominio, base),
      apartamentoPct: pct(bruto.especie.apartamento, base),
      doisOuMaisBanheirosPct: pct(
        somar(bruto.banheiros.dois, bruto.banheiros.tres, bruto.banheiros.quatroOuMais),
        base,
      ),
    },
    saneamento: {
      aguaRedePct: pct(bruto.saneamento.aguaRede, base),
      esgotoRedePct: pct(bruto.saneamento.esgotoRede, base),
      lixoColetadoPct: pct(bruto.saneamento.lixoColetado, base),
    },
    idade: {
      ate14Pct: pct(bruto.idade.ate14, bruto.idade.base),
      de15a29Pct: pct(bruto.idade.de15a29, bruto.idade.base),
      de30a59Pct: pct(bruto.idade.de30a59, bruto.idade.base),
      de60maisPct: pct(bruto.idade.de60mais, bruto.idade.base),
    },
    entorno: bruto.entorno
      ? {
          pavimentadaPct: pct(bruto.entorno.pavimentada, bruto.entorno.base),
          iluminacaoPct: pct(bruto.entorno.iluminacao, bruto.entorno.base),
          calcadaPct: pct(bruto.entorno.calcada, bruto.entorno.base),
          arborizadaPct: pct(bruto.entorno.arborizada, bruto.entorno.base),
          bueiroPct: pct(bruto.entorno.bueiro, bruto.entorno.base),
          pontoOnibusPct: pct(bruto.entorno.pontoOnibus, bruto.entorno.base),
        }
      : null,
    leitura: [],
    basePequena: bruto.responsaveis !== null && bruto.responsaveis < BASE_MINIMA_RESPONSAVEIS,
    fonte: {
      nome: "IBGE — Censo Demográfico 2022, agregados por setores censitários",
      url: URL_FONTE,
      ano: 2022,
      geradoEm: fontesCenso.geradoEm,
    },
    aviso: AVISO_PERFIL_TERRITORIAL,
  };
  perfil.leitura = leitura(perfil, m);
  return perfil;
}

function leitura(p: PerfilTerritorial, m: MunicipioBruto): string[] {
  const frases: string[] = [];
  const { renda } = p;
  if (renda.mediana !== null) {
    if (p.nivel === "municipio" || renda.razaoMunicipio === null) {
      frases.push(`Renda mediana do responsável pelo domicílio: ${reais(renda.mediana)} por mês.`);
    } else {
      const dif = Math.round((renda.razaoMunicipio - 1) * 100);
      const comparacao = dif === 0 ? "igual à" : dif > 0 ? `${dif}% acima da` : `${Math.abs(dif)}% abaixo da`;
      frases.push(
        `Renda mediana do responsável ${reais(renda.mediana)}, ${comparacao} de ${p.municipio.nome} (${reais(renda.medianaMunicipio ?? 0)}).`,
      );
    }
  } else {
    frases.push("Renda sob sigilo do IBGE neste recorte (poucos domicílios).");
  }
  if (renda.faixaSetores && renda.faixaSetores.setores > 1 && renda.faixaSetores.maxima > renda.faixaSetores.minima) {
    frases.push(
      `Dentro do bairro a mediana varia de ${reais(renda.faixaSetores.minima)} a ${reais(renda.faixaSetores.maxima)} entre ${renda.faixaSetores.setores} setores.`,
    );
  }
  const { moradia, populacao, idade } = p;
  const vertical = somar(moradia.apartamentoPct, moradia.condominioPct);
  if (vertical !== null && vertical >= 15)
    frases.push(`${vertical.toLocaleString("pt-BR")}% dos domicílios são apartamento ou casa em condomínio.`);
  else if (moradia.casaPct !== null) frases.push(`Predomínio de casas (${moradia.casaPct.toLocaleString("pt-BR")}%).`);
  const pequenos = somar(populacao.umMoradorPct, populacao.doisMoradoresPct);
  if (pequenos !== null && pequenos >= 45)
    frases.push(
      `${pequenos.toLocaleString("pt-BR")}% dos domicílios têm 1 ou 2 moradores: procura por imóveis menores.`,
    );
  if (moradia.doisOuMaisBanheirosPct !== null) {
    const doMunicipio = pct(somar(m.banheiros.dois, m.banheiros.tres, m.banheiros.quatroOuMais), m.baseDomicilios);
    frases.push(
      `${moradia.doisOuMaisBanheirosPct.toLocaleString("pt-BR")}% dos domicílios têm 2 ou mais banheiros${
        p.nivel !== "municipio" && doMunicipio !== null ? ` (município: ${doMunicipio.toLocaleString("pt-BR")}%)` : ""
      }.`,
    );
  }
  if (idade.de60maisPct !== null && idade.de60maisPct >= 15)
    frases.push(`População mais velha: ${idade.de60maisPct.toLocaleString("pt-BR")}% tem 60 anos ou mais.`);
  if (idade.ate14Pct !== null && idade.ate14Pct >= 25)
    frases.push(`Muitas famílias com crianças: ${idade.ate14Pct.toLocaleString("pt-BR")}% têm até 14 anos.`);
  if (populacao.vagosPct !== null && populacao.vagosPct >= 10)
    frases.push(
      `${populacao.vagosPct.toLocaleString("pt-BR")}% dos domicílios estavam vagos no Censo: oferta disponível.`,
    );
  if (p.entorno?.pavimentadaPct !== null && p.entorno?.pavimentadaPct !== undefined && p.entorno.pavimentadaPct < 80)
    frases.push(`Só ${p.entorno.pavimentadaPct.toLocaleString("pt-BR")}% dos domicílios ficam em rua pavimentada.`);
  if (p.saneamento.esgotoRedePct !== null && p.saneamento.esgotoRedePct < 50)
    frases.push(`Rede de esgoto atende ${p.saneamento.esgotoRedePct.toLocaleString("pt-BR")}% dos domicílios.`);
  if (p.basePequena) frases.push("Base pequena: poucos domicílios, leia os percentuais com cautela.");
  return frases;
}

// ---------------------------------------------------------------------------

/** Resolve o município por código IBGE (7 dígitos) ou nome, dentro da UF coberta. */
function resolverMunicipio(cidade: string | null | undefined, uf?: string | null): MunicipioBruto | undefined {
  if (!cidade?.trim()) return undefined;
  if (uf && uf.trim().toUpperCase() !== UF_COBERTA && !/^\d{7}$/.test(cidade.trim())) return undefined;
  const c = cidade.trim();
  return /^\d{7}$/.test(c) ? municipioPorCodigo.get(c) : municipioPorNome.get(chaveMunicipio(c));
}

export function perfilMunicipio(cidade: string, uf?: string | null): PerfilTerritorial | undefined {
  const m = resolverMunicipio(cidade, uf);
  if (!m) return undefined;
  return montar("municipio", m, {
    codigo: m.codigo,
    nome: m.nome ?? m.codigo,
    municipio: m,
    bairro: null,
    situacao: null,
  });
}

function perfilDeBairro(b: BairroBruto): PerfilTerritorial | undefined {
  const m = b.municipio ? municipioPorCodigo.get(b.municipio) : undefined;
  if (!m) return undefined;
  return montar("bairro", b, {
    codigo: b.codigo,
    nome: b.nome ?? b.codigo,
    municipio: m,
    bairro: { codigo: b.codigo, nome: b.nome ?? b.codigo },
    situacao: null,
    faixaSetores: b.faixaMedianaSetores,
    setoresComRenda: b.setoresComRenda,
  });
}

/** Bairro oficial do IBGE pelo código de 10 dígitos (o mesmo usado em geografia-tga.ts). */
export function perfilBairroPorCodigo(codigo: string): PerfilTerritorial | undefined {
  const b = bairroPorCodigo.get(codigo.trim());
  return b ? perfilDeBairro(b) : undefined;
}

/**
 * Bairro pelo nome, dentro do município informado. Sem município, só procura em Tangará da Serra (sede da
 * operação), como a referência anterior. Correspondência exata após normalizar acentos e Jd./Res.
 */
export function perfilBairro(nome: string, cidade?: string | null, uf?: string | null): PerfilTerritorial | undefined {
  const m = resolverMunicipio(cidade?.trim() ? cidade : "5107958", cidade?.trim() ? uf : UF_COBERTA);
  if (!m || !nome.trim()) return undefined;
  const b = bairrosPorMunicipio.get(m.codigo)?.get(chaveBairro(nome));
  return b ? perfilDeBairro(b) : undefined;
}

function dentroDoAnel(x: number, y: number, anel: Anel) {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const a = anel[i]!,
      b = anel[j]!;
    const xi = a[0]!,
      yi = a[1]!,
      xj = b[0]!,
      yj = b[1]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}
/** Ponto no polígono com furos (primeiro anel externo, demais internos). */
export function pontoNoPoligono(longitude: number, latitude: number, poligono: Anel[]) {
  const [externo, ...furos] = poligono;
  if (!externo || !dentroDoAnel(longitude, latitude, externo)) return false;
  return !furos.some((f) => dentroDoAnel(longitude, latitude, f));
}

/** Setor censitário de MT que contém a coordenada. */
export function setorPorCoordenada(latitude: number, longitude: number): SetorBruto | undefined {
  for (const s of SETORES) {
    const [x0, y0, x1, y1] = s.caixa;
    if (longitude < x0 || longitude > x1 || latitude < y0 || latitude > y1) continue;
    if (poligonosDoSetor(s).some((p) => pontoNoPoligono(longitude, latitude, p))) return s;
  }
  return undefined;
}

export function perfilPorCoordenada(latitude: number, longitude: number): PerfilTerritorial | undefined {
  const s = setorPorCoordenada(latitude, longitude);
  const m = s?.municipio ? municipioPorCodigo.get(s.municipio) : undefined;
  if (!s || !m) return undefined;
  const nomeBairro = s.bairro ? (bairroPorCodigo.get(s.bairro)?.nome ?? null) : null;
  return montar("setor", s, {
    codigo: s.codigo,
    nome: `Setor ${s.codigo}${nomeBairro ? ` · ${nomeBairro}` : ""}`,
    municipio: m,
    bairro: s.bairro && nomeBairro ? { codigo: s.bairro, nome: nomeBairro } : null,
    situacao: s.situacao,
  });
}

/**
 * Melhor perfil disponível, do mais fino ao mais amplo: setor (coordenada), bairro (nome + cidade) e
 * município. Nunca geocodifica endereço: só usa coordenada que já exista (por exemplo, a do imóvel).
 */
export function perfilTerritorial(entrada: {
  latitude?: number | null;
  longitude?: number | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
}): PerfilTerritorial | undefined {
  if (typeof entrada.latitude === "number" && typeof entrada.longitude === "number") {
    const s = perfilPorCoordenada(entrada.latitude, entrada.longitude);
    if (s) return s;
  }
  if (entrada.bairro?.trim()) {
    const b = perfilBairro(entrada.bairro, entrada.cidade, entrada.uf);
    if (b) return b;
  }
  return entrada.cidade ? perfilMunicipio(entrada.cidade, entrada.uf) : undefined;
}

/** Ranking dos bairros de um município pela mediana de renda (útil para captação e campanha). */
export function bairrosDoMunicipio(cidade: string, uf?: string | null) {
  const m = resolverMunicipio(cidade, uf);
  if (!m) return [];
  return BAIRROS.filter((b) => b.municipio === m.codigo)
    .map((b) => perfilDeBairro(b))
    .filter((p): p is PerfilTerritorial => !!p)
    .sort((a, b) => (b.renda.mediana ?? -1) - (a.renda.mediana ?? -1));
}

export function coberturaTerritorial(): CoberturaTerritorial {
  return {
    uf: UF_COBERTA,
    municipios: MUNICIPIOS.length,
    bairros: BAIRROS.length,
    setoresComPoligono: SETORES.length,
    regiaoSetores: "todo o estado de Mato Grosso",
    geradoEm: fontesCenso.geradoEm,
    fonte: fontesCenso.fonte,
  };
}
