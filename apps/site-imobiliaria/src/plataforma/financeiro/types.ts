export type TipoLancamento = "receita" | "despesa" | "transferencia";
export type StatusLancamento = "pendente" | "pago" | "cancelado";
export type MeioPagamento = "dinheiro" | "pix" | "credito" | "debito" | "boleto" | "transferencia" | "outro";

export interface AnexoComprovante {
  id: string;
  nome: string;
  tipo: string;
  tamanho: number;
  dataUrl?: string;
  categoria?: "comprovante_pix_ted" | "nota_fiscal" | "boleto" | "contrato" | "outro";
  criadoEm: string;
}

export interface ContaBancaria {
  id: string;
  tenantId?: string;
  nome: string;
  banco: string;
  agencia?: string | null;
  numeroConta?: string | null;
  tipoConta: "corrente" | "poupanca" | "pagamento";
  saldoInicial?: number;
  saldoAtual?: number;
  ativo?: boolean;
}

export interface CentroCusto {
  id: string;
  tenantId?: string;
  codigo?: string | null;
  nome: string;
  descricao?: string | null;
  ativo?: boolean;
}

export interface CategoriaFinanceira {
  id: string;
  tenantId?: string;
  tipo: TipoLancamento;
  nome: string;
  grupoDre:
    | "receita_bruta"
    | "deducoes"
    | "custos_diretos"
    | "despesas_operacionais"
    | "outras_receitas"
    | "outras_despesas"
    | "impostos";
  ativo?: boolean;
}

export interface RateioItem {
  centroCustoId: string;
  centroCustoNome?: string;
  percentual: number;
  valor: number;
}

export interface Lancamento {
  id: string;
  tenantId?: string;
  unidadeId?: string | null;
  contaBancariaId?: string | null;
  tipo: TipoLancamento;
  categoria: string;
  descricao: string;
  valor: number;
  vencimento: string;
  competencia: string;
  dataPagamento?: string | null;
  pagoEm?: string | null;
  status: StatusLancamento;
  meioPagamento?: MeioPagamento | null;
  contraparteNome?: string | null;
  contraparteDocumento?: string | null;
  documentoRef?: string | null;
  origem: string;
  origemId?: string | null;
  observacoes?: string | null;
  numeroParcela?: number | null;
  totalParcelas?: number | null;
  identificadorGrupo?: string | null;
  rateios?: RateioItem[];
  autenticacaoBancaria?: string | null;
  comprovantes?: AnexoComprovante[];
  anexos?: AnexoComprovante[];
  criadoEm?: string;
  atualizadoEm?: string;
}

export interface NovoLancamentoPayload {
  tipo: TipoLancamento;
  categoria: string;
  descricao: string;
  valor: number;
  vencimento: string;
  competencia: string;
  status?: StatusLancamento;
  meioPagamento?: MeioPagamento;
  contaBancariaId?: string;
  contraparteNome?: string;
  contraparteDocumento?: string;
  documentoRef?: string;
  origem?: string;
  observacoes?: string;
  meses?: number;
  parcelarTotal?: boolean;
  rateio?: { centroCustoId: string; percentual: number }[];
}

export interface DreItem {
  categoria: string;
  grupoDre: string;
  total: number;
}

export interface DreResultado {
  periodo: { inicio: string; fim: string };
  faturamentoBruto: number;
  deducoes: number;
  receitaLiquida: number;
  custosDiretos: number;
  lucroBruto: number;
  margemBrutaPct: number;
  despesasOperacionais: number;
  ebitda: number;
  margemEbitdaPct: number;
  resultadoFinanceiro: number;
  outrasReceitasDespesas: number;
  lucroLiquido: number;
  margemLiquidaPct: number;
  detalhes: DreItem[];
}

export interface FluxoCaixaItem {
  mes: string;
  receitas: number;
  despesas: number;
  saldo: number;
}

export interface LinhaExtrato {
  id: string;
  extratoId: string;
  fitid: string;
  dataTransacao: string;
  valor: number;
  tipoTransacao: "CREDIT" | "DEBIT";
  descricaoOfx: string;
  statusConciliacao: "pendente" | "conciliado" | "ignorado";
  lancamentoId?: string | null;
  scoreConfianca?: number | null;
  sugestaoLancamentoId?: string | null;
  sugestaoDescricao?: string | null;
  /** Por que o servidor sugeriu o título (nosso número, valor, data). */
  motivoSugestao?: string | null;
  origemArquivo?: "ofx" | "cnab240" | "cnab400";
  nossoNumero?: string | null;
}

export interface TransacaoTef {
  id: string;
  dataHora: string;
  nsu: string;
  autorizacao: string;
  adquirente: "infinitepay" | "stone" | "pagbank" | "cielo" | string;
  bandeira: string;
  modalidade: "debito" | "credito_vista" | "credito_parcelado" | "pix";
  parcelas: number;
  valorBruto: number;
  taxaMdrPct: number;
  tarifaFixa: number;
  valorMdr: number;
  valorLiquido: number;
  previsaoRepasse: string;
  status: "autorizada" | "liquidada" | "cancelada";
}

export interface TerminalTef {
  id: string;
  nome: string;
  adquirente: string;
  modelo: string;
  serialNumber?: string | null;
  ipPorta?: string | null;
  ativo: boolean;
}

export interface MaloteTesouraria {
  id: string;
  numeroMalote: string;
  numeroLacre: string;
  empresaTransporte: string;
  valorCedulas: number;
  valorMoedas: number;
  valorTotal: number;
  responsavelTesouraria: string;
  dataRecolhimento: string;
  status: "ABERTO" | "CONFERIDO" | "AGUARDANDO_COLETA" | "COLETADO";
}

export interface ResumoFinanceiro {
  receitasMes: number;
  despesasMes: number;
  saldoRealizadoMes: number;
  aPagarPendente: number;
  aReceberPendente: number;
  saldoProjetadoMes: number;
  totalLancamentos: number;
  contasAtivas: number;
}

export interface EmpresaGrupo {
  id: string;
  codigo: string;
  nome: string;
  razaoSocial: string;
  cnpj: string;
  inscricaoEstadual?: string;
  inscricaoMunicipal?: string;
  municipio: string;
  uf: string;
  tipo: "matriz" | "filial" | "controlada";
  cor: string;
  saldoTotal: number;
  receitaMes: number;
  despesaMes: number;
  ebitda: number;
}

export interface RetencaoFiscalItem {
  id: string;
  tituloId: string;
  descricao: string;
  contraparte: string;
  cnpjContraparte: string;
  valorBruto: number;
  aliquotaIss: number;
  valorIss: number;
  aliquotaIrrf: number;
  valorIrrf: number;
  aliquotaCsrf: number; // 4.65% (PIS/COFINS/CSLL)
  valorCsrf: number;
  aliquotaInss: number;
  valorInss: number;
  cnoObra?: string;
  totalRetencoes: number;
  valorLiquido: number;
  statusGuia: "pendente" | "gerada" | "recolhida";
  vencimentoGuia: string;
  tipoGuia: "DARF" | "DAM_TANGARA" | "DCTFWEB" | "DAE_MT";
}

export interface RegraAutomacaoFinanceira {
  id: string;
  nome: string;
  tipo: "liquidacao_automatica_pagar" | "regua_cobranca_receber" | "geracao_recorrencia" | "conciliacao_ofx";
  descricao: string;
  ativo: boolean;
  criterio: string;
  acao: string;
  titulosAfetadosHoje: number;
}
