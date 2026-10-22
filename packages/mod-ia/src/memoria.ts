/**
 * Memória de aprendizados do cérebro.
 *
 * O ciclo é: observa → propõe → uma pessoa aprova → aplica → mede.
 * Só aprendizados aprovados entram nas instruções dos modelos, e valem para qualquer provedor.
 */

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
}

export class MemoriaAprendizados {
  private readonly itens = new Map<string, Aprendizado>();
  private seq = 0;

  propor(tarefa: string, texto: string, origem: string): Aprendizado {
    const texto_ = texto.trim();
    if (texto_.length < 10) throw new Error("Aprendizado muito curto para ser útil.");
    const id = `apr_${Date.now().toString(36)}_${++this.seq}`;
    const item: Aprendizado = { id, tarefa, texto: texto_, origem, status: "proposto" };
    this.itens.set(id, item);
    return item;
  }

  /** Regras fixas da diretoria entram já aprovadas. */
  regra(tarefa: string, texto: string, quem: string): Aprendizado {
    const item = this.propor(tarefa, texto, "regra da diretoria");
    return this.decidir(item.id, "aprovado", quem);
  }

  decidir(id: string, status: Exclude<StatusAprendizado, "proposto">, quem: string): Aprendizado {
    const item = this.itens.get(id);
    if (!item) throw new Error(`Aprendizado não encontrado: ${id}`);
    if (status === "aprovado" && item.status === "descartado") {
      throw new Error("Aprendizado descartado não pode ser aprovado; proponha de novo.");
    }
    const atualizado = { ...item, status, decididoPor: quem, decididoEm: new Date() };
    this.itens.set(id, atualizado);
    return atualizado;
  }

  obter(id: string): Aprendizado | undefined {
    return this.itens.get(id);
  }

  /** Recoloca um aprendizado conhecido pela fila de aprovações (ex.: após reiniciar o servidor). */
  restaurar(item: Omit<Aprendizado, "status"> & { status?: StatusAprendizado }): Aprendizado {
    const existente = this.itens.get(item.id);
    if (existente) return existente;
    const restaurado: Aprendizado = { ...item, status: item.status ?? "proposto" };
    this.itens.set(item.id, restaurado);
    return restaurado;
  }

  /** Aprova com o texto corrigido por quem revisou. */
  revisar(id: string, texto: string, quem: string): Aprendizado {
    const item = this.itens.get(id);
    if (!item) throw new Error(`Aprendizado não encontrado: ${id}`);
    const t = texto.trim();
    if (t.length < 10) throw new Error("Aprendizado muito curto para ser útil.");
    const atualizado = { ...item, texto: t, status: "aprovado" as const, decididoPor: quem, decididoEm: new Date() };
    this.itens.set(id, atualizado);
    return atualizado;
  }

  pendentes(): Aprendizado[] {
    return [...this.itens.values()].filter((i) => i.status === "proposto");
  }

  ativosPara(tarefa: string): Aprendizado[] {
    return [...this.itens.values()].filter((i) => i.status === "aprovado" && (i.tarefa === tarefa || i.tarefa === "*"));
  }
}

/** Monta as instruções finais: as da tarefa + os aprendizados aprovados. */
export function montarInstrucoes(base: string, aprendizados: Aprendizado[]): string {
  if (aprendizados.length === 0) return base;
  const lista = aprendizados.map((a) => `- ${a.texto}`).join("\n");
  return `${base}\n\nO que a empresa já aprendeu e você deve seguir:\n${lista}`;
}
