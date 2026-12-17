/**
 * Consultas reais a fontes públicas gratuitas, sem credencial:
 * - BrasilAPI (CNPJ, CEP, DDD, feriados, FIPE veículos, bancos)
 * - IBGE (municípios por UF, população municipal, malha GeoJSON)
 * - Banco Central (SGS, PTAX/Olinda)
 * - AwesomeAPI (câmbio comercial)
 * - Open-Meteo (previsão do tempo e geocodificação)
 *
 * Nada é simulado: cada função chama a fonte, valida o formato e devolve o dado com a URL, a hora
 * da consulta e a fonte. Falha vira resultado `ok: false` com o motivo, nunca dado inventado.
 */

export type FonteDadosPublicos =
  | "brasilapi-cnpj"
  | "brasilapi-cep"
  | "brasilapi-ddd"
  | "brasilapi-feriados"
  | "brasilapi-fipe-marcas"
  | "brasilapi-fipe-veiculos"
  | "brasilapi-fipe-preco"
  | "brasilapi-bancos"
  | "ibge-municipios"
  | "ibge-populacao"
  | "ibge-malha"
  | "bcb-sgs"
  | "bcb-ptax"
  | "awesomeapi-cambio"
  | "open-meteo-previsao"
  | "open-meteo-geocodificacao";

export interface ResultadoDadosPublicos<T = unknown> {
  ok: boolean;
  fonte: FonteDadosPublicos;
  url: string;
  consultadoEm: string;
  dados: T | null;
  erro?: string;
  /** Código HTTP da fonte (ou "-" em falha de rede). */
  ack?: string;
  /** Tempo medido da chamada real. */
  latenciaEfetivaMs?: number;
  /** Fonte reserva que respondeu quando a principal recusou (ex.: limite por IP do servidor). */
  reserva?: string;
  /** Motivo da recusa da fonte principal quando a reserva respondeu. */
  recusaPrincipal?: string;
}

interface FonteReserva<T> {
  nome: string;
  url: string;
  validar: (x: unknown) => T;
  headers?: Record<string, string>;
}

type Cambio = Record<string, { compra: number; venda: number; maximo: number; minimo: number; em: string }>;
type Tempo = {
  atual: { temperaturaC: number | null; chuvaMm: number | null; ventoKmh: number | null };
  dias: {
    data: string;
    maximaC: number | null;
    minimaC: number | null;
    chuvaMm: number | null;
    chanceChuva: number | null;
  }[];
};

/** Reserva de câmbio (ExchangeRate-API aberta, base USD, sem chave) quando a AwesomeAPI limita o IP do servidor. */
function reservaCambio(pares: string[]): FonteReserva<Cambio>[] {
  return [
    {
      nome: "open-er-api",
      url: "https://open.er-api.com/v6/latest/USD",
      validar: validar((x) => {
        if (!obj(x) || x.result !== "success" || !obj(x.rates)) return null;
        const rates = x.rates as Record<string, unknown>;
        const taxa = (c = "") => (typeof rates[c] === "number" ? (rates[c] as number) : null);
        const usd = taxa("USD");
        if (!usd) return null;
        const saida: Cambio = {};
        for (const par of pares) {
          const [de, para] = par.split("-");
          const a = taxa(de);
          const b = taxa(para);
          if (!a || !b) continue;
          const v = Math.round((b / a) * 10000) / 10000;
          saida[`${de}${para}`] = {
            compra: v,
            venda: v,
            maximo: v,
            minimo: v,
            em: String(x.time_last_update_utc ?? ""),
          };
        }
        return Object.keys(saida).length > 0 ? saida : null;
      }),
    },
  ];
}

/** Reserva de previsão (MET Norway, dados abertos sem chave) quando o Open-Meteo limita o IP do servidor. */
function reservaTempo(latitude: number, longitude: number, dias: number): FonteReserva<Tempo>[] {
  return [
    {
      nome: "met-no",
      url: `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${latitude.toFixed(4)}&lon=${longitude.toFixed(4)}`,
      headers: { "user-agent": UA_MET },
      validar: validar((x) => {
        if (!obj(x) || !obj(x.properties) || !Array.isArray(x.properties.timeseries)) return null;
        const pontos = x.properties.timeseries.filter(obj);
        if (pontos.length === 0) return null;
        const sub = (v: unknown, k: string): unknown => (obj(v) ? v[k] : undefined);
        const detalhes = (p: Record<string, unknown> | undefined) => {
          if (!p) return {};
          const d = sub(sub(p.data, "instant"), "details");
          return obj(d) ? d : {};
        };
        const chuva = (p: Record<string, unknown>): number | null => {
          const bloco = sub(p.data, "next_1_hours") ?? sub(p.data, "next_6_hours");
          const d = sub(bloco, "details");
          return obj(d) && typeof d.precipitation_amount === "number" ? d.precipitation_amount : null;
        };
        // Tangará da Serra/MT usa UTC-4 o ano todo (sem horário de verão).
        const diaLocal = (t: string) => new Date(Date.parse(t) - 4 * 3_600_000).toISOString().slice(0, 10);
        const ponto0 = pontos[0];
        if (!ponto0) return null;
        const primeiro = detalhes(ponto0);
        const atual = {
          temperaturaC: typeof primeiro.air_temperature === "number" ? primeiro.air_temperature : null,
          chuvaMm: chuva(ponto0),
          ventoKmh: typeof primeiro.wind_speed === "number" ? Math.round(primeiro.wind_speed * 36) / 10 : null,
        };
        const porDia = new Map<string, { max: number | null; min: number | null; chuva: number | null }>();
        for (const p of pontos) {
          const dia = diaLocal(String(p.time ?? ""));
          const t = detalhes(p).air_temperature;
          const c = chuva(p);
          const e = porDia.get(dia) ?? { max: null, min: null, chuva: null };
          if (typeof t === "number") {
            e.max = e.max === null ? t : Math.max(e.max, t);
            e.min = e.min === null ? t : Math.min(e.min, t);
          }
          if (c !== null) e.chuva = (e.chuva ?? 0) + c;
          porDia.set(dia, e);
        }
        const lista = [...porDia.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(0, dias)
          .map(([data, e]) => ({
            data,
            maximaC: e.max,
            minimaC: e.min,
            chuvaMm: e.chuva === null ? null : Math.round(e.chuva * 10) / 10,
            chanceChuva: null,
          }));
        return lista.length > 0 ? { atual, dias: lista } : null;
      }),
    },
  ];
}

/** Identificação exigida pela MET Norway (dados abertos de previsão, sem chave). */
const UA_MET = "KyttoGuimaraesIntegracoes/1.0 (https://guimaraes.kytto.com.br)";

export interface OpcoesDadosPublicos {
  requisitar?: typeof fetch;
  agora?: () => Date;
  prazoMs?: number;
  /** Cache em memória por URL (segundos). Padrão: 300 s. 0 desliga. */
  cacheSegundos?: number;
}

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 KyttoGuimaraes/1.0";

export class ErroEntrada extends Error {}

function soDigitos(v: string, nome: string): string {
  const d = v.replace(/\D/g, "");
  if (!d) throw new ErroEntrada(`Informe ${nome}.`);
  return d;
}

function validar<T>(fn: (x: unknown) => T | null): (x: unknown) => T {
  return (x) => {
    const v = fn(x);
    if (v === null) throw new Error("Resposta fora do formato esperado da fonte.");
    return v;
  };
}

const obj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/**
 * Hosts fixos de dados abertos e prefixos de caminho que o conector do servidor pode consultar.
 * Lista fechada: só https, sem credenciais, sem porta alternativa e sem outro caminho.
 */
export const FONTES_DADOS_PUBLICOS_ABERTAS: Readonly<Record<string, readonly string[]>> = {
  "brasilapi.com.br": [
    "/api/cnpj/v1/",
    "/api/cep/v2/",
    "/api/ddd/v1/",
    "/api/feriados/v1/",
    "/api/fipe/",
    "/api/banks/v1",
  ],
  "servicodados.ibge.gov.br": ["/api/v1/localidades/estados/", "/api/v3/agregados/4714/", "/api/v3/malhas/municipios/"],
  "api.bcb.gov.br": ["/dados/serie/bcdata.sgs."],
  "olinda.bcb.gov.br": ["/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo"],
  "economia.awesomeapi.com.br": ["/json/last/"],
  "api.open-meteo.com": ["/v1/forecast"],
  "geocoding-api.open-meteo.com": ["/v1/search"],
  "open.er-api.com": ["/v6/latest/"],
  "api.met.no": ["/weatherapi/locationforecast/2.0/compact"],
};

/** Verdadeiro quando o endereço é de uma fonte pública fixa (proteção contra requisição arbitrária do servidor). */
export function ehFonteDadosPublicaAberta(alvo: string): boolean {
  let u: URL;
  try {
    u = new URL(alvo);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
  const prefixos = FONTES_DADOS_PUBLICOS_ABERTAS[u.hostname];
  return Boolean(prefixos && prefixos.some((p) => u.pathname.startsWith(p)));
}

export class DadosPublicos {
  private readonly requisitar: typeof fetch;
  private readonly agora: () => Date;
  private readonly prazoMs: number;
  private readonly cacheSegundos: number;
  private readonly cache = new Map<string, { em: number; valor: unknown }>();

  constructor(o: OpcoesDadosPublicos = {}) {
    this.requisitar = o.requisitar ?? fetch;
    this.agora = o.agora ?? (() => new Date());
    this.prazoMs = o.prazoMs ?? 12_000;
    this.cacheSegundos = o.cacheSegundos ?? 300;
  }

  private async obter<T>(
    fonte: FonteDadosPublicos,
    url: string,
    validarResposta: (x: unknown) => T,
    reservas: FonteReserva<T>[] = [],
  ): Promise<ResultadoDadosPublicos<T>> {
    const principal = await this.tentar(fonte, url, validarResposta);
    if (principal.ok || reservas.length === 0) return principal;
    const recusa = principal.erro ?? "Fonte indisponível";
    const erros: string[] = [];
    for (const reserva of reservas) {
      const r = await this.tentar(fonte, reserva.url, reserva.validar, reserva.headers);
      if (r.ok) return { ...r, reserva: reserva.nome, recusaPrincipal: recusa.slice(0, 200) };
      erros.push(`${reserva.nome}: ${r.erro ?? "sem resposta"}`);
    }
    return { ...principal, erro: `${recusa} | reserva ${erros.join(" | ")}`.slice(0, 300) };
  }

  private async tentar<T>(
    fonte: FonteDadosPublicos,
    url: string,
    validarResposta: (x: unknown) => T,
    headers?: Record<string, string>,
  ): Promise<ResultadoDadosPublicos<T>> {
    const consultadoEm = this.agora().toISOString();
    const inicio = performance.now();
    const emCache = this.cache.get(url);
    if (this.cacheSegundos > 0 && emCache && this.agora().getTime() - emCache.em < this.cacheSegundos * 1000) {
      return { ok: true, fonte, url, consultadoEm, dados: emCache.valor as T, ack: "cache", latenciaEfetivaMs: 0 };
    }
    try {
      const r = await this.requisitar(url, {
        headers: { accept: "application/json", "user-agent": UA, ...headers },
        redirect: "follow",
        signal: AbortSignal.timeout(this.prazoMs),
      });
      const texto = (await r.text()).slice(0, 2_000_000);
      let json: unknown;
      try {
        json = JSON.parse(texto);
      } catch {
        throw new Error(`Fonte respondeu HTTP ${r.status} sem JSON.`);
      }
      if (!r.ok) {
        const mensagem = obj(json) && typeof json.message === "string" ? json.message : `HTTP ${r.status}`;
        throw new Error(`Fonte recusou (HTTP ${r.status}): ${mensagem}`.slice(0, 300));
      }
      const dados = validarResposta(json);
      if (this.cacheSegundos > 0) this.cache.set(url, { em: this.agora().getTime(), valor: dados });
      return {
        ok: true,
        fonte,
        url,
        consultadoEm,
        dados,
        ack: `HTTP ${r.status}`,
        latenciaEfetivaMs: Math.round(performance.now() - inicio),
      };
    } catch (e) {
      if (e instanceof ErroEntrada) throw e;
      const msg =
        e instanceof Error
          ? e.name === "TimeoutError"
            ? "Fonte não respondeu no tempo limite."
            : e.message
          : String(e);
      return {
        ok: false,
        fonte,
        url,
        consultadoEm,
        dados: null,
        erro: msg.slice(0, 300),
        ack: "HTTP -",
        latenciaEfetivaMs: Math.round(performance.now() - inicio),
      };
    }
  }

  /** CNPJ: razão social, situação cadastral, sócios (quadro societário), CNAE e endereço. */
  cnpj(cnpj: string) {
    const d = soDigitos(cnpj, "o CNPJ");
    if (d.length !== 14) throw new ErroEntrada("CNPJ precisa ter 14 dígitos.");
    return this.obter(
      "brasilapi-cnpj",
      `https://brasilapi.com.br/api/cnpj/v1/${d}`,
      validar((x) => {
        if (!obj(x) || typeof x.cnpj !== "string") return null;
        const socios = Array.isArray(x.qsa)
          ? x.qsa.map((s) =>
              obj(s)
                ? {
                    nome: String(s.nome_socio ?? ""),
                    qualificacao: String(s.qualificacao_socio ?? ""),
                    entrada: s.data_entrada_sociedade ?? null,
                  }
                : null,
            )
          : [];
        return {
          cnpj: x.cnpj,
          razaoSocial: String(x.razao_social ?? ""),
          nomeFantasia: (x.nome_fantasia as string) || null,
          situacao: String(x.descricao_situacao_cadastral ?? ""),
          abertura: x.data_inicio_atividade ?? null,
          naturezaJuridica: x.natureza_juridica ?? null,
          capitalSocial: typeof x.capital_social === "number" ? x.capital_social : null,
          porte: x.porte ?? null,
          cnaePrincipal: {
            codigo: x.cnae_fiscal ?? null,
            descricao: x.cnae_fiscal_descricao ?? null,
          },
          endereco: {
            logradouro: [x.descricao_tipo_de_logradouro, x.logradouro].filter(Boolean).join(" "),
            numero: x.numero ?? null,
            complemento: x.complemento ?? null,
            bairro: x.bairro ?? null,
            municipio: x.municipio ?? null,
            uf: x.uf ?? null,
            cep: x.cep ?? null,
          },
          telefone: x.ddd_telefone_1 ?? null,
          email: x.email ?? null,
          socios: socios.filter(Boolean),
        };
      }),
    );
  }

  /** CEP: logradouro, bairro, município, UF, coordenadas e provedor do geocódigo. */
  cep(cep: string) {
    const d = soDigitos(cep, "o CEP");
    if (d.length !== 8) throw new ErroEntrada("CEP precisa ter 8 dígitos.");
    return this.obter(
      "brasilapi-cep",
      `https://brasilapi.com.br/api/cep/v2/${d}`,
      validar((x) => {
        if (!obj(x) || typeof x.cep !== "string") return null;
        const loc = obj(x.location) ? x.location.coordinates : null;
        return {
          cep: x.cep,
          estado: x.state ?? null,
          cidade: x.city ?? null,
          bairro: x.neighborhood ?? null,
          rua: x.street ?? null,
          servico: x.service ?? null,
          latitude: Array.isArray(loc) && typeof loc[1] === "number" ? loc[1] : null,
          longitude: Array.isArray(loc) && typeof loc[0] === "number" ? loc[0] : null,
        };
      }),
    );
  }

  /** DDD: cidades atendidas e UF. */
  ddd(ddd: string) {
    const d = soDigitos(ddd, "o DDD");
    if (d.length !== 2) throw new ErroEntrada("DDD precisa ter 2 dígitos.");
    return this.obter(
      "brasilapi-ddd",
      `https://brasilapi.com.br/api/ddd/v1/${d}`,
      validar((x) => {
        if (!obj(x) || !Array.isArray(x.cities)) return null;
        return { estado: x.state ?? null, cidades: x.cities.map(String) };
      }),
    );
  }

  /** Feriados nacionais do ano (para prazos de obra, medições e cronogramas). */
  feriados(ano: number) {
    const a = Math.trunc(ano);
    if (a < 1900 || a > 2100) throw new ErroEntrada("Ano inválido.");
    return this.obter(
      "brasilapi-feriados",
      `https://brasilapi.com.br/api/feriados/v1/${a}`,
      validar((x) => {
        if (!Array.isArray(x) || x.length === 0) return null;
        return x.map((f) => ({ data: String(obj(f) ? f.date : ""), nome: String(obj(f) ? f.name : "") }));
      }),
    );
  }

  /** FIPE: marcas por tipo de veículo (carros, motos, caminhoes, trator de rodas). */
  fipeMarcas(tipo: "carros" | "motos" | "caminhoes" | "trator de rodas" = "carros") {
    return this.obter(
      "brasilapi-fipe-marcas",
      `https://brasilapi.com.br/api/fipe/marcas/v1/${encodeURIComponent(tipo)}`,
      validar((x) => {
        if (!Array.isArray(x) || x.length === 0) return null;
        return x.map((m) => ({ valor: String(obj(m) ? m.valor : ""), nome: String(obj(m) ? m.nome : "") }));
      }),
    );
  }

  /** FIPE: modelos de uma marca (máquinas, caminhões e utilitários de obra). */
  fipeVeiculos(tipo: "carros" | "motos" | "caminhoes" | "trator de rodas", marca: string) {
    const m = soDigitos(marca, "o código da marca");
    return this.obter(
      "brasilapi-fipe-veiculos",
      `https://brasilapi.com.br/api/fipe/veiculos/v1/${encodeURIComponent(tipo)}/${m}`,
      validar((x) => {
        if (!Array.isArray(x) || x.length === 0) return null;
        return x.map((v) => ({ valor: String(obj(v) ? v.valor : ""), modelo: String(obj(v) ? v.modelo : "") }));
      }),
    );
  }

  /** FIPE: preço de um veículo pelo código FIPE (tabela vigente). */
  fipePreco(codigoFipe: string) {
    const c = soDigitos(codigoFipe, "o código FIPE");
    if (c.length !== 7) throw new ErroEntrada("Código FIPE precisa ter 7 dígitos (ex.: 004278).");
    return this.obter(
      "brasilapi-fipe-preco",
      `https://brasilapi.com.br/api/fipe/preco/v1/${c}`,
      validar((x) => {
        if (!Array.isArray(x) || x.length === 0 || !obj(x[0])) return null;
        return x.map((v) => {
          const r = v as Record<string, unknown>;
          return {
            valor: String(r.valor ?? ""),
            marca: String(r.marca ?? ""),
            modelo: String(r.modelo ?? ""),
            anoModelo: r.anoModelo ?? null,
            mesReferencia: String(r.mesReferencia ?? ""),
            codigoFipe: String(r.codigoFipe ?? ""),
          };
        });
      }),
    );
  }

  /** Bancos brasileiros (códigos COMPE/ISPB). */
  bancos() {
    return this.obter(
      "brasilapi-bancos",
      "https://brasilapi.com.br/api/banks/v1",
      validar((x) => {
        if (!Array.isArray(x) || x.length < 100) return null;
        return x.map((b) => {
          const r = obj(b) ? b : {};
          return { codigo: r.code ?? null, nome: String(r.name ?? ""), ispb: r.ispb ?? null };
        });
      }),
    );
  }

  /** IBGE: municípios da UF (código IBGE, nome, microrregião). */
  municipios(uf: string) {
    const u = uf.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(u)) throw new ErroEntrada("UF precisa ter 2 letras (ex.: MT).");
    return this.obter(
      "ibge-municipios",
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${u}/municipios`,
      validar((x) => {
        if (!Array.isArray(x) || x.length === 0) return null;
        return x.map((m) => {
          const r = obj(m) ? m : {};
          const micro = obj(r.microrregiao) ? (r.microrregiao as Record<string, unknown>) : {};
          return { codigo: String(r.id ?? ""), nome: String(r.nome ?? ""), microrregiao: String(micro.nome ?? "") };
        });
      }),
    );
  }

  /** IBGE: população residente estimada do município (agregado 4714, variável 93, último período). */
  populacao(codigoMunicipio: string) {
    const c = soDigitos(codigoMunicipio, "o código IBGE do município");
    if (c.length !== 7) throw new ErroEntrada("Código IBGE do município precisa ter 7 dígitos.");
    return this.obter(
      "ibge-populacao",
      `https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/-1/variaveis/93?localidades=N6%5B${c}%5D`,
      validar((x) => {
        if (!Array.isArray(x) || x.length === 0 || !obj(x[0])) return null;
        const v = x[0] as Record<string, unknown>;
        const res =
          Array.isArray(v.resultados) && obj(v.resultados[0]) ? (v.resultados[0] as Record<string, unknown>) : {};
        const serie = Array.isArray(res.series) && obj(res.series[0]) ? res.series[0] : {};
        const local = obj(serie.localidade) ? (serie.localidade as Record<string, unknown>) : {};
        const ser = obj(serie.serie) ? (serie.serie as Record<string, string>) : {};
        const ano = Object.keys(ser).sort().pop();
        if (!ano) return null;
        const habitante = Number(ser[ano]?.replace(/\D/g, ""));
        return {
          municipio: String(local.nome ?? ""),
          ano,
          habitantes: Number.isFinite(habitante) ? habitante : null,
        };
      }),
    );
  }

  /** IBGE: malha territorial do município em GeoJSON (área, mapas e camadas). */
  malhaMunicipio(codigoMunicipio: string) {
    const c = soDigitos(codigoMunicipio, "o código IBGE do município");
    if (c.length !== 7) throw new ErroEntrada("Código IBGE do município precisa ter 7 dígitos.");
    return this.obter(
      "ibge-malha",
      `https://servicodados.ibge.gov.br/api/v3/malhas/municipios/${c}?formato=application/vnd.geo+json`,
      validar((x) => {
        if (!obj(x) || x.type !== "FeatureCollection" || !Array.isArray(x.features)) return null;
        return { tipo: x.type, municipios: x.features.length, geoJson: x };
      }),
    );
  }

  /** Banco Central SGS: últimos valores de uma série (ex.: 432 IPCA, 433 IPCA-15, 11 Selic diária). */
  sgs(serie: number, ultimos = 12) {
    const s = Math.trunc(serie);
    const n = Math.min(Math.max(Math.trunc(ultimos), 1), 500);
    if (s <= 0 || s > 20_000) throw new ErroEntrada("Série SGS inválida.");
    return this.obter(
      "bcb-sgs",
      `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s}/dados/ultimos/${n}?formato=json`,
      validar((x) => {
        if (!Array.isArray(x) || x.length === 0) return null;
        return x.map((p) => {
          const r = obj(p) ? p : {};
          const valor = Number(String(r.valor ?? "").replace(",", "."));
          return { data: String(r.data ?? ""), valor: Number.isFinite(valor) ? valor : null };
        });
      }),
    );
  }

  /** Banco Central PTAX: cotação do dólar (compra e venda) na data (dd/mm/aaaa); sem cotação, usa a última anterior. */
  ptax(data: Date = new Date()) {
    const mm = String(data.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(data.getUTCDate()).padStart(2, "0");
    const url =
      "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)" +
      `?@dataInicial='${mm}-${dd}-${data.getUTCFullYear() - 1}'&@dataFinalCotacao='${mm}-${dd}-${data.getUTCFullYear()}'&$top=1&$orderby=dataHoraCotacao%20desc&$format=json`;
    return this.obter(
      "bcb-ptax",
      url,
      validar((x) => {
        if (!obj(x) || !Array.isArray(x.value) || !obj(x.value[0])) return null;
        const v = x.value[0] as Record<string, unknown>;
        const compra = Number(v.cotacaoCompra);
        const venda = Number(v.cotacaoVenda);
        if (!Number.isFinite(compra) || !Number.isFinite(venda)) return null;
        return { cotacaoCompra: compra, cotacaoVenda: venda, dataHoraCotacao: String(v.dataHoraCotacao ?? "") };
      }),
    );
  }

  /** Câmbio comercial (AwesomeAPI): pares como USD-BRL, EUR-BRL, USD-MXN. */
  cambio(moedas: string[] = ["USD-BRL", "EUR-BRL"]) {
    const pares = moedas.map((m) => m.trim().toUpperCase());
    if (pares.length === 0 || pares.length > 20) throw new ErroEntrada("Informe de 1 a 20 pares de moeda.");
    if (pares.some((m) => !/^[A-Z]{3}-[A-Z]{3}$/.test(m)))
      throw new ErroEntrada("Par de moeda inválido (ex.: USD-BRL).");
    return this.obter(
      "awesomeapi-cambio",
      `https://economia.awesomeapi.com.br/json/last/${pares.join(",")}`,
      validar((x) => {
        if (!obj(x) || Object.keys(x).length === 0) return null;
        const saida: Record<string, { compra: number; venda: number; maximo: number; minimo: number; em: string }> = {};
        for (const [k, v] of Object.entries(x)) {
          if (!obj(v)) continue;
          const bid = Number(v.bid);
          const ask = Number(v.ask);
          if (!Number.isFinite(bid) || !Number.isFinite(ask)) continue;
          saida[k.replace("-", "")] = {
            compra: bid,
            venda: ask,
            maximo: Number(v.high) || ask,
            minimo: Number(v.low) || bid,
            em: String(v.create_date ?? ""),
          };
        }
        if (Object.keys(saida).length === 0) return null;
        return saida;
      }),
      reservaCambio(pares),
    );
  }

  /** Open-Meteo: previsão do tempo por coordenada (chuva e calor para programar concreto, pintura e terraplenagem). */
  previsaoTempo(latitude: number, longitude: number, dias = 3) {
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new ErroEntrada("Latitude inválida.");
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
      throw new ErroEntrada("Longitude inválida.");
    const d = Math.min(Math.max(Math.trunc(dias), 1), 16);
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}` +
      "&current=temperature_2m,precipitation,wind_speed_10m" +
      "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=America%2FCuiaba" +
      `&forecast_days=${d}`;
    return this.obter(
      "open-meteo-previsao",
      url,
      validar((x) => {
        if (!obj(x) || !obj(x.current) || !obj(x.daily)) return null;
        const c = x.current as Record<string, unknown>;
        const dl = x.daily as Record<string, unknown>;
        const tempo = Array.isArray(dl.time) ? dl.time.map(String) : [];
        if (tempo.length === 0) return null;
        const num = (a: unknown, i: number) => (Array.isArray(a) && typeof a[i] === "number" ? (a[i] as number) : null);
        return {
          atual: {
            temperaturaC: num(c.temperature_2m, 0) ?? (typeof c.temperature_2m === "number" ? c.temperature_2m : null),
            chuvaMm: typeof c.precipitation === "number" ? c.precipitation : null,
            ventoKmh: typeof c.wind_speed_10m === "number" ? c.wind_speed_10m : null,
          },
          dias: tempo.map((data, i) => ({
            data,
            maximaC: num(dl.temperature_2m_max, i),
            minimaC: num(dl.temperature_2m_min, i),
            chuvaMm: num(dl.precipitation_sum, i),
            chanceChuva: num(dl.precipitation_probability_max, i),
          })),
        };
      }),
      reservaTempo(latitude, longitude, d),
    );
  }

  /** Open-Meteo: geocodificação de município/localidade (nome, UF, coordenadas, população). */
  geocodificar(nome: string) {
    const n = nome.trim();
    if (n.length < 2 || n.length > 80) throw new ErroEntrada("Informe o nome da cidade (2 a 80 letras).");
    return this.obter(
      "open-meteo-geocodificacao",
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(n)}&count=5&language=pt&format=json&countryCode=BR`,
      validar((x) => {
        if (!obj(x)) return null;
        const res = Array.isArray(x.results) ? x.results : [];
        return res.filter(obj).map((r) => ({
          nome: String(r.name ?? ""),
          uf: String(r.admin1 ?? ""),
          pais: String(r.country ?? ""),
          latitude: Number(r.latitude),
          longitude: Number(r.longitude),
          populacao: typeof r.population === "number" ? r.population : null,
          fuso: String(r.timezone ?? ""),
        }));
      }),
    );
  }
}

/** Catálogo das consultas disponíveis (usado pelo painel e pelo catálogo de integrações). */
export const CONSULTAS_DADOS_PUBLICOS: ReadonlyArray<{
  id: FonteDadosPublicos;
  nome: string;
  categoria: string;
  capacidade: string;
  exemplo: string;
  documentacao: string;
}> = [
  {
    id: "brasilapi-cnpj",
    nome: "BrasilAPI · CNPJ (Receita Federal)",
    categoria: "Cadastros e compliance",
    capacidade: "Razão social, situação cadastral, CNAE, endereço e quadro societário",
    exemplo: "{ cnpj: '47960950000121' }",
    documentacao: "https://brasilapi.com.br/docs#tag/CNPJ",
  },
  {
    id: "brasilapi-cep",
    nome: "BrasilAPI · CEP v2",
    categoria: "Endereços",
    capacidade: "Logradouro, bairro, município, UF e coordenadas geográficas",
    exemplo: "{ cep: '78300000' }",
    documentacao: "https://brasilapi.com.br/docs#tag/CEP-V2",
  },
  {
    id: "brasilapi-ddd",
    nome: "BrasilAPI · DDD",
    categoria: "Telefonia",
    capacidade: "UF e cidades atendidas por DDD (qualificação de contatos)",
    exemplo: "{ ddd: '65' }",
    documentacao: "https://brasilapi.com.br/docs#tag/DDD",
  },
  {
    id: "brasilapi-feriados",
    nome: "BrasilAPI · Feriados nacionais",
    categoria: "Planejamento de obra",
    capacidade: "Feriados nacionais do ano para cronograma, medições e prazos",
    exemplo: "{ ano: 2026 }",
    documentacao: "https://brasilapi.com.br/docs#tag/Feriados-Nacionais",
  },
  {
    id: "brasilapi-fipe-marcas",
    nome: "BrasilAPI · FIPE marcas",
    categoria: "Frota e equipamentos",
    capacidade: "Marcas de carros, caminhões, motos e tratores de rodas",
    exemplo: "{ tipo: 'caminhoes' }",
    documentacao: "https://brasilapi.com.br/docs#tag/FIPE",
  },
  {
    id: "brasilapi-fipe-veiculos",
    nome: "BrasilAPI · FIPE modelos",
    categoria: "Frota e equipamentos",
    capacidade: "Modelos por marca para avaliação de frota e máquinas",
    exemplo: "{ tipo: 'carros', marca: '59' }",
    documentacao: "https://brasilapi.com.br/docs#tag/FIPE",
  },
  {
    id: "brasilapi-fipe-preco",
    nome: "BrasilAPI · FIPE preço",
    categoria: "Frota e equipamentos",
    capacidade: "Valor de tabela FIPE do veículo pelo código FIPE",
    exemplo: "{ codigoFipe: '004278' }",
    documentacao: "https://brasilapi.com.br/docs#tag/FIPE",
  },
  {
    id: "brasilapi-bancos",
    nome: "BrasilAPI · Bancos",
    categoria: "Financeiro",
    capacidade: "Códigos COMPE e ISPB dos bancos brasileiros",
    exemplo: "{}",
    documentacao: "https://brasilapi.com.br/docs#tag/BANKS",
  },
  {
    id: "ibge-municipios",
    nome: "IBGE · Municípios por UF",
    categoria: "Mercado e território",
    capacidade: "Código IBGE, nome e microrregião dos municípios",
    exemplo: "{ uf: 'MT' }",
    documentacao: "https://servicodados.ibge.gov.br/api/docs/localidades",
  },
  {
    id: "ibge-populacao",
    nome: "IBGE · População municipal",
    categoria: "Mercado e território",
    capacidade: "População residente estimada do município (base para demanda imobiliária)",
    exemplo: "{ codigoMunicipio: '5107958' }",
    documentacao: "https://servicodados.ibge.gov.br/api/docs/agregados?versao=3",
  },
  {
    id: "ibge-malha",
    nome: "IBGE · Malha territorial",
    categoria: "Mercado e território",
    capacidade: "GeoJSON do município para mapas, camadas e área de atuação",
    exemplo: "{ codigoMunicipio: '5107958' }",
    documentacao: "https://servicodados.ibge.gov.br/api/docs/malhas?versao=3",
  },
  {
    id: "bcb-sgs",
    nome: "Banco Central · SGS",
    categoria: "Mercado e índices",
    capacidade: "Últimos valores de qualquer série SGS (Selic, IPCA, IGP-M, INCC)",
    exemplo: "{ serie: 432, ultimos: 12 }",
    documentacao: "https://dadosabertos.bcb.gov.br/dataset?res_format=SDMX",
  },
  {
    id: "bcb-ptax",
    nome: "Banco Central · PTAX",
    categoria: "Financeiro",
    capacidade: "Cotação de compra e venda do dólar (equipamentos importados)",
    exemplo: "{ }",
    documentacao: "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/swagger-ui3",
  },
  {
    id: "awesomeapi-cambio",
    nome: "AwesomeAPI · Câmbio comercial",
    categoria: "Financeiro",
    capacidade: "Cotação em tempo real de pares de moedas",
    exemplo: "{ moedas: ['USD-BRL', 'EUR-BRL'] }",
    documentacao: "https://economia.awesomeapi.com.br/json/daily/USD-BRL",
  },
  {
    id: "open-meteo-previsao",
    nome: "Open-Meteo · Previsão do tempo",
    categoria: "Planejamento de obra",
    capacidade: "Temperatura, chuva e vento por coordenada (programação de concretagem e pintura)",
    exemplo: "{ latitude: -14.62, longitude: -57.99, dias: 3 }",
    documentacao: "https://open-meteo.com/en/docs",
  },
  {
    id: "open-meteo-geocodificacao",
    nome: "Open-Meteo · Geocodificação",
    categoria: "Endereços",
    capacidade: "Coordenadas e UF a partir do nome da cidade",
    exemplo: "{ nome: 'Tangará da Serra' }",
    documentacao: "https://open-meteo.com/en/docs/geocoding-api",
  },
];
