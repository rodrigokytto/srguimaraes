import { CheckCircle2, Layers, Search, ShieldAlert, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

export interface ItemBaseDados {
  id: string;
  categoria:
    | "redes_sociais"
    | "pessoa_dossie"
    | "empresas_b2b"
    | "mercado_imobiliario"
    | "territorio"
    | "dados_proprios";
  categoriaRotulo: string;
  nome: string;
  oQueTraz: string;
  acesso: string;
  destino: "Grafo" | "Ficha" | "Hub" | "Território" | "Multi-Módulo";
  baseLegal: string;
  retencao: string;
  status: "HOMOLOGADO" | "CONECTADO" | "EM_HOMOLOGACAO" | "PROIBIDO_ANPD";
  observacao: string;
}

export const PROIBICOES_ANPD_16NOV = [
  {
    titulo: "Buscar perfil de alguém por nome ou CPF via raspagem (scraping)",
    desc: "É vedado realizar web scraping automatizado de perfis pessoais, fotos ou seguidores em redes sociais (Instagram, TikTok, LinkedIn).",
  },
  {
    titulo: "Auditoria invasiva de LinkedIn ou redes privadas",
    desc: "Não inferir parentes, colegas de trabalho, afinidades políticas ou hábitos pessoais a partir de feeds de redes sociais.",
  },
  {
    titulo: "'Telefones prováveis' e bases de enriquecimento de terceiros",
    desc: "Proibido comprar ou consultar bases comerciais clandestinas de 'enriquecimento' contendo vazamentos de presença online de pessoas físicas.",
  },
  {
    titulo: "Coleta discriminatória de dados sensíveis",
    desc: "Biometria facial exige termo de consentimento específico e RIPD (Relatório de Impacto à Proteção de Dados).",
  },
  {
    titulo: "Varredura processual indiscriminada por CPF",
    desc: "O DataJud do CNJ deve ser acessado por NÚMERO DO PROCESSO do imóvel ou partes da transação, nunca como varredura cega.",
  },
];

export const DIRETRIZES_ANPD = {
  titulo: "Diretrizes e Proibições Oficiais da ANPD & LGPD",
  regras: PROIBICOES_ANPD_16NOV.map((p) => ({ regra: p.titulo, descricao: p.desc })),
};

export const BASES_DADOS_CATALOGO_16NOV: ItemBaseDados[] = [
  // 1. REDES SOCIAIS OFICIAIS (O que é lícito integrar)
  {
    id: "instagram-api",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "Instagram API (Meta Graph API)",
    oQueTraz: "DMs e comentários recebidos no perfil da empresa, menções, métricas de engajamento",
    acesso: "Webhooks (messages, comments, mentions) e Graph API; conta profissional; app review",
    destino: "Ficha",
    baseLegal: "Consentimento / Atendimento ativo (Art. 7º, I e V da LGPD)",
    retencao: "24 horas para resposta na janela de mensagens; histórico arquivado conforme consentimento do lead",
    status: "CONECTADO",
    observacao:
      "Responder em até 24h na janela de mensagens. Lead só vira cadastro na Ficha 360 com aviso de privacidade e consentimento.",
  },
  {
    id: "facebook-messenger",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "Facebook Messenger / Páginas Oficiais",
    oQueTraz: "Mensagens, avaliações públicas e comentários na página corporativa da imobiliária",
    acesso: "Webhooks oficiais da página corporativa Meta",
    destino: "Ficha",
    baseLegal: "Execução de procedimentos pré-contratuais (Art. 7º, V da LGPD)",
    retencao: "Período da negociação ou até revogação do consentimento",
    status: "CONECTADO",
    observacao: "Canal de entrada de leads originados em anúncios institucionais ou campanhas da Casa Nova Imóveis.",
  },
  {
    id: "whatsapp-cloud-api",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "WhatsApp Cloud API (Meta Oficial)",
    oQueTraz: "Conversas oficiais com clientes, comprovantes de envio e templates transacionais aprovados",
    acesso: "Webhook oficial Meta Cloud API, templates HSM aprovados",
    destino: "Grafo",
    baseLegal: "Execução contratual e legítimo interesse (Art. 7º, II e IX da LGPD)",
    retencao: "5 anos após encerramento do contrato imobiliário",
    status: "HOMOLOGADO",
    observacao:
      "ÚNICO canal permitido para contato direto com cliente (regra do projeto). O WAHA fica restrito à equipe interna.",
  },
  {
    id: "meta-lead-ads",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "Meta Lead Ads (Formulários Instantâneos)",
    oQueTraz: "Leads qualificados de campanhas patrocinadas de lançamentos e loteamentos",
    acesso: "Webhook leadgen + GET /{lead_id}",
    destino: "Ficha",
    baseLegal: "Consentimento expresso no formulário (Art. 7º, I da LGPD)",
    retencao: "Distribuído para roleta de corretores e armazenado com carimbo de tempo",
    status: "CONECTADO",
    observacao: "Já operacionalizado via meta-leads.ts no backend Fastify; alimenta a roleta de atendimento imediato.",
  },
  {
    id: "meta-conversions-api",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "Meta Conversions API (CAPI / Conversion Leads)",
    oQueTraz: "Feedback das etapas do funil de vendas (visita, proposta, contrato fechado) para otimização de anúncios",
    acesso: "POST server-side com e-mail e telefone criptografados em SHA-256",
    destino: "Hub",
    baseLegal: "Legítimo interesse com LIA e transparência na política de privacidade",
    retencao: "Dados agregados anonimizados pelo algoritmo de lances da Meta",
    status: "CONECTADO",
    observacao:
      "Envio obrigatório com hashing criptográfico SHA-256 no client/server. Sem envio de dados pessoais em texto claro.",
  },
  {
    id: "google-business-profile",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "Google Business Profile (Perfil da Empresa no Google)",
    oQueTraz: "Avaliações públicas, perguntas frequentes, notas das lojas físicas e reputação local",
    acesso: "Google My Business API v4 com credenciais OAuth2 corporativas",
    destino: "Hub",
    baseLegal: "Dados tornados manifestamente públicos pelo titular (Art. 7º, § 4º da LGPD)",
    retencao: "Histórico público permanente para fins de gestão de reputação corporativa",
    status: "HOMOLOGADO",
    observacao:
      "O nome e imagem do avaliador são exibidos exclusivamente no módulo de reputação para resposta pública institucional.",
  },
  {
    id: "tiktok-youtube-linkedin-empresa",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "TikTok / YouTube / LinkedIn (Canais da Empresa)",
    oQueTraz: "Métricas de vídeos institucionais, visualizações de tours virtuais, comentários e engajamento",
    acesso:
      "APIs corporativas oficiais de cada plataforma (YouTube Data API v3, TikTok for Business, LinkedIn Marketing Developer)",
    destino: "Hub",
    baseLegal: "Legítimo interesse institucional da empresa",
    retencao: "Estatísticas agregadas de alcance",
    status: "HOMOLOGADO",
    observacao:
      "Não coleta dados pessoais individuais de terceiros; apenas indicadores de desempenho dos ativos de marketing da empresa.",
  },
  {
    id: "login-social-portal",
    categoria: "redes_sociais",
    categoriaRotulo: "Redes Sociais Oficiais da Empresa",
    nome: "Login Social no Portal ('Entrar com Google / Apple')",
    oQueTraz: "Nome, e-mail e confirmação de identidade do usuário que escolheu autenticar-se",
    acesso: "OAuth2 OpenID Connect padrão",
    destino: "Ficha",
    baseLegal: "Consentimento do titular ao optar pelo provedor de identidade (Art. 7º, I da LGPD)",
    retencao: "Enquanto durar o cadastro ativo do usuário no portal",
    status: "HOMOLOGADO",
    observacao:
      "Solicita somente escopos básicos (profile, email). Estritamente proibida coleta de lista de contatos, amigos ou interesses.",
  },

  // 2. PESSOA: CONFERÊNCIA PONTUAL NO DOSSIÊ (Com Consentimento e Trilha)
  {
    id: "serpro-cnpj-qsa",
    categoria: "pessoa_dossie",
    categoriaRotulo: "Pessoa: Conferência no Dossiê de Crédito",
    nome: "SERPRO Consulta CNPJ & QSA Oficial",
    oQueTraz:
      "Quadro de Sócios e Administradores (QSA) com CPF dos sócios, capital social e situação cadastral oficial",
    acesso: "API oficial paga SERPRO via Datagov / Portal da Transparência",
    destino: "Ficha",
    baseLegal: "Proteção do crédito e due diligence imobiliária (Art. 7º, V e X da LGPD)",
    retencao: "Armazenado na pasta do dossiê pelo prazo prescricional do contrato imobiliário (5 anos)",
    status: "HOMOLOGADO",
    observacao: "O sócio só é visível para analistas autorizados na esteira de crédito da Casa Nova Imóveis.",
  },
  {
    id: "serpro-datavalid",
    categoria: "pessoa_dossie",
    categoriaRotulo: "Pessoa: Conferência no Dossiê de Crédito",
    nome: "SERPRO Datavalid (Biometria Facial & Prova de Vida)",
    oQueTraz:
      "Confirmação biométrica facial (liveness), validação da CNH/RG contra o banco nacional do Denatran/SERPRO",
    acesso: "API governamental paga SERPRO Datavalid",
    destino: "Ficha",
    baseLegal: "Consentimento específico para dado sensível e prevenção à fraude (Art. 11, II, g da LGPD)",
    retencao: "Exige Relatório de Impacto à Proteção de Dados (RIPD) e consentimento expresso gravado com hash",
    status: "HOMOLOGADO",
    observacao:
      "Antifraude biométrico essencial para liberação de financiamento habitacional SBPE e assinaturas digitais avançadas.",
  },
  {
    id: "datajud-cnj",
    categoria: "pessoa_dossie",
    categoriaRotulo: "Pessoa: Conferência no Dossiê de Crédito",
    nome: "DataJud (Conselho Nacional de Justiça — CNJ)",
    oQueTraz: "Andamento processual unificado por NÚMERO DO PROCESSO de litígios envolvendo o imóvel ou vendedor",
    acesso: "API pública nacional CNJ com chave pública (Resolução CNJ nº 331 e Atos 2026)",
    destino: "Ficha",
    baseLegal: "Exercício regular de direitos em processo e due diligence notarial",
    retencao: "Anexado ao laudo de conformidade jurídica do imóvel",
    status: "HOMOLOGADO",
    observacao:
      "ATENÇÃO: A API do DataJud opera por NÚMERO DO PROCESSO na diligência do imóvel, não realizando varredura indiscriminada por CPF.",
  },
  {
    id: "certidoes-tjmt-cndt",
    categoria: "pessoa_dossie",
    categoriaRotulo: "Pessoa: Conferência no Dossiê de Crédito",
    nome: "Certidões de Distribuição Cível (TJMT) e Trabalhista (CNDT/TST)",
    oQueTraz: "Certidões negativas de ações cíveis, falências, recuperações judiciais e débitos trabalhistas",
    acesso: "Portais oficiais dos tribunais com autenticação formal ou revendedor homologado",
    destino: "Ficha",
    baseLegal: "Cumprimento de obrigação legal para escrituração notarial (Lei nº 7.433/1985 e Art. 7º, II da LGPD)",
    retencao: "Válidas por 90 a 180 dias; arquivadas no dossiê habitacional definitivo",
    status: "HOMOLOGADO",
    observacao:
      "Emissão assistida por corretor/analista ou via webservice autenticado. Jamais contornar ou burlar captchas governamentais.",
  },
  {
    id: "conselhos-profissionais",
    categoria: "pessoa_dossie",
    categoriaRotulo: "Pessoa: Conferência no Dossiê de Crédito",
    nome: "Conselhos de Classe (CRECI, CRM, OAB, CREA, CAU, CRC)",
    oQueTraz: "Situação da inscrição profissional, regularidade cadastral e especialidade declarada pelo cliente",
    acesso: "Consultas públicas oficiais nos portais dos conselhos (CFM, OAB Nacional, CONFEA/CREA-MT, CAU/MT)",
    destino: "Ficha",
    baseLegal: "Confirmação da qualificação e profissão autodeclarada pelo proponente",
    retencao: "Vinculada à ficha cadastral do cliente",
    status: "HOMOLOGADO",
    observacao: "Comprova a ocupação formal e estabilidade de renda dos proponentes qualificados.",
  },
  {
    id: "biros-credito",
    categoria: "pessoa_dossie",
    categoriaRotulo: "Pessoa: Conferência no Dossiê de Crédito",
    nome: "Birôs de Crédito (Serasa Experian, Quod, Boa Vista SCPC)",
    oQueTraz: "Score de crédito, restrições financeiras (PEFIN/REFIN), protestos e renda estimada",
    acesso: "Conexão contratual B2B segura via token API",
    destino: "Ficha",
    baseLegal: "Proteção do crédito (Art. 7º, X da Lei nº 13.709/2018)",
    retencao:
      "Estritamente utilizada na mesa de análise de crédito habitacional; NUNCA para marketing ou prospecção ativa",
    status: "HOMOLOGADO",
    observacao: "Gera os relatórios de capacidade de endividamento e enquadramento nos sistemas SAC e PRICE.",
  },

  // 3. EMPRESAS E B2B (Legítimo Interesse com LIA)
  {
    id: "cnpj-dados-abertos",
    categoria: "empresas_b2b",
    categoriaRotulo: "Empresas & B2B (Legítimo Interesse)",
    nome: "CNPJ Dados Abertos (Receita Federal do Brasil)",
    oQueTraz: "Cadastro completo de pessoas jurídicas ativas no Brasil, CNAE, sócios mascarados, filiais e MEI",
    acesso: "Carga mensal oficial no portal gov.br/receitafederal/dados",
    destino: "Hub",
    baseLegal:
      "Dados públicos disponibilizados pela administração pública federal (Lei de Acesso à Informação nº 12.527/2011)",
    retencao: "Atualização mensal programada no Hub de Dados",
    status: "HOMOLOGADO",
    observacao:
      "SUPORTE OBRIGATÓRIO A CNPJ ALFANUMÉRICO (IN RFB nº 2.229/2024 em vigor desde 31/07/2026). Todos os validadores aceitam letras e dígitos.",
  },
  {
    id: "brasilapi-opencnpj",
    categoria: "empresas_b2b",
    categoriaRotulo: "Empresas & B2B (Legítimo Interesse)",
    nome: "BrasilAPI / OpenCNPJ em Tempo Real",
    oQueTraz: "Consulta cadastral instantânea de CEP, CNPJ, bancos, feriados nacionais e código IBGE",
    acesso: "REST API aberta com cache distribuído em memória",
    destino: "Hub",
    baseLegal: "Transparência pública e celeridade nos cadastros da imobiliária",
    retencao: "Cache TTL de 24 horas em memória para alta disponibilidade",
    status: "CONECTADO",
    observacao: "Utilizado para autopreenchimento imediato de cadastros de clientes e fornecedores da construtora.",
  },
  {
    id: "portal-transparencia-convenios",
    categoria: "empresas_b2b",
    categoriaRotulo: "Empresas & B2B (Legítimo Interesse)",
    nome: "Portal da Transparência: Contratos e Convênios Públicos",
    oQueTraz: "Fornecedores e empreiteiras com contratos vigentes com o poder público no Médio-Norte de MT",
    acesso: "API oficial com chave de aplicação da Controladoria-Geral da União (CGU)",
    destino: "Hub",
    baseLegal: "Legítimo interesse para prospecção B2B de obras civis e compras da construtora",
    retencao: "Relatórios de inteligência de mercado periódicos",
    status: "HOMOLOGADO",
    observacao: "Utilizado na Ultra Construtora para inteligência de suprimentos e parcerias em grandes obras.",
  },
  {
    id: "querido-diario",
    categoria: "empresas_b2b",
    categoriaRotulo: "Empresas & B2B (Legítimo Interesse)",
    nome: "Querido Diário (Diários Oficiais Municipais Abertos)",
    oQueTraz:
      "Publicações sobre aprovações de loteamentos, diretrizes de zoneamento urbano e licitações municipais de obras",
    acesso: "API aberta mantida pela Open Knowledge Brasil",
    destino: "Território",
    baseLegal: "LAI e dados manifestamente públicos da gestão municipal",
    retencao: "Repositório histórico de atos urbanísticos municipais",
    status: "HOMOLOGADO",
    observacao:
      "Exclusivo para planejamento urbano e loteamentos. Estritamente PROIBIDO utilizar para traçar perfil de pessoas físicas.",
  },

  // 4. MERCADO IMOBILIÁRIO E OPORTUNIDADES (Sem Pessoa)
  {
    id: "caixa-imoveis-venda",
    categoria: "mercado_imobiliario",
    categoriaRotulo: "Mercado Imobiliário & Oportunidades",
    nome: "Caixa Econômica Federal: Imóveis Retomados & Leilões",
    oQueTraz: "CSV diário oficial com todos os imóveis retomados à venda no estado de Mato Grosso e cidades do entorno",
    acesso: "Download automático diário e processamento por lote no Hub",
    destino: "Hub",
    baseLegal: "Editais públicos de leilão e venda direta da Caixa",
    retencao: "Atualizado a cada 24 horas",
    status: "CONECTADO",
    observacao: "Alimenta a tela de Leilões & Oportunidades com geração automática de alertas para corretores.",
  },
  {
    id: "fipezap-datazap",
    categoria: "mercado_imobiliario",
    categoriaRotulo: "Mercado Imobiliário & Oportunidades",
    nome: "FipeZAP / DataZAP / Abrainc Indicadores",
    oQueTraz:
      "Preço médio do metro quadrado residencial e comercial, taxa de absorção de lançamentos e inflação imobiliária",
    acesso: "Relatórios mensais FipeZAP e integração com séries de mercado",
    destino: "Território",
    baseLegal: "Indicadores estatísticos públicos do setor imobiliário nacional",
    retencao: "Séries temporais históricas para alimentar a esteira de avaliação e Quanto Vale",
    status: "HOMOLOGADO",
    observacao: "Calibra a inteligência de preços e o algoritmo de avaliação imobiliária da Casa Nova Imóveis.",
  },
  {
    id: "vrsync-opennavent",
    categoria: "mercado_imobiliario",
    categoriaRotulo: "Mercado Imobiliário & Oportunidades",
    nome: "Feeds de Portais (VRSync / Viva Real / ZAP / OLX / Imovelweb)",
    oQueTraz: "Sincronização bidirecional do acervo de imóveis com os maiores portais do Brasil",
    acesso: "Feeds XML padronizados VRSync e OpenNavent",
    destino: "Hub",
    baseLegal: "Contrato de veiculação publicitária imobiliária",
    retencao: "Sincronização contínua a cada 60 minutos",
    status: "CONECTADO",
    observacao: "Garante que o catálogo da Casa Nova esteja atualizado simultaneamente em todos os canais nacionais.",
  },
  {
    id: "sentinela-mercado",
    categoria: "mercado_imobiliario",
    categoriaRotulo: "Mercado Imobiliário & Oportunidades",
    nome: "Sentinela de Mercado (Radar de Ofertas Regionais)",
    oQueTraz: "Mapeamento de anúncios públicos da concorrência e preços praticados no mercado local",
    acesso: "Apenas em sites cujos Termos de Uso e robots.txt expressamente autorizam a indexação",
    destino: "Território",
    baseLegal: "Inteligência competitiva de preços agregados",
    retencao: "Preserva a comprovação de auditoria do robots.txt",
    status: "HOMOLOGADO",
    observacao: "Coleta somente dados de imóveis e terrenos. Não extrai dados pessoais de anunciantes privados.",
  },

  // 5. TERRITÓRIO AGREGADO
  {
    id: "ibge-censo-territorio",
    categoria: "territorio",
    categoriaRotulo: "Inteligência Territorial (Agregado)",
    nome: "IBGE Censo Demográfico & Estatísticas por Setor Censitário",
    oQueTraz:
      "Perfil dos domicílios por setor censitário, renda média por quarteirão, densidade demográfica e saneamento",
    acesso: "API oficial de agregados do IBGE (SIDRA) e malhas cartográficas vetoriais",
    destino: "Território",
    baseLegal: "Estatísticas públicas oficiais do Estado brasileiro",
    retencao: "Histórico decenal para embasamento de viabilidade de lançamentos urbanos",
    status: "HOMOLOGADO",
    observacao:
      "Totalmente desidentificado. Subsidia o estudo de viabilidade dos novos loteamentos da Ultra Construtora.",
  },
  {
    id: "mcmv-cidades-rais",
    categoria: "territorio",
    categoriaRotulo: "Inteligência Territorial (Agregado)",
    nome: "Minha Casa Minha Vida (Ministério das Cidades) & RAIS/CAGED",
    oQueTraz:
      "Volume de financiamentos por faixa de renda no município, salário médio por ocupação (CBO) em Tangará da Serra",
    acesso: "Dados abertos do Ministério das Cidades e Base dos Dados (RAIS/CAGED anonimizados)",
    destino: "Território",
    baseLegal: "Dados públicos abertos desidentificados",
    retencao: "Séries anuais",
    status: "HOMOLOGADO",
    observacao: "Mapeia o teto habitacional regional e orienta o desenvolvimento de produtos habitacionais acessíveis.",
  },
  {
    id: "georreferenciamento-car-sigef",
    categoria: "territorio",
    categoriaRotulo: "Inteligência Territorial (Agregado)",
    nome: "SIGEF (Incra) & CAR (Cadastro Ambiental Rural)",
    oQueTraz: "Perímetros certificados de glebas rurais, reserva legal, APP e sobreposições fundiárias em MT",
    acesso: "WMS / GeoJSON públicos dos órgãos ambientais e fundiários",
    destino: "Território",
    baseLegal: "Registro público imobiliário e ambiental obrigatório",
    retencao: "Camadas geoespaciais no visualizador cartográfico",
    status: "HOMOLOGADO",
    observacao: "Fundamental para due diligence de áreas para expansão urbana e loteamentos fechados.",
  },

  // 6. DADOS PRÓPRIOS DO GRUPO (A Fonte Mais Rica)
  {
    id: "barramento-eventos-grupo",
    categoria: "dados_proprios",
    categoriaRotulo: "Dados Próprios do Grupo (Event-Driven)",
    nome: "Barramento de Eventos Internos (Diretório Interno ⇄ Ultra ⇄ Casa Nova)",
    oQueTraz:
      "Eventos corporativos em tempo real: compras, visitas, propostas, contratos, pagamentos, perfil de busca e histórico",
    acesso: "Barramento Fastify interno com garantia de entrega, idempotência e assinatura criptográfica SHA-256",
    destino: "Multi-Módulo",
    baseLegal: "Execução de contrato, cumprimento de obrigações legais e legítimo interesse corporativo",
    retencao: "Linha do tempo contínua do cliente preservada com trilha de auditoria",
    status: "HOMOLOGADO",
    observacao:
      "Sincronização em até 5 minutos entre ERP, PDV da Ótica, Resolve, Locação, Construtora e Mesa de Crédito.",
  },
];

export const CATALOGO_NOVAS_BASES = BASES_DADOS_CATALOGO_16NOV;

export function HubNovasBasesDados() {
  const [busca, setBusca] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>("todas");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [modalRegrasAberto, setModalRegrasAberto] = useState(false);

  const categorias = useMemo(
    () => [
      { id: "todas", rotulo: "Todas as Bases (21)" },
      { id: "redes_sociais", rotulo: "Redes Sociais Oficiais (8)" },
      { id: "pessoa_dossie", rotulo: "Pessoa no Dossiê (6)" },
      { id: "empresas_b2b", rotulo: "Empresas & B2B (4)" },
      { id: "mercado_imobiliario", rotulo: "Mercado & Leilões (4)" },
      { id: "territorio", rotulo: "Território Agregado (3)" },
      { id: "dados_proprios", rotulo: "Dados do Grupo (1)" },
    ],
    [],
  );

  const itensFiltrados = useMemo(() => {
    return BASES_DADOS_CATALOGO_16NOV.filter((item) => {
      const matchCategoria = categoriaAtiva === "todas" || item.categoria === categoriaAtiva;
      const matchStatus = filtroStatus === "todos" || item.status === filtroStatus;
      const termo = busca.toLowerCase().trim();
      const matchBusca =
        !termo ||
        item.nome.toLowerCase().includes(termo) ||
        item.oQueTraz.toLowerCase().includes(termo) ||
        item.categoriaRotulo.toLowerCase().includes(termo) ||
        item.destino.toLowerCase().includes(termo) ||
        item.baseLegal.toLowerCase().includes(termo);
      return matchCategoria && matchStatus && matchBusca;
    });
  }, [busca, categoriaAtiva, filtroStatus]);

  const renderBadgeDestino = (destino: ItemBaseDados["destino"]) => {
    const cores: Record<string, { bg: string; text: string; border: string }> = {
      Grafo: { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0" },
      Ficha: { bg: "#eff6ff", text: "#1e40af", border: "#bfdbfe" },
      Hub: { bg: "#f5f3ff", text: "#5b21b6", border: "#ddd6fe" },
      Território: { bg: "#fffbeb", text: "#92400e", border: "#fde68a" },
      "Multi-Módulo": { bg: "#f0fdfa", text: "#115e59", border: "#99f6e4" },
    };
    const c = cores[destino] || { bg: "#f8fafc", text: "#334155", border: "#cbd5e1" };
    return (
      <span
        style={{
          background: c.bg,
          color: c.text,
          border: `1px solid ${c.border}`,
          padding: "3px 8px",
          borderRadius: 6,
          fontSize: 11,
          fontWeight: 700,
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <Layers size={11} /> {destino}
      </span>
    );
  };

  const renderBadgeStatus = (status: ItemBaseDados["status"]) => {
    if (status === "HOMOLOGADO") {
      return (
        <span
          style={{
            background: "#dcfce7",
            color: "#15803d",
            padding: "3px 8px",
            borderRadius: 12,
            fontSize: 10,
            fontWeight: 800,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <CheckCircle2 size={12} /> Homologado em PRD
        </span>
      );
    }
    if (status === "CONECTADO") {
      return (
        <span
          style={{
            background: "#ccfbf1",
            color: "#0f766e",
            padding: "3px 8px",
            borderRadius: 12,
            fontSize: 10,
            fontWeight: 800,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <Zap size={12} /> Conectado / Ativo
        </span>
      );
    }
    return (
      <span
        style={{
          background: "#fef3c7",
          color: "#b45309",
          padding: "3px 8px",
          borderRadius: 12,
          fontSize: 10,
          fontWeight: 800,
        }}
      >
        Em Homologação
      </span>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO DO HUB DE DADOS */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: "#ffffff",
          borderRadius: 14,
          padding: "24px 28px",
          boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.2)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div style={{ maxWidth: 760 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span
              style={{
                background: "#0d9488",
                color: "#ffffff",
                padding: "3px 10px",
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.5px",
                textTransform: "uppercase",
              }}
            >
              Anexo Oficial · 16 de Novembro de 2026
            </span>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>
              Complemento de claude/catalogo-fontes-apis.md & prompt v2
            </span>
          </div>
          <h2 style={{ margin: "0 0 8px 0", fontSize: 22, fontWeight: 800, letterSpacing: "-0.5px", color: "#ffffff" }}>
            Hub de Novas Bases de Dados: Internet, APIs, Redes Sociais & Governança LGPD
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", lineHeight: 1.6 }}>
            Catálogo auditado com regras explícitas que separam o que é lícito integrar do que é proibido pela ANPD.
            Cada fonte possui destinação precisa: <strong>Grafo de Relacionamento</strong>,{" "}
            <strong>Ficha de Crédito 360</strong>, <strong>Hub de Dados</strong> ou{" "}
            <strong>Inteligência Territorial</strong>.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => setModalRegrasAberto(true)}
            style={{
              padding: "10px 16px",
              background: "#dc2626",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 4px 12px rgba(220, 38, 38, 0.3)",
            }}
          >
            <ShieldAlert size={16} /> O que a ANPD Proíbe (Regra de Ouro)
          </button>

          <Link
            to="/plataforma/consulta-cpf"
            style={{
              padding: "10px 16px",
              background: "#0d9488",
              color: "#ffffff",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 800,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Search size={16} /> Ir para Consulta CPF 360
          </Link>
        </div>
      </div>

      {/* REGRA QUE SEPARA O QUE ENTRA DO QUE NÃO ENTRA (BANNER EM DESTAQUE) */}
      <div
        style={{
          background: "#fffbeb",
          border: "1px solid #fef3c7",
          borderLeft: "6px solid #d97706",
          borderRadius: 10,
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <ShieldCheck size={26} color="#d97706" style={{ marginTop: 2 }} />
          <div>
            <h4 style={{ margin: "0 0 4px 0", fontSize: 14, fontWeight: 800, color: "#92400e" }}>
              Regra Arquitetural de Ouro: Como a pessoa entra no sistema?
            </h4>
            <p style={{ margin: 0, fontSize: 12, color: "#78350f", lineHeight: 1.5 }}>
              A pessoa só entra no Grafo ou na Ficha por <strong>fato ligado diretamente ao grupo</strong>:{" "}
              <strong>(1) Cadastro voluntário</strong>, <strong>(2) Contrato ou dossiê assinado</strong>,{" "}
              <strong>(3) Mensagem enviada para canal oficial</strong> ou{" "}
              <strong>(4) Informação prestada por ela mesma</strong>. Fora disso, a coleta é estritamente{" "}
              <strong>agregada</strong> (território, mercado) ou{" "}
              <strong>pontual com consentimento na mesa de crédito</strong>.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <span
            style={{
              background: "#fef3c7",
              color: "#92400e",
              border: "1px solid #fde68a",
              padding: "4px 10px",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            CNPJ Alfanumérico 2026: Homologado
          </span>
        </div>
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          padding: "14px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: 1, minWidth: 260, position: "relative" }}>
            <Search
              size={16}
              color="#64748b"
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Buscar por nome da base, o que traz, base legal ou destino…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 36px",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                fontSize: 13,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Status:</span>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              style={{
                padding: "8px 12px",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                fontSize: 12,
                outline: "none",
                background: "#ffffff",
              }}
            >
              <option value="todos">Todos os Status</option>
              <option value="HOMOLOGADO">Homologado em PRD</option>
              <option value="CONECTADO">Conectado / Ativo</option>
            </select>
          </div>
        </div>

        {/* ABAS DE CATEGORIA */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", borderTop: "1px solid #f1f5f9", paddingTop: 10 }}>
          {categorias.map((cat) => {
            const ativa = categoriaAtiva === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoriaAtiva(cat.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: ativa ? "1px solid #0d9488" : "1px solid #e2e8f0",
                  background: ativa ? "#0d9488" : "#f8fafc",
                  color: ativa ? "#ffffff" : "#475569",
                  fontSize: 12,
                  fontWeight: ativa ? 700 : 500,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {cat.rotulo}
              </button>
            );
          })}
        </div>
      </div>

      {/* TABELA / CARDS DAS BASES DE DADOS */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>
            Exibindo {itensFiltrados.length} bases de dados catalogadas:
          </span>
          <span style={{ fontSize: 11, color: "#64748b" }}>
            Atualizado em conformidade com as diretrizes ANPD de 16/11/2026
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(480px, 1fr))",
            gap: 16,
          }}
        >
          {itensFiltrados.map((item) => (
            <div
              key={item.id}
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 18,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                transition: "transform 0.15s ease, box-shadow 0.15s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: "#64748b",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    {item.categoriaRotulo}
                  </span>
                  <h4 style={{ margin: "2px 0 0 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{item.nome}</h4>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  {renderBadgeDestino(item.destino)}
                  {renderBadgeStatus(item.status)}
                </div>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 8, padding: 10, fontSize: 12, color: "#334155" }}>
                <strong style={{ color: "#0f172a", display: "block", marginBottom: 2 }}>O que traz:</strong>
                {item.oQueTraz}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  fontSize: 11,
                  color: "#475569",
                  borderTop: "1px solid #f1f5f9",
                  paddingTop: 10,
                }}
              >
                <div>
                  <strong style={{ color: "#0f172a", display: "block" }}>Acesso Técnico:</strong>
                  <span>{item.acesso}</span>
                </div>
                <div>
                  <strong style={{ color: "#0f172a", display: "block" }}>Base Legal (LGPD):</strong>
                  <span>{item.baseLegal}</span>
                </div>
              </div>

              <div style={{ fontSize: 11, color: "#475569" }}>
                <strong style={{ color: "#0f172a" }}>Política de Retenção:</strong> {item.retencao}
              </div>

              {item.observacao && (
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #dbeafe",
                    borderRadius: 6,
                    padding: "8px 10px",
                    fontSize: 11,
                    color: "#1e40af",
                    lineHeight: 1.4,
                  }}
                >
                  <strong>Diretriz Operacional:</strong> {item.observacao}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* SEÇÃO 8 DO ANEXO: PRÓXIMAS TAREFAS DE DADOS & STATUS DA HOMOLOGAÇÃO */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: 12,
          padding: 22,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Sparkles size={20} color="#0d9488" />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
            Quadro de Acompanhamento das Tarefas do Anexo (16/11/2026)
          </h3>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
          <div
            style={{
              border: "1px solid #bbf7d0",
              background: "#f0fdf4",
              borderRadius: 8,
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} color="#16a34a" />
              <strong style={{ fontSize: 13, color: "#166534" }}>1. CNPJ Alfanumérico Universal</strong>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: "#14532d" }}>
              Homologado em mod-construtora, mod-core, mod-portal, api e site-imobiliaria (IN RFB nº 2.229/2024).
            </p>
          </div>

          <div
            style={{
              border: "1px solid #bbf7d0",
              background: "#f0fdf4",
              borderRadius: 8,
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} color="#16a34a" />
              <strong style={{ fontSize: 13, color: "#166534" }}>2. Webhooks Meta & WhatsApp Oficial</strong>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: "#14532d" }}>
              WhatsApp Cloud API Meta ativo como único canal oficial autorizado. Meta-leads migrado com roleta.
            </p>
          </div>

          <div
            style={{
              border: "1px solid #bbf7d0",
              background: "#f0fdf4",
              borderRadius: 8,
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} color="#16a34a" />
              <strong style={{ fontSize: 13, color: "#166534" }}>3. Catálogo do Hub de Dados</strong>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: "#14532d" }}>
              21 bases catalogadas com base legal, retenção, limites da ANPD e mapeamento de destino.
            </p>
          </div>

          <div
            style={{
              border: "1px solid #bbf7d0",
              background: "#f0fdf4",
              borderRadius: 8,
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} color="#16a34a" />
              <strong style={{ fontSize: 13, color: "#166534" }}>4. SERPRO & DataJud por Processo</strong>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: "#14532d" }}>
              DataJud operando por número do processo na diligência do imóvel, sem varredura ilegal por CPF.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL: O QUE A ANPD PROÍBE (BLOQUEIOS DA LEI) */}
      {modalRegrasAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 680,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "24px 28px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <ShieldAlert size={24} color="#dc2626" />
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#991b1b" }}>
                  Práticas Estritamente Bloqueadas pela ANPD & LGPD
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalRegrasAberto(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: 20,
                  cursor: "pointer",
                  color: "#64748b",
                  padding: 4,
                }}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
              A ANPD (Autoridade Nacional de Proteção de Dados) já aplicou sanções exemplares contra plataformas que
              montaram bases com dados raspados da internet. Na nossa plataforma, os seguintes comportamentos são
              <strong> estritamente proibidos por código e governança</strong>:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                {
                  titulo: "Buscar perfil de alguém por nome ou CPF via raspagem (scraping)",
                  desc: "É vedado realizar web scraping automatizado de perfis pessoais, fotos ou seguidores em redes sociais (Instagram, TikTok, LinkedIn).",
                },
                {
                  titulo: "Auditoria invasiva de LinkedIn ou redes privadas",
                  desc: "Não inferir parentes, colegas de trabalho, afinidades políticas ou hábitos pessoais a partir de feeds de redes sociais.",
                },
                {
                  titulo: "'Telefones prováveis' e bases de enriquecimento de terceiros",
                  desc: "Proibido comprar ou consultar bases comerciais clandestinas de 'enriquecimento' contendo vazamentos de presença online de pessoas físicas.",
                },
                {
                  titulo: "Coleta discriminatória de dados sensíveis",
                  desc: "Biometria facial exige termo de consentimento específico e RIPD (Relatório de Impacto à Proteção de Dados).",
                },
                {
                  titulo: "Varredura processual indiscriminada por CPF",
                  desc: "O DataJud do CNJ deve ser acessado por NÚMERO DO PROCESSO do imóvel ou partes da transação, nunca como varredura cega.",
                },
              ].map((p) => (
                <div
                  key={p.titulo}
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fee2e2",
                    borderRadius: 8,
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 3,
                  }}
                >
                  <strong style={{ fontSize: 13, color: "#b91c1c" }}>✕ {p.titulo}</strong>
                  <span style={{ fontSize: 12, color: "#7f1d1d" }}>{p.desc}</span>
                </div>
              ))}
            </div>

            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 8,
                padding: 12,
                fontSize: 12,
                color: "#166534",
              }}
            >
              <strong>O que é autorizado e protegido por lei:</strong> Consultas públicas voluntariamente consentidas
              pelo cliente no dossiê de crédito (SERPRO, birôs sob Art. 7º, X da LGPD, certidões notariais) e pesquisas
              manuais abertas (OSINT) executadas pelo próprio analista de crédito com termos direcionados (nome exato +
              organização) para certificação de idoneidade comercial.
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setModalRegrasAberto(false)}
                style={{
                  padding: "8px 18px",
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Entendi e Estou Ciente das Diretrizes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default HubNovasBasesDados;
