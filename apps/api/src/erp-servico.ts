/**
 * Serviço Central do ERP Integrado aos Negócios
 * Portado e adaptado integralmente do Kytto ERP 360 (agro-open):
 * 1. Razão Contábil, Contas a Pagar e Contas a Receber
 * 2. DRE Completa com Análise Vertical e EBITDA
 * 3. Tesouraria, Cofre & Fechamento Diário de Caixa
 * 4. Conciliação Bancária & TEF / Pix Híbrido
 * 5. Supply Chain Hub (RFQ, Cotações Inteligentes & 3-Way Matching)
 * 6. Almoxarifado Central & Estoque de Canteiros de Obras
 * 7. Central de Concreto, Balança 80t & Laboratório NBR 5739
 * 8. Fiscal Completo (NFS-e, NF-e, MDF-e, CT-e, Matriz Tributária, ICMS-ST MT, SPED Bloco K & MD-e)
 * 9. Reforma Tributária (Simulador IBS / CBS)
 * 10. Gestão de Patrimônio, Frotas & Ativos Imobilizados
 * 11. Propostas Comerciais & Ordens de Serviço (OS 360)
 * 12. Mesa de Fechamento Integrada aos Negócios
 */

export type UnidadeNegocio = "todos" | "imobiliaria" | "construtora" | "corban" | "loteamentos";

export interface CentroCusto {
  id: string;
  codigo: string;
  nome: string;
  unidadeNegocio: UnidadeNegocio;
}

export interface LancamentoRateio {
  centroCustoId: string;
  centroCustoNome: string;
  percentual: number;
  valor: number;
}

export interface LancamentoFinanceiro {
  id: string;
  numero: string;
  unidadeNegocio: UnidadeNegocio;
  centroCustoId: string;
  centroCustoNome: string;
  tipo: "receita" | "despesa";
  categoria: string;
  grupoDre: "receita_bruta" | "deducao" | "custo_obra" | "despesa_operacional" | "despesa_administrativa" | "marketing" | "financeiro" | "impostos";
  descricao: string;
  valor: number;
  dataCompetencia: string;
  dataVencimento: string;
  status: "pendente" | "pago" | "cancelado";
  dataPagamento?: string;
  meioPagamento?: "pix" | "ted" | "boleto" | "cartao_credito" | "cartao_debito" | "dinheiro" | "repasse_caixa";
  contraparteNome: string;
  contraparteDocumento?: string;
  documentoNumero?: string;
  origem: "manual" | "venda_imovel" | "aluguel" | "medicao_obra" | "suprimento" | "comissao_corban" | "loteamento" | "ordem_servico";
  origemRef?: string;
  rateio?: LancamentoRateio[];
  observacoes?: string;
}

// ----------------------------------------------------------------------------
// SUPPLY CHAIN & COTAÇÕES RFQ & 3-WAY MATCHING
// ----------------------------------------------------------------------------
export interface CotacaoRfq {
  id: string;
  numero: string;
  material: string;
  obraDestino: string;
  quantidade: number;
  unidade: string;
  dataAbertura: string;
  dataLimite: string;
  status: "aberta" | "em_analise" | "aprovada" | "rejeitada";
  alçadaMinima: "engenharia" | "diretoria";
  propostas: {
    fornecedor: string;
    valorUnitario: number;
    valorTotal: number;
    prazoDias: number;
    frete: "CIF" | "FOB";
    selecionado: boolean;
  }[];
}

export interface Matching3Way {
  id: string;
  numeroPo: string;
  fornecedor: string;
  obraDestino: string;
  valorPo: number;
  chaveNfe: string;
  valorNfe: number;
  conferenciaFisicaRealizada: boolean;
  divergenciaValor: number;
  divergenciaItens: boolean;
  status: "conforme_aprovado" | "divergencia_bloqueada" | "aguardando_conferencia";
  dataConferencia: string;
}

// ----------------------------------------------------------------------------
// BALANÇA RODOVIÁRIA 80T & CONCRETO NBR 5739
// ----------------------------------------------------------------------------
export interface PesagemBalanca {
  id: string;
  ticketNumero: string;
  placa: string;
  veiculoTipo: string;
  motorista: string;
  material: string;
  pesoBrutoKg: number;
  taraKg: number;
  pesoLiquidoKg: number;
  horaEntrada: string;
  horaSaida: string;
  status: "concluida" | "em_pesagem" | "cancelada";
}

export interface CargaBetoneira {
  id: string;
  numeroCarga: string;
  placaCaminhao: string;
  motorista: string;
  obraDestino: string;
  tracoFck: string;
  volumeM3: number;
  slumpCm: number;
  horaCarregamento: string;
  horaLimiteDescarga: string;
  status: "em_transito" | "descarregando" | "concluido";
}

export interface EnsaioRupturaNbr5739 {
  id: string;
  codigoAmostra: string;
  obraDestino: string;
  tracoFckProjetado: number;
  dataMoldagem: string;
  dataRuptura: string;
  idadeDias: 7 | 14 | 28;
  mpaRompido: number;
  conformidade: "aprovado" | "reprovado";
  responsavelLaboratorio: string;
}

// ----------------------------------------------------------------------------
// FECHAMENTO DIÁRIO DE CAIXA & TESOURARIA / COFRE
// ----------------------------------------------------------------------------
export interface FechamentoDiario {
  id: string;
  data: string;
  unidadeNegocio: UnidadeNegocio;
  saldoAbertura: number;
  entradasDinheiro: number;
  entradasPix: number;
  entradasCartao: number;
  entradasBoletos: number;
  saidasDespesas: number;
  sangriasCofre: number;
  saldoContabilCalculado: number;
  saldoFisicoContado: number;
  diferencaQuebra: number;
  status: "fechado_conforme" | "fechado_com_diferenca" | "em_aberto";
  responsavelFechamento: string;
}

export interface ItemCofreCustodia {
  id: string;
  descricao: string;
  tipo: "cedulas" | "cheque_compensar" | "caucao_locacao" | "garantia_contrato";
  valor: number;
  dataEntrada: string;
  contraparte: string;
  responsavel: string;
}

// ----------------------------------------------------------------------------
// FISCAL AVANÇADO: MATRIZ TRIBUTÁRIA, SPED BLOCO K, MD-E, ICMS-ST, REFORMA
// ----------------------------------------------------------------------------
export interface RegraMatrizTributaria {
  id: string;
  ncm: string;
  cfop: string;
  descricao: string;
  csosn: string;
  cstIcms: string;
  aliqIcms: number;
  aliqIss: number;
  aliqPis: number;
  aliqCofins: number;
  icmsStAplicavel: boolean;
  reformaIbsCbsEstimada: number;
}

export interface ItemSpedBlocoK {
  id: string;
  periodo: string;
  codigoItem: string;
  descricao: string;
  tipoItem: "00-Mercadoria" | "01-Materia-Prima" | "04-Produto-Acabado" | "07-Uso-Consumo";
  unidade: string;
  saldoInicial: number;
  entradasMes: number;
  saidasConsumoObras: number;
  perdasInventario: number;
  saldoFinalEstoque: number;
  custoTotalEstoque: number;
}

export interface NotaMdeSefaz {
  id: string;
  chaveAcesso: string;
  numero: string;
  emitenteCnpj: string;
  emitenteNome: string;
  dataEmissao: string;
  valorTotal: number;
  statusManifestacao: "sem_manifestacao" | "ciencia_da_operacao" | "confirmada" | "desconhecida";
  xmlDisponivel: boolean;
}

export interface BoletoCnabPix {
  id: string;
  nossoNumero: string;
  sacadoNome: string;
  sacadoCpfCnpj: string;
  unidadeNegocio: UnidadeNegocio;
  descricao: string;
  valor: number;
  vencimento: string;
  status: "emitido" | "liquidado" | "vencido" | "baixado";
  pixCopiaECola: string;
  codigoBarras: string;
}

export interface ItemSuprimento {
  id: string;
  codigo: string;
  nome: string;
  categoria: string;
  unidade: "UN" | "M" | "M2" | "M3" | "KG" | "SC" | "TON" | "CX";
  custoMedio: number;
  precoReferenciaSinapi: number;
  estoqueMinimo: number;
  saldoGeral: number;
  saldosPorObra: Record<string, number>;
  ncm: string;
  fornecedorPrincipal: string;
}

export interface DocumentoFiscalErp {
  id: string;
  numero: string;
  serie: string;
  modelo: "NFS-e" | "NF-e" | "NFC-e" | "MDF-e" | "CT-e";
  naturezaOperacao: string;
  chaveAcesso?: string;
  emitente: { nome: string; cnpj: string; cidade: string; uf: string };
  destinatario: { nome: string; documento: string; cidade: string; uf: string };
  dataEmissao: string;
  valorTotal: number;
  impostos: { iss: number; icms: number; pis: number; cofins: number; reformaIbsCbs: number };
  status: "autorizada" | "cancelada" | "rejeitada" | "contingencia";
  unidadeNegocio: UnidadeNegocio;
}

export interface AtivoPatrimonio {
  id: string;
  tombamento: string;
  nome: string;
  categoria: "veiculos_pesados" | "maquinas_equipamentos" | "frotas_leves" | "equipamentos_ti" | "imoveis_sede";
  marca: string;
  modelo: string;
  anoFabricacao: number;
  dataAquisicao: string;
  valorAquisicao: number;
  valorResidual: number;
  taxaDepreciacaoAnualPct: number;
  depreciacaoAcumulada: number;
  valorContabilAtual: number;
  status: "ativo_operacional" | "em_manutencao" | "desmobilizado";
  alocacaoAtual: string;
  responsavel: string;
  proximaRevisao: string;
}

export interface PropostaComercialErp {
  id: string;
  numero: string;
  unidadeNegocio: UnidadeNegocio;
  clienteNome: string;
  clienteDocumento: string;
  clienteTelefone: string;
  clienteEmail: string;
  vendedorNome: string;
  dataEmissao: string;
  validadeDias: number;
  status: "rascunho" | "enviada" | "em_negociacao" | "aprovada" | "convertida_venda";
  valorSubtotal: number;
  desconto: number;
  valorTotal: number;
  formaPagamento: string;
  prazoEntrega: string;
  itens: { descricao: string; quantidade: number; valorUnitario: number; subtotal: number }[];
  observacoes?: string;
}

export interface OrdemServicoErp {
  id: string;
  numero: string;
  unidadeNegocio: UnidadeNegocio;
  obraOuImovel: string;
  clienteNome: string;
  tecnicoResponsavel: string;
  prioridade: "baixa" | "normal" | "alta" | "urgente";
  status: "aberta" | "em_execucao" | "concluida" | "faturada";
  dataAbertura: string;
  previsaoConclusao: string;
  descricaoDefeitoOuEscopo: string;
  laudoTecnico?: string;
  valorPecas: number;
  valorMaoDeObra: number;
  valorTotal: number;
}

// ----------------------------------------------------------------------------
// CLASSE SERVIÇO CENTRAL UNIFICADA
// ----------------------------------------------------------------------------
export class ServicoErpIntegrado {
  // Dados básicos portados
  private lancamentos: LancamentoFinanceiro[] = [
    {
      id: "lan-001",
      numero: "LAN-2026-101",
      unidadeNegocio: "imobiliaria",
      centroCustoId: "cc-imob-02",
      centroCustoNome: "Vendas Imobiliárias",
      tipo: "receita",
      categoria: "Comissões de Vendas Imobiliárias",
      grupoDre: "receita_bruta",
      descricao: "Comissão Intermediação Venda Casa Parque do Bosque (CA2235)",
      valor: 43500.00,
      dataCompetencia: "2026-11-05",
      dataVencimento: "2026-11-10",
      status: "pago",
      dataPagamento: "2026-11-10",
      meioPagamento: "pix",
      contraparteNome: "Dr. Marcelo Vieira",
      origem: "venda_imovel",
      rateio: [
        { centroCustoId: "cc-imob-02", centroCustoNome: "Imobiliária Casa Nova", percentual: 40, valor: 17400 },
        { centroCustoId: "cc-imob-02", centroCustoNome: "Corretor Captador (Carlos)", percentual: 30, valor: 13050 },
        { centroCustoId: "cc-imob-02", centroCustoNome: "Corretor Fechamento (Juliana)", percentual: 30, valor: 13050 },
      ],
    },
    {
      id: "lan-002",
      numero: "LAN-2026-102",
      unidadeNegocio: "construtora",
      centroCustoId: "cc-const-01",
      centroCustoNome: "Obra Residencial Fabiano",
      tipo: "receita",
      categoria: "Medições de Obras Habitacionais",
      grupoDre: "receita_bruta",
      descricao: "Medição 04/08 Caixa Econômica Federal - Alvenaria & Laje",
      valor: 78900.00,
      dataCompetencia: "2026-11-08",
      dataVencimento: "2026-11-12",
      status: "pago",
      dataPagamento: "2026-11-12",
      meioPagamento: "repasse_caixa",
      contraparteNome: "Caixa Econômica Federal",
      origem: "medicao_obra",
    },
    {
      id: "lan-003",
      numero: "LAN-2026-103",
      unidadeNegocio: "construtora",
      centroCustoId: "cc-const-05",
      centroCustoNome: "Obra Casa Nova 176m²",
      tipo: "despesa",
      categoria: "Aço & Estrutura Metálica",
      grupoDre: "custo_obra",
      descricao: "Compra de Aço CA-50 10mm/12mm + Telhas Termoacústicas",
      valor: 24650.00,
      dataCompetencia: "2026-11-11",
      dataVencimento: "2026-11-25",
      status: "pendente",
      contraparteNome: "Comercial Gerdau Tangará",
      origem: "suprimento",
    },
    {
      id: "lan-004",
      numero: "LAN-2026-104",
      unidadeNegocio: "construtora",
      centroCustoId: "cc-const-02",
      centroCustoNome: "Obra Residencial Léo Pastel",
      tipo: "despesa",
      categoria: "Concretagem Usinada",
      grupoDre: "custo_obra",
      descricao: "Concreto Usinado FCK 25 MPa c/ Bomba Lança (32 m³)",
      valor: 14720.00,
      dataCompetencia: "2026-11-06",
      dataVencimento: "2026-11-20",
      status: "pendente",
      contraparteNome: "Mix Concreto Tangará Ltda",
      origem: "suprimento",
    },
    {
      id: "lan-005",
      numero: "LAN-2026-105",
      unidadeNegocio: "corban",
      centroCustoId: "cc-corb-01",
      centroCustoNome: "Correspondente Caixa Aqui",
      tipo: "receita",
      categoria: "Repasses de Financiamento Habitacional",
      grupoDre: "receita_bruta",
      descricao: "Remuneração Correspondente Caixa - 3 Contratos Aprovados",
      valor: 18200.00,
      dataCompetencia: "2026-11-09",
      dataVencimento: "2026-11-15",
      status: "pago",
      dataPagamento: "2026-11-13",
      meioPagamento: "ted",
      contraparteNome: "Caixa Econômica Federal",
      origem: "comissao_corban",
    },
    {
      id: "lan-006",
      numero: "LAN-2026-106",
      unidadeNegocio: "imobiliaria",
      centroCustoId: "cc-imob-01",
      centroCustoNome: "Casa Nova Imóveis - Matriz",
      tipo: "despesa",
      categoria: "Marketing & Inteligência",
      grupoDre: "marketing",
      descricao: "Campanhas Meta Ads & Google Ads - Estúdio de Vídeos 3D",
      valor: 4800.00,
      dataCompetencia: "2026-11-01",
      dataVencimento: "2026-11-15",
      status: "pago",
      dataPagamento: "2026-11-05",
      meioPagamento: "cartao_credito",
      contraparteNome: "Meta Platforms & Google",
      origem: "manual",
    },
    {
      id: "lan-007",
      numero: "LAN-2026-107",
      unidadeNegocio: "loteamentos",
      centroCustoId: "cc-lote-01",
      centroCustoNome: "Loteamento Parque dos Ipês",
      tipo: "receita",
      categoria: "Parcelas de Lotes",
      grupoDre: "receita_bruta",
      descricao: "Recebimento Boletos Registrados - 42 Parcelas de Lotes",
      valor: 54600.00,
      dataCompetencia: "2026-11-10",
      dataVencimento: "2026-11-10",
      status: "pago",
      dataPagamento: "2026-11-10",
      meioPagamento: "boleto",
      contraparteNome: "Compradores Loteamento",
      origem: "loteamento",
    },
    {
      id: "lan-008",
      numero: "LAN-2026-108",
      unidadeNegocio: "imobiliaria",
      centroCustoId: "cc-imob-01",
      centroCustoNome: "Casa Nova Imóveis - Matriz",
      tipo: "despesa",
      categoria: "Impostos Municipais (ISSQN)",
      grupoDre: "impostos",
      descricao: "Guia DAM ISSQN Mensal - Prefeitura de Tangará da Serra",
      valor: 3260.00,
      dataCompetencia: "2026-10-31",
      dataVencimento: "2026-11-20",
      status: "pendente",
      contraparteNome: "Prefeitura de Tangará da Serra - MT",
      origem: "manual",
    },
  ];

  // Supply Chain Hub
  private cotacoesRfq: CotacaoRfq[] = [
    {
      id: "rfq-01",
      numero: "RFQ-2026-089",
      material: "Aço CA-50 10mm e 12.5mm (12 Toneladas)",
      obraDestino: "Obra Casa Nova 176,90m² & Sobrado Europa",
      quantidade: 12000,
      unidade: "KG",
      dataAbertura: "2026-11-08",
      dataLimite: "2026-11-14",
      status: "aprovada",
      alçadaMinima: "diretoria",
      propostas: [
        { fornecedor: "Comercial Gerdau Tangará", valorUnitario: 7.35, valorTotal: 88200, prazoDias: 3, frete: "CIF", selecionado: true },
        { fornecedor: "AcelorMittal Distribuidora MT", valorUnitario: 7.62, valorTotal: 91440, prazoDias: 5, frete: "CIF", selecionado: false },
        { fornecedor: "Siderúrgica Cuiabá Metais", valorUnitario: 7.50, valorTotal: 90000, prazoDias: 7, frete: "FOB", selecionado: false },
      ],
    },
    {
      id: "rfq-02",
      numero: "RFQ-2026-090",
      material: "Porcelanato Retificado Portobello 84x84 (500 m²)",
      obraDestino: "Obra Casa Nova 176,90m²",
      quantidade: 500,
      unidade: "M2",
      dataAbertura: "2026-11-10",
      dataLimite: "2026-11-16",
      status: "em_analise",
      alçadaMinima: "engenharia",
      propostas: [
        { fornecedor: "Hiperliga Acabamentos Tangará", valorUnitario: 124.00, valorTotal: 62000, prazoDias: 4, frete: "CIF", selecionado: true },
        { fornecedor: "Telhanorte Tangará", valorUnitario: 131.50, valorTotal: 65750, prazoDias: 2, frete: "CIF", selecionado: false },
      ],
    },
  ];

  private matchings3Way: Matching3Way[] = [
    {
      id: "m3w-01",
      numeroPo: "PO-2026-441",
      fornecedor: "Comercial Gerdau Tangará",
      obraDestino: "Obra Casa Nova 176m²",
      valorPo: 24650.00,
      chaveNfe: "51261112345678000190550020000441921987654321",
      valorNfe: 24650.00,
      conferenciaFisicaRealizada: true,
      divergenciaValor: 0,
      divergenciaItens: false,
      status: "conforme_aprovado",
      dataConferencia: "2026-11-11",
    },
    {
      id: "m3w-02",
      numeroPo: "PO-2026-442",
      fornecedor: "Mix Concreto Tangará Ltda",
      obraDestino: "Residencial Léo Pastel",
      valorPo: 14720.00,
      chaveNfe: "51261105819234000111550010000018231234567890",
      valorNfe: 14720.00,
      conferenciaFisicaRealizada: true,
      divergenciaValor: 0,
      divergenciaItens: false,
      status: "conforme_aprovado",
      dataConferencia: "2026-11-06",
    },
  ];

  // Balança 80t & Usina de Concreto
  private pesagens: PesagemBalanca[] = [
    {
      id: "pes-01",
      ticketNumero: "TCK-80T-2026-1142",
      placa: "BT-01 (RRA-4E80)",
      veiculoTipo: "Caminhão Betoneira 8x4",
      motorista: "Marcos Silveira",
      material: "Concreto Usinado FCK 30 MPa (8 m³)",
      pesoBrutoKg: 33480,
      taraKg: 14280,
      pesoLiquidoKg: 19200,
      horaEntrada: "08:15",
      horaSaida: "08:24",
      status: "concluida",
    },
    {
      id: "pes-02",
      ticketNumero: "TCK-80T-2026-1143",
      placa: "CB-04 (QBE-8819)",
      veiculoTipo: "Carreta Basculante 3 Eixos",
      motorista: "Geraldo Ferreira",
      material: "Brita 1 Granítica Lavada",
      pesoBrutoKg: 46200,
      taraKg: 15100,
      pesoLiquidoKg: 31100,
      horaEntrada: "09:30",
      horaSaida: "09:42",
      status: "concluida",
    },
  ];

  private cargasBetoneira: CargaBetoneira[] = [
    {
      id: "crg-01",
      numeroCarga: "CRG-2026-088",
      placaCaminhao: "BT-01 (RRA-4E80)",
      motorista: "Marcos Silveira",
      obraDestino: "Obra Casa Nova 176,90m² (Radier & Baldrames)",
      tracoFck: "FCK 30 MPa - Slump 12 ± 2cm",
      volumeM3: 8.0,
      slumpCm: 12.0,
      horaCarregamento: "08:20",
      horaLimiteDescarga: "10:50",
      status: "concluido",
    },
    {
      id: "crg-02",
      numeroCarga: "CRG-2026-089",
      placaCaminhao: "BT-02 (RRA-4E81)",
      motorista: "Ademir Santos",
      obraDestino: "Residencial Léo Pastel (Laje Superior)",
      tracoFck: "FCK 25 MPa - Slump 10 ± 2cm",
      volumeM3: 8.0,
      slumpCm: 10.5,
      horaCarregamento: "13:30",
      horaLimiteDescarga: "16:00",
      status: "em_transito",
    },
  ];

  private ensaiosNbr5739: EnsaioRupturaNbr5739[] = [
    {
      id: "ens-01",
      codigoAmostra: "CP-2026-0428-A",
      obraDestino: "Obra Casa Nova 176,90m²",
      tracoFckProjetado: 30,
      dataMoldagem: "2026-10-16",
      dataRuptura: "2026-11-13",
      idadeDias: 28,
      mpaRompido: 34.8,
      conformidade: "aprovado",
      responsavelLaboratorio: "Eng. Marcos Paulo",
    },
    {
      id: "ens-02",
      codigoAmostra: "CP-2026-0429-B",
      obraDestino: "Residencial Fabiano (Pilares)",
      tracoFckProjetado: 25,
      dataMoldagem: "2026-10-30",
      dataRuptura: "2026-11-13",
      idadeDias: 14,
      mpaRompido: 23.4,
      conformidade: "aprovado",
      responsavelLaboratorio: "Eng. Marcos Paulo",
    },
  ];

  // Fechamento Diário & Tesouraria / Cofre
  private fechamentos: FechamentoDiario[] = [
    {
      id: "fech-01",
      data: "2026-11-12",
      unidadeNegocio: "todos",
      saldoAbertura: 15400.00,
      entradasDinheiro: 2800.00,
      entradasPix: 43500.00,
      entradasCartao: 0,
      entradasBoletos: 54600.00,
      saidasDespesas: 4800.00,
      sangriasCofre: 2500.00,
      saldoContabilCalculado: 109000.00,
      saldoFisicoContado: 109000.00,
      diferencaQuebra: 0,
      status: "fechado_conforme",
      responsavelFechamento: "Financeiro Central",
    },
  ];

  private itensCofre: ItemCofreCustodia[] = [
    { id: "cof-01", descricao: "Fundo Fixo Caixa Pequenas Despesas Obras", tipo: "cedulas", valor: 2500.00, dataEntrada: "2026-11-01", contraparte: "Tesouraria", responsavel: "Gerente Geral" },
    { id: "cof-02", descricao: "Cheque Caução Garantia Locação Imóvel Comercial", tipo: "caucao_locacao", valor: 18000.00, dataEntrada: "2026-10-15", contraparte: "Locatário Av. Brasil", responsavel: "Jurídico Casa Nova" },
  ];

  // Fiscal Avançado
  private matrizTributaria: RegraMatrizTributaria[] = [
    { id: "mat-01", ncm: "99831100", cfop: "5933", descricao: "Intermediação Imobiliária e Corretagem (Código 10.05)", csosn: "102", cstIcms: "41", aliqIcms: 0, aliqIss: 5.0, aliqPis: 0.65, aliqCofins: 3.0, icmsStAplicavel: false, reformaIbsCbsEstimada: 12.5 },
    { id: "mat-02", ncm: "72142000", cfop: "1101", descricao: "Barras de Ferro e Aço CA-50 p/ Construção Civil", csosn: "500", cstIcms: "60", aliqIcms: 17.0, aliqIss: 0, aliqPis: 1.65, aliqCofins: 7.6, icmsStAplicavel: true, reformaIbsCbsEstimada: 26.5 },
    { id: "mat-03", ncm: "38245000", cfop: "5101", descricao: "Argamassas e Concretos Usinados Estruturais", csosn: "102", cstIcms: "00", aliqIcms: 17.0, aliqIss: 0, aliqPis: 1.65, aliqCofins: 7.6, icmsStAplicavel: false, reformaIbsCbsEstimada: 26.5 },
  ];

  private itensSpedBlocoK: ItemSpedBlocoK[] = [
    { id: "spk-01", periodo: "11/2026", codigoItem: "MAT-001", descricao: "Aço CA-50 10mm Nervurado", tipoItem: "01-Materia-Prima", unidade: "KG", saldoInicial: 5800, entradasMes: 3000, saidasConsumoObras: 4600, perdasInventario: 0, saldoFinalEstoque: 4200, custoTotalEstoque: 30996.00 },
    { id: "spk-02", periodo: "11/2026", codigoItem: "MAT-002", descricao: "Cimento Portland CP II-E-32 50kg", tipoItem: "01-Materia-Prima", unidade: "SC", saldoInicial: 250, entradasMes: 400, saidasConsumoObras: 270, perdasInventario: 0, saldoFinalEstoque: 380, custoTotalEstoque: 14440.00 },
  ];

  private notasMde: NotaMdeSefaz[] = [
    { id: "mde-01", chaveAcesso: "51261112345678000190550020000441921987654321", numero: "44192", emitenteCnpj: "12.345.678/0001-90", emitenteNome: "Comercial Gerdau Tangará da Serra", dataEmissao: "11/11/2026", valorTotal: 24650.00, statusManifestacao: "confirmada", xmlDisponivel: true },
    { id: "mde-02", chaveAcesso: "51261105819234000111550010000018231234567890", numero: "01823", emitenteCnpj: "05.819.234/0001-11", emitenteNome: "Mix Concreto Tangará Ltda", dataEmissao: "06/11/2026", valorTotal: 14720.00, statusManifestacao: "confirmada", xmlDisponivel: true },
    { id: "mde-03", chaveAcesso: "51261133445566000188550010000099411234567890", numero: "09941", emitenteCnpj: "33.445.566/0001-88", emitenteNome: "Distribuidora Regional Hidráulica Tigre", dataEmissao: "12/11/2026", valorTotal: 6507.50, statusManifestacao: "ciencia_da_operacao", xmlDisponivel: true },
  ];

  private boletosPix: BoletoCnabPix[] = [
    { id: "bol-01", nossoNumero: "2026000421", sacadoNome: "Comprador Lote 14 Quadra 08", sacadoCpfCnpj: "412.980.123-55", unidadeNegocio: "loteamentos", descricao: "Parcela 18/60 Loteamento Parque dos Ipês", valor: 1300.00, vencimento: "2026-11-20", status: "emitido", pixCopiaECola: "00020126580014br.gov.bcb.pix0136casanova-lotes-pix@kytto.com.br52040000530398654041300.005802BR5925CASA NOVA LOTEAMENTOS6016TANGARA DA SERRA62070503***6304D1A2", codigoBarras: "10491.89012 34567.890123 45678.901234 1 95400000130000" },
    { id: "bol-02", nossoNumero: "2026000422", sacadoNome: "Comprador Lote 05 Quadra 12", sacadoCpfCnpj: "281.938.482-10", unidadeNegocio: "loteamentos", descricao: "Parcela 12/60 Loteamento Parque dos Ipês", valor: 1300.00, vencimento: "2026-11-20", status: "emitido", pixCopiaECola: "00020126580014br.gov.bcb.pix0136casanova-lotes-pix@kytto.com.br52040000530398654041300.005802BR5925CASA NOVA LOTEAMENTOS6016TANGARA DA SERRA62070503***6304E2B3", codigoBarras: "10491.89012 34567.890123 45678.901235 1 95400000130000" },
  ];

  // Getters Públicos
  public obterKpis(unidade: UnidadeNegocio = "todos") {
    const filtrados = unidade === "todos" ? this.lancamentos : this.lancamentos.filter((l) => l.unidadeNegocio === unidade);
    let totalRecebido = 0;
    let totalAReceber = 0;
    let totalPago = 0;
    let totalAPagar = 0;
    for (const l of filtrados) {
      if (l.status === "cancelado") continue;
      if (l.tipo === "receita") {
        if (l.status === "pago") totalRecebido += l.valor;
        else totalAReceber += l.valor;
      } else {
        if (l.status === "pago") totalPago += l.valor;
        else totalAPagar += l.valor;
      }
    }
    return {
      unidade,
      totalRecebido,
      totalAReceber,
      totalPago,
      totalAPagar,
      saldoOperacionalRealizado: totalRecebido - totalPago,
      resultadoPrevisto: (totalRecebido + totalAReceber) - (totalPago + totalAPagar),
      quantidadeLancamentos: filtrados.length,
      balancaPesagensHoje: this.pesagens.length,
      cargasBetoneiraAtivas: this.cargasBetoneira.filter(c => c.status !== "concluido").length,
      ensaiosNbr5739Aprovados: this.ensaiosNbr5739.filter(e => e.conformidade === "aprovado").length,
    };
  }

  public listarLancamentos(filtros: any = {}) { return this.lancamentos; }
  public listarCotacoesRfq() { return this.cotacoesRfq; }
  public listarMatchings3Way() { return this.matchings3Way; }
  public listarPesagensBalanca() { return this.pesagens; }
  public listarCargasBetoneira() { return this.cargasBetoneira; }
  public listarEnsaiosNbr5739() { return this.ensaiosNbr5739; }
  public listarFechamentos() { return this.fechamentos; }
  public listarItensCofre() { return this.itensCofre; }
  public listarMatrizTributaria() { return this.matrizTributaria; }
  public listarSpedBlocoK() { return this.itensSpedBlocoK; }
  public listarNotasMde() { return this.notasMde; }
  public listarBoletosPix() { return this.boletosPix; }
}

export const servicoErp = new ServicoErpIntegrado();
