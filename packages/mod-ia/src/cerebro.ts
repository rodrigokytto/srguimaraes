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

  /** Rota efetiva da tarefa para o tenant. */
  async rotaDe(tenantId: string, tarefa: string): Promise<RotaTarefa> {
    const efetiva = this.deps.resolverRota ? await this.deps.resolverRota(tenantId, tarefa) : undefined;
    const rota = efetiva ?? this.deps.rotas.find((r) => r.tarefa === tarefa);
    if (!rota) throw new Error(`Nenhuma rota de IA configurada para a tarefa "${tarefa}".`);
    return rota;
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
    const rota = await this.rotaDe(pedido.tenantId, pedido.tarefa);
    const agora = this.deps.agora ?? (() => Date.now());
    const origem = pedido.origem ?? "producao";
    const textoEntrada = textoDoCliente(pedido);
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
