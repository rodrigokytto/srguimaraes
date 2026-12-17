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
  Award,
  BarChart3,
  Bot,
  Boxes,
  Brain,
  Building2,
  Calculator,
  CalendarDays,
  ChartColumn,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Cpu,
  CreditCard,
  FileCheck,
  FileInput,
  FileSearch,
  FileText,
  FolderLock,
  Gavel,
  Glasses,
  Globe,
  Handshake,
  HardHat,
  Home,
  Inbox,
  KanbanSquare,
  Landmark,
  Layers3,
  Library,
  ListChecks,
  MessageCircle,
  Navigation as NavIcon,
  Network,
  Package,
  PackageCheck,
  PieChart,
  Plug,
  PlusCircle,
  QrCode,
  Radar,
  RotateCcw,
  Scale,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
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
  Zap,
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
  { label: "Painel da operação", icon: BarChart3, path: "/painel-imobiliaria", permissao: "imobiliaria.ler" },
  { label: "Inteligência comercial", icon: BarChart3, path: "/inteligencia-comercial", permissao: "imobiliaria.ler" },
  { label: "Dossiê do imóvel", icon: FileSearch, path: "/dossie-imovel", permissao: "imobiliaria.ler" },
  { label: "Pós-chave", icon: Home, path: "/pos-chave", permissao: "imobiliaria.ler" },
  { label: "Imóvel avançado", icon: FileSearch, path: "/imovel-avancado", permissao: "imobiliaria.ler" },
  {
    label: "Financiamento: taxas e esteira",
    icon: BarChart3,
    path: "/financiamento-taxas",
    permissao: "imobiliaria.ler",
  },
  { label: "Assistente de IA", icon: Sparkles, path: "/assistente-ia", permissao: "imobiliaria.ler" },
  {
    label: "Roleta de leads",
    icon: RotateCcw,
    path: "/roleta-leads",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/roleta-leads", "/roleta", "/distribuicao-leads"],
  },
  { label: "Agenda de visitas", icon: CalendarDays, path: "/agenda", permissao: "imobiliaria.ler" },
  {
    label: "Roteiro de visitas",
    icon: NavIcon,
    path: "/roteiro-visitas",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/roteiro-visitas"],
  },
  { label: "Contatos do site", icon: Users, path: "/clientes", permissao: "imobiliaria.ler" },
  {
    label: "Consulta CPF",
    icon: ShieldCheck,
    path: "/consulta-cpf",
    permissao: "credito.ler",
    outrosCaminhos: ["/plataforma/consulta-cpf", "/plataforma/score-detalhe", "/score-detalhe"],
  },
  // Imobiliária › Acervo e publicação
  { label: "Imóveis", icon: Building2, path: "/imoveis", permissao: "imobiliaria.ler" },
  {
    label: "Cadastro por IA (Áudio/RI)",
    icon: Sparkles,
    path: "/cadastro-imovel-ia",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/cadastro-imovel-ia"],
  },
  { label: "Feed e importação", icon: FileInput, path: "/importar", permissao: "imobiliaria.ler" },
  {
    label: "Inteligência Artificial Imobiliária",
    icon: Sparkles,
    path: "/ia-imobiliaria",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/ia-imobiliaria", "/matchmaking-ia", "/extrator-matricula"],
  },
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
  {
    label: "Rede de parcerias & Co-corretagem",
    icon: Handshake,
    path: "/parcerias",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/parcerias", "/co-corretagem"],
  },
  {
    label: "Mercado do dia",
    icon: TrendingUp,
    path: "/mercado",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/mercado-diario"],
  },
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
  { label: "Painel do Cliente 360", icon: UserPlus, path: "/cliente-360/inicial", permissao: "pessoas.ler" },
  { label: "Fila de revisão", icon: ListChecks, path: "/cliente-360/revisao", permissao: "pessoas.ler" },
  { label: "Segmentos", icon: Tags, path: "/cliente-360/segmentos", permissao: "pessoas.ler" },
  // Mesma permissão da API (leiloes.mercado.cadastroInicial): pessoas.ler para ver, pessoas.gravar para importar.
  {
    label: "Qualificação regional",
    icon: UserPlus,
    path: "/cliente-360/qualificacao-regional",
    permissao: "pessoas.ler",
  },
  {
    label: "Captação pelo celular",
    icon: Smartphone,
    path: "/captacao",
    permissao: "crm.ficha.captar",
    outrosCaminhos: ["/campo-tablet", "/plataforma/campo-tablet"],
  },
  // Relacionamento › Comercial e conversas
  { label: "Central de negócios", icon: Building2, path: "/negocios", permissao: "crm.comercial.ler" },
  {
    label: "Atendimento WhatsApp",
    icon: MessageCircle,
    path: "/atendimento",
    permissao: "canais.ler",
    outrosCaminhos: ["/canais/atendimento", "/canais", "/canais/whatsapp", "/whatsapp", "/whatsapp-fila"],
  },
  {
    label: "Atendimento IA Guimaraes",
    icon: MessageCircle,
    path: "/atendimento-ia",
    permissao: "canais.ler",
    outrosCaminhos: ["/guimaraes", "/mascote"],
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
  {
    label: "Régua Cobrança & DIMOB",
    icon: FileText,
    path: "/locacao-regua-dimob",
    permissao: "portal.financeiro",
    outrosCaminhos: ["/dimob", "/regua-cobranca"],
  },
  { label: "Análise de crédito", icon: FileSearch, path: "/analise-credito", permissao: "credito.ler" },
  // =========================================================================
  // UNIDADE DE NEGÓCIOS CONSÓRCIOS — GAMA PATRIMONIAL & DOMUS
  // =========================================================================
  // Consórcios › Carteira & Gestão
  {
    label: "Gestão da carteira",
    icon: Landmark,
    path: "/consorcios",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/consorcios", "/consorcios/carteira", "/carteira-consorcios"],
  },
  {
    label: "Nova cota / Inclusão",
    icon: PlusCircle,
    path: "/consorcios?tab=novo",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/consorcios/novo", "/nova-cota"],
  },
  {
    label: "Assembleias & Lances",
    icon: Gavel,
    path: "/consorcios?tab=lances",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/lances-consorcio", "/plataforma/consorcios/lances"],
  },
  {
    label: "Cotas contempladas",
    icon: Award,
    path: "/consorcios?tab=contempladas",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/cartas-contempladas", "/plataforma/cartas-contempladas"],
  },
  // Consórcios › Simulações & Marcas
  {
    label: "Simulador multi-marcas",
    icon: Calculator,
    path: "/consorcios?tab=simulador",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/simulador-consorcio", "/plataforma/simulador-consorcio"],
  },
  {
    label: "Administradoras homologadas",
    icon: Building2,
    path: "/consorcios?tab=administradoras",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/administradoras-consorcio", "/plataforma/consorcios/administradoras"],
  },
  {
    label: "Leads & Propostas",
    icon: Users,
    path: "/consorcios?tab=leads",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/leads-consorcio", "/plataforma/consorcios/leads"],
  },
  // =========================================================================
  // ERP KYTTO MULTI-MÓDULO & RESOLVE GUIMARÃES (Árvore Completa Agro-Open / Kytto)
  // =========================================================================
  // Visão Geral & Hoje
  {
    label: "Visão Geral & Hoje",
    icon: Layers3,
    path: "/erp",
    permissao: "portal.gerenciar",
    outrosCaminhos: ["/plataforma/erp"],
  },
  {
    label: "Consórcios & Soluções Financeiras",
    icon: TrendingUp,
    path: "/erp?area=consorcios",
    permissao: "portal.gerenciar",
    outrosCaminhos: ["/erp?area=consorcios&tab=geral"],
  },

  // =========================================================================
  // EMPRESA RESOLVE (SERVIÇOS, MANUTENÇÃO & OBRAS 360) - EMPRESA DO GRUPO
  // =========================================================================
  // Resolve › Operação & Ordens de Serviço
  {
    label: "Ordens de Serviço (OS 360)",
    icon: Wrench,
    path: "/erp?area=resolve_servicos&tab=operacao_dia",
    outrosCaminhos: ["/resolve", "/plataforma/resolve"],
    permissao: "portal.gerenciar",
  },
  {
    label: "Orçamento e triagem por IA",
    icon: Sparkles,
    path: "/resolve/assistente-ia",
    permissao: "portal.gerenciar",
  },
  {
    label: "Quadro do Dia & Despacho",
    icon: Layers3,
    path: "/erp?area=resolve_servicos&tab=operacao_dia&visao=despacho",
    permissao: "portal.gerenciar",
  },
  {
    label: "Escala & Rotas Tangará da Serra",
    icon: CalendarDays,
    path: "/erp?area=resolve_servicos&tab=agenda_rotas",
    permissao: "portal.gerenciar",
  },
  {
    label: "Técnicos & Especialistas",
    icon: Users,
    path: "/erp?area=resolve_servicos&tab=equipe_tecnicos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Viaturas da Frota Resolve",
    icon: Truck,
    path: "/erp?area=resolve_servicos&tab=materiais_reparo&sub=viaturas",
    permissao: "portal.gerenciar",
  },
  {
    label: "Planos Preventivos (MRR)",
    icon: ShieldCheck,
    path: "/erp?area=resolve_servicos&tab=planos_preventivos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Garantias & Certificados 90d",
    icon: FileCheck,
    path: "/erp?area=resolve_servicos&tab=operacao_dia&modal=certificado",
    permissao: "portal.gerenciar",
  },
  {
    label: "Copilot IA Preditivo (Obras)",
    icon: Bot,
    path: "/erp?area=resolve_servicos&tab=copilot_ia",
    permissao: "portal.gerenciar",
  },

  // Resolve › Catálogo, Preços & Suprimentos
  {
    label: "Catálogo & SINAPI (7.501 Itens)",
    icon: Library,
    path: "/erp?area=resolve_servicos&tab=catalogo_servicos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Orçamento Express WhatsApp",
    icon: Zap,
    path: "/erp?area=resolve_servicos&tab=operacao_dia&modal=orcamento",
    permissao: "portal.gerenciar",
  },
  {
    label: "Almoxarifado dos Técnicos",
    icon: Package,
    path: "/erp?area=resolve_servicos&tab=materiais_reparo",
    permissao: "portal.gerenciar",
  },
  {
    label: "Propostas & Orçamentos",
    icon: FileText,
    path: "/erp?area=resolve_servicos&tab=propostas_orcamentos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Prestadores & Parceiros MT",
    icon: CheckSquare,
    path: "/erp?area=resolve_servicos&tab=parceiros_prestadores",
    outrosCaminhos: ["/resolve/parceiro", "/portal-parceiro"],
    permissao: "portal.gerenciar",
  },
  {
    label: "Metas & Produtividade da Equipe",
    icon: TrendingUp,
    path: "/erp?area=resolve_servicos&tab=metas_gamificacao",
    permissao: "portal.gerenciar",
  },

  // Resolve › Front & Canais Digitais
  {
    label: "Loja Resolve (E-commerce Balcão)",
    icon: ShoppingBag,
    path: "/loja-resolve",
    outrosCaminhos: [
      "/loja",
      "/loja-publica",
      "/loja-resolve1",
      "/loja-resolve2",
      "/portal-parceiro",
      "/resolve-guimaraes",
      "/resolve_guimaraes",
      "/portal-parceiro",
      "/resolve/parceiro",
      "/parceiro-resolve",
      "/plataforma/loja-resolve",
      "/plataforma/loja",
      "/plataforma/loja-publica",
      "/plataforma/resolve-guimaraes",
      "/plataforma/resolve_guimaraes",
      "/portal-parceiro",
      "/resolve/parceiro",
      "/parceiro-resolve",
      "/parceiro",
      "/plataforma/portal-parceiro",
      "/plataforma/resolve/parceiro",
      "/plataforma/parceiro-resolve",
      "/plataforma/parceiro",
    ],
    permissao: "portal.gerenciar",
  },
  {
    label: "App Mobile do Técnico (PWA)",
    icon: Smartphone,
    path: "/resolve/tecnico",
    outrosCaminhos: [
      "/tecnico",
      "/app-tecnico",
      "/plataforma/resolve/tecnico",
      "/plataforma/tecnico",
      "/plataforma/app-tecnico",
    ],
    permissao: "portal.gerenciar",
  },
  {
    label: "Central de Mobilidade no ERP",
    icon: Smartphone,
    path: "/erp?area=resolve_servicos&tab=os_tecnico_mobile",
    permissao: "portal.gerenciar",
  },
  {
    label: "Atendimento WhatsApp Resolve (IA)",
    icon: MessageCircle,
    path: "/erp?area=resolve_servicos&tab=whatsapp_ia",
    outrosCaminhos: ["/atendimento?canal=resolve"],
    permissao: "portal.gerenciar",
  },
  {
    label: "Central de Agendamentos Online",
    icon: CalendarDays,
    path: "/erp?area=resolve_servicos&tab=agendamentos_central",
    permissao: "portal.gerenciar",
  },

  // Resolve › Financeiro & Faturamento Resolve
  {
    label: "Caixa do Dia & Fechamento",
    icon: Landmark,
    path: "/erp?area=resolve_servicos&tab=caixa_fechamento",
    permissao: "portal.gerenciar",
  },
  {
    label: "Comissões & Repasses Pix",
    icon: CreditCard,
    path: "/erp?area=resolve_servicos&tab=comissoes_repasses",
    permissao: "portal.gerenciar",
  },
  {
    label: "Notas Fiscais de Serviço (NFS-e)",
    icon: FileText,
    path: "/erp?area=fiscal_tributario&tab=notas_fiscais&origem=resolve",
    permissao: "portal.gerenciar",
  },
  {
    label: "Boletos & Cobranças Pix Resolve",
    icon: QrCode,
    path: "/boletos?origem=resolve",
    permissao: "portal.financeiro",
  },
  {
    label: "DRE Operacional Resolve",
    icon: BarChart3,
    path: "/erp?area=controladoria_bi&tab=dre_contabil&origem=resolve",
    permissao: "portal.gerenciar",
  },

  // Loja Online & E-commerce (Espelho kytto.com.br/admin/ecommerce)
  {
    label: "Visão Geral (E-commerce)",
    icon: BarChart3,
    path: "/erp?area=loja_online&tab=overview",
    permissao: "portal.gerenciar",
  },
  {
    label: "Gestão de Pedidos",
    icon: ShoppingBag,
    path: "/erp?area=loja_online&tab=pedidos_loja",
    permissao: "portal.gerenciar",
  },
  {
    label: "Catálogo & Serviços",
    icon: Layers3,
    path: "/erp?area=loja_online&tab=catalogo_produtos",
    permissao: "portal.gerenciar",
  },
  {
    label: "Cupons & Promoções",
    icon: Tags,
    path: "/erp?area=loja_online&tab=promocoes_cupons",
    permissao: "portal.gerenciar",
  },
  {
    label: "Entregas & Deslocamento",
    icon: Truck,
    path: "/erp?area=loja_online&tab=entregas_fulfillment",
    permissao: "portal.gerenciar",
  },
  {
    label: "Gateways de Pagamento",
    icon: CreditCard,
    path: "/erp?area=loja_online&tab=pagamentos_gateway",
    permissao: "portal.gerenciar",
  },
  {
    label: "Relatórios & Curva ABC",
    icon: FileText,
    path: "/erp?area=loja_online&tab=relatorios_auditoria",
    permissao: "portal.gerenciar",
  },

  // Clientes & WhatsApp
  {
    label: "WhatsApp Cloud API",
    icon: MessageCircle,
    path: "/erp?area=clientes_whatsapp&tab=whatsapp_oficial",
    permissao: "portal.gerenciar",
  },
  {
    label: "Fila Humana & Bot IA",
    icon: Users,
    path: "/erp?area=clientes_whatsapp&tab=triagem_fila",
    permissao: "portal.gerenciar",
  },
  {
    label: "Régua Preventiva de Imóveis",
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

  // Compras & Estoque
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
    label: "Conferência Cega 3-Way",
    icon: FileCheck,
    path: "/erp?area=compras_estoque&tab=conferencia_3way",
    permissao: "portal.gerenciar",
  },
  {
    label: "MDF-e 58 Logística & Cargas",
    icon: Truck,
    path: "/erp?area=compras_estoque&tab=mdfe_transporte",
    permissao: "portal.gerenciar",
  },
  {
    label: "Usina Concreto CCO & Traços",
    icon: Building2,
    path: "/erp?area=compras_estoque&tab=usina_concreto",
    permissao: "portal.gerenciar",
  },

  // Fiscal & Tributário MT
  {
    label: "Notas Fiscais de Serviço e Produto",
    icon: FileText,
    path: "/erp?area=fiscal&tab=notas_fiscais",
    permissao: "portal.gerenciar",
  },
  {
    label: "SPED Fiscal & Bloco K",
    icon: FileCheck,
    path: "/erp?area=fiscal&tab=sped_bloco_k",
    permissao: "portal.gerenciar",
  },
  {
    label: "Matriz Tributária MT",
    icon: Scale,
    path: "/erp?area=fiscal&tab=matriz_tributaria",
    permissao: "portal.gerenciar",
  },
  {
    label: "Configuração Fiscal do ERP",
    icon: Settings2,
    path: "/erp?area=fiscal&tab=config_fiscal",
    permissao: "portal.gerenciar",
  },
  {
    label: "Simulador Tributário & Reforma 2026",
    icon: Calculator,
    path: "/erp?area=fiscal&tab=simulador_impostos",
    permissao: "portal.gerenciar",
  },
  {
    label: "ICMS-ST & MVA Mato Grosso",
    icon: Scale,
    path: "/erp?area=fiscal&tab=icms_st_mt",
    permissao: "portal.gerenciar",
  },
  {
    label: "MD-e SEFAZ & Captura de NF-e",
    icon: FileSearch,
    path: "/erp?area=fiscal&tab=mde_destinatario",
    permissao: "portal.gerenciar",
  },

  // Gestão & Controladoria
  {
    label: "Boletos Híbridos & CNAB Febraban",
    icon: QrCode,
    path: "/erp?area=gestao&tab=boletos_cnab",
    permissao: "portal.gerenciar",
  },
  {
    label: "Conciliação Bancária OFX & Extratos",
    icon: Landmark,
    path: "/erp?area=gestao&tab=conciliacao_bancaria",
    permissao: "portal.gerenciar",
  },
  {
    label: "Conciliação TEF & Maquininhas Pix",
    icon: CreditCard,
    path: "/erp?area=gestao&tab=conciliacao_tef_pix",
    permissao: "portal.gerenciar",
  },
  {
    label: "Sincronização por Eventos (Plataforma)",
    icon: Zap,
    path: "/erp?area=gestao&tab=sincronizacao_eventos",
    permissao: "portal.gerenciar",
  },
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
    label: "Robô & Automação Financeira",
    icon: Zap,
    path: "/erp?area=gestao&tab=automacao_financeira",
    permissao: "portal.gerenciar",
  },
  {
    label: "Consolidação Multi-Empresa",
    icon: Building2,
    path: "/erp?area=gestao&tab=consolidacao_multiempresa",
    permissao: "portal.gerenciar",
  },
  {
    label: "Fiscal & Retenções MT",
    icon: Scale,
    path: "/erp?area=gestao&tab=retencoes_fiscais_mt",
    permissao: "portal.gerenciar",
  },
  {
    label: "Tesouraria & Cofre SHA-256",
    icon: ShieldCheck,
    path: "/erp?area=gestao&tab=tesouraria_auditoria",
    permissao: "portal.gerenciar",
  },
  {
    label: "Centros de Custo & Plano de Contas",
    icon: Layers3,
    path: "/erp?area=gestao&tab=plano_contas",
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

  // Administração da Plataforma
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
  {
    label: "Vistorias por aplicativo",
    icon: ClipboardCheck,
    path: "/vistorias",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/vistorias", "/vistoria"],
  },
  {
    label: "Garantias e reajustes",
    icon: ShieldCheck,
    path: "/locacao-garantias-reajustes",
    permissao: "imobiliaria.ler",
  },
  {
    label: "Rateio de comissão & RPA",
    icon: PieChart,
    path: "/rateio-comissoes",
    permissao: "portal.financeiro",
    outrosCaminhos: ["/plataforma/rateio-comissoes"],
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
  {
    label: "Engenharia Predial & Torres Verticais",
    icon: Building2,
    path: "/construtora/predios-engenharia",
    permissao: "construtora.ler",
    outrosCaminhos: [
      "/predios",
      "/construcao-vertical",
      "/engenharia-predial",
      "/plataforma/construtora/predios-engenharia",
    ],
  },
  {
    label: "Sincronização & Canteiro Ultra",
    icon: Network,
    path: "/construtora/sincronizacao-ultra",
    permissao: "construtora.ler",
    outrosCaminhos: ["/sincronizacao-ultra", "/plataforma/construtora/sincronizacao-ultra"],
  },
  {
    label: "Automações Agendadas",
    icon: Zap,
    path: "/construtora/rotinas-automaticas",
    permissao: "construtora.ler",
    outrosCaminhos: ["/plataforma/construtora/rotinas-automaticas"],
  },
  {
    label: "Cronograma & SINAPI-MT",
    icon: Calculator,
    path: "/obras-sinapi-cronograma",
    permissao: "construtora.ler",
    outrosCaminhos: ["/obras-cronograma", "/sinapi-obras"],
  },
  // Construtora › Mercado e suprimentos
  {
    label: "Hub KyttoIA & Copiloto Engenharia",
    icon: Brain,
    path: "/construtora/ia-hub",
    permissao: "construtora.ler",
    outrosCaminhos: ["/ia-hub", "/guimaraes-ia", "/plataforma/construtora/ia-hub"],
  },
  {
    label: "Importar Projeto & KyttoIA",
    icon: Sparkles,
    path: "/construtora/importar-projeto-ia",
    permissao: "construtora.ler",
    outrosCaminhos: ["/importar-projeto", "/kytto-ia", "/plataforma/construtora/importar-projeto-ia"],
  },
  {
    label: "Inteligência da construtora",
    icon: TrendingUp,
    path: "/construtora/inteligencia",
    permissao: "construtora.ler",
    outrosCaminhos: ["/inteligencia", "/construtora/inteligencia-sinapi"],
  },
  {
    label: "Lista de Materiais (BOM)",
    icon: ClipboardList,
    path: "/construtora/lista-materiais",
    permissao: "construtora.ler",
    outrosCaminhos: ["/lista-materiais", "/plataforma/construtora/lista-materiais"],
  },
  {
    label: "Comprador Semi-Autônomo",
    icon: Bot,
    path: "/construtora/comprador-semi-autonomo",
    permissao: "construtora.ler",
    outrosCaminhos: ["/comprador-semi-autonomo", "/plataforma/construtora/comprador-semi-autonomo"],
  },
  {
    label: "Catálogo Brasil (18.780+ Itens · 288+ Marcas)",
    icon: Boxes,
    path: "/construtora/catalogo-brasil",
    permissao: "construtora.ler",
    outrosCaminhos: ["/catalogo-brasil", "/plataforma/construtora/catalogo-brasil"],
  },
  {
    label: "Cadastro de Materiais (KyttoIA & Lote)",
    icon: PlusCircle,
    path: "/construtora/cadastro-materiais",
    permissao: "construtora.ler",
    outrosCaminhos: ["/cadastro-materiais", "/materiais", "/plataforma/construtora/cadastro-materiais"],
  },
  {
    label: "Cotação Multi-Locais (34 Redes)",
    icon: Store,
    path: "/construtora/cotacao-multi-locais",
    permissao: "construtora.ler",
    outrosCaminhos: ["/cotacao-multi-locais", "/plataforma/construtora/cotacao-multi-locais"],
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
  {
    label: "Ótica",
    icon: Glasses,
    path: "/otica",
    permissao: "otica.ler",
    outrosCaminhos: ["/otica-receita-estoque", "/otica-nfce-caixas", "/otica-pdv", "/otica-lojas"],
  },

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
    label: "Telemetria & Circuitos",
    icon: Activity,
    path: "/telemetria",
    permissao: "integracoes.ler",
    outrosCaminhos: ["/plataforma/telemetria", "/plataforma/administracao/telemetria", "/administracao/telemetria"],
  },
  {
    label: "Integrações",
    icon: Plug,
    path: "/integracoes",
    permissao: "integracoes.ler",
    outrosCaminhos: ["/ti/integracoes", "/ti", "/integracao", "/fontes", "/fontes/saude"],
  },
  {
    label: "Dados e grafo",
    icon: Network,
    path: "/dados",
    permissao: "dados.ler",
  },
  {
    label: "Documentos",
    icon: FolderLock,
    path: "/documentos",
    permissao: "documentos.ler",
  },
  // Administração e TI › IA e automação
  {
    label: "Cérebro e IA",
    icon: Brain,
    path: "/cerebro",
    permissao: "ia.ler",
  },
  {
    label: "Gateway IA & Modelos Externos",
    icon: Cpu,
    path: "/integracoes-ia",
    permissao: "integracoes.ler",
    outrosCaminhos: ["/ti/ia", "/plataforma/integracoes-ia", "/administracao/ia"],
  },
  { label: "Base de documentos", icon: Library, path: "/conhecimento", permissao: "ia.documentos.ler" },
  { label: "Automações e execuções", icon: Workflow, path: "/automacoes", permissao: "automacao.ler" },
  {
    label: "Vídeo 3D SketchUp & Índices",
    icon: HardHat,
    path: "/sketchup-video-obras",
    permissao: "construtora.ler",
    outrosCaminhos: ["/plataforma/sketchup-video-obras"],
  },
  {
    label: "Open Finance, SERPRO & Bancos",
    icon: Landmark,
    path: "/open-finance-conciliacao",
    permissao: "credito.ler",
    outrosCaminhos: ["/plataforma/open-finance-conciliacao"],
  },
  {
    label: "Cofre A1 & Trilha ERP",
    icon: ShieldCheck,
    path: "/cofre-a1-auditoria",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/cofre-a1-auditoria"],
  },
  {
    label: "Busca Semântica (Embeddings)",
    icon: Network,
    path: "/busca-embeddings",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/busca-embeddings"],
  },
  {
    label: "Portais VRSync & Web Push",
    icon: Plug,
    path: "/portais-push-corretor",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/portais-push-corretor"],
  },
  {
    label: "Agente Fotógrafo IA (HDR)",
    icon: Sparkles,
    path: "/fotografo-ia-acervo",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/fotografo-ia-acervo"],
  },
  {
    label: "Governança IA, RAG & LGPD",
    icon: Brain,
    path: "/ia-governanca-lgpd",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/ia-governanca-lgpd"],
  },
  {
    label: "Servidor MCP & Dados com IA",
    icon: Library,
    path: "/mcp-dados-ia",
    permissao: "imobiliaria.ler",
    outrosCaminhos: ["/plataforma/mcp-dados-ia"],
  },
];

/** Itens que atravessam os módulos e ficam no bloco Início, acima do seletor. */
export const INICIO_SECTIONS = ["Hoje"];

export const MENU_DOMAINS: { label: string; icon: Icon; sections: string[] }[] = [
  // Consórcios
  {
    label: "Carteira & Gestão",
    icon: Landmark,
    sections: ["Gestão da carteira", "Nova cota / Inclusão", "Assembleias & Lances", "Cotas contempladas"],
  },
  {
    label: "Simulações & Marcas",
    icon: Calculator,
    sections: ["Simulador multi-marcas", "Administradoras homologadas", "Leads & Propostas"],
  },
  {
    label: "Operação e locação",
    icon: BarChart3,
    sections: [
      "Painel da operação",
      "Inteligência comercial",
      "Dossiê do imóvel",
      "Pós-chave",
      "Financiamento: taxas e esteira",
      "Assistente de IA",
      "Garantias e reajustes",
      "Inteligência Artificial Imobiliária",
    ],
  },
  {
    label: "Atendimento",
    icon: Inbox,
    sections: [
      "Pedidos",
      "Funil de atendimento",
      "Roleta de leads",
      "Agenda de visitas",
      "Roteiro de visitas",
      "Rede de parcerias & Co-corretagem",
      "Contatos do site",
      "Imóvel avançado",
    ],
  },
  {
    label: "Acervo e publicação",
    icon: Building2,
    sections: [
      "Imóveis",
      "Cadastro por IA (Áudio/RI)",
      "Feed e importação",
      "Site e portais",
      "Indicadores",
      "Estúdio de vídeos",
      "Minutas & Contratos (IA)",
      "Vistorias por aplicativo",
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
    sections: [
      "Painel do Cliente 360",
      "Cliente 360",
      "Fila de revisão",
      "Segmentos",
      "Qualificação regional",
      "Captação pelo celular",
    ],
  },
  {
    label: "Comercial e conversas",
    icon: MessageCircle,
    sections: ["Central de negócios", "Atendimento WhatsApp", "Atendimento IA Guimaraes"],
  },
  {
    label: "Crédito",
    icon: Landmark,
    sections: [
      "Mesa de crédito",
      "Esteira Corban (Habitacional)",
      "Boletos & Cobranças Febraban",
      "Análise de crédito",
      "Consulta CPF",
      "Open Finance, SERPRO & Bancos",
    ],
  },
  {
    label: "Financeiro",
    icon: FileText,
    sections: [
      "Rateio de comissão & RPA",
      "Régua Cobrança & DIMOB",
      "ERP Financeiro & Razão Único",
      "Portal e financeiro",
      "NFS-e e recibos",
    ],
  },
  // ERP Kytto Multi-Módulo (Alinhado Fielmente ao Menu Oficial do Print)
  {
    label: "Visão Geral & Hoje",
    icon: Layers3,
    sections: ["Visão Geral & Hoje"],
  },
  // =========================================================================
  // EMPRESA RESOLVE (SERVIÇOS, MANUTENÇÃO & OBRAS 360) - DOMÍNIOS DA EMPRESA
  // =========================================================================
  {
    label: "Operação & Ordens de Serviço",
    icon: Wrench,
    sections: [
      "Ordens de Serviço (OS 360)",
      "Quadro do Dia & Despacho",
      "Escala & Rotas Tangará da Serra",
      "Técnicos & Especialistas",
      "Viaturas da Frota Resolve",
      "Planos Preventivos (MRR)",
      "Garantias & Certificados 90d",
      "Copilot IA Preditivo (Obras)",
    ],
  },
  {
    label: "Catálogo, Preços & Suprimentos",
    icon: Library,
    sections: [
      "Catálogo & SINAPI (7.501 Itens)",
      "Orçamento Express WhatsApp",
      "Almoxarifado dos Técnicos",
      "Propostas & Orçamentos",
      "Prestadores & Parceiros MT",
      "Metas & Produtividade da Equipe",
    ],
  },
  {
    label: "Front & Canais Digitais",
    icon: ShoppingBag,
    sections: [
      "Orçamento e triagem por IA",
      "Loja Resolve (E-commerce Balcão)",
      "App Mobile do Técnico (PWA)",
      "Central de Mobilidade no ERP",
      "Atendimento WhatsApp Resolve (IA)",
      "Central de Agendamentos Online",
    ],
  },
  {
    label: "Financeiro & Faturamento Resolve",
    icon: Landmark,
    sections: [
      "Caixa do Dia & Fechamento",
      "Comissões & Repasses Pix",
      "Notas Fiscais de Serviço (NFS-e)",
      "Boletos & Cobranças Pix Resolve",
      "DRE Operacional Resolve",
    ],
  },
  {
    label: "Consórcios & Soluções Financeiras",
    icon: TrendingUp,
    sections: ["Consórcios & Soluções Financeiras"],
  },
  {
    label: "Loja Online & E-commerce",
    icon: ShoppingBag,
    sections: [
      "Visão Geral (E-commerce)",
      "Gestão de Pedidos",
      "Catálogo & Serviços",
      "Cupons & Promoções",
      "Entregas & Deslocamento",
      "Gateways de Pagamento",
      "Relatórios & Curva ABC",
    ],
  },
  {
    label: "Clientes & WhatsApp",
    icon: MessageCircle,
    sections: [
      "WhatsApp Cloud API",
      "Fila Humana & Bot IA",
      "Régua Preventiva de Imóveis",
      "Avaliações & NPS (98.4%)",
      "Recuperação de Clientes (Pós-Obra)",
    ],
  },
  {
    label: "Compras & Estoque",
    icon: PackageCheck,
    sections: [
      "Almoxarifado Central & Kardex",
      "Cotações & Fornecedores MT",
      "Fichas Técnicas de Obra",
      "Perdas e Inventário",
      "Conferência Cega 3-Way",
      "MDF-e 58 Logística & Cargas",
      "Usina Concreto CCO & Traços",
    ],
  },
  {
    label: "Fiscal & Tributário MT",
    icon: FileText,
    sections: [
      "Notas Fiscais de Serviço e Produto",
      "SPED Fiscal & Bloco K",
      "Matriz Tributária MT",
      "Configuração Fiscal do ERP",
      "Simulador Tributário & Reforma 2026",
      "ICMS-ST & MVA Mato Grosso",
      "MD-e SEFAZ & Captura de NF-e",
      "Fiscal & Retenções MT",
    ],
  },
  {
    label: "Gestão Financeira & Caixa",
    icon: BarChart3,
    sections: [
      "Boletos Híbridos & CNAB Febraban",
      "Conciliação Bancária OFX & Extratos",
      "Conciliação TEF & Maquininhas Pix",
      "Sincronização por Eventos (Plataforma)",
      "Fluxo de Caixa Diário / Projetado",
      "Contas a Pagar & Receber",
      "Tesouraria & Cofre SHA-256",
      "Robô & Automação Financeira",
    ],
  },
  {
    label: "Controladoria, DRE & BI",
    icon: Landmark,
    sections: [
      "Consolidação Multi-Empresa",
      "DRE Contábil & EBITDA (28.4%)",
      "Centros de Custo & Plano de Contas",
      "Desempenho da Equipe",
      "Painel de Gestão Avançado",
      "BI & Analytics Gerencial",
      "Auditoria & Trilha Notarial",
    ],
  },
  {
    label: "Administração da Plataforma",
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
    label: "Obras",
    icon: HardHat,
    sections: [
      "Obras",
      "Engenharia Predial & Torres Verticais",
      "Lista de Materiais (BOM)",
      "Cadastro de Materiais (KyttoIA & Lote)",
      "Cotação Multi-Locais (34 Redes)",
      "Sincronização & Canteiro Ultra",
      "Cronograma & SINAPI-MT",
      "Vídeo 3D SketchUp & Índices",
    ],
  },
  {
    label: "KyttoIA de engenharia",
    icon: Brain,
    sections: ["Hub KyttoIA & Copiloto Engenharia", "Automações Agendadas"],
  },
  {
    label: "Mercado e suprimentos",
    icon: Truck,
    sections: [
      "Comprador Semi-Autônomo",
      "Catálogo Brasil (18.780+ Itens · 288+ Marcas)",
      "Importar Projeto & KyttoIA",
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
    sections: ["Cadastros Base", "Usuários e permissões", "Privacidade e PLD", "Cofre A1 & Trilha ERP"],
  },
  {
    label: "Dados e integrações",
    icon: Plug,
    sections: [
      "Telemetria & Circuitos",
      "Integrações",
      "Dados e grafo",
      "Documentos",
      "Busca Semântica (Embeddings)",
      "Portais VRSync & Web Push",
      "Agente Fotógrafo IA (HDR)",
    ],
  },
  {
    label: "IA e automação",
    icon: Brain,
    sections: [
      "Cérebro e IA",
      "Gateway IA & Modelos Externos",
      "Base de documentos",
      "Automações e execuções",
      "Governança IA, RAG & LGPD",
      "Servidor MCP & Dados com IA",
    ],
  },
];

/** `inicial` é a seção aberta ao trocar para o módulo (se o usuário não puder vê-la, abre a primeira visível). */
export const MODULES: { label: string; icon: Icon; domains: string[]; inicial: string }[] = [
  {
    label: "Imobiliária",
    icon: Building2,
    domains: ["Atendimento", "Acervo e publicação", "Gestão e mercado", "Operação e locação"],
    inicial: "Pedidos",
  },
  {
    label: "Consórcios",
    icon: Landmark,
    domains: ["Carteira & Gestão", "Simulações & Marcas"],
    inicial: "Gestão da carteira",
  },
  { label: "Relacionamento", icon: Users, domains: ["Clientes", "Comercial e conversas"], inicial: "Cliente 360" },
  { label: "Crédito e financeiro", icon: Landmark, domains: ["Crédito", "Financeiro"], inicial: "Mesa de crédito" },
  {
    label: "Construtora",
    icon: HardHat,
    domains: ["Obras", "Mercado e suprimentos", "KyttoIA de engenharia"],
    inicial: "Obras",
  },
  { label: "Ótica", icon: Glasses, domains: ["Ótica"], inicial: "Ótica" },
  {
    label: "Resolve",
    icon: Wrench,
    domains: [
      "Operação & Ordens de Serviço",
      "Catálogo, Preços & Suprimentos",
      "Front & Canais Digitais",
      "Financeiro & Faturamento Resolve",
    ],
    inicial: "Ordens de Serviço (OS 360)",
  },
  {
    label: "ERP",
    icon: Layers3,
    domains: [
      "Visão Geral & Hoje",
      "Consórcios & Soluções Financeiras",
      "Loja Online & E-commerce",
      "Clientes & WhatsApp",
      "Compras & Estoque",
      "Fiscal & Tributário MT",
      "Gestão Financeira & Caixa",
      "Controladoria, DRE & BI",
      "Administração da Plataforma",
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
  "Consórcios",
  "Resolve",
  "Ótica",
  "Construtora",
  "Crédito e financeiro",
  "ERP",
  "Relacionamento",
  "Administração e TI",
];
