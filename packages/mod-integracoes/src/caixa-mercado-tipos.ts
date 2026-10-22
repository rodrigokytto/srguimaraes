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
