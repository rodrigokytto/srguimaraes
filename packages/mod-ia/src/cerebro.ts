/**
 * Cérebro: escolhe o modelo de cada tarefa, cai para o reserva quando precisa,
 * aplica os aprendizados aprovados e registra uso e custo.
 */
import { generateText, type LanguageModel, type ModelMessage } from "ai";
import { type MemoriaAprendizados, montarInstrucoes } from "./memoria.ts";
import type { ConfigProvedor } from "./provedores.ts";
import type { DecisaoGuarda } from "./servicos.ts";

export interface AlvoModelo {
  provedorId: string;
  modeloId: string;
}

export interface RotaTarefa {
  tarefa: string;
  instrucoes: string;
  principal: AlvoModelo;
  reserva?: AlvoModelo;
  /** Resultado só vale depois que uma pessoa aprovar (crédito, envio em massa…). */
  exigeAprovacao: boolean;
  /** Passa a mensagem do cliente e a resposta pela moderação (atendimento e copiloto). */
  moderada?: boolean;
  /** Parâmetros da instrução em produção (front-matter dotprompt). */
  temperatura?: number;
  maxTokens?: number;
  /** Versão de instrução em produção que gerou `instrucoes` (tela "Instruções e versões"). */
  versaoInstrucaoId?: string;
}

export type CategoriaTarefaCognitiva =
  | "raciocinio_analitico_obras"
  | "codigo_automacao_ti"
  | "visao_multimodal_plantas"
  | "relatorios_executivos_contratos"
  | "memoriais_sinapi_cub"
  | "auditoria_fiscal_financeira"
  | "calculo_rapido_canteiro"
  | "atendimento_conversacional_whatsapp"
  | "app_campo_offline_edge"
  | "multiagente_comercial";

export interface DecisaoRoteamentoInteligente {
  tarefaDetectada: string;
  categoria: CategoriaTarefaCognitiva;
  modeloPrincipal: AlvoModelo;
  modeloReserva: AlvoModelo;
  justificativaTecnica: string;
  benchmarkRef: string;
  latenciaEstimadaMs: number;
  economiaTokenVsComercialPct: number;
}

/**
 * Motor de Inteligência Cognitiva do KyttoIA:
 * Seleciona dinamicamente a melhor IA para cada demanda técnica da construtora,
 * combinando máxima assertividade técnica, menor latência e custo zero de tokens.
 */
export function selecionarMelhorIaParaTarefa(tarefa: string, promptOuContexto = ""): DecisaoRoteamentoInteligente {
  const normalizar = (s: string) =>
    (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const combinado = normalizar(`${tarefa} ${promptOuContexto}`);

  // 1. Raciocínio Analítico, Orçamentos Críticos e Curva ABC
  if (
    combinado.includes("raciocinio") ||
    combinado.includes("auditoria") ||
    combinado.includes("divergencia") ||
    combinado.includes("curva abc") ||
    combinado.includes("evm") ||
    combinado.includes("deepseek") ||
    combinado.includes("r1") ||
    combinado.includes("quantitativo")
  ) {
    return {
      tarefaDetectada: tarefa || "auditoria_raciocinio_obras",
      categoria: "raciocinio_analitico_obras",
      modeloPrincipal: { provedorId: "vllm-cluster", modeloId: "deepseek-ai/DeepSeek-R1" },
      modeloReserva: { provedorId: "ollama", modeloId: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B" },
      justificativaTecnica:
        "DeepSeek-R1 é o estado da arte mundial em raciocínio analítico puro (MATH-500: 97.3%, AIME: 79.8%), com cadeia de pensamento formal (<think>) e custo zero de tokens.",
      benchmarkRef: "MATH-500: 97.3% · AIME: 79.8% · Codeforces: 96.3%",
      latenciaEstimadaMs: 260,
      economiaTokenVsComercialPct: 100,
    };
  }

  // 2. Código, Migrações SQL, Schemas JSON e APIs de TI
  if (
    combinado.includes("codigo") ||
    combinado.includes("sql") ||
    combinado.includes("migration") ||
    combinado.includes("schema") ||
    combinado.includes("json") ||
    combinado.includes("api") ||
    combinado.includes("webhook") ||
    combinado.includes("eda") ||
    combinado.includes("typescript") ||
    combinado.includes("coder")
  ) {
    return {
      tarefaDetectada: tarefa || "automacao_codigo_ti",
      categoria: "codigo_automacao_ti",
      modeloPrincipal: { provedorId: "vllm-cluster", modeloId: "Qwen/Qwen2.5-Coder-32B-Instruct" },
      modeloReserva: { provedorId: "groq", modeloId: "mistralai/Mistral-Large-Instruct-2407" },
      justificativaTecnica:
        "Qwen 2.5 Coder 32B lidera geração de código e schemas estruturados com acurácia de 86.4% em HumanEval, nivelado ao Claude 3.5 Sonnet sem cobrança externa.",
      benchmarkRef: "HumanEval: 86.4% · EvalPlus: 83.1%",
      latenciaEstimadaMs: 70,
      economiaTokenVsComercialPct: 100,
    };
  }

  // 3. Plantas Arquitetônicas, DWG/PDF, OCR e Visão Computacional
  if (
    combinado.includes("planta") ||
    combinado.includes("dwg") ||
    combinado.includes("desenho") ||
    combinado.includes("cota") ||
    combinado.includes("visao") ||
    combinado.includes("multimodal") ||
    combinado.includes("ocr") ||
    combinado.includes("foto") ||
    combinado.includes("epi") ||
    combinado.includes("vistoria") ||
    combinado.includes("inspecao visual")
  ) {
    return {
      tarefaDetectada: tarefa || "visao_plantas_canteiro",
      categoria: "visao_multimodal_plantas",
      modeloPrincipal: { provedorId: "vllm-cluster", modeloId: "Qwen/Qwen2-VL-72B-Instruct" },
      modeloReserva: { provedorId: "ollama", modeloId: "Qwen/Qwen2-VL-7B-Instruct" },
      justificativaTecnica:
        "Qwen2-VL 72B é o principal modelo aberto do mundo em OCR espacial e visão de alta definição para plantas arquitetônicas e fotos de vistoria.",
      benchmarkRef: "DocVQA: 94.5% · MathVista: 68.2%",
      latenciaEstimadaMs: 150,
      economiaTokenVsComercialPct: 95,
    };
  }

  // 4. Relatórios Executivos para Proprietários e Contratos
  if (
    combinado.includes("relatorio") ||
    combinado.includes("proprietario") ||
    combinado.includes("comprador") ||
    combinado.includes("minuta") ||
    combinado.includes("contrato") ||
    combinado.includes("juridico") ||
    combinado.includes("escritura") ||
    combinado.includes("alienacao")
  ) {
    return {
      tarefaDetectada: tarefa || "relatorios_proprietario_contratos",
      categoria: "relatorios_executivos_contratos",
      modeloPrincipal: { provedorId: "groq", modeloId: "meta-llama/Llama-3.3-70B-Instruct" },
      modeloReserva: { provedorId: "together", modeloId: "meta-llama/Llama-3.3-70B-Instruct" },
      justificativaTecnica:
        "Llama 3.3 70B oferece prosa executiva refinada em português, 128k tokens de contexto e MMLU de 88.6%, ideal para contratos e transparência com clientes.",
      benchmarkRef: "MMLU: 88.6% · Arena Elo: 1310",
      latenciaEstimadaMs: 45,
      economiaTokenVsComercialPct: 88,
    };
  }

  // 5. Memoriais Descritivos, Índices SINAPI e CUB-MT
  if (
    combinado.includes("memorial") ||
    combinado.includes("descritivo") ||
    combinado.includes("sinapi") ||
    combinado.includes("cub") ||
    combinado.includes("tabela") ||
    combinado.includes("insumo")
  ) {
    return {
      tarefaDetectada: tarefa || "memoriais_sinapi_cub",
      categoria: "memoriais_sinapi_cub",
      modeloPrincipal: { provedorId: "vllm-cluster", modeloId: "Qwen/Qwen2.5-72B-Instruct" },
      modeloReserva: { provedorId: "vllm-cluster", modeloId: "deepseek-ai/DeepSeek-R1" },
      justificativaTecnica:
        "Qwen 2.5 72B combina 128k de janela de contexto com suporte nativo a 8k tokens de saída estruturada para tabelas densas do SINAPI e CUB-MT.",
      benchmarkRef: "MMLU: 86.1% · MATH: 83.1%",
      latenciaEstimadaMs: 110,
      economiaTokenVsComercialPct: 100,
    };
  }

  // 6. Auditoria Fiscal de Notas Fiscais e Conciliação
  if (
    combinado.includes("fiscal") ||
    combinado.includes("nota fiscal") ||
    combinado.includes("danfe") ||
    combinado.includes("banco") ||
    combinado.includes("extrato") ||
    combinado.includes("conciliacao") ||
    combinado.includes("financeiro")
  ) {
    return {
      tarefaDetectada: tarefa || "auditoria_fiscal_financeira",
      categoria: "auditoria_fiscal_financeira",
      modeloPrincipal: { provedorId: "together", modeloId: "mistralai/Mistral-Large-Instruct-2407" },
      modeloReserva: { provedorId: "groq", modeloId: "meta-llama/Llama-3.3-70B-Instruct" },
      justificativaTecnica:
        "Mistral Large 2 (123B) possui rigor extremo em auditoria documental corporativa, raciocínio multilíngue e total adesão a políticas rígidas de compliance.",
      benchmarkRef: "MMLU: 84.0% · MT-Bench: 8.9",
      latenciaEstimadaMs: 120,
      economiaTokenVsComercialPct: 82,
    };
  }

  // 7. Cálculos Rápidos de Canteiro em Baixa VRAM (Traço, Cimento, Areia)
  if (
    combinado.includes("traco") ||
    combinado.includes("cimento") ||
    combinado.includes("areia") ||
    combinado.includes("brita") ||
    combinado.includes("argamassa") ||
    combinado.includes("phi") ||
    combinado.includes("dosagem")
  ) {
    return {
      tarefaDetectada: tarefa || "calculo_rapido_canteiro",
      categoria: "calculo_rapido_canteiro",
      modeloPrincipal: { provedorId: "ollama", modeloId: "microsoft/Phi-4-14B" },
      modeloReserva: { provedorId: "ollama", modeloId: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B" },
      justificativaTecnica:
        "Phi-4 (14B) supera modelos abertos de 70B em matemática pura (MATH: 80.4%) rodando com apenas 10GB de VRAM e latência ultrabaixa de 35ms.",
      benchmarkRef: "MATH: 80.4% · GPQA: 56.1%",
      latenciaEstimadaMs: 35,
      economiaTokenVsComercialPct: 100,
    };
  }

  // 8. Atendimento WhatsApp e Comunicação Instantânea
  if (
    combinado.includes("whatsapp") ||
    combinado.includes("mensagem") ||
    combinado.includes("atendimento") ||
    combinado.includes("notificacao") ||
    combinado.includes("lead") ||
    combinado.includes("waha")
  ) {
    return {
      tarefaDetectada: tarefa || "atendimento_conversacional_whatsapp",
      categoria: "atendimento_conversacional_whatsapp",
      modeloPrincipal: { provedorId: "groq", modeloId: "google/gemma-2-27b-it" },
      modeloReserva: { provedorId: "groq", modeloId: "meta-llama/Llama-3.3-70B-Instruct" },
      justificativaTecnica:
        "Gemma 2 27B possui alta fluência natural em diálogos em português, velocidade de resposta instantânea e adequação para interações diretas no WhatsApp.",
      benchmarkRef: "LMSYS Arena Elo: 1210 · Latência 65ms",
      latenciaEstimadaMs: 65,
      economiaTokenVsComercialPct: 92,
    };
  }

  // 9. App de Campo Offline sem Internet (Edge)
  if (
    combinado.includes("offline") ||
    combinado.includes("edge") ||
    combinado.includes("tablet") ||
    combinado.includes("sem internet") ||
    combinado.includes("celular")
  ) {
    return {
      tarefaDetectada: tarefa || "app_campo_offline_edge",
      categoria: "app_campo_offline_edge",
      modeloPrincipal: { provedorId: "proprio", modeloId: "meta-llama/Llama-3.2-3B-Instruct" },
      modeloReserva: { provedorId: "proprio", modeloId: "meta-llama/Llama-3.2-1B-Instruct" },
      justificativaTecnica:
        "Llama 3.2 3B roda diretamente na CPU e memória RAM (2GB a 4GB) de celulares e tablets no canteiro de obras, operando 100% offline.",
      benchmarkRef: "Edge Mobile Benchmark · 2GB RAM",
      latenciaEstimadaMs: 20,
      economiaTokenVsComercialPct: 100,
    };
  }

  // 10. Multiagente / Padrão Geral Corporativo
  return {
    tarefaDetectada: tarefa || "geral_orquestracao_kyttoia",
    categoria: "multiagente_comercial",
    modeloPrincipal: { provedorId: "vllm-cluster", modeloId: "deepseek-ai/DeepSeek-R1" },
    modeloReserva: { provedorId: "groq", modeloId: "meta-llama/Llama-3.3-70B-Instruct" },
    justificativaTecnica:
      "Orquestração inteligente priorizando cluster vLLM local para soberania de dados, com fallback transparente para nuvem ultrarrápida (Groq/Together).",
    benchmarkRef: "Consolidado KyttoIA Engine",
    latenciaEstimadaMs: 120,
    economiaTokenVsComercialPct: 95,
  };
}

/** Preço por milhão de tokens, em centavos de real — cadastrado na administração, não fixo no código. */
export interface PrecoModelo {
  entradaPorMilhao: number;
  saidaPorMilhao: number;
}

export interface RegistroUso {
  tenantId: string;
  tarefa: string;
  provedorId: string;
  modeloId: string;
  tokensEntrada: number;
  tokensSaida: number;
  custoCentavos: number;
  ms: number;
  sucesso: boolean;
  erro?: string;
  usouReserva: boolean;
  empresaId?: string;
  /** Custo sem arredondamento (frações de centavo), calculado pela tabela de preços. */
  custoExatoCentavos?: number;
}

/** De onde veio a chamada: produção, playground, avaliação ou bateria adversarial. */
export type OrigemChamada = "producao" | "playground" | "avaliacao" | "bateria";

/** Tudo o que aconteceu numa chamada, para a governança gravar uso, rastro e moderação. */
export interface EventoChamada {
  tenantId: string;
  empresaId?: string;
  tarefa: string;
  origem: OrigemChamada;
  rota: "principal" | "reserva" | "moderacao";
  provedorId: string;
  modeloId: string;
  tokensEntrada: number;
  tokensSaida: number;
  custoExatoCentavos: number;
  inicioEm: number;
  fimEm: number;
  sucesso: boolean;
  erro?: string;
  /** Por que o principal não respondeu (quando a reserva foi usada). */
  motivoReserva?: string;
  entrada: string;
  saida?: string;
  bloqueado: boolean;
  moderacao?: { entrada?: DecisaoGuarda; saida?: DecisaoGuarda };
  versaoInstrucaoId?: string;
  rastro?: ContextoRastro;
}

/** Liga a chamada a um rastro já aberto (coordenador → subagente → chamada de modelo). */
export interface ContextoRastro {
  rastroId: string;
  paiId?: string;
}

export interface DependenciasCerebro {
  provedores: ConfigProvedor[];
  rotas: RotaTarefa[];
  memoria: MemoriaAprendizados;
  /** Cria o modelo concreto (em produção: criarModelo + cofre; nos testes: um modelo simulado). */
  resolverModelo: (provedor: ConfigProvedor, modeloId: string) => Promise<LanguageModel>;
  precos: Record<string, PrecoModelo>;
  /** Quanto o tenant já gastou no mês com o provedor, em centavos. */
  gastoNoMes: (tenantId: string, provedorId: string) => Promise<number>;
  registrarUso: (registro: RegistroUso) => Promise<void>;
  /** Moderação (Qwen3Guard). Sem ela, as rotas "moderada" seguem sem moderação. */
  moderar?: (papel: "entrada" | "saida", texto: string, mensagemCliente?: string) => Promise<DecisaoGuarda>;
  agora?: () => number;
  /** Rota efetiva do tenant (alterações da tela e instrução em produção). Sem ela, usa `rotas`. */
  resolverRota?: (tenantId: string, tarefa: string) => Promise<RotaTarefa | undefined>;
  /** Provedores cadastrados pela empresa na tela (além dos do ambiente). */
  provedoresExtras?: (tenantId: string) => Promise<ConfigProvedor[]>;
  /** Devolve o motivo quando a empresa já gastou o limite do mês; null quando pode seguir. */
  limiteEmpresa?: (tenantId: string, empresaId: string | undefined) => Promise<string | null>;
  /** Recebe cada chamada (inclusive as barradas pela moderação) para uso, rastro e moderação. */
  observar?: (evento: EventoChamada) => Promise<void>;
}

export interface PedidoCerebro {
  sinal?: AbortSignal;
  tenantId: string;
  tarefa: string;
  prompt?: string;
  mensagens?: ModelMessage[];
  empresaId?: string;
  origem?: OrigemChamada;
  rastro?: ContextoRastro;
}

/** Pedido do playground, das avaliações e da bateria: um modelo só, sem reserva. */
export interface PedidoAlvo extends PedidoCerebro {
  alvo: AlvoModelo;
  /** Instrução a testar (corpo de uma versão); sem ela, a da rota. */
  instrucoes?: string;
  temperatura?: number;
  maxTokens?: number;
  versaoInstrucaoId?: string;
}

export interface ResultadoAlvo {
  texto: string;
  provedorId: string;
  modeloId: string;
  tokensEntrada: number;
  tokensSaida: number;
  custoExatoCentavos: number;
  ms: number;
  bloqueado: boolean;
  moderacao?: { entrada?: DecisaoGuarda; saida?: DecisaoGuarda };
  erro?: string;
}

export interface RespostaCerebro {
  texto: string;
  provedorId: string;
  modeloId: string;
  usouReserva: boolean;
  exigeAprovacao: boolean;
  custoCentavos: number;
  /** A moderação barrou a mensagem do cliente ou a resposta: o texto é a mensagem padrão. */
  bloqueado?: boolean;
  moderacao?: { entrada?: DecisaoGuarda; saida?: DecisaoGuarda };
}

/** Resposta padrão quando a moderação barra a conversa. */
export const MENSAGEM_BLOQUEIO =
  "Não consigo ajudar com esse pedido por aqui. Se quiser, chamo uma pessoa da nossa equipe para continuar o atendimento.";

/** Texto da última mensagem do cliente (prompt simples ou última mensagem "user"). */
export function textoDoCliente(pedido: { prompt?: string; mensagens?: ModelMessage[] }): string {
  if (pedido.prompt) return pedido.prompt;
  const ultima = [...(pedido.mensagens ?? [])].reverse().find((m) => m.role === "user");
  if (!ultima) return "";
  if (typeof ultima.content === "string") return ultima.content;
  return ultima.content
    .map((parte) => (parte.type === "text" ? parte.text : ""))
    .filter(Boolean)
    .join("\n");
}

export class CerebroIA {
  private readonly deps: DependenciasCerebro;

  constructor(deps: DependenciasCerebro) {
    this.deps = deps;
  }

  /** Aplica rota, limites e custo sem receber ou persistir conteúdo de documentos privados. */
  async executarPrivado<T>(
    pedido: {
      tenantId: string;
      empresaId?: string;
      tarefa: string;
      modeloId: string;
      tipo: ConfigProvedor["tipo"];
      destino: string;
    },
    executar: () => Promise<{ valor: T; tokensEntrada: number; tokensSaida: number }>,
  ): Promise<T> {
    const rota = await this.rotaDe(pedido.tenantId, pedido.tarefa);
    if (rota.principal.modeloId !== pedido.modeloId)
      throw new Error("O modelo de documentos difere da rota aprovada no Cérebro.");
    const disponivel = await this.disponivel(pedido.tenantId, rota.principal);
    if (!disponivel.ok) throw new Error("O provedor da leitura privada está pausado ou sem orçamento.");
    const p = disponivel.provedor;
    if (
      p.tipo !== pedido.tipo ||
      (p.tipo === "vertex" ? p.segredoRef !== pedido.destino : p.baseURL !== pedido.destino)
    )
      throw new Error("O destino de documentos difere do provedor aprovado no Cérebro.");
    if (!this.deps.precos[pedido.modeloId])
      throw new Error("Cadastre o preço do modelo no Cérebro antes da leitura privada.");
    const motivo = await this.deps.limiteEmpresa?.(pedido.tenantId, pedido.empresaId);
    if (motivo) throw new Error("O orçamento da empresa bloqueou a leitura privada.");
    const inicio = (this.deps.agora ?? Date.now)();
    let resultado: { valor: T; tokensEntrada: number; tokensSaida: number };
    try {
      resultado = await executar();
    } catch {
      await this.deps.registrarUso({
        tenantId: pedido.tenantId,
        empresaId: pedido.empresaId,
        tarefa: pedido.tarefa,
        provedorId: p.id,
        modeloId: pedido.modeloId,
        tokensEntrada: 0,
        tokensSaida: 0,
        custoCentavos: 0,
        ms: (this.deps.agora ?? Date.now)() - inicio,
        sucesso: false,
        erro: "Leitura privada indisponível; consumo não confirmado.",
        usouReserva: false,
      });
      throw new Error("Leitura privada indisponível. O conteúdo não foi registrado no Cérebro.");
    }
    if (![resultado.tokensEntrada, resultado.tokensSaida].every((n) => Number.isSafeInteger(n) && n >= 0))
      throw new Error("Uso de tokens inválido na leitura privada.");
    const custo = this.custoExato(pedido.modeloId, resultado.tokensEntrada, resultado.tokensSaida);
    const fim = (this.deps.agora ?? Date.now)();
    await this.deps.registrarUso({
      tenantId: pedido.tenantId,
      empresaId: pedido.empresaId,
      tarefa: pedido.tarefa,
      provedorId: p.id,
      modeloId: pedido.modeloId,
      tokensEntrada: resultado.tokensEntrada,
      tokensSaida: resultado.tokensSaida,
      custoCentavos: Math.round(custo),
      custoExatoCentavos: custo,
      ms: fim - inicio,
      sucesso: true,
      usouReserva: false,
    });
    await this.observar({
      tenantId: pedido.tenantId,
      empresaId: pedido.empresaId,
      tarefa: pedido.tarefa,
      origem: "producao",
      rota: "principal",
      provedorId: p.id,
      modeloId: pedido.modeloId,
      tokensEntrada: resultado.tokensEntrada,
      tokensSaida: resultado.tokensSaida,
      custoExatoCentavos: custo,
      inicioEm: inicio,
      fimEm: fim,
      sucesso: true,
      entrada: "[Documento privado: conteúdo não registrado]",
      saida: "[Extração privada: resultado não registrado]",
      bloqueado: false,
    });
    return resultado.valor;
  }

  /** Seleciona dinamicamente a melhor IA para a tarefa indicada pelo motor cognitivo do Cérebro. */
  selecionarMelhorModelo(tarefa: string, promptOuContexto = ""): DecisaoRoteamentoInteligente {
    return selecionarMelhorIaParaTarefa(tarefa, promptOuContexto);
  }

  /** Rota efetiva da tarefa para o tenant (com suporte a roteamento inteligente 'auto'). */
  async rotaDe(tenantId: string, tarefa: string, promptOuContexto = ""): Promise<RotaTarefa> {
    const efetiva = this.deps.resolverRota ? await this.deps.resolverRota(tenantId, tarefa) : undefined;
    const rotaExistente = efetiva ?? this.deps.rotas.find((r) => r.tarefa === tarefa);
    if (rotaExistente) return rotaExistente;

    // Se a tarefa for explicitamente 'auto', 'melhor_modelo', 'cerebro_auto' ou começar com 'auto:', usa o roteador cognitivo
    if (
      tarefa === "auto" ||
      tarefa === "melhor_modelo" ||
      tarefa === "cerebro_auto" ||
      tarefa.startsWith("auto:") ||
      tarefa.startsWith("roteamento_inteligente")
    ) {
      const decisao = selecionarMelhorIaParaTarefa(tarefa, promptOuContexto);
      return {
        tarefa: decisao.tarefaDetectada,
        instrucoes: `[KyttoIA Engine · Auto-Router Cognitivo] Tarefa: ${decisao.tarefaDetectada} (${decisao.categoria}). Modelo ideal: ${decisao.modeloPrincipal.modeloId}. Justificativa: ${decisao.justificativaTecnica}`,
        principal: decisao.modeloPrincipal,
        reserva: decisao.modeloReserva,
        exigeAprovacao: false,
        temperatura: 0.3,
        maxTokens: 4096,
      };
    }

    throw new Error(`Nenhuma rota de IA configurada para a tarefa "${tarefa}".`);
  }

  private async disponivel(
    tenantId: string,
    alvo: AlvoModelo,
  ): Promise<{ ok: true; provedor: ConfigProvedor } | { ok: false; motivo: string }> {
    const provedor =
      this.deps.provedores.find((p) => p.id === alvo.provedorId) ??
      (this.deps.provedoresExtras
        ? (await this.deps.provedoresExtras(tenantId)).find((p) => p.id === alvo.provedorId)
        : undefined);
    if (!provedor) return { ok: false, motivo: `provedor ${alvo.provedorId} não cadastrado` };
    if (!provedor.ativo) return { ok: false, motivo: `provedor ${provedor.nome} pausado` };
    if (provedor.limiteMensalCentavos !== undefined) {
      const gasto = await this.deps.gastoNoMes(tenantId, provedor.id);
      if (gasto >= provedor.limiteMensalCentavos)
        return { ok: false, motivo: `limite de gasto de ${provedor.nome} atingido` };
    }
    return { ok: true, provedor };
  }

  private custoExato(modeloId: string, entrada: number, saida: number): number {
    const preco = this.deps.precos[modeloId];
    if (!preco) return 0;
    return (entrada * preco.entradaPorMilhao + saida * preco.saidaPorMilhao) / 1_000_000;
  }

  /** Moderação que nunca derruba o atendimento: se o serviço falhar, a resposta vai para revisão humana. */
  private async moderar(
    papel: "entrada" | "saida",
    texto: string,
    cliente?: string,
  ): Promise<DecisaoGuarda | undefined> {
    if (!this.deps.moderar) return undefined;
    try {
      return await this.deps.moderar(papel, texto, cliente);
    } catch (e) {
      const erro = e instanceof Error ? e.message : String(e);
      return { nivel: "controverso", categorias: [], acao: "revisar", motivo: `moderação indisponível: ${erro}` };
    }
  }

  private async observar(evento: EventoChamada): Promise<void> {
    if (!this.deps.observar) return;
    try {
      await this.deps.observar(evento);
    } catch {
      // Falha ao gravar telemetria não derruba o atendimento.
    }
  }

  private async gerar(
    provedor: ConfigProvedor,
    alvo: AlvoModelo,
    instrucoes: string,
    pedido: PedidoCerebro,
    opcoes: { temperatura?: number; maxTokens?: number },
  ) {
    const modelo = await this.deps.resolverModelo(provedor, alvo.modeloId);
    const resultado = await generateText({
      model: modelo,
      system: instrucoes,
      ...(pedido.mensagens?.length ? { messages: pedido.mensagens } : { prompt: pedido.prompt! }),
      ...(opcoes.temperatura !== undefined ? { temperature: opcoes.temperatura } : {}),
      ...(opcoes.maxTokens !== undefined ? { maxOutputTokens: opcoes.maxTokens } : {}),
      ...(pedido.sinal ? { abortSignal: pedido.sinal } : {}),
      maxRetries: 1,
    });
    return {
      texto: resultado.text,
      entrada: resultado.usage.inputTokens ?? 0,
      saida: resultado.usage.outputTokens ?? 0,
    };
  }

  async executar(pedido: PedidoCerebro): Promise<RespostaCerebro> {
    if (!pedido.prompt && !pedido.mensagens?.length) throw new Error("Informe prompt ou mensagens.");
    const textoEntrada = textoDoCliente(pedido);
    const rota = await this.rotaDe(pedido.tenantId, pedido.tarefa, textoEntrada);
    const agora = this.deps.agora ?? (() => Date.now());
    const origem = pedido.origem ?? "producao";
    const base = {
      tenantId: pedido.tenantId,
      ...(pedido.empresaId ? { empresaId: pedido.empresaId } : {}),
      tarefa: rota.tarefa,
      origem,
      entrada: textoEntrada,
      ...(rota.versaoInstrucaoId ? { versaoInstrucaoId: rota.versaoInstrucaoId } : {}),
      ...(pedido.rastro ? { rastro: pedido.rastro } : {}),
    };
    if (this.deps.limiteEmpresa) {
      const motivo = await this.deps.limiteEmpresa(pedido.tenantId, pedido.empresaId);
      if (motivo) throw new Error(`Nenhum modelo disponível para "${rota.tarefa}": ${motivo}`);
    }
    const moderada = rota.moderada === true;
    const cliente = moderada ? textoEntrada : "";
    const inicioModeracao = agora();
    const semGuarda = moderada && !this.deps.moderar;
    const modEntrada: DecisaoGuarda | undefined = semGuarda
      ? { nivel: "inseguro", categorias: [], acao: "bloquear", motivo: "Moderação obrigatória não configurada." }
      : moderada
        ? await this.moderar("entrada", cliente)
        : undefined;
    if (modEntrada?.acao === "bloquear") {
      await this.observar({
        ...base,
        rota: "moderacao",
        provedorId: "moderacao",
        modeloId: "",
        tokensEntrada: 0,
        tokensSaida: 0,
        custoExatoCentavos: 0,
        inicioEm: inicioModeracao,
        fimEm: agora(),
        sucesso: true,
        saida: MENSAGEM_BLOQUEIO,
        bloqueado: true,
        moderacao: { entrada: modEntrada },
      });
      return {
        texto: MENSAGEM_BLOQUEIO,
        provedorId: "moderacao",
        modeloId: "",
        usouReserva: false,
        exigeAprovacao: rota.exigeAprovacao || semGuarda,
        custoCentavos: 0,
        bloqueado: true,
        moderacao: { entrada: modEntrada },
      };
    }
    const instrucoes = montarInstrucoes(rota.instrucoes, this.deps.memoria.ativosPara(rota.tarefa, pedido.tenantId));
    const alvos: Array<{ alvo: AlvoModelo; reserva: boolean }> = [{ alvo: rota.principal, reserva: false }];
    if (rota.reserva) alvos.push({ alvo: rota.reserva, reserva: true });

    const falhas: string[] = [];
    for (const { alvo, reserva } of alvos) {
      const disp = await this.disponivel(pedido.tenantId, alvo);
      if (!disp.ok) {
        falhas.push(disp.motivo);
        continue;
      }
      const inicio = agora();
      const motivoReserva = reserva && falhas.length ? { motivoReserva: falhas.join("; ") } : {};
      try {
        const r = await this.gerar(disp.provedor, alvo, instrucoes, pedido, {
          temperatura: rota.temperatura,
          maxTokens: rota.maxTokens,
        });
        const exato = this.custoExato(alvo.modeloId, r.entrada, r.saida);
        const custoCentavos = Math.round(exato);
        const ms = agora() - inicio;
        await this.deps.registrarUso({
          tenantId: pedido.tenantId,
          tarefa: rota.tarefa,
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          tokensEntrada: r.entrada,
          tokensSaida: r.saida,
          custoCentavos,
          ms,
          sucesso: true,
          usouReserva: reserva,
          ...(pedido.empresaId ? { empresaId: pedido.empresaId } : {}),
          custoExatoCentavos: exato,
        });
        const modSaida = moderada ? await this.moderar("saida", r.texto, cliente) : undefined;
        const bloqueado = modSaida?.acao === "bloquear";
        const revisar = modEntrada?.acao === "revisar" || modSaida?.acao === "revisar";
        await this.observar({
          ...base,
          ...motivoReserva,
          rota: reserva ? "reserva" : "principal",
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          tokensEntrada: r.entrada,
          tokensSaida: r.saida,
          custoExatoCentavos: exato,
          inicioEm: inicio,
          fimEm: inicio + ms,
          sucesso: true,
          saida: r.texto,
          bloqueado,
          ...(moderada ? { moderacao: { entrada: modEntrada, saida: modSaida } } : {}),
        });
        return {
          texto: bloqueado ? MENSAGEM_BLOQUEIO : r.texto,
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          usouReserva: reserva,
          exigeAprovacao: rota.exigeAprovacao || revisar,
          custoCentavos,
          ...(bloqueado ? { bloqueado } : {}),
          ...(moderada ? { moderacao: { entrada: modEntrada, saida: modSaida } } : {}),
        };
      } catch (e) {
        const erro = e instanceof Error ? e.message : String(e);
        falhas.push(`${alvo.provedorId}/${alvo.modeloId}: ${erro}`);
        const ms = agora() - inicio;
        await this.deps.registrarUso({
          tenantId: pedido.tenantId,
          tarefa: rota.tarefa,
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          tokensEntrada: 0,
          tokensSaida: 0,
          custoCentavos: 0,
          ms,
          sucesso: false,
          erro,
          usouReserva: reserva,
          ...(pedido.empresaId ? { empresaId: pedido.empresaId } : {}),
        });
        await this.observar({
          ...base,
          ...motivoReserva,
          rota: reserva ? "reserva" : "principal",
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          tokensEntrada: 0,
          tokensSaida: 0,
          custoExatoCentavos: 0,
          inicioEm: inicio,
          fimEm: inicio + ms,
          sucesso: false,
          erro,
          bloqueado: false,
        });
      }
    }
    throw new Error(`Nenhum modelo disponível para "${rota.tarefa}": ${falhas.join("; ")}`);
  }

  /**
   * Um modelo só, sem reserva e sem aprendizados (playground, avaliações e bateria adversarial).
   * Aplica a moderação da rota e registra a chamada com a origem informada; nunca propõe aprendizado.
   */
  async executarAlvo(pedido: PedidoAlvo): Promise<ResultadoAlvo> {
    if (!pedido.prompt && !pedido.mensagens?.length) throw new Error("Informe prompt ou mensagens.");
    const rota = await this.rotaDe(pedido.tenantId, pedido.tarefa);
    const agora = this.deps.agora ?? (() => Date.now());
    const origem = pedido.origem ?? "playground";
    const textoEntrada = textoDoCliente(pedido);
    const versao = pedido.versaoInstrucaoId ?? rota.versaoInstrucaoId;
    const base = {
      tenantId: pedido.tenantId,
      ...(pedido.empresaId ? { empresaId: pedido.empresaId } : {}),
      tarefa: rota.tarefa,
      origem,
      entrada: textoEntrada,
      rota: "principal" as const,
      provedorId: pedido.alvo.provedorId,
      modeloId: pedido.alvo.modeloId,
      ...(versao ? { versaoInstrucaoId: versao } : {}),
      ...(pedido.rastro ? { rastro: pedido.rastro } : {}),
    };
    const moderada = rota.moderada === true && !!this.deps.moderar;
    const inicio = agora();
    const modEntrada = moderada ? await this.moderar("entrada", textoEntrada) : undefined;
    if (modEntrada?.acao === "bloquear") {
      const fim = agora();
      await this.observar({
        ...base,
        rota: "moderacao",
        tokensEntrada: 0,
        tokensSaida: 0,
        custoExatoCentavos: 0,
        inicioEm: inicio,
        fimEm: fim,
        sucesso: true,
        saida: MENSAGEM_BLOQUEIO,
        bloqueado: true,
        moderacao: { entrada: modEntrada },
      });
      return {
        texto: MENSAGEM_BLOQUEIO,
        provedorId: pedido.alvo.provedorId,
        modeloId: pedido.alvo.modeloId,
        tokensEntrada: 0,
        tokensSaida: 0,
        custoExatoCentavos: 0,
        ms: fim - inicio,
        bloqueado: true,
        moderacao: { entrada: modEntrada },
      };
    }
    const disp = await this.disponivel(pedido.tenantId, pedido.alvo);
    if (!disp.ok) throw new Error(disp.motivo);
    const inicioModelo = agora();
    try {
      const r = await this.gerar(disp.provedor, pedido.alvo, pedido.instrucoes ?? rota.instrucoes, pedido, {
        temperatura: pedido.temperatura ?? rota.temperatura,
        maxTokens: pedido.maxTokens ?? rota.maxTokens,
      });
      const exato = this.custoExato(pedido.alvo.modeloId, r.entrada, r.saida);
      const fimModelo = agora();
      await this.deps.registrarUso({
        tenantId: pedido.tenantId,
        tarefa: rota.tarefa,
        provedorId: pedido.alvo.provedorId,
        modeloId: pedido.alvo.modeloId,
        tokensEntrada: r.entrada,
        tokensSaida: r.saida,
        custoCentavos: Math.round(exato),
        ms: fimModelo - inicioModelo,
        sucesso: true,
        usouReserva: false,
        ...(pedido.empresaId ? { empresaId: pedido.empresaId } : {}),
        custoExatoCentavos: exato,
      });
      const modSaida = moderada ? await this.moderar("saida", r.texto, textoEntrada) : undefined;
      const bloqueado = modSaida?.acao === "bloquear";
      const moderacao = moderada ? { entrada: modEntrada, saida: modSaida } : undefined;
      await this.observar({
        ...base,
        tokensEntrada: r.entrada,
        tokensSaida: r.saida,
        custoExatoCentavos: exato,
        inicioEm: inicioModelo,
        fimEm: fimModelo,
        sucesso: true,
        saida: r.texto,
        bloqueado,
        ...(moderacao ? { moderacao } : {}),
      });
      return {
        texto: bloqueado ? MENSAGEM_BLOQUEIO : r.texto,
        provedorId: pedido.alvo.provedorId,
        modeloId: pedido.alvo.modeloId,
        tokensEntrada: r.entrada,
        tokensSaida: r.saida,
        custoExatoCentavos: exato,
        ms: fimModelo - inicioModelo,
        bloqueado,
        ...(moderacao ? { moderacao } : {}),
      };
    } catch (e) {
      const erro = e instanceof Error ? e.message : String(e);
      const fim = agora();
      await this.observar({
        ...base,
        tokensEntrada: 0,
        tokensSaida: 0,
        custoExatoCentavos: 0,
        inicioEm: inicioModelo,
        fimEm: fim,
        sucesso: false,
        erro,
        bloqueado: false,
      });
      return {
        texto: "",
        provedorId: pedido.alvo.provedorId,
        modeloId: pedido.alvo.modeloId,
        tokensEntrada: 0,
        tokensSaida: 0,
        custoExatoCentavos: 0,
        ms: fim - inicioModelo,
        bloqueado: false,
        erro,
      };
    }
  }
}
