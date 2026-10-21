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
}

export interface PedidoCerebro {
  tenantId: string;
  tarefa: string;
  prompt?: string;
  mensagens?: ModelMessage[];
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

  private rota(tarefa: string): RotaTarefa {
    const rota = this.deps.rotas.find((r) => r.tarefa === tarefa);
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

  private custo(modeloId: string, entrada: number, saida: number): number {
    const preco = this.deps.precos[modeloId];
    if (!preco) return 0;
    return Math.round((entrada * preco.entradaPorMilhao + saida * preco.saidaPorMilhao) / 1_000_000);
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

  async executar(pedido: PedidoCerebro): Promise<RespostaCerebro> {
    if (!pedido.prompt && !pedido.mensagens?.length) throw new Error("Informe prompt ou mensagens.");
    const rota = this.rota(pedido.tarefa);
    const moderada = rota.moderada === true && !!this.deps.moderar;
    const cliente = moderada ? textoDoCliente(pedido) : "";
    const modEntrada = moderada ? await this.moderar("entrada", cliente) : undefined;
    if (modEntrada?.acao === "bloquear") {
      return {
        texto: MENSAGEM_BLOQUEIO,
        provedorId: "moderacao",
        modeloId: "",
        usouReserva: false,
        exigeAprovacao: rota.exigeAprovacao,
        custoCentavos: 0,
        bloqueado: true,
        moderacao: { entrada: modEntrada },
      };
    }
    const instrucoes = montarInstrucoes(rota.instrucoes, this.deps.memoria.ativosPara(rota.tarefa));
    const agora = this.deps.agora ?? (() => Date.now());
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
      try {
        const modelo = await this.deps.resolverModelo(disp.provedor, alvo.modeloId);
        const resultado = await generateText({
          model: modelo,
          system: instrucoes,
          ...(pedido.mensagens?.length ? { messages: pedido.mensagens } : { prompt: pedido.prompt! }),
          maxRetries: 1,
        });
        const entrada = resultado.usage.inputTokens ?? 0;
        const saida = resultado.usage.outputTokens ?? 0;
        const custoCentavos = this.custo(alvo.modeloId, entrada, saida);
        await this.deps.registrarUso({
          tenantId: pedido.tenantId,
          tarefa: rota.tarefa,
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          tokensEntrada: entrada,
          tokensSaida: saida,
          custoCentavos,
          ms: agora() - inicio,
          sucesso: true,
          usouReserva: reserva,
        });
        const modSaida = moderada ? await this.moderar("saida", resultado.text, cliente) : undefined;
        const bloqueado = modSaida?.acao === "bloquear";
        const revisar = modEntrada?.acao === "revisar" || modSaida?.acao === "revisar";
        return {
          texto: bloqueado ? MENSAGEM_BLOQUEIO : resultado.text,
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
        await this.deps.registrarUso({
          tenantId: pedido.tenantId,
          tarefa: rota.tarefa,
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          tokensEntrada: 0,
          tokensSaida: 0,
          custoCentavos: 0,
          ms: agora() - inicio,
          sucesso: false,
          erro,
          usouReserva: reserva,
        });
      }
    }
    throw new Error(`Nenhum modelo disponível para "${rota.tarefa}": ${falhas.join("; ")}`);
  }
}
