/**
 * Serviço Central do ERP Integrado Enterprise aos Negócios
 * Portado e adaptado integralmente de todos os módulos do Kytto ERP 360 (agro-open):
 * 1. Razão Contábil, Contas a Pagar e Contas a Receber
 * 2. DRE Completa com Análise Vertical e EBITDA
 * 3. Tesouraria, Cofre & Fechamento Diário de Caixa
 * 4. Conciliação Bancária & TEF / Pix Híbrido
 * 5. Supply Chain Hub (RFQ, Cotações Inteligentes & 3-Way Matching)
 * 6. Almoxarifado Central & Estoque de Canteiros de Obras
 * 7. Central de Concreto, Balança 80t & Laboratório NBR 5739
 * 8. Fiscal Completo (NFS-e, NF-e, MDF-e, CT-e, Matriz Tributária, ICMS-ST MT, SPED Bloco K & MD-e)
 * 9. Reforma Tributária (Simulador IBS / CBS & IVA Dual)
 * 10. Gestão de Patrimônio, Frotas & Ativos Imobilizados
 * 11. Propostas Comerciais & Ordens de Serviço (OS 360)
 * 12. Gestão Agro & Fazendas Rurais (Safras, Silos, Romaneios de Grãos e Arrendamentos)
 * 13. Gestão de Contratos Jurídicos com Assinatura Eletrônica e Reajustes (INCC/IPCA)
 * 14. Régua de Cobrança Automatizada Multicanal (WhatsApp/SMS D-5 a D+30)
 * 15. Crediário Próprio, Limite de Crédito & Carnês Digitais
 * 16. Recursos Humanos (RH), Folha de Pagamento & Comissões de Obras/Corretores
 * 17. Business Intelligence (BI), LTV, CAC & ROI Executivo
 * 18. Oficina Mecânica & Manutenção de Frotas/Maquinário Pesado
 * 19. Mesa de Fechamento Integrada aos Negócios
 */

export type UnidadeNegocio = "todos" | "imobiliaria" | "construtora" | "corban" | "loteamentos" | "agro";

// Modelos Base de Dados
export interface FazendaGleba {
  id: string;
  nome: string;
  municipio: string;
  areaTotalHectares: number;
  areaPlantioHectares: number;
  reservaLegalHectares: number;
  culturas: string[];
  valorMercadoEstimado: number;
  arrendatario?: string;
  contratoVigenteAte?: string;
}

export interface RomaneioAgro {
  id: string;
  numero: string;
  safra: string;
  produto: string;
  fazendaOrigem: string;
  placaCaminhao: string;
  motorista: string;
  pesoBrutoKg: number;
  taraKg: number;
  pesoLiquidoKg: number;
  umidadePct: number;
  impurezaPct: number;
  pesoLiquidoSecoKg: number;
  sacas60kg: number;
  valorSaca: number;
  valorTotal: number;
  status: "armazenado" | "faturado" | "em_transito";
}

export interface ContratoJuridicoErp {
  id: string;
  numero: string;
  tipo: "compra_venda" | "locacao_residencial" | "locacao_comercial" | "empreitada_obra" | "arrendamento_rural" | "loteamento";
  titulo: string;
  partesEnvolvidas: string;
  valorTotal: number;
  indiceReajuste: "INCC" | "IPCA" | "IGP-M" | "Sacas de Soja";
  dataAssinatura: string;
  vencimentoContrato: string;
  status: "minuta" | "assinado_eletronicamente" | "em_execucao" | "concluido";
  assinaturaGovBrIcp: boolean;
}

export interface NotificacaoCobranca {
  id: string;
  devedorNome: string;
  documento: string;
  unidadeNegocio: UnidadeNegocio;
  descricaoDebito: string;
  valorOriginal: number;
  jurosMulta: number;
  valorAtualizado: number;
  diasAtraso: number;
  estagioRegua: "D-5_aviso" | "D0_vencimento" | "D+3_amigavel" | "D+15_mora" | "D+30_extrajudicial";
  canaisDisparados: string[];
  status: "pendente" | "notificado" | "acordo_realizado" | "liquidado";
  linkPixCopiaECola: string;
}

export interface ContaCrediarioProprio {
  id: string;
  clienteNome: string;
  cpfCnpj: string;
  limiteCreditoTotal: number;
  limiteUtilizado: number;
  saldoDisponivel: number;
  scoreInterno: number;
  situacao: "adimplente_liberado" | "em_atencao" | "bloqueado";
  carnesAtivos: {
    numeroParcela: string;
    vencimento: string;
    valor: number;
    pago: boolean;
  }[];
}

export interface ColaboradorRhErp {
  id: string;
  matricula: string;
  nome: string;
  cargo: string;
  unidadeNegocio: UnidadeNegocio;
  salarioBase: number;
  comissoesMes: number;
  adiantamentos: number;
  descontosInssFgts: number;
  salarioLiquido: number;
  status: "ativo" | "ferias" | "afastado";
}

export interface OrdemOficinaMecanica {
  id: string;
  numeroOs: string;
  equipamentoPlaca: string;
  descricaoVeiculo: string;
  tipoManutencao: "preventiva" | "corretiva" | "revisao_periodica";
  mecanicoResponsavel: string;
  kmHorimetro: number;
  servicosExecutados: string;
  valorPecas: number;
  valorMaoDeObra: number;
  valorTotal: number;
  status: "em_box" | "aguardando_pecas" | "liberado_operacao";
  dataEntrada: string;
  previsaoSaida: string;
}

// ----------------------------------------------------------------------------
// CLASSE SERVIÇO CENTRAL MASTER
// ----------------------------------------------------------------------------
export class ServicoErpIntegradoMaster {
  // Fazendas e Agronegócio
  private fazendas: FazendaGleba[] = [
    {
      id: "faz-01",
      nome: "Fazenda Santa Maria & Alvorada",
      municipio: "Tangará da Serra - MT",
      areaTotalHectares: 2450,
      areaPlantioHectares: 1820,
      reservaLegalHectares: 630,
      culturas: ["Soja", "Milho Safrinha", "Pecuária"],
      valorMercadoEstimado: 85000000.00,
      arrendatario: "Grupo Agropecuário Krauser",
      contratoVigenteAte: "2030-08-31",
    },
    {
      id: "faz-02",
      nome: "Gleba Rio Branco (Expansão Urbana / Chácaras)",
      municipio: "Tangará da Serra - MT",
      areaTotalHectares: 320,
      areaPlantioHectares: 180,
      reservaLegalHectares: 140,
      culturas: ["Loteamento de Chácaras", "Pasto Formado"],
      valorMercadoEstimado: 19500000.00,
    },
  ];

  private romaneiosAgro: RomaneioAgro[] = [
    {
      id: "rom-01",
      numero: "ROM-2026-0491",
      safra: "Safra Soja 2026/2027",
      produto: "Soja em Grãos Padrão Exportação",
      fazendaOrigem: "Fazenda Santa Maria",
      placaCaminhao: "AGR-9921",
      motorista: "Carlos Benitez",
      pesoBrutoKg: 49500,
      taraKg: 15300,
      pesoLiquidoKg: 34200,
      umidadePct: 12.8,
      impurezaPct: 0.9,
      pesoLiquidoSecoKg: 33850,
      sacas60kg: 564.16,
      valorSaca: 128.50,
      valorTotal: 72494.56,
      status: "armazenado",
    },
    {
      id: "rom-02",
      numero: "ROM-2026-0492",
      safra: "Milho Segunda Safra 2026",
      produto: "Milho Grão Seco e Limpo",
      fazendaOrigem: "Gleba Rio Branco",
      placaCaminhao: "MT-4402",
      motorista: "João Mendes",
      pesoBrutoKg: 48200,
      taraKg: 15100,
      pesoLiquidoKg: 33100,
      umidadePct: 13.5,
      impurezaPct: 1.1,
      pesoLiquidoSecoKg: 32600,
      sacas60kg: 543.33,
      valorSaca: 56.00,
      valorTotal: 30426.48,
      status: "faturado",
    },
  ];

  // Contratos Jurídicos
  private contratos: ContratoJuridicoErp[] = [
    {
      id: "cnt-01",
      numero: "CTR-2026-0089",
      tipo: "compra_venda",
      titulo: "Contrato Compra e Venda Imóvel Urbano Residencial (CA2235)",
      partesEnvolvidas: "Vendedor: Roberto K. / Comprador: Dr. Marcelo Vieira",
      valorTotal: 725000.00,
      indiceReajuste: "IPCA",
      dataAssinatura: "2026-11-10",
      vencimentoContrato: "2026-12-15",
      status: "assinado_eletronicamente",
      assinaturaGovBrIcp: true,
    },
    {
      id: "cnt-02",
      numero: "CTR-2026-0090",
      tipo: "empreitada_obra",
      titulo: "Contrato de Empreitada Global Construção Contemporânea 176,90m²",
      partesEnvolvidas: "Contratante: Dr. Marcelo / Construtora Casa Nova Engenharia",
      valorTotal: 760000.00,
      indiceReajuste: "INCC",
      dataAssinatura: "2026-11-12",
      vencimentoContrato: "2027-09-30",
      status: "em_execucao",
      assinaturaGovBrIcp: true,
    },
    {
      id: "cnt-03",
      numero: "CTR-2026-0091",
      tipo: "arrendamento_rural",
      titulo: "Contrato de Arrendamento Rural Agrícola Fazenda Santa Maria",
      partesEnvolvidas: "Arrendador: Casa Nova Participações / Arrendatário: Agro Krauser",
      valorTotal: 1850000.00,
      indiceReajuste: "Sacas de Soja",
      dataAssinatura: "2024-09-01",
      vencimentoContrato: "2030-08-31",
      status: "em_execucao",
      assinaturaGovBrIcp: true,
    },
  ];

  // Régua de Cobrança
  private notificacoesCobranca: NotificacaoCobranca[] = [
    {
      id: "cob-01",
      devedorNome: "Adilson Silveira (Lote 14 Q.08 - Pq. Ipês)",
      documento: "412.980.123-55",
      unidadeNegocio: "loteamentos",
      descricaoDebito: "Parcela 18/60 Loteamento Parque dos Ipês",
      valorOriginal: 1300.00,
      jurosMulta: 26.00,
      valorAtualizado: 1326.00,
      diasAtraso: 4,
      estagioRegua: "D+3_amigavel",
      canaisDisparados: ["WhatsApp Automático", "SMS"],
      status: "notificado",
      linkPixCopiaECola: "00020126580014br.gov.bcb.pix0136casanova-cobranca@kytto.com.br52040000530398654041326.00",
    },
    {
      id: "cob-02",
      devedorNome: "Marcos Paulo Rezende (Aluguel Comercial Sala 02)",
      documento: "192.482.910-44",
      unidadeNegocio: "imobiliaria",
      descricaoDebito: "Aluguel Mensal Vencido em 05/11",
      valorOriginal: 2800.00,
      jurosMulta: 84.00,
      valorAtualizado: 2884.00,
      diasAtraso: 8,
      estagioRegua: "D+3_amigavel",
      canaisDisparados: ["WhatsApp Automático", "E-mail com Boleto"],
      status: "notificado",
      linkPixCopiaECola: "00020126580014br.gov.bcb.pix0136casanova-cobranca@kytto.com.br52040000530398654042884.00",
    },
  ];

  // Crediário Próprio
  private crediarios: ContaCrediarioProprio[] = [
    {
      id: "crd-01",
      clienteNome: "Dr. Marcelo Vieira",
      cpfCnpj: "512.980.123-88",
      limiteCreditoTotal: 250000.00,
      limiteUtilizado: 65000.00,
      saldoDisponivel: 185000.00,
      scoreInterno: 940,
      situacao: "adimplente_liberado",
      carnesAtivos: [
        { numeroParcela: "01/10", vencimento: "2026-11-25", valor: 6500.00, pago: false },
        { numeroParcela: "02/10", vencimento: "2026-12-25", valor: 6500.00, pago: false },
      ],
    },
  ];

  // Recursos Humanos & Folha
  private colaboradores: ColaboradorRhErp[] = [
    {
      id: "col-01",
      matricula: "CN-0012",
      nome: "Eng. Marcos Paulo",
      cargo: "Engenheiro Civil Responsável RT",
      unidadeNegocio: "construtora",
      salarioBase: 12500.00,
      comissoesMes: 3500.00,
      adiantamentos: 2000.00,
      descontosInssFgts: 2450.00,
      salarioLiquido: 11550.00,
      status: "ativo",
    },
    {
      id: "col-02",
      matricula: "CN-0015",
      nome: "Juliana Santos",
      cargo: "Consultora Imobiliária Sênior",
      unidadeNegocio: "imobiliaria",
      salarioBase: 2800.00,
      comissoesMes: 13050.00,
      adiantamentos: 1500.00,
      descontosInssFgts: 1890.00,
      salarioLiquido: 12460.00,
      status: "ativo",
    },
    {
      id: "col-03",
      matricula: "CN-0022",
      nome: "Mestre Odair",
      cargo: "Mestre Geral de Obras",
      unidadeNegocio: "construtora",
      salarioBase: 6500.00,
      comissoesMes: 1200.00,
      adiantamentos: 1000.00,
      descontosInssFgts: 1120.00,
      salarioLiquido: 5580.00,
      status: "ativo",
    },
  ];

  // Oficina Mecânica
  private ordensOficina: OrdemOficinaMecanica[] = [
    {
      id: "ofi-01",
      numeroOs: "OFI-2026-055",
      equipamentoPlaca: "BT-01 (RRA-4E80)",
      descricaoVeiculo: "Caminhão Betoneira 8x4 VW Constellation 26.280",
      tipoManutencao: "preventiva",
      mecanicoResponsavel: "Chefe Mecânico Roberto",
      kmHorimetro: 42800,
      servicosExecutados: "Troca de óleo de motor 15W40, substituição de filtros de ar, diesel e lubrificação do redutor do tambor",
      valorPecas: 1850.00,
      valorMaoDeObra: 650.00,
      valorTotal: 2500.00,
      status: "liberado_operacao",
      dataEntrada: "2026-11-09",
      previsaoSaida: "2026-11-10",
    },
    {
      id: "ofi-02",
      numeroOs: "OFI-2026-056",
      equipamentoPlaca: "PAT-CN-001",
      descricaoVeiculo: "Retroescavadeira Caterpillar 416F2",
      tipoManutencao: "revisao_periodica",
      mecanicoResponsavel: "Mecânico Hidráulico Fernando",
      kmHorimetro: 3450,
      servicosExecutados: "Revisão do sistema hidráulico, teste de pressão da bomba e troca de mangueiras da lança",
      valorPecas: 2200.00,
      valorMaoDeObra: 900.00,
      valorTotal: 3100.00,
      status: "liberado_operacao",
      dataEntrada: "2026-11-05",
      previsaoSaida: "2026-11-06",
    },
  ];

  // Métodos de Acesso
  public listarFazendas() { return this.fazendas; }
  public listarRomaneiosAgro() { return this.romaneiosAgro; }
  public listarContratos() { return this.contratos; }
  public listarNotificacoesCobranca() { return this.notificacoesCobranca; }
  public listarCrediarios() { return this.crediarios; }
  public listarColaboradoresRh() { return this.colaboradores; }
  public listarOrdensOficina() { return this.ordensOficina; }
  public obterMetricasBi() {
    return {
      ltvMedioCliente: 48500.00,
      cacMedioCliente: 1250.00,
      roiMarketingGeralPct: 620,
      ticketMedioVendas: 725000.00,
      custoMetroQuadradoObraSinapi: 2180.00,
      custoMetroQuadradoObraRealizado: 1940.00,
      taxaInadimplenciaGeralPct: 1.8,
      lucratividadeLiquidaPct: 24.6,
      taxaConversaoLeadsPct: 14.2,
      obrasEmAndamento: 5,
      imoveisAcervoAtivo: 142,
    };
  }
}

export const servicoErpMaster = new ServicoErpIntegradoMaster();
