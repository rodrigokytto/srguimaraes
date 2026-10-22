/**
 * Versões de instrução por tarefa (ideia do Agenta: versão → revisão → ambiente), no formato dotprompt.
 * Estados: rascunho → revisao → producao (a anterior vira "arquivada"). Promover e reverter passam
 * pela caixa de aprovação e precisam de uma segunda pessoa.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { CaixaAprovacao, ItemCaixa } from "./caixa.ts";
import { diffLinhas, type LinhaDiff } from "./diff.ts";
import { type Dotprompt, lerDotprompt } from "./dotprompt.ts";
import { auditar } from "./governanca.ts";

export type EstadoVersao = "rascunho" | "revisao" | "producao" | "arquivada";

export interface VersaoInstrucao {
  id: string;
  tarefa: string;
  numero: number;
  fonte: string;
  corpo: string;
  modelo?: string;
  temperatura?: number;
  maxTokens?: number;
  esquemaSaida?: Record<string, unknown>;
  estado: EstadoVersao;
  autor: string;
  notas: string;
  criadaEm: string;
  historico: Array<{ em: string; acao: string; por: string; motivo?: string }>;
  exemplo?: boolean;
}

export class InstrucoesVersionadas {
  private readonly repo: RepositorioRegistros;
  private readonly caixa: CaixaAprovacao;
  private readonly agora: () => number;

  constructor(repo: RepositorioRegistros, caixa: CaixaAprovacao, agora: () => number = Date.now) {
    this.repo = repo;
    this.caixa = caixa;
    this.agora = agora;
    caixa.aoDecidir("instrucao", async (t, item, decisao, por) => {
      if (decisao === "aprovar" && item.ref.versaoId) await this.efetivar(t, item, por);
    });
  }

  async listar(tenantId: string, tarefa?: string): Promise<VersaoInstrucao[]> {
    return (await this.repo.transacao(tenantId, (tx) => tx.listar<VersaoInstrucao>("instrucao")))
      .filter((v) => !tarefa || v.tarefa === tarefa)
      .sort((a, b) => a.tarefa.localeCompare(b.tarefa) || b.numero - a.numero);
  }

  async obter(tenantId: string, id: string) {
    const v = await this.repo.transacao(tenantId, (tx) => tx.obter<VersaoInstrucao>("instrucao", id));
    if (!v) throw new Error("Versão de instrução não encontrada.");
    return v;
  }

  async emProducao(tenantId: string, tarefa: string): Promise<VersaoInstrucao | undefined> {
    return (await this.listar(tenantId, tarefa)).find((v) => v.estado === "producao");
  }

  async criar(
    tenantId: string,
    entrada: { tarefa: string; fonte: string; autor: string; notas?: string; exemplo?: boolean },
  ): Promise<VersaoInstrucao> {
    const lido: Dotprompt = lerDotprompt(entrada.fonte);
    const em = new Date(this.agora()).toISOString();
    return this.repo.transacao(tenantId, async (tx) => {
      const existentes = (await tx.listar<VersaoInstrucao>("instrucao")).filter((v) => v.tarefa === entrada.tarefa);
      const v: VersaoInstrucao = {
        id: randomUUID(),
        tarefa: entrada.tarefa,
        numero: existentes.reduce((m, x) => Math.max(m, x.numero), 0) + 1,
        fonte: entrada.fonte.replace(/\r\n/g, "\n"),
        corpo: lido.corpo,
        ...(lido.modelo ? { modelo: lido.modelo } : {}),
        ...(lido.temperatura !== undefined ? { temperatura: lido.temperatura } : {}),
        ...(lido.maxTokens !== undefined ? { maxTokens: lido.maxTokens } : {}),
        ...(lido.esquemaSaida ? { esquemaSaida: lido.esquemaSaida } : {}),
        estado: "rascunho",
        autor: entrada.autor,
        notas: entrada.notas ?? "",
        criadaEm: em,
        historico: [{ em, acao: "criada", por: entrada.autor }],
        ...(entrada.exemplo ? { exemplo: true } : {}),
      };
      await tx.salvar("instrucao", v.id, null, v);
      await auditar(tx, entrada.autor, "ia.instrucao.criada", v.id);
      return v;
    });
  }

  async diff(tenantId: string, deId: string, paraId: string): Promise<LinhaDiff[]> {
    const [de, para] = await Promise.all([this.obter(tenantId, deId), this.obter(tenantId, paraId)]);
    return diffLinhas(de.fonte, para.fonte);
  }

  async enviarRevisao(tenantId: string, id: string, por: string) {
    return this.mudar(tenantId, id, por, (v) => {
      if (v.estado !== "rascunho") throw new Error("Só rascunho vai para revisão.");
      return "revisao";
    });
  }

  /** Pede para colocar uma versão em revisão em produção; outra pessoa aprova na caixa. */
  async solicitarPromocao(tenantId: string, id: string, solicitante: string, motivo: string): Promise<ItemCaixa> {
    if (motivo.trim().length < 3) throw new Error("Informe o motivo da promoção.");
    const v = await this.obter(tenantId, id);
    if (v.estado !== "revisao") throw new Error("Só versão em revisão pode ir para produção.");
    const atual = await this.emProducao(tenantId, v.tarefa);
    return this.caixa.solicitar(tenantId, {
      tipo: "instrucao",
      titulo: `Promover ${v.tarefa} v${v.numero} para produção`,
      tarefa: v.tarefa,
      evidencia: motivo,
      proposta: v.fonte,
      diff: diffLinhas(atual?.fonte ?? "", v.fonte),
      solicitante,
      exigeOutraPessoa: true,
      ref: { versaoId: v.id, acao: "promover" },
    });
  }

  /** Pede para voltar a produção para uma versão arquivada (reverter). */
  async solicitarReversao(tenantId: string, id: string, solicitante: string, motivo: string): Promise<ItemCaixa> {
    if (motivo.trim().length < 3) throw new Error("Informe o motivo da reversão.");
    const v = await this.obter(tenantId, id);
    if (v.estado !== "arquivada") throw new Error("Só é possível reverter para uma versão que já esteve em produção.");
    const atual = await this.emProducao(tenantId, v.tarefa);
    return this.caixa.solicitar(tenantId, {
      tipo: "instrucao",
      titulo: `Reverter ${v.tarefa} para v${v.numero}`,
      tarefa: v.tarefa,
      evidencia: motivo,
      proposta: v.fonte,
      diff: diffLinhas(atual?.fonte ?? "", v.fonte),
      solicitante,
      exigeOutraPessoa: true,
      ref: { versaoId: v.id, acao: "reverter" },
    });
  }

  /** Efetiva a promoção ou reversão aprovada (chamado pela caixa no mesmo tenant). */
  async efetivar(tenantId: string, item: ItemCaixa, por: string) {
    const alvo = await this.obter(tenantId, item.ref.versaoId!);
    const permitido = item.ref.acao === "reverter" ? "arquivada" : "revisao";
    if (alvo.estado !== permitido) throw new Error("A versão mudou de estado depois do pedido; peça de novo.");
    const em = new Date(this.agora()).toISOString();
    await this.repo.transacao(tenantId, async (tx) => {
      for (const v of await tx.listar<VersaoInstrucao>("instrucao"))
        if (v.tarefa === alvo.tarefa && v.estado === "producao")
          await tx.salvar("instrucao", v.id, null, {
            ...v,
            estado: "arquivada",
            historico: [...v.historico, { em, acao: "arquivada", por, motivo: item.titulo }],
          });
      await tx.salvar("instrucao", alvo.id, null, {
        ...alvo,
        estado: "producao",
        historico: [
          ...alvo.historico,
          {
            em,
            acao: item.ref.acao === "reverter" ? "revertida para produção" : "promovida",
            por,
            motivo: item.evidencia,
          },
        ],
      });
      await auditar(tx, por, `ia.instrucao.${item.ref.acao ?? "promover"}`, alvo.id, `pedido por ${item.solicitante}`);
    });
  }

  private async mudar(
    tenantId: string,
    id: string,
    por: string,
    regra: (v: VersaoInstrucao) => EstadoVersao,
  ): Promise<VersaoInstrucao> {
    return this.repo.transacao(tenantId, async (tx) => {
      const v = await tx.obter<VersaoInstrucao>("instrucao", id);
      if (!v) throw new Error("Versão de instrução não encontrada.");
      const estado = regra(v);
      const em = new Date(this.agora()).toISOString();
      const novo = { ...v, estado, historico: [...v.historico, { em, acao: estado, por }] };
      await tx.salvar("instrucao", id, null, novo);
      await auditar(tx, por, `ia.instrucao.${estado}`, id);
      return novo;
    });
  }
}
