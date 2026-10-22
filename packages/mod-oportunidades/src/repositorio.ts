import type { Criterio, EventoAuditoria, LoteImportacao, Oportunidade } from "./tipos.ts";

/** Operações dentro de uma transação de um tenant e uma empresa. */
export interface TransacaoOportunidades {
  listarOportunidades(): Promise<Oportunidade[]>;
  obterOportunidade(id: string): Promise<Oportunidade | null>;
  salvarOportunidade(o: Oportunidade): Promise<void>;
  listarLotes(): Promise<LoteImportacao[]>;
  salvarLote(l: LoteImportacao): Promise<void>;
  listarCriterios(usuarioId: string): Promise<Criterio[]>;
  salvarCriterio(c: Criterio): Promise<void>;
  removerCriterio(usuarioId: string, id: string): Promise<boolean>;
  registrarAuditoria(e: EventoAuditoria): Promise<void>;
  listarAuditoria(oportunidadeId: string | null): Promise<EventoAuditoria[]>;
}

export interface RepositorioOportunidades {
  readonly modo: "memoria" | "postgres";
  /** Tudo ou nada: o commit só vale se o bloco inteiro concluir. */
  transacao<T>(tenantId: string, empresaId: string, bloco: (tx: TransacaoOportunidades) => Promise<T>): Promise<T>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validarIds(tenantId: string, empresaId: string) {
  if (!UUID.test(tenantId)) throw new Error("Tenant inválido.");
  if (!UUID.test(empresaId)) throw new Error("Empresa inválida.");
}

interface Estado {
  oportunidades: Map<string, Oportunidade>;
  lotes: Map<string, LoteImportacao>;
  criterios: Map<string, Criterio>;
  auditoria: EventoAuditoria[];
}

/** Repositório em memória (desenvolvimento e piloto sem banco). Transações serializadas por tenant+empresa. */
export class RepositorioOportunidadesMemoria implements RepositorioOportunidades {
  readonly modo = "memoria" as const;
  private estados = new Map<string, Estado>();
  private filas = new Map<string, Promise<void>>();

  async transacao<T>(
    tenantId: string,
    empresaId: string,
    bloco: (tx: TransacaoOportunidades) => Promise<T>,
  ): Promise<T> {
    validarIds(tenantId, empresaId);
    const chave = `${tenantId}|${empresaId}`;
    const anterior = this.filas.get(chave) ?? Promise.resolve();
    let liberar!: () => void;
    const vez = new Promise<void>((r) => {
      liberar = r;
    });
    const fila = anterior.then(() => vez);
    this.filas.set(chave, fila);
    await anterior;
    const atual = this.estados.get(chave);
    const copia: Estado = atual
      ? structuredClone(atual)
      : { oportunidades: new Map(), lotes: new Map(), criterios: new Map(), auditoria: [] };
    try {
      const resultado = await bloco({
        listarOportunidades: async () => structuredClone([...copia.oportunidades.values()]),
        obterOportunidade: async (id) => structuredClone(copia.oportunidades.get(id) ?? null),
        salvarOportunidade: async (o) => {
          copia.oportunidades.set(o.id, structuredClone(o));
        },
        listarLotes: async () =>
          structuredClone([...copia.lotes.values()].sort((a, b) => b.importadoEm.localeCompare(a.importadoEm))),
        salvarLote: async (l) => {
          copia.lotes.set(l.id, structuredClone(l));
        },
        listarCriterios: async (usuarioId) =>
          structuredClone([...copia.criterios.values()].filter((c) => c.usuarioId === usuarioId)),
        salvarCriterio: async (c) => {
          copia.criterios.set(c.id, structuredClone(c));
        },
        removerCriterio: async (usuarioId, id) => {
          if (copia.criterios.get(id)?.usuarioId !== usuarioId) return false;
          return copia.criterios.delete(id);
        },
        registrarAuditoria: async (e) => {
          copia.auditoria.push(structuredClone(e));
        },
        listarAuditoria: async (oportunidadeId) =>
          structuredClone(
            copia.auditoria
              .filter((e) => oportunidadeId === null || e.oportunidadeId === oportunidadeId)
              .sort((a, b) => b.em.localeCompare(a.em)),
          ),
      });
      this.estados.set(chave, copia);
      return structuredClone(resultado);
    } finally {
      liberar();
      if (this.filas.get(chave) === fila) this.filas.delete(chave);
    }
  }
}
