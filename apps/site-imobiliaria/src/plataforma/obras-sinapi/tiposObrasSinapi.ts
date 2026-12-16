export interface AnexoObra {
  id: string;
  nome: string;
  tipo: "art_crea" | "rdo_diario" | "boletim_medicao" | "foto_canteiro" | "alvara" | "comprovante_baixa";
  tamanhoKb: number;
  dataUpload: string;
  url?: string;
  categoriaEvidencia?:
    | "foto_canteiro"
    | "laudo_fck"
    | "nota_fiscal"
    | "comprovante_baixa"
    | "art_projeto"
    | "laudo_pericial"
    | "rdo_diario"
    | "ensaio_tecnologico";
  previewUrl?: string;
  geolocalizacao?: string;
  descricao?: string;
}

export interface EtapaObra {
  nome: string;
  pesoPct: number;
  previstoPct: number;
  realizadoPct: number;
  status: "concluido" | "em_andamento" | "pendente";
  custoOrcado?: number;
  custoRealizado?: number;
  duracaoDias?: number;
  dataInicio?: string;
  dataFim?: string;
}

export interface InsumoAnaliticoComposicao {
  id: string;
  tipo: "material" | "mao_de_obra" | "equipamento";
  codigoSinapi: string;
  descricao: string;
  unidade: string;
  coeficienteConsumo: number;
  quantidadeCalculada: number;
  precoUnitario: number;
  custoTotal: number;
  curvaAbc: "A" | "B" | "C";
  fornecedorSugerido?: string;
}

export interface ServicoTecnicoObra {
  id: string;
  obraId: string;
  etapaNome: string;
  itemEap: string; // Ex: "1.1", "1.2", "2.1"
  codigoSinapi: string; // Ex: "SINAPI 97084"
  descricao: string;
  unidade: string; // "m²", "m³", "kg", "un", "m", "vb", "cj", "h"
  quantidade: number;
  custoUnitario: number;
  custoTotal: number;
  produtividadeDiaria: number; // Qtd executada por dia por equipe padrão
  equipePadrao: string; // Ex: "1 Pedreiro + 2 Serventes"
  equipeQtdOperarios: number;
  duracaoDias: number; // Prazo em dias úteis calculado por IA
  dataInicio: string; // "DD/MM/AAAA"
  dataFim: string; // "DD/MM/AAAA"
  predecessoras: string[]; // IDs ou itens EAP dos serviços predecessores
  caminhoCritico: boolean; // Se está no Caminho Crítico (CPM)
  folgaDias: number; // Folga livre em dias úteis
  realizadoPct: number; // 0 a 100
  custoRealizado: number;
  status: "concluido" | "em_andamento" | "pendente" | "atrasado";
  parecerIa?: string; // Diagnóstico e notas de cálculo da IA
  curvaAbc?: "A" | "B" | "C";
  insumosAnaliticos?: InsumoAnaliticoComposicao[];
}

export interface IaCronogramaInfo {
  totalDiasUteis: number;
  totalHorasHomem: number;
  dataInicioProjeto: string;
  dataTerminoCalculada: string;
  caminhoCriticoIds: string[];
  produtividadeMediaDiaria: string;
  gargalosIdentificados: string[];
  alertasRiscosClimaticos: string[];
  recomendacoesOtimizacao: string[];
  dataCalculo: string;
}

export interface RiscoCronogramaIa {
  id: string;
  categoria: "clima" | "suprimentos" | "trabalhista" | "execucao" | "projeto";
  titulo: string;
  descricao: string;
  probabilidadePct: number;
  impactoDias: number;
  impactoFinanceiroReais: number;
  severidade: "critico" | "alto" | "moderado" | "baixo";
  acaoMitigadoraIa: string;
  responsavel: string;
  status: "ativo" | "mitigado" | "monitorando";
}

export interface CenarioSimulacaoCronograma {
  id: string;
  nome: string;
  descricao: string;
  tipo: "base" | "acelerado" | "chuvas_severas";
  variacaoPrazoDias: number;
  variacaoCustoReais: number;
  dataTerminoProjetada: string;
  idpProjetado: number;
  idcProjetado: number;
  recomendacoesIa: string[];
}

export interface PeriodoFisicoFinanceiro {
  mesAno: string;
  numeroMes: number;
  previstoMesPct: number;
  previstoAcumPct: number;
  realizadoMesPct: number;
  realizadoAcumPct: number;
  valorPrevistoMes: number;
  valorPrevistoAcum: number;
  valorRealizadoMes: number;
  valorRealizadoAcum: number;
  saldoMes: number;
}

export interface ObraConstrucao {
  id: string;
  nome: string;
  localizacao: string;
  bairro: string;
  tipo:
    | "Residencial Alto Padrão"
    | "Sobrado Moderno"
    | "Comercial / Loja"
    | "Condomínio Fechado"
    | "Galpão Industrial / Logístico"
    | "Clínica & Saúde"
    | "Reforma & Retrofit";
  areaM2: number;
  engenheiroResponsavel: string;
  creaRt: string;
  artNumero: string;
  dataInicio: string;
  previsaoTermino: string;
  percentualConcluido: number;
  percentualPrevisto: number;
  custoOrcadoSinapi: number;
  custoRealizado: number;
  status: "No Prazo" | "Atenção" | "Fase Final" | "Medição Aprovada" | "Habite-se Concluído";
  etapas: EtapaObra[];
  servicosTecnicos?: ServicoTecnicoObra[];
  duracaoEstimadaIaDias?: number;
  iaCronogramaInfo?: IaCronogramaInfo;
  riscosCronograma?: RiscoCronogramaIa[];
  cenariosSimulacao?: CenarioSimulacaoCronograma[];
  anexos?: AnexoObra[];
  itensEap10Niveis?: ItemEapNivel10[];
  medicoesCanteiro?: MedicaoCanteiro[];
  titulosContasPagar?: TituloContasPagarObra[];
  titulosContasReceber?: TituloContasReceberObra[];
}

export interface MedicaoObraItem {
  id: string;
  obraId: string;
  numero: string;
  dataMedicao: string;
  etapaReferencia: string;
  percentualAvanco: number;
  valorBruto: number;
  retencaoCaucaoPct: number;
  retencaoCaucaoValor: number;
  retencaoInssPct: number;
  retencaoInssValor: number;
  retencaoIssPct: number;
  retencaoIssValor: number;
  valorLiquidoLiberado: number;
  status: "paga" | "aprovada" | "em_analise";
  observacoes: string;
}

export interface RdoObraItem {
  id: string;
  obraId: string;
  data: string;
  climaManha: "ensolarado" | "nublado" | "chuva_fraca" | "chuva_forte";
  climaTarde: "ensolarado" | "nublado" | "chuva_fraca" | "chuva_forte";
  praticabilidade: "praticavel" | "impraticavel";
  temperaturaGraus: number;
  efetivoTotal: number;
  detalheEfetivo: string;
  equipamentosAtivos: string;
  ddsRealizado: boolean;
  temaDds: string;
  acidentes: number;
  atividadesDia: string;
  fotosQtd: number;
}

export interface ResultadoConcretoUsina {
  protocoloBoletim: string;
  especificacao: {
    fckRequerido: string;
    volumeTotalM3: number;
    tipoLancamento: string;
    slumpTestPrevisto: string;
  };
  consumoTotalMateriais: {
    cimentoCpIiKg: number;
    sacosCimento50kg: number;
    areiaM3: number;
    britaM3: number;
  };
  logisticaBetoneiras: {
    viagensNecessarias: number;
    intervaloRecomendadoDescargaMin: number;
  };
  orcamentoSinapiMt: {
    precoUnitarioM3: number;
    custoTotalEstimadoReais: number;
  };
}

export interface LinhaImportacaoPlanilha {
  itemEap?: string;
  codigoSinapi?: string;
  descricao: string;
  unidade?: string;
  quantidade?: number;
  custoUnitario?: number;
  custoTotal?: number;
  etapaNome?: string;
  produtividadeDiaria?: number;
  equipePadrao?: string;
  duracaoDias?: number;
  predecessoras?: string[];
}

export interface RequisicaoGeracaoIa {
  promptDescricao: string;
  areaM2: number;
  tipoObra: ObraConstrucao["tipo"];
  padraoAcabamento: "Normal" | "Alto Padrão" | "Luxo";
  tamanhoEquipe: "enxuta" | "media" | "reforcada";
  dataInicioDesejada: string;
}

export interface ItemEapNivel10 {
  id: string;
  nivel: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  codigo: string;
  titulo: string;
  descricao: string;
  categoriaTipo:
    | "empreendimento"
    | "macro_fase"
    | "sub_fase"
    | "especialidade"
    | "pacote"
    | "sinapi"
    | "etapa_executiva"
    | "insumo"
    | "controle_qualidade"
    | "contas_a_pagar";
  unidade?: string;
  quantidade?: number;
  precoUnitario?: number;
  precoTotal?: number;
  subtotal?: number;
  tipoTotalizador?: "total_geral" | "subtotal_macro" | "subtotal_n2" | "subtotal_n3" | "item_analitico";
  qtdSubitens?: number;
  pesoPercentual?: number;
  caminhoCritico?: boolean;
  status: "concluido" | "em_andamento" | "pendente" | "atrasado";
  avancoPct: number;
  parentId?: string;
  detalhesExtras?: {
    normaAbnt?: string;
    equipePadrao?: string;
    horasHomem?: number;
    fornecedorHomologadoMt?: string;
    curvaAbc?: "A" | "B" | "C";
    laudoTecnico?: string;
    ensaioFck?: string;
    ordemCompra?: string;
    notaFiscal?: string;
    statusFinanceiro?: "pendente" | "pago_baixado";
    chaveLancamentoContasPagar?: string;
    autenticacaoBancaria?: string;
    dataBaixaContasPagar?: string;
  };
}

export interface MedicaoCanteiro {
  id: string;
  obraId: string;
  numeroBoletim: string;
  servicoId: string;
  servicoDescricao: string;
  dataMedicao: string;
  engenheiroFiscal: string;
  creaFiscal: string;
  quantidadeMedidaPeriodo: number;
  quantidadeAcumulada: number;
  unidade: string;
  precoUnitario: number;
  valorBrutoMedicao: number;
  percentualAvancoPeriodo: number;
  percentualAvancoAcumulado: number;
  retencaoInssValor: number;
  retencaoIssValor: number;
  retencaoGarantiaValor: number;
  valorLiquidoLiberado: number;
  status: "pendente_pagamento" | "paga_baixada";
  dataPagamento?: string;
  meioPagamento?: string;
  contaBancariaDebitada?: string;
  autenticacaoBancaria?: string;
  evidencias: AnexoObra[];
  observacoes: string;
  lancamentoContasPagarId?: string;
  tipoVinculo?: "fase" | "tarefa" | "centro_custo";
  faseMacroId?: string;
  faseMacroNome?: string;
  tarefaNome?: string;
  centroCustoGeral?: string;
  avancoAnteriorPct?: number;
  novoAvancoFasePct?: number;
  favorecidoNome?: string;
  favorecidoCnpj?: string;
  chavePixOuBanco?: string;
  aliquotaInssPct?: number;
  aliquotaIssPct?: number;
  aliquotaCaucaoPct?: number;
}

export interface ComprovanteAnexo {
  id: string;
  nome: string;
  tamanhoKb: number;
  dataUpload: string;
  tipoMime?: string;
  urlPreview?: string;
  categoria: "comprovante_pix" | "comprovante_ted" | "comprovante_boleto" | "nota_fiscal" | "recibo" | "laudo" | "foto";
}

export interface TituloContasPagarObra {
  id: string;
  obraId: string;
  medicaoId?: string;
  servicoEapId?: string;
  tipoVinculo?: "fase" | "tarefa" | "outro";
  faseMacroId?: string;
  faseMacroNome?: string;
  tarefaNome?: string;
  centroCustoGeral?: string;
  naturezaInsumo?: "material" | "mao_de_obra" | "equipamento" | "subempreiteiro" | "taxa_licenca" | "despesa_indireta";
  numeroDocumento: string;
  favorecido: string;
  documentoFavorecido: string;
  descricao: string;
  categoria: string;
  valorBruto: number;
  retencoes: number;
  valorLiquido: number;
  vencimento: string;
  dataPagamento?: string;
  formaPagamento?: "pix" | "ted" | "boleto" | "cartao" | "debito";
  chavePix?: string;
  contaOrigem?: string;
  status: "pendente" | "pago";
  baixadoEmContasAPagar: boolean;
  autenticacaoBancaria?: string;
  comprovanteUrl?: string;
  comprovanteNome?: string;
  comprovantes?: ComprovanteAnexo[];
  /** Integração com o razão do ERP (Contas a Pagar/Receber): assinatura enviada e data do último sync. */
  sincronizadoAssinatura?: string;
  sincronizadoEm?: string;
  sincronizacaoErro?: string;
  /** Lançado/cancelado direto no razão do ERP. */
  canceladoNoRazon?: boolean;
  /** Título lançado direto no ERP (centro de custo do projeto): espelho somente leitura no painel. */
  origemErp?: boolean;
  /** Baixa aplicada automaticamente a partir do razão do ERP. */
  origemBaixaRazao?: boolean;
}

export interface TituloContasReceberObra {
  id: string;
  obraId: string;
  medicaoId?: string;
  servicoEapId?: string;
  tipoVinculo?: "fase" | "tarefa" | "outro";
  faseMacroId?: string;
  faseMacroNome?: string;
  tarefaNome?: string;
  centroCustoGeral?: string;
  naturezaInsumo?: "material" | "mao_de_obra" | "equipamento" | "subempreiteiro" | "taxa_licenca" | "despesa_indireta";
  numeroDocumento: string;
  clienteSacado: string;
  documentoCliente: string;
  descricao: string;
  origemRecurso: "medicao_cliente" | "aporte_investidor" | "financiamento_bancario" | "sinal_entrada" | "aditivo";
  valorBruto: number;
  deducoesTaxas: number;
  valorLiquido: number;
  vencimento: string;
  dataRecebimento?: string;
  formaRecebimento?: "pix" | "ted" | "boleto" | "deposito";
  contaDestino?: string;
  status: "pendente" | "recebido";
  baixadoEmContasAReceber: boolean;
  autenticacaoBancaria?: string;
  comprovanteUrl?: string;
  comprovanteNome?: string;
  comprovantes?: ComprovanteAnexo[];
  /** Integração com o razão do ERP (Contas a Pagar/Receber): assinatura enviada e data do último sync. */
  sincronizadoAssinatura?: string;
  sincronizadoEm?: string;
  sincronizacaoErro?: string;
  /** Lançado/cancelado direto no razão do ERP. */
  canceladoNoRazon?: boolean;
  /** Título lançado direto no ERP (centro de custo do projeto): espelho somente leitura no painel. */
  origemErp?: boolean;
  /** Baixa aplicada automaticamente a partir do razão do ERP. */
  origemBaixaRazao?: boolean;
}
