/**
 * Serviço Central do ERP Integrado aos Negócios
 * Inspirado e portado do Kytto ERP 360 (agro-open):
 * - Razão Contábil, Contas a Pagar e Contas a Receber
 * - DRE Completa com Análise Vertical e EBITDA
 * - Conciliação Bancária com Meios de Pagamento (Pix, TEF, Boletos)
 * - Suprimentos, Cotações e Estoque de Obras / Construtora
 * - Módulo Fiscal (NFS-e, NF-e, MDF-e, Matriz Tributária e SPED)
 * - Gestão de Patrimônio, Frotas e Ativos Imobilizados
 * - Propostas Comerciais e Ordens de Serviço (OS)
 * - Integração nativa com Imobiliária Casa Nova, Construtora, Corban e Loteamentos
 */

import crypto from "node:crypto";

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
  grupoDre:
    | "receita_bruta"
    | "deducao"
    | "custo_obra"
    | "despesa_operacional"
    | "despesa_administrativa"
    | "marketing"
    | "financeiro"
    | "impostos";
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
  origem:
    | "manual"
    | "venda_imovel"
    | "aluguel"
    | "medicao_obra"
    | "suprimento"
    | "comissao_corban"
    | "loteamento"
    | "ordem_servico";
  origemRef?: string;
  rateio?: LancamentoRateio[];
  observacoes?: string;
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

export interface PedidoSuprimento {
  id: string;
  codigo: string;
  obraNome: string;
  fornecedor: string;
  categoria: string;
  descricao: string;
  valorTotal: number;
  economiaSinapi: number;
  dataPedido: string;
  previsaoEntrega: string;
  status: "cotacao" | "aprovado_engenharia" | "aprovado_diretoria" | "em_transito" | "entregue_obra";
  alçada: "engenharia" | "diretoria";
  notaFiscalChave?: string;
  itens: {
    descricao: string;
    quantidade: number;
    unidade: string;
    valorUnitario: number;
    subtotal: number;
  }[];
}

export interface DocumentoFiscalErp {
  id: string;
  numero: string;
  serie: string;
  modelo: "NFS-e" | "NF-e" | "NFC-e" | "MDF-e";
  naturezaOperacao: string;
  chaveAcesso?: string;
  emitente: {
    nome: string;
    cnpj: string;
    cidade: string;
    uf: string;
  };
  destinatario: {
    nome: string;
    documento: string;
    cidade: string;
    uf: string;
  };
  dataEmissao: string;
  valorTotal: number;
  impostos: {
    iss: number;
    icms: number;
    pis: number;
    cofins: number;
    reformaIbsCbs: number;
  };
  status: "autorizada" | "cancelada" | "rejeitada" | "contingencia";
  linkDanfeXml?: string;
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
  status: "ativo_operacional" | "em_manutencao" | "desmobilizado" | "alugado_terceiros";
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
  status: "rascunho" | "enviada" | "em_negociacao" | "aprovada" | "convertida_venda" | "recusada";
  valorSubtotal: number;
  desconto: number;
  valorTotal: number;
  formaPagamento: string;
  prazoEntrega: string;
  itens: {
    descricao: string;
    quantidade: number;
    valorUnitario: number;
    subtotal: number;
  }[];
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
  status: "aberta" | "em_execucao" | "aguardando_pecas" | "concluida" | "faturada" | "cancelada";
  dataAbertura: string;
  previsaoConclusao: string;
  descricaoDefeitoOuEscopo: string;
  laudoTecnico?: string;
  valorPecas: number;
  valorMaoDeObra: number;
  valorTotal: number;
}

// ----------------------------------------------------------------------------
// BASE DE DADOS EM MEMÓRIA & PERSISTÊNCIA COMPLETA PARA ERP DA CASA NOVA
// ----------------------------------------------------------------------------

export const CENTROS_CUSTO_OFICIAIS: CentroCusto[] = [
  // Imobiliária Casa Nova
  { id: "cc-imob-01", codigo: "1.01", nome: "Casa Nova Imóveis - Matriz Tangará", unidadeNegocio: "imobiliaria" },
  { id: "cc-imob-02", codigo: "1.02", nome: "Vendas de Lançamentos & Avulsos", unidadeNegocio: "imobiliaria" },
  { id: "cc-imob-03", codigo: "1.03", nome: "Carteira de Locação & Administração", unidadeNegocio: "imobiliaria" },
  // Construtora Casa Nova (Centros de Custo por Obra)
  { id: "cc-const-01", codigo: "2.01", nome: "Obra Residencial Fabiano (Tarumã)", unidadeNegocio: "construtora" },
  { id: "cc-const-02", codigo: "2.02", nome: "Obra Residencial Léo Pastel (Buritis)", unidadeNegocio: "construtora" },
  { id: "cc-const-03", codigo: "2.03", nome: "Obra Residencial Patrícia (Bosque)", unidadeNegocio: "construtora" },
  { id: "cc-const-04", codigo: "2.04", nome: "Obra Sobrado Contemporâneo (Europa)", unidadeNegocio: "construtora" },
  { id: "cc-const-05", codigo: "2.05", nome: "Obra Casa Nova 176,90m² (Exclusivo)", unidadeNegocio: "construtora" },
  {
    id: "cc-const-06",
    codigo: "2.06",
    nome: "Almoxarifado Central & Usina de Concreto",
    unidadeNegocio: "construtora",
  },
  // Corban & Crédito
  { id: "cc-corb-01", codigo: "3.01", nome: "Correspondente Bancário Caixa Aqui", unidadeNegocio: "corban" },
  // Loteamentos & Novos Negócios
  { id: "cc-lote-01", codigo: "4.01", nome: "Loteamento Parque dos Ipês / Tangará", unidadeNegocio: "loteamentos" },
];

export const LANCAMENTOS_INICIAIS: LancamentoFinanceiro[] = [
  {
    id: "lan-001",
    numero: "LAN-2026-101",
    unidadeNegocio: "imobiliaria",
    centroCustoId: "cc-imob-02",
    centroCustoNome: "Vendas de Lançamentos & Avulsos",
    tipo: "receita",
    categoria: "Comissões de Vendas Imobiliárias",
    grupoDre: "receita_bruta",
    descricao: "Comissão Intermediação Venda Casa Parque do Bosque (CA2235)",
    valor: 43500.0,
    dataCompetencia: "2026-11-05",
    dataVencimento: "2026-11-10",
    status: "pago",
    dataPagamento: "2026-11-10",
    meioPagamento: "pix",
    contraparteNome: "Dr. Marcelo Vieira / Vendedor Roberto K.",
    documentoNumero: "REC-2026-881",
    origem: "venda_imovel",
    origemRef: "CA2235",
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
    centroCustoNome: "Obra Residencial Fabiano (Tarumã)",
    tipo: "receita",
    categoria: "Medições de Obras Habitacionais",
    grupoDre: "receita_bruta",
    descricao: "Medição 04/08 Caixa Econômica Federal - Etapa Alvenaria & Laje",
    valor: 78900.0,
    dataCompetencia: "2026-11-08",
    dataVencimento: "2026-11-12",
    status: "pago",
    dataPagamento: "2026-11-12",
    meioPagamento: "repasse_caixa",
    contraparteNome: "Caixa Econômica Federal (Agência Tangará)",
    documentoNumero: "MED-CEF-9941",
    origem: "medicao_obra",
    origemRef: "OBRA-FABIANO",
  },
  {
    id: "lan-003",
    numero: "LAN-2026-103",
    unidadeNegocio: "construtora",
    centroCustoId: "cc-const-05",
    centroCustoNome: "Obra Casa Nova 176,90m² (Exclusivo)",
    tipo: "despesa",
    categoria: "Aço & Estrutura Metálica",
    grupoDre: "custo_obra",
    descricao: "Compra de Aço CA-50 10mm/12mm + Telhas Termoacústicas",
    valor: 24650.0,
    dataCompetencia: "2026-11-11",
    dataVencimento: "2026-11-25",
    status: "pendente",
    contraparteNome: "Comercial Gerdau Tangará da Serra",
    contraparteDocumento: "12.345.678/0001-90",
    documentoNumero: "NF-e 44192",
    origem: "suprimento",
    origemRef: "SUP-2026-089",
  },
  {
    id: "lan-004",
    numero: "LAN-2026-104",
    unidadeNegocio: "construtora",
    centroCustoId: "cc-const-02",
    centroCustoNome: "Obra Residencial Léo Pastel (Buritis)",
    tipo: "despesa",
    categoria: "Concretagem Usinada",
    grupoDre: "custo_obra",
    descricao: "Concreto Usinado FCK 25 MPa c/ Bomba Lança (32 m³)",
    valor: 14720.0,
    dataCompetencia: "2026-11-06",
    dataVencimento: "2026-11-20",
    status: "pendente",
    contraparteNome: "Mix Concreto Tangará Ltda",
    contraparteDocumento: "05.819.234/0001-11",
    documentoNumero: "NF-e 1823",
    origem: "suprimento",
    origemRef: "SUP-2026-090",
  },
  {
    id: "lan-005",
    numero: "LAN-2026-105",
    unidadeNegocio: "corban",
    centroCustoId: "cc-corb-01",
    centroCustoNome: "Correspondente Bancário Caixa Aqui",
    tipo: "receita",
    categoria: "Repasses de Financiamento Habitacional",
    grupoDre: "receita_bruta",
    descricao: "Remuneração Caixa Aqui - 3 Contratos Imobiliários Aprovados",
    valor: 18200.0,
    dataCompetencia: "2026-11-09",
    dataVencimento: "2026-11-15",
    status: "pago",
    dataPagamento: "2026-11-13",
    meioPagamento: "ted",
    contraparteNome: "Caixa Econômica Federal",
    documentoNumero: "EXT-CEF-CORBAN",
    origem: "comissao_corban",
  },
  {
    id: "lan-006",
    numero: "LAN-2026-106",
    unidadeNegocio: "imobiliaria",
    centroCustoId: "cc-imob-01",
    centroCustoNome: "Casa Nova Imóveis - Matriz Tangará",
    tipo: "despesa",
    categoria: "Marketing & Tráfego Pago",
    grupoDre: "marketing",
    descricao: "Campanhas Meta Ads & Google Ads - Estúdio Vídeos 3D",
    valor: 4800.0,
    dataCompetencia: "2026-11-01",
    dataVencimento: "2026-11-15",
    status: "pago",
    dataPagamento: "2026-11-05",
    meioPagamento: "cartao_credito",
    contraparteNome: "Meta Platforms & Google Brasil",
    documentoNumero: "REC-META-1126",
    origem: "manual",
  },
  {
    id: "lan-007",
    numero: "LAN-2026-107",
    unidadeNegocio: "loteamentos",
    centroCustoId: "cc-lote-01",
    centroCustoNome: "Loteamento Parque dos Ipês / Tangará",
    tipo: "receita",
    categoria: "Parcelas de Lotes",
    grupoDre: "receita_bruta",
    descricao: "Recebimento Consolidado Boletos - 42 Parcelas de Lotes",
    valor: 54600.0,
    dataCompetencia: "2026-11-10",
    dataVencimento: "2026-11-10",
    status: "pago",
    dataPagamento: "2026-11-10",
    meioPagamento: "boleto",
    contraparteNome: "Compradores Loteamento Parque dos Ipês",
    documentoNumero: "RET-CNAB-240",
    origem: "loteamento",
  },
  {
    id: "lan-008",
    numero: "LAN-2026-108",
    unidadeNegocio: "imobiliaria",
    centroCustoId: "cc-imob-01",
    centroCustoNome: "Casa Nova Imóveis - Matriz Tangará",
    tipo: "despesa",
    categoria: "Impostos Municipais (ISSQN)",
    grupoDre: "impostos",
    descricao: "Guia DAM ISSQN Mensal Prefeitura Municipal de Tangará da Serra",
    valor: 3260.0,
    dataCompetencia: "2026-10-31",
    dataVencimento: "2026-11-20",
    status: "pendente",
    contraparteNome: "Prefeitura Municipal de Tangará da Serra - MT",
    documentoNumero: "DAM-ISS-1026",
    origem: "manual",
  },
];

export const SUPRIMENTOS_ITENS_INICIAIS: ItemSuprimento[] = [
  {
    id: "sup-item-01",
    codigo: "MAT-001",
    nome: "Aço CA-50 Nervurado 10.0mm (Barra 12m)",
    categoria: "Estrutura & Armação",
    unidade: "KG",
    custoMedio: 7.38,
    precoReferenciaSinapi: 8.24,
    estoqueMinimo: 1500,
    saldoGeral: 4200,
    saldosPorObra: { "Residencial Fabiano": 1800, "Casa Nova 176m²": 1200, "Almoxarifado Central": 1200 },
    ncm: "72142000",
    fornecedorPrincipal: "Comercial Gerdau Tangará",
  },
  {
    id: "sup-item-02",
    codigo: "MAT-002",
    nome: "Cimento Portland CP II-E-32 (Saco 50kg)",
    categoria: "Aglomerantes",
    unidade: "SC",
    custoMedio: 38.0,
    precoReferenciaSinapi: 42.0,
    estoqueMinimo: 100,
    saldoGeral: 380,
    saldosPorObra: { "Residencial Fabiano": 90, "Residencial Léo Pastel": 110, "Almoxarifado Central": 180 },
    ncm: "25232910",
    fornecedorPrincipal: "Telhanorte Tangará Materiais",
  },
  {
    id: "sup-item-03",
    codigo: "MAT-003",
    nome: "Concreto Usinado FCK 25 MPa c/ Brita 1 e 2",
    categoria: "Concretagem",
    unidade: "M3",
    custoMedio: 460.0,
    precoReferenciaSinapi: 518.0,
    estoqueMinimo: 0,
    saldoGeral: 0,
    saldosPorObra: { "Residencial Léo Pastel": 32 },
    ncm: "38245000",
    fornecedorPrincipal: "Mix Concreto Tangará Ltda",
  },
  {
    id: "sup-item-04",
    codigo: "MAT-004",
    nome: "Porcelanato Retificado Acetinado 84x84cm Portobello",
    categoria: "Acabamentos Finos",
    unidade: "M2",
    custoMedio: 126.0,
    precoReferenciaSinapi: 143.0,
    estoqueMinimo: 80,
    saldoGeral: 320,
    saldosPorObra: { "Sobrado Contemporâneo": 180, "Casa Nova 176m²": 140 },
    ncm: "69072100",
    fornecedorPrincipal: "Hiperliga Acabamentos Tangará",
  },
  {
    id: "sup-item-05",
    codigo: "MAT-005",
    nome: "Tubo PVC Esgoto Série Normal 100mm Tigre (Barra 6m)",
    categoria: "Hidrossanitário",
    unidade: "UN",
    custoMedio: 68.5,
    precoReferenciaSinapi: 76.5,
    estoqueMinimo: 30,
    saldoGeral: 95,
    saldosPorObra: { "Residencial Patrícia": 45, "Almoxarifado Central": 50 },
    ncm: "39172300",
    fornecedorPrincipal: "Distribuidora Regional Hidráulica",
  },
];

export const DOCUMENTOS_FISCAIS_INICIAIS: DocumentoFiscalErp[] = [
  {
    id: "fisc-01",
    numero: "202600188",
    serie: "1",
    modelo: "NFS-e",
    naturezaOperacao: "Intermediação Imobiliária e Corretagem de Imóveis (Código 10.05)",
    chaveAcesso: "51079250001992026001880001",
    emitente: {
      nome: "CASA NOVA NEGÓCIOS IMOBILIÁRIOS LTDA",
      cnpj: "18.992.341/0001-09",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    destinatario: {
      nome: "Roberto Krauser Vendedor",
      documento: "421.890.123-45",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    dataEmissao: "2026-11-10T14:30:00Z",
    valorTotal: 43500.0,
    impostos: {
      iss: 2175.0,
      icms: 0,
      pis: 282.75,
      cofins: 1305.0,
      reformaIbsCbs: 0,
    },
    status: "autorizada",
    linkDanfeXml: "/documentos/nfse-202600188.xml",
    unidadeNegocio: "imobiliaria",
  },
  {
    id: "fisc-02",
    numero: "000044192",
    serie: "2",
    modelo: "NF-e",
    naturezaOperacao: "Compra p/ Industrialização e Construção Civil (CFOP 1101/5101)",
    chaveAcesso: "51261112345678000190550020000441921987654321",
    emitente: {
      nome: "Comercial Gerdau Tangará da Serra",
      cnpj: "12.345.678/0001-90",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    destinatario: {
      nome: "CASA NOVA ENGENHARIA & CONSTRUÇÕES LTDA",
      cnpj: "18.992.341/0002-81",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    dataEmissao: "2026-11-11T09:15:00Z",
    valorTotal: 24650.0,
    impostos: {
      iss: 0,
      icms: 2958.0,
      pis: 406.72,
      cofins: 1873.4,
      reformaIbsCbs: 0,
    },
    status: "autorizada",
    linkDanfeXml: "/documentos/nfe-44192.xml",
    unidadeNegocio: "construtora",
  },
  {
    id: "fisc-03",
    numero: "202600189",
    serie: "1",
    modelo: "NFS-e",
    naturezaOperacao: "Administração de Obras e Gestão de Empreendimentos (Código 07.02)",
    chaveAcesso: "51079250001992026001890002",
    emitente: {
      nome: "CASA NOVA ENGENHARIA & CONSTRUÇÕES LTDA",
      cnpj: "18.992.341/0002-81",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    destinatario: {
      nome: "Fabiano Rezende Proprietário",
      documento: "312.456.789-00",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    dataEmissao: "2026-11-08T16:00:00Z",
    valorTotal: 78900.0,
    impostos: {
      iss: 3945.0,
      icms: 0,
      pis: 512.85,
      cofins: 2367.0,
      reformaIbsCbs: 0,
    },
    status: "autorizada",
    linkDanfeXml: "/documentos/nfse-202600189.xml",
    unidadeNegocio: "construtora",
  },
];

export const ATIVOS_PATRIMONIO_INICIAIS: AtivoPatrimonio[] = [
  {
    id: "pat-01",
    tombamento: "PAT-CN-001",
    nome: "Retroescavadeira 4x4 Traçada Caterpillar 416F2",
    categoria: "maquinas_equipamentos",
    marca: "Caterpillar",
    modelo: "416F2 Turbo Cabinada",
    anoFabricacao: 2022,
    dataAquisicao: "2022-04-15",
    valorAquisicao: 420000.0,
    valorResidual: 120000.0,
    taxaDepreciacaoAnualPct: 10,
    depreciacaoAcumulada: 126000.0,
    valorContabilAtual: 294000.0,
    status: "ativo_operacional",
    alocacaoAtual: "Terraplanagem Obra Casa Nova 176m²",
    responsavel: "Eng. Marcos Paulo",
    proximaRevisao: "2026-12-10",
  },
  {
    id: "pat-02",
    tombamento: "PAT-CN-002",
    nome: "Caminhão Basculante Caçamba 14m³ Mercedes-Benz Atego 2730",
    categoria: "veiculos_pesados",
    marca: "Mercedes-Benz",
    modelo: "Atego 2730 6x4",
    anoFabricacao: 2023,
    dataAquisicao: "2023-08-20",
    valorAquisicao: 580000.0,
    valorResidual: 180000.0,
    taxaDepreciacaoAnualPct: 10,
    depreciacaoAcumulada: 116000.0,
    valorContabilAtual: 464000.0,
    status: "ativo_operacional",
    alocacaoAtual: "Transporte Insumos & Brita Almoxarifado Central",
    responsavel: "Sr. Geraldo Motorista",
    proximaRevisao: "2026-11-30",
  },
  {
    id: "pat-03",
    tombamento: "PAT-CN-003",
    nome: "Betoneira Autocarregável Fiori DB 260 2.5m³",
    categoria: "maquinas_equipamentos",
    marca: "Fiori",
    modelo: "DB 260 CBV",
    anoFabricacao: 2024,
    dataAquisicao: "2024-02-10",
    valorAquisicao: 310000.0,
    valorResidual: 90000.0,
    taxaDepreciacaoAnualPct: 12,
    depreciacaoAcumulada: 62000.0,
    valorContabilAtual: 248000.0,
    status: "ativo_operacional",
    alocacaoAtual: "Usina Móvel Obras Construtora",
    responsavel: "Mestre Odair",
    proximaRevisao: "2026-12-05",
  },
  {
    id: "pat-04",
    tombamento: "PAT-CN-004",
    nome: "Camionete Toyota Hilux CD SRX 4x4 2.8 Diesel (Apoio Engenharia)",
    categoria: "frotas_leves",
    marca: "Toyota",
    modelo: "Hilux SRX 4x4 Aut.",
    anoFabricacao: 2024,
    dataAquisicao: "2024-05-18",
    valorAquisicao: 325000.0,
    valorResidual: 130000.0,
    taxaDepreciacaoAnualPct: 15,
    depreciacaoAcumulada: 48750.0,
    valorContabilAtual: 276250.0,
    status: "ativo_operacional",
    alocacaoAtual: "Supervisão Técnica Obras Tangará da Serra",
    responsavel: "Engenharia Civil Casa Nova",
    proximaRevisao: "2026-12-15",
  },
];

export const PROPOSTAS_INICIAIS: PropostaComercialErp[] = [
  {
    id: "prop-01",
    numero: "PROP-2026-042",
    unidadeNegocio: "construtora",
    clienteNome: "Dr. Marcelo Vieira & Esposa",
    clienteDocumento: "512.980.123-88",
    clienteTelefone: "(65) 99987-1239",
    clienteEmail: "marcelo.vieira@medmt.com.br",
    vendedorNome: "Juliana Santos (Casa Nova)",
    dataEmissao: "2026-11-12",
    validadeDias: 30,
    status: "enviada",
    valorSubtotal: 780000.0,
    desconto: 20000.0,
    valorTotal: 760000.0,
    formaPagamento: "20% Sinal + Saldo financiado Caixa Econômica Federal",
    prazoEntrega: "10 meses (Chave na mão)",
    itens: [
      {
        descricao: "Construção Casa Contemporânea 176,90m² (Estudo 2) com Acabamentos Premium",
        quantidade: 1,
        valorUnitario: 720000,
        subtotal: 720000,
      },
      {
        descricao: "Piscina em Alvenaria Revestida em Hijau com Hidromassagem e Cascata",
        quantidade: 1,
        valorUnitario: 45000,
        subtotal: 45000,
      },
      {
        descricao: "Usina Solar Fotovoltaica 1.200 kWh/mês com Inversor Inteligente",
        quantidade: 1,
        valorUnitario: 15000,
        subtotal: 15000,
      },
    ],
    observacoes: "Projeto compatibilizado com a planta aprovada ESTUDO2.pdf e memorial de acabamentos Casa Nova.",
  },
  {
    id: "prop-02",
    numero: "PROP-2026-043",
    unidadeNegocio: "imobiliaria",
    clienteNome: "Agropecuária Rio Branco Ltda",
    clienteDocumento: "08.192.839/0001-44",
    clienteTelefone: "(65) 3325-1310",
    clienteEmail: "diretoria@agroriobranco.com.br",
    vendedorNome: "Carlos Alberto Corretor",
    dataEmissao: "2026-11-09",
    validadeDias: 15,
    status: "aprovada",
    valorSubtotal: 1450000.0,
    desconto: 0,
    valorTotal: 1450000.0,
    formaPagamento: "Entrada 40% + 2 parcelas anuais em sacas de soja",
    prazoEntrega: "Imediato",
    itens: [
      {
        descricao: "Aquisição de Área Comercial 2.500m² - Av. Brasil, Tangará da Serra",
        quantidade: 1,
        valorUnitario: 1450000,
        subtotal: 1450000,
      },
    ],
  },
];

export const ORDENS_SERVICO_INICIAIS: OrdemServicoErp[] = [
  {
    id: "os-01",
    numero: "OS-2026-088",
    unidadeNegocio: "construtora",
    obraOuImovel: "Obra Residencial Fabiano (Tarumã)",
    clienteNome: "Fabiano Rezende",
    tecnicoResponsavel: "Mestre Odair & Equipe Elétrica",
    prioridade: "alta",
    status: "em_execucao",
    dataAbertura: "2026-11-10",
    previsaoConclusao: "2026-11-16",
    descricaoDefeitoOuEscopo: "Passagem de cabeamento trifásico e instalação de quadro de disjuntores DIN",
    laudoTecnico: "Tubulação desobstruída. Dimensionamento de condutores 16mm² aprovado pela concessionária.",
    valorPecas: 4320.0,
    valorMaoDeObra: 2800.0,
    valorTotal: 7120.0,
  },
  {
    id: "os-02",
    numero: "OS-2026-089",
    unidadeNegocio: "imobiliaria",
    obraOuImovel: "Imóvel Locado Rua 26 - Tangará da Serra",
    clienteNome: "Dra. Carolina Mendes (Inquilina)",
    tecnicoResponsavel: "Técnico Hidráulico João",
    prioridade: "normal",
    status: "concluida",
    dataAbertura: "2026-11-04",
    previsaoConclusao: "2026-11-05",
    descricaoDefeitoOuEscopo: "Substituição de registro geral de pressão e reparo na válvula de descarga Hydra",
    laudoTecnico: "Vedações substituídas com teste de estanqueidade sem vazamento.",
    valorPecas: 290.0,
    valorMaoDeObra: 250.0,
    valorTotal: 540.0,
  },
];

// ----------------------------------------------------------------------------
// CLASSE SERVIÇO PRINCIPAL DO ERP
// ----------------------------------------------------------------------------

export class ServicoErpIntegrado {
  private lancamentos: LancamentoFinanceiro[] = [...LANCAMENTOS_INICIAIS];
  private suprimentos: ItemSuprimento[] = [...SUPRIMENTOS_ITENS_INICIAIS];
  private fiscais: DocumentoFiscalErp[] = [...DOCUMENTOS_FISCAIS_INICIAIS];
  private ativos: AtivoPatrimonio[] = [...ATIVOS_PATRIMONIO_INICIAIS];
  private propostas: PropostaComercialErp[] = [...PROPOSTAS_INICIAIS];
  private ordens: OrdemServicoErp[] = [...ORDENS_SERVICO_INICIAIS];

  public obterKpis(unidade: UnidadeNegocio = "todos") {
    const filtrados =
      unidade === "todos" ? this.lancamentos : this.lancamentos.filter((l) => l.unidadeNegocio === unidade);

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

    const saldoOperacionalRealizado = totalRecebido - totalPago;
    const resultadoPrevisto = totalRecebido + totalAReceber - (totalPago + totalAPagar);
    const margemLucroPct = totalRecebido > 0 ? Math.round((saldoOperacionalRealizado / totalRecebido) * 1000) / 10 : 0;

    // Métricas de estoque e patrimônio
    const valorEstoqueTotal = this.suprimentos.reduce((t, s) => t + s.saldoGeral * s.custoMedio, 0);
    const valorPatrimonioTotal = this.ativos.reduce((t, a) => t + a.valorContabilAtual, 0);

    return {
      unidade,
      totalRecebido,
      totalAReceber,
      totalPago,
      totalAPagar,
      saldoOperacionalRealizado,
      resultadoPrevisto,
      margemLucroPct,
      valorEstoqueTotal,
      valorPatrimonioTotal,
      quantidadeLancamentos: filtrados.length,
      pedidosCompraEmAberto: 3,
      nfsEmitidasMes: 12,
    };
  }

  public listarLancamentos(
    filtros: {
      unidade?: UnidadeNegocio;
      tipo?: "receita" | "despesa";
      status?: "pendente" | "pago" | "cancelado";
      busca?: string;
    } = {},
  ) {
    return this.lancamentos.filter((l) => {
      if (filtros.unidade && filtros.unidade !== "todos" && l.unidadeNegocio !== filtros.unidade) return false;
      if (filtros.tipo && l.tipo !== filtros.tipo) return false;
      if (filtros.status && l.status !== filtros.status) return false;
      if (filtros.busca) {
        const q = filtros.busca.toLowerCase();
        const texto =
          `${l.numero} ${l.descricao} ${l.contraparteNome} ${l.categoria} ${l.centroCustoNome}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });
  }

  public criarLancamento(dados: Partial<LancamentoFinanceiro>): LancamentoFinanceiro {
    const id = `lan-${Date.now()}`;
    const numero = `LAN-2026-${Math.floor(100 + Math.random() * 900)}`;
    const novo: LancamentoFinanceiro = {
      id,
      numero,
      unidadeNegocio: dados.unidadeNegocio || "imobiliaria",
      centroCustoId: dados.centroCustoId || "cc-imob-01",
      centroCustoNome: dados.centroCustoNome || "Geral",
      tipo: dados.tipo || "despesa",
      categoria: dados.categoria || "Outros",
      grupoDre: dados.grupoDre || "despesa_operacional",
      descricao: dados.descricao || "Lançamento",
      valor: Number(dados.valor || 0),
      dataCompetencia: dados.dataCompetencia || new Date().toISOString().slice(0, 10),
      dataVencimento: dados.dataVencimento || new Date().toISOString().slice(0, 10),
      status: dados.status || "pendente",
      dataPagamento: dados.status === "pago" ? new Date().toISOString().slice(0, 10) : undefined,
      meioPagamento: dados.meioPagamento,
      contraparteNome: dados.contraparteNome || "Diversos",
      origem: dados.origem || "manual",
      rateio: dados.rateio,
      observacoes: dados.observacoes,
    };
    this.lancamentos.unshift(novo);
    return novo;
  }

  public baixarLancamento(id: string, meio: LancamentoFinanceiro["meioPagamento"]): LancamentoFinanceiro {
    const idx = this.lancamentos.findIndex((l) => l.id === id);
    if (idx === -1) throw new Error("Lançamento não encontrado.");
    this.lancamentos[idx].status = "pago";
    this.lancamentos[idx].dataPagamento = new Date().toISOString().slice(0, 10);
    if (meio) this.lancamentos[idx].meioPagamento = meio;
    return this.lancamentos[idx];
  }

  public calcularDreCompleta(unidade: UnidadeNegocio = "todos") {
    const filtrados =
      unidade === "todos" ? this.lancamentos : this.lancamentos.filter((l) => l.unidadeNegocio === unidade);

    let receitaBruta = 0;
    let deducoesImpostos = 0;
    let custosObrasCmv = 0;
    let despesasOperacionais = 0;
    let despesasMarketing = 0;
    let resultadoFinanceiro = 0;

    for (const l of filtrados) {
      if (l.status === "cancelado") continue;
      if (l.tipo === "receita") {
        receitaBruta += l.valor;
      } else {
        if (l.grupoDre === "deducao" || l.grupoDre === "impostos") deducoesImpostos += l.valor;
        else if (l.grupoDre === "custo_obra") custosObrasCmv += l.valor;
        else if (l.grupoDre === "marketing") despesasMarketing += l.valor;
        else if (l.grupoDre === "financeiro") resultadoFinanceiro += l.valor;
        else despesasOperacionais += l.valor;
      }
    }

    const receitaLiquida = receitaBruta - deducoesImpostos;
    const lucroBruto = receitaLiquida - custosObrasCmv;
    const ebitda = lucroBruto - despesasOperacionais - despesasMarketing;
    const lucroLiquido = ebitda - resultadoFinanceiro;

    const av = (val: number) => (receitaBruta > 0 ? Math.round((val / receitaBruta) * 1000) / 10 : 0);

    return {
      periodo: "Novembro/2026 (Consolidado)",
      unidade,
      linhas: [
        { codigo: "1.0", descricao: "RECEITA OPERACIONAL BRUTA", valor: receitaBruta, av: 100 },
        {
          codigo: "1.1",
          descricao: "(-) Deduções da Receita e Impostos sobre Serviços",
          valor: deducoesImpostos,
          av: av(deducoesImpostos),
        },
        { codigo: "2.0", descricao: "(=) RECEITA OPERACIONAL LÍQUIDA", valor: receitaLiquida, av: av(receitaLiquida) },
        {
          codigo: "3.0",
          descricao: "(-) Custos Diretos de Obras / Insumos / Terrenos",
          valor: custosObrasCmv,
          av: av(custosObrasCmv),
        },
        { codigo: "4.0", descricao: "(=) LUCRO BRUTO (MARGEM DE CONTRIBUIÇÃO)", valor: lucroBruto, av: av(lucroBruto) },
        {
          codigo: "5.0",
          descricao: "(-) Despesas Operacionais e Administrativas",
          valor: despesasOperacionais,
          av: av(despesasOperacionais),
        },
        {
          codigo: "6.0",
          descricao: "(-) Investimentos em Marketing & Estúdio 3D",
          valor: despesasMarketing,
          av: av(despesasMarketing),
        },
        { codigo: "7.0", descricao: "(=) EBITDA / LAJIDA OPERACIONAL", valor: ebitda, av: av(ebitda) },
        {
          codigo: "8.0",
          descricao: "(-) Despesas Financeiras e Bancárias Líquidas",
          valor: resultadoFinanceiro,
          av: av(resultadoFinanceiro),
        },
        { codigo: "9.0", descricao: "(=) LUCRO LÍQUIDO DO EXERCÍCIO", valor: lucroLiquido, av: av(lucroLiquido) },
      ],
    };
  }

  public listarSuprimentos() {
    return this.suprimentos;
  }

  public listarDocumentosFiscais() {
    return this.fiscais;
  }

  public listarAtivos() {
    return this.ativos;
  }

  public listarPropostas() {
    return this.propostas;
  }

  public listarOrdensServico() {
    return this.ordens;
  }
}

export const servicoErp = new ServicoErpIntegrado();
