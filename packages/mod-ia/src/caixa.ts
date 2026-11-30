/**
 * Caixa única de aprovações (padrão agent-inbox): aprendizados propostos, ações sensíveis que a
 * moderação mandou revisar, mudanças de instrução em produção e publicações nas redes sociais. Cada item tem evidência, diff,
 * prazo e as decisões Aprovar / Editar / Rejeitar com motivo, tudo auditado.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { LinhaDiff } from "./diff.ts";
import { auditar } from "./governanca.ts";
import { mascarar } from "./mascara.ts";

export type TipoItemCaixa = "aprendizado" | "acao_sensivel" | "instrucao" | "publicacao_rede";
export type EstadoItemCaixa = "pendente" | "aprovado" | "editado" | "rejeitado";
export type DecisaoCaixa = "aprovar" | "editar" | "rejeitar";

export interface ItemCaixa {
  id: string;
  tipo: TipoItemCaixa;
  titulo: string;
  tarefa: string;
  /** Por que o item existe: origem do aprendizado, decisão da moderação, motivo do pedido. Mascarada. */
  evidencia: string;
  /** Texto proposto (aprendizado, resposta do agente). Mascarado para quem não tem ia.ver_conteudo. */
  proposta: string;
  diff?: LinhaDiff[];
  solicitante: string;
  criadoEm: string;
  prazo: string;
  estado: EstadoItemCaixa;
  /** Aprovação precisa ser de outra pessoa (mudança de instrução em produção). */
  exigeOutraPessoa: boolean;
  decisao?: { por: string; em: string; motivo: string; textoEditado?: string };
  ref: {
    aprendizadoId?: string;
    versaoId?: string;
    acao?: "promover" | "reverter";
    rastroId?: string;
    /** Publicação nas redes que espera aprovação humana (apps/api/src/redes-publicacao-direta.ts). */
    publicacaoId?: string;
    empresaId?: string;
  };
  conteudo?: { proposta: string };
  exemplo?: boolean;
}

export type AplicarDecisao = (
  tenantId: string,
  item: ItemCaixa,
  decisao: DecisaoCaixa,
  por: string,
  texto?: string,
) => Promise<void>;

export class CaixaAprovacao {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => number;
  private readonly aplicadores = new Map<TipoItemCaixa, AplicarDecisao>();

  constructor(repo: RepositorioRegistros, agora: () => number = Date.now) {
    this.repo = repo;
    this.agora = agora;
  }

  /** Quem efetiva a decisão de cada tipo (memória de aprendizados, versões de instrução). */
  aoDecidir(tipo: TipoItemCaixa, aplicar: AplicarDecisao) {
    this.aplicadores.set(tipo, aplicar);
  }

  async solicitar(
    tenantId: string,
    item: Omit<ItemCaixa, "id" | "criadoEm" | "prazo" | "estado" | "conteudo"> & { prazoHoras?: number },
  ): Promise<ItemCaixa> {
    const t = this.agora();
    const { prazoHoras = 72, ...resto } = item;
    const novo: ItemCaixa = {
      ...resto,
      id: randomUUID(),
      evidencia: mascarar(item.evidencia).slice(0, 2000),
      proposta: mascarar(item.proposta).slice(0, 8000),
      conteudo: { proposta: item.proposta.slice(0, 8000) },
      criadoEm: new Date(t).toISOString(),
      prazo: new Date(t + prazoHoras * 3_600_000).toISOString(),
      estado: "pendente",
    };
    await this.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("caixa", novo.id, null, novo);
      await auditar(tx, item.solicitante, `ia.caixa.${item.tipo}.solicitado`, novo.id);
    });
    return novo;
  }

  async listar(tenantId: string, verConteudo: boolean, estado?: EstadoItemCaixa) {
    const agora = new Date(this.agora()).toISOString();
    return (await this.repo.transacao(tenantId, (tx) => tx.listar<ItemCaixa>("caixa")))
      .filter((i) => !estado || i.estado === estado)
      .map(({ conteudo, ...i }) => ({
        ...i,
        ...(verConteudo && conteudo ? { proposta: conteudo.proposta } : {}),
        vencido: i.estado === "pendente" && i.prazo < agora,
      }))
      .sort(
        (a, b) =>
          (a.estado === "pendente" ? 0 : 1) - (b.estado === "pendente" ? 0 : 1) || a.prazo.localeCompare(b.prazo),
      );
  }

  async obter(tenantId: string, id: string) {
    return this.repo.transacao(tenantId, (tx) => tx.obter<ItemCaixa>("caixa", id));
  }

  async decidir(tenantId: string, id: string, decisao: DecisaoCaixa, por: string, motivo: string, texto?: string) {
    const item = await this.obter(tenantId, id);
    if (!item) throw new Error("Item não encontrado na caixa.");
    if (item.estado !== "pendente") throw new Error("Este item já foi decidido.");
    if ((decisao === "rejeitar" || decisao === "editar") && motivo.trim().length < 3)
      throw new Error("Informe o motivo da decisão.");
    if (decisao === "editar" && (!texto || texto.trim().length < 10)) throw new Error("Informe o texto editado.");
    if (decisao === "editar" && item.tipo === "instrucao")
      throw new Error("Para mudar a instrução, crie uma nova versão.");
    if (item.exigeOutraPessoa && decisao !== "rejeitar" && item.solicitante === por)
      throw new Error("A aprovação precisa ser de outra pessoa, não de quem pediu.");
    await this.aplicadores.get(item.tipo)?.(tenantId, item, decisao, por, texto);
    const estado: EstadoItemCaixa = decisao === "aprovar" ? "aprovado" : decisao === "editar" ? "editado" : "rejeitado";
    const atualizado: ItemCaixa = {
      ...item,
      estado,
      decisao: {
        por,
        em: new Date(this.agora()).toISOString(),
        motivo: motivo.trim(),
        ...(decisao === "editar" && texto ? { textoEditado: mascarar(texto) } : {}),
      },
    };
    await this.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("caixa", id, null, atualizado);
      await auditar(tx, por, `ia.caixa.${item.tipo}.${estado}`, id, motivo.trim() || undefined);
    });
    return atualizado;
  }

  /**
   * Aprova ou rejeita vários itens de uma vez. Cada item passa pela mesma regra de `decidir` e ganha a própria
   * linha de auditoria; a falha de um (já decidido, exige outra pessoa, não encontrado) não desfaz os outros.
   * "Editar" fica de fora: o texto editado é sempre de um item só.
   */
  async decidirLote(
    tenantId: string,
    ids: string[],
    decisao: Exclude<DecisaoCaixa, "editar">,
    por: string,
    motivo: string,
  ): Promise<ResultadoLoteCaixa> {
    const unicos = [...new Set(ids)];
    if (unicos.length === 0) throw new Error("Selecione ao menos um item.");
    if (unicos.length > 100) throw new Error("Decida no máximo 100 itens por vez.");
    const resultados: ResultadoLoteCaixa["resultados"] = [];
    for (const id of unicos) {
      try {
        const item = await this.decidir(tenantId, id, decisao, por, motivo);
        resultados.push({ id, ok: true, estado: item.estado });
      } catch (e) {
        resultados.push({ id, ok: false, erro: e instanceof Error ? e.message : String(e) });
      }
    }
    return {
      decididos: resultados.filter((r) => r.ok).length,
      falhas: resultados.filter((r) => !r.ok).length,
      resultados,
    };
  }
}

export interface ResultadoLoteCaixa {
  decididos: number;
  falhas: number;
  resultados: { id: string; ok: boolean; estado?: EstadoItemCaixa; erro?: string }[];
}
