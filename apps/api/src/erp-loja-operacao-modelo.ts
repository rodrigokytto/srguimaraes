// Contrato browser-safe de cadastro: dinheiro em centavos; null significa tarifa não configurada.
export type StatusOperacaoLoja = "rascunho" | "ativo" | "pausado";
export interface DadosCupomLoja {
  codigo: string;
  titulo: string;
  descricao: string;
  tipoDesconto: "porcentagem" | "valor_fixo" | "frete_gratis" | "brinde_servico";
  valorDesconto: number;
  status: StatusOperacaoLoja;
  regras: {
    valorMinimoPedidoCentavos: number;
    valorMaximoDescontoCentavos: number | null;
    limiteUsoGlobal: number;
    limitePorCpf: number;
    apenasPrimeiraCompra: boolean;
    bairrosPermitidos: string[];
    categoriasPermitidas: string[];
    dataInicioIso: string;
    dataFimIso: string;
  };
  canaisDivulgacao: ("loja_resolve" | "balcao_pdv" | "whatsapp_waha" | "meta_ads" | "panfleto_qr")[];
  copyWhatsappSugerida: string;
}
export interface MetadadosOperacaoLoja {
  id: string;
  tenantId: string;
  empresaId: string;
  versao: number;
  criadoEmIso: string;
  atualizadoEmIso: string;
  excluidoEmIso: string | null;
  duplicadoDe: string | null;
}
export interface CupomLoja extends DadosCupomLoja, MetadadosOperacaoLoja {
  usosAtuais: number;
  totalEconomizadoCentavos: number;
  totalVendasGeradasCentavos: number;
}
export type RegiaoLogisticaLoja = "central" | "norte" | "sul" | "leste" | "oeste" | "rural" | "personalizada";
export interface DadosFreteLoja {
  codigo: string;
  nome: string;
  municipio: string;
  uf: "MT";
  codigoIbge: "5107958";
  regiao: RegiaoLogisticaLoja;
  bairros: string[];
  localidades: string[];
  faixasCep: { inicio: string; fim: string }[];
  descricaoCobertura: string;
  modalidade: "entrega_material" | "deslocamento_tecnico" | "ambos";
  tipoCalculo: "fixo" | "por_km" | "fixo_mais_km" | "sob_consulta";
  valorFixoCentavos: number | null;
  valorKmCentavos: number | null;
  distanciaMinKm: number;
  distanciaMaxKm: number | null;
  kmInclusos: number;
  cobrarRetorno: boolean;
  pedidoMinimoCentavos: number;
  freteGratisAcimaCentavos: number | null;
  pesoMaxKg: number | null;
  prazoMinHoras: number | null;
  prazoMaxHoras: number | null;
  diasAtendimento: number[]; // 0 domingo .. 6 sábado
  janelaAtendimento: string;
  veiculo: string;
  prioridade: number;
  inicioVigencia: string | null;
  fimVigencia: string | null;
  status: StatusOperacaoLoja;
  fonteReferencia: string;
  coberturaConferida: boolean;
  observacoes: string;
}
export interface FreteLoja extends DadosFreteLoja, MetadadosOperacaoLoja {}
export interface ContextoOperacaoLoja {
  empresaId: string;
  empresaNome: string;
  podeEditar: boolean;
  modo: "postgres" | "memoria";
}
export interface RespostaCuponsLoja extends ContextoOperacaoLoja {
  cupons: CupomLoja[];
}
export interface RespostaFretesLoja extends ContextoOperacaoLoja {
  fretes: FreteLoja[];
}
export interface ResultadoSimulacaoCupomLoja {
  valido: boolean;
  motivoRecusa?: string;
  valorDescontoCentavos: number;
  valorFinalCentavos: number;
  descontoFreteCentavos: number;
  tipoDesconto?: DadosCupomLoja["tipoDesconto"];
  cupom?: Pick<CupomLoja, "id" | "codigo" | "titulo" | "tipoDesconto" | "valorDesconto" | "regras" | "versao">;
  simulacao: true;
}
export function novoCupomLoja(): DadosCupomLoja {
  const agora = new Date();
  return {
    codigo: "",
    titulo: "",
    descricao: "",
    tipoDesconto: "porcentagem",
    valorDesconto: 0,
    status: "rascunho",
    regras: {
      valorMinimoPedidoCentavos: 0,
      valorMaximoDescontoCentavos: null,
      limiteUsoGlobal: 0,
      limitePorCpf: 0,
      apenasPrimeiraCompra: false,
      bairrosPermitidos: [],
      categoriasPermitidas: [],
      dataInicioIso: agora.toISOString(),
      dataFimIso: new Date(agora.getTime() + 30 * 86400000).toISOString(),
    },
    canaisDivulgacao: ["loja_resolve"],
    copyWhatsappSugerida: "",
  };
}
export function novoFreteLoja(): DadosFreteLoja {
  return {
    codigo: "",
    nome: "",
    municipio: "Tangará da Serra",
    uf: "MT",
    codigoIbge: "5107958",
    regiao: "personalizada",
    bairros: [],
    localidades: [],
    faixasCep: [],
    descricaoCobertura: "",
    modalidade: "ambos",
    tipoCalculo: "sob_consulta",
    valorFixoCentavos: null,
    valorKmCentavos: null,
    distanciaMinKm: 0,
    distanciaMaxKm: null,
    kmInclusos: 0,
    cobrarRetorno: false,
    pedidoMinimoCentavos: 0,
    freteGratisAcimaCentavos: null,
    pesoMaxKg: null,
    prazoMinHoras: null,
    prazoMaxHoras: null,
    diasAtendimento: [1, 2, 3, 4, 5],
    janelaAtendimento: "",
    veiculo: "",
    prioridade: 0,
    inicioVigencia: null,
    fimVigencia: null,
    status: "rascunho",
    fonteReferencia: "",
    coberturaConferida: false,
    observacoes: "",
  };
}
