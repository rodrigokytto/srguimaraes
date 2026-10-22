/**
 * Tipos do radar de oportunidades (imóveis retomados, leilões e venda direta).
 * Tudo que vem da fonte fica como veio: o radar não completa dado que a fonte não trouxe.
 */

/** Item lido de uma fonte, já normalizado, antes de virar oportunidade. */
export interface ItemFonte {
  /** Chave natural na fonte (ex.: número do imóvel na Caixa). Nunca muda entre listas. */
  chave: string;
  uf: string;
  cidade: string;
  bairro: string;
  endereco: string;
  preco: number | null;
  valorAvaliacao: number | null;
  /** Desconto informado pela própria fonte (%), quando houver. */
  descontoFonte: number | null;
  financiamento: boolean | null;
  descricao: string;
  /** Tipo como a fonte escreve (Casa, Apartamento, Terreno...). */
  tipo: string | null;
  areaPrivativa: number | null;
  areaTotal: number | null;
  areaTerreno: number | null;
  quartos: number | null;
  vagas: number | null;
  modalidade: string;
  link: string | null;
  /** Linha do arquivo de onde o item saiu (para conferência). */
  linha: number;
}

export interface ErroLinha {
  linha: number;
  motivo: string;
}

export interface LeituraFonte {
  itens: ItemFonte[];
  erros: ErroLinha[];
  /** UFs cobertas pelo arquivo: só itens dessas UFs podem "sair da lista" nesta importação. */
  escopoUfs: string[];
  /** Data de geração declarada no arquivo, quando houver (AAAA-MM-DD). */
  dataGeracao: string | null;
  totalLinhas: number;
  /** Erro que impede ler o arquivo inteiro (cabeçalho ausente, formato desconhecido). */
  falhaGeral: string | null;
}

/**
 * Contrato de uma fonte de oportunidades. Hoje existe a lista da Caixa;
 * leiloeiros, diários oficiais e a SPU entram implementando este contrato.
 */
export interface FonteOportunidade {
  id: string;
  nome: string;
  descricao: string;
  /** Interpreta o arquivo recebido. Não acessa rede nem banco. */
  interpretar(conteudo: Uint8Array, arquivo: string): LeituraFonte;
}

export const STATUS_ANALISE = ["nova", "em_analise", "descartada", "proposta", "arrematada"] as const;
export type StatusAnalise = (typeof STATUS_ANALISE)[number];

export const SITUACOES_CHECKLIST = ["pendente", "ok", "atencao", "nao_se_aplica"] as const;
export type SituacaoChecklist = (typeof SITUACOES_CHECKLIST)[number];

export interface ItemChecklist {
  id: string;
  rotulo: string;
  situacao: SituacaoChecklist;
  responsavel: string | null;
  anotacao: string;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

export interface Anotacao {
  em: string;
  autor: string;
  texto: string;
}

export interface AnaliseHumana {
  status: StatusAnalise;
  responsavel: string | null;
  checklist: ItemChecklist[];
  anotacoes: Anotacao[];
  motivoDescarte: string | null;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

export type CampoHistorico = "preco" | "valorAvaliacao" | "modalidade" | "financiamento" | "situacao";

export interface MudancaHistorico {
  em: string;
  loteId: string;
  campo: CampoHistorico;
  anterior: string | number | boolean | null;
  novo: string | number | boolean | null;
}

export type SituacaoLista = "na_lista" | "saiu_da_lista";

export interface Oportunidade extends Omit<ItemFonte, "linha"> {
  id: string;
  fonte: string;
  situacaoLista: SituacaoLista;
  primeiraVezEm: string;
  ultimaVezEm: string;
  saiuEm: string | null;
  loteOrigemId: string;
  ultimoLoteId: string;
  historico: MudancaHistorico[];
  analise: AnaliseHumana;
}

export interface LoteImportacao {
  id: string;
  fonte: string;
  arquivo: string;
  /** SHA-256 do conteúdo: mostra quando o mesmo arquivo foi importado de novo. */
  hash: string;
  repetido: boolean;
  importadoEm: string;
  importadoPor: string;
  dataGeracao: string | null;
  escopoUfs: string[];
  totalLinhas: number;
  lidos: number;
  novos: number;
  alterados: number;
  inalterados: number;
  sairam: number;
  voltaram: number;
  erros: ErroLinha[];
  /** Quantos erros existiam antes do corte (a lista guarda no máximo 200). */
  totalErros: number;
  situacao: "concluido" | "concluido_com_erros" | "falhou";
  falhaGeral: string | null;
}

export interface Criterio {
  id: string;
  usuarioId: string;
  nome: string;
  ufs: string[];
  cidades: string[];
  tipos: string[];
  modalidades: string[];
  precoMin: number | null;
  precoMax: number | null;
  descontoMin: number | null;
  criadoEm: string;
  /** Itens que entraram na lista depois deste momento contam como alerta. */
  vistoEm: string;
}

export interface EventoAuditoria {
  id: string;
  em: string;
  ator: string;
  oportunidadeId: string | null;
  acao: string;
  detalhe: string;
}
