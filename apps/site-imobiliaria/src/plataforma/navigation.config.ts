/**
 * Fonte única do menu da plataforma: Módulo → Domínio → Seção (tela).
 *
 * O menu lateral (Plataforma.tsx) é desenhado só a partir deste arquivo. Para criar um módulo, um domínio ou
 * uma tela nova no menu, acrescente entradas aqui; o componente não muda. A classificação foi aprovada em
 * 29/10/2026 (doc "Modularização do menu da plataforma").
 *
 * Regras:
 * - `path` é relativo a /plataforma e nunca muda aqui: a rota continua definida em App.tsx.
 * - `outrosCaminhos` são rotas antigas ou alternativas que acendem a mesma seção (redirecionamentos, legado).
 * - `permissao` é a permissão de leitura que a tela já exigia no menu antigo; o servidor confere de novo.
 * - Cada seção vive em um único domínio, e cada domínio em um único módulo.
 */
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bot,
  Brain,
  Building2,
  CalendarDays,
  ChartColumn,
  CheckSquare,
  FileCheck,
  FileInput,
  FileSearch,
  FileText,
  FolderLock,
  Gavel,
  Glasses,
  Globe,
  HardHat,
  Home,
  Inbox,
  KanbanSquare,
  Landmark,
  Layers3,
  Library,
  ListChecks,
  MessageCircle,
  Network,
  Plug,
  QrCode,
  Radar,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sun,
  Tags,
  TrendingUp,
  Truck,
  UserPlus,
  UserRound,
  Users,
  Video,
  Workflow,
} from "lucide-react";

export type Icon = LucideIcon;
export type NavItem = { label: string; icon: Icon; path: string };
export type NavSection = {
  label: string;
  icon: Icon;
  path?: string;
  children?: NavItem[];
  /** Permissão de leitura que a tela exige para aparecer no menu. */
  permissao: string;
  /** Só acende com o endereço exato (o Hoje, que é a raiz /plataforma). */
  fim?: boolean;
  /** Contador mostrado ao lado do item. */
  selo?: "sugestoes" | "pedidos";
  /** Rotas alternativas que acendem esta seção. */
  outrosCaminhos?: string[];
};

export const PREFIXO = "/plataforma";

export const NAV_SECTIONS: NavSection[] = [
  // Início (transversal)
  { label: "Hoje", icon: Sun, path: "", fim: true, permissao: "imobiliaria.ler" },

  // Imobiliária › Atendimento
  {
    label: "Pedidos",
    icon: Inbox,
    path: "/pedidos",
    outrosCaminhos: ["/central-pedidos"],
    permissao: "imobiliaria.ler",
    selo: "pedidos",
  },
  { label: "Funil de atendimento", icon: KanbanSquare, path: "/funil", permissao: "imobiliaria.ler" },
  { label: "Agenda de visitas", icon: CalendarDays, path: "/agenda", permissao: "imobiliaria.ler" },
  { label: "Contatos do site", icon: Users, path: "/clientes", permissao: "imobiliaria.ler" },
  {
    label: "Consulta CPF 360",
    icon: ShieldCheck,
    path: "/consulta-cpf",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/consulta-cpf"],
  },
  // Imobiliária › Acervo e publicação
  { label: "Imóveis", icon: Building2, path: "/imoveis", permissao: "imobiliaria.ler" },
  { label: "Feed e importação", icon: FileInput, path: "/importar", permissao: "imobiliaria.ler" },
  { label: "Site e portais", icon: Globe, path: "/site", permissao: "imobiliaria.ler" },
  { label: "Indicadores", icon: ChartColumn, path: "/indicadores", permissao: "imobiliaria.ler" },
  {
    label: "Estúdio de vídeos",
    icon: Video,
    path: "/estudio-videos",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/estudio", "/marketing/estudio", "/marketing", "/videos"],
  },
  {
    label: "Minutas & Contratos (IA)",
    icon: FileCheck,
    path: "/contratos-minutas",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/contratos-minutas", "/plataforma/construtora/contratos-minutas"],
  },
  // Imobiliária › Gestão e mercado
  { label: "Operação imobiliária", icon: ListChecks, path: "/operacao-imobiliaria", permissao: "imobiliaria.ler" },
  { label: "Agentes e processos", icon: Bot, path: "/agentes", permissao: "imobiliaria.ler", selo: "sugestoes" },
  { label: "Mercado do dia", icon: TrendingUp, path: "/mercado", permissao: "imobiliaria.ler" },
  {
    label: "Mercado da região",
    icon: BarChart3,
    path: "/mercado-regiao",
    permissao: "imobiliaria.ler",
    outrosCaminhos: [
      "/mercado-regiao/detalhe",
      "/sentinela",
      "/mercado/sentinela",
      "/mercado-sentinela",
      "/arbitragem",
      "/mercado-da-regiao",
    ],
  },
  { label: "Casas dos concorrentes", icon: Home, path: "/mercado-concorrentes", permissao: "imobiliaria.ler" },
  {
    label: "Radar de oportunidades",
    icon: Gavel,
    path: "/oportunidades",
    permissao: "leiloes.ler",
    outrosCaminhos: ["/leiloes"],
  },
  { label: "Radar de demanda", icon: Radar, path: "/demanda", permissao: "imobiliaria.ler" },
  { label: "Grafo", icon: Network, path: "/grafo", permissao: "imobiliaria.ler" },

  // Relacionamento › Clientes
  {
    label: "Cliente 360",
    icon: UserRound,
    path: "/cliente-360",
    permissao: "pessoas.ler",
    outrosCaminhos: ["/clientes-360", "/cliente360", "/clientes360"],
  },
  { label: "Cadastro inicial", icon: UserPlus, path: "/cliente-360/inicial", permissao: "pessoas.ler" },
  { label: "Fila de revisão", icon: ListChecks, path: "/cliente-360/revisao", permissao: "pessoas.ler" },
  { label: "Segmentos", icon: Tags, path: "/cliente-360/segmentos", permissao: "pessoas.ler" },
  { label: "Captação pelo celular", icon: Smartphone, path: "/captacao", permissao: "crm.ficha.captar" },
  // Relacionamento › Comercial e conversas
  { label: "Central de negócios", icon: Building2, path: "/negocios", permissao: "crm.comercial.ler" },
  {
    label: "Atendimento WhatsApp",
    icon: MessageCircle,
    path: "/atendimento",
    permissao: "canais.ler",
    outrosCaminhos: ["/canais/atendimento", "/canais", "/canais/whatsapp", "/whatsapp"],
  },
  {
    label: "Atendimento IA Casito",
    icon: MessageCircle,
    path: "/atendimento-ia",
    permissao: "canais.ler",
    outrosCaminhos: ["/casito", "/mascote"],
  },

  // Crédito e financeiro › Crédito
  { label: "Mesa de crédito", icon: Landmark, path: "/credito", permissao: "portal.financeiro" },
  {
    label: "Esteira Corban (Habitacional)",
    icon: ShieldCheck,
    path: "/corban",
    permissao: "portal.financeiro",
    outrosCaminhos: ["/corban/esteira", "/esteira", "/esteira-corban"],
  },
  { label: "Boletos & Cobranças Febraban", icon: QrCode, path: "/boletos", permissao: "portal.financeiro" },
  { label: "Análise de crédito", icon: FileSearch, path: "/analise-credito", permissao: "credito.ler" },
  // Crédito e financeiro › Financeiro
  {
    label: "ERP Integrado",
    icon: Landmark,
    path: "/erp",
    permissao: "portal.gerenciar",
    outrosCaminhos: ["/plataforma/erp"],
  },
  { label: "Portal e financeiro", icon: Landmark, path: "/portal-clientes", permissao: "portal.gerenciar" },
  { label: "NFS-e e recibos", icon: FileText, path: "/fiscal", permissao: "fiscal.ler" },

  // Construtora › Obras
  { label: "Obras", icon: HardHat, path: "/construtora", permissao: "construtora.ler" },
  // Construtora › Mercado e suprimentos
  {
    label: "Inteligência da construtora",
    icon: TrendingUp,
    path: "/construtora/inteligencia",
    permissao: "construtora.ler",
    outrosCaminhos: ["/inteligencia", "/construtora/inteligencia-sinapi"],
  },
  {
    label: "Suprimentos",
    icon: Truck,
    path: "/construtora/suprimentos",
    permissao: "construtora.ler",
    outrosCaminhos: ["/suprimentos", "/compras"],
  },
  {
    label: "Comprador Inteligente",
    icon: Bot,
    path: "/construtora/comprador-inteligente",
    permissao: "construtora.ler",
    outrosCaminhos: ["/comprador-inteligente"],
  },
  {
    label: "Central de Minutas & Contratos",
    icon: FileCheck,
    path: "/construtora/contratos-minutas",
    permissao: "construtora.ler",
  },
  {
    label: "Central de Aprovações",
    icon: CheckSquare,
    path: "/aprovacoes",
    permissao: "construtora.ler",
    outrosCaminhos: ["/plataforma/aprovacoes"],
  },

  // Ótica › Ótica
  { label: "Ótica", icon: Glasses, path: "/otica", permissao: "otica.ler" },

  // Administração e TI › Acesso e conformidade
  {
    label: "Cadastros Base",
    icon: Users,
    path: "/cadastros-base",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/administracao", "/cadastros"],
  },
  { label: "Usuários e permissões", icon: Users, path: "/usuarios", permissao: "acesso.gerenciar" },
  { label: "Privacidade e PLD", icon: ShieldCheck, path: "/privacidade", permissao: "imobiliaria.ler" },
  // Administração e TI › Dados e integrações
  {
    label: "Integrações",
    icon: Plug,
    path: "/integracoes",
    permissao: "integracoes.ler",
    outrosCaminhos: ["/ti/integracoes", "/ti", "/integracao", "/fontes", "/fontes/saude"],
  },
  { label: "Dados e grafo", icon: Network, path: "/dados", permissao: "dados.ler" },
  { label: "Documentos", icon: FolderLock, path: "/documentos", permissao: "documentos.ler" },
  // Administração e TI › IA e automação
  { label: "Cérebro e IA", icon: Brain, path: "/cerebro", permissao: "ia.ler" },
  { label: "Base de documentos", icon: Library, path: "/conhecimento", permissao: "ia.documentos.ler" },
  { label: "Automações e execuções", icon: Workflow, path: "/automacoes", permissao: "automacao.ler" },
];

/** Itens que atravessam os módulos e ficam no bloco Início, acima do seletor. */
export const INICIO_SECTIONS = ["Hoje"];

export const MENU_DOMAINS: { label: string; icon: Icon; sections: string[] }[] = [
  {
    label: "Atendimento",
    icon: Inbox,
    sections: ["Pedidos", "Funil de atendimento", "Agenda de visitas", "Contatos do site", "Consulta CPF 360"],
  },
  {
    label: "Acervo e publicação",
    icon: Building2,
    sections: [
      "Imóveis",
      "Feed e importação",
      "Site e portais",
      "Indicadores",
      "Estúdio de vídeos",
      "Minutas & Contratos (IA)",
    ],
  },
  {
    label: "Gestão e mercado",
    icon: TrendingUp,
    sections: [
      "Operação imobiliária",
      "Agentes e processos",
      "Mercado do dia",
      "Mercado da região",
      "Casas dos concorrentes",
      "Radar de oportunidades",
      "Radar de demanda",
      "Grafo",
    ],
  },
  {
    label: "Clientes",
    icon: UserRound,
    sections: ["Cliente 360", "Cadastro inicial", "Fila de revisão", "Segmentos", "Captação pelo celular"],
  },
  {
    label: "Comercial e conversas",
    icon: MessageCircle,
    sections: ["Central de negócios", "Atendimento WhatsApp", "Atendimento IA Casito"],
  },
  {
    label: "Crédito",
    icon: Landmark,
    sections: [
      "Mesa de crédito",
      "Esteira Corban (Habitacional)",
      "Boletos & Cobranças Febraban",
      "Análise de crédito",
    ],
  },
  { label: "Financeiro", icon: FileText, sections: ["Portal e financeiro", "NFS-e e recibos"] },
  { label: "ERP & Gestão 360", icon: Layers3, sections: ["ERP Integrado"] },
  { label: "Obras", icon: HardHat, sections: ["Obras"] },
  {
    label: "Mercado e suprimentos",
    icon: Truck,
    sections: [
      "Inteligência da construtora",
      "Suprimentos",
      "Comprador Inteligente",
      "Central de Minutas & Contratos",
      "Central de Aprovações",
    ],
  },
  { label: "Ótica", icon: Glasses, sections: ["Ótica"] },
  {
    label: "Acesso e conformidade",
    icon: ShieldCheck,
    sections: ["Cadastros Base", "Usuários e permissões", "Privacidade e PLD"],
  },
  { label: "Dados e integrações", icon: Plug, sections: ["Integrações", "Dados e grafo", "Documentos"] },
  {
    label: "IA e automação",
    icon: Brain,
    sections: ["Cérebro e IA", "Base de documentos", "Automações e execuções"],
  },
];

/** `inicial` é a seção aberta ao trocar para o módulo (se o usuário não puder vê-la, abre a primeira visível). */
export const MODULES: { label: string; icon: Icon; domains: string[]; inicial: string }[] = [
  {
    label: "Imobiliária",
    icon: Building2,
    domains: ["Atendimento", "Acervo e publicação", "Gestão e mercado"],
    inicial: "Pedidos",
  },
  { label: "Relacionamento", icon: Users, domains: ["Clientes", "Comercial e conversas"], inicial: "Cliente 360" },
  { label: "Crédito e financeiro", icon: Landmark, domains: ["Crédito", "Financeiro"], inicial: "Mesa de crédito" },
  { label: "Construtora", icon: HardHat, domains: ["Obras", "Mercado e suprimentos"], inicial: "Obras" },
  { label: "Ótica", icon: Glasses, domains: ["Ótica"], inicial: "Ótica" },
  {
    label: "ERP",
    icon: Layers3,
    domains: ["ERP & Gestão 360"],
    inicial: "ERP Integrado",
  },
  {
    label: "Administração e TI",
    icon: Settings2,
    domains: ["Acesso e conformidade", "Dados e integrações", "IA e automação"],
    inicial: "Integrações",
  },
];

export const DEFAULT_MODULE = "Imobiliária";

/**
 * Para quem não enxerga o módulo inicial: ordem em que se procura o módulo de entrada. Os módulos de negócio
 * vêm antes, para a ótica cair na Ótica e a construtora na Construtora, e não no Relacionamento que elas também veem.
 */
export const ENTRY_ORDER = [
  "Imobiliária",
  "Ótica",
  "Construtora",
  "Crédito e financeiro",
  "ERP",
  "Relacionamento",
  "Administração e TI",
];
