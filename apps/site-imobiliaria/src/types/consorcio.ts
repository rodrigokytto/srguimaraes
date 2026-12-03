export type CategoriaConsorcio = "imobiliario" | "veiculo_leve" | "pesados_agro" | "servicos" | "carta_contemplada";

export type ModalidadeParcela = "integral" | "reduzida_70" | "reduzida_50";

export type AdministradoraConsorcio =
  | "porto_seguro"
  | "caixa_consorcios"
  | "rodobens"
  | "embracon"
  | "santander"
  | "itau"
  | "bb_consorcios"
  | "bradesco"
  | "ademicon"
  | "magalu"
  | "yamaha"
  | "randon"
  | "sicredi"
  | "sicoob"
  | "canopus"
  | "unifisa"
  | "ancora"
  | "john_deere"
  | "cnh_industrial"
  | "scania"
  | "volvo"
  | "mercedes_benz"
  | "disal"
  | "volkswagen"
  | "chevrolet"
  | "honda";

export type TipoInstituicaoConsorcio =
  | "banco_multiplo"
  | "especialista_independente"
  | "cooperativa_credito"
  | "montadora_fabricante";

export type StatusIntegracaoApi = "ativo_online" | "homologado" | "em_testes" | "planejado";

export interface RecursosIntegracaoApi {
  catalogoGrupos: boolean;
  propostaDigital: boolean;
  protocoloLance: boolean;
  webhookContemplacao: boolean;
  extratoFinanceiro: boolean;
  faturamentoDigital: boolean;
}

export interface RegraAdministradora {
  id: AdministradoraConsorcio;
  nome: string;
  codigoBacen?: string;
  cnpj?: string;
  tipoInstituicao?: TipoInstituicaoConsorcio;
  logoUrl?: string;
  taxaAdmMediaPct: number;
  fundoReservaPct: number;
  seguroVidaMensalPct: number;
  permiteLanceEmbutido: boolean;
  maxLanceEmbutidoPct: number;
  prazosDisponiveis: number[];
  categoriasAtendidas: CategoriaConsorcio[];
  reajusteIndice?: string;
  corteLanceAssembleia?: string;
  statusIntegracao?: StatusIntegracaoApi;
  protocoloIntegracao?: string;
  latenciaMediaMs?: number;
  recursosIntegracao?: RecursosIntegracaoApi;
  endpointBaseUrl?: string;
}

export interface LogTransmissaoApi {
  id: string;
  administradoraId: AdministradoraConsorcio;
  administradoraNome: string;
  tipoEvento:
    | "catalogo_grupos"
    | "envio_proposta"
    | "oferta_lance"
    | "webhook_assembleia"
    | "consulta_extrato"
    | "ping_saude";
  metodo: "GET" | "POST" | "PUT";
  endpoint: string;
  statusHttp: number;
  /** Medida em volta de uma chamada real; null quando nenhuma chamada foi feita. */
  latenciaMs: number | null;
  timestamp: string;
  sucesso: boolean;
  detalhePayload: string;
}

export interface TesteConexaoResultado {
  administradoraId: AdministradoraConsorcio;
  administradoraNome: string;
  status: "sucesso" | "erro" | "alerta" | "nao_configurado";
  statusHttp: number;
  /** Medida em volta de uma chamada real; null quando nenhuma chamada foi feita. */
  latenciaMs: number | null;
  endpointTestado: string;
  timestamp: string;
  mensagem: string;
  detalhesJson?: Record<string, unknown>;
}

export interface SimulacaoEntrada {
  categoria: CategoriaConsorcio;
  valorCredito: number;
  prazoMeses: number;
  modalidadeParcela?: ModalidadeParcela;
  administradoraSugerida?: AdministradoraConsorcio;
}

export interface SimulacaoResultado {
  valorCredito: number;
  prazoMeses: number;
  categoria: CategoriaConsorcio;
  taxaAdmTotalPct: number;
  fundoReservaPct: number;
  taxaAdmMensalPct: number;
  parcelaIntegralMensal: number;
  parcelaReduzidaMensal?: number;
  custoTotalConsorcio: number;
  comparativoFinanciamento: {
    taxaJurosAnualEstimadaPct: number;
    parcelaInicialFinanciamento: number;
    parcelaFinalFinanciamento: number;
    custoTotalFinanciamento: number;
    economiaConsorcioValor: number;
    economiaConsorcioPercentual: number;
  };
  lanceEmbutidoMaximo: {
    permite: boolean;
    percentualMaximo: number;
    valorMaximoLance: number;
    creditoLiquidoRecebido: number;
  };
}

export type StatusCota =
  | "em_andamento"
  | "contemplada_sorteio"
  | "contemplada_lance"
  | "aguardando_faturamento"
  | "faturada"
  | "quitada"
  | "cancelada";

export interface LanceCota {
  valor: number;
  percentual: number;
  tipo: "livre" | "embutido" | "fgts";
  statusLance: "ofertado" | "vencedor" | "nao_contemplado";
  dataAssembleia?: string;
  observacoes?: string;
}

export interface CotaConsorcio {
  id: string;
  numeroProposta: string;
  grupo: string;
  cota: string;
  versao: string;
  clienteNome: string;
  clienteCpfCnpj: string;
  clienteTelefone: string;
  clienteEmail?: string;
  cidade: string;
  uf: string;
  administradora: AdministradoraConsorcio;
  administradoraNome: string;
  categoria: CategoriaConsorcio;
  descricaoBem: string;
  valorCredito: number;
  valorParcelaIntegral: number;
  valorParcelaAtual: number;
  modalidadeParcela: "integral" | "reduzida_70" | "reduzida_50";
  prazoTotalMeses: number;
  parcelasPagas: number;
  parcelasRestantes: number;
  saldoDevedor: number;
  taxaAdmTotalPct: number;
  fundoReservaPct: number;
  diaVencimento: number;
  status: StatusCota;
  dataAdesao: string;
  dataContemplacao?: string | null;
  lanceOfertado?: LanceCota | null;
  proximaAssembleia?: string;
  consultorResponsavel?: string;
  imovelVinculadoId?: string | null;
  observacoes?: string;
  criadoEm?: string;
  atualizadoEm?: string;
}

export interface CartaContemplada {
  id: string;
  codigo: string;
  categoria: CategoriaConsorcio;
  administradora: AdministradoraConsorcio;
  valorCredito: number;
  valorEntradaAgio: number;
  saldoDevedor: number;
  parcelasRestantes: number;
  valorParcelaMensal: number;
  status: "disponivel" | "reservada" | "vendida";
  destaque: boolean;
  observacoes?: string;
}

export interface LeadConsorcio {
  id: string;
  nome: string;
  telefone: string;
  email?: string;
  cidade: string;
  uf: string;
  categoriaDesejada: CategoriaConsorcio;
  valorCreditoAlvo: number;
  prazoPreferencialMeses: number;
  temValorParaLance: boolean;
  valorLanceEstimado?: number;
  desejaUsarFgts?: boolean;
  etapaFunil:
    | "novo_lead"
    | "simulacao_enviada"
    | "analise_perfil"
    | "proposta_elaborada"
    | "fechamento_aguardando"
    | "cota_ativa"
    | "contemplado";
  criadoEm: string;
  atualizadoEm: string;
  atendenteResponsavel?: string;
}

export interface FiltrosCarteiraConsorcio {
  busca: string;
  status: StatusCota | "todos";
  administradora: AdministradoraConsorcio | "todas";
  categoria: CategoriaConsorcio | "todas";
}

export interface KpisCarteiraConsorcio {
  volumeTotalSobGestao: number;
  volumeContemplado: number;
  totalCotasAtivas: number;
  totalCotasContempladas: number;
  arrecadacaoMensalParcelas: number;
  totalLancesAtivos: number;
}

export interface AssembleiaAdministradora {
  administradoraId: AdministradoraConsorcio;
  administradoraNome: string;
  diaPadraoMes: number;
  proximaData: string;
  horario: string;
  corteLance: string;
  canalTransmissao: string;
  modalidadeApuracao: string;
  portalUrl: string;
  totalCotasCarteira?: number;
}
