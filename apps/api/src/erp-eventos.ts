/**
 * Eventos do ERP pelo barramento real do `@plataforma/modulo-sdk` (outbox persistido), no lugar dos arrays em memória
 * que "entregavam" qualquer evento com 100% de sucesso.
 *
 * - O evento nasce na mesma transação da operação (registro `erp_outbox` no schema `dados`) e depois é encaminhado
 *   ao `BarramentoOutbox` com o mesmo id (idempotente). Se o encaminhamento falhar, fica pendente e a rota de
 *   reprocessamento tenta de novo; nada é dado como entregue sem ter sido.
 * - O ERP consome `otica.venda.paga` e lança a receita no razão (chave única, sem duplicar).
 * - Os eventos levam só identificadores e valores; nunca CPF, telefone, e-mail ou receita.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import type { BarramentoEventos, RegistroOutbox } from "@plataforma/modulo-sdk";
import type { FastifyInstance } from "fastify";
import { criarRotaErp, type DepsBaseErp, PERMISSOES_OPERACAO } from "./erp-operacao-base.ts";
import type { LancamentoAutomatico } from "./erp-razao.ts";

export const EVENTOS_ERP = {
  vendaRegistrada: "erp.venda.registrada",
  caixaFechado: "erp.caixa.fechado",
  estoqueMovimentado: "erp.estoque.movimentado",
  compraRecebida: "erp.compra.recebida",
  folhaFechada: "erp.folha.fechada",
} as const;

const TIPO = "erp_outbox";

export interface EventoErpGravado {
  id: string;
  tipo: string;
  empresaId: string;
  dados: Record<string, string | number | boolean | null>;
  criadoEm: string;
  encaminhado: boolean;
  erro: string | null;
}

export interface BarramentoErp {
  publicar: BarramentoEventos["publicar"];
  assinar: BarramentoEventos["assinar"];
  reprocessar?: (
    tenant: string,
    limite?: number,
    tipos?: readonly string[],
    filtro?: (registro: RegistroOutbox) => boolean,
  ) => Promise<{ selecionados: number; entregues: number; falhas: number }>;
}

export interface DepsEventosErp extends DepsBaseErp {
  /** Barramento com outbox do servidor; sem ele, os eventos ficam gravados como pendentes. */
  eventos?: BarramentoErp;
  /** Repositório onde o barramento guarda o outbox (schema `integracoes`), para mostrar o estado da entrega. */
  diarioEventos?: RepositorioRegistros;
  /** Lança no razão (receitas vindas de outros módulos). */
  lancarRazao?: (tenant: string, empresa: string, l: LancamentoAutomatico) => Promise<unknown>;
}

export class ServicoEventosErp {
  private d: DepsEventosErp;
  private agora: () => Date;
  constructor(d: DepsEventosErp) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }

  /** Grava o evento junto com a operação. Devolve o id para encaminhar depois do commit. */
  async gravarNaTransacao(
    tx: TransacaoRegistros,
    empresa: string,
    tipo: string,
    dados: EventoErpGravado["dados"],
  ): Promise<string> {
    const id = randomUUID();
    const e: EventoErpGravado = {
      id,
      tipo,
      empresaId: empresa,
      dados: { ...dados, empresaId: empresa },
      criadoEm: this.agora().toISOString(),
      encaminhado: false,
      erro: null,
    };
    await tx.salvar(TIPO, id, empresa, e);
    return id;
  }

  /** Encaminha ao barramento os eventos gravados. Falha de consumidor fica no outbox do barramento como "falhou". */
  async encaminhar(tenant: string, empresa: string, ids: string[]) {
    if (!this.d.eventos || !ids.length) return;
    for (const id of ids) {
      const e = await this.d.repositorio.transacao(tenant, (tx) => tx.obter<EventoErpGravado>(TIPO, id, empresa));
      if (!e || e.encaminhado) continue;
      let erro: string | null = null;
      try {
        await this.d.eventos.publicar(e.tipo, tenant, e.dados, { id: e.id, ocorridoEm: e.criadoEm });
      } catch (falha) {
        erro = falha instanceof Error ? falha.message.slice(0, 300) : "Falha ao entregar o evento.";
      }
      // Se o barramento gravou no outbox, o evento já é dele (mesmo que um consumidor tenha falhado e vá repetir).
      const noOutbox = this.d.diarioEventos ? (await this.estadoNoOutbox(tenant, id)) !== null : erro === null;
      await this.d.repositorio.transacao(tenant, async (tx) => {
        const atual = await tx.obter<EventoErpGravado>(TIPO, id, empresa);
        if (atual) await tx.salvar(TIPO, id, empresa, { ...atual, encaminhado: noOutbox, erro });
      });
    }
  }

  private async estadoNoOutbox(tenant: string, id: string): Promise<RegistroOutbox["estado"] | null> {
    if (!this.d.diarioEventos) return null;
    const r = await this.d.diarioEventos.transacao(tenant, (tx) => tx.obter<RegistroOutbox>("outbox", id));
    return r?.estado ?? null;
  }

  async listar(tenant: string, empresa: string, limite = 100) {
    const todos = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<EventoErpGravado>(TIPO, empresa));
    const recentes = todos.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, limite);
    const saida = [];
    for (const e of recentes) {
      const estado = e.encaminhado ? await this.estadoNoOutbox(tenant, e.id) : null;
      saida.push({ ...e, estadoEntrega: e.encaminhado ? (estado ?? "encaminhado") : "aguardando_encaminhamento" });
    }
    return saida;
  }

  /** Encaminha o que ficou pendente e pede ao barramento para repetir as entregas que falharam. */
  async reprocessar(tenant: string, empresa: string) {
    const pendentes = await this.d.repositorio.transacao(tenant, async (tx) =>
      (await tx.listar<EventoErpGravado>(TIPO, empresa)).filter((e) => !e.encaminhado).map((e) => e.id),
    );
    if (!this.d.eventos) return { configurado: false, pendentes: pendentes.length, encaminhados: 0, entregas: null };
    await this.encaminhar(tenant, empresa, pendentes);
    const restantes = await this.d.repositorio.transacao(
      tenant,
      async (tx) => (await tx.listar<EventoErpGravado>(TIPO, empresa)).filter((e) => !e.encaminhado).length,
    );
    // Só as entregas desta empresa: o outbox é do tenant inteiro.
    const daEmpresa = (r: RegistroOutbox) => (r.evento.dados as { empresaId?: unknown } | null)?.empresaId === empresa;
    const entregas = this.d.eventos.reprocessar
      ? await this.d.eventos.reprocessar(tenant, 50, Object.values(EVENTOS_ERP), daEmpresa)
      : null;
    return { configurado: true, pendentes: restantes, encaminhados: pendentes.length - restantes, entregas };
  }

  /** Assinaturas do ERP no barramento: a ótica paga uma venda, o razão recebe a receita. */
  assinar() {
    const { eventos, lancarRazao } = this.d;
    if (!eventos || !lancarRazao) return;
    eventos.assinar<{ empresaId?: string; vendaId?: string; totalCentavos?: number }>(
      "otica.venda.paga",
      async (evento) => {
        const { empresaId, vendaId, totalCentavos } = evento.dados;
        if (!empresaId || !vendaId || !Number.isSafeInteger(totalCentavos) || (totalCentavos ?? 0) <= 0) return;
        const dia = evento.ocorridoEm.slice(0, 10);
        await lancarRazao(evento.tenantId, empresaId, {
          chave: `otica:venda:${vendaId}`,
          tipo: "receita",
          categoria: "Venda de mercadorias",
          descricao: `Venda da ótica ${vendaId.slice(0, 8)}`,
          valor: (totalCentavos as number) / 100,
          vencimento: dia,
          status: "pago",
          pagoEm: evento.ocorridoEm,
          origem: "otica",
          origemId: vendaId,
        });
      },
      "erp:razao:otica-venda-paga",
    );
  }
}

export async function registrarEventosErp(app: FastifyInstance, deps: DepsEventosErp) {
  const servico = new ServicoEventosErp(deps);
  servico.assinar();
  const rota = criarRotaErp(deps, PERMISSOES_OPERACAO);
  app.get(
    "/api/admin/erp/eventos",
    rota(false, async (c) => {
      const eventos = await servico.listar(c.tenant, c.empresa);
      return {
        ok: true,
        barramentoConfigurado: Boolean(deps.eventos),
        total: eventos.length,
        eventos,
      };
    }),
  );
  app.post(
    "/api/admin/erp/eventos/reprocessar",
    rota(true, async (c, _req, reply) => {
      const r = await servico.reprocessar(c.tenant, c.empresa);
      if (!r.configurado)
        return reply.code(503).send({ ok: false, erro: "Barramento de eventos não configurado.", ...r });
      return { ok: true, ...r };
    }),
  );
  return servico;
}
