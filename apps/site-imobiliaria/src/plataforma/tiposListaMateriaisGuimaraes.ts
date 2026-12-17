// Tipos compartilhados da lista de materiais (sem dependências: evita ciclo entre painel e dados).
export interface ItemListaMateriais {
  id: string;
  listaId: string;
  etapaId: string;
  etapaNome: string;
  codigo: string;
  codigoSinapi?: string;
  descricao: string;
  categoria: string;
  unidade: string;
  especificacaoTecnica?: string;
  quantidadePrevista: number;
  perdaTecnicaPct: number;
  quantidadeTotalComPerda: number;
  precoUnitarioReferenciaCentavos: number;
  totalPrevistoCentavos: number;
  quantidadeRequisitada: number;
  quantidadeComprada: number;
  quantidadeEntregue: number;
  quantidadeConsumida: number;
  saldoAComprar: number;
  classeCurvaAbc: "A" | "B" | "C";
  marcaSugerida?: string;
  prioridade: "baixa" | "normal" | "alta" | "critica_caminho_critico";
  statusItem: "pendente" | "requisicao_criada" | "em_cotacao" | "comprado" | "entregue_parcial" | "entregue_total";
  requisicaoId?: string;
  pedidoId?: string;
}

export interface ListaMateriaisObra {
  id: string;
  tenantId: string;
  empresaId: string;
  obraId: string;
  obraNome: string;
  ufObra: string;
  cidadeObra: string;
  tipologia:
    | "casa_padrao_economico"
    | "casa_padrao_medio"
    | "residencia_alto_padrao"
    | "edificio_residencial"
    | "galpao_comercial"
    | "reforma_personalizada";
  areaConstruidaM2: number;
  versao: number;
  status: "em_elaboracao" | "aprovada" | "em_execucao" | "concluida";
  criadoEm: string;
  atualizadoEm: string;
  itens: ItemListaMateriais[];
  totais: {
    custoTotalPrevistoCentavos: number;
    totalItens: number;
    totalClasseA: number;
    totalClasseB: number;
    totalClasseC: number;
    totalValorClasseACentavos: number;
    totalValorClasseBCentavos: number;
    totalValorClasseCCentavos: number;
    percentualComprado: number;
    percentualEntregue: number;
  };
  observacoes?: string;
}
