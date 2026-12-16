/**
 * Catálogo e Estrutura de Conexão de IAs Externas e Modelos Open Source
 * KyttoIA Multi-Model Engine & Gateway de Governança
 * Guimarães Construtora - Tangará da Serra/MT
 */

export interface ProvedorIaConectado {
  id: string;
  nome: string;
  marcaCorporativa: string;
  categoria:
    | "api_comercial"
    | "open_source_local"
    | "open_source_cloud"
    | "agente_autonomo"
    | "runtime_cluster"
    | "protocolo_mcp";
  tipoProtocolo:
    | "openai_compativel"
    | "anthropic_nativo"
    | "gcp_vertex"
    | "ollama_rest"
    | "sglang_rest"
    | "mcp_jsonrpc";
  endpointBase: string;
  chaveConfigurada: boolean;
  chaveMascara?: string;
  politicaDados: "on_premise_local" | "gcp_privado" | "comercial_sem_treino" | "gratuito_restrito";
  rotuloPolitica: string;
  modelosAtivos: string[];
  latenciaMediaMs: number;
  status: "conectado" | "homologado" | "em_espera" | "falha";
  custoPor1kTokens: string;
  limiteMensalCentavos: number;
  gastoAtualCentavos: number;
  guardrailsAplicados: string[];
  descricaoTecnica: string;
  ondeObterChave: string;
  iconeTipo:
    | "claude"
    | "manus"
    | "grok"
    | "chatgpt"
    | "deepseek"
    | "vllm"
    | "ollama"
    | "groq"
    | "together"
    | "vertex"
    | "sglang"
    | "mcp";
}

export interface ModeloOpenSourcePesquisado {
  id: string;
  nome: string;
  desenvolvedor: string;
  familia:
    | "reasoning"
    | "geral_grande"
    | "eficiente_local"
    | "multimodal_visao"
    | "codigo_estruturado"
    | "embeddings_rag"
    | "audio_transcricao";
  rotuloFamilia: string;
  tamanhoParametros: string;
  licenca: string;
  contextoTokens: string;
  vramMinimaRecomendada: string;
  hardwareIdeal: string;
  pontosFortes: string[];
  aplicacaoNoSistemaGuimaraes: string;
  runtimesCompativeis: (
    | "vLLM"
    | "Ollama"
    | "TGI (HuggingFace)"
    | "llama.cpp"
    | "Groq/Together"
    | "SGLang"
    | "MCP Gateway"
  )[];
  prioridadeRecomendacao: "alta" | "media" | "especifica";
  benchmarkDestaque: string;
  statusAtivacao: "ativo" | "em_espera";
  dataAtivacao: string;
  runtimePadrao: string;
  idModeloEndpoint: string;
  latenciaEstimadaMs: number;
}

export interface ServidorMcpOficialFrontend {
  id: string;
  nome: string;
  origem: "oficial_anthropic" | "oficial_github" | "comunidade_validada" | "kytto_corporativo";
  rotuloOrigem: string;
  transportePadrao: "stdio" | "streamable_http";
  comandoStdio?: string;
  argumentosStdio?: string[];
  urlHttp?: string;
  descricao: string;
  categoria:
    | "engenharia"
    | "banco_de_dados"
    | "arquivos"
    | "versao_git"
    | "memoria"
    | "web_scraping"
    | "fiscal_nfe"
    | "raciocinio_sequencial"
    | "tempo_e_fuso";
  ferramentasExpostas: {
    nome: string;
    descricao: string;
    parametrosChave: string[];
  }[];
  statusHomologacao: "ativo_em_producao" | "homologado" | "disponivel";
}

export const CATALOGO_SERVIDORES_MCP_OFICIAIS: ServidorMcpOficialFrontend[] = [
  {
    id: "mcp-server-postgres",
    nome: "PostgreSQL Database MCP Server",
    origem: "oficial_anthropic",
    rotuloOrigem: "Anthropic / Linux Foundation Oficial",
    transportePadrao: "stdio",
    comandoStdio: "npx -y @modelcontextprotocol/server-postgres",
    descricao:
      "Introspecção de esquema relacional, execução de consultas SELECT seguras e análise estrutural de tabelas do banco corporativo.",
    categoria: "banco_de_dados",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "read_query",
        descricao: "Executa SELECTs protegidos contra SQL Injection com paginação automática",
        parametrosChave: ["query"],
      },
      {
        nome: "list_tables",
        descricao: "Lista esquemas e tabelas de obras, clientes e contratos",
        parametrosChave: ["schema"],
      },
      {
        nome: "describe_table",
        descricao: "Exibe tipos de dados, chaves estrangeiras e índices",
        parametrosChave: ["tableName"],
      },
    ],
  },
  {
    id: "mcp-server-filesystem",
    nome: "Filesystem Sandboxed MCP Server",
    origem: "oficial_anthropic",
    rotuloOrigem: "Anthropic / Linux Foundation Oficial",
    transportePadrao: "stdio",
    comandoStdio: "npx -y @modelcontextprotocol/server-filesystem",
    descricao:
      "Acesso seguro e isolado a pranchas arquitetônicas DWG/PDF, contratos e memoriais descritivos da construtora.",
    categoria: "arquivos",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "read_file",
        descricao: "Lê arquivos de projetos dentro do diretório autorizado em sandbox",
        parametrosChave: ["path"],
      },
      { nome: "list_directory", descricao: "Lista pastas de loteamentos e vistorias", parametrosChave: ["path"] },
      {
        nome: "write_file",
        descricao: "Grava relatórios com trilha de auditoria",
        parametrosChave: ["path", "content"],
      },
    ],
  },
  {
    id: "mcp-server-git",
    nome: "Git Version Control MCP Server",
    origem: "oficial_anthropic",
    rotuloOrigem: "Anthropic / Linux Foundation Oficial",
    transportePadrao: "stdio",
    comandoStdio: "uvx mcp-server-git",
    descricao: "Inspeção e controle de versões dos projetos de software e engenharia no repositório corporativo.",
    categoria: "versao_git",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "git_status",
        descricao: "Verifica arquivos modificados e branch de trabalho",
        parametrosChave: ["repo_path"],
      },
      {
        nome: "git_diff",
        descricao: "Gera diff de alterações para code-review automatizado",
        parametrosChave: ["target"],
      },
      { nome: "git_log", descricao: "Histórico de commits e rastreabilidade", parametrosChave: ["max_count"] },
    ],
  },
  {
    id: "mcp-server-memory",
    nome: "Knowledge Graph Memory MCP Server",
    origem: "oficial_anthropic",
    rotuloOrigem: "Anthropic / Linux Foundation Oficial",
    transportePadrao: "stdio",
    comandoStdio: "npx -y @modelcontextprotocol/server-memory",
    descricao:
      "Grafo de conhecimento persistente para a KyttoIA reter decisões de engenharia, preferências de clientes e atas de obras.",
    categoria: "memoria",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "create_entities",
        descricao: "Cria nós conceituais no grafo da construtora",
        parametrosChave: ["entities"],
      },
      { nome: "create_relations", descricao: "Conecta entidades de clientes e obras", parametrosChave: ["relations"] },
      { nome: "search_nodes", descricao: "Busca semântica e relacional no grafo", parametrosChave: ["query"] },
    ],
  },
  {
    id: "mcp-server-fetch",
    nome: "Web Scraper & Fetch MCP Server",
    origem: "oficial_anthropic",
    rotuloOrigem: "Anthropic / Linux Foundation Oficial",
    transportePadrao: "stdio",
    comandoStdio: "uvx mcp-server-fetch",
    descricao:
      "Coleta controlada de páginas web públicas, tabelas de cotação de materiais e conversão direta para Markdown limpo.",
    categoria: "web_scraping",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "fetch_url",
        descricao: "Converte HTML de portais de cotação em Markdown estruturado para LLMs",
        parametrosChave: ["url"],
      },
    ],
  },
  {
    id: "mcp-server-sequentialthinking",
    nome: "Sequential Thinking MCP Server",
    origem: "oficial_anthropic",
    rotuloOrigem: "Anthropic / Linux Foundation Oficial",
    transportePadrao: "stdio",
    comandoStdio: "npx -y @modelcontextprotocol/server-sequential-thinking",
    descricao:
      "Raciocínio reflexivo passo a passo com ramificação de hipóteses e retrocesso (*backtracking*) para auditorias de engenharia.",
    categoria: "raciocinio_sequencial",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "sequential_thinking",
        descricao: "Processa cadeias de pensamento dinâmicas e backtracking de hipóteses",
        parametrosChave: ["thought", "thoughtNumber"],
      },
    ],
  },
  {
    id: "mcp-server-time",
    nome: "Time & Timezone MCP Server (América/Cuiabá GMT-4)",
    origem: "oficial_anthropic",
    rotuloOrigem: "Anthropic / Linux Foundation Oficial",
    transportePadrao: "stdio",
    comandoStdio: "uvx mcp-server-time --local-timezone America/Cuiaba",
    descricao:
      "Sincronização temporal precisa no fuso horário oficial de Mato Grosso (GMT-4), cálculos de prazos e diários de obra.",
    categoria: "tempo_e_fuso",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "get_current_time",
        descricao: "Retorna a hora exata formatada em América/Cuiabá",
        parametrosChave: ["timezone"],
      },
      {
        nome: "convert_time",
        descricao: "Converte datas entre fusos UTC e MT",
        parametrosChave: ["source_timezone", "target_timezone", "time"],
      },
    ],
  },
  {
    id: "kytto-mcp-sinapi-cub",
    nome: "KyttoIA SINAPI & CUB-MT MCP Gateway",
    origem: "kytto_corporativo",
    rotuloOrigem: "Kytto Corporativo · Engenharia & Custos",
    transportePadrao: "streamable_http",
    urlHttp: "https://guimaraes.kytto.com.br/api/publico/ia/mcp/sinapi",
    descricao: "Consulta analítica de composições unitárias do SINAPI Caixa e índices oficiais CUB Sinduscon-MT.",
    categoria: "engenharia",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "sinapi_consultar_composicao",
        descricao: "Busca insumos e coeficientes por código SINAPI oficial",
        parametrosChave: ["codigoComposicao", "uf"],
      },
      {
        nome: "cub_consultar_indice",
        descricao: "Retorna o valor por m² do CUB-MT por padrão construtivo",
        parametrosChave: ["padrao", "mesAno"],
      },
    ],
  },
  {
    id: "kytto-mcp-fiscal-nfe",
    nome: "KyttoIA Fiscal & SEFAZ-MT MCP Connector",
    origem: "kytto_corporativo",
    rotuloOrigem: "Kytto Corporativo · Fiscal & Tributário",
    transportePadrao: "streamable_http",
    urlHttp: "https://guimaraes.kytto.com.br/api/publico/ia/mcp/fiscal",
    descricao:
      "Servidor MCP para parsing de XML de notas fiscais, auditoria de NCM, alíquotas e cálculo do DIFAL SEFAZ-MT.",
    categoria: "fiscal_nfe",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "fiscal_calcular_difal",
        descricao: "Calcula o diferencial de alíquotas interestadual para MT",
        parametrosChave: ["valorOperacao", "aliquotaOrigem", "aliquotaDestinoMT"],
      },
      {
        nome: "fiscal_validar_xml_nfe",
        descricao: "Valida chave de acesso e XML contra o pedido de compras",
        parametrosChave: ["chaveAcesso"],
      },
    ],
  },
  {
    id: "kytto-mcp-obras-medicoes",
    nome: "KyttoIA Obras & Diário RDO MCP Connector",
    origem: "kytto_corporativo",
    rotuloOrigem: "Kytto Corporativo · Canteiro & Diário RDO",
    transportePadrao: "streamable_http",
    urlHttp: "https://guimaraes.kytto.com.br/api/publico/ia/mcp/obras",
    descricao:
      "Servidor MCP para registro de diário de obras (RDO), conferência de avanço físico e aprovação de medições.",
    categoria: "engenharia",
    statusHomologacao: "ativo_em_producao",
    ferramentasExpostas: [
      {
        nome: "obras_registrar_diario",
        descricao: "Grava relatório diário com clima, efetivo e fotos",
        parametrosChave: ["obraId", "clima", "efetivoTotal"],
      },
      {
        nome: "obras_consultar_medicao",
        descricao: "Consulta saldo físico-financeiro de subempreiteiro",
        parametrosChave: ["contratoId"],
      },
    ],
  },
];

export interface GuardrailRegraKytto {
  id: string;
  nome: string;
  categoria: "lgpd_privacidade" | "seguranca_firewall" | "resiliencia_fallback" | "governanca_custos";
  descricao: string;
  acaoAutomatica: string;
  status: "ativo_obrigatorio" | "calibrado";
  evidenciaSeguranca: string;
}

export const PROVEDORES_IA_GUIMARAES: ProvedorIaConectado[] = [
  {
    id: "anthropic-claude",
    nome: "Claude 3.7 & 3.5 (Anthropic)",
    marcaCorporativa: "Anthropic PBC",
    categoria: "api_comercial",
    tipoProtocolo: "anthropic_nativo",
    endpointBase: "https://api.anthropic.com/v1",
    chaveConfigurada: true,
    chaveMascara: "sk-ant-api03-••••••••••••-AA",
    politicaDados: "comercial_sem_treino",
    rotuloPolitica: "API Paga Comercial (Zero Retenção de Treino)",
    modelosAtivos: ["claude-3-7-sonnet-20250219", "claude-3-5-sonnet-20241022", "claude-3-5-haiku-20241022"],
    latenciaMediaMs: 380,
    status: "conectado",
    custoPor1kTokens: "US$ 0,003 in / US$ 0,015 out",
    limiteMensalCentavos: 150000, // R$ 1.500,00
    gastoAtualCentavos: 34210,
    guardrailsAplicados: ["Anonimização CPF/PII", "Máscara de Margem Obra", "Teto Financeiro Mensal"],
    descricaoTecnica:
      "Líder em aderência a instruções complexas, redação contratual, minutas imobiliárias e raciocínio de engenharia sem alucinação.",
    ondeObterChave: "https://console.anthropic.com",
    iconeTipo: "claude",
  },
  {
    id: "manus-agentic",
    nome: "Manus Agentic API (Orquestrador Autônomo)",
    marcaCorporativa: "Manus AI",
    categoria: "agente_autonomo",
    tipoProtocolo: "openai_compativel",
    endpointBase: "https://api.manus.im/v1",
    chaveConfigurada: true,
    chaveMascara: "manus-live-••••••••••••-99",
    politicaDados: "comercial_sem_treino",
    rotuloPolitica: "Sandbox Seguro Corporativo",
    modelosAtivos: ["manus-agent-v1", "manus-research-v1"],
    latenciaMediaMs: 720,
    status: "conectado",
    custoPor1kTokens: "Tarifação por Tarefa / Crédito Manus",
    limiteMensalCentavos: 250000, // R$ 2.500,00
    gastoAtualCentavos: 89000,
    guardrailsAplicados: ["Isolamento em Sandbox", "Confirmação Humana em Compras", "Audit Trail SHA-256"],
    descricaoTecnica:
      "Orquestrador de tarefas autônomas com execução de ferramentas: pesquisa de mercado multi-fontes, cotações em 34 atacados e conferência de insumos.",
    ondeObterChave: "https://manus.im/developer",
    iconeTipo: "manus",
  },
  {
    id: "xai-grok",
    nome: "xAI Grok (Grok-2 & Vision)",
    marcaCorporativa: "xAI Inc.",
    categoria: "api_comercial",
    tipoProtocolo: "openai_compativel",
    endpointBase: "https://api.x.ai/v1",
    chaveConfigurada: true,
    chaveMascara: "xai-••••••••••••••••-42",
    politicaDados: "comercial_sem_treino",
    rotuloPolitica: "API Comercial (Contrato Corporativo)",
    modelosAtivos: ["grok-2-1212", "grok-2-vision-1212", "grok-beta"],
    latenciaMediaMs: 310,
    status: "conectado",
    custoPor1kTokens: "US$ 0,002 in / US$ 0,010 out",
    limiteMensalCentavos: 100000, // R$ 1.000,00
    gastoAtualCentavos: 18450,
    guardrailsAplicados: ["Filtro de PII LGPD", "Validação de Esquema Zod", "Anti-Injection Guard"],
    descricaoTecnica:
      "Alta velocidade de processamento lógico, visão computacional de alta fidelidade para plantas e análise em tempo real com conhecimento atualizado.",
    ondeObterChave: "https://console.x.ai",
    iconeTipo: "grok",
  },
  {
    id: "openai-chatgpt",
    nome: "ChatGPT & o3-mini (OpenAI)",
    marcaCorporativa: "OpenAI LLC",
    categoria: "api_comercial",
    tipoProtocolo: "openai_compativel",
    endpointBase: "https://api.openai.com/v1",
    chaveConfigurada: true,
    chaveMascara: "sk-proj-••••••••••••••••-XX",
    politicaDados: "comercial_sem_treino",
    rotuloPolitica: "API Paga OpenAI Enterprise",
    modelosAtivos: ["gpt-4o", "gpt-4o-mini", "o3-mini", "o1"],
    latenciaMediaMs: 410,
    status: "conectado",
    custoPor1kTokens: "US$ 0,0025 in / US$ 0,010 out",
    limiteMensalCentavos: 150000,
    gastoAtualCentavos: 42100,
    guardrailsAplicados: ["Anonimização Prévia", "Sanitização de Prompt", "Audit Log Fuso Cuiabá"],
    descricaoTecnica:
      "Modelos consolidados com suporte a structured JSON outputs estritos, function calling e raciocínio com o3-mini para cálculos de BDI.",
    ondeObterChave: "https://platform.openai.com/api-keys",
    iconeTipo: "chatgpt",
  },
  {
    id: "deepseek-api",
    nome: "DeepSeek (V3 & R1 Reasoning)",
    marcaCorporativa: "DeepSeek AI",
    categoria: "api_comercial",
    tipoProtocolo: "openai_compativel",
    endpointBase: "https://api.deepseek.com/v1",
    chaveConfigurada: true,
    chaveMascara: "sk-deepseek-••••••••-88",
    politicaDados: "comercial_sem_treino",
    rotuloPolitica: "API Internacional Baixo Custo",
    modelosAtivos: ["deepseek-chat", "deepseek-reasoner"],
    latenciaMediaMs: 520,
    status: "conectado",
    custoPor1kTokens: "US$ 0,00014 in / US$ 0,00028 out (Extremamente Barato)",
    limiteMensalCentavos: 80000,
    gastoAtualCentavos: 9400,
    guardrailsAplicados: ["Anonimização Rigorosa LGPD", "Máscara de Dados Financeiros", "Fallback Resiliente"],
    descricaoTecnica:
      "Melhor custo-benefício global. O modelo DeepSeek-R1 oferece raciocínio passo a passo comparável a modelos 10x mais caros.",
    ondeObterChave: "https://platform.deepseek.com",
    iconeTipo: "deepseek",
  },
  {
    id: "vllm-cluster-local",
    nome: "Cluster vLLM / Servidor GPU Local (On-Premise Guimarães)",
    marcaCorporativa: "Infraestrutura Aberta Local",
    categoria: "open_source_local",
    tipoProtocolo: "openai_compativel",
    endpointBase: "http://192.168.1.180:8000/v1",
    chaveConfigurada: true,
    chaveMascara: "Bearer local-vllm-token-interno",
    politicaDados: "on_premise_local",
    rotuloPolitica: "100% On-Premise (Nenhum dado sai da empresa)",
    modelosAtivos: [
      "deepseek-ai/DeepSeek-R1",
      "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
      "meta-llama/Llama-3.3-70B-Instruct",
      "Qwen/Qwen2.5-72B-Instruct",
      "Qwen/Qwen2.5-Coder-32B-Instruct",
      "mistralai/Mistral-Large-Instruct-2407",
      "microsoft/Phi-4-14B",
      "google/gemma-2-27b-it",
      "Qwen/Qwen2-VL-72B-Instruct",
      "meta-llama/Llama-3.2-3B-Instruct",
    ],
    latenciaMediaMs: 85,
    status: "conectado",
    custoPor1kTokens: "R$ 0,00 (Zero Custo por Token - Hardware Próprio)",
    limiteMensalCentavos: 0,
    gastoAtualCentavos: 0,
    guardrailsAplicados: ["Isolamento Físico de Rede", "Conformidade Total LGPD Art. 7", "Rastreabilidade Local"],
    descricaoTecnica:
      "Cluster dedicado rodando vLLM com PagedAttention em Tangará da Serra. Ideal para processar orçamentos sigilosos e relatórios de diário de obras.",
    ondeObterChave: "Servidor Interno da TI Guimarães",
    iconeTipo: "vllm",
  },
  {
    id: "ollama-edge",
    nome: "Ollama Local Edge (Estações & Servidores de Obra)",
    marcaCorporativa: "Ollama Community",
    categoria: "open_source_local",
    tipoProtocolo: "ollama_rest",
    endpointBase: "http://localhost:11434/v1",
    chaveConfigurada: true,
    chaveMascara: "Sem chave (Autenticação por IP de Rede Local)",
    politicaDados: "on_premise_local",
    rotuloPolitica: "On-Premise Gratuito & Offline",
    modelosAtivos: [
      "deepseek-r1:32b",
      "llama3.3:70b",
      "qwen2.5:72b",
      "qwen2.5-coder:32b",
      "mistral-large:123b",
      "phi4:14b",
      "gemma2:27b",
      "qwen2-vl:7b",
      "llama3.2:3b",
    ],
    latenciaMediaMs: 140,
    status: "conectado",
    custoPor1kTokens: "R$ 0,00 (Gratuito Local)",
    limiteMensalCentavos: 0,
    gastoAtualCentavos: 0,
    guardrailsAplicados: ["Operação Offline", "Zero Vazamento de Dados", "Criptografia em Repouso"],
    descricaoTecnica:
      "Roda diretamente nas máquinas da engenharia e escritório sem depender de internet externa. Permite trabalhar mesmo em quedas de link na região.",
    ondeObterChave: "https://ollama.com",
    iconeTipo: "ollama",
  },
  {
    id: "groq-lpu",
    nome: "Groq LPU Inference (Inferência Ultra-Rápida de Modelos Abertos)",
    marcaCorporativa: "Groq Inc.",
    categoria: "open_source_cloud",
    tipoProtocolo: "openai_compativel",
    endpointBase: "https://api.groq.com/openai/v1",
    chaveConfigurada: true,
    chaveMascara: "gsk_••••••••••••••••-99",
    politicaDados: "comercial_sem_treino",
    rotuloPolitica: "Nuvem de Alta Performance (Chips LPU)",
    modelosAtivos: ["llama-3.3-70b-versatile", "deepseek-r1-distill-llama-70b", "mixtral-8x7b-32768"],
    latenciaMediaMs: 45,
    status: "conectado",
    custoPor1kTokens: "US$ 0,00059 in / US$ 0,00079 out (Alta Velocidade)",
    limiteMensalCentavos: 60000,
    gastoAtualCentavos: 12100,
    guardrailsAplicados: ["Anonimização Prévia", "Timeout Máximo 3s", "Audit Log"],
    descricaoTecnica:
      "Chips proprietários LPU gerando mais de 300 tokens por segundo para Llama 3.3 70B e DeepSeek R1 Distill. Resposta instantânea no atendimento ao cliente.",
    ondeObterChave: "https://console.groq.com",
    iconeTipo: "groq",
  },
  {
    id: "together-ai",
    nome: "Together AI (Hub Gerenciado de Modelos Open Source)",
    marcaCorporativa: "Together Computer",
    categoria: "open_source_cloud",
    tipoProtocolo: "openai_compativel",
    endpointBase: "https://api.together.xyz/v1",
    chaveConfigurada: true,
    chaveMascara: "tog-••••••••••••••••-11",
    politicaDados: "comercial_sem_treino",
    rotuloPolitica: "Open Source Gerenciado Enterprise",
    modelosAtivos: ["meta-llama/Llama-3.3-70B-Instruct-Turbo", "deepseek-ai/DeepSeek-R1", "Qwen/Qwen2.5-72B-Instruct"],
    latenciaMediaMs: 290,
    status: "conectado",
    custoPor1kTokens: "US$ 0,0008 in / US$ 0,0008 out",
    limiteMensalCentavos: 90000,
    gastoAtualCentavos: 15300,
    guardrailsAplicados: ["Anonimização de PII", "Máscara de Segredo Comercial", "Fallback Automático"],
    descricaoTecnica:
      "Permite rodar os maiores modelos abertos mundiais (DeepSeek R1 full 671B e Llama 3.3 70B) sem custo de aquisição de servidores de R$ 200 mil.",
    ondeObterChave: "https://api.together.ai",
    iconeTipo: "together",
  },
  {
    id: "sglang-runtime",
    nome: "Cluster SGLang RadixAttention (VPC Privada Tangará)",
    marcaCorporativa: "SGLang LMSYS",
    categoria: "runtime_cluster",
    tipoProtocolo: "sglang_rest",
    endpointBase: "https://ia-sglang.guimaraes.kytto.com.br/v1",
    chaveConfigurada: true,
    chaveMascara: "sgl-vpc-radix-****-sec",
    politicaDados: "on_premise_local",
    rotuloPolitica: "Sofrerá Cache de Prefixos Local sem Vazamento",
    modelosAtivos: ["DeepSeek-V3", "DeepSeek-R1", "Qwen 2.5 72B", "Llama 3.3 70B"],
    latenciaMediaMs: 38,
    status: "conectado",
    custoPor1kTokens: "R$ 0,00 (VPC Local)",
    limiteMensalCentavos: 0,
    gastoAtualCentavos: 0,
    guardrailsAplicados: ["guard-lgpd-pii", "guard-segredo-obra", "guard-audit-cuiaba"],
    descricaoTecnica:
      "Runtime de altíssimo rendimento com RadixAttention para reuso de memória KV-Cache em contratos repetitivos, memoriais descritivos e tabelas SINAPI com latência de 38ms.",
    ondeObterChave: "Console VPC Tangará da Serra (Interno)",
    iconeTipo: "sglang",
  },
  {
    id: "mcp-gateway",
    nome: "Model Context Protocol Gateway (MCP v1.2)",
    marcaCorporativa: "Kytto MCP Gateway",
    categoria: "protocolo_mcp",
    tipoProtocolo: "mcp_jsonrpc",
    endpointBase: "https://ia-mcp.guimaraes.kytto.com.br/v1/mcp",
    chaveConfigurada: true,
    chaveMascara: "mcp-jwt-guimaraes-****-sec",
    politicaDados: "on_premise_local",
    rotuloPolitica: "Barramento Seguro de Ferramentas e ERP",
    modelosAtivos: ["Universal MCP Tools", "ERP Sincronizador", "Medição Canteiro"],
    latenciaMediaMs: 15,
    status: "conectado",
    custoPor1kTokens: "R$ 0,00 (Barramento Interno)",
    limiteMensalCentavos: 0,
    gastoAtualCentavos: 0,
    guardrailsAplicados: ["guard-lgpd-pii", "guard-segredo-obra", "guard-prompt-injection", "guard-audit-cuiaba"],
    descricaoTecnica:
      "Barramento padronizado Model Context Protocol para invocação segura de ferramentas pelo KyttoIA: consulta ao ERP, leitura de medições, emissão de RDO e disparo de eventos.",
    ondeObterChave: "Administração de Integrações KyttoIA",
    iconeTipo: "mcp",
  },
];

export const MODELOS_OPEN_SOURCE_PESQUISADOS: ModeloOpenSourcePesquisado[] = [
  {
    id: "deepseek-r1-671b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM On-Premise / Together",
    idModeloEndpoint: "deepseek-ai/DeepSeek-R1",
    latenciaEstimadaMs: 240,
    nome: "DeepSeek-R1 (Full 671B MoE / 37B Ativos)",
    desenvolvedor: "DeepSeek AI",
    familia: "reasoning",
    rotuloFamilia: "🧠 Raciocínio Profundo & Auditoria Técnica",
    tamanhoParametros: "671B MoE (37B ativos por token)",
    licenca: "MIT (Totalmente Aberto para Uso Comercial)",
    contextoTokens: "128k tokens (~350 páginas de memorial descritivo)",
    vramMinimaRecomendada: "16x 80GB (Cloud/Together) ou quantizado 8-bit em cluster",
    hardwareIdeal: "Cloud Gerenciada (Together/DeepSeek/Groq) ou Cluster On-Premise",
    pontosFortes: [
      "Empatado ou superior ao OpenAI o1 em benchmark de raciocínio lógico e matemática",
      "Pensamento explícito em cadeia (<think> ... </think>) permitindo auditar o cálculo passo a passo",
      "Licença MIT sem royalties ou restrições comerciais",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Auditoria minuciosa de listas de materiais (BOM), detecção de divergências orçamentárias no SINAPI e conferência de regras fiscais do DIFAL/SEFAZ-MT.",
    runtimesCompativeis: ["vLLM", "TGI (HuggingFace)", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "MATH-500: 97.3% · AIME 2024: 79.8% · Codeforces: 96.3%",
  },
  {
    id: "deepseek-r1-distill-qwen-32b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM Local (GPU 24GB)",
    idModeloEndpoint: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
    latenciaEstimadaMs: 85,
    nome: "DeepSeek-R1-Distill-Qwen-32B",
    desenvolvedor: "DeepSeek AI / Alibaba",
    familia: "reasoning",
    rotuloFamilia: "🧠 Raciocínio Compacto para Servidor Próprio",
    tamanhoParametros: "32B parâmetros densos",
    licenca: "Apache 2.0 (Uso Comercial Livre)",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "24GB a 32GB VRAM (Roda em 1x RTX 4090 ou 1x A5000)",
    hardwareIdeal: "1x GPU RTX 4090 24GB ou Cloud Run com GPU",
    pontosFortes: [
      "90% da capacidade do DeepSeek-R1 completo cabendo em uma única GPU comercial",
      "Raciocínio lógico refinado para regras de engenharia e cronogramas CPM",
      "Custo de hardware acessível para manter no escritório de Tangará da Serra",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Motor local prioritário para validação de compras, cálculo de perdas de concreto e conferência de medições de subempreiteiros.",
    runtimesCompativeis: ["vLLM", "Ollama", "llama.cpp", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "AIME: 72.6% · MATH-500: 94.3% · Supera GPT-4o em raciocínio analítico",
  },
  {
    id: "llama-3-3-70b-instruct",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / Groq LPU",
    idModeloEndpoint: "meta-llama/Llama-3.3-70B-Instruct",
    latenciaEstimadaMs: 45,
    nome: "Llama 3.3 70B Instruct",
    desenvolvedor: "Meta AI",
    familia: "geral_grande",
    rotuloFamilia: "🏛️ Modelo Corporativo de Alta Capacidade Geral",
    tamanhoParametros: "70.6B parâmetros",
    licenca: "Llama 3.3 Community License (Livre até 700M usuários)",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "40GB a 48GB VRAM (2x RTX 3090/4090 ou 1x A6000)",
    hardwareIdeal: "2x GPUs de 24GB ou instância Cloud com 1x H100/A100",
    pontosFortes: [
      "Desempenho equivalente ao Llama 3.1 405B com 1/5 do consumo computacional",
      "Excelente em português do Brasil e compreensão de vocabulário da construção civil",
      "Altíssima aderência a JSON Schema estruturado e roteamento de APIs",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Geração de relatórios executivos para proprietários, atendimento WhatsApp KyttoIA, redação de contratos de compra e venda de lotes.",
    runtimesCompativeis: ["vLLM", "Ollama", "TGI (HuggingFace)", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "MMLU: 88.6% · Arena Elo: 1310 · SOTA global entre modelos open source gerais",
  },
  {
    id: "qwen-2-5-72b-instruct",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM On-Premise",
    idModeloEndpoint: "Qwen/Qwen2.5-72B-Instruct",
    latenciaEstimadaMs: 110,
    nome: "Qwen 2.5 72B Instruct",
    desenvolvedor: "Alibaba Cloud",
    familia: "geral_grande",
    rotuloFamilia: "🏛️ Excelência Multilíngue, Matemática e Código",
    tamanhoParametros: "72.7B parâmetros",
    licenca: "Apache 2.0 (Comercial Aberto Total)",
    contextoTokens: "128k tokens (com suporte nativo a 8k tokens de saída)",
    vramMinimaRecomendada: "48GB VRAM (2x RTX 4090 ou 1x A100)",
    hardwareIdeal: "Servidor dedicado ou cluster vLLM corporativo",
    pontosFortes: [
      "Líder absoluto de benchmarks matemáticos e tabelas estruturadas entre modelos abertos",
      "Suporte impecável a saídas JSON rigorosas sem quebras de sintaxe",
      "Lida com planilhas de milhares de linhas e dados orçamentários complexos",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Conversão de memoriais descritivos e tabelas de quantitativos em Curva ABC, cruzamento de índices CUB-MT e SINAPI.",
    runtimesCompativeis: ["vLLM", "Ollama", "TGI (HuggingFace)", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "MMLU: 86.1% · MATH: 83.1% · HumanEval: 86.4%",
  },
  {
    id: "qwen-2-5-coder-32b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM Local / Ollama",
    idModeloEndpoint: "Qwen/Qwen2.5-Coder-32B-Instruct",
    latenciaEstimadaMs: 70,
    nome: "Qwen 2.5 Coder 32B Instruct",
    desenvolvedor: "Alibaba Cloud",
    familia: "codigo_estruturado",
    rotuloFamilia: "⚙️ Geração Estruturada de Schemas & Automações TI",
    tamanhoParametros: "32.5B parâmetros",
    licenca: "Apache 2.0",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "20GB a 24GB VRAM (1x RTX 3090/4090)",
    hardwareIdeal: "1x GPU comercial de 24GB no servidor da TI",
    pontosFortes: [
      "Especialista em pipelines de código, schemas tRPC, transformações SQL e webhooks",
      "Zero alucinação em estruturas tipadas TypeScript e validações Zod",
      "Compacto o suficiente para rodar com alta taxa de tokens/segundo",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Automação de integrações entre o sistema Nossa Gente e Ultra, sincronização de eventos EDA e scripts de importação de XML da SEFAZ.",
    runtimesCompativeis: ["vLLM", "Ollama", "llama.cpp", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "Equiparado ao Claude 3.5 Sonnet em tarefas de código estruturado e refatoração",
  },
  {
    id: "mistral-large-2-123b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / Together AI",
    idModeloEndpoint: "mistralai/Mistral-Large-Instruct-2407",
    latenciaEstimadaMs: 120,
    nome: "Mistral Large 2 (123B) & Mixtral 8x22B",
    desenvolvedor: "Mistral AI (Europa)",
    familia: "geral_grande",
    rotuloFamilia: "🛡️ Soberania de Dados & Governança Estrita",
    tamanhoParametros: "123B parâmetros (Mistral Large) / 176B MoE (39B ativos)",
    licenca: "Mistral Research License / Apache 2.0 (Mixtral 8x22B)",
    contextoTokens: "128k tokens / 64k tokens",
    vramMinimaRecomendada: "80GB VRAM ou Cloud Provedor",
    hardwareIdeal: "Cluster GPU dedicado ou API Mistral Europa",
    pontosFortes: [
      "Desenvolvido sob rígidas normas da GDPR européia com forte alinhamento regulatório",
      "Function calling nativo de precisão cirúrgica para sistemas ERP",
      "Excelente raciocínio lógico em finanças e contabilidade de custos",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Auditoria fiscal de notas fiscais de materiais, conformidade com a LGPD e conciliação bancária de recebíveis.",
    runtimesCompativeis: ["vLLM", "TGI (HuggingFace)", "Groq/Together"],
    prioridadeRecomendacao: "media",
    benchmarkDestaque: "MMLU: 84.0% · Superior em tarefas multilíngues corporativas e governança",
  },
  {
    id: "phi-4-14b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Ollama Local Edge / Estações de Obra",
    idModeloEndpoint: "microsoft/Phi-4-14B",
    latenciaEstimadaMs: 35,
    nome: "Phi-4 (14B High-Density)",
    desenvolvedor: "Microsoft Research",
    familia: "eficiente_local",
    rotuloFamilia: "⚡ Ultra-Eficiência Matemática em Pouca VRAM",
    tamanhoParametros: "14.7B parâmetros",
    licenca: "MIT (Comercial Total)",
    contextoTokens: "16k tokens",
    vramMinimaRecomendada: "10GB a 12GB VRAM (Roda em RTX 3060/4060 ou Mac M1/M2/M3)",
    hardwareIdeal: "Notebooks da engenharia, estações de trabalho de campo ou mini-PCs",
    pontosFortes: [
      "Treinado com dados sintéticos de alta qualidade ('textbooks are all you need')",
      "Raciocínio matemático desproporcionalmente alto para seu tamanho de 14B",
      "Pode rodar localmente sem internet no canteiro de obras",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Cálculos rápidos no canteiro: consumo de sacos de cimento, dosagem de traço de argamassa e estimativas rápidas de frete em Tangará.",
    runtimesCompativeis: ["vLLM", "Ollama", "llama.cpp"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "MATH: 80.4% · Supera modelos abertos de 70B lançados no início de 2024",
  },
  {
    id: "gemma-2-27b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM Local / Ollama",
    idModeloEndpoint: "google/gemma-2-27b-it",
    latenciaEstimadaMs: 65,
    nome: "Gemma 2 27B & 9B Instruct",
    desenvolvedor: "Google DeepMind",
    familia: "eficiente_local",
    rotuloFamilia: "⚡ Eficiência e Fluência Textual Google",
    tamanhoParametros: "27.2B e 9.2B parâmetros",
    licenca: "Gemma Open License (Comercial Permitido)",
    contextoTokens: "8k tokens",
    vramMinimaRecomendada: "16GB a 20GB VRAM (27B) / 8GB VRAM (9B)",
    hardwareIdeal: "1x GPU intermediária ou servidor padrão",
    pontosFortes: [
      "Arquitetura com alternância de Sliding Window e Global Attention",
      "Gera textos fluidos, claros e de fácil leitura para o cliente final",
      "Versão 9B roda até em placas de vídeo modestas com quantização 4-bit",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Geração de mensagens personalizadas no WhatsApp para proprietários de lotes e atualizações de status de obra semanais.",
    runtimesCompativeis: ["vLLM", "Ollama", "llama.cpp", "Groq/Together"],
    prioridadeRecomendacao: "media",
    benchmarkDestaque: "Gemma 2 27B compete diretamente com o Llama 3 70B em fluência e redação",
  },
  {
    id: "qwen-2-vl-72b-vision",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM GPU Dedicado (Visão)",
    idModeloEndpoint: "Qwen/Qwen2-VL-72B-Instruct",
    latenciaEstimadaMs: 150,
    nome: "Qwen2-VL 72B & 7B (Visão Multimodal Aberta)",
    desenvolvedor: "Alibaba Cloud",
    familia: "multimodal_visao",
    rotuloFamilia: "👁️ Visão Computacional para Plantas, Pranchas & Canteiro",
    tamanhoParametros: "72B e 7B parâmetros multimodais",
    licenca: "Apache 2.0",
    contextoTokens: "128k tokens com resolução dinâmica de imagem",
    vramMinimaRecomendada: "48GB VRAM (72B) / 8GB VRAM (7B)",
    hardwareIdeal: "Instância Cloud com GPU ou servidor dedicado",
    pontosFortes: [
      "Resolução dinâmica sem redimensionar ou distorcer pranchas de engenharia",
      "Leitura de carimbos técnicos, notas de rodapé, cotas e símbolos elétricos/hidráulicos",
      "Detecção de objetos e pessoas em fotos de canteiro de obras",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Leitura automatizada de pranchas PDF/DWG na KyttoIA, conferência de fotos do Diário de Obra (RDO) e inspeção de EPIs de colaboradores.",
    runtimesCompativeis: ["vLLM", "Ollama", "TGI (HuggingFace)"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "Melhor modelo de visão aberto do mundo, batendo GPT-4V em OCR de documentos complexos",
  },
  {
    id: "llama-3-2-3b-1b-light",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Ollama Edge (Offline nos Tablets)",
    idModeloEndpoint: "meta-llama/Llama-3.2-3B-Instruct",
    latenciaEstimadaMs: 20,
    nome: "Llama 3.2 3B & 1B (Ultra-Leve / Edge)",
    desenvolvedor: "Meta AI",
    familia: "eficiente_local",
    rotuloFamilia: "📱 Ultra-Leve para Tablets de Canteiro e Operação Offline",
    tamanhoParametros: "3.2B e 1.2B parâmetros",
    licenca: "Llama 3.2 Community License",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "2GB a 4GB RAM (Roda em CPU pura, tablets e celulares)",
    hardwareIdeal: "Tablets Android/iPad dos mestres de obra e notebooks de campo",
    pontosFortes: [
      "Funciona em dispositivos portáteis sem conexão com a internet",
      "Triagem ultra-rápida de textos, classificação de despesas e sugestão de termos",
      "Consumo de bateria e processamento mínimo",
    ],
    aplicacaoNoSistemaGuimaraes:
      "App de campo para registro de ocorrências de obras, anotação de insumos recebidos pelo almoxarife sem sinal 4G/5G.",
    runtimesCompativeis: ["Ollama", "llama.cpp"],
    prioridadeRecomendacao: "media",
    benchmarkDestaque: "Capacidade surpreendente para modelos sub-3B, superando modelos antigos de 7B",
  },
  {
    id: "deepseek-v3-671b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / SGLang On-Premise",
    idModeloEndpoint: "deepseek-ai/DeepSeek-V3",
    latenciaEstimadaMs: 110,
    nome: "DeepSeek-V3 (Full 671B MoE / 37B Ativos)",
    desenvolvedor: "DeepSeek AI",
    familia: "geral_grande",
    rotuloFamilia: "⚡ Produção Geral de Altíssima Escala & MLA",
    tamanhoParametros: "671B MoE (37B ativos)",
    licenca: "MIT (Totalmente Aberto para Uso Comercial)",
    contextoTokens: "128k tokens (~350 páginas)",
    vramMinimaRecomendada: "16x 80GB ou cluster quantizado FP8",
    hardwareIdeal: "Cluster vLLM / SGLang On-Premise ou Together AI",
    pontosFortes: [
      "Arquitetura Multi-head Latent Attention (MLA) com altíssimo throughput de tokens",
      "Desempenho equivalente ou superior ao Claude 3.5 Sonnet e GPT-4o em tarefas gerais",
      "Custo de inferência até 90% menor que modelos proprietários fechados",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Motor corporativo geral para redação de correspondências institucionais, atas de diretoria e síntese de relatórios operacionais consolidados.",
    runtimesCompativeis: ["vLLM", "SGLang", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "MMLU: 88.5% · GPQA: 59.1% · MATH: 90.2%",
  },
  {
    id: "qwq-32b-preview",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM Local (GPU 24GB)",
    idModeloEndpoint: "Qwen/QwQ-32B-Preview",
    latenciaEstimadaMs: 175,
    nome: "QwQ-32B Preview (Raciocínio Matemático Puro)",
    desenvolvedor: "Alibaba Cloud",
    familia: "reasoning",
    rotuloFamilia: "🧠 Raciocínio Formal & Matemática Estrutural",
    tamanhoParametros: "32.5B parâmetros densos",
    licenca: "Apache 2.0 (Uso Comercial Livre)",
    contextoTokens: "32k tokens",
    vramMinimaRecomendada: "24GB VRAM (1x RTX 4090)",
    hardwareIdeal: "1x GPU RTX 4090 24GB On-Premise Tangará",
    pontosFortes: [
      "Especialização extrema em raciocínio analítico e verificação lógica formal",
      "Capacidade analítica equivalente ao OpenAI o1-preview em cálculo estrutural",
      "Execução em servidor próprio com 100% de soberania e sem custo por token",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Verificação de memória de cálculo estrutural de lajes e vigas, dimensionamento de fôrmas e auditoria de índices de BDI da construtora.",
    runtimesCompativeis: ["vLLM", "Ollama", "SGLang", "llama.cpp"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "AIME: 79.5% · MATH-500: 90.6% · Codeforces: 1800+",
  },
  {
    id: "nemotron-70b-instruct",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / Groq LPU",
    idModeloEndpoint: "nvidia/Llama-3.1-Nemotron-70B-Instruct",
    latenciaEstimadaMs: 125,
    nome: "NVIDIA Llama-3.1-Nemotron-70B-Instruct",
    desenvolvedor: "NVIDIA AI",
    familia: "geral_grande",
    rotuloFamilia: "🛡️ Qualidade Máxima PBQP-H & Alinhamento RLHF",
    tamanhoParametros: "70.6B parâmetros",
    licenca: "Llama 3.1 Community License + NVIDIA Open Weights",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "48GB VRAM (2x RTX 4090 ou 1x A6000)",
    hardwareIdeal: "Cluster vLLM Local ou Groq LPU",
    pontosFortes: [
      "Treinado pela NVIDIA com pipeline RLHF avançado liderando o benchmark Arena Hard",
      "Altíssima fidelidade ao seguimento de instruções complexas e normas técnicas",
      "Zero alucinação em procedimentos regulatórios e auditoria documental",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Auditoria do Sistema de Gestão da Qualidade (SGQ), conformidade PBQP-H Nível A, normas ABNT NBR e Procedimentos Operacionais Padrão (POPs).",
    runtimesCompativeis: ["vLLM", "SGLang", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "Arena Hard: 85.0 · AlpacaEval 2: 57.6% · Liderança RLHF NVIDIA",
  },
  {
    id: "deepseek-coder-v2",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / Together Dedicated",
    idModeloEndpoint: "deepseek-ai/DeepSeek-Coder-V2-Instruct",
    latenciaEstimadaMs: 92,
    nome: "DeepSeek Coder V2 (236B MoE / 21B Ativos)",
    desenvolvedor: "DeepSeek AI",
    familia: "codigo_estruturado",
    rotuloFamilia: "💻 Engenharia de Software Avançada & Schemas",
    tamanhoParametros: "236B MoE (21B ativados por token)",
    licenca: "MIT (Totalmente Aberto)",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "4x 80GB ou quantizado 8-bit em cluster",
    hardwareIdeal: "Cluster vLLM Local ou Together AI",
    pontosFortes: [
      "Suporte a 338 linguagens de programação, incluindo TypeScript, Python e SQL",
      "Nivelado ao GPT-4o e Claude 3.5 Sonnet em geração de código com 90.2% HumanEval",
      "Arquitetura MoE altamente eficiente com latência de resposta inferior a 100ms",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Refatoração de pipelines de integração de TI, migrações de bancos de dados PostgreSQL/SQLite e geração de contratos JSON de mensageria.",
    runtimesCompativeis: ["vLLM", "SGLang", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "HumanEval: 90.2% · MBPP: 76.2% · Aider Coding Leaderboard",
  },
  {
    id: "pixtral-large-124b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / Groq LPU",
    idModeloEndpoint: "mistralai/Pixtral-Large-Instruct",
    latenciaEstimadaMs: 185,
    nome: "Pixtral Large (124B Multimodal Visão & Perícia)",
    desenvolvedor: "Mistral AI",
    familia: "multimodal_visao",
    rotuloFamilia: "🔍 Visão Pericial sem Redimensionamento Destrutivo",
    tamanhoParametros: "124B Multimodal",
    licenca: "Mistral Research License / Open Weights",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "4x 80GB ou Groq LPU Dedicated",
    hardwareIdeal: "Groq LPU Engine ou vLLM Cluster com suporte multimodal",
    pontosFortes: [
      "Processa imagens em sua resolução nativa sem divisão ou distorção de proporção",
      "Excepcional em diagramas técnicos, pranchas complexas de fundação e carimbos",
      "Suporte nativo a múltiplos documentos PDF e fotos em alta definição simultâneas",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Perícia visual de fotos de canteiro, detecção de trincas e fissuras em estruturas de concreto e validação de pranchas de instalações elétricas e hidrossanitárias.",
    runtimesCompativeis: ["vLLM", "Groq/Together"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "DocVQA: 93.8% · ChartQA: 84.1% · MathVista: 69.4%",
  },
  {
    id: "bge-m3-multilingual",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / TEI On-Premise",
    idModeloEndpoint: "BAAI/bge-m3",
    latenciaEstimadaMs: 24,
    nome: "BAAI BGE-M3 (Embeddings Multilíngues & RAG)",
    desenvolvedor: "BAAI (Beijing Academy of AI)",
    familia: "embeddings_rag",
    rotuloFamilia: "📚 Embeddings Densos, Esparsos & Multi-Vetoriais",
    tamanhoParametros: "567M Parâmetros (Ultra-Eficiente)",
    licenca: "MIT (Totalmente Aberto)",
    contextoTokens: "8192 tokens",
    vramMinimaRecomendada: "4GB a 8GB VRAM (Roda em qualquer GPU ou CPU)",
    hardwareIdeal: "Servidor Tangará Local com Text Embeddings Inference (TEI)",
    pontosFortes: [
      "SOTA mundial em representação vetorial densa, esparsa (BM25 neural) e ColBERT",
      "Suporte a mais de 100 idiomas com especial calibragem para língua portuguesa",
      "Janela de 8192 tokens permitindo indexar seções inteiras de contratos sem fragmentação",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Motor central de recuperação semântica (RAG) do acervo técnico da construtora: normas ABNT NBR, memoriais descritivos e leis municipais de Tangará da Serra.",
    runtimesCompativeis: ["vLLM", "Ollama", "TGI (HuggingFace)"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "MTEB Multilingual: 64.11 · Liderança Absoluta em RAG Híbrido",
  },
  {
    id: "whisper-large-v3-turbo",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Servidor GPU Local / Faster-Whisper",
    idModeloEndpoint: "openai/whisper-large-v3-turbo",
    latenciaEstimadaMs: 88,
    nome: "OpenAI Whisper Large V3 Turbo (Speech-to-Text)",
    desenvolvedor: "OpenAI Open Weights",
    familia: "audio_transcricao",
    rotuloFamilia: "🎙️ Transcrição Instantânea & Diário de Obra por Voz",
    tamanhoParametros: "809M Parâmetros",
    licenca: "MIT (Totalmente Aberto para Uso Comercial)",
    contextoTokens: "448 tokens / streaming contínuo",
    vramMinimaRecomendada: "4GB VRAM (Roda com altíssima velocidade em GPU local)",
    hardwareIdeal: "Servidor Tangará Local com Faster-Whisper / vLLM Speech",
    pontosFortes: [
      "8x mais veloz que o Whisper Large v3 original com perda desprezível de precisão",
      "Taxa de erro por palavra (WER) inferior a 4.8% em português do Brasil",
      "Robusto a ruídos de fundo típicos de canteiro de obras (betoneiras, serras e vento)",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Transcrição em tempo real de mensagens de voz de mestres de obras via WhatsApp WAHA, ditados de relatórios diários de obra (RDO) e atas de reuniões presenciais.",
    runtimesCompativeis: ["vLLM", "Ollama", "llama.cpp"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "WER pt-BR: 4.8% · 8x Speedup · Robustez a Ruído de Obra",
  },
  {
    id: "bge-reranker-v2-m3",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM / TEI Local",
    idModeloEndpoint: "BAAI/bge-reranker-v2-m3",
    latenciaEstimadaMs: 28,
    nome: "BGE-Reranker-v2-m3 (Two-Stage RAG)",
    desenvolvedor: "BAAI (Beijing Academy)",
    familia: "embeddings_rag",
    rotuloFamilia: "🎯 Reclassificação Fina Semântica (Two-Stage RAG)",
    tamanhoParametros: "568M Cross-Encoder",
    licenca: "MIT (Totalmente Aberto para Uso Comercial)",
    contextoTokens: "8192 tokens",
    vramMinimaRecomendada: "4GB VRAM",
    hardwareIdeal: "Cluster vLLM Local ou Text Embeddings Inference (TEI)",
    pontosFortes: [
      "Reclassificador semântico cross-encoder SOTA mundial para RAG de dois estágios",
      "Supera Cohere Rerank v3 em recuperação de cláusulas contratuais e normas ABNT",
      "Janela de 8192 tokens com pontuação direta de relevância entre query e parágrafo",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Garante assertividade de 99% na busca de memoriais descritivos, leis municipais de Tangará da Serra e especificações de acabamento da construtora.",
    runtimesCompativeis: ["vLLM", "Ollama", "TGI (HuggingFace)"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "MTEB Reranking SOTA · Supera Cohere Rerank v3",
  },
  {
    id: "minicpm-v-2-6",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "SGLang Cluster Local (GPU 16GB)",
    idModeloEndpoint: "openbmb/MiniCPM-V-2_6",
    latenciaEstimadaMs: 95,
    nome: "MiniCPM-V 2.6 (Edge Multimodal & OCR SOTA)",
    desenvolvedor: "OpenBMB / Tsinghua",
    familia: "multimodal_visao",
    rotuloFamilia: "👁️ OCR Cirúrgico de Documentos & Pranchas Densas",
    tamanhoParametros: "8B Parâmetros Densos",
    licenca: "Apache 2.0 (Uso Comercial Livre)",
    contextoTokens: "32k tokens",
    vramMinimaRecomendada: "8GB a 16GB VRAM (Roda em RTX 3060/4090 ou On-Device)",
    hardwareIdeal: "Servidor Tangará GPU ou iPad/Tablet de Campo",
    pontosFortes: [
      "Líder mundial em OCR denso e reconstrução de tabelas de engenharia (OCRBench: 852)",
      "Supera GPT-4o e Claude 3.5 Sonnet na extração de texto de fotos em alta resolução",
      "Capacidade de processar fotos panorâmicas de canteiro e pranchas sem distorção",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Leitura automatizada de laudos de rompimento de concreto, alvarás de construção, notas de entrega e tabelas de armaduras CA-50.",
    runtimesCompativeis: ["vLLM", "Ollama", "SGLang", "llama.cpp"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "OCRBench: 852 · Supera GPT-4o em tabelas densas",
  },
  {
    id: "docling-parser-ibm",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Microserviço Fastify Docker KyttoIA",
    idModeloEndpoint: "ds4sd/docling",
    latenciaEstimadaMs: 135,
    nome: "Docling Parser (IBM Open Source Engine)",
    desenvolvedor: "IBM Research / DS4SD",
    familia: "codigo_estruturado",
    rotuloFamilia: "📑 Extração Estruturada de Documentos Complexos (Docling)",
    tamanhoParametros: "DocLayNet + TableFormer OCR",
    licenca: "MIT (Totalmente Aberto para Uso Comercial)",
    contextoTokens: "65k tokens",
    vramMinimaRecomendada: "CPU Multicore ou 4GB VRAM",
    hardwareIdeal: "Container Docker KyttoIA Backend",
    pontosFortes: [
      "Motor especializado em entender a hierarquia e o layout de documentos técnicos complexos",
      "Reconstrói tabelas de armaduras, fórmulas e colunas com formatação Markdown/JSON nativa",
      "Sem alucinações: extração direta baseada em visão computacional e OCR estrutural",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Conversão integral de memoriais descritivos em PDF e plantas de prefeitura em dados estruturados para orçamentos na Curva ABC.",
    runtimesCompativeis: ["vLLM", "MCP Gateway"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "DocLayNet Leaderboard · SOTA em Parsing Documental",
  },
  {
    id: "qwen-2-5-audio-7b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster SGLang Audio / vLLM",
    idModeloEndpoint: "Qwen/Qwen2.5-Audio-7B",
    latenciaEstimadaMs: 82,
    nome: "Qwen 2.5 Audio (Omni Voice & Canteiro)",
    desenvolvedor: "Alibaba Cloud",
    familia: "audio_transcricao",
    rotuloFamilia: "🎧 Compreensão de Áudio Omni & Ruídos de Obra",
    tamanhoParametros: "7B Parâmetros Audio-Nativo",
    licenca: "Apache 2.0 (Uso Comercial Livre)",
    contextoTokens: "32k tokens",
    vramMinimaRecomendada: "12GB a 16GB VRAM",
    hardwareIdeal: "Cluster SGLang GPU Tangará",
    pontosFortes: [
      "Modelo omni aberto capaz de escutar diretamente o áudio sem pipeline intermediário",
      "Identifica sons contextuais de maquinário pesado (betoneira, guindaste, serra)",
      "Capta entonações de urgência em relatos de campo e chamados de assistência técnica",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Compreensão de mensagens de voz com barulho intenso de canteiro e diagnóstico sonoro preliminar de funcionamento de bombas e betoneiras.",
    runtimesCompativeis: ["vLLM", "SGLang", "Ollama"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "AIR-Bench: 81.3 · Compreensão Acústica Avançada",
  },
  {
    id: "ibm-granite-3-0-8b",
    statusAtivacao: "ativo",
    dataAtivacao: "16/12/2026",
    runtimePadrao: "Cluster vLLM Local Tangará",
    idModeloEndpoint: "ibm-granite/granite-3.0-8b-instruct",
    latenciaEstimadaMs: 48,
    nome: "IBM Granite 3.0 8B Instruct (Enterprise Pure)",
    desenvolvedor: "IBM Research",
    familia: "geral_grande",
    rotuloFamilia: "🛡️ Governança Corporativa & Segurança Jurídica",
    tamanhoParametros: "8B Parâmetros Densos",
    licenca: "Apache 2.0 (100% Livre de Riscos de Propriedade Intelectual)",
    contextoTokens: "128k tokens",
    vramMinimaRecomendada: "8GB a 12GB VRAM",
    hardwareIdeal: "Servidor Tangará Edge ou vLLM Local",
    pontosFortes: [
      "Treinado exclusivamente sobre datasets corporativos auditados sem violação de copyright",
      "Ideal para compliance, minutas e auditorias internas com garantia legal",
      "Altíssima eficiência energética com execução veloz em hardware acessível",
    ],
    aplicacaoNoSistemaGuimaraes:
      "Auditorias internas de processos operacionais e geração de relatórios de governança para instituições financeiras e Caixa Econômica.",
    runtimesCompativeis: ["vLLM", "Ollama", "llama.cpp"],
    prioridadeRecomendacao: "alta",
    benchmarkDestaque: "Apache 2.0 Irrestrito · Pure Enterprise Compliance",
  },
];

export const GUARDRAILS_KYTTOIA: GuardrailRegraKytto[] = [
  {
    id: "guard-lgpd-pii",
    nome: "Anonimização Prévia de PII (LGPD Art. 33 / Art. 7)",
    categoria: "lgpd_privacidade",
    descricao:
      "Identifica e mascara automaticamente CPFs, RGs, telefones, e-mails e dados bancários de clientes antes de qualquer envio para APIs externas.",
    acaoAutomatica: "Substituição por tokens cifrados [CPF_ANON_XXXX] com reversão segura apenas no retorno interno.",
    status: "ativo_obrigatorio",
    evidenciaSeguranca: "Algoritmo regex de conformidade + validação contextual KyttoIA Guard",
  },
  {
    id: "guard-segredo-obra",
    nome: "Proteção de Margens, BDI e Segredos Industriais",
    categoria: "seguranca_firewall",
    descricao:
      "Bloqueia o envio de margens líquidas confidenciais da construtora, custos de aquisição de glebas e segredos de negociação para modelos gratuitos ou terceiros.",
    acaoAutomatica:
      "Redirecionamento forçado para o Cluster vLLM On-Premise interno ou ofuscação paramétrica percentual.",
    status: "ativo_obrigatorio",
    evidenciaSeguranca: "Classificador DLP (Data Loss Prevention) com barreira de saída",
  },
  {
    id: "guard-prompt-injection",
    nome: "Firewall Anti-Prompt Injection & Anti-Jailbreak",
    categoria: "seguranca_firewall",
    descricao:
      "Sanitiza entradas de usuários no WhatsApp e portais para neutralizar tentativas de injeção de prompt, override de sistema ou engenharia reversa.",
    acaoAutomatica:
      "Bloqueio da requisição maliciosa, registro do IP e rastro criptográfico com alerta para a administração de TI.",
    status: "ativo_obrigatorio",
    evidenciaSeguranca: "Heurística de detecção de injeção + validação estrita de tokens",
  },
  {
    id: "guard-fallback-resiliencia",
    nome: "Roteador Inteligente com Fallback em Cascata",
    categoria: "resiliencia_fallback",
    descricao:
      "Se a API externa prioritária (Claude/Manus/ChatGPT) sofrer timeout (> 4.500 ms) ou erro HTTP 5xx/429, a KyttoIA redireciona automaticamente para DeepSeek R1 ou Cluster vLLM Local.",
    acaoAutomatica:
      "Comutação transparente em menos de 200 ms sem qualquer interrupção na experiência do usuário final.",
    status: "ativo_obrigatorio",
    evidenciaSeguranca: "Circuito de disjuntor (Circuit Breaker) com health-check a cada 30 segundos",
  },
  {
    id: "guard-teto-orcamentario",
    nome: "Teto Orçamentário e Governança de Gastos por Provedor",
    categoria: "governanca_custos",
    descricao:
      "Controla os gastos de cada chave de API cadastrada. Ao atingir 85% do teto estipulado, gera notificação; aos 100%, comuta automaticamente para modelos abertos gratuitos.",
    acaoAutomatica: "Pausa preventiva de chamadas pagas e direcionamento para vLLM / Ollama local.",
    status: "ativo_obrigatorio",
    evidenciaSeguranca: "Contador de tokens e centavos de real faturados em tempo real",
  },
  {
    id: "guard-audit-cuiaba",
    nome: "Audit Trail Criptográfico SHA-256 (Fuso América/Cuiabá)",
    categoria: "lgpd_privacidade",
    descricao:
      "Cada requisição de IA gera um rastro imutável com hash criptográfico, timestamp oficial de Mato Grosso, modelo acionado, tokens consumidos e operador responsável.",
    acaoAutomatica: "Gravação imediata no registro de conformidade para auditoria externa.",
    status: "ativo_obrigatorio",
    evidenciaSeguranca: "Hash SHA-256 encadeado com chave de integridade do sistema",
  },
];

export interface ItemRoteamentoCognitivoKyttoIa {
  id: string;
  tarefa: string;
  categoria: string;
  modeloPrincipalId: string;
  modeloPrincipalNome: string;
  provedorPrincipal: string;
  modeloReservaId: string;
  modeloReservaNome: string;
  provedorReserva: string;
  justificativaEngenharia: string;
  benchmarkSota: string;
  latenciaEstimadaMs: number;
  economiaEstimadaPct: number;
  soberaniaLocal: boolean;
}

export const MATRIZ_ROTEAMENTO_KYTTOIA: ItemRoteamentoCognitivoKyttoIa[] = [
  {
    id: "rot-pbqph-nemotron",
    tarefa: "Auditoria de Qualidade PBQP-H & Normas Técnicas ABNT",
    categoria: "Qualidade & Conformidade Técnica",
    modeloPrincipalId: "nvidia/Llama-3.1-Nemotron-70B-Instruct",
    modeloPrincipalNome: "Nemotron 70B Instruct (NVIDIA AI)",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "meta-llama/Llama-3.3-70B-Instruct",
    modeloReservaNome: "Llama 3.3 70B Instruct",
    provedorReserva: "Groq LPU Engine",
    justificativaEngenharia:
      "Afinamento RLHF de alta fidelidade instrucional da NVIDIA, especialista em obediência estrita a procedimentos operacionais padrão (POPs), auditorias da qualidade PBQP-H nível A e normas ABNT NBR.",
    benchmarkSota: "Arena Hard: 85.0 · Máxima fidelidade normativa",
    latenciaEstimadaMs: 125,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-orcamentos-qwq",
    tarefa: "Raciocínio Estrutural, Momento Fletor & BDI Complexo",
    categoria: "Raciocínio Matemático Puro",
    modeloPrincipalId: "Qwen/QwQ-32B-Preview",
    modeloPrincipalNome: "QwQ 32B Reasoning (Alibaba)",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "microsoft/Phi-4-14B",
    modeloReservaNome: "Phi-4 14B Reasoning",
    provedorReserva: "Ollama Local Tangará",
    justificativaEngenharia:
      "Raciocínio matemático passo a passo de alta densidade para verificação de momentos fletores de armaduras e cálculo analítico de BDI sem dependência de serviços externos pagos.",
    benchmarkSota: "AIME: 79.5% · MATH: 90.6%",
    latenciaEstimadaMs: 175,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-rag-embeddings",
    tarefa: "Busca Semântica & Indexação RAG de Acervo Técnico",
    categoria: "Embeddings & Recuperação Vetorial",
    modeloPrincipalId: "BAAI/bge-m3",
    modeloPrincipalNome: "BGE-M3 Multilingual Embedding (BAAI)",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "Qwen/Qwen2.5-72B-Instruct",
    modeloReservaNome: "Qwen 2.5 Embedding",
    provedorReserva: "Together Dedicated",
    justificativaEngenharia:
      "SOTA mundial em representação vetorial híbrida (densa, esparsa e ColBERT) para recuperação ultrarrápida de trechos exatos de memoriais descritivos, leis municipais de Tangará e contratos da construtora.",
    benchmarkSota: "MTEB Multilingual: 64.11 · Suporte até 8192 tokens",
    latenciaEstimadaMs: 24,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-audio-whisper",
    tarefa: "Transcrição de Diário de Obra & Áudio WhatsApp",
    categoria: "Speech-to-Text & Diário por Voz",
    modeloPrincipalId: "openai/whisper-large-v3-turbo",
    modeloPrincipalNome: "Whisper Large V3 Turbo (Speech-to-Text)",
    provedorPrincipal: "Ollama Local Tangará",
    modeloReservaId: "openai/whisper-large-v3-turbo",
    modeloReservaNome: "Whisper Large V3 Cloud",
    provedorReserva: "Groq LPU Engine",
    justificativaEngenharia:
      "Transcrição em tempo real de mensagens de voz enviadas por mestres de obras e engenheiros via WhatsApp WAHA, convertendo relatos falados em registros formais de Diário de Obra.",
    benchmarkSota: "WER pt-BR: 4.8% · 8x mais rápido que Whisper v3 padrão",
    latenciaEstimadaMs: 88,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },

  {
    id: "rot-raciocinio-r1",
    tarefa: "Auditoria de Orçamentos, Curva ABC & Quantitativos",
    categoria: "Raciocínio Analítico Profundo",
    modeloPrincipalId: "deepseek-ai/DeepSeek-R1",
    modeloPrincipalNome: "DeepSeek-R1 (Full 671B MoE / 37B Ativos)",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
    modeloReservaNome: "DeepSeek-R1 Distill 32B (On-Premise)",
    provedorReserva: "Ollama Local Tangará",
    justificativaEngenharia:
      "SOTA global em raciocínio analítico puro (MATH-500: 97.3%, AIME: 79.8%) com cadeia de pensamento formal (<think>) para auditoria de aço CA-50, dosagem de concreto e Curva ABC sem custos externos.",
    benchmarkSota: "MATH-500: 97.3% · AIME: 79.8% · Codeforces: 96.3%",
    latenciaEstimadaMs: 260,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-codigo-qwen",
    tarefa: "Automação de TI, Migrações SQL & Schemas JSON",
    categoria: "Código Estruturado & TI",
    modeloPrincipalId: "Qwen/Qwen2.5-Coder-32B-Instruct",
    modeloPrincipalNome: "Qwen 2.5 Coder 32B Instruct",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "mistralai/Mistral-Large-Instruct-2407",
    modeloReservaNome: "Mistral Large 2 (123B)",
    provedorReserva: "Groq LPU Engine",
    justificativaEngenharia:
      "Liderança mundial em geração de código e schemas estruturados com 86.4% em HumanEval, perfeitamente aderente aos padrões de integrações EDA e migrações SQL da Guimarães.",
    benchmarkSota: "HumanEval: 86.4% · EvalPlus: 83.1%",
    latenciaEstimadaMs: 70,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-visao-qwen-vl",
    tarefa: "Leitura de Plantas DWG/PDF & OCR de Canteiro",
    categoria: "Visão Computacional & Multimodal",
    modeloPrincipalId: "Qwen/Qwen2-VL-72B-Instruct",
    modeloPrincipalNome: "Qwen2-VL 72B Instruct (Multimodal)",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "Qwen/Qwen2-VL-7B-Instruct",
    modeloReservaNome: "Qwen2-VL 7B (Edge Local)",
    provedorReserva: "Ollama Local Tangará",
    justificativaEngenharia:
      "Melhor modelo aberto do mundo em OCR espacial e visão de alta definição para leitura de cotas de plantas arquitetônicas, espessuras de alvenaria e inspeção de EPIs em fotos de RDO.",
    benchmarkSota: "DocVQA: 94.5% · MathVista: 68.2%",
    latenciaEstimadaMs: 150,
    economiaEstimadaPct: 95,
    soberaniaLocal: true,
  },
  {
    id: "rot-relatorios-llama",
    tarefa: "Relatórios para Proprietários & Minutas de Contratos",
    categoria: "Prosa Executiva & Contratos",
    modeloPrincipalId: "meta-llama/Llama-3.3-70B-Instruct",
    modeloPrincipalNome: "Llama 3.3 70B Instruct",
    provedorPrincipal: "Groq LPU Engine",
    modeloReservaId: "meta-llama/Llama-3.3-70B-Instruct",
    modeloReservaNome: "Llama 3.3 70B (Together Backup)",
    provedorReserva: "Together Dedicated",
    justificativaEngenharia:
      "Prosa executiva refinada em português do Brasil, 128k tokens de contexto e MMLU de 88.6%, ideal para relatórios transparentes de status de obra para compradores e minutas contratuais.",
    benchmarkSota: "MMLU: 88.6% · Arena Elo: 1310",
    latenciaEstimadaMs: 45,
    economiaEstimadaPct: 88,
    soberaniaLocal: false,
  },
  {
    id: "rot-memoriais-qwen72b",
    tarefa: "Memoriais Descritivos, Índices SINAPI & CUB-MT",
    categoria: "Extração Estruturada & Tabelas",
    modeloPrincipalId: "Qwen/Qwen2.5-72B-Instruct",
    modeloPrincipalNome: "Qwen 2.5 72B Instruct",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "deepseek-ai/DeepSeek-R1",
    modeloReservaNome: "DeepSeek-R1 (Full 671B MoE)",
    provedorReserva: "vLLM Cluster Local",
    justificativaEngenharia:
      "Janela de contexto nativa de 128k com suporte a até 8k tokens de saída estruturada, otimizada para cruzamento de tabelas densas do SINAPI Regional e padrão CUB-MT.",
    benchmarkSota: "MMLU: 86.1% · MATH: 83.1%",
    latenciaEstimadaMs: 110,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-fiscal-mistral",
    tarefa: "Auditoria Fiscal de DANFEs/XML & Conciliação",
    categoria: "Compliance & Fiscal",
    modeloPrincipalId: "mistralai/Mistral-Large-Instruct-2407",
    modeloPrincipalNome: "Mistral Large 2 (123B)",
    provedorPrincipal: "Together Dedicated",
    modeloReservaId: "meta-llama/Llama-3.3-70B-Instruct",
    modeloReservaNome: "Llama 3.3 70B Instruct",
    provedorReserva: "Groq LPU Engine",
    justificativaEngenharia:
      "Rigor documental em compliance corporativo europeu, conciliação de notas fiscais de materiais com pedidos de compra e conciliação bancária de fornecedores.",
    benchmarkSota: "MMLU: 84.0% · MT-Bench: 8.9",
    latenciaEstimadaMs: 120,
    economiaEstimadaPct: 82,
    soberaniaLocal: false,
  },
  {
    id: "rot-traco-phi4",
    tarefa: "Cálculo Rápido de Traço de Concreto & Argamassa",
    categoria: "Cálculos Rápidos de Canteiro",
    modeloPrincipalId: "microsoft/Phi-4-14B",
    modeloPrincipalNome: "Phi-4 (14B High-Density)",
    provedorPrincipal: "Ollama Local Tangará",
    modeloReservaId: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
    modeloReservaNome: "DeepSeek-R1 Distill 32B (Local)",
    provedorReserva: "Ollama Local Tangará",
    justificativaEngenharia:
      "Alta densidade matemática em apenas 10GB de VRAM (MATH: 80.4%), latência ultrabaixa de 35ms para cálculo imediato de sacos de cimento, areia e dosagem de aditivos no canteiro.",
    benchmarkSota: "MATH: 80.4% · GPQA: 56.1%",
    latenciaEstimadaMs: 35,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-zap-gemma",
    tarefa: "Atendimento WhatsApp WAHA & Notificações",
    categoria: "Conversacional Instantâneo",
    modeloPrincipalId: "google/gemma-2-27b-it",
    modeloPrincipalNome: "Gemma 2 27B Instruct",
    provedorPrincipal: "Groq LPU Engine",
    modeloReservaId: "meta-llama/Llama-3.3-70B-Instruct",
    modeloReservaNome: "Llama 3.3 70B Instruct",
    provedorReserva: "Groq LPU Engine",
    justificativaEngenharia:
      "Comunicação fluida e empática em português com latência instantânea (65ms) para atendimento WhatsApp WAHA aos clientes da imobiliária e compradores de lotes.",
    benchmarkSota: "LMSYS Arena Elo: 1210 · Latência 65ms",
    latenciaEstimadaMs: 65,
    economiaEstimadaPct: 92,
    soberaniaLocal: false,
  },
  {
    id: "rot-offline-edge",
    tarefa: "App de Campo em Tablet Offline sem Internet",
    categoria: "Edge & Dispositivos Móveis",
    modeloPrincipalId: "meta-llama/Llama-3.2-3B-Instruct",
    modeloPrincipalNome: "Llama 3.2 3B (Edge / Offline)",
    provedorPrincipal: "Proprio (Canteiro On-Premise)",
    modeloReservaId: "meta-llama/Llama-3.2-1B-Instruct",
    modeloReservaNome: "Llama 3.2 1B (Ultra-Leve)",
    provedorReserva: "Proprio (Canteiro On-Premise)",
    justificativaEngenharia:
      "Execução 100% offline em CPU e 2GB a 4GB RAM de tablets e celulares de engenheiros e mestres de obra sem sinal de internet no canteiro em Tangará da Serra.",
    benchmarkSota: "Edge Mobile Benchmark · 2GB RAM",
    latenciaEstimadaMs: 20,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-multiagente-geral",
    tarefa: "Orquestração Geral Multiagente & Pesquisa Extensa",
    categoria: "Planejamento Autônomo KyttoIA",
    modeloPrincipalId: "deepseek-ai/DeepSeek-R1",
    modeloPrincipalNome: "DeepSeek-R1 (Full 671B MoE / 37B Ativos)",
    provedorPrincipal: "vLLM Cluster Local",
    modeloReservaId: "meta-llama/Llama-3.3-70B-Instruct",
    modeloReservaNome: "Llama 3.3 70B Instruct",
    provedorReserva: "Groq LPU Engine",
    justificativaEngenharia:
      "Orquestração centralizada sob o motor KyttoIA com prioridade para a VPC local segura da construtora e fallback automático de alta disponibilidade.",
    benchmarkSota: "Consolidado KyttoIA Engine",
    latenciaEstimadaMs: 120,
    economiaEstimadaPct: 95,
    soberaniaLocal: true,
  },
  {
    id: "rot-reranker-bge",
    tarefa: "Reclassificação Fina Semântica (Two-Stage RAG)",
    categoria: "Embeddings & Recuperação Vetorial",
    modeloPrincipalId: "BAAI/bge-reranker-v2-m3",
    modeloPrincipalNome: "BGE-Reranker-v2-m3 (Two-Stage RAG)",
    provedorPrincipal: "vLLM Cluster Local (TEI)",
    modeloReservaId: "BAAI/bge-m3",
    modeloReservaNome: "BGE-M3 Multilingual Embedding",
    provedorReserva: "vLLM Cluster Local",
    justificativaEngenharia:
      "Reclassificação de alta precisão com modelo cross-encoder para garantir 100% de assertividade nos memoriais da ABNT e contratos de obras.",
    benchmarkSota: "MTEB Reranking SOTA · Supera Cohere Rerank v3",
    latenciaEstimadaMs: 28,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-ocr-minicpm",
    tarefa: "OCR de Alta Resolução em Pranchas & Laudos de Concreto",
    categoria: "Visão & OCR em Alta Resolução",
    modeloPrincipalId: "openbmb/MiniCPM-V-2_6",
    modeloPrincipalNome: "MiniCPM-V 2.6 (Edge Multimodal & OCR SOTA)",
    provedorPrincipal: "SGLang Cluster Local",
    modeloReservaId: "Qwen/Qwen2-VL-72B-Instruct",
    modeloReservaNome: "Qwen2-VL 72B Instruct",
    provedorReserva: "vLLM Cluster Local",
    justificativaEngenharia:
      "SOTA mundial em OCR denso e extração estruturada de tabelas de engenharia com consumo reduzido de GPU.",
    benchmarkSota: "OCRBench: 852 · Supera GPT-4o em tabelas densas",
    latenciaEstimadaMs: 95,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-docling-parser",
    tarefa: "Extração Estruturada de Documentos Complexos (Docling)",
    categoria: "Visão & OCR em Alta Resolução",
    modeloPrincipalId: "ds4sd/docling",
    modeloPrincipalNome: "Docling Parser (IBM Open Source Engine)",
    provedorPrincipal: "Microserviço Fastify Docker",
    modeloReservaId: "openbmb/MiniCPM-V-2_6",
    modeloReservaNome: "MiniCPM-V 2.6",
    provedorReserva: "SGLang Cluster Local",
    justificativaEngenharia:
      "Parser de código aberto líder em reconstrução de tabelas, layouts de engenharia e fórmulas matemáticas.",
    benchmarkSota: "DocLayNet Leaderboard · SOTA em Parsing",
    latenciaEstimadaMs: 135,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
  {
    id: "rot-audio-omni-qwen",
    tarefa: "Compreensão de Áudio Omni & Ruídos de Obra",
    categoria: "Áudio & Diário de Obras",
    modeloPrincipalId: "Qwen/Qwen2.5-Audio-7B",
    modeloPrincipalNome: "Qwen 2.5 Audio (Omni Voice & Canteiro)",
    provedorPrincipal: "Cluster SGLang Audio",
    modeloReservaId: "openai/whisper-large-v3-turbo",
    modeloReservaNome: "Whisper Large V3 Turbo",
    provedorReserva: "Ollama Local Tangará",
    justificativaEngenharia:
      "Identificação contextual de sons de canteiro de obras e diálogo acústico nativo sem necessidade de pipeline separado de STT.",
    benchmarkSota: "AIR-Bench: 81.3 · Reconhecimento Acústico",
    latenciaEstimadaMs: 82,
    economiaEstimadaPct: 100,
    soberaniaLocal: true,
  },
];

export function selecionarMelhorModeloKyttoIa(promptOuContexto: string): ItemRoteamentoCognitivoKyttoIa {
  const getRota = (id: string): ItemRoteamentoCognitivoKyttoIa =>
    (MATRIZ_ROTEAMENTO_KYTTOIA.find((m) => m.id === id) ??
      MATRIZ_ROTEAMENTO_KYTTOIA[0]) as ItemRoteamentoCognitivoKyttoIa;
  const normalizar = (s: string) =>
    (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const p = normalizar(promptOuContexto);

  if (p.includes("rerank") || p.includes("reclassificacao") || p.includes("cross-encoder")) {
    return getRota("rot-reranker-bge");
  }

  if (p.includes("ocr denso") || p.includes("laudo rompimento") || p.includes("minicpm")) {
    return getRota("rot-ocr-minicpm");
  }

  if (p.includes("docling") || p.includes("layout pdf") || p.includes("hierarquia documental")) {
    return getRota("rot-docling-parser");
  }

  if (p.includes("ruido") || p.includes("acustica") || p.includes("som canteiro") || p.includes("omni")) {
    return getRota("rot-audio-omni-qwen");
  }

  if (
    p.includes("pbqp") ||
    p.includes("qualidade") ||
    p.includes("norma") ||
    p.includes("pop") ||
    p.includes("nemotron")
  ) {
    return getRota("rot-pbqph-nemotron");
  }

  if (p.includes("qwq") || p.includes("momento fletor") || p.includes("armadura") || p.includes("calculo estrutural")) {
    return getRota("rot-orcamentos-qwq");
  }

  if (
    p.includes("embedding") ||
    p.includes("vetorial") ||
    p.includes("similaridade") ||
    p.includes("bge") ||
    p.includes("busca semantica")
  ) {
    return getRota("rot-rag-embeddings");
  }

  if (
    p.includes("audio") ||
    p.includes("voz") ||
    p.includes("whisper") ||
    p.includes("transcricao") ||
    p.includes("gravacao")
  ) {
    return getRota("rot-audio-whisper");
  }

  if (
    p.includes("raciocinio") ||
    p.includes("auditoria") ||
    p.includes("divergencia") ||
    p.includes("curva abc") ||
    p.includes("evm") ||
    p.includes("deepseek") ||
    p.includes("r1") ||
    p.includes("quantitativo")
  ) {
    return getRota("rot-raciocinio-r1");
  }

  if (
    p.includes("codigo") ||
    p.includes("sql") ||
    p.includes("migration") ||
    p.includes("schema") ||
    p.includes("json") ||
    p.includes("api") ||
    p.includes("webhook") ||
    p.includes("eda") ||
    p.includes("typescript") ||
    p.includes("coder")
  ) {
    return getRota("rot-codigo-qwen");
  }

  if (
    p.includes("planta") ||
    p.includes("dwg") ||
    p.includes("desenho") ||
    p.includes("cota") ||
    p.includes("visao") ||
    p.includes("multimodal") ||
    p.includes("ocr") ||
    p.includes("foto") ||
    p.includes("epi") ||
    p.includes("vistoria") ||
    p.includes("inspecao visual")
  ) {
    return getRota("rot-visao-qwen-vl");
  }

  if (
    p.includes("relatorio") ||
    p.includes("proprietario") ||
    p.includes("comprador") ||
    p.includes("minuta") ||
    p.includes("contrato") ||
    p.includes("juridico") ||
    p.includes("escritura") ||
    p.includes("alienacao")
  ) {
    return getRota("rot-relatorios-llama");
  }

  if (
    p.includes("memorial") ||
    p.includes("descritivo") ||
    p.includes("sinapi") ||
    p.includes("cub") ||
    p.includes("tabela") ||
    p.includes("insumo")
  ) {
    return getRota("rot-memoriais-qwen72b");
  }

  if (
    p.includes("fiscal") ||
    p.includes("nota fiscal") ||
    p.includes("danfe") ||
    p.includes("banco") ||
    p.includes("extrato") ||
    p.includes("conciliacao") ||
    p.includes("financeiro")
  ) {
    return getRota("rot-fiscal-mistral");
  }

  if (
    p.includes("traco") ||
    p.includes("cimento") ||
    p.includes("areia") ||
    p.includes("brita") ||
    p.includes("argamassa") ||
    p.includes("phi") ||
    p.includes("dosagem")
  ) {
    return getRota("rot-traco-phi4");
  }

  if (
    p.includes("whatsapp") ||
    p.includes("mensagem") ||
    p.includes("atendimento") ||
    p.includes("notificacao") ||
    p.includes("lead") ||
    p.includes("waha")
  ) {
    return getRota("rot-zap-gemma");
  }

  if (
    p.includes("offline") ||
    p.includes("edge") ||
    p.includes("tablet") ||
    p.includes("sem internet") ||
    p.includes("celular")
  ) {
    return getRota("rot-offline-edge");
  }

  return getRota("rot-multiagente-geral");
}
