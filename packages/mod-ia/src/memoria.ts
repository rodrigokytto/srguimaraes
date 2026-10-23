/**
 * Memória de aprendizados do cérebro.
 *
 * O ciclo é: observa → propõe → uma pessoa aprova → aplica → mede.
 * Só aprendizados aprovados entram nas instruções dos modelos, e valem para qualquer provedor.
 */

import { randomUUID } from "node:crypto";

export type StatusAprendizado = "proposto" | "aprovado" | "descartado" | "desligado";

export interface Aprendizado {
  id: string;
  /** Tarefa a que se aplica (ex.: "atendimento_whatsapp") ou "*" para todas. */
  tarefa: string;
  texto: string;
  /** De onde veio: "regra da diretoria", "47 conversas", "correção do atendente"… */
  origem: string;
  status: StatusAprendizado;
  decididoPor?: string;
  decididoEm?: Date;
  /** Tenant que propôs; sem tenant, vale para todos (regras da instalação). */
  tenantId?: string;
}

export class MemoriaAprendizados {
  private readonly itens = new Map<string, Aprendizado>();

  propor(tarefa: string, texto: string, origem: string, tenantId?: string): Aprendizado {
    const texto_ = texto.trim();
    if (texto_.length < 10) throw new Error("Aprendizado muito curto para ser útil.");
    const id = `apr_${randomUUID()}`;
    const item: Aprendizado = {
      id,
      tarefa,
      texto: texto_,
      origem,
      status: "proposto",
      ...(tenantId ? { tenantId } : {}),
    };
    this.itens.set(id, item);
    return item;
  }

  /** Regras fixas da diretoria entram já aprovadas. */
  regra(tarefa: string, texto: string, quem: string): Aprendizado {
    const item = this.propor(tarefa, texto, "regra da diretoria");
    return this.decidir(item.id, "aprovado", quem);
  }

  /** Recoloca um aprendizado já decidido e gravado no banco (depois de reiniciar o servidor). */
  restaurar(item: Aprendizado): void {
    if (!this.itens.has(item.id)) this.itens.set(item.id, item);
  }

  obter(id: string): Aprendizado | undefined {
    return this.itens.get(id);
  }

  /** Troca o texto de um aprendizado ainda proposto (decisão "Editar" da caixa de aprovação). */
  editar(id: string, texto: string, tenantId?: string): Aprendizado {
    const item = this.itens.get(id);
    if (!item || item.tenantId !== tenantId) throw new Error("Aprendizado não encontrado.");
    if (item?.status !== "proposto") throw new Error("Só aprendizado proposto pode ser editado.");
    if (texto.trim().length < 10) throw new Error("Aprendizado muito curto para ser útil.");
    const atualizado: Aprendizado = { ...item, texto: texto.trim() };
    this.itens.set(id, atualizado);
    return atualizado;
  }

  decidir(id: string, status: Exclude<StatusAprendizado, "proposto">, quem: string, tenantId?: string): Aprendizado {
    const item = this.itens.get(id);
    if (!item || item.tenantId !== tenantId) throw new Error("Aprendizado não encontrado.");
    if (status === "aprovado" && item.status === "descartado") {
      throw new Error("Aprendizado descartado não pode ser aprovado; proponha de novo.");
    }
    const atualizado = { ...item, status, decididoPor: quem, decididoEm: new Date() };
    this.itens.set(id, atualizado);
    return atualizado;
  }

  /** Pendentes; com tenant, só os daquele tenant e os da instalação. */
  pendentes(tenantId?: string): Aprendizado[] {
    return [...this.itens.values()].filter(
      (i) => i.status === "proposto" && (!tenantId || !i.tenantId || i.tenantId === tenantId),
    );
  }

  ativosPara(tarefa: string, tenantId?: string): Aprendizado[] {
    return [...this.itens.values()].filter(
      (i) =>
        i.status === "aprovado" &&
        (i.tarefa === tarefa || i.tarefa === "*") &&
        (!i.tenantId || !tenantId || i.tenantId === tenantId),
    );
  }
}

/** Monta as instruções finais: as da tarefa + os aprendizados aprovados. */
export function montarInstrucoes(base: string, aprendizados: Aprendizado[]): string {
  if (aprendizados.length === 0) return base;
  const lista = aprendizados.map((a) => `- ${a.texto}`).join("\n");
  return `${base}\n\nO que a empresa já aprendeu e você deve seguir:\n${lista}`;
}
