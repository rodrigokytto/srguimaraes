import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export interface FuncionarioMestre {
  id: string;
  matricula: string;
  nome: string;
  cpf: string;
  cargo: string;
  departamento: string;
  unidade: string;
  regime: "CLT" | "PJ" | "Corretor Associado" | "Autônomo" | "Diretoria";
  salarioBase: number;
  comissaoPct: number;
  chavePix: string;
  telefone: string;
  email: string;
  status: "ativo" | "ferias" | "afastado";
  dataAdmissao: string;
  observacoes?: string;
}

export interface FornecedorMestre {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  inscricaoEstadual: string;
  categoria: string;
  telefone: string;
  email: string;
  endereco: string;
  cidade: string;
  uf: string;
  scoreConfiabilidade: number;
  condicaoPagamento: string;
  chavePix: string;
  status: "ativo" | "homologacao" | "bloqueado";
}

export interface PedidoUnificado {
  id: string;
  codigo: string;
  negocio: "imobiliaria" | "construtora" | "otica" | "barbearia" | "loja";
  tipo: string;
  titulo: string;
  solicitante: string;
  clienteOuFornecedor: string;
  valorTotal: number;
  status: "novo" | "em_atendimento" | "aprovado" | "entregue_obra" | "concluido" | "cancelado";
  nfeChave?: string;
  dataCriacao: string;
  previsaoEntrega?: string;
  itensResumo: string;
}

const FUNCIONARIOS_INICIAIS: FuncionarioMestre[] = [
  {
    id: "func-01",
    matricula: "MAT-2026-001",
    nome: "Carlos Eduardo Mendes",
    cpf: "452.189.721-04",
    cargo: "Corretor Sênior de Imóveis",
    departamento: "Comercial & Vendas",
    unidade: "Casa Nova Imóveis - Matriz Tangará",
    regime: "Corretor Associado",
    salarioBase: 3500,
    comissaoPct: 45,
    chavePix: "carlos.mendes@casanova.kytto.com.br",
    telefone: "(65) 99654-2110",
    email: "carlos.mendes@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2024-03-15",
    observacoes: "CRECI-MT 8.421 · Especialista em lançamentos e terrenos de alto padrão.",
  },
  {
    id: "func-02",
    matricula: "MAT-2026-002",
    nome: "Mariana Lemos de Castro",
    cpf: "712.449.101-88",
    cargo: "Corretora Associada & Captação",
    departamento: "Comercial & Captação",
    unidade: "Casa Nova Imóveis - Matriz Tangará",
    regime: "Corretor Associado",
    salarioBase: 3200,
    comissaoPct: 45,
    chavePix: "mariana.lemos@casanova.kytto.com.br",
    telefone: "(65) 99812-4099",
    email: "mariana.lemos@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2024-06-01",
    observacoes: "CRECI-MT 9.102 · Campeã de captação regional com tour QR code.",
  },
  {
    id: "func-03",
    matricula: "MAT-2026-003",
    nome: "Eng. Ricardo Silveira",
    cpf: "889.312.451-20",
    cargo: "Engenheiro Civil Residente",
    departamento: "Engenharia & Obras",
    unidade: "Construtora Casa Nova - Canteiro Tarumã",
    regime: "CLT",
    salarioBase: 12500,
    comissaoPct: 5,
    chavePix: "ricardo.silveira@casanova.kytto.com.br",
    telefone: "(65) 99933-8712",
    email: "ricardo.silveira@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2023-01-10",
    observacoes: "CREA-MT 12.890/D · Responsável Técnico pelas obras estruturais.",
  },
  {
    id: "func-04",
    matricula: "MAT-2026-004",
    nome: "Eng. Carlos Eduardo Maia",
    cpf: "331.782.911-34",
    cargo: "Fiscal de Engenharia & Qualidade",
    departamento: "Engenharia & Obras",
    unidade: "Construtora Casa Nova - Residencial Manacá",
    regime: "CLT",
    salarioBase: 9800,
    comissaoPct: 0,
    chavePix: "carlos.maia@casanova.kytto.com.br",
    telefone: "(65) 99677-3341",
    email: "carlos.maia@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2023-08-20",
    observacoes: "CREA-MT 14.502/D · Auditoria de normas ABNT e laudos tecnológicos de concreto.",
  },
  {
    id: "func-05",
    matricula: "MAT-2026-005",
    nome: "Mestre Arnaldo Fontes",
    cpf: "551.229.801-65",
    cargo: "Mestre Geral de Obras",
    departamento: "Operações de Campo",
    unidade: "Construtora Casa Nova - Canteiros Regionais",
    regime: "CLT",
    salarioBase: 6500,
    comissaoPct: 2,
    chavePix: "65996024411",
    telefone: "(65) 99602-4411",
    email: "arnaldo.fontes@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2022-11-05",
    observacoes: "30 anos de experiência em fundações, alvenaria estrutural e acabamentos.",
  },
  {
    id: "func-06",
    matricula: "MAT-2026-006",
    nome: "Dra. Amanda Peixoto",
    cpf: "902.115.431-77",
    cargo: "Optometrista Responsável & Gerente",
    departamento: "Atendimento Óptico",
    unidade: "Ótica Casa Nova - Tangará Centro",
    regime: "CLT",
    salarioBase: 7800,
    comissaoPct: 8,
    chavePix: "amanda.peixoto@casanova.kytto.com.br",
    telefone: "(65) 99988-1205",
    email: "amanda.peixoto@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2024-01-15",
    observacoes: "CBOO 11.234 · Especialista em lentes progressivas multifocais Zeiss.",
  },
  {
    id: "func-07",
    matricula: "MAT-2026-007",
    nome: "Bruno Silveira Santos",
    cpf: "219.882.341-19",
    cargo: "Barbeiro Master & Instrutor",
    departamento: "Serviços & Atendimento",
    unidade: "Barbearia Dino / Kytto Clube",
    regime: "PJ",
    salarioBase: 2500,
    comissaoPct: 50,
    chavePix: "bruno.dino@casanova.kytto.com.br",
    telefone: "(65) 99611-7788",
    email: "bruno.dino@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2023-05-12",
    observacoes: "Mestre em cortes clássicos, barba com toalha quente e gestão de comandas.",
  },
  {
    id: "func-08",
    matricula: "MAT-2026-008",
    nome: "Juliana Rocha de Souza",
    cpf: "641.902.551-40",
    cargo: "Supervisora Financeira & Controladoria",
    departamento: "Financeiro & Tesouraria",
    unidade: "Holding Casa Nova - Sede",
    regime: "CLT",
    salarioBase: 6200,
    comissaoPct: 0,
    chavePix: "juliana.rocha@casanova.kytto.com.br",
    telefone: "(65) 99899-6632",
    email: "juliana.rocha@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2023-09-01",
    observacoes: "Gestão de contas a pagar, conciliação TEF/PIX e DRE gerencial.",
  },
  {
    id: "func-09",
    matricula: "MAT-2026-009",
    nome: "Dra. Letícia Camargo",
    cpf: "389.215.601-52",
    cargo: "Assessora Jurídica Corporativa",
    departamento: "Jurídico & Compliance",
    unidade: "Holding Casa Nova - Sede",
    regime: "PJ",
    salarioBase: 8500,
    comissaoPct: 0,
    chavePix: "leticia.camargo@casanova.kytto.com.br",
    telefone: "(65) 99944-5511",
    email: "leticia.camargo@casanova.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2024-02-10",
    observacoes: "OAB-MT 22.410 · Minutas com IA, compliance imobiliário e Lei do Distrato.",
  },
];

const FORNECEDORES_INICIAIS: FornecedorMestre[] = [
  {
    id: "forn-01",
    razaoSocial: "Votorantim Cimentos N/NE S/A",
    nomeFantasia: "Votoran Cimentos Brasil",
    cnpj: "01.637.895/0042-88",
    inscricaoEstadual: "13.456.789-0",
    categoria: "Cimento, Argamassa e Cal",
    telefone: "(65) 3326-1000",
    email: "pedidos.mt@votorantim.com",
    endereco: "Av. Brasil, 1200 - Distrito Industrial",
    cidade: "Tangará da Serra",
    uf: "MT",
    scoreConfiabilidade: 98,
    condicaoPagamento: "28 dias (Boleto)",
    chavePix: "financeiro@votorantim.com",
    status: "ativo",
  },
  {
    id: "forn-02",
    razaoSocial: "Gerdau Aços Longos S/A",
    nomeFantasia: "Gerdau Comercial de Aço",
    cnpj: "07.358.761/0088-12",
    inscricaoEstadual: "13.567.890-1",
    categoria: "Aço CA-50, CA-60 e Telas Soldadas",
    telefone: "(65) 3311-4500",
    email: "vendas.centroeste@gerdau.com.br",
    endereco: "Rodovia MT-358, Km 04",
    cidade: "Tangará da Serra",
    uf: "MT",
    scoreConfiabilidade: 96,
    condicaoPagamento: "30 dias (Boleto)",
    chavePix: "pix.recebimentos@gerdau.com.br",
    status: "ativo",
  },
  {
    id: "forn-03",
    razaoSocial: "Carlinhos Materiais Elétricos e Hidráulicos Ltda",
    nomeFantasia: "Carlinhos Construção e Hidráulica",
    cnpj: "14.892.341/0001-50",
    inscricaoEstadual: "13.901.234-5",
    categoria: "Tubos, Conexões Tigre e Cabos Prysmian",
    telefone: "(65) 3326-4422",
    email: "comercial@carlinhosmateriais.com.br",
    endereco: "Rua Antonio Hortolani, 450 - Centro",
    cidade: "Tangará da Serra",
    uf: "MT",
    scoreConfiabilidade: 95,
    condicaoPagamento: "15 / 30 dias",
    chavePix: "14892341000150",
    status: "ativo",
  },
  {
    id: "forn-04",
    razaoSocial: "Carl Zeiss Vision Brasil Indústria Óptica Ltda",
    nomeFantasia: "Zeiss Laboratório Óptico",
    cnpj: "33.155.842/0004-90",
    inscricaoEstadual: "13.882.112-9",
    categoria: "Lentes Oftálmicas Digitais e Equipamentos",
    telefone: "(11) 3512-1000",
    email: "pedidos.otica@zeiss.com",
    endereco: "Av. das Nações Unidas, 14.171",
    cidade: "São Paulo",
    uf: "SP",
    scoreConfiabilidade: 99,
    condicaoPagamento: "30 dias faturado",
    chavePix: "financeiro@zeiss.com.br",
    status: "ativo",
  },
  {
    id: "forn-05",
    razaoSocial: "Barber Pro Distribuidora de Cosméticos e Acessórios",
    nomeFantasia: "Barber Supplies Mato Grosso",
    cnpj: "38.102.941/0001-83",
    inscricaoEstadual: "13.774.209-1",
    categoria: "Pomadas, Lâminas, Óleos e Tesouras Profissionais",
    telefone: "(65) 3624-9011",
    email: "contato@barberpromt.com.br",
    endereco: "Av. Fernando Corrêa da Costa, 1800",
    cidade: "Cuiabá",
    uf: "MT",
    scoreConfiabilidade: 94,
    condicaoPagamento: "21 dias",
    chavePix: "pix@barberpromt.com.br",
    status: "ativo",
  },
  {
    id: "forn-06",
    razaoSocial: "Madeireira e Pré-Moldados Tangará Ltda",
    nomeFantasia: "Madeireira Tangará",
    cnpj: "09.412.871/0001-19",
    inscricaoEstadual: "13.621.849-0",
    categoria: "Vigas de Itaúba, Madeiramento e Escoras",
    telefone: "(65) 3326-8890",
    email: "vendas@madeireiratangara.com.br",
    endereco: "Rua São Paulo, 890 - Jardim Shangri-lá",
    cidade: "Tangará da Serra",
    uf: "MT",
    scoreConfiabilidade: 92,
    condicaoPagamento: "À vista com desconto 5% ou 30 dias",
    chavePix: "09412871000119",
    status: "ativo",
  },
];

const PEDIDOS_UNIFICADOS_INICIAIS: PedidoUnificado[] = [
  {
    id: "ped-101",
    codigo: "PED-IMOB-2026-041",
    negocio: "imobiliaria",
    tipo: "Proposta de Compra",
    titulo: "Proposta à Vista Casa Jardim Europa CA2235",
    solicitante: "Mariana Lemos (Corretora)",
    clienteOuFornecedor: "Dra. Helena Barreto (Compradora)",
    valorTotal: 620000,
    status: "concluido",
    dataCriacao: "2026-11-12T14:30:00",
    previsaoEntrega: "2026-11-20",
    itensResumo: "Aquisição integral com escritura e alienação resolutiva.",
  },
  {
    id: "ped-102",
    codigo: "PED-CONST-2026-102",
    negocio: "construtora",
    tipo: "Ordem de Compra Suprimentos",
    titulo: "100x Cimento Votoran CP II 50kg (Tarumã)",
    solicitante: "Eng. Ricardo Silveira",
    clienteOuFornecedor: "Votorantim Cimentos S/A",
    valorTotal: 4100,
    status: "concluido",
    nfeChave: "51261101637895004288550010000412891982736182",
    dataCriacao: "2026-11-13T09:15:00",
    previsaoEntrega: "2026-11-14",
    itensResumo: "100 sacos de cimento CP II E-32 com entrega no canteiro.",
  },
  {
    id: "ped-103",
    codigo: "PED-CONST-2026-104",
    negocio: "construtora",
    tipo: "Medição de Empreitada",
    titulo: "Medição #04 Estrutura e Ferragem Gerdau 50m³",
    solicitante: "Mestre Arnaldo Fontes",
    clienteOuFornecedor: "Empreiteira Fontes & Filhos",
    valorTotal: 14850,
    status: "concluido",
    dataCriacao: "2026-11-13T16:00:00",
    previsaoEntrega: "2026-11-15",
    itensResumo: "Armação e concretagem de vigas e pilares do Jardim São Paulo.",
  },
  {
    id: "ped-104",
    codigo: "PED-OTICA-2026-089",
    negocio: "otica",
    tipo: "Pedido Laboratorial",
    titulo: "Lote Especial Lentes Zeiss Multifocais Digitais",
    solicitante: "Dra. Amanda Peixoto",
    clienteOuFornecedor: "Carl Zeiss Vision Brasil",
    valorTotal: 6890,
    status: "concluido",
    nfeChave: "35261133155842000490550020000889211092837192",
    dataCriacao: "2026-11-13T11:40:00",
    previsaoEntrega: "2026-11-18",
    itensResumo: "8 pares de lentes Zeiss DriveSafe e Progressive SmartLife.",
  },
  {
    id: "ped-105",
    codigo: "PED-BARB-2026-015",
    negocio: "barbearia",
    tipo: "Ordem de Serviços e Comanda",
    titulo: "Pacote VIP Barba Terapia & Corte Navalhado",
    solicitante: "Bruno Silveira",
    clienteOuFornecedor: "Fernando Albuquerque (Cliente VIP)",
    valorTotal: 185,
    status: "concluido",
    dataCriacao: "2026-11-14T09:30:00",
    previsaoEntrega: "2026-11-14",
    itensResumo: "Corte fade, alinhamento térmico de barba e pomada modeladora Dino.",
  },
  {
    id: "ped-106",
    codigo: "PED-IMOB-2026-042",
    negocio: "imobiliaria",
    tipo: "Agendamento de Visita",
    titulo: "Visita Guiada Residencial Manacá Casa 03",
    solicitante: "Carlos Eduardo Mendes",
    clienteOuFornecedor: "Marcelo Silveira (Proponente)",
    valorTotal: 496000,
    status: "em_atendimento",
    dataCriacao: "2026-11-14T10:15:00",
    previsaoEntrega: "2026-11-16",
    itensResumo: "Imóvel 3 suítes, financiamento SBPE Caixa pré-aprovado.",
  },
];

let funcionariosMemoria = [...FUNCIONARIOS_INICIAIS];
let fornecedoresMemoria = [...FORNECEDORES_INICIAIS];
const pedidosMemoria = [...PEDIDOS_UNIFICADOS_INICIAIS];

const comandasMemoria: any[] = [
  {
    id: "cmd-001",
    numero: "CMD-001",
    cliente: "Eduardo Queiroz",
    barbeiro: "Bruno Silveira",
    servicos: ["Corte Masculino Premium Fade", "Barboterapia com Toalha Quente"],
    produtos: ["Pomada Matte Efeito Seco Dino (Produto)"],
    valorTotal: 135,
    status: "em_cadeira",
    dataHora: new Date().toISOString(),
    formaPagamento: "pendente",
  },
  {
    id: "cmd-002",
    numero: "CMD-002",
    cliente: "Carlos Alberto Silveira",
    barbeiro: "Bruno Silveira",
    servicos: ["Barba Navalhada Tradicional"],
    produtos: [],
    valorTotal: 55,
    status: "aberta",
    dataHora: new Date().toISOString(),
    formaPagamento: "pendente",
  },
  {
    id: "cmd-003",
    numero: "CMD-003",
    cliente: "Dr. Marcelo Fagundes (Plano VIP)",
    barbeiro: "Bruno Silveira",
    servicos: ["Corte Social Tesoura", "Sobrancelha"],
    produtos: ["Shampoo Fortalecedor Café (Produto)"],
    valorTotal: 80,
    status: "liquidada",
    dataHora: new Date().toISOString(),
    formaPagamento: "pix",
  },
];

const roletaHistoricoMemoria: any[] = [
  {
    id: "rol-001",
    colaborador: "Bruno Silveira",
    premio: "Bônus R$ 50 no Pix Instantâneo",
    dataHora: "2026-11-13T16:30:00Z",
    status: "resgatado",
  },
  {
    id: "rol-002",
    colaborador: "Mariana Lemos",
    premio: "+3% de Comissão Turbinada na Semana",
    dataHora: "2026-11-12T14:10:00Z",
    status: "resgatado",
  },
];

const clientesRecuperacaoMemoria: any[] = [
  {
    id: "cli-rec-01",
    nome: "Felipe Zanetti",
    telefone: "(65) 99611-3320",
    diasSemVisita: 28,
    frequenciaMediaDias: 14,
    barbeiroPreferido: "Bruno Silveira",
    probabilidadeChurn: "Alta",
    ltv: 1250,
    status: "pendente",
    sugestaoIa:
      "Fala Felipe! Sentimos sua falta na Barbearia Dino. Seu corte tradicional já tem 28 dias. Agende hoje e ganhe 15% de desconto!",
  },
  {
    id: "cli-rec-02",
    nome: "Dr. André Meirelles",
    telefone: "(65) 99844-5512",
    diasSemVisita: 35,
    frequenciaMediaDias: 20,
    barbeiroPreferido: "Bruno Silveira",
    probabilidadeChurn: "Alta",
    ltv: 2100,
    status: "pendente",
    sugestaoIa:
      "Olá Dr. André! Bruno Silveira reservou os horários mais exclusivos de sexta-feira para você alinhar o corte e a barba com toalha quente.",
  },
  {
    id: "cli-rec-03",
    nome: "Lucas Bortolini",
    telefone: "(65) 99902-8871",
    diasSemVisita: 22,
    frequenciaMediaDias: 15,
    barbeiroPreferido: "Bruno Silveira",
    probabilidadeChurn: "Média",
    ltv: 890,
    status: "pendente",
    sugestaoIa:
      "Lucas, tudo bem? Chegou novo lote de Pomada Matte Dino e temos vaga amanhã às 16h para dar aquele talento!",
  },
];

export function registrarCadastrosMestresRotas(app: FastifyInstance) {
  // Funcionários
  app.get("/painel/cadastros-mestres/funcionarios", async (_req: FastifyRequest, reply: FastifyReply) => {
    return reply.send({
      sucesso: true,
      total: funcionariosMemoria.length,
      funcionarios: funcionariosMemoria,
    });
  });

  app.post("/painel/cadastros-mestres/funcionarios", async (req: FastifyRequest, reply: FastifyReply) => {
    const corpo = req.body as Partial<FuncionarioMestre>;
    if (!corpo.nome || !corpo.cpf || !corpo.cargo) {
      return reply.code(400).send({ erro: "Nome, CPF e Cargo são obrigatórios." });
    }
    const novo: FuncionarioMestre = {
      id: `func-${Date.now()}`,
      matricula: corpo.matricula || `MAT-2026-${Math.floor(100 + Math.random() * 900)}`,
      nome: corpo.nome,
      cpf: corpo.cpf,
      cargo: corpo.cargo,
      departamento: corpo.departamento || "Operacional",
      unidade: corpo.unidade || "Casa Nova - Matriz Tangará",
      regime: corpo.regime || "CLT",
      salarioBase: Number(corpo.salarioBase || 0),
      comissaoPct: Number(corpo.comissaoPct || 0),
      chavePix: corpo.chavePix || "",
      telefone: corpo.telefone || "",
      email: corpo.email || "",
      status: corpo.status || "ativo",
      dataAdmissao: corpo.dataAdmissao || new Date().toISOString().split("T")[0]!,
      observacoes: corpo.observacoes || "",
    };
    funcionariosMemoria.unshift(novo);
    return reply.code(201).send({ sucesso: true, funcionario: novo });
  });

  app.delete<{ Params: { id: string } }>("/painel/cadastros-mestres/funcionarios/:id", async (req, reply) => {
    funcionariosMemoria = funcionariosMemoria.filter((f) => f.id !== req.params.id);
    return reply.send({ sucesso: true });
  });

  // Fornecedores
  app.get("/painel/cadastros-mestres/fornecedores", async (_req: FastifyRequest, reply: FastifyReply) => {
    return reply.send({
      sucesso: true,
      total: fornecedoresMemoria.length,
      fornecedores: fornecedoresMemoria,
    });
  });

  app.post("/painel/cadastros-mestres/fornecedores", async (req: FastifyRequest, reply: FastifyReply) => {
    const corpo = req.body as Partial<FornecedorMestre>;
    if (!corpo.razaoSocial || !corpo.cnpj) {
      return reply.code(400).send({ erro: "Razão Social e CNPJ são obrigatórios." });
    }
    const novo: FornecedorMestre = {
      id: `forn-${Date.now()}`,
      razaoSocial: corpo.razaoSocial,
      nomeFantasia: corpo.nomeFantasia || corpo.razaoSocial,
      cnpj: corpo.cnpj,
      inscricaoEstadual: corpo.inscricaoEstadual || "ISENTO",
      categoria: corpo.categoria || "Geral",
      telefone: corpo.telefone || "",
      email: corpo.email || "",
      endereco: corpo.endereco || "",
      cidade: corpo.cidade || "Tangará da Serra",
      uf: corpo.uf || "MT",
      scoreConfiabilidade: Number(corpo.scoreConfiabilidade || 90),
      condicaoPagamento: corpo.condicaoPagamento || "30 dias",
      chavePix: corpo.chavePix || "",
      status: corpo.status || "ativo",
    };
    fornecedoresMemoria.unshift(novo);
    return reply.code(201).send({ sucesso: true, fornecedor: novo });
  });

  app.delete<{ Params: { id: string } }>("/painel/cadastros-mestres/fornecedores/:id", async (req, reply) => {
    fornecedoresMemoria = fornecedoresMemoria.filter((f) => f.id !== req.params.id);
    return reply.send({ sucesso: true });
  });

  // Pedidos Unificados (Cross-Business)
  app.get("/painel/cadastros-mestres/pedidos-unificados", async (_req: FastifyRequest, reply: FastifyReply) => {
    return reply.send({
      sucesso: true,
      total: pedidosMemoria.length,
      pedidos: pedidosMemoria,
    });
  });

  app.post("/painel/cadastros-mestres/pedidos-unificados", async (req: FastifyRequest, reply: FastifyReply) => {
    const corpo = req.body as Partial<PedidoUnificado>;
    if (!corpo.titulo || !corpo.negocio) {
      return reply.code(400).send({ erro: "Título e linha de negócio são obrigatórios." });
    }
    const prefixo = corpo.negocio.slice(0, 4).toUpperCase();
    const novo: PedidoUnificado = {
      id: `ped-${Date.now()}`,
      codigo: `PED-${prefixo}-2026-${Math.floor(100 + Math.random() * 900)}`,
      negocio: corpo.negocio as PedidoUnificado["negocio"],
      tipo: corpo.tipo || "Solicitação Comercial",
      titulo: corpo.titulo,
      solicitante: corpo.solicitante || "Equipe Casa Nova",
      clienteOuFornecedor: corpo.clienteOuFornecedor || "Não especificado",
      valorTotal: Number(corpo.valorTotal || 0),
      status: (corpo.status as PedidoUnificado["status"]) || "novo",
      nfeChave: corpo.nfeChave,
      dataCriacao: new Date().toISOString(),
      previsaoEntrega: corpo.previsaoEntrega,
      itensResumo: corpo.itensResumo || "",
    };
    pedidosMemoria.unshift(novo);
    return reply.code(201).send({ sucesso: true, pedido: novo });
  });

  app.patch<{ Params: { id: string } }>("/painel/cadastros-mestres/pedidos-unificados/:id", async (req, reply) => {
    const idx = pedidosMemoria.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return reply.code(404).send({ erro: "Pedido não encontrado." });
    const atual = pedidosMemoria[idx]!;
    const atualizado = { ...atual, ...(req.body as Partial<PedidoUnificado>) };
    pedidosMemoria[idx] = atualizado;
    return reply.send({ sucesso: true, pedido: atualizado });
  });

  // Comandas Barbearia Dino & Serviços
  app.get("/painel/cadastros-mestres/comandas", async (_req, reply) => {
    return reply.send({
      sucesso: true,
      total: comandasMemoria.length,
      comandas: comandasMemoria,
    });
  });

  app.post("/painel/cadastros-mestres/comandas", async (req, reply) => {
    const corpo = req.body as any;
    const nova = {
      id: `cmd-${Date.now()}`,
      numero: `CMD-${String(comandasMemoria.length + 1).padStart(3, "0")}`,
      cliente: corpo.cliente || "Cliente Balcão",
      barbeiro: corpo.barbeiro || "Bruno Silveira",
      servicos: corpo.servicos || ["Corte Masculino Premium Fade"],
      produtos: corpo.produtos || [],
      valorTotal: Number(corpo.valorTotal || 80),
      status: corpo.status || "em_cadeira",
      dataHora: new Date().toISOString(),
      formaPagamento: corpo.formaPagamento || "pix",
    };
    comandasMemoria.unshift(nova);
    return reply.code(201).send({ sucesso: true, comanda: nova });
  });

  app.patch<{ Params: { id: string } }>("/painel/cadastros-mestres/comandas/:id", async (req, reply) => {
    const idx = comandasMemoria.findIndex((c: any) => c.id === req.params.id);
    if (idx === -1) return reply.code(404).send({ erro: "Comanda não encontrada." });
    const atual = comandasMemoria[idx];
    const atualizado = { ...atual, ...(req.body as any) };
    comandasMemoria[idx] = atualizado;
    return reply.send({ sucesso: true, comanda: atualizado });
  });

  // Roleta de Metas & Gamificação
  app.post("/painel/cadastros-mestres/roleta/girar", async (req, reply) => {
    const corpo = req.body as any;
    const premios = [
      { id: "pix50", nome: "Bônus R$ 50 no Pix Instantâneo", tipo: "financeiro", valor: 50 },
      { id: "folga", nome: "Folga Especial na Segunda-feira", tipo: "beneficio", valor: 0 },
      { id: "pomada", nome: "Pomada Dino VIP Edição Colecionador", tipo: "produto", valor: 65 },
      { id: "comissao", nome: "+3% de Comissão Turbinada na Semana", tipo: "comissao", valor: 3 },
      { id: "almoco", nome: "Almoço VIP por Conta da Casa", tipo: "experiencia", valor: 80 },
    ];
    const sorteado = premios[Math.floor(Math.random() * premios.length)]!;
    const registro = {
      id: `rol-${Date.now()}`,
      colaborador: corpo.colaborador || "Bruno Silveira",
      premio: sorteado.nome,
      dataHora: new Date().toISOString(),
      status: "resgatado",
    };
    roletaHistoricoMemoria.unshift(registro);
    return reply.send({ sucesso: true, sorteado, registro });
  });

  app.get("/painel/cadastros-mestres/roleta/historico", async (_req, reply) => {
    return reply.send({ sucesso: true, historico: roletaHistoricoMemoria });
  });

  // Recuperação de Clientes (Avec) & WhatsApp
  app.get("/painel/cadastros-mestres/recuperacao-clientes", async (_req, reply) => {
    return reply.send({
      sucesso: true,
      total: clientesRecuperacaoMemoria.length,
      clientes: clientesRecuperacaoMemoria,
    });
  });

  app.post("/painel/cadastros-mestres/recuperacao-clientes/disparar", async (req, reply) => {
    const corpo = req.body as any;
    const cliente = clientesRecuperacaoMemoria.find((c: any) => c.id === corpo.clienteId);
    if (!cliente) return reply.code(404).send({ erro: "Cliente não localizado." });
    cliente.status = "mensagem_enviada";
    cliente.dataUltimoDisparo = new Date().toISOString();
    return reply.send({
      sucesso: true,
      mensagem: `WhatsApp enviado com sucesso para ${cliente.nome} (${cliente.telefone})!`,
      cliente,
    });
  });

  // DRE e Conciliação Financeira
  app.get("/painel/cadastros-mestres/dre", async (_req, reply) => {
    return reply.send({
      sucesso: true,
      periodo: "Novembro/2026",
      dre: {
        receitaBruta: 248650.0,
        deducoesImpostos: 14919.0,
        receitaLiquida: 233731.0,
        custosOperacionaisCMV: 87420.0,
        lucroBruto: 146311.0,
        despesasOperacionais: 52140.0,
        ebitda: 94171.0,
        depreciacaoAmortizacao: 4200.0,
        ebit: 89971.0,
        resultadoFinanceiro: -2150.0,
        lucroLiquido: 87821.0,
        margemLiquidaPct: 35.3,
      },
    });
  });

  // Resumo Geral e Indicadores
  app.get("/painel/cadastros-mestres/resumo", async (_req, reply) => {
    return reply.send({
      sucesso: true,
      indicadores: {
        totalFuncionarios: funcionariosMemoria.length,
        totalFornecedores: fornecedoresMemoria.length,
        totalPedidos: pedidosMemoria.length,
        pedidosPendentes: pedidosMemoria.filter((p) => p.status === "novo" || p.status === "em_atendimento").length,
        volumeTotalPedidos: pedidosMemoria.reduce((acc, p) => acc + p.valorTotal, 0),
        empresasAtivas: 5,
        modulosAtivos: 16,
      },
      fusoHorario: "America/Cuiaba (UTC-4)",
      localidade: "Tangará da Serra - MT",
    });
  });
}
