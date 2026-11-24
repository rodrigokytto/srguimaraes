/**
 * Rotas efetivas por tenant: a rota do ambiente (configPorAmbiente) + as alterações feitas na tela
 * (principal, reserva) + a instrução em produção. Toda alteração tem autor, motivo e histórico.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { AlvoModelo, RotaTarefa } from "./cerebro.ts";
import { auditar, idOrdenado } from "./governanca.ts";
import type { InstrucoesVersionadas } from "./instrucoes.ts";
import type { ConfigProvedor } from "./provedores.ts";
import { motivoBloqueioTarefa, type PoliticaDados } from "./provedores-catalogo.ts";

export interface AlteracaoRota {
  tarefa: string;
  principal?: AlvoModelo;
  /** null tira a reserva. */
  reserva?: AlvoModelo | null;
  alteradoPor: string;
  alteradoEm: string;
  motivo: string;
}

export interface HistoricoRota {
  em: string;
  tarefa: string;
  autor: string;
  motivo: string;
  mudanca: string;
}

const nome = (a?: AlvoModelo | null) => (a ? `${a.provedorId}/${a.modeloId}` : "sem reserva");

export class ConfiguracaoRotas {
  private readonly repo: RepositorioRegistros;
  private readonly base: RotaTarefa[];
  private readonly provedores: ConfigProvedor[];
  private readonly instrucoes: InstrucoesVersionadas;
  private readonly agora: () => number;
  private readonly provedoresExtras?: (tenantId: string) => Promise<ConfigProvedor[]>;
  private readonly politicaDe?: (tenantId: string, provedorId: string) => Promise<PoliticaDados | undefined>;

  constructor(deps: {
    repo: RepositorioRegistros;
    rotas: RotaTarefa[];
    provedores: ConfigProvedor[];
    instrucoes: InstrucoesVersionadas;
    agora?: () => number;
    provedoresExtras?: (tenantId: string) => Promise<ConfigProvedor[]>;
    politicaDe?: (tenantId: string, provedorId: string) => Promise<PoliticaDados | undefined>;
  }) {
    this.provedoresExtras = deps.provedoresExtras;
    this.politicaDe = deps.politicaDe;
    this.repo = deps.repo;
    this.base = deps.rotas;
    this.provedores = deps.provedores;
    this.instrucoes = deps.instrucoes;
    this.agora = deps.agora ?? Date.now;
  }

  tarefas() {
    return this.base.map((r) => r.tarefa);
  }

  /** Rota usada pelo Cérebro neste tenant. Sem tenant válido (testes antigos), devolve a do ambiente. */
  async efetiva(tenantId: string, tarefa: string): Promise<RotaTarefa | undefined> {
    const base = this.base.find((r) => r.tarefa === tarefa);
    if (!base) return undefined;
    let alteracao: AlteracaoRota | null = null;
    try {
      alteracao = await this.repo.transacao(tenantId, (tx) => tx.obter<AlteracaoRota>("rota", tarefa));
    } catch {
      return base;
    }
    const producao = await this.instrucoes.emProducao(tenantId, tarefa);
    const rota: RotaTarefa = { ...base };
    if (alteracao?.principal) rota.principal = alteracao.principal;
    if (alteracao && alteracao.reserva === null) delete rota.reserva;
    else if (alteracao?.reserva) rota.reserva = alteracao.reserva;
    if (producao) {
      rota.instrucoes = producao.corpo;
      rota.versaoInstrucaoId = producao.id;
      if (producao.temperatura !== undefined) rota.temperatura = producao.temperatura;
      if (producao.maxTokens !== undefined) rota.maxTokens = producao.maxTokens;
    }
    return rota;
  }

  private async validarAlvo(tenantId: string, tarefa: string, a: AlvoModelo) {
    const doTenant = this.provedoresExtras ? await this.provedoresExtras(tenantId) : [];
    if (!this.provedores.some((p) => p.id === a.provedorId) && !doTenant.some((p) => p.id === a.provedorId))
      throw new Error(`Provedor ${a.provedorId} não cadastrado.`);
    if (!a.modeloId.trim()) throw new Error("Informe o modelo.");
    const politica = this.politicaDe ? await this.politicaDe(tenantId, a.provedorId) : undefined;
    const bloqueio = politica ? motivoBloqueioTarefa(politica, tarefa) : null;
    if (bloqueio) throw new Error(bloqueio);
  }

  async alterar(
    tenantId: string,
    entrada: { tarefa: string; principal?: AlvoModelo; reserva?: AlvoModelo | null; motivo: string },
    por: string,
  ) {
    if (!this.base.some((r) => r.tarefa === entrada.tarefa)) throw new Error("Tarefa sem rota configurada.");
    if (entrada.motivo.trim().length < 3) throw new Error("Informe o motivo da alteração.");
    if (entrada.principal) await this.validarAlvo(tenantId, entrada.tarefa, entrada.principal);
    if (entrada.reserva) await this.validarAlvo(tenantId, entrada.tarefa, entrada.reserva);
    const antes = await this.efetiva(tenantId, entrada.tarefa);
    const em = new Date(this.agora()).toISOString();
    return this.repo.transacao(tenantId, async (tx) => {
      const atual = await tx.obter<AlteracaoRota>("rota", entrada.tarefa);
      const nova: AlteracaoRota = {
        tarefa: entrada.tarefa,
        ...(atual?.principal ? { principal: atual.principal } : {}),
        ...(atual?.reserva !== undefined ? { reserva: atual.reserva } : {}),
        ...(entrada.principal ? { principal: entrada.principal } : {}),
        ...(entrada.reserva !== undefined ? { reserva: entrada.reserva } : {}),
        alteradoPor: por,
        alteradoEm: em,
        motivo: entrada.motivo.trim(),
      };
      await tx.salvar("rota", entrada.tarefa, null, nova);
      const mudancas = [
        entrada.principal ? `principal ${nome(antes?.principal)} → ${nome(entrada.principal)}` : "",
        entrada.reserva !== undefined ? `reserva ${nome(antes?.reserva)} → ${nome(entrada.reserva)}` : "",
      ].filter(Boolean);
      await tx.salvar("rota_historico", idOrdenado(this.agora()), null, {
        em,
        tarefa: entrada.tarefa,
        autor: por,
        motivo: entrada.motivo.trim(),
        mudanca: mudancas.join("; ") || "sem mudança",
      } satisfies HistoricoRota);
      await auditar(tx, por, "ia.rota.alterada", entrada.tarefa, entrada.motivo.trim());
      return nova;
    });
  }

  async historico(tenantId: string, limite = 50) {
    return (await this.repo.transacao(tenantId, (tx) => tx.listar<HistoricoRota>("rota_historico")))
      .sort((a, b) => b.em.localeCompare(a.em))
      .slice(0, limite);
  }
}
