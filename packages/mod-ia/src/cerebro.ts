/**
 * Cérebro: escolhe o modelo de cada tarefa, cai para o reserva quando precisa,
 * aplica os aprendizados aprovados e registra uso e custo.
 */
import { generateText, type LanguageModel, type ModelMessage } from "ai";
import { montarInstrucoes, type MemoriaAprendizados } from "./memoria.ts";
import type { ConfigProvedor } from "./provedores.ts";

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

  private async disponivel(tenantId: string, alvo: AlvoModelo): Promise<{ ok: true; provedor: ConfigProvedor } | { ok: false; motivo: string }> {
    const provedor = this.deps.provedores.find((p) => p.id === alvo.provedorId);
    if (!provedor) return { ok: false, motivo: `provedor ${alvo.provedorId} não cadastrado` };
    if (!provedor.ativo) return { ok: false, motivo: `provedor ${provedor.nome} pausado` };
    if (provedor.limiteMensalCentavos !== undefined) {
      const gasto = await this.deps.gastoNoMes(tenantId, provedor.id);
      if (gasto >= provedor.limiteMensalCentavos) return { ok: false, motivo: `limite de gasto de ${provedor.nome} atingido` };
    }
    return { ok: true, provedor };
  }

  private custo(modeloId: string, entrada: number, saida: number): number {
    const preco = this.deps.precos[modeloId];
    if (!preco) return 0;
    return Math.round((entrada * preco.entradaPorMilhao + saida * preco.saidaPorMilhao) / 1_000_000);
  }

  async executar(pedido: PedidoCerebro): Promise<RespostaCerebro> {
    if (!pedido.prompt && !pedido.mensagens?.length) throw new Error("Informe prompt ou mensagens.");
    const rota = this.rota(pedido.tarefa);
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
          tenantId: pedido.tenantId, tarefa: rota.tarefa, provedorId: alvo.provedorId, modeloId: alvo.modeloId,
          tokensEntrada: entrada, tokensSaida: saida, custoCentavos, ms: agora() - inicio, sucesso: true, usouReserva: reserva,
        });
        return {
          texto: resultado.text,
          provedorId: alvo.provedorId,
          modeloId: alvo.modeloId,
          usouReserva: reserva,
          exigeAprovacao: rota.exigeAprovacao,
          custoCentavos,
        };
      } catch (e) {
        const erro = e instanceof Error ? e.message : String(e);
        falhas.push(`${alvo.provedorId}/${alvo.modeloId}: ${erro}`);
        await this.deps.registrarUso({
          tenantId: pedido.tenantId, tarefa: rota.tarefa, provedorId: alvo.provedorId, modeloId: alvo.modeloId,
          tokensEntrada: 0, tokensSaida: 0, custoCentavos: 0, ms: agora() - inicio, sucesso: false, erro, usouReserva: reserva,
        });
      }
    }
    throw new Error(`Nenhum modelo disponível para "${rota.tarefa}": ${falhas.join("; ")}`);
  }
}
