import {
  Activity,
  Building2,
  CheckCircle2,
  CreditCard,
  Edit,
  ExternalLink,
  Layers,
  Package,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  TrendingUp,
  Truck,
  UserPlus,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchPainel } from "../lib/api";
import { reais } from "../lib/formato";
import { PainelTelemetriaCircuitos } from "./PainelTelemetriaCircuitos";

export interface FuncionarioItem {
  id: string;
  matricula: string;
  nome: string;
  cpf: string;
  cargo: string;
  departamento: string;
  unidade: string;
  regime: string;
  salarioBase: number;
  comissaoPct: number;
  chavePix: string;
  telefone: string;
  email: string;
  status: "ativo" | "ferias" | "afastado";
  dataAdmissao: string;
  observacoes?: string;
}

export interface FornecedorItem {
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

export interface PlanoContaItem {
  codigo: string;
  descricao: string;
  tipo: "sintetica" | "analitica";
  natureza: "receita" | "custo" | "despesa" | "ativo" | "passivo";
  saldoAtual: number;
  centrosCustoVinculados: string[];
}

export interface FormaPagamentoItem {
  id: string;
  nome: string;
  tipo: "pix" | "boleto" | "cartao_credito" | "cartao_debito" | "ted" | "crediario" | "permuta";
  taxaOperacionalPct: number;
  prazoLiquidacaoDias: number;
  ativo: boolean;
  observacao: string;
}

const _FUNCIONARIOS_PADRAO: FuncionarioItem[] = [
  {
    id: "func-01",
    matricula: "MAT-2026-001",
    nome: "Carlos Eduardo Mendes",
    cpf: "452.189.721-04",
    cargo: "Corretor Sênior de Imóveis",
    departamento: "Comercial & Vendas",
    unidade: "Guimarães Construtora - Matriz Tangará",
    regime: "Corretor Associado",
    salarioBase: 3500,
    comissaoPct: 45,
    chavePix: "carlos.mendes@guimaraes.kytto.com.br",
    telefone: "(65) 99654-2110",
    email: "carlos.mendes@guimaraes.kytto.com.br",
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
    unidade: "Guimarães Construtora - Matriz Tangará",
    regime: "Corretor Associado",
    salarioBase: 3200,
    comissaoPct: 45,
    chavePix: "mariana.lemos@guimaraes.kytto.com.br",
    telefone: "(65) 99812-4099",
    email: "mariana.lemos@guimaraes.kytto.com.br",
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
    unidade: "Construtora Guimarães Construtora - Canteiro Tarumã",
    regime: "CLT",
    salarioBase: 12500,
    comissaoPct: 5,
    chavePix: "ricardo.silveira@guimaraes.kytto.com.br",
    telefone: "(65) 99933-8712",
    email: "ricardo.silveira@guimaraes.kytto.com.br",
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
    unidade: "Construtora Guimarães Construtora - Residencial Manacá",
    regime: "CLT",
    salarioBase: 9800,
    comissaoPct: 0,
    chavePix: "carlos.maia@guimaraes.kytto.com.br",
    telefone: "(65) 99677-3341",
    email: "carlos.maia@guimaraes.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2023-08-20",
    observacoes: "CREA-MT 14.502/D · Auditoria de normas ABNT e laudos de concreto.",
  },
  {
    id: "func-05",
    matricula: "MAT-2026-005",
    nome: "Mestre Arnaldo Fontes",
    cpf: "551.229.801-65",
    cargo: "Mestre Geral de Obras",
    departamento: "Operações de Campo",
    unidade: "Construtora Guimarães Construtora - Canteiros Regionais",
    regime: "CLT",
    salarioBase: 6500,
    comissaoPct: 2,
    chavePix: "65996024411",
    telefone: "(65) 99602-4411",
    email: "arnaldo.fontes@guimaraes.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2022-11-05",
    observacoes: "Fundações, armação de vigas Gerdau e concretagem.",
  },
  {
    id: "func-06",
    matricula: "MAT-2026-006",
    nome: "Dra. Amanda Peixoto",
    cpf: "902.115.431-77",
    cargo: "Optometrista Responsável & Gerente",
    departamento: "Atendimento Óptico",
    unidade: "Ótica Guimarães Construtora - Tangará Centro",
    regime: "CLT",
    salarioBase: 7800,
    comissaoPct: 8,
    chavePix: "amanda.peixoto@guimaraes.kytto.com.br",
    telefone: "(65) 99988-1205",
    email: "amanda.peixoto@guimaraes.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2024-01-15",
    observacoes: "CBOO 11.234 · Lentes progressivas multifocais Zeiss.",
  },
  {
    id: "func-07",
    matricula: "MAT-2026-007",
    nome: "Bruno Silveira Santos",
    cpf: "219.882.341-19",
    cargo: "Barbeiro Master & Instrutor",
    departamento: "Serviços & Atendimento",
    unidade: "Barbearia Kytto Prime / Clube Executivo",
    regime: "PJ",
    salarioBase: 2500,
    comissaoPct: 50,
    chavePix: "bruno.kytto@guimaraes.kytto.com.br",
    telefone: "(65) 99611-7788",
    email: "bruno.kytto@guimaraes.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2023-05-12",
    observacoes: "Mestre em cortes clássicos, barba com toalha quente e comandas.",
  },
  {
    id: "func-08",
    matricula: "MAT-2026-008",
    nome: "Juliana Rocha de Souza",
    cpf: "641.902.551-40",
    cargo: "Supervisora Financeira & Controladoria",
    departamento: "Financeiro & Tesouraria",
    unidade: "Holding Guimarães Construtora - Sede",
    regime: "CLT",
    salarioBase: 6200,
    comissaoPct: 0,
    chavePix: "juliana.rocha@guimaraes.kytto.com.br",
    telefone: "(65) 99899-6632",
    email: "juliana.rocha@guimaraes.kytto.com.br",
    status: "ativo",
    dataAdmissao: "2023-09-01",
    observacoes: "Conciliação TEF/PIX, DRE e contas a pagar/receber.",
  },
];

const _FORNECEDORES_PADRAO: FornecedorItem[] = [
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

const PLANO_CONTAS_PADRAO: PlanoContaItem[] = [
  {
    codigo: "1.01.01",
    descricao: "Caixa Geral e Bancos Movimento (Disponível)",
    tipo: "sintetica",
    natureza: "ativo",
    saldoAtual: 348500,
    centrosCustoVinculados: ["Matriz Tangará", "Sede Corporativa"],
  },
  {
    codigo: "3.01.01",
    descricao: "Receita de Venda de Imóveis e Lançamentos",
    tipo: "analitica",
    natureza: "receita",
    saldoAtual: 1480000,
    centrosCustoVinculados: ["Guimarães Construtora"],
  },
  {
    codigo: "3.01.02",
    descricao: "Receita de Empreitadas e Construção Civil",
    tipo: "analitica",
    natureza: "receita",
    saldoAtual: 890000,
    centrosCustoVinculados: ["Construtora Guimarães Construtora"],
  },
  {
    codigo: "3.01.03",
    descricao: "Receita de Venda de Lentes e Armações Ópticas",
    tipo: "analitica",
    natureza: "receita",
    saldoAtual: 142500,
    centrosCustoVinculados: ["Ótica Guimarães Construtora"],
  },
  {
    codigo: "3.01.04",
    descricao: "Receita de Serviços de Barbearia & Clube Executivo",
    tipo: "analitica",
    natureza: "receita",
    saldoAtual: 38900,
    centrosCustoVinculados: ["Barbearia Kytto Prime"],
  },
  {
    codigo: "4.01.01",
    descricao: "Custos Diretos com Cimento, Aço e Insumos de Obras",
    tipo: "analitica",
    natureza: "custo",
    saldoAtual: 420800,
    centrosCustoVinculados: ["Canteiro Tarumã", "Canteiro Manacá"],
  },
  {
    codigo: "4.01.02",
    descricao: "Comissões e Honorários de Corretores CRECI",
    tipo: "analitica",
    natureza: "custo",
    saldoAtual: 185000,
    centrosCustoVinculados: ["Guimarães Construtora"],
  },
  {
    codigo: "5.01.01",
    descricao: "Despesas Administrativas, TI e Licenciamento GCP",
    tipo: "analitica",
    natureza: "despesa",
    saldoAtual: 45200,
    centrosCustoVinculados: ["Holding Guimarães Construtora"],
  },
];

const FORMAS_PAGAMENTO_PADRAO: FormaPagamentoItem[] = [
  {
    id: "fp-01",
    nome: "Pix Dinâmico / QR Code EMVCo (Bacen)",
    tipo: "pix",
    taxaOperacionalPct: 0.0,
    prazoLiquidacaoDias: 0,
    ativo: true,
    observacao: "Liquidação em tempo real, sem tarifa bancária intermediária.",
  },
  {
    id: "fp-02",
    nome: "Boleto Febraban Híbrido com Bolecode Pix",
    tipo: "boleto",
    taxaOperacionalPct: 1.2,
    prazoLiquidacaoDias: 1,
    ativo: true,
    observacao: "Emissão própria soberana em CNAB 240 colunas e I25 vetorial.",
  },
  {
    id: "fp-03",
    nome: "Cartão de Crédito TEF / Multi-Bandeiras",
    tipo: "cartao_credito",
    taxaOperacionalPct: 2.8,
    prazoLiquidacaoDias: 30,
    ativo: true,
    observacao: "Parcelamento em até 12x para ótica, suprimentos e serviços.",
  },
  {
    id: "fp-04",
    nome: "Cartão de Débito TEF Integrado",
    tipo: "cartao_debito",
    taxaOperacionalPct: 1.1,
    prazoLiquidacaoDias: 1,
    ativo: true,
    observacao: "TEF homologado com conciliação automática bancária.",
  },
  {
    id: "fp-05",
    nome: "Financiamento Habitacional Bancário (SBPE/Caixa)",
    tipo: "ted",
    taxaOperacionalPct: 0.0,
    prazoLiquidacaoDias: 15,
    ativo: true,
    observacao: "Liberação de recursos após registro do contrato no RGI.",
  },
  {
    id: "fp-06",
    nome: "Crediário Próprio Guimarães Construtora (Carnê)",
    tipo: "crediario",
    taxaOperacionalPct: 0.0,
    prazoLiquidacaoDias: 30,
    ativo: true,
    observacao: "Financiamento direto para materiais e serviços do clube.",
  },
];

const EMPRESAS_GRUPO = [
  {
    id: "emp-01",
    nome: "Guimarães Construtora Ltda",
    cnpj: "54.518.772/0001-49",
    ramo: "Intermediação Imobiliária, Lançamentos e Avaliações",
    cidade: "Tangará da Serra / MT",
    modulosAtivos: ["Imobiliária", "CRM", "Leilões", "Crédito Corban", "Marketing IA"],
    status: "Operação Ativa",
  },
  {
    id: "emp-02",
    nome: "Construtora Guimarães Construtora Ltda",
    cnpj: "54.518.772/0002-20",
    ramo: "Construção Civil, Empreitadas, Projetos e Obras Residenciais",
    cidade: "Tangará da Serra / MT",
    modulosAtivos: ["Construtora", "Obras", "Suprimentos", "Comprador IA", "Minutas Art. 618"],
    status: "Operação Ativa",
  },
  {
    id: "emp-03",
    nome: "Ótica Guimarães Construtora Ltda",
    cnpj: "54.518.772/0003-00",
    ramo: "Comércio Varejista Óptico, Lentes Zeiss e Armações",
    cidade: "Tangará da Serra / MT",
    modulosAtivos: ["Ótica", "PDV", "Receitas", "NFC-e", "Laboratório"],
    status: "Operação Ativa",
  },
  {
    id: "emp-04",
    nome: "Barbearia Kytto Prime / Clube Executivo",
    cnpj: "54.518.772/0004-92",
    ramo: "Atendimento Pessoal, Comandas, Planos VIP e Clube de Vantagens",
    cidade: "Tangará da Serra / MT",
    modulosAtivos: ["Atendimento", "Comandas", "Agenda Executiva", "Assinaturas", "Comissões"],
    status: "Operação Ativa",
  },
  {
    id: "emp-05",
    nome: "Holding Guimarães Construtora Participações S/A",
    cnpj: "54.518.772/0000-68",
    ramo: "Gestão Corporativa, Governança, DRE e Tesouraria Central",
    cidade: "Tangará da Serra / MT",
    modulosAtivos: ["ERP Integrado", "Central de Aprovações", "DRE", "Auditoria SHA-256"],
    status: "Operação Ativa",
  },
];

type AbaCadastros =
  | "funcionarios"
  | "fornecedores"
  | "pedidos_link"
  | "plano_contas"
  | "formas_pagamento"
  | "empresas_modulos"
  | "telemetria";

export default function CadastrosBase() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab") as AbaCadastros | null;
  const [abaAtiva, setAbaAtiva] = useState<AbaCadastros>(() => {
    if (
      tabParam &&
      [
        "funcionarios",
        "fornecedores",
        "pedidos_link",
        "plano_contas",
        "formas_pagamento",
        "empresas_modulos",
        "telemetria",
      ].includes(tabParam)
    ) {
      return tabParam;
    }
    return "funcionarios";
  });

  useEffect(() => {
    if (
      tabParam &&
      [
        "funcionarios",
        "fornecedores",
        "pedidos_link",
        "plano_contas",
        "formas_pagamento",
        "empresas_modulos",
        "telemetria",
      ].includes(tabParam)
    ) {
      setAbaAtiva(tabParam);
    }
  }, [tabParam]);
  const [termoBusca, setTermoBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [funcionarios, setFuncionarios] = useState<FuncionarioItem[]>([]);
  const [fornecedores, setFornecedores] = useState<FornecedorItem[]>([]);
  const [modalNovoFuncionario, setModalNovoFuncionario] = useState(false);
  const [modalNovoFornecedor, setModalNovoFornecedor] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Formulário Novo Funcionário
  const [formFunc, setFormFunc] = useState({
    nome: "",
    cpf: "",
    cargo: "",
    departamento: "Comercial & Vendas",
    unidade: "Guimarães Construtora - Matriz Tangará",
    regime: "CLT",
    salarioBase: "4500",
    comissaoPct: "10",
    chavePix: "",
    telefone: "",
    email: "",
    observacoes: "",
  });

  // Formulário Novo Fornecedor
  const [formForn, setFormForn] = useState({
    razaoSocial: "",
    nomeFantasia: "",
    cnpj: "",
    inscricaoEstadual: "",
    categoria: "Construção Civil & Materiais",
    telefone: "",
    email: "",
    endereco: "",
    cidade: "Tangará da Serra",
    uf: "MT",
    condicaoPagamento: "28 dias (Boleto)",
    chavePix: "",
  });

  const [erroRemoto, setErroRemoto] = useState<string | null>(null);
  const carregarDadosRemotos = useCallback(async () => {
    setErroRemoto(null);
    // Fornecedores para toda a equipe; funcionários (dados de RH) só para administrador.
    try {
      const f = await fetchPainel<{ fornecedores: FornecedorItem[] }>("/painel/cadastros-mestres/fornecedores");
      setFornecedores(Array.isArray(f?.fornecedores) ? f.fornecedores : _FORNECEDORES_PADRAO);
    } catch (e) {
      setErroRemoto((e as Error).message);
      setFornecedores(_FORNECEDORES_PADRAO);
    }
    try {
      const d = await fetchPainel<{ funcionarios: FuncionarioItem[] }>("/painel/cadastros-mestres/funcionarios");
      setFuncionarios(Array.isArray(d?.funcionarios) ? d.funcionarios : _FUNCIONARIOS_PADRAO);
    } catch {
      setFuncionarios(_FUNCIONARIOS_PADRAO);
    }
  }, []);

  useEffect(() => {
    carregarDadosRemotos();
  }, [carregarDadosRemotos]);

  const funcionariosFiltrados = useMemo(() => {
    return (funcionarios || _FUNCIONARIOS_PADRAO).filter((f) => {
      const bateTermo =
        !termoBusca ||
        f.nome.toLowerCase().includes(termoBusca.toLowerCase()) ||
        f.cargo.toLowerCase().includes(termoBusca.toLowerCase()) ||
        f.departamento.toLowerCase().includes(termoBusca.toLowerCase()) ||
        f.cpf.includes(termoBusca);
      const bateStatus = filtroStatus === "todos" || f.status === filtroStatus;
      return bateTermo && bateStatus;
    });
  }, [funcionarios, termoBusca, filtroStatus]);

  const fornecedoresFiltrados = useMemo(() => {
    return (fornecedores || _FORNECEDORES_PADRAO).filter((forn) => {
      const bateTermo =
        !termoBusca ||
        forn.razaoSocial.toLowerCase().includes(termoBusca.toLowerCase()) ||
        forn.nomeFantasia.toLowerCase().includes(termoBusca.toLowerCase()) ||
        forn.categoria.toLowerCase().includes(termoBusca.toLowerCase()) ||
        forn.cnpj.includes(termoBusca);
      const bateStatus = filtroStatus === "todos" || forn.status === filtroStatus;
      return bateTermo && bateStatus;
    });
  }, [fornecedores, termoBusca, filtroStatus]);

  const salvarNovoFuncionario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFunc.nome || !formFunc.cpf || !formFunc.cargo) {
      alert("Preencha Nome, CPF e Cargo do colaborador.");
      return;
    }
    let novo: FuncionarioItem;
    try {
      ({ funcionario: novo } = await fetchPainel<{ funcionario: FuncionarioItem }>(
        "/painel/cadastros-mestres/funcionarios",
        {
          method: "POST",
          body: JSON.stringify({
            nome: formFunc.nome,
            cpf: formFunc.cpf,
            cargo: formFunc.cargo,
            departamento: formFunc.departamento,
            unidade: formFunc.unidade,
            regime: formFunc.regime,
            salarioBase: Number(formFunc.salarioBase || 0),
            comissaoPct: Number(formFunc.comissaoPct || 0),
            chavePix: formFunc.chavePix,
            telefone: formFunc.telefone,
            email: formFunc.email,
            observacoes: formFunc.observacoes,
          }),
        },
      ));
    } catch (erro) {
      alert((erro as Error).message);
      return;
    }
    setFuncionarios((ant) => [novo, ...ant]);
    setModalNovoFuncionario(false);
    setMensagemSucesso(`Colaborador ${novo.nome} matriculado com sucesso.`);
    setTimeout(() => setMensagemSucesso(null), 4000);
  };

  const salvarNovoFornecedor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formForn.razaoSocial || !formForn.cnpj) {
      alert("Preencha Razão Social e CNPJ do fornecedor.");
      return;
    }
    let novo: FornecedorItem;
    try {
      ({ fornecedor: novo } = await fetchPainel<{ fornecedor: FornecedorItem }>(
        "/painel/cadastros-mestres/fornecedores",
        {
          method: "POST",
          body: JSON.stringify({
            razaoSocial: formForn.razaoSocial,
            nomeFantasia: formForn.nomeFantasia,
            cnpj: formForn.cnpj,
            inscricaoEstadual: formForn.inscricaoEstadual,
            categoria: formForn.categoria,
            telefone: formForn.telefone,
            email: formForn.email,
            endereco: formForn.endereco,
            cidade: formForn.cidade,
            uf: formForn.uf,
            condicaoPagamento: formForn.condicaoPagamento,
            chavePix: formForn.chavePix,
          }),
        },
      ));
    } catch (erro) {
      alert((erro as Error).message);
      return;
    }
    setFornecedores((ant) => [novo, ...ant]);
    setModalNovoFornecedor(false);
    setMensagemSucesso(`Fornecedor ${novo.nomeFantasia} cadastrado com sucesso.`);
    setTimeout(() => setMensagemSucesso(null), 4000);
  };

  return (
    <div className="painel-pagina" style={{ maxWidth: 1400, margin: "0 auto", padding: "16px 20px" }}>
      {erroRemoto && (
        <p role="alert" style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 14px", borderRadius: 8 }}>
          {erroRemoto}
        </p>
      )}
      {/* Header Executivo */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: "#fff",
          padding: "24px 28px",
          borderRadius: 16,
          marginBottom: 24,
          boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: "#38bdf8",
                display: "flex",
                alignItems: "center",
                gap: 6,
                marginBottom: 6,
              }}
            >
              <ShieldCheck size={14} /> GOVERNANÇA & OPERAÇÕES COMPARTILHADAS · GUIMARÃES
            </span>
            <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, color: "#f8fafc" }}>Cadastros Base da Plataforma</h1>
            <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: 14, maxWidth: 800 }}>
              Base mestre corporativa compartilhada entre todos os módulos do ecossistema: Imobiliária, Construtora,
              Ótica e Serviços. Gestão de colaboradores, fornecedores homologados, contas e pedidos unificados.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link
              to="/plataforma/pedidos"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#0284c7",
                color: "#fff",
                padding: "10px 16px",
                borderRadius: 10,
                fontWeight: 700,
                fontSize: 13,
                textDecoration: "none",
                boxShadow: "0 2px 8px rgba(2, 132, 199, 0.4)",
              }}
            >
              <Package size={16} /> Abrir Central de Pedidos (/pedidos)
            </Link>
            <Link
              to="/plataforma/erp"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.1)",
                color: "#e2e8f0",
                padding: "10px 16px",
                borderRadius: 10,
                fontWeight: 600,
                fontSize: 13,
                textDecoration: "none",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              <TrendingUp size={16} /> Ir ao ERP Completo
            </Link>
          </div>
        </div>

        {/* Indicadores Rápidos */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 14,
            marginTop: 22,
            paddingTop: 18,
            borderTop: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <div style={{ background: "rgba(255,255,255,0.06)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>Quadro de Colaboradores</span>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#38bdf8", marginTop: 2 }}>
              {funcionarios.length} Ativos
            </div>
            <span style={{ fontSize: 11, color: "#64748b" }}>CLT, PJ e Corretores CRECI</span>
          </div>
          <div style={{ background: "rgba(255,255,255,0.06)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>Fornecedores Homologados</span>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#4ade80", marginTop: 2 }}>
              {fornecedores.length} Cadastrados
            </div>
            <span style={{ fontSize: 11, color: "#64748b" }}>Score médio de 95/100 MT</span>
          </div>
          <div style={{ background: "rgba(255,255,255,0.06)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>Empresas do Grupo</span>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#facc15", marginTop: 2 }}>
              {EMPRESAS_GRUPO.length} Unidades
            </div>
            <span style={{ fontSize: 11, color: "#64748b" }}>Isolamento multitenant seguro</span>
          </div>
          <div style={{ background: "rgba(255,255,255,0.06)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>Formas de Pagamento</span>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#e879f9", marginTop: 2 }}>
              {FORMAS_PAGAMENTO_PADRAO.length} Modalidades
            </div>
            <span style={{ fontSize: 11, color: "#64748b" }}>Pix Bacen, Boletos e TEF</span>
          </div>
        </div>
      </div>

      {mensagemSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #10b981",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: 10,
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          <CheckCircle2 size={18} color="#10b981" /> {mensagemSucesso}
        </div>
      )}

      {/* Navegação por Abas dos Cadastros Base */}
      <div
        style={{
          display: "flex",
          gap: 6,
          borderBottom: "2px solid #e2e8f0",
          marginBottom: 20,
          overflowX: "auto",
          paddingBottom: 2,
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("funcionarios")}
          style={{
            padding: "10px 18px",
            background: abaAtiva === "funcionarios" ? "#0284c7" : "transparent",
            color: abaAtiva === "funcionarios" ? "#fff" : "#475569",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Users size={16} /> Colaboradores & Equipe ({funcionarios.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("fornecedores")}
          style={{
            padding: "10px 18px",
            background: abaAtiva === "fornecedores" ? "#0284c7" : "transparent",
            color: abaAtiva === "fornecedores" ? "#fff" : "#475569",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Truck size={16} /> Fornecedores & Parceiros ({fornecedores.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("pedidos_link")}
          style={{
            padding: "10px 18px",
            background: abaAtiva === "pedidos_link" ? "#0284c7" : "transparent",
            color: abaAtiva === "pedidos_link" ? "#fff" : "#475569",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Package size={16} /> Pedidos Unificados (/pedidos)
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("plano_contas")}
          style={{
            padding: "10px 18px",
            background: abaAtiva === "plano_contas" ? "#0284c7" : "transparent",
            color: abaAtiva === "plano_contas" ? "#fff" : "#475569",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Layers size={16} /> Plano de Contas & Centros de Custo
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("formas_pagamento")}
          style={{
            padding: "10px 18px",
            background: abaAtiva === "formas_pagamento" ? "#0284c7" : "transparent",
            color: abaAtiva === "formas_pagamento" ? "#fff" : "#475569",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CreditCard size={16} /> Formas de Pagamento
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("empresas_modulos")}
          style={{
            padding: "10px 18px",
            background: abaAtiva === "empresas_modulos" ? "#0284c7" : "transparent",
            color: abaAtiva === "empresas_modulos" ? "#fff" : "#475569",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Building2 size={16} /> Empresas & Módulos
        </button>
        <button
          type="button"
          onClick={() => {
            setAbaAtiva("telemetria");
            setSearchParams({ tab: "telemetria" });
          }}
          style={{
            padding: "10px 18px",
            background: abaAtiva === "telemetria" ? "#0284c7" : "transparent",
            color: abaAtiva === "telemetria" ? "#fff" : "#475569",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Activity size={16} /> Telemetria de Circuitos (34)
        </button>
      </div>

      {/* Barra de Filtros e Busca */}
      {(abaAtiva === "funcionarios" || abaAtiva === "fornecedores") && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
            background: "#fff",
            padding: "12px 16px",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 280 }}>
            <Search size={18} color="#64748b" />
            <input
              type="text"
              placeholder={
                abaAtiva === "funcionarios"
                  ? "Buscar por nome, cargo, departamento ou CPF..."
                  : "Buscar por razão social, nome fantasia, CNPJ ou categoria..."
              }
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              style={{
                border: "none",
                outline: "none",
                width: "100%",
                fontSize: 14,
                color: "#1e293b",
              }}
            />
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                color: "#334155",
                background: "#f8fafc",
              }}
            >
              <option value="todos">Status: Todos</option>
              <option value="ativo">🟢 Ativo</option>
              <option value="ferias">🟡 Em Férias</option>
              <option value="afastado">🔴 Afastado / Inativo</option>
            </select>
            {abaAtiva === "funcionarios" ? (
              <button
                type="button"
                onClick={() => setModalNovoFuncionario(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  background: "#0f172a",
                  color: "#fff",
                  padding: "8px 16px",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 13,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <UserPlus size={16} /> Novo Colaborador
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setModalNovoFornecedor(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  background: "#0f172a",
                  color: "#fff",
                  padding: "8px 16px",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 13,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <Plus size={16} /> Novo Fornecedor
              </button>
            )}
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 1: FUNCIONÁRIOS */}
      {abaAtiva === "funcionarios" && (
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px" }}>Matrícula & Colaborador</th>
                <th style={{ padding: "12px 16px" }}>Cargo & Departamento</th>
                <th style={{ padding: "12px 16px" }}>Unidade & Regime</th>
                <th style={{ padding: "12px 16px" }}>Remuneração & Comissão</th>
                <th style={{ padding: "12px 16px" }}>Chave Pix & Contato</th>
                <th style={{ padding: "12px 16px" }}>Status</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {funcionariosFiltrados.map((func) => (
                <tr key={func.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>{func.nome}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      {func.matricula} · CPF: {func.cpf}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 600, color: "#334155" }}>{func.cargo}</div>
                    <span style={{ fontSize: 12, color: "#0284c7" }}>{func.departamento}</span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ color: "#334155" }}>{func.unidade}</div>
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: 2,
                        padding: "2px 8px",
                        borderRadius: 6,
                        background: "#f1f5f9",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#475569",
                      }}
                    >
                      {func.regime}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{reais(func.salarioBase)}</div>
                    <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 600 }}>
                      {func.comissaoPct > 0 ? `+ ${func.comissaoPct}% comissão` : "Sem comissão"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontSize: 12, color: "#334155", display: "flex", alignItems: "center", gap: 4 }}>
                      <Phone size={12} color="#64748b" /> {func.telefone}
                    </div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>PIX: {func.chavePix}</span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 700,
                        background:
                          func.status === "ativo" ? "#ecfdf5" : func.status === "ferias" ? "#fef3c7" : "#fef2f2",
                        color: func.status === "ativo" ? "#15803d" : func.status === "ferias" ? "#b45309" : "#b91c1c",
                      }}
                    >
                      {func.status === "ativo" ? "✓ Ativo" : func.status === "ferias" ? "✈ Em Férias" : "✕ Afastado"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right" }}>
                    <button
                      type="button"
                      title="Editar ficha"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "#0284c7",
                        padding: 4,
                      }}
                    >
                      <Edit size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CONTEÚDO DA ABA 2: FORNECEDORES */}
      {abaAtiva === "fornecedores" && (
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px" }}>Razão Social & Nome Fantasia</th>
                <th style={{ padding: "12px 16px" }}>CNPJ & Inscrição Estadual</th>
                <th style={{ padding: "12px 16px" }}>Categoria de Suprimentos</th>
                <th style={{ padding: "12px 16px" }}>Score & Confiabilidade</th>
                <th style={{ padding: "12px 16px" }}>Condição & Chave Pix</th>
                <th style={{ padding: "12px 16px" }}>Cidade / Local</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {fornecedoresFiltrados.map((forn) => (
                <tr key={forn.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>{forn.nomeFantasia}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>{forn.razaoSocial}</span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 600, color: "#334155" }}>{forn.cnpj}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>IE: {forn.inscricaoEstadual}</span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        background: "#f0fdf4",
                        color: "#166534",
                        fontWeight: 600,
                        fontSize: 12,
                      }}
                    >
                      {forn.categoria}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: forn.scoreConfiabilidade >= 95 ? "#16a34a" : "#ca8a04",
                        }}
                      >
                        {forn.scoreConfiabilidade}/100
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>Auditoria MT</span>
                    </div>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 600, color: "#334155" }}>{forn.condicaoPagamento}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>PIX: {forn.chavePix}</span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ color: "#334155" }}>
                      {forn.cidade} - {forn.uf}
                    </div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>{forn.telefone}</span>
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right" }}>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 700,
                        background: "#ecfdf5",
                        color: "#15803d",
                      }}
                    >
                      ✓ Homologado
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CONTEÚDO DA ABA 3: PEDIDOS UNIFICADOS LINK & VISUALIZADOR */}
      {abaAtiva === "pedidos_link" && (
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Central de Pedidos Cross-Business
              </h2>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
                Todos os pedidos, ordens de serviço, requisições de compras e propostas imobiliárias consolidados.
              </p>
            </div>
            <Link
              to="/plataforma/pedidos"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#0284c7",
                color: "#fff",
                padding: "10px 18px",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                textDecoration: "none",
              }}
            >
              <ExternalLink size={16} /> Acessar Tela Exclusiva /plataforma/pedidos
            </Link>
          </div>
          <div
            style={{
              background: "#f8fafc",
              border: "1px dashed #cbd5e1",
              borderRadius: 10,
              padding: "20px",
              textAlign: "center",
            }}
          >
            <Package size={36} color="#0284c7" style={{ marginBottom: 10 }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#1e293b" }}>
              A Central de Pedidos possui interface dedicada com filtros avançados
            </h3>
            <p style={{ color: "#64748b", fontSize: 13, maxWidth: 600, margin: "6px auto 16px" }}>
              Você pode criar, aprovar, despachar e auditar pedidos de suprimentos de obras, compras da ótica, serviços
              da barbearia e propostas de compra e venda imobiliária.
            </p>
            <Link
              to="/plataforma/pedidos"
              style={{
                display: "inline-block",
                background: "#0f172a",
                color: "#fff",
                padding: "10px 20px",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                textDecoration: "none",
              }}
            >
              Ir para /plataforma/pedidos agora
            </Link>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 4: PLANO DE CONTAS */}
      {abaAtiva === "plano_contas" && (
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: "#0f172a" }}>
              Plano de Contas Unificado & Centros de Custo
            </h2>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Estrutura contábil padronizada para classificação financeira e geração de DRE gerencial em tempo real.
            </p>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px" }}>Código Contábil</th>
                <th style={{ padding: "12px 16px" }}>Descrição da Conta</th>
                <th style={{ padding: "12px 16px" }}>Tipo & Natureza</th>
                <th style={{ padding: "12px 16px" }}>Saldo Acumulado</th>
                <th style={{ padding: "12px 16px" }}>Centros de Custo Vinculados</th>
              </tr>
            </thead>
            <tbody>
              {PLANO_CONTAS_PADRAO.map((conta) => (
                <tr key={conta.codigo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "14px 16px", fontWeight: 700, color: "#0284c7" }}>{conta.codigo}</td>
                  <td style={{ padding: "14px 16px", fontWeight: 600, color: "#0f172a" }}>{conta.descricao}</td>
                  <td style={{ padding: "14px 16px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        background:
                          conta.natureza === "receita" ? "#ecfdf5" : conta.natureza === "custo" ? "#fef2f2" : "#f8fafc",
                        color:
                          conta.natureza === "receita" ? "#15803d" : conta.natureza === "custo" ? "#b91c1c" : "#475569",
                      }}
                    >
                      {conta.natureza} ({conta.tipo})
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px", fontWeight: 700, color: "#0f172a" }}>{reais(conta.saldoAtual)}</td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {conta.centrosCustoVinculados.map((cc) => (
                        <span
                          key={cc}
                          style={{
                            padding: "2px 8px",
                            borderRadius: 4,
                            background: "#f1f5f9",
                            fontSize: 11,
                            color: "#334155",
                          }}
                        >
                          {cc}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CONTEÚDO DA ABA 5: FORMAS DE PAGAMENTO */}
      {abaAtiva === "formas_pagamento" && (
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: "#0f172a" }}>
              Modalidades de Pagamento & Cobrança Homologadas
            </h2>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Configurações de prazos de compensação, taxas operacionais e regras de conciliação TEF/PIX.
            </p>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px" }}>Modalidade</th>
                <th style={{ padding: "12px 16px" }}>Taxa Operacional (%)</th>
                <th style={{ padding: "12px 16px" }}>Prazo de Compensação</th>
                <th style={{ padding: "12px 16px" }}>Observações Regulatórias</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {FORMAS_PAGAMENTO_PADRAO.map((fp) => (
                <tr key={fp.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "14px 16px", fontWeight: 700, color: "#0f172a" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <CreditCard size={16} color="#0284c7" /> {fp.nome}
                    </div>
                  </td>
                  <td style={{ padding: "14px 16px", fontWeight: 600, color: "#334155" }}>
                    {fp.taxaOperacionalPct.toFixed(2)}%
                  </td>
                  <td style={{ padding: "14px 16px", color: "#334155" }}>
                    {fp.prazoLiquidacaoDias === 0 ? "Imediato (D+0)" : `D+${fp.prazoLiquidacaoDias} dias`}
                  </td>
                  <td style={{ padding: "14px 16px", color: "#64748b", fontSize: 12 }}>{fp.observacao}</td>
                  <td style={{ padding: "14px 16px", textAlign: "right" }}>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 700,
                        background: "#ecfdf5",
                        color: "#15803d",
                      }}
                    >
                      ✓ Ativo
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CONTEÚDO DA ABA 6: EMPRESAS & MÓDULOS */}
      {abaAtiva === "empresas_modulos" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          {EMPRESAS_GRUPO.map((emp) => (
            <div
              key={emp.id}
              style={{
                background: "#fff",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 8,
                  }}
                >
                  <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#0f172a" }}>{emp.nome}</h3>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 10,
                      background: "#ecfdf5",
                      color: "#15803d",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    ✓ Ativa
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>
                  CNPJ: <strong>{emp.cnpj}</strong> · {emp.cidade}
                </div>
                <p style={{ fontSize: 13, color: "#334155", margin: "0 0 14px", lineHeight: 1.4 }}>{emp.ramo}</p>
                <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    Módulos Liberados:
                  </span>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                    {emp.modulosAtivos.map((mod) => (
                      <span
                        key={mod}
                        style={{
                          padding: "2px 8px",
                          borderRadius: 6,
                          background: "#f0f9ff",
                          color: "#0369a1",
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONTEÚDO DA ABA 7: TELEMETRIA DE CIRCUITOS OFICIAIS */}
      {abaAtiva === "telemetria" && (
        <div style={{ marginTop: 10 }}>
          <PainelTelemetriaCircuitos embutido />
        </div>
      )}

      {/* MODAL NOVO FUNCIONÁRIO */}
      {modalNovoFuncionario && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              maxWidth: 600,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>Cadastrar Novo Colaborador</h2>
              <button
                type="button"
                onClick={() => setModalNovoFuncionario(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={salvarNovoFuncionario} style={{ display: "grid", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Lucas Gabriel Silveira"
                  value={formFunc.nome}
                  onChange={(e) => setFormFunc({ ...formFunc, nome: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    CPF *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="000.000.000-00"
                    value={formFunc.cpf}
                    onChange={(e) => setFormFunc({ ...formFunc, cpf: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Cargo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Engenheiro Civil / Corretor"
                    value={formFunc.cargo}
                    onChange={(e) => setFormFunc({ ...formFunc, cargo: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Departamento
                  </label>
                  <select
                    value={formFunc.departamento}
                    onChange={(e) => setFormFunc({ ...formFunc, departamento: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  >
                    <option value="Comercial & Vendas">Comercial & Vendas</option>
                    <option value="Engenharia & Obras">Engenharia & Obras</option>
                    <option value="Atendimento Óptico">Atendimento Óptico</option>
                    <option value="Serviços & Atendimento">Serviços & Atendimento</option>
                    <option value="Financeiro & Tesouraria">Financeiro & Tesouraria</option>
                    <option value="Jurídico & Compliance">Jurídico & Compliance</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Regime de Trabalho
                  </label>
                  <select
                    value={formFunc.regime}
                    onChange={(e) => setFormFunc({ ...formFunc, regime: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  >
                    <option value="CLT">CLT (Consolidação das Leis do Trabalho)</option>
                    <option value="PJ">PJ (Prestador Pessoa Jurídica)</option>
                    <option value="Corretor Associado">Corretor Associado (CRECI)</option>
                    <option value="Autônomo">Autônomo</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Salário Base (R$)
                  </label>
                  <input
                    type="number"
                    value={formFunc.salarioBase}
                    onChange={(e) => setFormFunc({ ...formFunc, salarioBase: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Comissão (%)
                  </label>
                  <input
                    type="number"
                    value={formFunc.comissaoPct}
                    onChange={(e) => setFormFunc({ ...formFunc, comissaoPct: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Chave PIX
                  </label>
                  <input
                    type="text"
                    placeholder="CPF, E-mail ou Telefone"
                    value={formFunc.chavePix}
                    onChange={(e) => setFormFunc({ ...formFunc, chavePix: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="(65) 99999-9999"
                    value={formFunc.telefone}
                    onChange={(e) => setFormFunc({ ...formFunc, telefone: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoFuncionario(false)}
                  style={{
                    padding: "10px 16px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    background: "#0284c7",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Colaborador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVO FORNECEDOR */}
      {modalNovoFornecedor && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              maxWidth: 600,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>Homologar Novo Fornecedor</h2>
              <button
                type="button"
                onClick={() => setModalNovoFornecedor(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={salvarNovoFornecedor} style={{ display: "grid", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Razão Social *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Distribuidora de Tintas Tangará Ltda"
                  value={formForn.razaoSocial}
                  onChange={(e) => setFormForn({ ...formForn, razaoSocial: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Nome Fantasia
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Tintas Tangará"
                    value={formForn.nomeFantasia}
                    onChange={(e) => setFormForn({ ...formForn, nomeFantasia: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    CNPJ *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="00.000.000/0000-00"
                    value={formForn.cnpj}
                    onChange={(e) => setFormForn({ ...formForn, cnpj: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Categoria
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Tintas, Madeiras, Vidros"
                    value={formForn.categoria}
                    onChange={(e) => setFormForn({ ...formForn, categoria: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Condição de Pagamento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: 28 dias faturado"
                    value={formForn.condicaoPagamento}
                    onChange={(e) => setFormForn({ ...formForn, condicaoPagamento: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoFornecedor(false)}
                  style={{
                    padding: "10px 16px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    background: "#16a34a",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Homologar Fornecedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
