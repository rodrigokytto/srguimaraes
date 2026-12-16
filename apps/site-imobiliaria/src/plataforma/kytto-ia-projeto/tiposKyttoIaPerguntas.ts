export interface OpcaoPrecoItem {
  id: string;
  marca: string;
  modelo: string;
  padrao: "economico" | "padrao" | "premium" | "comercial" | string;
  precoUnitarioCentavos: number;
  fornecedorId: string;
  fornecedorNome: string;
  localidadeFornecedor: string;
  cnpjFornecedor: string;
  prazoEntregaDias: number;
  freteUnitarioCentavos?: number;
  tipoFrete: "CIF" | "FOB";
  transportadoraOuModal: string;
  especificacaoTecnica?: string;
  garantiaMeses?: number;
  conformidadeAbnt?: string;
  vantagemCompetitiva?: string;
}

export type OpcaoMarca = OpcaoPrecoItem;

export interface OpcaoRespostaIa {
  id: string;
  rotulo: string;
  marcaPrincipal?: string;
  descricaoDetalhada: string;
  impactoCentavos: number; // Positivo (acréscimo) ou negativo (economia)
  impactoTexto: string;
  padrao: "economico" | "padrao" | "premium" | "comercial" | string;
  modificaItens?: {
    etapaFiltro?: string;
    marcaAlvo?: string;
    padraoAlvo?: "economico" | "padrao" | "premium";
    removerSeSemLaje?: boolean;
    adicionarSeComLaje?: boolean;
  };
}

export interface PerguntaKyttoIa {
  id: string;
  categoria:
    | "ESTRUTURAL_LAJE"
    | "INSTALACOES_HIDRAULICAS"
    | "INSTALACOES_ELETRICAS"
    | "LOUCAS_METAIS"
    | "PISOS_PORCELANATOS"
    | "PINTURA_FACHADA"
    | "OUTRO";
  faseNome: string;
  titulo: string;
  perguntaTexto: string;
  justificativaIa: string;
  opcoes: OpcaoRespostaIa[];
  opcaoSelecionadaId?: string;
  respostaPersonalizada?: string;
  respondida: boolean;
  dataResposta?: string;
}

export interface SugestaoInovacaoLuxo {
  id: string;
  titulo: string;
  categoria:
    | "AUTOMACAO_IOT"
    | "ENERGIA_SUSTENTAVEL"
    | "ESQUADRIAS_ACUSTICA"
    | "ACABAMENTO_NOBRE"
    | "BANHEIRO_SPA"
    | "SEGURANCA_SMART";
  etapaChave: string;
  etapaNome: string;
  descricao: string;
  beneficioValorizacao?: string;
  valorizacaoEstimada?: string;
  totalCentavos?: number;
  porQueValeAPena: string;
  materiaisCentavos: number;
  servicosCentavos: number;
  freteEstimadoCentavos: number;
  marcasSugeridas: string[];
  adicionada?: boolean;
  rejeitada?: boolean;
}

export interface ResumoFaseObra {
  etapa: string;
  etapaNome: string;
  numeroFase: number;
  totalMateriaisCentavos: number;
  totalServicosCentavos: number;
  totalFretesCentavos: number;
  totalFaseCentavos: number;
  percentualObra: number;
  quantidadeMateriais: number;
  quantidadeServicos: number;
  marcasPresentes: string[];
}
