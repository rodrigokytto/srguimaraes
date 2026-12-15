/**
 * Clima por obra (Open-Meteo, sem chave de API).
 *
 * Converte a cidade/UF da obra em coordenadas (base local das cidades de MT e principais capitais BR),
 * busca a previsão diária de 7 dias e classifica o risco para serviços sensíveis à chuva
 * (concretagem, terraplenagem, cobertura, pintura externa, alvenaria, instalação de esquadrias).
 *
 * Garantias: cache em memória com TTL, timeout por requisição, nova tentativa em falha transitória,
 * validação da resposta com Zod e degradação graciosa (nunca lança para o chamador: retorna
 * `disponivel: false` com o motivo). Nenhum dado do clima é gravado; é leitura externa.
 */
import { z } from "zod";

export type NivelRisco = "baixo" | "atencao" | "alto";

export interface Coordenadas {
  latitude: number;
  longitude: number;
}

export interface DiaPrevisao {
  data: string;
  chuvaMm: number;
  probabilidadePct: number | null;
  codigoTempo: number | null;
  descricao: string;
  tMaxC: number | null;
  tMinC: number | null;
  ventoMaxKmh: number | null;
  risco: NivelRisco;
}

export interface PrevisaoCidade {
  disponivel: boolean;
  cidade: string;
  uf: string;
  coordenadas: Coordenadas | null;
  fonte: "open-meteo" | "cache" | "indisponivel";
  geradaEm: string;
  dias: DiaPrevisao[];
  resumo: {
    chuvaSemanaMm: number;
    diasRiscoAlto: number;
    diasAtencao: number;
    primeiraChuvaEm: string | null;
  };
  motivo?: string;
}

export interface ServicoSensivel {
  id: string;
  nome: string;
  /** Chuva diária (mm) a partir da qual o serviço fica comprometido. */
  chuvaMaximaMm: number;
  /** Dias secos consecutivos necessários. */
  diasNecessarios: number;
  motivo: string;
}

export const SERVICOS_SENSIVEIS: ServicoSensivel[] = [
  {
    id: "concretagem",
    nome: "Concretagem (lajes, pilares, fundação)",
    chuvaMaximaMm: 2,
    diasNecessarios: 1,
    motivo: "Concreto com chuva perde relação a/c e acabamento; peças expostas exigem proteção.",
  },
  {
    id: "terraplenagem",
    nome: "Terraplenagem e compactação de solo",
    chuvaMaximaMm: 1,
    diasNecessarios: 2,
    motivo: "Solo úmido não atinge grau de compactação e prolonga a secagem (CBR/Proctor).",
  },
  {
    id: "cobertura",
    nome: "Cobertura e impermeabilização",
    chuvaMaximaMm: 3,
    diasNecessarios: 2,
    motivo: "Telhados e mantas aderidas exigem substrato seco.",
  },
  {
    id: "pintura_externa",
    nome: "Pintura externa e fachada",
    chuvaMaximaMm: 3,
    diasNecessarios: 2,
    motivo: "Umidade na fachada causa manchas, bolhas e perda de aderência.",
  },
  {
    id: "alvenaria",
    nome: "Alvenaria e reboco",
    chuvaMaximaMm: 5,
    diasNecessarios: 1,
    motivo: "Argamassa com excesso de água perde resistência e exige cura protegida.",
  },
  {
    id: "esquadrias",
    nome: "Instalação de esquadrias e vidros",
    chuvaMaximaMm: 2,
    diasNecessarios: 1,
    motivo: "Silicone e selantes não curam com superfície molhada.",
  },
];

export function servicoSensivel(id: string): ServicoSensivel | null {
  return SERVICOS_SENSIVEIS.find((s) => s.id === id) ?? null;
}

/** Remove acentos, pontuação e espaços extras para comparar cidades. */
export function normalizarCidade(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Entrada = [uf: string, cidade: string, latitude: number, longitude: number];

const CIDADES: Entrada[] = [
  ["MT", "Tangará da Serra", -14.6231, -57.4894],
  ["MT", "Cuiabá", -15.6014, -56.0979],
  ["MT", "Várzea Grande", -15.6467, -56.1328],
  ["MT", "Sinop", -11.8642, -55.5028],
  ["MT", "Rondonópolis", -16.4706, -54.6356],
  ["MT", "Sorriso", -12.5453, -55.7111],
  ["MT", "Lucas do Rio Verde", -13.0583, -55.9208],
  ["MT", "Primavera do Leste", -15.5575, -54.2814],
  ["MT", "Barra do Garças", -15.89, -52.2567],
  ["MT", "Cáceres", -16.0706, -57.6811],
  ["MT", "Alta Floresta", -9.8756, -56.0861],
  ["MT", "Juína", -11.4247, -58.7578],
  ["MT", "Nova Mutum", -13.8383, -56.0744],
  ["MT", "Campo Verde", -15.5456, -55.1628],
  ["MT", "Nova Olímpia", -14.4128, -57.2856],
  ["MT", "Colíder", -10.8125, -55.4508],
  ["MT", "Peixoto de Azevedo", -10.2261, -54.9794],
  ["MT", "Paranatinga", -14.43, -54.0508],
  ["MT", "São José do Rio Claro", -13.4397, -56.7189],
  ["MT", "Diamantino", -14.4075, -56.4453],
  ["MT", "Nobres", -14.7181, -56.3308],
  ["MT", "Rosário Oeste", -14.8364, -56.4278],
  ["MT", "Poconé", -16.2567, -56.6228],
  ["MT", "Mirassol d'Oeste", -15.675, -58.0908],
  ["MT", "Pontes e Lacerda", -15.2258, -59.3353],
  ["MT", "Jaciara", -15.965, -54.9683],
  ["GO", "Goiânia", -16.6869, -49.2648],
  ["MS", "Campo Grande", -20.4697, -54.6201],
  ["DF", "Brasília", -15.7939, -47.8828],
  ["SP", "São Paulo", -23.5505, -46.6333],
  ["RJ", "Rio de Janeiro", -22.9068, -43.1729],
  ["MG", "Belo Horizonte", -19.9167, -43.9345],
  ["TO", "Palmas", -10.1681, -48.3317],
  ["RO", "Porto Velho", -8.7608, -63.8999],
  ["PR", "Curitiba", -25.4284, -49.2733],
];

const INDICE_CIDADES = new Map<string, Coordenadas>();
for (const [ufE, cidade, latitude, longitude] of CIDADES) {
  INDICE_CIDADES.set(`${ufE}:${normalizarCidade(cidade)}`, { latitude, longitude });
}

/** Coordenadas da cidade (UF obrigatória para evitar homônimos) ou null quando não mapeada. */
export function coordenadasDe(cidade: string, uf: string): Coordenadas | null {
  return INDICE_CIDADES.get(`${uf.trim().toUpperCase()}:${normalizarCidade(cidade)}`) ?? null;
}

export function cidadesConhecidas(): { uf: string; cidade: string }[] {
  return CIDADES.map(([ufE, cidade]) => ({ uf: ufE, cidade }));
}

const CODIGOS_TEMPO: Record<number, string> = {
  0: "Céu limpo",
  1: "Predominantemente limpo",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Nevoeiro",
  48: "Nevoeiro com geada",
  51: "Garoa fraca",
  53: "Garoa moderada",
  55: "Garoa forte",
  61: "Chuva fraca",
  63: "Chuva moderada",
  65: "Chuva forte",
  80: "Pancadas fracas",
  81: "Pancadas moderadas",
  82: "Pancadas violentas",
  95: "Tempestade",
  96: "Tempestade com granizo",
  99: "Tempestade forte com granizo",
};

export function descricaoTempo(codigo: number | null): string {
  if (codigo === null) return "Sem informação";
  return CODIGOS_TEMPO[codigo] ?? "Condição variável";
}

/**
 * Classificação do dia para a obra. A probabilidade só conta quando há chuva prevista (≥1 mm), para
 * não marcar dias secos como risco.
 * - alto: ≥20 mm, ou ≥10 mm com probabilidade ≥80%, ou vento ≥70 km/h;
 * - atenção: ≥5 mm, ou ≥1 mm com probabilidade ≥60%, ou vento ≥50 km/h;
 * - baixo: resto.
 */
export function classificarDia(
  chuvaMm: number,
  probabilidadePct: number | null,
  ventoMaxKmh: number | null,
): NivelRisco {
  const chuva = Number.isFinite(chuvaMm) && chuvaMm > 0 ? chuvaMm : 0;
  const prob = Number.isFinite(probabilidadePct ?? Number.NaN) ? (probabilidadePct as number) : 0;
  const vento = Number.isFinite(ventoMaxKmh ?? Number.NaN) ? (ventoMaxKmh as number) : 0;
  if (chuva >= 20 || (prob >= 80 && chuva >= 10) || vento >= 70) return "alto";
  if (chuva >= 5 || (chuva >= 1 && prob >= 60) || vento >= 50) return "atencao";
  return "baixo";
}

/** Dias recomendados para um serviço (chuva ≤ limite). */
export function diasRecomendados(servicoId: string, dias: DiaPrevisao[]): string[] {
  const s = servicoSensivel(servicoId);
  if (!s) return [];
  const aptos = dias.filter((d) => d.chuvaMm <= s.chuvaMaximaMm && d.risco !== "alto");
  if (s.diasNecessarios <= 1) return aptos.map((d) => d.data);
  const out: string[] = [];
  for (let i = 0; i + s.diasNecessarios <= aptos.length; i++) {
    const janela = aptos.slice(i, i + s.diasNecessarios);
    const idx = dias.indexOf(janela[0] as DiaPrevisao);
    const sequencia = dias.slice(idx, idx + s.diasNecessarios);
    if (sequencia.length === s.diasNecessarios && sequencia.every((d) => aptos.includes(d))) {
      out.push(sequencia[0]!.data);
    }
  }
  return out;
}

/** Melhor janela de início para o serviço (primeiro dia de `diasNecessarios` seguidos aptos). */
export function melhorJanela(servicoId: string, dias: DiaPrevisao[]): { inicio: string; fim: string } | null {
  const s = servicoSensivel(servicoId);
  const inicios = diasRecomendados(servicoId, dias);
  if (!s || !inicios.length) return null;
  const inicio = inicios[0]!;
  const idx = dias.findIndex((d) => d.data === inicio);
  const fim = dias[idx + s.diasNecessarios - 1]?.data ?? inicio;
  return { inicio, fim };
}

const numeroOuNull = z
  .number()
  .nullable()
  .optional()
  .transform((v) => (v === undefined ? null : v));

const respostaOpenMeteo = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().optional(),
  daily: z.object({
    time: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1),
    precipitation_sum: z.array(numeroOuNull),
    precipitation_probability_max: z.array(numeroOuNull),
    weather_code: z.array(numeroOuNull),
    temperature_2m_max: z.array(numeroOuNull),
    temperature_2m_min: z.array(numeroOuNull),
    wind_speed_10m_max: z.array(numeroOuNull),
  }),
});

export type FetchLike = (
  url: string,
  init?: { signal?: AbortSignal },
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

export function urlPrevisao(coordenadas: Coordenadas, dias: number, fuso = "America/Cuiaba"): string {
  const p = new URLSearchParams({
    latitude: coordenadas.latitude.toFixed(4),
    longitude: coordenadas.longitude.toFixed(4),
    daily:
      "precipitation_sum,precipitation_probability_max,weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max",
    timezone: fuso,
    forecast_days: String(Math.min(16, Math.max(1, dias))),
  });
  return `https://api.open-meteo.com/v1/forecast?${p.toString()}`;
}

const arred = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);

export function montarPrevisao(
  cidade: string,
  uf: string,
  coordenadas: Coordenadas,
  bruto: unknown,
  geradaEm: string,
  fonte: PrevisaoCidade["fonte"] = "open-meteo",
): PrevisaoCidade {
  const d = respostaOpenMeteo.parse(bruto).daily;
  const dias: DiaPrevisao[] = d.time.map((data, i) => {
    const chuvaMm = arred(d.precipitation_sum[i] ?? 0) ?? 0;
    const prob = d.precipitation_probability_max[i] ?? null;
    const vento = d.wind_speed_10m_max[i] ?? null;
    const codigo = d.weather_code[i] === null ? null : Math.round(d.weather_code[i] as number);
    return {
      data,
      chuvaMm,
      probabilidadePct: prob === null ? null : Math.round(prob),
      codigoTempo: codigo,
      descricao: descricaoTempo(codigo),
      tMaxC: arred(d.temperature_2m_max[i] ?? null),
      tMinC: arred(d.temperature_2m_min[i] ?? null),
      ventoMaxKmh: arred(vento),
      risco: classificarDia(chuvaMm, prob, vento),
    };
  });
  return {
    disponivel: true,
    cidade,
    uf: uf.toUpperCase(),
    coordenadas,
    fonte,
    geradaEm,
    dias,
    resumo: {
      chuvaSemanaMm: arred(dias.reduce((s, x) => s + x.chuvaMm, 0)) ?? 0,
      diasRiscoAlto: dias.filter((x) => x.risco === "alto").length,
      diasAtencao: dias.filter((x) => x.risco === "atencao").length,
      primeiraChuvaEm: dias.find((x) => x.chuvaMm >= 1)?.data ?? null,
    },
  };
}

function indisponivel(
  cidade: string,
  uf: string,
  coordenadas: Coordenadas | null,
  motivo: string,
  geradaEm: string,
): PrevisaoCidade {
  return {
    disponivel: false,
    cidade,
    uf: uf.toUpperCase(),
    coordenadas,
    fonte: "indisponivel",
    geradaEm,
    dias: [],
    resumo: { chuvaSemanaMm: 0, diasRiscoAlto: 0, diasAtencao: 0, primeiraChuvaEm: null },
    motivo,
  };
}

export interface OpcoesClima {
  fetchImpl?: FetchLike;
  ttlMs?: number;
  timeoutMs?: number;
  tentativas?: number;
  agora?: () => Date;
  dias?: number;
  baseUrl?: string;
}

/** Serviço com cache por coordenada+dias; falhas não ficam em cache. */
export class ServicoClima {
  private readonly cache = new Map<string, { expira: number; valor: PrevisaoCidade }>();
  private readonly emVoo = new Map<string, Promise<PrevisaoCidade>>();
  private readonly fetchImpl: FetchLike;
  private readonly ttlMs: number;
  private readonly timeoutMs: number;
  private readonly tentativas: number;
  private readonly agora: () => Date;
  private readonly dias: number;

  constructor(opcoes: OpcoesClima = {}) {
    const f = opcoes.fetchImpl ?? (globalThis.fetch as unknown as FetchLike | undefined);
    if (!f) throw new Error("fetch indisponível para o serviço de clima");
    this.fetchImpl = f;
    this.ttlMs = opcoes.ttlMs ?? 30 * 60_000;
    this.timeoutMs = opcoes.timeoutMs ?? 8_000;
    this.tentativas = Math.max(1, opcoes.tentativas ?? 2);
    this.agora = opcoes.agora ?? (() => new Date());
    this.dias = Math.min(16, Math.max(1, opcoes.dias ?? 7));
  }

  async previsao(cidade: string, uf: string): Promise<PrevisaoCidade> {
    const coord = coordenadasDe(cidade, uf);
    if (!coord) {
      return indisponivel(
        cidade,
        uf,
        null,
        `Cidade "${cidade}/${uf}" ainda não tem coordenadas cadastradas.`,
        this.agora().toISOString(),
      );
    }
    const chave = `${coord.latitude.toFixed(3)},${coord.longitude.toFixed(3)}:${this.dias}`;
    const emCache = this.cache.get(chave);
    if (emCache && emCache.expira > this.agora().getTime()) return { ...emCache.valor, fonte: "cache" };
    // Requisições simultâneas para a mesma cidade compartilham uma única chamada de rede.
    const jaEmVoo = this.emVoo.get(chave);
    if (jaEmVoo) {
      const base = await jaEmVoo;
      return { ...base, cidade, uf: uf.toUpperCase() };
    }
    const promessa = this.buscar(cidade, uf, coord, chave, emCache?.valor);
    this.emVoo.set(chave, promessa);
    try {
      return await promessa;
    } finally {
      this.emVoo.delete(chave);
    }
  }

  private async buscar(
    cidade: string,
    uf: string,
    coord: Coordenadas,
    chave: string,
    antigo?: PrevisaoCidade,
  ): Promise<PrevisaoCidade> {
    const agora = this.agora();
    const iso = agora.toISOString();
    let ultimoErro = "";
    for (let t = 0; t < this.tentativas; t++) {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), this.timeoutMs) : null;
      (timer as unknown as { unref?: () => void } | null)?.unref?.();
      try {
        const r = await this.fetchImpl(urlPrevisao(coord, this.dias), ctrl ? { signal: ctrl.signal } : undefined);
        if (!r.ok) {
          ultimoErro = `Open-Meteo respondeu ${r.status}`;
          if (r.status < 500 && r.status !== 429) break;
          continue;
        }
        const valor = montarPrevisao(cidade, uf, coord, await r.json(), iso);
        this.cache.set(chave, { expira: agora.getTime() + this.ttlMs, valor });
        return valor;
      } catch (e) {
        ultimoErro = e instanceof Error ? e.message : String(e);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    // Degradação: se há valor antigo no cache, usa-o marcado como cache.
    if (antigo)
      return {
        ...antigo,
        cidade,
        uf: uf.toUpperCase(),
        fonte: "cache",
        motivo: `Usando previsão anterior: ${ultimoErro}`,
      };
    return indisponivel(cidade, uf, coord, `Previsão indisponível: ${ultimoErro || "falha desconhecida"}`, iso);
  }

  limparCache() {
    this.cache.clear();
    this.emVoo.clear();
  }
}

export interface ObraParaClima {
  id: string;
  codigo?: string | null;
  nome: string;
  status?: string | null;
  cidade: string;
  uf: string;
}

export interface ClimaObra extends ObraParaClima {
  previsao: PrevisaoCidade;
  riscoObra: NivelRisco;
  proximos3Dias: DiaPrevisao[];
}

function pior(a: NivelRisco, b: NivelRisco): NivelRisco {
  const ordem: NivelRisco[] = ["baixo", "atencao", "alto"];
  return ordem.indexOf(a) >= ordem.indexOf(b) ? a : b;
}

/** Previsão de várias obras em paralelo (máx. 4 por vez); cidades repetidas reaproveitam cache. */
export async function climaDasObras(obras: ObraParaClima[], servico: ServicoClima): Promise<ClimaObra[]> {
  const out: ClimaObra[] = [];
  const fila = [...obras];
  const trabalhar = async () => {
    for (let o = fila.shift(); o; o = fila.shift()) {
      const previsao = await servico.previsao(o.cidade, o.uf);
      const proximos3Dias = previsao.dias.slice(0, 3);
      const riscoObra = proximos3Dias.reduce<NivelRisco>((r, d) => pior(r, d.risco), "baixo");
      out.push({ ...o, previsao, riscoObra, proximos3Dias });
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, obras.length) }, trabalhar));
  return out.sort((a, b) => (a.codigo ?? "").localeCompare(b.codigo ?? "") || a.nome.localeCompare(b.nome));
}

const OBRAS_ATIVAS = new Set(["planejada", "em_andamento", "paralisada"]);

export interface PendenciaClima {
  chave: string;
  titulo: string;
  detalhe: string;
  severidade: "info" | "atencao" | "critica";
  obraId: string;
  obraNome: string;
  prazoEm: string | null;
}

/**
 * Pendências para obras ativas com chuva relevante nos próximos 3 dias:
 * ≥50 mm em um dia = crítica; risco alto ou ≥20 mm = atenção; ≥5 mm = info.
 */
export function pendenciasClima(obras: ClimaObra[], hoje: string): PendenciaClima[] {
  const out: PendenciaClima[] = [];
  for (const o of obras) {
    if (o.status && !OBRAS_ATIVAS.has(o.status)) continue;
    if (!o.previsao.disponivel) continue;
    for (const d of o.proximos3Dias) {
      if (d.chuvaMm < 5) continue;
      const severidade = d.chuvaMm >= 50 ? "critica" : d.risco === "alto" || d.chuvaMm >= 20 ? "atencao" : "info";
      out.push({
        chave: `clima:${o.id}:${d.data}`,
        obraId: o.id,
        obraNome: o.nome,
        titulo: `Chuva prevista em ${o.nome} em ${d.data} (${d.chuvaMm} mm)`,
        detalhe: `${d.descricao}; probabilidade ${d.probabilidadePct ?? "n/d"}%. Proteger concretagens, evitar terraplenagem e programar drenagem do canteiro.`,
        severidade,
        prazoEm: d.data,
      });
    }
    if (out.length >= 200) break;
  }
  return out.slice(0, 200);
}

let provedorAtual: ServicoClima | null = null;

/** Injeta o serviço usado pela rotina automática `chuva_prevista_obra`. */
export function definirProvedorClima(s: ServicoClima | null) {
  provedorAtual = s;
}

export function provedorClima(): ServicoClima | null {
  return provedorAtual;
}
