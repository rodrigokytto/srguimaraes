/**
 * Caixa única de aprovações do cérebro: aprendizados propostos, ações sensíveis de agentes e
 * respostas de IA que exigem revisão humana. Cada item tem evidência, diff (antes/depois),
 * prazo e trilha de auditoria. Decisões: aprovar, editar (aprova com texto alterado) ou
 * rejeitar (motivo obrigatório). Item vencido continua pendente e aparece como vencido —
 * nunca é aprovado por falta de resposta.
 *
 * Outros módulos enviam itens pelo serviço "ia.aprovacoes" e recebem a decisão pelo
 * tratador registrado para o tipo de referência.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { trechoSeguro } from "./mascara.ts";

export class ErroAprovacao extends Error {}

export type TipoAprovacao = "aprendizado" | "acao_agente" | "resposta_ia";
export type StatusAprovacao = "pendente" | "aprovado" | "editado" | "rejeitado";
export type AcaoDecisao = "aprovar" | "editar" | "rejeitar";

export interface ItemAprovacao {
  id: string;
  tipo: TipoAprovacao;
  titulo: string;
  /** Quem pediu: agente, módulo ou tarefa. */
  origem: string;
  evidencias: string[];
  antes?: string;
  depois?: string;
  /** Módulo e id do objeto, para devolver a decisão a quem pediu. */
  referencia?: { modulo: string; id: string };
  /** Dados curtos para quem recebe a decisão (ex.: tarefa do aprendizado). */
  dados?: Record<string, string>;
  prazoEm: string;
  status: StatusAprovacao;
  decisao?: { por: string; em: string; acao: AcaoDecisao; motivo?: string; texto?: string };
  auditoria: Array<{ em: string; por: string; acao: string; detalhe?: string }>;
  criadoEm: string;
}

export interface NovoItemAprovacao {
  tipo: TipoAprovacao;
  titulo: string;
  origem: string;
  evidencias?: string[];
  antes?: string;
  depois?: string;
  referencia?: { modulo: string; id: string };
  dados?: Record<string, string>;
  /** Horas até o prazo (padrão 48). */
  prazoHoras?: number;
}

export type TratadorDecisao = (tenantId: string, item: ItemAprovacao) => Promise<void>;

/** Serviço exposto aos outros módulos como "ia.aprovacoes". */
export interface ServicoAprovacoes {
  enviar(tenantId: string, item: NovoItemAprovacao, por: string): Promise<ItemAprovacao>;
  consultar(tenantId: string, id: string): Promise<ItemAprovacao | null>;
  aoDecidir(modulo: string, tratador: TratadorDecisao): void;
}
export const NOME_SERVICO_APROVACOES = "ia.aprovacoes";

export class FilaAprovacoes implements ServicoAprovacoes {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  private readonly tratadores = new Map<string, TratadorDecisao>();

  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }

  aoDecidir(modulo: string, tratador: TratadorDecisao): void {
    this.tratadores.set(modulo, tratador);
  }

  async enviar(tenantId: string, novo: NovoItemAprovacao, por: string): Promise<ItemAprovacao> {
    if (novo.titulo.trim().length < 3) throw new ErroAprovacao("Informe um título.");
    const agora = this.agora();
    // Texto guardado na fila é mascarado: a evidência mostra o caso, não o dado pessoal.
    const item: ItemAprovacao = {
      id: randomUUID(),
      tipo: novo.tipo,
      titulo: trechoSeguro(novo.titulo, 200),
      origem: novo.origem,
      evidencias: (novo.evidencias ?? []).map((e) => trechoSeguro(e, 1000)).slice(0, 20),
      ...(novo.antes !== undefined ? { antes: trechoSeguro(novo.antes, 6000) } : {}),
      ...(novo.depois !== undefined ? { depois: trechoSeguro(novo.depois, 6000) } : {}),
      ...(novo.referencia ? { referencia: novo.referencia } : {}),
      ...(novo.dados ? { dados: novo.dados } : {}),
      prazoEm: new Date(agora.getTime() + (novo.prazoHoras ?? 48) * 3_600_000).toISOString(),
      status: "pendente",
      auditoria: [{ em: agora.toISOString(), por, acao: "enviado" }],
      criadoEm: agora.toISOString(),
    };
    await this.repo.transacao(tenantId, (tx) => tx.salvar("aprovacao", item.id, null, item));
    return item;
  }

  async consultar(tenantId: string, id: string): Promise<ItemAprovacao | null> {
    return this.repo.transacao(tenantId, (tx) => tx.obter<ItemAprovacao>("aprovacao", id));
  }

  async listar(tenantId: string, filtro: { status?: StatusAprovacao[] } = {}) {
    const agora = this.agora().toISOString();
    const lista = await this.repo.transacao(tenantId, (tx) => tx.listar<ItemAprovacao>("aprovacao"));
    return lista
      .filter((i) => !filtro.status?.length || filtro.status.includes(i.status))
      .map((i) => ({ ...i, vencido: i.status === "pendente" && i.prazoEm < agora }))
      .sort((a, b) =>
        a.status === "pendente" && b.status === "pendente"
          ? a.prazoEm.localeCompare(b.prazoEm)
          : b.criadoEm.localeCompare(a.criadoEm),
      );
  }

  async decidir(
    tenantId: string,
    id: string,
    decisao: { acao: AcaoDecisao; motivo?: string; texto?: string },
    por: string,
  ): Promise<ItemAprovacao> {
    if (decisao.acao === "rejeitar" && (decisao.motivo ?? "").trim().length < 5)
      throw new ErroAprovacao("Rejeição exige motivo.");
    if (decisao.acao === "editar" && (decisao.texto ?? "").trim().length < 3)
      throw new ErroAprovacao("Informe o texto editado.");
    const item = await this.repo.transacao(tenantId, async (tx) => {
      const atual = await tx.obter<ItemAprovacao>("aprovacao", id);
      if (!atual) throw new ErroAprovacao("Item de aprovação não encontrado.");
      if (atual.status !== "pendente") throw new ErroAprovacao("Este item já foi decidido.");
      const em = this.agora().toISOString();
      const decidido: ItemAprovacao = {
        ...atual,
        status: decisao.acao === "aprovar" ? "aprovado" : decisao.acao === "editar" ? "editado" : "rejeitado",
        decisao: {
          por,
          em,
          acao: decisao.acao,
          ...(decisao.motivo ? { motivo: decisao.motivo.trim() } : {}),
          ...(decisao.texto ? { texto: decisao.texto.trim() } : {}),
        },
        ...(decisao.acao === "editar" ? { depois: decisao.texto!.trim() } : {}),
        auditoria: [
          ...atual.auditoria,
          { em, por, acao: decisao.acao, ...(decisao.motivo ? { detalhe: decisao.motivo.trim() } : {}) },
        ],
      };
      await tx.salvar("aprovacao", id, null, decidido);
      return decidido;
    });
    const tratador = item.referencia ? this.tratadores.get(item.referencia.modulo) : undefined;
    if (tratador) {
      try {
        await tratador(tenantId, item);
      } catch (e) {
        // A decisão vale; a falha de quem recebe fica registrada para ser refeita.
        await this.repo.transacao(tenantId, async (tx) => {
          const atual = await tx.obter<ItemAprovacao>("aprovacao", id);
          if (!atual) return;
          atual.auditoria.push({
            em: this.agora().toISOString(),
            por: "sistema",
            acao: "falha_ao_aplicar",
            detalhe: e instanceof Error ? e.message : String(e),
          });
          await tx.salvar("aprovacao", id, null, atual);
        });
      }
    }
    return item;
  }
}
