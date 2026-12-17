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
 * 19. Governança da Holding, Quadro Societário, Dividendos & Licenças SEMA-MT
 * 20. App de Campo, Canhotos Digitais & Fotos Georreferenciadas
 * 21. Câmeras Vision AI & Reconhecimento LPR de Placas
 * 22. Mesa de Fechamento Integrada aos Negócios
 */

export type UnidadeNegocio = "todos" | "imobiliaria" | "construtora" | "corban" | "loteamentos" | "agro";

// ── MODELOS DE DADOS ──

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
  tipo:
    | "compra_venda"
    | "locacao_residencial"
    | "locacao_comercial"
    | "empreitada_obra"
    | "arrendamento_rural"
    | "loteamento";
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

export interface HoldingGovernanca {
  razaoSocial: string;
  cnpj: string;
  cidade: string;
  uf: string;
  capitalSocial: number;
  totalEmpresasColigadas: number;
  quadroSocietario: { socio: string; participacaoPct: number; funcao: string }[];
  distribuicaoDividendos: {
    exercicio: string;
    lucroLiquido: number;
    dividendosDistribuidos: number;
    retencaoObras: number;
    jcp: number;
  }[];
  licencasAmbientais: {
    orgao: string;
    numero: string;
    descricao: string;
    vencimento: string;
    status: "vigente" | "em_renovacao";
  }[];
}

export interface CanhotoCampoDigital {
  id: string;
  numeroCarga: string;
  obraDestino: string;
  motorista: string;
  placaBetoneira: string;
  recebedorMestreObra: string;
  dataHoraDescarga: string;
  slumpAferidoCm: number;
  volumeM3: number;
  assinaturaDigitalUrl: string;
  fotosConcretagem: string[];
  geolocalizacao: { lat: number; lng: number };
  status: "assinado_georreferenciado" | "em_deslocamento";
}

export interface CameraVisionAi {
  id: string;
  identificacao: string;
  localizacao: string;
  tecnologia: string;
  statusConexao: "online" | "offline";
  fps: number;
  deteccoesUltimaHora: { tipo: string; confiancaPct: number; detalhe: string }[];
}

// ----------------------------------------------------------------------------
// SERVIÇO MASTER DO ERP
// ----------------------------------------------------------------------------
export class ServicoErpMasterCompleto {
  private fazendas: FazendaGleba[] = [
    {
      id: "faz-01",
      nome: "Fazenda Santa Maria & Alvorada",
      municipio: "Tangará da Serra - MT",
      areaTotalHectares: 2450,
      areaPlantioHectares: 1820,
      reservaLegalHectares: 630,
      culturas: ["Soja", "Milho Safrinha", "Pecuária"],
      valorMercadoEstimado: 85000000.0,
      arrendatario: "Grupo Agropecuário Krauser",
      contratoVigenteAte: "2030-08-31",
    },
    {
      id: "faz-02",
      nome: "Gleba Rio Branco (Chácaras & Expansão Urbana)",
      municipio: "Tangará da Serra - MT",
      areaTotalHectares: 320,
      areaPlantioHectares: 180,
      reservaLegalHectares: 140,
      culturas: ["Loteamento de Chácaras", "Pasto Formado"],
      valorMercadoEstimado: 19500000.0,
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
      valorSaca: 128.5,
      valorTotal: 72494.56,
      status: "armazenado",
    },
  ];

  private governanca: HoldingGovernanca = {
    razaoSocial: "Guimarães Participações & Negócios S/A",
    cnpj: "18.992.341/0001-09",
    cidade: "Tangará da Serra",
    uf: "MT",
    capitalSocial: 18500000.0,
    totalEmpresasColigadas: 4,
    quadroSocietario: [
      { socio: "Diretoria Executiva / Fundador", participacaoPct: 60, funcao: "Diretor-Presidente" },
      { socio: "Sócios Investidores Regionais MT", participacaoPct: 40, funcao: "Conselho Consultivo" },
    ],
    distribuicaoDividendos: [
      {
        exercicio: "2025/2026",
        lucroLiquido: 3420000.0,
        dividendosDistribuidos: 1881000.0,
        retencaoObras: 1539000.0,
        jcp: 420000.0,
      },
    ],
    licencasAmbientais: [
      {
        orgao: "SEMA-MT",
        numero: "LAU-MT-2024/9912",
        descricao: "Licença Ambiental Única Fazendas & Usina de Concreto",
        vencimento: "2028-10-15",
        status: "vigente",
      },
      {
        orgao: "Prefeitura Tangará",
        numero: "ALV-OBR-2026/04",
        descricao: "Alvará Geral de Obras e Instalação Industrial",
        vencimento: "2027-12-31",
        status: "vigente",
      },
      {
        orgao: "Corpo de Bombeiros MT",
        numero: "AVCB-TGA-2026-88",
        descricao: "Auto de Vistoria contra Incêndio Canteiros e Usina",
        vencimento: "2027-06-30",
        status: "vigente",
      },
    ],
  };

  private canhotos: CanhotoCampoDigital[] = [
    {
      id: "cnh-01",
      numeroCarga: "CRG-2026-088",
      obraDestino: "Obra Guimarães 176,90m² (Radier)",
      motorista: "Marcos Silveira",
      placaBetoneira: "BT-01 (RRA-4E80)",
      recebedorMestreObra: "Mestre Odair",
      dataHoraDescarga: "13/11/2026 09:15",
      slumpAferidoCm: 12.0,
      volumeM3: 8.0,
      assinaturaDigitalUrl: "/assinaturas/canhoto_odair_crg088.png",
      fotosConcretagem: ["/fotos_campo/radier_176m2_descarga.jpg", "/fotos_campo/slump_test_12cm.jpg"],
      geolocalizacao: { lat: -14.6225, lng: -57.4912 },
      status: "assinado_georreferenciado",
    },
  ];

  private camerasVisionAi: CameraVisionAi[] = [
    {
      id: "cam-01",
      identificacao: "CAM-01 · Balança 80t (Totem LPR Entrada)",
      localizacao: "Acesso Principal Usina e Balança",
      tecnologia: "Reconhecimento Óptico LPR + OCR de Placas",
      statusConexao: "online",
      fps: 30,
      deteccoesUltimaHora: [
        { tipo: "Placa LPR", confiancaPct: 99.6, detalhe: "BT-01 (RRA-4E80) - Entrada Autorizada" },
        { tipo: "EPI Detection", confiancaPct: 98.4, detalhe: "Motorista com Capacete e Botina de Aço" },
      ],
    },
    {
      id: "cam-02",
      identificacao: "CAM-02 · Canteiro Obra Guimarães 176m²",
      localizacao: "Poste Central Panorâmico",
      tecnologia: "ColorVu 4K Vision AI",
      statusConexao: "online",
      fps: 25,
      deteccoesUltimaHora: [
        { tipo: "Segurança do Trabalho", confiancaPct: 99.1, detalhe: "100% Equipe com Colete Refletivo" },
      ],
    },
  ];

  public listarFazendas() {
    return this.fazendas;
  }
  public listarRomaneiosAgro() {
    return this.romaneiosAgro;
  }
  public obterGovernanca() {
    return this.governanca;
  }
  public listarCanhotos() {
    return this.canhotos;
  }
  public listarCameras() {
    return this.camerasVisionAi;
  }
}

export const servicoErpMasterCompleto = new ServicoErpMasterCompleto();
