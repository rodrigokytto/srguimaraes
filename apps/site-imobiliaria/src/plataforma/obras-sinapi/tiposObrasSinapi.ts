export interface AnexoObra {
  id: string;
  nome: string;
  tipo: "art_crea" | "rdo_diario" | "boletim_medicao" | "foto_canteiro" | "alvara";
  tamanhoKb: number;
  dataUpload: string;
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
