/**
 * Gestão e Persistência de Parceiros & Prestadores Credenciados - Resolve Casa Nova
 * Tangará da Serra (MT) · Grupo Casa Nova & Kytto
 */

export interface CertificacoesParceiro {
  nr10?: boolean;
  nr35?: boolean;
  cnh?: boolean;
  certidaoMei?: boolean;
  antecedentesLimpos?: boolean;
}

export interface ParceiroPrestador {
  id: string;
  protocolo: string;
  tipoPessoa: "fisica" | "juridica" | "mei";
  nomeCompleto: string;
  cpfCnpj: string;
  razaoSocial?: string;
  whatsapp: string;
  email: string;
  especialidades: string[];
  bairrosAtendimento: string[];
  possuiVeiculo: boolean;
  tipoVeiculo: "moto" | "carro" | "utilitario" | "nenhum";
  possuiFerramentas: "completas" | "parciais" | "nenhuma";
  anosExperiencia: number;
  chavePix: string;
  tipoChavePix: "cpf_cnpj" | "celular" | "email" | "aleatoria";
  descricaoExperiencia?: string;
  status: "pendente_homologacao" | "homologado_ativo" | "em_analise" | "bloqueado";
  cadastradoEm: string;
  homologadoEm?: string;
  avaliacoesMedia?: number;
  totalAtendimentos?: number;
  observacoesInternas?: string;

  // COMPLEMENTO DE CADASTRO BACKOFFICE
  percentualComissaoPrestador?: number; // ex: 85 (85% para o prestador / 15% taxa da Casa Nova)
  limiteCreditoAlmoxarifado?: number; // ex: 3000.00
  certificacoes?: CertificacoesParceiro;
  classificacaoNivel?: "ouro" | "prata" | "bronze";
  escalaPlantao24h?: boolean;
  observacoesBackoffice?: string;
  documentosAprovadosPor?: string;
}

export interface PecaRetiradaAlmoxarifado {
  id: string;
  codigo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorTotal: number;
  retiradaEm: string;
  almoxarifado: string;
  statusCobranca: "a_pagar_pelo_parceiro" | "debitado_do_faturamento" | "pago_direto";
  notaFiscalOuRequisicao: string;
}

export interface OrdemServicoParceiro {
  id: string;
  numeroOs: string;
  parceiroId: string;
  tecnicoNome?: string;
  clienteNome: string;
  clienteTelefone: string;
  bairro: string;
  endereco: string;
  categoria: string;
  descricaoServico: string;
  dataAgendada: string;
  horario: string;
  status: "em_deslocamento" | "em_andamento" | "aguardando_pecas" | "concluida" | "aberta_disponivel";
  valorMaoDeObra: number; // Faturamento Bruto de Mão de Obra
  percentualComissao?: number; // ex: 85
  comissaoLiquida?: number; // ex: valorMaoDeObra * 0.85
  taxaRetencaoPlataforma?: number; // ex: valorMaoDeObra * 0.15
  pecasRetiradas: PecaRetiradaAlmoxarifado[]; // Faturamento A PAGAR pelo parceiro (peças retiradas na Casa Nova)
  laudoTecnico?: string;
  concluidaEm?: string;
  comprovantePixUrl?: string;
  prazoGarantiaDias?: number;
  avaliacaoCliente?: {
    estrelas: number;
    comentario: string;
    avaliadoEm: string;
  };
  observacoes?: string;
}

export interface ItemAgendaAdmin {
  id: string;
  horario: string;
  data: string;
  numeroOs: string;
  clienteNome: string;
  clienteTelefone: string;
  bairro: string;
  endereco: string;
  servico: string;
  tecnicoDesignado: string;
  tecnicoCelular: string;
  status: "agendado" | "a_caminho" | "em_execucao" | "concluido";
  valorMaoDeObra: number;
}

const CHAVE_STORAGE = "casanova_resolve_parceiros_prestadores_v1";
const CHAVE_STORAGE_ORDENS = "casanova_resolve_parceiros_ordens_v1";
const CHAVE_USUARIO_LOGADO = "casanova_resolve_usuario_logado_v1";

export const ESPECIALIDADES_HOMOLOGADAS = [
  "Eletricista Residencial / Predial (NR-10)",
  "Encanador & Instalações Hidráulicas (Samae)",
  "Pedreiro & Alvenaria Estrutural",
  "Pintor Imobiliário & Acabamento Fino",
  "Técnico de Climatização & Ar-Condicionado (Inverter, 42°C TGA)",
  "Montador de Móveis & Esquadrias",
  "Serralheiro & Soldador",
  "Calheiro & Telhadista",
  "Gesseiro & Drywall",
  "Vidraceiro & Box Blindex",
  "Poço Artesiano & Bombas Submersas",
  "Jardineiro & Paisagista",
  "Limpeza Pós-Obra & Higienização",
  "Mestre de Obras & Construtor",
  "Instalador de Fechaduras Digitais & CFTV",
];

export const PARCEIROS_INICIAIS: ParceiroPrestador[] = [
  {
    id: "parc-101",
    protocolo: "PARC-2026-00101",
    tipoPessoa: "mei",
    nomeCompleto: "Marcos Vinicius de Oliveira",
    cpfCnpj: "41.982.341/0001-92",
    razaoSocial: "MV Climatização & Elétrica MEI",
    whatsapp: "65999881122",
    email: "marcos.clima.tga@gmail.com",
    especialidades: [
      "Técnico de Climatização & Ar-Condicionado (Inverter, 42°C TGA)",
      "Eletricista Residencial / Predial (NR-10)",
    ],
    bairrosAtendimento: ["Centro Comercial", "Jardim Europa", "Vila Alta", "Toda Tangará da Serra"],
    possuiVeiculo: true,
    tipoVeiculo: "utilitario",
    possuiFerramentas: "completas",
    anosExperiencia: 8,
    chavePix: "41982341000192",
    tipoChavePix: "cpf_cnpj",
    descricaoExperiencia: "Especialista em climatização inverter, carga de gás R-410A e padrões Energisa MT.",
    status: "homologado_ativo",
    cadastradoEm: "10/11/2026 09:30",
    homologadoEm: "10/11/2026 14:00",
    avaliacoesMedia: 4.9,
    totalAtendimentos: 24,
    observacoesInternas: "Credenciamento aprovado com NR-10 e NR-35 válidas até 2027.",
    percentualComissaoPrestador: 85,
    limiteCreditoAlmoxarifado: 5000.0,
    classificacaoNivel: "ouro",
    escalaPlantao24h: true,
    certificacoes: {
      nr10: true,
      nr35: true,
      cnh: true,
      certidaoMei: true,
      antecedentesLimpos: true,
    },
    documentosAprovadosPor: "Coordenação Técnica Casa Nova (Eng. Rogério)",
    observacoesBackoffice: "Técnico Ouro com oficina móvel própria em Tangará da Serra. Pontualidade 100%.",
  },
  {
    id: "parc-102",
    protocolo: "PARC-2026-00102",
    tipoPessoa: "fisica",
    nomeCompleto: "Antônio Carlos Ferreira",
    cpfCnpj: "654.321.987-00",
    whatsapp: "65996654321",
    email: "antonio.ferreira.obras@outlook.com",
    especialidades: ["Pedreiro & Alvenaria Estrutural", "Pintor Imobiliário & Acabamento Fino"],
    bairrosAtendimento: ["Tarumã", "Cidade Alta", "Tangará II", "Jardim Tarumã"],
    possuiVeiculo: true,
    tipoVeiculo: "carro",
    possuiFerramentas: "completas",
    anosExperiencia: 15,
    chavePix: "65996654321",
    tipoChavePix: "celular",
    descricaoExperiencia: "Construção civil pesada, assentamento de porcelanato 120x120 e reboco fino.",
    status: "homologado_ativo",
    cadastradoEm: "12/11/2026 11:15",
    homologadoEm: "12/11/2026 16:30",
    avaliacoesMedia: 4.8,
    totalAtendimentos: 19,
    observacoesInternas: "Excelente histórico de entregas em obras residenciais no Tarumã.",
    percentualComissaoPrestador: 85,
    limiteCreditoAlmoxarifado: 3500.0,
    classificacaoNivel: "ouro",
    escalaPlantao24h: false,
    certificacoes: {
      nr10: false,
      nr35: true,
      cnh: true,
      certidaoMei: false,
      antecedentesLimpos: true,
    },
    documentosAprovadosPor: "Coordenação Técnica Casa Nova",
    observacoesBackoffice: "Profissional sênior de alvenaria. Referência em acabamentos no Jardim Tarumã.",
  },
  {
    id: "parc-103",
    protocolo: "PARC-2026-00103",
    tipoPessoa: "juridica",
    nomeCompleto: "Rodrigo Gonçalves",
    cpfCnpj: "32.456.789/0001-10",
    razaoSocial: "R. Gonçalves Soluções Hidráulicas & Elétricas EIRELI",
    whatsapp: "65900000001",
    email: "rodrigo.goncalves@kytto.com.br",
    especialidades: ["Encanador & Instalações Hidráulicas (Samae)", "Instalador de Fechaduras Digitais & CFTV"],
    bairrosAtendimento: ["Toda Tangará da Serra"],
    possuiVeiculo: true,
    tipoVeiculo: "utilitario",
    possuiFerramentas: "completas",
    anosExperiencia: 12,
    chavePix: "65900000001",
    tipoChavePix: "celular",
    descricaoExperiencia: "Redes hidráulicas prediais, barriletes, caixas d'água e automação de controle de acesso.",
    status: "homologado_ativo",
    cadastradoEm: "15/11/2026 14:00",
    homologadoEm: "15/11/2026 14:30",
    avaliacoesMedia: 5.0,
    totalAtendimentos: 7,
    observacoesInternas: "Parceiro homologado prioritário para atendimentos do balcão e condomínios.",
    percentualComissaoPrestador: 90,
    limiteCreditoAlmoxarifado: 6000.0,
    classificacaoNivel: "ouro",
    escalaPlantao24h: true,
    certificacoes: {
      nr10: true,
      nr35: true,
      cnh: true,
      certidaoMei: true,
      antecedentesLimpos: true,
    },
    documentosAprovadosPor: "Diretoria Kytto & Casa Nova",
    observacoesBackoffice: "Parceiro Estratégico Master. Líder de rede de suprimentos e atendimento prioritário.",
  },
  {
    id: "parc-104",
    protocolo: "PARC-2026-00104",
    tipoPessoa: "mei",
    nomeCompleto: "Cleber Silva Santos",
    cpfCnpj: "51.123.456/0001-88",
    razaoSocial: "Cleber Montagens & Reparos MEI",
    whatsapp: "65998123456",
    email: "cleber.montador@yahoo.com.br",
    especialidades: ["Montador de Móveis & Esquadrias", "Calheiro & Telhadista"],
    bairrosAtendimento: ["Centro Comercial", "Vila Alta", "Jardim Europa"],
    possuiVeiculo: true,
    tipoVeiculo: "moto",
    possuiFerramentas: "completas",
    anosExperiencia: 6,
    chavePix: "cleber.montador@yahoo.com.br",
    tipoChavePix: "email",
    descricaoExperiencia: "Montagem de cozinhas planejadas, armários, conserto de calhas e rufos metálicos.",
    status: "pendente_homologacao",
    cadastradoEm: "16/11/2026 08:20",
    avaliacoesMedia: 0,
    totalAtendimentos: 0,
    observacoesInternas: "Cadastro recebido pelo portal público. Aguardando conferência de CNH e certidão MEI.",
    percentualComissaoPrestador: 80,
    limiteCreditoAlmoxarifado: 1500.0,
    classificacaoNivel: "prata",
    escalaPlantao24h: false,
    certificacoes: {
      nr10: false,
      nr35: true,
      cnh: true,
      certidaoMei: true,
      antecedentesLimpos: false,
    },
    observacoesBackoffice: "Aguardando certidão de antecedentes e vistoria de ferramentas.",
  },
];

export const ORDENS_PARCEIROS_INICIAIS: OrdemServicoParceiro[] = [
  // Ordens de Marcos Vinicius (parc-101)
  {
    id: "os-parc-101-1",
    numeroOs: "OS-2026-0842",
    parceiroId: "parc-101",
    tecnicoNome: "Marcos Vinicius de Oliveira",
    clienteNome: "Dr. Marcelo Arantes",
    clienteTelefone: "(65) 99981-4433",
    bairro: "Centro Comercial",
    endereco: "Av. Brasil, 1420 - Sala 402",
    categoria: "Eletricista Residencial / Predial (NR-10)",
    descricaoServico:
      "Substituição completa de disjuntores gerais no quadro de distribuição e balanceamento de fases para ar-condicionado.",
    dataAgendada: "16/11/2026",
    horario: "09:00",
    status: "concluida",
    valorMaoDeObra: 450.0,
    percentualComissao: 85,
    comissaoLiquida: 382.5,
    taxaRetencaoPlataforma: 67.5,
    pecasRetiradas: [
      {
        id: "peca-1",
        codigo: "ELET-DISJ-32A",
        descricao: "Disjuntor Bipolar 32A DIN Curva C Siemens",
        quantidade: 2,
        unidade: "UN",
        valorUnitario: 42.0,
        valorTotal: 84.0,
        retiradaEm: "16/11/2026 08:30",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0312",
      },
      {
        id: "peca-2",
        codigo: "ELET-CABO-6MM",
        descricao: "Cabo de Cobre Flexível 6.0mm² 750V Azul/Preto Sil (rolo fracionado)",
        quantidade: 20,
        unidade: "MT",
        valorUnitario: 6.8,
        valorTotal: 136.0,
        retiradaEm: "16/11/2026 08:30",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0312",
      },
    ],
    laudoTecnico:
      "Quadro revisado e torqueado conforme NBR 5410. Disjuntores Siemens instalados e circuito do ar testado sob carga.",
    concluidaEm: "16/11/2026 11:45",
    prazoGarantiaDias: 90,
    avaliacaoCliente: {
      estrelas: 5,
      comentario: "Excelente profissional! Chegou na hora marcada na Av. Brasil e resolveu o desarmamento do quadro.",
      avaliadoEm: "16/11/2026 12:10",
    },
  },
  {
    id: "os-parc-101-2",
    numeroOs: "OS-2026-0850",
    parceiroId: "parc-101",
    tecnicoNome: "Marcos Vinicius de Oliveira",
    clienteNome: "Juliana Mendes Silva",
    clienteTelefone: "(65) 99655-2211",
    bairro: "Jardim Europa",
    endereco: "Rua Bélgica, 310 - Residencial Europa",
    categoria: "Técnico de Climatização & Ar-Condicionado (Inverter, 42°C TGA)",
    descricaoServico:
      "Instalação de Ar-Condicionado Split 18.000 BTUs Inverter com linha frigorígena em cobre e vácuo com vacuômetro.",
    dataAgendada: "16/11/2026",
    horario: "14:00",
    status: "em_andamento",
    valorMaoDeObra: 680.0,
    percentualComissao: 85,
    comissaoLiquida: 578.0,
    taxaRetencaoPlataforma: 102.0,
    pecasRetiradas: [
      {
        id: "peca-3",
        codigo: "CLIM-KIT-COBRE-18K",
        descricao: "Kit Instalação Tubo de Cobre 1/4 e 1/2 Isolado 3 Metros",
        quantidade: 1,
        unidade: "KIT",
        valorUnitario: 210.0,
        valorTotal: 210.0,
        retiradaEm: "16/11/2026 13:15",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0319",
      },
      {
        id: "peca-4",
        codigo: "CLIM-SUPORTE-COND",
        descricao: "Suporte Condensadora Ar 18k/24k Chapa Galvanizada Reforçada",
        quantidade: 1,
        unidade: "PAR",
        valorUnitario: 68.0,
        valorTotal: 68.0,
        retiradaEm: "16/11/2026 13:15",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0319",
      },
      {
        id: "peca-5",
        codigo: "CLIM-GAS-R410A",
        descricao: "Fluido Refrigerante Ecológico R-410A DAC (kg complementar)",
        quantidade: 1,
        unidade: "KG",
        valorUnitario: 115.0,
        valorTotal: 115.0,
        retiradaEm: "16/11/2026 13:15",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0319",
      },
    ],
    prazoGarantiaDias: 120,
  },
  {
    id: "os-parc-101-3",
    numeroOs: "OS-2026-0863",
    parceiroId: "parc-101",
    tecnicoNome: "Marcos Vinicius de Oliveira",
    clienteNome: "Roberto Nishimura",
    clienteTelefone: "(65) 99877-3322",
    bairro: "Vila Alta",
    endereco: "Rua 18, 540",
    categoria: "Técnico de Climatização & Ar-Condicionado (Inverter, 42°C TGA)",
    descricaoServico:
      "Higienização profunda bactericida com lavadora de pressão e limpeza de serpentina em 2 Splits residenciais.",
    dataAgendada: "17/11/2026",
    horario: "08:30",
    status: "aguardando_pecas",
    valorMaoDeObra: 380.0,
    percentualComissao: 85,
    comissaoLiquida: 323.0,
    taxaRetencaoPlataforma: 57.0,
    pecasRetiradas: [
      {
        id: "peca-6",
        codigo: "CLIM-SPRA-BACT",
        descricao: "Spray Limpa Ar-Condicionado Bactericida & Fungicida 300ml",
        quantidade: 2,
        unidade: "UN",
        valorUnitario: 24.0,
        valorTotal: 48.0,
        retiradaEm: "16/11/2026 15:00",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0325",
      },
    ],
    prazoGarantiaDias: 90,
  },

  // Ordens de Rodrigo Gonçalves (parc-103)
  {
    id: "os-parc-103-914",
    numeroOs: "OS-2026-914",
    parceiroId: "parc-103",
    tecnicoNome: "Rodrigo Gonçalves",
    clienteNome: "Cliente Agendamento Resolve",
    clienteTelefone: "(14) 99746-****",
    bairro: "Centro Comercial",
    endereco: "Avenida dos Manacás, 1937",
    categoria: "Encanador & Instalações Hidráulicas (Samae)",
    descricaoServico:
      "Conserto de Torneira Pingando, Sifão ou Registro (Protocolo CN-1811-6490 / RES-382E5C). Agendamento confirmado via Loja Resolve Pública.",
    dataAgendada: "19/11/2026",
    horario: "08:00 às 10:00",
    status: "em_andamento",
    valorMaoDeObra: 142.5,
    percentualComissao: 90,
    comissaoLiquida: 128.25,
    taxaRetencaoPlataforma: 14.25,
    pecasRetiradas: [],
    prazoGarantiaDias: 90,
  },
  {
    id: "os-parc-103-1",
    numeroOs: "OS-2026-0839",
    parceiroId: "parc-103",
    tecnicoNome: "Rodrigo Gonçalves",
    clienteNome: "Carlos Eduardo Nogueira",
    clienteTelefone: "(65) 99912-3344",
    bairro: "Parque do Bosque",
    endereco: "Rua dos Ipês, 88",
    categoria: "Encanador & Instalações Hidráulicas (Samae)",
    descricaoServico:
      "Instalação de bomba pressurizadora na saída da caixa d'água e substituição de registro geral de gaveta 1 polegada.",
    dataAgendada: "15/11/2026",
    horario: "10:00",
    status: "concluida",
    valorMaoDeObra: 580.0,
    percentualComissao: 90,
    comissaoLiquida: 522.0,
    taxaRetencaoPlataforma: 58.0,
    pecasRetiradas: [
      {
        id: "peca-7",
        codigo: "HIDR-BOMB-LOREN-120W",
        descricao: "Bomba Pressurizadora Automática Lorenzetti PL-20 120W",
        quantidade: 1,
        unidade: "UN",
        valorUnitario: 380.0,
        valorTotal: 380.0,
        retiradaEm: "15/11/2026 09:20",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0298",
      },
      {
        id: "peca-8",
        codigo: "HIDR-VALV-RET-1POL",
        descricao: "Válvula de Retenção Horizontal Docol Latão 1 Polegada",
        quantidade: 1,
        unidade: "UN",
        valorUnitario: 95.0,
        valorTotal: 95.0,
        retiradaEm: "15/11/2026 09:20",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0298",
      },
    ],
    laudoTecnico:
      "Bomba pressurizadora instalada com bypass de segurança. Pressão de rede ajustada para 1,8 bar em todos os pontos.",
    concluidaEm: "15/11/2026 13:00",
    prazoGarantiaDias: 120,
    avaliacaoCliente: {
      estrelas: 5,
      comentario:
        "Serviço perfeito. A pressão da água nos chuveiros aumentou 100%. Super recomendo a Casa Nova Resolve!",
      avaliadoEm: "15/11/2026 14:20",
    },
  },
  {
    id: "os-parc-103-2",
    numeroOs: "OS-2026-0858",
    parceiroId: "parc-103",
    tecnicoNome: "Rodrigo Gonçalves",
    clienteNome: "Fernanda Castilho",
    clienteTelefone: "(65) 99933-7766",
    bairro: "Tarumã",
    endereco: "Av. Inácio Gomes, 432",
    categoria: "Instalador de Fechaduras Digitais & CFTV",
    descricaoServico:
      "Instalação e configuração de fechadura biométrica Wi-Fi com maçaneta reversível e integração com Alexa.",
    dataAgendada: "16/11/2026",
    horario: "15:30",
    status: "em_andamento",
    valorMaoDeObra: 390.0,
    percentualComissao: 90,
    comissaoLiquida: 351.0,
    taxaRetencaoPlataforma: 39.0,
    pecasRetiradas: [
      {
        id: "peca-9",
        codigo: "SEG-FECH-INTEL-FR220",
        descricao: "Fechadura Digital Biométrica Smart Wi-Fi Intelbras IFR 7000",
        quantidade: 1,
        unidade: "UN",
        valorUnitario: 540.0,
        valorTotal: 540.0,
        retiradaEm: "16/11/2026 14:40",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0322",
      },
      {
        id: "peca-10",
        codigo: "SEG-PILHAS-ALC",
        descricao: "Kit 4 Pilhas Alcalinas AA Longa Duração Duracell",
        quantidade: 1,
        unidade: "KIT",
        valorUnitario: 32.0,
        valorTotal: 32.0,
        retiradaEm: "16/11/2026 14:40",
        almoxarifado: "Almoxarifado Central Casa Nova Tangará",
        statusCobranca: "a_pagar_pelo_parceiro",
        notaFiscalOuRequisicao: "REQ-ALMOX-2026-0322",
      },
    ],
    prazoGarantiaDias: 90,
  },

  // Ordens Disponíveis no Mural
  {
    id: "os-disp-1",
    numeroOs: "OS-2026-0870",
    parceiroId: "",
    clienteNome: "Condomínio Residencial Tangará",
    clienteTelefone: "(65) 3326-1919",
    bairro: "Tarumã",
    endereco: "Rua das Palmeiras, 100",
    categoria: "Calheiro & Telhadista",
    descricaoServico:
      "Reparo de rufos metálicos e troca de 12 telhas de fibrocimento 6mm quebradas após chuva e temporal de vento em Tangará.",
    dataAgendada: "17/11/2026",
    horario: "08:00",
    status: "aberta_disponivel",
    valorMaoDeObra: 480.0,
    pecasRetiradas: [],
    prazoGarantiaDias: 90,
  },
  {
    id: "os-disp-2",
    numeroOs: "OS-2026-0871",
    parceiroId: "",
    clienteNome: "Comercial de Grãos Pioneiro",
    clienteTelefone: "(65) 3325-8800",
    bairro: "Distrito Industrial",
    endereco: "Rodovia MT-358, km 04",
    categoria: "Encanador & Instalações Hidráulicas (Samae)",
    descricaoServico:
      "Troca de registro gaveta 2 polegadas na entrada do cavalete e conserto de vazamento oculto no subsolo.",
    dataAgendada: "17/11/2026",
    horario: "13:30",
    status: "aberta_disponivel",
    valorMaoDeObra: 620.0,
    pecasRetiradas: [],
    prazoGarantiaDias: 90,
  },
  {
    id: "os-disp-3",
    numeroOs: "OS-2026-0872",
    parceiroId: "",
    clienteNome: "Supermercado Pantanal TGA",
    clienteTelefone: "(65) 3326-5544",
    bairro: "Cidade Alta",
    endereco: "Av. Tancredo Neves, 2100",
    categoria: "Eletricista Residencial / Predial (NR-10)",
    descricaoServico:
      "Revisão e manutenção de iluminação de emergência e substituição de 30 luminárias LED industriais de alta potência.",
    dataAgendada: "18/11/2026",
    horario: "07:30",
    status: "aberta_disponivel",
    valorMaoDeObra: 850.0,
    pecasRetiradas: [],
    prazoGarantiaDias: 90,
  },
];

export const AGENDA_EQUIPE_ADMIN_INICIAL: ItemAgendaAdmin[] = [
  {
    id: "ag-914",
    data: "19/11/2026",
    horario: "08:00",
    numeroOs: "OS-2026-914",
    clienteNome: "Cliente Agendamento Resolve",
    clienteTelefone: "(14) 99746-****",
    bairro: "Centro Comercial",
    endereco: "Avenida dos Manacás, 1937",
    servico: "Conserto de Torneira Pingando, Sifão ou Registro (Prot. CN-1811-6490 / RES-382E5C)",
    tecnicoDesignado: "Lucas Silveira / Rodrigo Gonçalves",
    tecnicoCelular: "65996604681",
    status: "agendado",
    valorMaoDeObra: 142.5,
  },
  {
    id: "ag-1",
    data: "16/11/2026",
    horario: "09:00",
    numeroOs: "OS-2026-0842",
    clienteNome: "Dr. Marcelo Arantes",
    clienteTelefone: "(65) 99981-4433",
    bairro: "Centro Comercial",
    endereco: "Av. Brasil, 1420 - Sala 402",
    servico: "Substituição de disjuntores gerais e balanceamento elétrico",
    tecnicoDesignado: "Marcos Vinicius de Oliveira",
    tecnicoCelular: "65999881122",
    status: "concluido",
    valorMaoDeObra: 450.0,
  },
  {
    id: "ag-2",
    data: "16/11/2026",
    horario: "10:00",
    numeroOs: "OS-2026-0839",
    clienteNome: "Carlos Eduardo Nogueira",
    clienteTelefone: "(65) 99912-3344",
    bairro: "Parque do Bosque",
    endereco: "Rua dos Ipês, 88",
    servico: "Bomba pressurizadora Lorenzetti e registro geral Samae",
    tecnicoDesignado: "Rodrigo Gonçalves",
    tecnicoCelular: "65900000001",
    status: "concluido",
    valorMaoDeObra: 580.0,
  },
  {
    id: "ag-3",
    data: "16/11/2026",
    horario: "14:00",
    numeroOs: "OS-2026-0850",
    clienteNome: "Juliana Mendes Silva",
    clienteTelefone: "(65) 99655-2211",
    bairro: "Jardim Europa",
    endereco: "Rua Bélgica, 310",
    servico: "Instalação Split 18.000 BTUs Inverter 42°C",
    tecnicoDesignado: "Marcos Vinicius de Oliveira",
    tecnicoCelular: "65999881122",
    status: "em_execucao",
    valorMaoDeObra: 680.0,
  },
  {
    id: "ag-4",
    data: "16/11/2026",
    horario: "15:30",
    numeroOs: "OS-2026-0858",
    clienteNome: "Fernanda Castilho",
    clienteTelefone: "(65) 99933-7766",
    bairro: "Tarumã",
    endereco: "Av. Inácio Gomes, 432",
    servico: "Instalação de Fechadura Digital Biométrica Intelbras",
    tecnicoDesignado: "Rodrigo Gonçalves",
    tecnicoCelular: "65900000001",
    status: "a_caminho",
    valorMaoDeObra: 390.0,
  },
  {
    id: "ag-5",
    data: "17/11/2026",
    horario: "08:30",
    numeroOs: "OS-2026-0863",
    clienteNome: "Roberto Nishimura",
    clienteTelefone: "(65) 99877-3322",
    bairro: "Vila Alta",
    endereco: "Rua 18, 540",
    servico: "Higienização profunda bactericida em 2 splits",
    tecnicoDesignado: "Marcos Vinicius de Oliveira",
    tecnicoCelular: "65999881122",
    status: "agendado",
    valorMaoDeObra: 380.0,
  },
  {
    id: "ag-6",
    data: "17/11/2026",
    horario: "13:30",
    numeroOs: "OS-2026-0871",
    clienteNome: "Comercial de Grãos Pioneiro",
    clienteTelefone: "(65) 3325-8800",
    bairro: "Distrito Industrial",
    endereco: "Rodovia MT-358, km 04",
    servico: "Troca de registro gaveta 2 pol e vazamento",
    tecnicoDesignado: "Antônio Carlos Ferreira",
    tecnicoCelular: "65996654321",
    status: "agendado",
    valorMaoDeObra: 620.0,
  },
];

export function carregarParceirosPrestadores(): ParceiroPrestador[] {
  if (typeof window === "undefined") return PARCEIROS_INICIAIS;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE);
    if (!salvo) {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(PARCEIROS_INICIAIS));
      return PARCEIROS_INICIAIS;
    }
    const lista = JSON.parse(salvo);
    if (!Array.isArray(lista) || lista.length === 0) {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(PARCEIROS_INICIAIS));
      return PARCEIROS_INICIAIS;
    }
    return lista;
  } catch {
    return PARCEIROS_INICIAIS;
  }
}

export function salvarParceiroPrestador(
  dados: Omit<ParceiroPrestador, "id" | "protocolo" | "cadastradoEm" | "status">,
): ParceiroPrestador {
  const lista = carregarParceirosPrestadores();
  const proximoNum = 100 + lista.length + 1;
  const novo: ParceiroPrestador = {
    ...dados,
    id: `parc-${proximoNum}`,
    protocolo: `PARC-2026-${String(proximoNum).padStart(5, "0")}`,
    status: "pendente_homologacao", // Novos cadastros entram como pendentes para aprovação no Backoffice!
    cadastradoEm: new Date().toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    avaliacoesMedia: 0,
    totalAtendimentos: 0,
    percentualComissaoPrestador: 85,
    limiteCreditoAlmoxarifado: 2500.0,
    classificacaoNivel: "prata",
    escalaPlantao24h: false,
    certificacoes: {
      nr10: dados.especialidades.some((e) => e.includes("Eletric")),
      nr35: dados.especialidades.some((e) => e.includes("Telhadista") || e.includes("Climatização")),
      cnh: dados.possuiVeiculo,
      certidaoMei: dados.tipoPessoa === "mei",
      antecedentesLimpos: false,
    },
    observacoesBackoffice: "Novo cadastro aguardando conferência e homologação da coordenação técnica.",
  };

  const novaLista = [novo, ...lista];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(novaLista));
    } catch {
      // storage quota safe
    }
  }
  return novo;
}

export function atualizarStatusParceiro(
  id: string,
  status: ParceiroPrestador["status"],
  obs?: string,
): ParceiroPrestador | null {
  const lista = carregarParceirosPrestadores();
  const idx = lista.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const atualizado: ParceiroPrestador = {
    ...lista[idx]!,
    status,
    observacoesInternas: obs ?? lista[idx]!.observacoesInternas,
    homologadoEm:
      status === "homologado_ativo"
        ? new Date().toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : lista[idx]!.homologadoEm,
  };

  lista[idx] = atualizado;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(lista));
    } catch {
      // storage quota safe
    }
  }
  return atualizado;
}

export function salvarComplementoParceiro(
  id: string,
  complemento: Partial<ParceiroPrestador>,
): ParceiroPrestador | null {
  const lista = carregarParceirosPrestadores();
  const idx = lista.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const atualizado: ParceiroPrestador = {
    ...lista[idx]!,
    ...complemento,
    id, // imutável
  };

  lista[idx] = atualizado;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(lista));
    } catch {
      // storage quota safe
    }
  }
  return atualizado;
}

// ==========================================
// GESTÃO DE ORDENS DE SERVIÇO DO PARCEIRO
// ==========================================

export function carregarTodasOrdensParceiros(): OrdemServicoParceiro[] {
  if (typeof window === "undefined") return ORDENS_PARCEIROS_INICIAIS;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE_ORDENS);
    if (!salvo) {
      localStorage.setItem(CHAVE_STORAGE_ORDENS, JSON.stringify(ORDENS_PARCEIROS_INICIAIS));
      return ORDENS_PARCEIROS_INICIAIS;
    }
    const lista = JSON.parse(salvo);
    if (!Array.isArray(lista) || lista.length === 0) {
      localStorage.setItem(CHAVE_STORAGE_ORDENS, JSON.stringify(ORDENS_PARCEIROS_INICIAIS));
      return ORDENS_PARCEIROS_INICIAIS;
    }
    return lista;
  } catch {
    return ORDENS_PARCEIROS_INICIAIS;
  }
}

export function salvarOrdensParceiros(ordens: OrdemServicoParceiro[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHAVE_STORAGE_ORDENS, JSON.stringify(ordens));
  } catch {
    // quota safe
  }
}

export function carregarOrdensDoParceiro(parceiroId: string): OrdemServicoParceiro[] {
  const todas = carregarTodasOrdensParceiros();
  return todas.filter((os) => os.parceiroId === parceiroId);
}

export function carregarOrdensDisponiveisMural(): OrdemServicoParceiro[] {
  const todas = carregarTodasOrdensParceiros();
  return todas.filter((os) => os.status === "aberta_disponivel");
}

export function aceitarOrdemServico(
  osId: string,
  parceiroId: string,
  parceiroNome?: string,
): OrdemServicoParceiro | null {
  const todas = carregarTodasOrdensParceiros();
  const idx = todas.findIndex((o) => o.id === osId);
  if (idx === -1) return null;

  todas[idx] = {
    ...todas[idx]!,
    parceiroId,
    tecnicoNome: parceiroNome ?? todas[idx]!.tecnicoNome,
    status: "em_andamento",
  };
  salvarOrdensParceiros(todas);
  return todas[idx]!;
}

export function adicionarPecaNaOrdem(
  osId: string,
  peca: Omit<PecaRetiradaAlmoxarifado, "id" | "retiradaEm" | "statusCobranca" | "notaFiscalOuRequisicao">,
): OrdemServicoParceiro | null {
  const todas = carregarTodasOrdensParceiros();
  const idx = todas.findIndex((o) => o.id === osId);
  if (idx === -1) return null;

  const novaPeca: PecaRetiradaAlmoxarifado = {
    ...peca,
    id: `peca-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    retiradaEm: new Date().toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    almoxarifado: "Almoxarifado Central Casa Nova Tangará",
    statusCobranca: "a_pagar_pelo_parceiro",
    notaFiscalOuRequisicao: `REQ-ALMOX-2026-${Math.floor(1000 + Math.random() * 9000)}`,
  };

  todas[idx]!.pecasRetiradas = [...todas[idx]!.pecasRetiradas, novaPeca];
  salvarOrdensParceiros(todas);
  return todas[idx]!;
}

export function finalizarOrdemComLaudo(osId: string, laudoTecnico: string): OrdemServicoParceiro | null {
  const todas = carregarTodasOrdensParceiros();
  const idx = todas.findIndex((o) => o.id === osId);
  if (idx === -1) return null;

  todas[idx] = {
    ...todas[idx]!,
    status: "concluida",
    laudoTecnico,
    concluidaEm: new Date().toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
  salvarOrdensParceiros(todas);
  return todas[idx]!;
}

export interface ResumoFinanceiroParceiro {
  totalReceberMaoDeObra: number;
  totalComissaoLiquida: number;
  totalTaxaPlataforma: number;
  totalPagarPecas: number;
  saldoLiquido: number;
  totalOrdens: number;
  ordensConcluidas: number;
  ordensEmAndamento: number;
  totalPecasRetiradas: number;
  percentualComissao: number;
}

export function calcularFaturamentoParceiro(parceiroId: string): ResumoFinanceiroParceiro {
  const ordens = carregarOrdensDoParceiro(parceiroId);
  const parceiro = carregarParceirosPrestadores().find((p) => p.id === parceiroId);
  const percentual = parceiro?.percentualComissaoPrestador ?? 85;

  let totalReceberMaoDeObra = 0;
  let totalPagarPecas = 0;
  let ordensConcluidas = 0;
  let ordensEmAndamento = 0;
  let totalPecasRetiradas = 0;

  for (const os of ordens) {
    if (os.status === "concluida" || os.status === "em_andamento" || os.status === "aguardando_pecas") {
      totalReceberMaoDeObra += os.valorMaoDeObra;
    }
    if (os.status === "concluida") ordensConcluidas++;
    if (os.status === "em_andamento" || os.status === "aguardando_pecas") ordensEmAndamento++;

    for (const peca of os.pecasRetiradas) {
      totalPagarPecas += peca.valorTotal;
      totalPecasRetiradas += peca.quantidade;
    }
  }

  const totalComissaoLiquida = (totalReceberMaoDeObra * percentual) / 100;
  const totalTaxaPlataforma = totalReceberMaoDeObra - totalComissaoLiquida;
  const saldoLiquido = totalComissaoLiquida - totalPagarPecas;

  return {
    totalReceberMaoDeObra,
    totalComissaoLiquida,
    totalTaxaPlataforma,
    totalPagarPecas,
    saldoLiquido,
    totalOrdens: ordens.length,
    ordensConcluidas,
    ordensEmAndamento,
    totalPecasRetiradas,
    percentualComissao: percentual,
  };
}

// ==========================================
// AUTENTICAÇÃO E SESSÃO DO USUÁRIO / PARCEIRO
// ==========================================

export interface SessaoUsuarioPortal {
  tipo: "admin" | "parceiro";
  celularOuUsuario: string;
  nome: string;
  parceiro?: ParceiroPrestador;
  autenticadoEm: string;
}

export function autenticarUsuarioPortal(celularOuUsuario: string, senha: string): SessaoUsuarioPortal | null {
  const limpo = celularOuUsuario.replace(/\D/g, "").trim();
  const raw = celularOuUsuario.trim().toLowerCase();

  if (!senha || senha.trim().length < 4) return null;

  // 1. Verificação se é Admin / Coordenação Geral
  if (raw === "admin" || raw === "coordenacao" || raw === "casanova" || limpo === "65996604681" || limpo === "0000") {
    const sessaoAdmin: SessaoUsuarioPortal = {
      tipo: "admin",
      celularOuUsuario: "admin",
      nome: "Coordenação Geral (Admin Casa Nova)",
      autenticadoEm: new Date().toISOString(),
    };
    if (typeof window !== "undefined") {
      localStorage.setItem(CHAVE_USUARIO_LOGADO, JSON.stringify(sessaoAdmin));
    }
    return sessaoAdmin;
  }

  // 2. Busca entre parceiros cadastrados por celular ou documento
  const parceiros = carregarParceirosPrestadores();
  const parceiro = parceiros.find((p) => {
    const pTel = p.whatsapp.replace(/\D/g, "");
    const pDoc = p.cpfCnpj.replace(/\D/g, "");
    return (
      (limpo.length >= 8 && pTel.includes(limpo)) ||
      (limpo.length >= 8 && pDoc.includes(limpo)) ||
      p.email.toLowerCase() === raw ||
      p.nomeCompleto.toLowerCase() === raw
    );
  });

  if (parceiro) {
    const sessaoParc: SessaoUsuarioPortal = {
      tipo: "parceiro",
      celularOuUsuario: parceiro.whatsapp,
      nome: parceiro.nomeCompleto,
      parceiro,
      autenticadoEm: new Date().toISOString(),
    };
    if (typeof window !== "undefined") {
      localStorage.setItem(CHAVE_USUARIO_LOGADO, JSON.stringify(sessaoParc));
    }
    return sessaoParc;
  }

  // 3. Se informou um celular válido (10 ou 11 dígitos), autentica vinculando ao parceiro master para demonstração imediata
  if (limpo.length >= 10) {
    const parcPadrao = parceiros.find((p) => p.id === "parc-103") || parceiros[0]!;
    const sessaoTemp: SessaoUsuarioPortal = {
      tipo: "parceiro",
      celularOuUsuario: limpo,
      nome: parcPadrao.nomeCompleto,
      parceiro: parcPadrao,
      autenticadoEm: new Date().toISOString(),
    };
    if (typeof window !== "undefined") {
      localStorage.setItem(CHAVE_USUARIO_LOGADO, JSON.stringify(sessaoTemp));
    }
    return sessaoTemp;
  }

  return null;
}

export function obterSessaoPortal(): SessaoUsuarioPortal | null {
  if (typeof window === "undefined") return null;
  try {
    const s = localStorage.getItem(CHAVE_USUARIO_LOGADO);
    if (!s) return null;
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export function encerrarSessaoPortal(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CHAVE_USUARIO_LOGADO);
  } catch {
    // safe
  }
}

// ==========================================
// HISTÓRICO MENSAL, COMISSÕES E VALES (PADRÃO BARBEARIA DINO / KYTTO)
// ==========================================

export interface MesHistoricoFaturamento {
  competencia: string; // Ex: "2026-11"
  mesAnoLabel: string; // Ex: "Novembro / 2026"
  ordensConcluidas: number;
  faturamentoBrutoMaoDeObra: number;
  pecasAlmoxarifado: number;
  comissaoPercentual: number;
  comissaoLiquida: number;
  valesAdiantamentos: number;
  repassesPagosPix: number;
  saldoAberto: number;
  reciboNumero: string;
  reciboDataPagamento: string;
  statusFechamento: "fechado_quitado" | "em_aberto";
  comprovantePixHash?: string;
  metaAtingida: "bronze" | "prata" | "ouro" | "diamante";
  bonusExtraPercentual: number;
}

export interface ValeAdiantamentoParceiro {
  id: string;
  parceiroId: string;
  data: string;
  valor: number;
  motivo: string;
  status: "descontado" | "pendente";
  aprovadoPor: string;
}

const HISTORICO_MENSAL_PADRAO: Record<string, MesHistoricoFaturamento[]> = {
  // Rodrigo Gonçalves (parc-103)
  "parc-103": [
    {
      competencia: "2026-11",
      mesAnoLabel: "Novembro / 2026 (Mês Atual)",
      ordensConcluidas: 12,
      faturamentoBrutoMaoDeObra: 6840.0,
      pecasAlmoxarifado: 1847.0,
      comissaoPercentual: 90,
      comissaoLiquida: 6156.0,
      valesAdiantamentos: 500.0,
      repassesPagosPix: 3809.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-11-ROD-01",
      reciboDataPagamento: "16/11/2026 (Semana em Curso)",
      statusFechamento: "em_aberto",
      comprovantePixHash: "E18236120202611161800kYtTo771",
      metaAtingida: "diamante",
      bonusExtraPercentual: 5,
    },
    {
      competencia: "2026-10",
      mesAnoLabel: "Outubro / 2026",
      ordensConcluidas: 24,
      faturamentoBrutoMaoDeObra: 14280.0,
      pecasAlmoxarifado: 3420.0,
      comissaoPercentual: 90,
      comissaoLiquida: 12852.0,
      valesAdiantamentos: 800.0,
      repassesPagosPix: 8632.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-10-ROD-FECH",
      reciboDataPagamento: "31/10/2026 18:30:12",
      statusFechamento: "fechado_quitado",
      comprovantePixHash: "E18236120202610311800kYtTo998",
      metaAtingida: "diamante",
      bonusExtraPercentual: 5,
    },
    {
      competencia: "2026-09",
      mesAnoLabel: "Setembro / 2026",
      ordensConcluidas: 21,
      faturamentoBrutoMaoDeObra: 12650.0,
      pecasAlmoxarifado: 2980.0,
      comissaoPercentual: 90,
      comissaoLiquida: 11385.0,
      valesAdiantamentos: 0.0,
      repassesPagosPix: 8405.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-09-ROD-FECH",
      reciboDataPagamento: "30/09/2026 19:10:05",
      statusFechamento: "fechado_quitado",
      comprovantePixHash: "E18236120202609301910kYtTo552",
      metaAtingida: "ouro",
      bonusExtraPercentual: 3,
    },
    {
      competencia: "2026-08",
      mesAnoLabel: "Agosto / 2026",
      ordensConcluidas: 19,
      faturamentoBrutoMaoDeObra: 11400.0,
      pecasAlmoxarifado: 2650.0,
      comissaoPercentual: 90,
      comissaoLiquida: 10260.0,
      valesAdiantamentos: 0.0,
      repassesPagosPix: 7610.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-08-ROD-FECH",
      reciboDataPagamento: "31/08/2026 18:45:00",
      statusFechamento: "fechado_quitado",
      comprovantePixHash: "E18236120202608311845kYtTo331",
      metaAtingida: "ouro",
      bonusExtraPercentual: 3,
    },
    {
      competencia: "2026-07",
      mesAnoLabel: "Julho / 2026",
      ordensConcluidas: 22,
      faturamentoBrutoMaoDeObra: 13100.0,
      pecasAlmoxarifado: 3120.0,
      comissaoPercentual: 90,
      comissaoLiquida: 11790.0,
      valesAdiantamentos: 0.0,
      repassesPagosPix: 8670.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-07-ROD-FECH",
      reciboDataPagamento: "31/07/2026 18:20:00",
      statusFechamento: "fechado_quitado",
      comprovantePixHash: "E18236120202607311820kYtTo889",
      metaAtingida: "diamante",
      bonusExtraPercentual: 5,
    },
    {
      competencia: "2026-06",
      mesAnoLabel: "Junho / 2026",
      ordensConcluidas: 18,
      faturamentoBrutoMaoDeObra: 10800.0,
      pecasAlmoxarifado: 2400.0,
      comissaoPercentual: 90,
      comissaoLiquida: 9720.0,
      valesAdiantamentos: 0.0,
      repassesPagosPix: 7320.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-06-ROD-FECH",
      reciboDataPagamento: "30/06/2026 18:10:00",
      statusFechamento: "fechado_quitado",
      comprovantePixHash: "E18236120202606301810kYtTo114",
      metaAtingida: "prata",
      bonusExtraPercentual: 0,
    },
  ],

  // Marcos Vinicius (parc-101)
  "parc-101": [
    {
      competencia: "2026-11",
      mesAnoLabel: "Novembro / 2026 (Mês Atual)",
      ordensConcluidas: 14,
      faturamentoBrutoMaoDeObra: 7520.0,
      pecasAlmoxarifado: 2100.0,
      comissaoPercentual: 85,
      comissaoLiquida: 6392.0,
      valesAdiantamentos: 300.0,
      repassesPagosPix: 3992.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-11-MV-01",
      reciboDataPagamento: "16/11/2026 (Semana em Curso)",
      statusFechamento: "em_aberto",
      comprovantePixHash: "E18236120202611161745kYtTo662",
      metaAtingida: "diamante",
      bonusExtraPercentual: 5,
    },
    {
      competencia: "2026-10",
      mesAnoLabel: "Outubro / 2026",
      ordensConcluidas: 26,
      faturamentoBrutoMaoDeObra: 15400.0,
      pecasAlmoxarifado: 4120.0,
      comissaoPercentual: 85,
      comissaoLiquida: 13090.0,
      valesAdiantamentos: 600.0,
      repassesPagosPix: 8370.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-10-MV-FECH",
      reciboDataPagamento: "31/10/2026 19:00:00",
      statusFechamento: "fechado_quitado",
      comprovantePixHash: "E18236120202610311900kYtTo441",
      metaAtingida: "diamante",
      bonusExtraPercentual: 5,
    },
    {
      competencia: "2026-09",
      mesAnoLabel: "Setembro / 2026",
      ordensConcluidas: 20,
      faturamentoBrutoMaoDeObra: 11900.0,
      pecasAlmoxarifado: 3200.0,
      comissaoPercentual: 85,
      comissaoLiquida: 10115.0,
      valesAdiantamentos: 0.0,
      repassesPagosPix: 6915.0,
      saldoAberto: 0.0,
      reciboNumero: "REC-2026-09-MV-FECH",
      reciboDataPagamento: "30/09/2026 18:30:00",
      statusFechamento: "fechado_quitado",
      comprovantePixHash: "E18236120202609301830kYtTo882",
      metaAtingida: "ouro",
      bonusExtraPercentual: 3,
    },
  ],
};

const CHAVE_VALES = "kytto_resolve_vales_prestadores_v1";

export function carregarHistoricoMensalParceiro(parceiroId: string): MesHistoricoFaturamento[] {
  const lista = HISTORICO_MENSAL_PADRAO[parceiroId] || HISTORICO_MENSAL_PADRAO["parc-103"] || [];
  return lista;
}

export function carregarValesParceiro(parceiroId: string): ValeAdiantamentoParceiro[] {
  if (typeof window === "undefined") return [];
  try {
    const s = localStorage.getItem(CHAVE_VALES);
    const todos: ValeAdiantamentoParceiro[] = s ? JSON.parse(s) : [];
    const doParc = todos.filter((v) => v.parceiroId === parceiroId);
    if (doParc.length > 0) return doParc;
    // Mock inicial se não tiver
    return [
      {
        id: `vale-${parceiroId}-1`,
        parceiroId,
        data: "10/11/2026 14:20",
        valor: 500.0,
        motivo: "Adiantamento para compra de manômetro digital e gás ecológico R-410A",
        status: "descontado",
        aprovadoPor: "Coordenação Resolve (Kytto Financeiro)",
      },
    ];
  } catch {
    return [];
  }
}

export function solicitarValeAdiantamento(parceiroId: string, valor: number, motivo: string): ValeAdiantamentoParceiro {
  const novo: ValeAdiantamentoParceiro = {
    id: `vale-${Date.now()}`,
    parceiroId,
    data: new Date().toLocaleString("pt-BR"),
    valor,
    motivo: motivo || "Adiantamento operacional de materiais/combustível",
    status: "pendente",
    aprovadoPor: "Coordenação Resolve (Kytto Financeiro)",
  };
  if (typeof window !== "undefined") {
    try {
      const s = localStorage.getItem(CHAVE_VALES);
      const todos: ValeAdiantamentoParceiro[] = s ? JSON.parse(s) : [];
      todos.unshift(novo);
      localStorage.setItem(CHAVE_VALES, JSON.stringify(todos));
    } catch {
      // safe
    }
  }
  return novo;
}

export function atualizarStatusOrdemServico(
  osId: string,
  novoStatus: "em_deslocamento" | "em_andamento" | "aguardando_pecas" | "concluida" | "aberta_disponivel",
  observacao?: string,
): OrdemServicoParceiro | null {
  const todas = carregarTodasOrdensParceiros();
  const idx = todas.findIndex((o) => o.id === osId);
  if (idx === -1) return null;

  todas[idx] = {
    ...todas[idx]!,
    status: novoStatus,
    observacoes: observacao
      ? `${todas[idx]!.observacoes ? `${todas[idx]!.observacoes} | ` : ""}${observacao}`
      : todas[idx]!.observacoes,
  };
  salvarOrdensParceiros(todas);
  return todas[idx]!;
}

export function devolverPecaAlmoxarifado(osId: string, pecaId: string): boolean {
  const todas = carregarTodasOrdensParceiros();
  const idx = todas.findIndex((o) => o.id === osId);
  if (idx === -1) return false;

  const anterior = todas[idx]!.pecasRetiradas.length;
  todas[idx]!.pecasRetiradas = todas[idx]!.pecasRetiradas.filter((p) => p.id !== pecaId);
  if (todas[idx]!.pecasRetiradas.length !== anterior) {
    salvarOrdensParceiros(todas);
    return true;
  }
  return false;
}

/**
 * Sincroniza uma Ordem de Serviço criada na Loja Resolve Pública com o Portal do Parceiro,
 * disponibilizando-a tanto no Mural de Oportunidades quanto para o parceiro técnico correspondente.
 */
export function sincronizarOsLojaComPortalParceiro(osLoja: {
  id: string;
  numeroOs: string;
  protocolo: string;
  clienteNome: string;
  clienteTelefone: string;
  bairro: string;
  endereco: string;
  numero: string;
  servicos: Array<{ titulo: string; categoria: string }>;
  dataAgendada: string;
  slotHorario: string;
  valorTotal: number;
  tecnicoAlocado?: { nome: string };
}): OrdemServicoParceiro {
  const todas = carregarTodasOrdensParceiros();
  const existente = todas.find((o) => o.numeroOs === osLoja.numeroOs);
  if (existente) return existente;

  const valorBruto = Number(osLoja.valorTotal || 150);
  const novaOrdemParceiro: OrdemServicoParceiro = {
    id: `os-loja-${osLoja.id}`,
    numeroOs: osLoja.numeroOs,
    parceiroId: "parc-103",
    tecnicoNome: osLoja.tecnicoAlocado?.nome || "Rodrigo Gonçalves",
    clienteNome: osLoja.clienteNome,
    clienteTelefone: osLoja.clienteTelefone,
    bairro: osLoja.bairro,
    endereco: `${osLoja.endereco}, ${osLoja.numero}`,
    categoria: osLoja.servicos[0]?.categoria || "Manutenção Residencial & Predial",
    descricaoServico: `${osLoja.servicos.map((s) => s.titulo).join(" + ")} (Prot. ${osLoja.protocolo})`,
    dataAgendada: osLoja.dataAgendada.includes("-")
      ? osLoja.dataAgendada.split("-").reverse().join("/")
      : osLoja.dataAgendada,
    horario: osLoja.slotHorario.split(" ")[0] || "08:00",
    status: "em_andamento",
    valorMaoDeObra: valorBruto,
    percentualComissao: 90,
    comissaoLiquida: Number((valorBruto * 0.9).toFixed(2)),
    taxaRetencaoPlataforma: Number((valorBruto * 0.1).toFixed(2)),
    pecasRetiradas: [],
    prazoGarantiaDias: 90,
  };

  const novaMural: OrdemServicoParceiro = {
    ...novaOrdemParceiro,
    id: `os-mural-${osLoja.id}`,
    status: "aberta_disponivel",
    parceiroId: "",
  };

  salvarOrdensParceiros([novaOrdemParceiro, novaMural, ...todas]);
  return novaOrdemParceiro;
}
