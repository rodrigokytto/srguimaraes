/**
 * Cérebro: escolhe o modelo de cada tarefa, cai para o reserva quando precisa,
 * aplica os aprendizados aprovados e registra uso e custo.
 */
import { generateText, type LanguageModel, type ModelMessage } from "ai";
import type { ParametrosInstrucao } from "./dotprompt.ts";
import { type MemoriaAprendizados, montarInstrucoes } from "./memoria.ts";
import type { ConfigProvedor } from "./provedores.ts";
import type { DecisaoGuarda } from "./servicos.ts";
import { type ContextoRastro, novoTraceId, type Rastreador } from "./telemetria.ts";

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
  /** Parâmetros da versão de instrução em produção (temperatura, tokens de saída). */
  parametros?: ParametrosInstrucao;
  /** Versão de instrução em uso, quando a tarefa tem versões cadastradas. */
  versaoInstrucao?: { id: string; numero: number };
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
  /** Por que o principal não respondeu (só quando usouReserva). */
  motivoReserva?: string;
  /** Chamada de teste (playground, avaliação, bateria): fora dos números de produção. */
  teste?: boolean;
  empresaId?: string;
  traceId?: string;
  /** Momento da chamada, em ms desde a época. */
  em?: number;
}

/** Decisão de moderação tomada durante uma execução, para registro (texto ainda sem máscara). */
export interface EventoModeracao {
  tenantId: string;
  tarefa: string;
  papel: "entrada" | "saida";
  decisao: DecisaoGuarda;
  texto: string;
  traceId: string;
  teste: boolean;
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
  /** Rota efetiva do tenant (alterações da tela e instrução em produção). Sem ele, vale `rotas`. */
  resolverRota?: (tenantId: string, tarefa: string) => Promise<RotaTarefa | undefined>;
  /** Preço cadastrado pelo tenant; sem ele, vale `precos`. */
  resolverPreco?: (tenantId: string, modeloId: string) => Promise<PrecoModelo | undefined>;
  rastreador?: Rastreador;
  aoModerar?: (evento: EventoModeracao) => Promise<void>;
}

export interface PedidoCerebro {
  tenantId: string;
  tarefa: string;
  prompt?: string;
  mensagens?: ModelMessage[];
  /** Aninha esta execução no rastro de quem chamou (coordenador, subagente). */
  rastro?: ContextoRastro;
  empresaId?: string;
  /** Playground e avaliações: não conta no uso de produção. */
  teste?: boolean;
  /** Força um alvo (playground): sem reserva. */
  alvo?: AlvoModelo;
  /** Instrução avulsa (versão em teste); por padrão, a da rota. */
  instrucoes?: string;
  parametros?: ParametrosInstrucao;
  /** Não aplica os aprendizados aprovados (comparar a instrução pura). */
  semAprendizados?: boolean;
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
  traceId: string;
  tokensEntrada: number;
  tokensSaida: number;
  ms: number;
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

/** Nome do provedor no padrão gen_ai.provider.name do OpenTelemetry. */
const PROVEDOR_OTEL: Record<ConfigProvedor["tipo"], string> = {
  anthropic: "anthropic",
  google: "gcp.gemini",
  vertex: "gcp.vertex_ai",
  openai: "openai",
  compativel: "openai_compatible",
};

export class CerebroIA {
  private readonly deps: DependenciasCerebro;

  constructor(deps: DependenciasCerebro) {
    this.deps = deps;
  }

  private agora(): number {
    return (this.deps.agora ?? (() => Date.now()))();
  }

  /** Rota efetiva da tarefa no tenant (com as alterações feitas na tela, quando houver). */
  async rotaDe(tenantId: string, tarefa: string): Promise<RotaTarefa> {
    const rota =
      (this.deps.resolverRota ? await this.deps.resolverRota(tenantId, tarefa) : undefined) ??
      this.deps.rotas.find((r) => r.tarefa === tarefa);
    if (!rota) throw new Error(`Nenhuma rota de IA configurada para a tarefa "${tarefa}".`);
    return rota;
  }

  private async disponivel(
    tenantId: string,
    alvo: AlvoModelo,
  ): Promise<{ ok: true; provedor: ConfigProvedor } | { ok: false; motivo: string }> {
    const provedor = this.deps.provedores.find((p) => p.id === alvo.provedorId);
    if (!provedor) return { ok: false, motivo: `provedor ${alvo.provedorId} não cadastrado` };
    if (!provedor.ativo) return { ok: false, motivo: `provedor ${provedor.nome} pausado` };
    if (provedor.limiteMensalCentavos !== undefined) {
      const gasto = await this.deps.gastoNoMes(tenantId, provedor.id);
      if (gasto >= provedor.limiteMensalCentavos)
        return { ok: false, motivo: `limite de gasto de ${provedor.nome} atingido` };
    }
    return { ok: true, provedor };
  }

  private async custo(tenantId: string, modeloId: string, entrada: number, saida: number): Promise<number> {
    const preco =
      (this.deps.resolverPreco ? await this.deps.resolverPreco(tenantId, modeloId) : undefined) ??
      this.deps.precos[modeloId];
    if (!preco) return 0;
    return Math.round((entrada * preco.entradaPorMilhao + saida * preco.saidaPorMilhao) / 1_000_000);
  }

  /** Moderação que nunca derruba o atendimento: se o serviço falhar, a resposta vai para revisão humana. */
  private async moderar(
    ctx: { tenantId: string; tarefa: string; teste: boolean; rastro: ContextoRastro },
    papel: "entrada" | "saida",
    texto: string,
    cliente?: string,
  ): Promise<DecisaoGuarda | undefined> {
    if (!this.deps.moderar) return undefined;
    const span = this.deps.rastreador?.iniciar({
      tenantId: ctx.tenantId,
      nome: `moderação da ${papel}`,
      tipo: "moderacao",
      contexto: ctx.rastro,
      entrada: texto,
      atributos: {
        "gen_ai.operation.name": "chat",
        "plataforma.moderacao.papel": papel,
        "plataforma.teste": ctx.teste,
      },
    });
    let decisao: DecisaoGuarda;
    try {
      decisao = await this.deps.moderar(papel, texto, cliente);
      span?.encerrar({
        atributos: { "plataforma.moderacao.acao": decisao.acao, "plataforma.moderacao.nivel": decisao.nivel },
      });
    } catch (e) {
      const erro = e instanceof Error ? e.message : String(e);
      decisao = { nivel: "controverso", categorias: [], acao: "revisar", motivo: `moderação indisponível: ${erro}` };
      span?.encerrar({ erro, atributos: { "plataforma.moderacao.acao": "revisar" } });
    }
    if (this.deps.aoModerar) {
      try {
        await this.deps.aoModerar({
          tenantId: ctx.tenantId,
          tarefa: ctx.tarefa,
          papel,
          decisao,
          texto,
          traceId: ctx.rastro.traceId,
          teste: ctx.teste,
        });
      } catch {
        /* registro da decisão é auxiliar: não derruba o atendimento */
      }
    }
    return decisao;
  }

  async executar(pedido: PedidoCerebro): Promise<RespostaCerebro> {
    if (!pedido.prompt && !pedido.mensagens?.length) throw new Error("Informe prompt ou mensagens.");
    const rota = await this.rotaDe(pedido.tenantId, pedido.tarefa);
    const teste = pedido.teste === true;
    const inicioTotal = this.agora();
    const raiz = this.deps.rastreador?.iniciar({
      tenantId: pedido.tenantId,
      nome: `invoke_agent ${rota.tarefa}`,
      tipo: "tarefa",
      contexto: pedido.rastro,
      entrada: textoDoCliente(pedido),
      atributos: {
        "gen_ai.operation.name": "invoke_agent",
        "gen_ai.agent.name": rota.tarefa,
        "plataforma.teste": teste,
        ...(rota.versaoInstrucao && !pedido.instrucoes
          ? { "plataforma.instrucao.versao": rota.versaoInstrucao.numero }
          : {}),
      },
    });
    const rastro: ContextoRastro = raiz?.contexto ?? pedido.rastro ?? { traceId: novoTraceId() };
    const ctxMod = { tenantId: pedido.tenantId, tarefa: rota.tarefa, teste, rastro };
    const fechar = (r: RespostaCerebro): RespostaCerebro => {
      raiz?.encerrar({
        saida: r.texto,
        atributos: {
          "gen_ai.usage.input_tokens": r.tokensEntrada,
          "gen_ai.usage.output_tokens": r.tokensSaida,
          "plataforma.custo_centavos": r.custoCentavos,
          ...(r.bloqueado ? { "plataforma.bloqueado": true } : {}),
        },
      });
      return r;
    };

    const moderada = rota.moderada === true && !!this.deps.moderar;
    const cliente = moderada ? textoDoCliente(pedido) : "";
    const modEntrada = moderada ? await this.moderar(ctxMod, "entrada", cliente) : undefined;
    if (modEntrada?.acao === "bloquear") {
      return fechar({
        texto: MENSAGEM_BLOQUEIO,
        provedorId: "moderacao",
        modeloId: "",
        usouReserva: false,
        exigeAprovacao: rota.exigeAprovacao,
        custoCentavos: 0,
        bloqueado: true,
        moderacao: { entrada: modEntrada },
        traceId: rastro.traceId,
        tokensEntrada: 0,
        tokensSaida: 0,
        ms: this.agora() - inicioTotal,
      });
    }
    const base = pedido.instrucoes ?? rota.instrucoes;
    const instrucoes = pedido.semAprendizados
      ? base
      : montarInstrucoes(base, this.deps.memoria.ativosPara(rota.tarefa));
    const parametros = pedido.parametros ?? (pedido.instrucoes ? undefined : rota.parametros);
    const alvos: Array<{ alvo: AlvoModelo; reserva: boolean }> = pedido.alvo
      ? [{ alvo: pedido.alvo, reserva: false }]
      : [{ alvo: rota.principal, reserva: false }];
    if (!pedido.alvo && rota.reserva) alvos.push({ alvo: rota.reserva, reserva: true });

    const falhas: string[] = [];
    for (const { alvo, reserva } of alvos) {
      const disp = await this.disponivel(pedido.tenantId, alvo);
      if (!disp.ok) {
        falhas.push(disp.motivo);
        continue;
      }
      const motivoReserva = reserva ? falhas.join("; ") || "principal indisponível" : undefined;
      const span = this.deps.rastreador?.iniciar({
        tenantId: pedido.tenantId,
        nome: `chat ${alvo.modeloId}`,
        tipo: "modelo",
        contexto: rastro,
        atributos: {
          "gen_ai.operation.name": "chat",
          "gen_ai.provider.name": PROVEDOR_OTEL[disp.provedor.tipo],
          "gen_ai.request.model": alvo.modeloId,
          "plataforma.provedor": alvo.provedorId,
          "plataforma.reserva": reserva,
          "plataforma.teste": teste,
          ...(parametros?.temperatura !== undefined ? { "gen_ai.request.temperature": parametros.temperatura } : {}),
          ...(parametros?.maxTokensSaida !== undefined
            ? { "gen_ai.request.max_tokens": parametros.maxTokensSaida }
            : {}),
        },
      });
      const inicio = this.agora();
      const comum = {
        tenantId: pedido.tenantId,
        tarefa: rota.tarefa,
        provedorId: alvo.provedorId,
        modeloId: alvo.modeloId,
        usouReserva: reserva,
        ...(motivoReserva ? { motivoReserva } : {}),
        ...(teste ? { teste } : {}),
        ...(pedido.empresaId ? { empresaId: pedido.empresaId } : {}),
        traceId: rastro.traceId,
        em: inicio,
      };
      try {
        const modelo = await this.deps.resolverModelo(disp.provedor, alvo.modeloId);
        const resultado = await generateText({
          model: modelo,
          system: instrucoes,
          ...(pedido.mensagens?.length ? { messages: pedido.mensagens } : { prompt: pedido.prompt! }),
          ...(parametros?.temperatura !== undefined ? { temperature: parametros.temperatura } : {}),
          ...(parametros?.maxTokensSaida !== undefined ? { maxOutputTokens: parametros.maxTokensSaida } : {}),
          ...(parametros?.topP !== undefined ? { topP: parametros.topP } : {}),
          maxRetries: 1,
        });
        const entrada = resultado.usage.inputTokens ?? 0;
        const saida = resultado.usage.outputTokens ?? 0;
        const custoCentavos = await this.custo(pedido.tenantId, alvo.modeloId, entrada, saida);
        const ms = this.agora() - inicio;
        await this.deps.registrarUso({
          ...comum,
          tokensEntrada: entrada,
          tokensSaida: saida,
          custoCentavos,
          ms,
          sucesso: true,
        });
        span?.encerrar({
          saida: resultado.text,
          atributos: {
            "gen_ai.usage.input_tokens": entrada,
            "gen_ai.usage.output_tokens": saida,
            "plataforma.custo_centavos": custoCentavos,
          },
        });
        const modSaida = moderada ? await this.moderar(ctxMod, "saida", resultado.text, cliente) : undefined;
        const bloqueado = modSaida?.acao === "bloquear";
        const revisar = modEntrada?.acao === "revisar" || modSaida?.acao === "revisar";
        return fechar({
          texto: bloqueado ? MENSAGEM_BLOQUEIO : resultado.text,
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          usouReserva: reserva,
          exigeAprovacao: rota.exigeAprovacao || revisar,
          custoCentavos,
          ...(bloqueado ? { bloqueado } : {}),
          ...(moderada ? { moderacao: { entrada: modEntrada, saida: modSaida } } : {}),
          traceId: rastro.traceId,
          tokensEntrada: entrada,
          tokensSaida: saida,
          ms: this.agora() - inicioTotal,
        });
      } catch (e) {
        const erro = e instanceof Error ? e.message : String(e);
        falhas.push(`${alvo.provedorId}/${alvo.modeloId}: ${erro}`);
        span?.encerrar({ erro });
        await this.deps.registrarUso({
          ...comum,
          tokensEntrada: 0,
          tokensSaida: 0,
          custoCentavos: 0,
          ms: this.agora() - inicio,
          sucesso: false,
          erro,
        });
      }
    }
    const erroFinal = `Nenhum modelo disponível para "${rota.tarefa}": ${falhas.join("; ")}`;
    raiz?.encerrar({ erro: erroFinal });
    throw new Error(erroFinal);
  }
}
