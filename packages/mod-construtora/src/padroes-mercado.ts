/**
 * Padrões construtivos do orçamento (Minha Casa Minha Vida → Top Luxo): valor do m² sugerido, editável pelo
 * administrador, com pesquisa de mercado automática.
 *
 * Fontes combinadas para a sugestão de cada padrão:
 *   1. CUB Sinduscon da UF (TABELA_CUB_BRASIL_27_UFS) → fator regional aplicado à tabela base;
 *   2. Acervo próprio da plataforma (imóveis à venda e vendidos da cidade/UF), injetado pela API;
 *   3. Pesquisa web com Google Search (Gemini) na cidade do imóvel: preços por m² à venda, vendidos, lançamentos,
 *      CUB regional e custo de construção praticado por padrão, com fontes.
 * O administrador pode sobrescrever o valor (fica MANUAL, não é trocado por IA); toda mudança vai para o historico.
 * Cada padrão tem 5 níveis de detalhe: resumo → mercado → etapas (NBR 12721) → materiais/acabamentos → insumos.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { TABELA_CUB_BRASIL_27_UFS } from "./cub-nacional.ts";
import { CONFIG_PADROES_IMOVEL } from "./kytto-ia-detalhamento-cotacao.ts";

export const PADROES_ORCAMENTO = ["mcmv", "medio_padrao", "alto_padrao", "luxo", "super_luxo", "top_luxo"] as const;
export type PadraoOrcamentoId = (typeof PADROES_ORCAMENTO)[number];

const TIPO_REGISTRO = "construtora_padroes_orcamento";
const LIMITE_HISTORICO = 120;

export interface AmostraMercado {
  fonte: string;
  categoria: "vendido" | "a_venda" | "lancamento" | "cub" | "indice" | "custo_construcao";
  descricao: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  valorM2Centavos?: number;
  areaM2?: number;
  precoCentavos?: number;
  referencia?: string;
  url?: string;
}

export interface EstatisticasMercado {
  total: number;
  aVenda: number;
  vendidos: number;
  medianaM2VendaCentavos?: number;
  medianaM2VendidosCentavos?: number;
  p25M2Centavos?: number;
  p75M2Centavos?: number;
  porTipo: { tipo: string; n: number; medianaM2Centavos: number }[];
}

export interface SugestaoPadrao {
  valorM2Centavos: number;
  faixaMinCentavos: number;
  faixaMaxCentavos: number;
  confianca: "alta" | "media" | "baixa";
  justificativa: string;
  geradoEm: string;
  modeloIa: string;
  amostras: AmostraMercado[];
}

export interface EtapaComposicao {
  etapa: string;
  nome: string;
  participacaoPct: number;
  valorM2Centavos: number;
}

export interface DetalhamentoPadrao {
  geradoEm: string;
  modeloIa: string;
  resumo: string;
  etapas: EtapaComposicao[];
  materiais: { grupo: string; especificacao: string; marcas: string; participacaoPct: number }[];
  insumos: {
    etapa: string;
    descricao: string;
    unidade: string;
    quantidadePorM2: number;
    precoUnitCentavos: number;
    totalM2Centavos: number;
  }[];
}

export interface PadraoOrcamento {
  id: PadraoOrcamentoId;
  rotulo: string;
  subtitulo: string;
  descricao: string;
  materiaisDestaque: string;
  normaRef: string;
  fatorAcabamento: number;
  /** Valor vigente usado no orçamento (R$/m² em centavos). */
  cubM2Centavos: number;
  /** Referência da tabela Guimarães (antes do ajuste regional). */
  cubBaseCentavos: number;
  /** Referência CUB Sinduscon da UF para o padrão equivalente (R$/m² em centavos). */
  cubRegionalCentavos: number;
  fatorRegional: number;
  fonte: "BASE" | "IA" | "MANUAL";
  atualizadoEm?: string;
  atualizadoPor?: string;
  motivo?: string;
  sugestao?: SugestaoPadrao;
  detalhamento?: DetalhamentoPadrao;
}

export interface HistoricoPadrao {
  data: string;
  usuario: string;
  padraoId: PadraoOrcamentoId;
  deCentavos: number;
  paraCentavos: number;
  origem: "MANUAL" | "IA" | "BASE";
  motivo?: string;
}

export interface MercadoIa {
  cidade: string;
  uf: string;
  geradoEm: string;
  modeloIa: string;
  resumoMercado: string;
  indices: {
    cubRegionalM2Centavos?: number;
    cubBrasilM2Centavos?: number;
    variacaoAnualPct?: number;
    fonteIndice?: string;
  };
  amostrasGerais: AmostraMercado[];
  fontes: { titulo: string; url: string }[];
}

export interface RegistroPadroesOrcamento {
  id: string;
  cidade: string;
  uf: string;
  padroes: PadraoOrcamento[];
  mercado?: MercadoIa;
  historico: HistoricoPadrao[];
  atualizadoEm?: string;
}

/** Estatísticas do acervo próprio (imóveis à venda e vendidos), injetadas pela API. */
export type ConsultaMercadoImoveis = (
  tenantId: string,
  empresaId: string,
  cidade: string,
  uf: string,
) => Promise<{ estatisticas: EstatisticasMercado; amostras: AmostraMercado[] } | null>;

export interface OpcoesServicoPadroes {
  repositorio: RepositorioRegistros;
  mercadoImoveis?: ConsultaMercadoImoveis;
  buscar?: (url: string, init?: RequestInit) => Promise<Response>;
  agora?: () => Date;
  apiKey?: () => string | undefined;
  modelos?: () => string[];
}

// ───────────────────────────── tabelas base ─────────────────────────────

/** Padrão CUB equivalente usado para o ajuste regional (NBR 12721). */
const CUB_EQUIVALENTE: Record<PadraoOrcamentoId, keyof (typeof TABELA_CUB_BRASIL_27_UFS)["SP"]["valoresPorPadrao"]> = {
  mcmv: "r1Baixo",
  medio_padrao: "r1Normal",
  alto_padrao: "r1Alto",
  luxo: "r1Alto",
  super_luxo: "r1Alto",
  top_luxo: "r1Alto",
};

const NOMES_ETAPAS: Record<string, string> = {
  PRELIMINARES: "1. Serviços Preliminares, Licenças & Canteiro",
  MOVIMENTO_TERRA: "2. Movimento de Terra, Escavação & Aterro",
  FUNDACAO: "3. Fundações Rasas, Profundas & Baldrames",
  ESTRUTURA: "4. Superestrutura de Concreto Armado & Lajes",
  ALVENARIA: "5. Alvenaria de Vedação, Divisórias & Vergas",
  COBERTURA: "6. Cobertura, Estruturas Metálicas & Calhas",
  HIDRAULICA: "7. Instalações Hidrossanitárias, Pluviais & Gás",
  ELETRICA: "8. Instalações Elétricas, Iluminação, Dados & SPDA",
  IMPERMEABILIZACAO: "9. Impermeabilização de Baldrames, Lajes & Áreas Molhadas",
  REVESTIMENTO: "10. Chapisco, Reboco & Forros",
  PISOS: "11. Pisos, Porcelanatos, Rodapés & Soleiras",
  LOUCAS_METAIS: "12. Louças, Metais Sanitários & Bancadas",
  ESQUADRIAS: "13. Esquadrias de Alumínio, Portas de Madeira & Vidros",
  PINTURA: "14. Pintura Interna, Externa, Texturas & Fachadas",
  SERVICOS_COMPLEMENTARES: "15. Mão de Obra Especializada, Caçambas & Limpeza Fina",
};

const mediana = (v: number[]): number | undefined => {
  const a = v.filter((n) => Number.isFinite(n) && n > 0).sort((x, y) => x - y);
  if (a.length === 0) return undefined;
  const m = Math.floor(a.length / 2);
  return Math.round(a.length % 2 ? a[m]! : (a[m - 1]! + a[m]!) / 2);
};

const BR_R1_NORMAL = mediana(Object.values(TABELA_CUB_BRASIL_27_UFS).map((c) => c.valoresPorPadrao.r1Normal))!;

/** Fator regional (UF) aplicado à tabela base; limitado a ±30% para não distorcer fora de faixa plausível. */
export function fatorRegionalUf(uf: string | undefined): number {
  const c = TABELA_CUB_BRASIL_27_UFS[(uf ?? "").toUpperCase()];
  if (!c) return 1;
  const f = c.valoresPorPadrao.r1Normal / BR_R1_NORMAL;
  return Math.min(1.3, Math.max(0.7, Math.round(f * 1000) / 1000));
}

export function padroesBase(uf: string | undefined, agora = new Date()): PadraoOrcamento[] {
  const fator = fatorRegionalUf(uf);
  const cubUf = TABELA_CUB_BRASIL_27_UFS[(uf ?? "").toUpperCase()];
  return PADROES_ORCAMENTO.map((id) => {
    const cfg = CONFIG_PADROES_IMOVEL[id]!;
    const cubBase = cfg.cubMedioM2Centavos;
    const regional = Math.round((cubUf?.valoresPorPadrao[CUB_EQUIVALENTE[id]] ?? 0) * 100);
    return {
      id,
      rotulo: cfg.rotulo,
      subtitulo: cfg.subtitulo,
      descricao: cfg.descricao,
      materiaisDestaque: cfg.materiaisDestaque,
      normaRef: cfg.normaRef,
      fatorAcabamento: cfg.fatorAcabamento,
      cubM2Centavos: Math.round(cubBase * fator),
      cubBaseCentavos: cubBase,
      cubRegionalCentavos: regional || Math.round(cubBase * fator),
      fatorRegional: fator,
      fonte: "BASE",
      atualizadoEm: agora.toISOString(),
      motivo: "Tabela Guimarães ajustada pelo CUB Sinduscon da UF",
    };
  });
}

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "cidade";

export const idRegistroPadroes = (cidade: string, uf: string) => `padroes-${slug(cidade)}-${slug(uf || "br")}`;

// ───────────────────────────── IA ─────────────────────────────

const confianca = z.enum(["alta", "media", "baixa"]);
const amostraIa = z.object({
  fonte: z.string().min(2).max(120),
  categoria: z.enum(["vendido", "a_venda", "lancamento", "cub", "indice", "custo_construcao"]),
  descricao: z.string().min(2).max(240),
  bairro: z.string().max(80).optional(),
  valorM2Centavos: z.number().positive().optional(),
  areaM2: z.number().positive().optional(),
  precoCentavos: z.number().positive().optional(),
  referencia: z.string().max(40).optional(),
  url: z.string().max(600).optional(),
});
export type AmostraIa = z.infer<typeof amostraIa>;

const respostaMercadoIa = z.object({
  resumoMercado: z.string().min(10).max(2000),
  cubRegionalM2Centavos: z.number().positive().optional(),
  cubBrasilM2Centavos: z.number().positive().optional(),
  variacaoAnualPct: z.number().optional(),
  fonteIndice: z.string().max(160).optional(),
  amostrasGerais: z.array(amostraIa).max(40).default([]),
  porPadrao: z.record(
    z.enum(PADROES_ORCAMENTO),
    z.object({
      valorM2Centavos: z.number().positive(),
      faixaMinCentavos: z.number().positive(),
      faixaMaxCentavos: z.number().positive(),
      confianca,
      justificativa: z.string().min(5).max(900),
      amostras: z.array(amostraIa).max(10).default([]),
    }),
  ),
});

const respostaDetalheIa = z.object({
  resumo: z.string().min(10).max(1500),
  etapas: z
    .array(z.object({ etapa: z.string(), participacaoPct: z.number().min(0).max(100) }))
    .min(10)
    .max(20),
  materiais: z
    .array(
      z.object({
        grupo: z.string().max(80),
        especificacao: z.string().max(240),
        marcas: z.string().max(200).default(""),
        participacaoPct: z.number().min(0).max(100),
      }),
    )
    .max(30),
  insumos: z
    .array(
      z.object({
        etapa: z.string(),
        descricao: z.string().max(200),
        unidade: z.string().max(16),
        quantidadePorM2: z.number().min(0),
        precoUnitCentavos: z.number().min(0),
      }),
    )
    .min(20)
    .max(90),
});

const ROTULOS: Record<PadraoOrcamentoId, string> = {
  mcmv: "Minha Casa Minha Vida (econômico)",
  medio_padrao: "Médio padrão",
  alto_padrao: "Alto padrão",
  luxo: "Luxo",
  super_luxo: "Super luxo",
  top_luxo: "Top luxo / obra de arte",
};

function extrairJson(texto: string): unknown {
  const limpo = texto
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(limpo);
  } catch {
    const a = limpo.indexOf("{");
    const b = limpo.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(limpo.slice(a, b + 1));
    throw new Error("A IA respondeu fora do formato JSON");
  }
}

interface RespostaIa {
  texto: string;
  modelo: string;
  fontes: { titulo: string; url: string }[];
}

async function chamarGemini(entrada: {
  apiKey: string;
  modelos: string[];
  buscar: (url: string, init?: RequestInit) => Promise<Response>;
  prompt: string;
  schema?: Record<string, unknown>;
  busca?: boolean;
  timeoutMs?: number;
}): Promise<RespostaIa> {
  const erros: string[] = [];
  for (const modelo of entrada.modelos) {
    try {
      const resp = await entrada.buscar(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": entrada.apiKey },
          signal: AbortSignal.timeout(entrada.timeoutMs ?? 180_000),
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: entrada.prompt }] }],
            ...(entrada.busca ? { tools: [{ google_search: {} }] } : {}),
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 32768,
              responseMimeType: "application/json",
              ...(entrada.schema ? { responseSchema: entrada.schema } : {}),
            },
          }),
        },
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${(await resp.text().catch(() => "")).slice(0, 200)}`);
      const json = (await resp.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
          groundingMetadata?: { groundingChunks?: Array<{ web?: { uri?: string; title?: string } }> };
        }>;
      };
      const texto = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      if (!texto.trim()) throw new Error("resposta vazia");
      const fontes = (json.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
        .map((c) => ({ titulo: c.web?.title ?? "", url: c.web?.uri ?? "" }))
        .filter((f) => f.url)
        .slice(0, 15);
      return { texto, modelo, fontes };
    } catch (err) {
      erros.push(`${modelo}: ${(err as Error).message}`);
    }
  }
  throw new Error(`IA indisponível (${erros.join(" | ").slice(0, 400)})`);
}

function evidenciaPlataforma(
  cidade: string,
  uf: string,
  dados: { estatisticas: EstatisticasMercado; amostras: AmostraMercado[] } | null,
) {
  if (!dados || dados.estatisticas.total === 0)
    return "Acervo próprio da plataforma: sem imóveis de venda cadastrados nesta cidade.";
  const e = dados.estatisticas;
  const amostras = dados.amostras
    .slice(0, 40)
    .map(
      (a) =>
        `- [${a.categoria}] ${a.descricao}${a.bairro ? ` (${a.bairro})` : ""}${a.areaM2 ? ` ${a.areaM2} m²` : ""}${a.precoCentavos ? ` R$ ${(a.precoCentavos / 100).toFixed(0)}` : ""}${a.valorM2Centavos ? ` = R$ ${(a.valorM2Centavos / 100).toFixed(0)}/m²` : ""}`,
    )
    .join("\n");
  return [
    `Acervo próprio da plataforma em ${cidade}/${uf}: ${e.total} imóveis de venda (${e.aVenda} à venda, ${e.vendidos} vendidos).`,
    `Mediana R$/m²: à venda ${e.medianaM2VendaCentavos ? (e.medianaM2VendaCentavos / 100).toFixed(0) : "—"}; vendidos ${e.medianaM2VendidosCentavos ? (e.medianaM2VendidosCentavos / 100).toFixed(0) : "—"}; P25 ${e.p25M2Centavos ? (e.p25M2Centavos / 100).toFixed(0) : "—"}; P75 ${e.p75M2Centavos ? (e.p75M2Centavos / 100).toFixed(0) : "—"}.`,
    ...e.porTipo
      .slice(0, 8)
      .map((t) => `Tipo ${t.tipo}: ${t.n} imóveis, mediana R$ ${(t.medianaM2Centavos / 100).toFixed(0)}/m²`),
    amostras ? `Amostras do acervo:\n${amostras}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// ───────────────────────────── serviço ─────────────────────────────

export class ServicoPadroesOrcamento {
  private readonly repositorio: RepositorioRegistros;
  private readonly buscar: (url: string, init?: RequestInit) => Promise<Response>;
  private readonly agora: () => Date;
  private mercadoImoveis?: ConsultaMercadoImoveis;
  private apiKey: () => string | undefined;
  private modelos: () => string[];
  /** Execuções de IA em andamento por registro, para não disparar duas vezes a mesma pesquisa. */
  private emAndamento = new Map<string, Promise<RegistroPadroesOrcamento>>();

  constructor(opcoes: OpcoesServicoPadroes) {
    this.repositorio = opcoes.repositorio;
    this.buscar = opcoes.buscar ?? ((url, init) => fetch(url, init));
    this.agora = opcoes.agora ?? (() => new Date());
    this.mercadoImoveis = opcoes.mercadoImoveis;
    this.apiKey = opcoes.apiKey ?? (() => process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY);
    this.modelos =
      opcoes.modelos ??
      (() =>
        (process.env.PADROES_IA_MODELOS ?? "gemini-2.5-flash,gemini-2.0-flash")
          .split(",")
          .map((m) => m.trim())
          .filter(Boolean));
  }

  configurarMercadoImoveis(fn: ConsultaMercadoImoveis | undefined) {
    this.mercadoImoveis = fn;
  }

  /** Registro da cidade/UF da empresa; sem registro salvo, devolve a tabela base ajustada pela UF. */
  async obter(tenantId: string, empresaId: string, cidade: string, uf: string): Promise<RegistroPadroesOrcamento> {
    const id = idRegistroPadroes(cidade, uf);
    const salvo = await this.repositorio.transacao(tenantId, (tx) =>
      tx.obter<RegistroPadroesOrcamento>(TIPO_REGISTRO, id, empresaId),
    );
    const base = padroesBase(uf, this.agora());
    if (!salvo) return { id, cidade, uf: uf.toUpperCase(), padroes: base, historico: [] };
    // Padrões novos na tabela (ou campos de texto atualizados) entram sem perder valores editados.
    const padroes = base.map((b) => {
      const s = salvo.padroes?.find((p) => p.id === b.id);
      return s ? { ...b, ...s, rotulo: s.rotulo || b.rotulo } : b;
    });
    return { ...salvo, cidade, uf: uf.toUpperCase(), padroes, historico: salvo.historico ?? [] };
  }

  private async gravar(tenantId: string, empresaId: string, registro: RegistroPadroesOrcamento) {
    registro.atualizadoEm = this.agora().toISOString();
    registro.historico = registro.historico.slice(-LIMITE_HISTORICO);
    await this.repositorio.transacao(tenantId, (tx) => tx.salvar(TIPO_REGISTRO, registro.id, empresaId, registro));
    return registro;
  }

  private registrarHistorico(registro: RegistroPadroesOrcamento, entrada: Omit<HistoricoPadrao, "data">) {
    registro.historico.push({ data: this.agora().toISOString(), ...entrada });
  }

  /** Pesquisa o mercado (acervo + web com busca) e grava sugestões de IA por padrão; valores MANUAIS não mudam. */
  async atualizarComIa(
    tenantId: string,
    empresaId: string,
    cidade: string,
    uf: string,
  ): Promise<RegistroPadroesOrcamento> {
    const id = idRegistroPadroes(cidade, uf);
    const chave = `${tenantId}:${empresaId}:${id}`;
    const anterior = this.emAndamento.get(chave);
    if (anterior) return anterior;
    const execucao = this.executarPesquisa(tenantId, empresaId, cidade, uf).finally(() =>
      this.emAndamento.delete(chave),
    );
    this.emAndamento.set(chave, execucao);
    return execucao;
  }

  private async executarPesquisa(
    tenantId: string,
    empresaId: string,
    cidade: string,
    uf: string,
  ): Promise<RegistroPadroesOrcamento> {
    const apiKey = this.apiKey();
    if (!apiKey)
      throw new Error("A pesquisa de mercado por IA não está configurada no servidor (chave da IA ausente).");
    const registro = await this.obter(tenantId, empresaId, cidade, uf);
    const dados = (await this.mercadoImoveis?.(tenantId, empresaId, cidade, uf).catch(() => null)) ?? null;
    const cubUf = TABELA_CUB_BRASIL_27_UFS[uf.toUpperCase()];
    const mesAtual = this.agora().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const prompt = `Você é o analista de custos e de mercado imobiliário da Guimarães Construtora & Engenharia. Data de hoje: ${mesAtual}.
Tarefa: pesquisar o mercado COMPLETO e DETALHADO de ${cidade}/${uf.toUpperCase()} para sugerir o CUSTO DE CONSTRUÇÃO por m² (R$/m² de área construída, padrão Guimarães) de cada padrão construtivo.

Use a busca do Google para coletar, com fontes:
- CUB/Sinduscon do estado (valores por padrão CUB: R1-B, R1-N, R1-A, R8, R16, PIS, CAL, CSL), e o CUB da cidade se houver.
- Índices recentes: INCC-MT/CBIC, variação anual do custo de construção.
- Preços de VENDA por m² anunciados na cidade (ZAP Imóveis, VivaReal, Imovelweb, OLX, Chaves na Mão, imobiliárias locais), separados por padrão/bairro quando possível.
- Imóveis VENDIDOS recentemente (transações divulgadas, notícias, dados de cartório/ITBI/prefeitura quando disponíveis).
- Lançamentos de incorporadoras na cidade (preço por m² e padrão).
- Custo de construção praticado por empreiteiras/construtoras locais por padrão (R$/m² com BDI, preço fechado, "construção de casa alto padrão por m² em ${cidade}").
Considere frete e DIFAL de insumos para a região, desoneração da folha e porte da cidade (cidades do interior costumam custar mais em logística).

${evidenciaPlataforma(cidade, uf, dados)}

Referência interna (tabela CUB Sinduscon ${cubUf?.sindusconResponsavel ?? `UF ${uf}`}, ${cubUf?.mesAno ?? mesAtual}): R1-B ${cubUf?.valoresPorPadrao.r1Baixo ?? "—"}, R1-N ${cubUf?.valoresPorPadrao.r1Normal ?? "—"}, R1-A ${cubUf?.valoresPorPadrao.r1Alto ?? "—"}.
Tabela Guimarães atual: ${PADROES_ORCAMENTO.map((p) => p + "=R$ " + (CONFIG_PADROES_IMOVEL[p]!.cubMedioM2Centavos / 100).toFixed(0) + "/m²").join(", ")}.

Para CADA padrão (${PADROES_ORCAMENTO.join(", ")}) informe: valorM2Centavos (custo de construção sugerido, inteiro em centavos de real), faixaMinCentavos, faixaMaxCentavos, confianca (alta/media/baixa), justificativa (2-4 frases com os números encontrados), e até 8 amostras com fonte, categoria (vendido, a_venda, lancamento, cub, indice, custo_construcao), descrição, bairro, valorM2Centavos, areaM2, precoCentavos, referencia (mês/ano), url.
Inclua também resumoMercado (4-6 frases sobre a cidade), cubRegionalM2Centavos, cubBrasilM2Centavos, variacaoAnualPct, fonteIndice e amostrasGerais (até 25, com vendidos e à venda).
Não invente URLs: use apenas as encontradas na pesquisa. Responda SOMENTE com JSON no formato:
{"resumoMercado":"...","cubRegionalM2Centavos":0,"cubBrasilM2Centavos":0,"variacaoAnualPct":0,"fonteIndice":"...","amostrasGerais":[{"fonte":"","categoria":"a_venda","descricao":"","bairro":"","valorM2Centavos":0,"areaM2":0,"precoCentavos":0,"referencia":"","url":""}],"porPadrao":{"mcmv":{"valorM2Centavos":0,"faixaMinCentavos":0,"faixaMaxCentavos":0,"confianca":"media","justificativa":"","amostras":[]}, ...todos os 6 padrões...}}`;
    const r = await chamarGemini({ apiKey, modelos: this.modelos(), buscar: this.buscar, prompt, busca: true });
    const validado = respostaMercadoIa.safeParse(extrairJson(r.texto));
    if (!validado.success)
      throw new Error("A pesquisa de mercado respondeu fora do formato esperado. Tente novamente.");
    const m = validado.data;
    const geradoEm = this.agora().toISOString();
    const limpar = (a: AmostraIa[]): AmostraMercado[] =>
      a.map((x) => ({
        ...x,
        cidade,
        uf: uf.toUpperCase(),
        url: x.url && /^https?:\/\//.test(x.url) ? x.url : undefined,
      }));
    registro.mercado = {
      cidade,
      uf: uf.toUpperCase(),
      geradoEm,
      modeloIa: r.modelo,
      resumoMercado: m.resumoMercado,
      indices: {
        cubRegionalM2Centavos: m.cubRegionalM2Centavos,
        cubBrasilM2Centavos: m.cubBrasilM2Centavos,
        variacaoAnualPct: m.variacaoAnualPct,
        fonteIndice: m.fonteIndice,
      },
      amostrasGerais: limpar(m.amostrasGerais),
      fontes: r.fontes,
    };
    for (const p of registro.padroes) {
      const s = m.porPadrao[p.id];
      if (!s) continue;
      const min = Math.min(s.faixaMinCentavos, s.valorM2Centavos);
      const max = Math.max(s.faixaMaxCentavos, s.valorM2Centavos);
      p.sugestao = {
        valorM2Centavos: Math.round(s.valorM2Centavos),
        faixaMinCentavos: Math.round(min),
        faixaMaxCentavos: Math.round(max),
        confianca: s.confianca,
        justificativa: s.justificativa,
        geradoEm,
        modeloIa: r.modelo,
        amostras: limpar(s.amostras),
      };
      // Valor manual do administrador tem prioridade; IA e base são atualizados automaticamente.
      if (p.fonte !== "MANUAL") {
        const de = p.cubM2Centavos;
        p.cubM2Centavos = p.sugestao.valorM2Centavos;
        p.fonte = "IA";
        p.atualizadoEm = geradoEm;
        p.atualizadoPor = `KyttoIA · ${r.modelo}`;
        p.motivo = "Sugestão automática: pesquisa de mercado + acervo";
        if (de !== p.cubM2Centavos) {
          this.registrarHistorico(registro, {
            usuario: `KyttoIA · ${r.modelo}`,
            padraoId: p.id,
            deCentavos: de,
            paraCentavos: p.cubM2Centavos,
            origem: "IA",
            motivo: "Pesquisa de mercado automática",
          });
        }
      }
    }
    return this.gravar(tenantId, empresaId, registro);
  }

  /** Edição manual do administrador (valor e textos do box), com historico. */
  async salvarManual(
    tenantId: string,
    empresaId: string,
    cidade: string,
    uf: string,
    entrada: {
      padraoId: PadraoOrcamentoId;
      cubM2Centavos: number;
      usuario: string;
      motivo?: string;
      rotulo?: string;
      descricao?: string;
      materiaisDestaque?: string;
    },
  ): Promise<RegistroPadroesOrcamento> {
    const registro = await this.obter(tenantId, empresaId, cidade, uf);
    const p = registro.padroes.find((x) => x.id === entrada.padraoId);
    if (!p) throw new Error("Padrão não encontrado.");
    const de = p.cubM2Centavos;
    p.cubM2Centavos = Math.round(entrada.cubM2Centavos);
    p.fonte = "MANUAL";
    p.atualizadoEm = this.agora().toISOString();
    p.atualizadoPor = entrada.usuario;
    p.motivo = entrada.motivo?.trim() || "Ajuste manual do administrador";
    if (entrada.rotulo?.trim()) p.rotulo = entrada.rotulo.trim().slice(0, 80);
    if (entrada.descricao?.trim()) p.descricao = entrada.descricao.trim().slice(0, 400);
    if (entrada.materiaisDestaque?.trim()) p.materiaisDestaque = entrada.materiaisDestaque.trim().slice(0, 400);
    this.registrarHistorico(registro, {
      usuario: entrada.usuario,
      padraoId: p.id,
      deCentavos: de,
      paraCentavos: p.cubM2Centavos,
      origem: "MANUAL",
      motivo: p.motivo,
    });
    return this.gravar(tenantId, empresaId, registro);
  }

  /** Administrador aplica a sugestão da IA (volta a atualizar automaticamente). */
  async aplicarSugestao(
    tenantId: string,
    empresaId: string,
    cidade: string,
    uf: string,
    padraoId: PadraoOrcamentoId,
    usuario: string,
  ): Promise<RegistroPadroesOrcamento> {
    const registro = await this.obter(tenantId, empresaId, cidade, uf);
    const p = registro.padroes.find((x) => x.id === padraoId);
    if (!p?.sugestao) throw new Error("Não há sugestão da IA para este padrão. Rode a pesquisa de mercado primeiro.");
    const de = p.cubM2Centavos;
    p.cubM2Centavos = p.sugestao.valorM2Centavos;
    p.fonte = "IA";
    p.atualizadoEm = this.agora().toISOString();
    p.atualizadoPor = usuario;
    p.motivo = "Sugestão da IA aplicada";
    this.registrarHistorico(registro, {
      usuario,
      padraoId,
      deCentavos: de,
      paraCentavos: p.cubM2Centavos,
      origem: "IA",
      motivo: "Sugestão aplicada",
    });
    return this.gravar(tenantId, empresaId, registro);
  }

  /** Volta o padrão para a tabela base ajustada pela UF. */
  async reverterParaBase(
    tenantId: string,
    empresaId: string,
    cidade: string,
    uf: string,
    padraoId: PadraoOrcamentoId,
    usuario: string,
  ): Promise<RegistroPadroesOrcamento> {
    const registro = await this.obter(tenantId, empresaId, cidade, uf);
    const p = registro.padroes.find((x) => x.id === padraoId);
    const b = padroesBase(uf, this.agora()).find((x) => x.id === padraoId);
    if (!p || !b) throw new Error("Padrão não encontrado.");
    const de = p.cubM2Centavos;
    p.cubM2Centavos = b.cubM2Centavos;
    p.fonte = "BASE";
    p.atualizadoEm = this.agora().toISOString();
    p.atualizadoPor = usuario;
    p.motivo = "Revertido para a tabela base";
    this.registrarHistorico(registro, {
      usuario,
      padraoId,
      deCentavos: de,
      paraCentavos: p.cubM2Centavos,
      origem: "BASE",
      motivo: "Revertido para base",
    });
    return this.gravar(tenantId, empresaId, registro);
  }

  /** Níveis 3–5 (etapas, materiais e insumos) por padrão, gerados pela IA e guardados no registro. */
  async detalharComIa(
    tenantId: string,
    empresaId: string,
    cidade: string,
    uf: string,
    padraoId: PadraoOrcamentoId,
    forcar = false,
  ): Promise<RegistroPadroesOrcamento> {
    const registro = await this.obter(tenantId, empresaId, cidade, uf);
    const p = registro.padroes.find((x) => x.id === padraoId);
    if (!p) throw new Error("Padrão não encontrado.");
    if (p.detalhamento && !forcar) return registro;
    const apiKey = this.apiKey();
    if (!apiKey) throw new Error("A IA não está configurada no servidor (chave ausente).");
    const valor = (p.cubM2Centavos / 100).toFixed(0);
    const prompt = `Você é o orçamentista sênior da Guimarães Construtora & Engenharia (Tangará da Serra/MT). Obra em ${cidade}/${uf.toUpperCase()}, preços de ${this.agora().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}, padrão: ${ROTULOS[padraoId]} (${p.normaRef}), custo alvo R$ ${valor}/m² de área construída.
Especificação de acabamento: ${p.materiaisDestaque}
Monte o orçamento sintético POR m² de área construída:
1) etapas: as 15 etapas abaixo (código e participação %; soma 100):
${Object.entries(NOMES_ETAPAS)
  .map(([c, n]) => `${c}=${n}`)
  .join("; ")}
2) materiais: 12–20 grupos (grupo, especificação, marcas usuais, participacaoPct de peso no custo total, soma ~100);
3) insumos: 40–70 insumos/serviços com etapa (código da lista acima), descrição técnica, unidade (m, m², m³, un, kg, saco, barra, l, t), quantidadePorM2 (consumo por m² da obra) e precoUnitCentavos (preço praticado em MT, centavos de real).
Responda SOMENTE com JSON: {"resumo":"...","etapas":[{"etapa":"PRELIMINARES","participacaoPct":0}],"materiais":[{"grupo":"","especificacao":"","marcas":"","participacaoPct":0}],"insumos":[{"etapa":"","descricao":"","unidade":"","quantidadePorM2":0,"precoUnitCentavos":0}]}`;
    const r = await chamarGemini({ apiKey, modelos: this.modelos(), buscar: this.buscar, prompt });
    const validado = respostaDetalheIa.safeParse(extrairJson(r.texto));
    if (!validado.success) throw new Error("A IA respondeu fora do formato esperado no detalhamento. Tente novamente.");
    const d = validado.data;
    const somaPct = d.etapas.reduce((a, e) => a + e.participacaoPct, 0) || 100;
    const etapas: EtapaComposicao[] = d.etapas.map((e) => {
      const codigo = e.etapa.toUpperCase().replace(/[^A-Z_]/g, "");
      const pct = Math.round((e.participacaoPct / somaPct) * 1000) / 10;
      return {
        etapa: NOMES_ETAPAS[codigo] ? codigo : codigo.slice(0, 40),
        nome: NOMES_ETAPAS[codigo] ?? e.etapa.slice(0, 120),
        participacaoPct: pct,
        valorM2Centavos: Math.round((p.cubM2Centavos * pct) / 100),
      };
    });
    p.detalhamento = {
      geradoEm: this.agora().toISOString(),
      modeloIa: r.modelo,
      resumo: d.resumo,
      etapas,
      materiais: d.materiais,
      insumos: d.insumos.map((i) => ({
        ...i,
        totalM2Centavos: Math.round(i.quantidadePorM2 * i.precoUnitCentavos),
      })),
    };
    return this.gravar(tenantId, empresaId, registro);
  }
}

/** Versão exposta à tela: sem detalhamento pesado até o usuário abrir o nível 3–5. */
export function visaoTabelaPadroes(registro: RegistroPadroesOrcamento) {
  return {
    id: registro.id,
    cidade: registro.cidade,
    uf: registro.uf,
    atualizadoEm: registro.atualizadoEm,
    mercado: registro.mercado,
    historico: registro.historico.slice(-30).reverse(),
    padroes: registro.padroes.map((p) => ({
      ...p,
      detalhamento: p.detalhamento ? { ...p.detalhamento, insumos: [] } : undefined,
      temDetalhamento: Boolean(p.detalhamento),
    })),
  };
}
