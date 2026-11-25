/**
 * Consultas públicas gratuitas para conhecer empresas (KYB), processos e publicações oficiais.
 *
 * Fontes (todas oficiais ou espelhos abertos dos dados oficiais):
 * - CNPJ da Receita Federal: BrasilAPI → Minha Receita → CNPJá (API aberta), nessa ordem, com cache de 24 h.
 *   OpenCNPJ entra só se CONSULTAS_OPENCNPJ_URL for configurada (endereço público não documentado de forma estável).
 * - Sanções da CGU por CNPJ (CEIS, CNEP, CEPIM e acordos de leniência): chave gratuita gov.br em
 *   PORTAL_TRANSPARENCIA_CHAVE. Sem chave, responde "sem_chave" — nunca inventa "nada consta".
 * - DataJud (CNJ): metadados de processo pelo número CNJ, com a chave pública do CNJ em DATAJUD_API_KEY.
 *   A API pública não busca por CPF/CNPJ de parte: só pelo número do processo.
 * - Querido Diário (OKBR): menções a um CNPJ em diários oficiais municipais (60 req/min de referência).
 *
 * LGPD (decisão do DPO de 17/11/2026): aqui só entra pessoa jurídica. Sanções, PEP e dados de pessoa física
 * continuam só na ficha de crédito, com consentimento (FontePepSancoes). O quadro de sócios não é lido nem
 * guardado, e CPFs que aparecem em trechos de diário oficial são mascarados.
 */
import { createHash } from "node:crypto";
import { validarCnpj } from "@plataforma/modulo-sdk";

export type Requisitar = typeof fetch;

export interface ConfigConsultasPublicas {
  requisitar?: Requisitar;
  agora?: () => number;
  chaveCgu?: string;
  chaveDatajud?: string;
  urlOpenCnpj?: string;
  prazoMs?: number;
  /** Pausa entre tentativas (injetável nos testes). */
  esperar?: (ms: number) => Promise<void>;
  /** Novas tentativas para GET com falha de rede, 429 ou 5xx (padrão 2). */
  tentativasExtras?: number;
}

/** Prova da consulta: de onde veio, quando e o hash do que foi devolvido (para auditoria e compliance). */
export interface Evidencia {
  fonteOficial: string;
  consultadoEmUtc: string;
  hashSha256: string;
}

/** SHA-256 do JSON com chaves ordenadas: o mesmo conteúdo sempre dá o mesmo hash. */
export function hashEvidencia(valor: unknown): string {
  const ordenar = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(ordenar)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.keys(v as object)
              .sort()
              .map((k) => [k, ordenar((v as Record<string, unknown>)[k])]),
          )
        : v;
  return createHash("sha256")
    .update(JSON.stringify(ordenar(valor)))
    .digest("hex");
}

export type EstadoFonte = "ok" | "sem_chave" | "falha" | "nao_configurada";

export interface EmpresaCnpj {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  situacao: string | null;
  dataSituacao: string | null;
  abertura: string | null;
  naturezaJuridica: string | null;
  porte: string | null;
  cnaePrincipal: string | null;
  municipio: string | null;
  uf: string | null;
  simplesNacional: boolean | null;
  mei: boolean | null;
  capitalSocialCentavos: number | null;
  quantidadeSocios: number | null;
  fonte: string;
  consultadoEm: string;
}

export interface SancaoCgu {
  cadastro: "CEIS" | "CNEP" | "CEPIM" | "Leniência";
  tipo: string;
  orgao: string;
  inicio: string | null;
  fim: string | null;
  fundamentacao: string;
}

export interface ResultadoSancoes {
  estado: EstadoFonte;
  sancoes: SancaoCgu[];
  mensagem?: string;
  consultadoEm: string;
  evidencia?: Evidencia;
}

export interface MencaoDiario {
  municipio: string;
  uf: string;
  data: string;
  url: string;
  trechos: string[];
}

export interface ResultadoDiarios {
  estado: EstadoFonte;
  total: number;
  mencoes: MencaoDiario[];
  mensagem?: string;
  consultadoEm: string;
  evidencia?: Evidencia;
}

export interface ProcessoDatajud {
  numero: string;
  tribunal: string;
  grau: string | null;
  classe: string | null;
  orgaoJulgador: string | null;
  ajuizamento: string | null;
  assuntos: string[];
  ultimaAtualizacao: string | null;
  movimentos: Array<{ data: string | null; nome: string }>;
}

export interface ResultadoProcesso {
  estado: EstadoFonte | "nao_encontrado";
  processo: ProcessoDatajud | null;
  mensagem?: string;
  consultadoEm: string;
  evidencia?: Evidencia;
}

export interface SaudeFonte {
  id: string;
  nome: string;
  estado: EstadoFonte;
  latenciaMs: number | null;
  detalhe: string;
  verificadoEm: string;
}

const LIMITE_BYTES = 2_000_000;
const CGU_BASE = "https://api.portaldatransparencia.gov.br/api-de-dados";
const DATAJUD_BASE = "https://api-publica.datajud.cnj.jus.br";
const QUERIDO_DIARIO_BASE = "https://queridodiario.ok.org.br/api";

/** UFs na ordem do código "TR" do número CNJ para a Justiça Estadual (J=8) e Eleitoral (J=6). */
const UFS_CNJ = [
  "ac",
  "al",
  "ap",
  "am",
  "ba",
  "ce",
  "dft",
  "es",
  "go",
  "ma",
  "mt",
  "ms",
  "mg",
  "pa",
  "pb",
  "pr",
  "pe",
  "pi",
  "rj",
  "rn",
  "rs",
  "ro",
  "rr",
  "sc",
  "se",
  "sp",
  "to",
];

const somenteDigitos = (v: string) => (v ?? "").replace(/\D/g, "");

/** Confere o dígito verificador do número único de processo (Res. CNJ 65/2008, módulo 97). */
export function validarNumeroCnj(numero: string): boolean {
  const d = somenteDigitos(numero);
  if (d.length !== 20) return false;
  const n = d.slice(0, 7);
  const dv = d.slice(7, 9);
  const resto = d.slice(9);
  const calculado = 98n - (BigInt(`${n + resto}00`) % 97n);
  return calculado.toString().padStart(2, "0") === dv;
}

/** Índice da API pública do DataJud a partir do segmento de justiça (J) e do tribunal (TR) do número CNJ. */
export function indiceDatajud(numero: string): string | null {
  const d = somenteDigitos(numero);
  if (d.length !== 20) return null;
  const j = d[13];
  const tr = Number(d.slice(14, 16));
  if (j === "8" && tr >= 1 && tr <= 27) {
    const uf = UFS_CNJ[tr - 1];
    return `api_publica_tj${uf}`;
  }
  if (j === "5") return tr === 0 ? "api_publica_tst" : tr <= 24 ? `api_publica_trt${tr}` : null;
  if (j === "4") return tr >= 1 && tr <= 6 ? `api_publica_trf${tr}` : null;
  if (j === "6") {
    if (tr === 0) return "api_publica_tse";
    const uf = UFS_CNJ[tr - 1];
    return uf ? `api_publica_tre-${uf === "dft" ? "df" : uf}` : null;
  }
  if (j === "3") return "api_publica_stj";
  if (j === "7") return "api_publica_stm";
  return null;
}

function texto(v: unknown, max = 300): string {
  if (typeof v === "string") return v.trim().slice(0, max);
  if (typeof v === "number") return String(v);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return texto(o.descricao ?? o.nome ?? o.descricaoResumida ?? "", max);
  }
  return "";
}

/** Datas da CGU vêm como DD/MM/AAAA; as demais em ISO. Devolve AAAA-MM-DD ou null. */
export function dataIso(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  let m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{4})(\d{2})(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

/** Mascara CPFs que aparecem em trechos de publicação oficial (o grupo não precisa deles). */
export function mascararCpfsNoTexto(t: string): string {
  return t
    .replace(/\b(\d{3})\.(\d{3})\.(\d{3})-(\d{2})\b/g, "***.$2.$3-**")
    .replace(/(?<![\d./-])(\d{3})(\d{3})(\d{3})(\d{2})(?![\d./-])/g, "***$2$3**");
}

/** CNPJ numérico ou alfanumérico (2026), sem pontuação e em maiúsculas; null se o DV não confere. */
function cnpjValido(cnpj: string): string | null {
  const c = String(cnpj ?? "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  return validarCnpj(c) ? c : null;
}

function formatarCnpj(c: string): string {
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}

function centavos(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(",", ".")) : Number.NaN;
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export class ConsultasPublicas {
  private readonly requisitar: Requisitar;
  private readonly agora: () => number;
  private readonly prazo: number;
  private readonly cacheCnpj = new Map<string, { expira: number; valor: EmpresaCnpj | null }>();
  /** Disjuntor por servidor: 5 falhas seguidas suspendem a fonte por 2 minutos. */
  private readonly disjuntores = new Map<string, { falhasSeguidas: number; abertoAte: number }>();
  private readonly esperar: (ms: number) => Promise<void>;
  private readonly tentativasExtras: number;

  private readonly c: ConfigConsultasPublicas;

  constructor(c: ConfigConsultasPublicas = {}) {
    this.c = c;
    this.requisitar = c.requisitar ?? fetch;
    this.agora = c.agora ?? (() => Date.now());
    this.prazo = c.prazoMs ?? 12_000;
    this.esperar = c.esperar ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.tentativasExtras = c.tentativasExtras ?? 2;
  }

  private evidencia(fonteOficial: string, valor: unknown): Evidencia {
    return { fonteOficial, consultadoEmUtc: this.carimbo(), hashSha256: hashEvidencia(valor) };
  }

  /** Estado dos disjuntores (para a tela de fontes). */
  disjuntoresAbertos(): string[] {
    const agora = this.agora();
    return [...this.disjuntores].filter(([, d]) => d.abertoAte > agora).map(([host]) => host);
  }

  private carimbo() {
    return new Date(this.agora()).toISOString();
  }

  private async json(url: string, init: RequestInit = {}): Promise<{ status: number; corpo: unknown }> {
    const host = new URL(url).host;
    const d = this.disjuntores.get(host) ?? { falhasSeguidas: 0, abertoAte: 0 };
    if (d.abertoAte > this.agora())
      throw new Error(`Fonte ${host} suspensa por falhas seguidas; nova tentativa em até 2 minutos.`);
    const podeRepetir = !init.method || init.method === "GET";
    for (let tentativa = 0; ; tentativa++) {
      try {
        const r = await this.uma(url, init);
        const falhaServidor = r.status === 429 || r.status >= 500;
        if (falhaServidor && podeRepetir && tentativa < this.tentativasExtras) {
          await this.esperar(300 * 2 ** tentativa + Math.floor(Math.random() * 200));
          continue;
        }
        if (falhaServidor) this.registrarFalha(host, d);
        else this.disjuntores.set(host, { falhasSeguidas: 0, abertoAte: 0 });
        return r;
      } catch (erro) {
        if (podeRepetir && tentativa < this.tentativasExtras) {
          await this.esperar(300 * 2 ** tentativa + Math.floor(Math.random() * 200));
          continue;
        }
        this.registrarFalha(host, d);
        throw erro;
      }
    }
  }

  private registrarFalha(host: string, d: { falhasSeguidas: number; abertoAte: number }) {
    const falhasSeguidas = d.falhasSeguidas + 1;
    this.disjuntores.set(host, { falhasSeguidas, abertoAte: falhasSeguidas >= 5 ? this.agora() + 120_000 : 0 });
  }

  private async uma(url: string, init: RequestInit): Promise<{ status: number; corpo: unknown }> {
    const r = await this.requisitar(url, {
      ...init,
      redirect: "error",
      signal: AbortSignal.timeout(this.prazo),
      headers: {
        accept: "application/json",
        "user-agent": "PlataformaGrupo/1.0 (consultas-publicas)",
        ...(init.headers ?? {}),
      },
    });
    const bruto = await r.text();
    if (bruto.length > LIMITE_BYTES) throw new Error("Resposta acima do limite.");
    let corpo: unknown = null;
    if (bruto) {
      try {
        corpo = JSON.parse(bruto);
      } catch {
        corpo = null;
      }
    }
    return { status: r.status, corpo };
  }

  // ---------------------------------------------------------------- CNPJ

  private fontesCnpj(): Array<{
    nome: string;
    url: (c: string) => string;
    ler: (d: Record<string, unknown>, c: string) => EmpresaCnpj | null;
  }> {
    const ts = () => this.carimbo();
    const brasilApi = {
      nome: "Receita Federal · BrasilAPI",
      url: (c: string) => `https://brasilapi.com.br/api/cnpj/v1/${c}`,
      ler: (d: Record<string, unknown>, c: string): EmpresaCnpj | null => {
        if (somenteDigitos(String(d.cnpj ?? "")) !== somenteDigitos(c) && String(d.cnpj ?? "").toUpperCase() !== c)
          return null;
        return {
          cnpj: c,
          razaoSocial: texto(d.razao_social),
          nomeFantasia: texto(d.nome_fantasia) || null,
          situacao: texto(d.descricao_situacao_cadastral) || null,
          dataSituacao: dataIso(d.data_situacao_cadastral),
          abertura: dataIso(d.data_inicio_atividade),
          naturezaJuridica: texto(d.natureza_juridica) || null,
          porte: texto(d.porte) || null,
          cnaePrincipal: d.cnae_fiscal ? `${d.cnae_fiscal} · ${texto(d.cnae_fiscal_descricao)}` : null,
          municipio: texto(d.municipio) || null,
          uf: texto(d.uf, 2) || null,
          simplesNacional: typeof d.opcao_pelo_simples === "boolean" ? d.opcao_pelo_simples : null,
          mei: typeof d.opcao_pelo_mei === "boolean" ? d.opcao_pelo_mei : null,
          capitalSocialCentavos: centavos(d.capital_social),
          quantidadeSocios: Array.isArray(d.qsa) ? d.qsa.length : null,
          fonte: "Receita Federal · BrasilAPI",
          consultadoEm: ts(),
        };
      },
    };
    const minhaReceita = {
      ...brasilApi,
      nome: "Receita Federal · Minha Receita",
      url: (c: string) => `https://minhareceita.org/${c}`,
    };
    const minhaReceitaLer = (d: Record<string, unknown>, c: string) => {
      const r = brasilApi.ler(d, c);
      return r ? { ...r, fonte: "Receita Federal · Minha Receita" } : null;
    };
    const cnpja = {
      nome: "Receita Federal · CNPJá (API aberta)",
      url: (c: string) => `https://open.cnpja.com/office/${c}`,
      ler: (d: Record<string, unknown>, c: string): EmpresaCnpj | null => {
        if (somenteDigitos(String(d.taxId ?? "")) !== somenteDigitos(c)) return null;
        const comp = (d.company ?? {}) as Record<string, unknown>;
        const end = (d.address ?? {}) as Record<string, unknown>;
        const status = (d.status ?? {}) as Record<string, unknown>;
        const simples = (comp.simples ?? {}) as Record<string, unknown>;
        const simei = (comp.simei ?? {}) as Record<string, unknown>;
        const atividade = (d.mainActivity ?? {}) as Record<string, unknown>;
        return {
          cnpj: c,
          razaoSocial: texto(comp.name),
          nomeFantasia: texto(d.alias) || null,
          situacao: texto(status.text) || null,
          dataSituacao: dataIso(d.statusDate),
          abertura: dataIso(d.founded),
          naturezaJuridica: texto((comp.nature as Record<string, unknown> | undefined)?.text) || null,
          porte: texto((comp.size as Record<string, unknown> | undefined)?.text) || null,
          cnaePrincipal: atividade.id ? `${atividade.id} · ${texto(atividade.text)}` : null,
          municipio: texto(end.city) || null,
          uf: texto(end.state, 2) || null,
          simplesNacional: typeof simples.optant === "boolean" ? simples.optant : null,
          mei: typeof simei.optant === "boolean" ? simei.optant : null,
          capitalSocialCentavos: centavos(comp.equity),
          quantidadeSocios: Array.isArray(comp.members) ? comp.members.length : null,
          fonte: "Receita Federal · CNPJá (API aberta)",
          consultadoEm: ts(),
        };
      },
    };
    const lista: Array<{
      nome: string;
      url: (c: string) => string;
      ler: (d: Record<string, unknown>, c: string) => EmpresaCnpj | null;
    }> = [brasilApi, { nome: minhaReceita.nome, url: minhaReceita.url, ler: minhaReceitaLer }, cnpja];
    const urlOpen = this.c.urlOpenCnpj?.trim();
    if (urlOpen && /^https:\/\/[a-z0-9.-]+(\/[a-z0-9/_-]*)?$/i.test(urlOpen)) {
      lista.splice(1, 0, {
        nome: "Receita Federal · OpenCNPJ",
        url: (c: string) => `${urlOpen.replace(/\/+$/, "")}/${c}`,
        ler: (d, c) => {
          const r = brasilApi.ler((d.data as Record<string, unknown>) ?? d, c);
          return r ? { ...r, fonte: "Receita Federal · OpenCNPJ" } : null;
        },
      });
    }
    return lista;
  }

  /**
   * Cadastro do CNPJ na Receita, tentando as fontes abertas em ordem. Devolve null quando nenhuma respondeu
   * ou o CNPJ não existe; o motivo vai em `ultimaFalha`.
   */
  async cnpj(entrada: string): Promise<{
    empresa: EmpresaCnpj | null;
    tentativas: Array<{ fonte: string; resultado: string }>;
    evidencia?: Evidencia;
  }> {
    const c = cnpjValido(entrada);
    if (!c) throw new Error("CNPJ inválido.");
    const guardado = this.cacheCnpj.get(c);
    if (guardado && guardado.expira > this.agora())
      return {
        empresa: structuredClone(guardado.valor),
        tentativas: [{ fonte: "cache (24 h)", resultado: "ok" }],
        evidencia: guardado.valor ? this.evidencia(guardado.valor.fonte, guardado.valor) : undefined,
      };
    const tentativas: Array<{ fonte: string; resultado: string }> = [];
    let empresa: EmpresaCnpj | null = null;
    let naoExiste = false;
    for (const f of this.fontesCnpj()) {
      try {
        const { status, corpo } = await this.json(f.url(c));
        if (status === 404) {
          tentativas.push({ fonte: f.nome, resultado: "não encontrado" });
          naoExiste = true;
          continue;
        }
        if (status !== 200 || !corpo || typeof corpo !== "object") {
          tentativas.push({ fonte: f.nome, resultado: `HTTP ${status}` });
          continue;
        }
        const r = f.ler(corpo as Record<string, unknown>, c);
        if (r?.razaoSocial) {
          empresa = r;
          tentativas.push({ fonte: f.nome, resultado: "ok" });
          break;
        }
        tentativas.push({ fonte: f.nome, resultado: "resposta incompatível" });
      } catch (erro) {
        tentativas.push({ fonte: f.nome, resultado: erro instanceof Error ? erro.message.slice(0, 120) : "falha" });
      }
    }
    if (empresa || naoExiste) {
      this.cacheCnpj.set(c, { expira: this.agora() + (empresa ? 86_400_000 : 3_600_000), valor: empresa });
      if (this.cacheCnpj.size > 2_000) this.cacheCnpj.delete(this.cacheCnpj.keys().next().value as string);
    }
    return {
      empresa: structuredClone(empresa),
      tentativas,
      evidencia: empresa ? this.evidencia(empresa.fonte, empresa) : undefined,
    };
  }

  // ---------------------------------------------------------------- CGU

  /** CEIS, CNEP, CEPIM e acordos de leniência de um CNPJ no Portal da Transparência (CGU). */
  async sancoesCnpj(entrada: string): Promise<ResultadoSancoes> {
    const c = cnpjValido(entrada);
    if (!c) throw new Error("CNPJ inválido.");
    const consultadoEm = this.carimbo();
    if (!this.c.chaveCgu)
      return {
        estado: "sem_chave",
        sancoes: [],
        consultadoEm,
        mensagem:
          'Sem chave do Portal da Transparência: cadastre a chave gratuita (gov.br) em PORTAL_TRANSPARENCIA_CHAVE. Não consultado — não significa "nada consta".',
      };
    const cabecalho = { "chave-api-dados": this.c.chaveCgu };
    const buscar = async (caminho: string, params: Record<string, string>) => {
      const q = new URLSearchParams({ ...params, pagina: "1" });
      const { status, corpo } = await this.json(`${CGU_BASE}${caminho}?${q}`, { headers: cabecalho });
      if (status === 401 || status === 403) throw new Error("A CGU recusou a chave do Portal da Transparência.");
      if (status === 429) throw new Error("Limite de consultas da CGU atingido. Tente em 1 minuto.");
      if (status !== 200 || !Array.isArray(corpo))
        throw new Error(`Portal da Transparência indisponível (HTTP ${status}).`);
      return corpo as Record<string, unknown>[];
    };
    try {
      const [ceis, cnep, cepim, leniencia] = await Promise.all([
        buscar("/ceis", { codigoSancionado: c }),
        buscar("/cnep", { codigoSancionado: c }),
        buscar("/cepim", { cnpjSancionado: c }),
        buscar("/acordos-leniencia", { cnpjSancionado: c }),
      ]);
      const doCnpj = (x: Record<string, unknown>) => {
        const sancionado = (x.sancionado ?? x.pessoaJuridica ?? x.empresa ?? {}) as Record<string, unknown>;
        const v = somenteDigitos(String(sancionado.codigoFormatado ?? sancionado.cnpjFormatado ?? x.cnpj ?? ""));
        return !v || v === somenteDigitos(c);
      };
      const mapear =
        (cadastro: SancaoCgu["cadastro"]) =>
        (x: Record<string, unknown>): SancaoCgu => ({
          cadastro,
          tipo: texto(x.tipoSancao) || texto(x.motivo) || texto(x.situacaoAcordo) || "Registro",
          orgao: texto(x.orgaoSancionador) || texto(x.orgaoResponsavel) || texto(x.orgaoConcedente),
          inicio: dataIso(x.dataInicioSancao ?? x.dataInicioAcordo ?? x.dataReferencia ?? x.dataPublicacao),
          fim: dataIso(x.dataFimSancao ?? x.dataFimAcordo),
          fundamentacao: texto(
            Array.isArray(x.fundamentacao)
              ? (x.fundamentacao as unknown[]).map((f) => texto(f)).join("; ")
              : x.fundamentacao,
            500,
          ),
        });
      const sancoes = [
        ...ceis.filter(doCnpj).map(mapear("CEIS")),
        ...cnep.filter(doCnpj).map(mapear("CNEP")),
        ...cepim.filter(doCnpj).map(mapear("CEPIM")),
        ...leniencia.filter(doCnpj).map(mapear("Leniência")),
      ];
      return {
        estado: "ok",
        consultadoEm,
        sancoes,
        evidencia: this.evidencia("CGU · Portal da Transparência (CEIS, CNEP, CEPIM, leniência)", { cnpj: c, sancoes }),
      };
    } catch (erro) {
      return {
        estado: "falha",
        sancoes: [],
        consultadoEm,
        mensagem: erro instanceof Error ? erro.message : "Falha na CGU.",
      };
    }
  }

  // ---------------------------------------------------------------- Querido Diário

  /** Menções ao CNPJ em diários oficiais municipais (Querido Diário). `territorioIbge` restringe ao município. */
  async diariosCnpj(entrada: string, territorioIbge?: string): Promise<ResultadoDiarios> {
    const c = cnpjValido(entrada);
    if (!c) throw new Error("CNPJ inválido.");
    const consultadoEm = this.carimbo();
    const q = new URLSearchParams({
      querystring: `"${formatarCnpj(c)}"`,
      size: "10",
      excerpt_size: "300",
      number_of_excerpts: "2",
    });
    if (territorioIbge && /^\d{7}$/.test(territorioIbge)) q.append("territory_ids", territorioIbge);
    try {
      const { status, corpo } = await this.json(`${QUERIDO_DIARIO_BASE}/gazettes?${q}`);
      if (status !== 200 || !corpo || typeof corpo !== "object")
        throw new Error(`Querido Diário indisponível (HTTP ${status}).`);
      const d = corpo as { total_gazettes?: number; gazettes?: Array<Record<string, unknown>> };
      const mencoes = (d.gazettes ?? []).slice(0, 10).map((g) => ({
        municipio: texto(g.territory_name),
        uf: texto(g.state_code, 2),
        data: dataIso(g.date) ?? "",
        url: /^https:\/\//.test(String(g.url ?? "")) ? String(g.url) : "",
        trechos: (Array.isArray(g.excerpts) ? (g.excerpts as unknown[]) : [])
          .slice(0, 2)
          .map((t) => mascararCpfsNoTexto(texto(t, 400).replace(/\s+/g, " "))),
      }));
      const total = Number(d.total_gazettes) || 0;
      return {
        estado: "ok",
        consultadoEm,
        total,
        mencoes,
        evidencia: this.evidencia("Open Knowledge Brasil · Querido Diário", { cnpj: c, total, mencoes }),
      };
    } catch (erro) {
      return {
        estado: "falha",
        total: 0,
        mencoes: [],
        consultadoEm,
        mensagem: erro instanceof Error ? erro.message : "Falha.",
      };
    }
  }

  // ---------------------------------------------------------------- DataJud

  /** Metadados e movimentos de um processo pelo número CNJ (API pública do DataJud). */
  async processo(numero: string): Promise<ResultadoProcesso> {
    const consultadoEm = this.carimbo();
    if (!validarNumeroCnj(numero)) throw new Error("Número de processo CNJ inválido (confira os 20 dígitos).");
    const indice = indiceDatajud(numero);
    if (!indice) throw new Error("Tribunal deste processo não está na API pública do DataJud.");
    if (!this.c.chaveDatajud)
      return {
        estado: "sem_chave",
        processo: null,
        consultadoEm,
        mensagem:
          "Configure DATAJUD_API_KEY com a chave pública publicada pelo CNJ (datajud-wiki.cnj.jus.br/api-publica/acesso).",
      };
    const d = somenteDigitos(numero);
    try {
      const { status, corpo } = await this.json(`${DATAJUD_BASE}/${indice}/_search`, {
        method: "POST",
        headers: { Authorization: `APIKey ${this.c.chaveDatajud}`, "content-type": "application/json" },
        body: JSON.stringify({ size: 1, query: { match: { numeroProcesso: d } } }),
      });
      if (status === 401 || status === 403)
        throw new Error("O CNJ recusou a chave do DataJud: confira a chave pública vigente.");
      if (status !== 200 || !corpo || typeof corpo !== "object")
        throw new Error(`DataJud indisponível (HTTP ${status}).`);
      const hit = ((corpo as { hits?: { hits?: Array<{ _source?: Record<string, unknown> }> } }).hits?.hits ?? [])[0]
        ?._source;
      if (!hit)
        return {
          estado: "nao_encontrado",
          processo: null,
          consultadoEm,
          mensagem: "Processo não encontrado (pode ser sigiloso).",
        };
      const movimentos = (Array.isArray(hit.movimentos) ? (hit.movimentos as Record<string, unknown>[]) : [])
        .map((m) => ({ data: typeof m.dataHora === "string" ? m.dataHora : null, nome: texto(m.nome, 200) }))
        .sort((a, b) => String(b.data).localeCompare(String(a.data)))
        .slice(0, 30);
      const processo: ProcessoDatajud = {
        numero: d,
        tribunal: texto(hit.tribunal, 20),
        grau: texto(hit.grau, 10) || null,
        classe: texto(hit.classe) || null,
        orgaoJulgador: texto(hit.orgaoJulgador) || null,
        ajuizamento: dataIso(hit.dataAjuizamento),
        assuntos: (Array.isArray(hit.assuntos) ? (hit.assuntos as unknown[]) : [])
          .map((a) => texto(a))
          .filter(Boolean)
          .slice(0, 10),
        ultimaAtualizacao: typeof hit.dataHoraUltimaAtualizacao === "string" ? hit.dataHoraUltimaAtualizacao : null,
        movimentos,
      };
      return { estado: "ok", consultadoEm, processo, evidencia: this.evidencia(`CNJ · DataJud (${indice})`, processo) };
    } catch (erro) {
      return {
        estado: "falha",
        processo: null,
        consultadoEm,
        mensagem: erro instanceof Error ? erro.message : "Falha no DataJud.",
      };
    }
  }

  // ---------------------------------------------------------------- KYB

  /** Dossiê de empresa: cadastro, sanções da CGU e menções em diários, em paralelo. Cada parte diz o próprio estado. */
  async dossieEmpresa(entrada: string, territorioIbge?: string) {
    const c = cnpjValido(entrada);
    if (!c) throw new Error("CNPJ inválido.");
    const [cadastro, sancoes, diarios] = await Promise.all([
      this.cnpj(c),
      this.sancoesCnpj(c),
      this.diariosCnpj(c, territorioIbge),
    ]);
    const alertas: string[] = [];
    const sit = (cadastro.empresa?.situacao ?? "").toUpperCase();
    if (!cadastro.empresa) alertas.push("Cadastro na Receita não confirmado pelas fontes abertas.");
    else if (sit && !sit.includes("ATIVA")) alertas.push(`Situação cadastral: ${cadastro.empresa.situacao}.`);
    const vigentes = sancoes.sancoes.filter(
      (s) => !s.fim || s.fim >= new Date(this.agora()).toISOString().slice(0, 10),
    );
    for (const s of vigentes) alertas.push(`Consta no ${s.cadastro}: ${s.tipo}${s.orgao ? ` (${s.orgao})` : ""}.`);
    if (sancoes.estado !== "ok") alertas.push('Sanções da CGU não verificadas: o resultado não é "nada consta".');
    const risco = vigentes.length > 0 ? "alto" : alertas.length > 0 ? "atencao" : "sem_apontamentos";
    const corpo = {
      cnpj: c,
      cadastro: cadastro.empresa,
      sancoes: sancoes.sancoes,
      diarios: diarios.mencoes,
      alertas,
      risco,
    };
    return {
      cnpj: c,
      cadastro,
      sancoes,
      diarios,
      alertas,
      risco: risco as "alto" | "atencao" | "sem_apontamentos",
      geradoEm: this.carimbo(),
      evidencia: this.evidencia("Dossiê de empresa · fontes públicas oficiais", corpo),
    };
  }

  // ---------------------------------------------------------------- Saúde das fontes

  /** Chamada leve a cada fonte, com latência medida. Nada aqui é escrito à mão. */
  async verificarFontes(): Promise<SaudeFonte[]> {
    const medir = async (
      id: string,
      nome: string,
      executar: () => Promise<{ estado: EstadoFonte; detalhe: string }>,
    ): Promise<SaudeFonte> => {
      const inicio = Date.now();
      try {
        const r = await executar();
        return {
          id,
          nome,
          ...r,
          latenciaMs: r.estado === "ok" || r.estado === "falha" ? Date.now() - inicio : null,
          verificadoEm: this.carimbo(),
        };
      } catch (erro) {
        return {
          id,
          nome,
          estado: "falha",
          detalhe: erro instanceof Error ? erro.message.slice(0, 160) : "falha",
          latenciaMs: Date.now() - inicio,
          verificadoEm: this.carimbo(),
        };
      }
    };
    // CNPJ público de referência: Banco do Brasil S.A. (00.000.000/0001-91).
    const ref = "00000000000191";
    const http = async (url: string, init?: RequestInit) => {
      const { status } = await this.json(url, init);
      return status;
    };
    return Promise.all([
      ...this.fontesCnpj().map((f, i) =>
        medir(`cnpj_${i}`, f.nome, async () => {
          const s = await http(f.url(ref));
          return s === 200
            ? { estado: "ok" as const, detalhe: "Respondeu ao CNPJ de referência." }
            : { estado: "falha" as const, detalhe: `HTTP ${s}` };
        }),
      ),
      medir("cgu", "CGU · Portal da Transparência (sanções)", async () => {
        if (!this.c.chaveCgu)
          return { estado: "sem_chave", detalhe: "Falta PORTAL_TRANSPARENCIA_CHAVE (gratuita, gov.br)." };
        const s = await http(`${CGU_BASE}/ceis?${new URLSearchParams({ codigoSancionado: ref, pagina: "1" })}`, {
          headers: { "chave-api-dados": this.c.chaveCgu },
        });
        return s === 200 ? { estado: "ok", detalhe: "Chave aceita." } : { estado: "falha", detalhe: `HTTP ${s}` };
      }),
      medir("datajud", "CNJ · DataJud (processos)", async () => {
        if (!this.c.chaveDatajud)
          return { estado: "sem_chave", detalhe: "Falta DATAJUD_API_KEY (chave pública do CNJ)." };
        const s = await http(`${DATAJUD_BASE}/api_publica_tjmt/_search`, {
          method: "POST",
          headers: { Authorization: `APIKey ${this.c.chaveDatajud}`, "content-type": "application/json" },
          body: JSON.stringify({ size: 0, query: { match_all: {} } }),
        });
        return s === 200
          ? { estado: "ok", detalhe: "Chave aceita (índice TJMT)." }
          : { estado: "falha", detalhe: `HTTP ${s}` };
      }),
      medir("querido_diario", "OKBR · Querido Diário (diários municipais)", async () => {
        const s = await http(`${QUERIDO_DIARIO_BASE}/gazettes?${new URLSearchParams({ size: "1" })}`);
        return s === 200 ? { estado: "ok", detalhe: "API respondeu." } : { estado: "falha", detalhe: `HTTP ${s}` };
      }),
    ]);
  }
}

export function configConsultasPublicasDoAmbiente(env: Record<string, string | undefined>): ConfigConsultasPublicas {
  return {
    chaveCgu: env.PORTAL_TRANSPARENCIA_CHAVE?.trim() || undefined,
    chaveDatajud: env.DATAJUD_API_KEY?.trim() || undefined,
    urlOpenCnpj: env.CONSULTAS_OPENCNPJ_URL?.trim() || undefined,
  };
}
