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
  Activity,
  BarChart3,
  Bot,
  Boxes,
  Brain,
  Building2,
  Calculator,
  CalendarDays,
  ChartColumn,
  CheckSquare,
  Clock,
  CreditCard,
  ExternalLink,
  FileCheck,
  FileInput,
  FileSearch,
  FileText,
  FolderLock,
  Gavel,
  Gift,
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
  Package,
  PackageCheck,
  Plug,
  QrCode,
  Radar,
  Scale,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  Tags,
  TrendingUp,
  Truck,
  UserPlus,
  UserRound,
  Users,
  Video,
  Workflow,
  Wrench,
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
    outrosCaminhos: ["/plataforma/consulta-cpf", "/plataforma/score-detalhe", "/score-detalhe"],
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
  // =========================================================================
  // ERP KYTTO MULTI-MÓDULO & RESOLVE CASA NOVA (Árvore Completa Agro-Open / Kytto)
  // =========================================================================
  // Operação ERP
  {
    label: "Visão Geral & Hoje",
    icon: Layers3,
    path: "/erp?area=visao_geral&tab=dashboard_hoje",
    permissao: "portal.gerenciar",
    outrosCaminhos: ["/erp", "/plataforma/erp"],
  },
  {
    label: "Ordens de Serviço (OS 360)",
    icon: Wrench,
    path: "/erp?area=resolve_servicos&tab=operacao_dia",
    permissao: "portal.gerenciar",
  },
  {
    label: "Escala & Rotas Tangará da Serra",
    icon: CalendarDays,
    path: "/erp?area=resolve_servicos&tab=agenda_rotas",
    permissao: "portal.gerenciar",
    outrosCaminhos: ["/erp?area=resolve_servicos&tab=escala_rotas", "/erp?area=resolve_servicos&tab=escala_cuiaba"],
  },
  {
    label: "Caixa do Dia & Fechamento",
    icon: Landmark,
    path: "/erp?area=resolve_servicos&tab=caixa_fechamento",
    permissao: "portal.gerenciar",
  },
  {
    label: "Técnicos & Especialistas",
    icon: Users,
    path: "/erp?area=resolve_servicos&tab=equipe_tecnicos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Planos Preventivos (MRR R$ 48.9k)",
    icon: ShieldCheck,
    path: "/erp?area=resolve_servicos&tab=planos_preventivos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Almoxarifado dos Técnicos",
    icon: Package,
    path: "/erp?area=resolve_servicos&tab=materiais_reparo",
    permissao: "portal.gerenciar",
  },
  {
    label: "Comissões & Repasses Pix",
    icon: CreditCard,
    path: "/erp?area=resolve_servicos&tab=comissoes_repasses",
    permissao: "portal.gerenciar",
  },
  {
    label: "Metas & Roleta Produtividade",
    icon: Sparkles,
    path: "/erp?area=resolve_servicos&tab=metas_gamificacao",
    permissao: "portal.gerenciar",
  },
  {
    label: "Copilot IA Preditivo (Obras)",
    icon: Bot,
    path: "/erp?area=resolve_servicos&tab=copilot_ia",
    permissao: "portal.gerenciar",
  },

  // Clientes & WhatsApp ERP
  {
    label: "Clientes 360 (ERP)",
    icon: UserRound,
    path: "/erp?area=clientes_whatsapp&tab=triagem_fila",
    permissao: "portal.gerenciar",
  },
  {
    label: "WhatsApp Cloud API",
    icon: MessageCircle,
    path: "/erp?area=clientes_whatsapp&tab=whatsapp_oficial",
    permissao: "portal.gerenciar",
  },
  {
    label: "Régua Preventiva",
    icon: ListChecks,
    path: "/erp?area=clientes_whatsapp&tab=regua_preventiva",
    permissao: "portal.gerenciar",
  },
  {
    label: "Avaliações & NPS (98.4%)",
    icon: CheckSquare,
    path: "/erp?area=clientes_whatsapp&tab=avaliacoes_nps",
    permissao: "portal.gerenciar",
  },
  {
    label: "Recuperação de Clientes (Pós-Obra)",
    icon: Smartphone,
    path: "/erp?area=clientes_whatsapp&tab=recuperacao_avec",
    permissao: "portal.gerenciar",
  },
  {
    label: "Carteira de Clientes",
    icon: Users,
    path: "/erp?area=relacionamento&tab=carteira",
    permissao: "portal.gerenciar",
  },
  {
    label: "CRM e Campanhas",
    icon: TrendingUp,
    path: "/erp?area=relacionamento&tab=crm",
    permissao: "portal.gerenciar",
  },
  {
    label: "Retorno Previsto",
    icon: Clock,
    path: "/erp?area=relacionamento&tab=retorno",
    permissao: "portal.gerenciar",
  },

  // Reformas & Marido de Aluguel
  {
    label: "Técnicos & Especialistas",
    icon: Users,
    path: "/erp?area=resolve_servicos&tab=equipe_tecnicos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Catálogo de Serviços",
    icon: ListChecks,
    path: "/erp?area=catalogo&tab=servicos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Planos Preventivos (MRR)",
    icon: ShieldCheck,
    path: "/erp?area=resolve_servicos&tab=planos_preventivos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Saúde do Clube & Contratos",
    icon: Activity,
    path: "/erp?area=catalogo&tab=saude_clube",
    permissao: "portal.gerenciar",
  },
  {
    label: "Revenda e Estoque",
    icon: Package,
    path: "/erp?area=catalogo&tab=estoque_revenda",
    permissao: "portal.gerenciar",
  },
  {
    label: "Comissões & Repasses Pix",
    icon: CreditCard,
    path: "/erp?area=resolve_servicos&tab=comissoes_repasses",
    permissao: "portal.gerenciar",
  },
  {
    label: "Metas & Roleta Produtividade",
    icon: Sparkles,
    path: "/erp?area=resolve_servicos&tab=metas_gamificacao",
    permissao: "portal.gerenciar",
  },
  {
    label: "Cobranças e Cashback",
    icon: Landmark,
    path: "/erp?area=gestao&tab=cobrancas_cashback",
    permissao: "portal.gerenciar",
  },

  // Loja Online ERP
  {
    label: "Visão da Loja Online",
    icon: ShoppingBag,
    path: "/erp?area=loja_online&tab=overview",
    permissao: "portal.gerenciar",
  },
  {
    label: "Catálogo & Produtos",
    icon: Package,
    path: "/erp?area=loja_online&tab=catalogo_produtos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Gestão de Pedidos da Loja",
    icon: Inbox,
    path: "/erp?area=loja_online&tab=pedidos_entregas",
    permissao: "portal.gerenciar",
  },
  {
    label: "Promoções & Cupons",
    icon: Tags,
    path: "/erp?area=loja_online&tab=promocoes_cupons",
    permissao: "portal.gerenciar",
  },
  {
    label: "Frete & Retirada",
    icon: Truck,
    path: "/erp?area=loja_online&tab=frete_retirada",
    permissao: "portal.gerenciar",
  },
  {
    label: "Pagamentos & Gateways",
    icon: CreditCard,
    path: "/erp?area=loja_online&tab=pagamentos_gateways",
    permissao: "portal.gerenciar",
  },
  {
    label: "Domínios & Canais de Venda",
    icon: Globe,
    path: "/erp?area=loja_online&tab=dominios_canais",
    permissao: "portal.gerenciar",
  },

  // Compras e Estoque ERP
  {
    label: "Almoxarifado Central & Kardex",
    icon: Boxes,
    path: "/erp?area=compras_estoque&tab=almoxarifado",
    permissao: "portal.gerenciar",
  },
  {
    label: "Cotações & Fornecedores MT",
    icon: Truck,
    path: "/erp?area=compras_estoque&tab=compras_fornecedores",
    permissao: "portal.gerenciar",
  },
  {
    label: "Fichas Técnicas de Obra",
    icon: FileText,
    path: "/erp?area=compras_estoque&tab=fichas_tecnicas",
    permissao: "portal.gerenciar",
  },
  {
    label: "Perdas e Inventário",
    icon: ListChecks,
    path: "/erp?area=compras_estoque&tab=perdas_inventario",
    permissao: "portal.gerenciar",
  },
  {
    label: "Indique um Amigo",
    icon: UserPlus,
    path: "/erp?area=relacionamento&tab=indicacoes",
    permissao: "portal.gerenciar",
  },
  {
    label: "Lista de Espera",
    icon: Clock,
    path: "/erp?area=relacionamento&tab=espera",
    permissao: "portal.gerenciar",
  },

  // Fiscal ERP
  {
    label: "Matriz Tributária MT",
    icon: Scale,
    path: "/erp?area=fiscal&tab=matriz_tributaria",
    permissao: "portal.gerenciar",
  },
  {
    label: "Simulador de Carga Tributária",
    icon: Calculator,
    path: "/erp?area=fiscal&tab=simulador_impostos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Reforma Tributária 2026 (IBS/CBS)",
    icon: Sparkles,
    path: "/erp?area=fiscal&tab=reforma_tributaria",
    permissao: "portal.gerenciar",
  },
  {
    label: "ICMS-ST & MVA Mato Grosso",
    icon: Landmark,
    path: "/erp?area=fiscal&tab=icms_st_mt",
    permissao: "portal.gerenciar",
  },
  {
    label: "SPED Fiscal & Bloco K",
    icon: FileCheck,
    path: "/erp?area=fiscal&tab=sped_fiscal",
    permissao: "portal.gerenciar",
    outrosCaminhos: ["/erp?area=fiscal&tab=sped_bloco_k"],
  },
  {
    label: "Notas Fiscais de Serviço e Produto",
    icon: FileText,
    path: "/erp?area=fiscal&tab=notas_fiscais",
    permissao: "portal.gerenciar",
  },
  {
    label: "Configuração Fiscal do ERP",
    icon: Settings2,
    path: "/erp?area=fiscal&tab=config_fiscal",
    permissao: "portal.gerenciar",
  },

  // Gestão ERP
  {
    label: "DRE Contábil & EBITDA (28.4%)",
    icon: BarChart3,
    path: "/erp?area=gestao&tab=dre_ebitda",
    permissao: "portal.gerenciar",
  },
  {
    label: "Fluxo de Caixa Diário / Projetado",
    icon: TrendingUp,
    path: "/erp?area=gestao&tab=fluxo_caixa",
    permissao: "portal.gerenciar",
  },
  {
    label: "Contas a Pagar & Receber",
    icon: Landmark,
    path: "/erp?area=gestao&tab=contas_pagar_receber",
    permissao: "portal.gerenciar",
  },
  {
    label: "Tesouraria & Cofre SHA-256",
    icon: ShieldCheck,
    path: "/erp?area=gestao&tab=tesouraria_auditoria",
    permissao: "portal.gerenciar",
  },
  {
    label: "Desempenho da Equipe",
    icon: Users,
    path: "/erp?area=gestao&tab=desempenho_equipe",
    permissao: "portal.gerenciar",
  },
  {
    label: "Painel de Gestão Avançado",
    icon: ChartColumn,
    path: "/erp?area=gestao&tab=painel_gestao",
    permissao: "portal.gerenciar",
  },
  {
    label: "BI & Analytics Gerencial",
    icon: BarChart3,
    path: "/erp?area=gestao&tab=bi_analytics",
    permissao: "portal.gerenciar",
  },
  {
    label: "Auditoria & Trilha Notarial",
    icon: ShieldCheck,
    path: "/erp?area=gestao&tab=auditoria",
    permissao: "portal.gerenciar",
  },

  // Administração ERP
  {
    label: "Empresas & Instâncias (53 ativas)",
    icon: Building2,
    path: "/erp?area=admin_plataforma&tab=empresas_modulos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Governança & RLS Multi-Tenant",
    icon: ShieldCheck,
    path: "/erp?area=admin_plataforma&tab=governanca",
    permissao: "portal.gerenciar",
  },
  {
    label: "Conciliação Open Finance",
    icon: Scale,
    path: "/erp?area=admin_plataforma&tab=conciliacao_bancaria",
    permissao: "portal.gerenciar",
  },
  {
    label: "Licenciamento & Certificados A1",
    icon: ShieldCheck,
    path: "/erp?area=admin_plataforma&tab=licencas_seguranca",
    permissao: "portal.gerenciar",
  },
  {
    label: "Kytto Advisor (Copilot IA)",
    icon: Bot,
    path: "/erp?area=admin_plataforma&tab=advisor",
    permissao: "portal.gerenciar",
  },

  // Backoffice & Vitrines
  {
    label: "Instâncias & Saúde da Rede",
    icon: Layers3,
    path: "/erp?area=admin_plataforma&tab=instancias_rede",
    permissao: "portal.gerenciar",
  },
  {
    label: "Abrir Loja Dino (/loja-resolve)",
    icon: ExternalLink,
    path: "/erp?area=dino_publico&tab=loja_resolve",
    permissao: "portal.gerenciar",
  },
  {
    label: "Consultar Sorteios & Roletas",
    icon: Gift,
    path: "/erp?area=dino_publico&tab=sorteios_dino",
    permissao: "portal.gerenciar",
  },
  {
    label: "Agendamento Público 24h",
    icon: CalendarDays,
    path: "/erp?area=dino_publico&tab=agendamento_publico",
    permissao: "portal.gerenciar",
  },
  {
    label: "ERP Financeiro & Razão Único",
    icon: Landmark,
    path: "/financeiro",
    permissao: "portal.gerenciar",
    outrosCaminhos: ["/plataforma/financeiro", "/admin/financeiro"],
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
  {
    label: "Financeiro",
    icon: FileText,
    sections: ["ERP Financeiro & Razão Único", "Portal e financeiro", "NFS-e e recibos"],
  },
  // ERP Kytto Multi-Módulo (9 Domínios Corporativos)
  {
    label: "Operação ERP",
    icon: Layers3,
    sections: [
      "Visão Geral & Hoje",
      "Ordens de Serviço (OS 360)",
      "Escala & Rotas Tangará da Serra",
      "Caixa do Dia & Fechamento",
      "Técnicos & Especialistas",
      "Planos Preventivos (MRR R$ 48.9k)",
      "Almoxarifado dos Técnicos",
      "Comissões & Repasses Pix",
      "Metas & Roleta Produtividade",
      "Copilot IA Preditivo (Obras)",
    ],
  },
  {
    label: "Clientes & WhatsApp ERP",
    icon: MessageCircle,
    sections: [
      "Clientes 360 (ERP)",
      "WhatsApp Cloud API",
      "Régua Preventiva",
      "Avaliações & NPS (98.4%)",
      "Recuperação de Clientes (Pós-Obra)",
      "Carteira de Clientes",
      "CRM e Campanhas",
      "Retorno Previsto",
    ],
  },
  {
    label: "Reformas & Marido de Aluguel",
    icon: Wrench,
    sections: [
      "Técnicos & Especialistas",
      "Catálogo de Serviços",
      "Planos Preventivos (MRR)",
      "Saúde do Clube & Contratos",
      "Revenda e Estoque",
      "Comissões & Repasses Pix",
      "Metas & Roleta Produtividade",
      "Cobranças e Cashback",
    ],
  },
  {
    label: "Loja Online ERP",
    icon: ShoppingBag,
    sections: [
      "Visão da Loja Online",
      "Catálogo & Produtos",
      "Gestão de Pedidos da Loja",
      "Promoções & Cupons",
      "Frete & Retirada",
      "Pagamentos & Gateways",
      "Domínios & Canais de Venda",
    ],
  },
  {
    label: "Compras e Estoque ERP",
    icon: PackageCheck,
    sections: [
      "Almoxarifado Central & Kardex",
      "Cotações & Fornecedores MT",
      "Fichas Técnicas de Obra",
      "Perdas e Inventário",
      "Indique um Amigo",
      "Lista de Espera",
    ],
  },
  {
    label: "Fiscal ERP",
    icon: FileText,
    sections: [
      "Matriz Tributária MT",
      "Simulador de Carga Tributária",
      "Reforma Tributária 2026 (IBS/CBS)",
      "ICMS-ST & MVA Mato Grosso",
      "SPED Fiscal & Bloco K",
      "Notas Fiscais de Serviço e Produto",
      "Configuração Fiscal do ERP",
    ],
  },
  {
    label: "Gestão ERP",
    icon: BarChart3,
    sections: [
      "DRE Contábil & EBITDA (28.4%)",
      "Fluxo de Caixa Diário / Projetado",
      "Contas a Pagar & Receber",
      "Tesouraria & Cofre SHA-256",
      "Desempenho da Equipe",
      "Painel de Gestão Avançado",
      "BI & Analytics Gerencial",
      "Auditoria & Trilha Notarial",
    ],
  },
  {
    label: "Administração ERP",
    icon: ShieldCheck,
    sections: [
      "Empresas & Instâncias (53 ativas)",
      "Governança & RLS Multi-Tenant",
      "Conciliação Open Finance",
      "Licenciamento & Certificados A1",
      "Kytto Advisor (Copilot IA)",
    ],
  },
  {
    label: "Backoffice & Vitrines",
    icon: ExternalLink,
    sections: [
      "Instâncias & Saúde da Rede",
      "Abrir Loja Dino (/loja-resolve)",
      "Consultar Sorteios & Roletas",
      "Agendamento Público 24h",
    ],
  },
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
    domains: [
      "Operação ERP",
      "Clientes & WhatsApp ERP",
      "Reformas & Marido de Aluguel",
      "Loja Online ERP",
      "Compras e Estoque ERP",
      "Fiscal ERP",
      "Gestão ERP",
      "Administração ERP",
      "Backoffice & Vitrines",
    ],
    inicial: "Visão Geral & Hoje",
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
