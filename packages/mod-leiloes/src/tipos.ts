import { z } from "zod";

/**
 * De onde veio a oportunidade. Automáticas: "caixa" (lista diária) e "uniao" (imóveis da União, SPU).
 * "parceiro" vem de feed de leiloeiro ou banco conveniado; as demais, de planilha ou cadastro.
 */
export const fonteLeilao = z.enum(["caixa", "uniao", "parceiro", "judicial", "banco", "extrajudicial", "manual"]);
export type FonteLeilao = z.infer<typeof fonteLeilao>;

export const NOME_FONTE: Record<FonteLeilao, string> = {
  caixa: "Caixa",
  uniao: "União (SPU)",
  parceiro: "Parceiro",
  judicial: "Judicial",
  banco: "Outro banco",
  extrajudicial: "Extrajudicial",
  manual: "Indicação",
};

export const tipoBem = z.enum(["casa", "apartamento", "terreno", "comercial", "rural", "galpao", "outro"]);
export type TipoBem = z.infer<typeof tipoBem>;

/** Modalidade de venda, já normalizada (a Caixa escreve de vários jeitos). */
export const modalidade = z.enum([
  "venda_direta",
  "venda_online",
  "licitacao",
  "leilao_sfi",
  "leilao_judicial",
  "leilao_extrajudicial",
  "leilao_publico",
  "outra",
]);
export type Modalidade = z.infer<typeof modalidade>;

export const NOME_MODALIDADE: Record<Modalidade, string> = {
  venda_direta: "Venda direta online",
  venda_online: "Venda online",
  licitacao: "Licitação aberta",
  leilao_sfi: "Leilão SFI (1º e 2º leilão)",
  leilao_judicial: "Leilão judicial",
  leilao_extrajudicial: "Leilão extrajudicial (Lei 9.514/97)",
  leilao_publico: "Leilão público (União)",
  outra: "Outra",
};

export const NOME_TIPO: Record<TipoBem, string> = {
  casa: "Casa",
  apartamento: "Apartamento",
  terreno: "Terreno",
  comercial: "Comercial",
  rural: "Rural",
  galpao: "Galpão",
  outro: "Outro",
};

export interface Localidade {
  codigoIbge: number | null;
  cidade: string;
  uf: string;
  regiao: string | null;
  mesorregiao: string | null;
  microrregiao: string | null;
  regiaoIntermediaria: string | null;
  regiaoImediata: string | null;
}

/** Uma oportunidade (imóvel de leilão ou venda direta) já normalizada. */
export interface Oportunidade extends Localidade {
  id: string;
  tenantId: string;
  fonte: FonteLeilao;
  /** Código na fonte (ex.: número do imóvel na Caixa). Junto com a fonte, identifica o imóvel. */
  codigoFonte: string;
  bairro: string;
  endereco: string;
  tipo: TipoBem;
  descricao: string;
  preco: number;
  avaliacao: number | null;
  descontoPct: number | null;
  aceitaFinanciamento: boolean | null;
  aceitaFgts: boolean | null;
  modalidade: Modalidade;
  areaPrivativa: number | null;
  areaTerreno: number | null;
  quartos: number | null;
  vagas: number | null;
  /** Ocupação nem sempre vem na fonte: null = não informado (precisa conferir). */
  ocupado: boolean | null;
  link: string;
  /** Data do leilão, quando a fonte informa. */
  dataLeilao: Date | null;
  ativo: boolean;
  primeiraVezEm: Date;
  atualizadoEm: Date;
  /** Quando saiu da lista da fonte (vendido ou retirado). */
  saiuEm: Date | null;
  historicoPreco: { em: Date; preco: number }[];
  /** O que só a página do imóvel na fonte traz (edital, matrícula, FGTS, datas). Buscado sob demanda. */
  detalhes?: DetalhesFonte | null;
}

export interface DetalhesFonte {
  consultadoEm: Date;
  matriculas: string[];
  comarca: string | null;
  oficio: string | null;
  inscricaoImobiliaria: string | null;
  aceitaFgts: boolean | null;
  financiamento: string | null;
  despesasCondominio: string | null;
  despesasTributos: string | null;
  edital: string | null;
  editalPublicadoEm: string | null;
  leiloeiro: string | null;
  primeiroLeilao: Date | null;
  segundoLeilao: Date | null;
  precoSegundoLeilao: number | null;
  linkMatricula: string | null;
  linkEdital: string | null;
  foto: string | null;
  latitude: number | null;
  longitude: number | null;
  observacoes: string[];
}

/** Parâmetros do custo total de arrematação (podem variar por município). */
export const parametrosCusto = z.object({
  itbiPct: z.number().min(0).max(10).default(2),
  registroPct: z.number().min(0).max(10).default(1.5),
  comissaoLeiloeiroPct: z.number().min(0).max(10).default(5),
  reformaPct: z.number().min(0).max(100).default(0),
  debitosEstimados: z.number().min(0).default(0),
  desocupacao: z.number().min(0).default(0),
});
export type ParametrosCusto = z.infer<typeof parametrosCusto>;

export const filtrosOportunidade = z.object({
  ufs: z.array(z.string().length(2)).optional(),
  regioes: z.array(z.string()).optional(),
  mesorregioes: z.array(z.string()).optional(),
  regioesIntermediarias: z.array(z.string()).optional(),
  cidades: z.array(z.string()).optional(),
  bairro: z.string().max(80).optional(),
  tipos: z.array(tipoBem).optional(),
  modalidades: z.array(modalidade).optional(),
  fontes: z.array(fonteLeilao).optional(),
  /** Só cidades com pelo menos essa população (IBGE, estimativa mais recente). */
  populacaoMin: z.number().int().min(0).optional(),
  /** "na_lista" (padrão), "saiu" (vendidos ou retirados) ou "todas". */
  situacaoFonte: z.enum(["na_lista", "saiu", "todas"]).optional(),
  /** Situação da análise da equipe ("fora" = ainda não entrou na fila). Aplicado no router. */
  analise: z
    .array(z.enum(["fora", "acompanhando", "em_analise", "oferecido", "proposta", "arrematado", "descartado"]))
    .optional(),
  /** Só o que tem leilão ou sessão marcada nos próximos N dias. */
  leilaoEmDias: z.number().int().min(1).max(365).optional(),
  precoMin: z.number().min(0).optional(),
  precoMax: z.number().min(0).optional(),
  descontoMin: z.number().min(0).max(100).optional(),
  areaMin: z.number().min(0).optional(),
  quartosMin: z.number().int().min(0).optional(),
  aceitaFinanciamento: z.boolean().optional(),
  aceitaFgts: z.boolean().optional(),
  /** Só os que entraram ou baixaram de preço nos últimos N dias. */
  novosDias: z.number().int().min(1).max(365).optional(),
  baixouPreco: z.boolean().optional(),
  pontuacaoMin: z.number().min(0).max(100).optional(),
  texto: z.string().max(120).optional(),
  ordem: z.enum(["pontuacao", "desconto", "menor_preco", "maior_preco", "recentes", "preco_m2"]).default("pontuacao"),
  pagina: z.number().int().min(1).default(1),
  porPagina: z.number().int().min(1).max(100).default(30),
});
export type FiltrosOportunidade = z.input<typeof filtrosOportunidade>;

/** Uma busca salva vira alerta: o radar avisa quando entra algo que atende. */
export interface BuscaSalva {
  id: string;
  tenantId: string;
  nome: string;
  filtros: FiltrosOportunidade;
  criadoEm: Date;
  criadoPor: string;
  ultimaVerificacao: Date | null;
  /** "pessoal": só quem criou vê os alertas; "equipe": todos. */
  escopo: "equipe" | "pessoal";
}

export type SituacaoAnalise = "acompanhando" | "em_analise" | "oferecido" | "proposta" | "arrematado" | "descartado";
export type SituacaoChecklist = "pendente" | "ok" | "atencao" | "nao_se_aplica";

export interface ItemChecklist {
  chave: string;
  texto: string;
  situacao: SituacaoChecklist;
  responsavel: string | null;
  anotacao: string;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

/**
 * Análise da equipe sobre uma oportunidade: situação na fila, checklist de due diligence com
 * responsável, anotações, custos ajustados e motivo do descarte. Toda mudança vai para a auditoria.
 */
export interface Acompanhamento {
  id: string;
  tenantId: string;
  oportunidadeId: string;
  situacao: SituacaoAnalise;
  checklist: ItemChecklist[];
  parametros: Partial<ParametrosCusto>;
  /** Observação livre (campo antigo; as anotações datadas ficam em `anotacoes`). */
  nota: string;
  responsavel: string | null;
  anotacoes: { em: string; autor: string; texto: string }[];
  motivoDescarte: string | null;
  atualizadoEm: Date;
  atualizadoPor: string;
}

/** Trilha da análise: só inclusão. */
export interface RegistroAuditoria {
  id: string;
  tenantId: string;
  oportunidadeId: string;
  em: Date;
  ator: string;
  acao: string;
  detalhe: string;
}

export interface Importacao {
  id: string;
  tenantId: string;
  fonte: FonteLeilao;
  inicio: Date;
  fim: Date;
  lidos: number;
  novos: number;
  atualizados: number;
  baixaramPreco: number;
  sairam: number;
  erros: string[];
  dataGeracaoFonte: string | null;
  /** Nome do feed de parceiro, quando a fonte é "parceiro" ou planilha com nome. */
  rotulo?: string | null;
  /** SHA-256 do arquivo (lista enviada ou baixada), para reconhecer arquivo repetido. */
  hash?: string | null;
  /** Itens que tinham saído da lista e voltaram. */
  voltaram?: number;
}

/** Feed de um leiloeiro ou banco conveniado (CSV no formato da planilha ou JSON), coletado no radar diário. */
export interface FonteExterna {
  id: string;
  tenantId: string;
  nome: string;
  origem: "judicial" | "extrajudicial" | "banco" | "parceiro";
  url: string;
  formato: "csv" | "json";
  ativa: boolean;
  criadoEm: Date;
  ultimaColeta: Date | null;
  ultimoResultado: string | null;
}
