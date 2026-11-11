import { sql } from "drizzle-orm";
import { type Banco, comTenant } from "./conexao.ts";

export interface TransacaoRegistros {
  obter<T>(tipo: string, id: string, empresaId?: string): Promise<T | null>;
  obterRegistro<T>(tipo: string, id: string): Promise<{ empresaId: string | null; valor: T } | null>;
  listar<T>(tipo: string, empresaId?: string): Promise<T[]>;
  salvar<T>(tipo: string, id: string, empresaId: string | null, valor: T): Promise<void>;
  remover(tipo: string, id: string, empresaId?: string): Promise<void>;
}
export interface RepositorioRegistros {
  readonly modo: "memoria" | "postgres";
  transacao<T>(tenantId: string, executar: (tx: TransacaoRegistros) => Promise<T>): Promise<T>;
}
const validarTenant = (id: string) => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error("Tenant inválido.");
};
const ehUuidValido = (id: string | null | undefined): id is string =>
  typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
type Linha = { tipo: string; id: string; empresaId: string | null; valor: unknown };

/** Transação serializada por tenant: o commit é visível somente se o bloco inteiro concluir. */
export class RegistrosMemoria implements RepositorioRegistros {
  readonly modo = "memoria" as const;
  private dados = new Map<string, Map<string, Linha>>();
  private filas = new Map<string, Promise<void>>();
  async transacao<T>(tenantId: string, executar: (tx: TransacaoRegistros) => Promise<T>): Promise<T> {
    validarTenant(tenantId);
    const anterior = this.filas.get(tenantId) ?? Promise.resolve();
    let liberar!: () => void;
    const vez = new Promise<void>((r) => {
      liberar = r;
    });
    const fila = anterior.then(() => vez);
    this.filas.set(tenantId, fila);
    await anterior;
    const copia = new Map([...(this.dados.get(tenantId) ?? [])].map(([k, v]) => [k, structuredClone(v)]));
    try {
      const resultado = await executar({
        obter: async <V>(tipo: string, id: string, empresaId?: string) => {
          const linha = copia.get(JSON.stringify([tipo, id]));
          return structuredClone(
            linha && (!empresaId || linha.empresaId === empresaId) ? linha.valor : null,
          ) as V | null;
        },
        obterRegistro: async <V>(tipo: string, id: string) => {
          const linha = copia.get(JSON.stringify([tipo, id]));
          return linha ? { empresaId: linha.empresaId, valor: structuredClone(linha.valor) as V } : null;
        },
        listar: async <V>(tipo: string, empresaId?: string) =>
          [...copia.values()]
            .filter((l) => l.tipo === tipo && (!empresaId || l.empresaId === empresaId))
            .map((l) => structuredClone(l.valor) as V),
        salvar: async <V>(tipo: string, id: string, empresaId: string | null, valor: V) => {
          copia.set(JSON.stringify([tipo, id]), { tipo, id, empresaId, valor: structuredClone(valor) });
        },
        remover: async (tipo: string, id: string, empresaId?: string) => {
          const chave = JSON.stringify([tipo, id]);
          const linha = copia.get(chave);
          if (linha && (!empresaId || linha.empresaId === empresaId)) {
            copia.delete(chave);
          }
        },
      });
      this.dados.set(tenantId, copia);
      return structuredClone(resultado);
    } finally {
      liberar();
      if (this.filas.get(tenantId) === fila) this.filas.delete(tenantId);
    }
  }
}

/** Schemas que guardam registros genéricos (um por módulo). Acrescente aqui ao criar um módulo novo. */
export type SchemaRegistro =
  | "crm"
  | "dados"
  | "fiscal"
  | "integracoes"
  | "acesso"
  | "automacao"
  | "portal"
  | "otica"
  | "construtora"
  | "canais"
  | "documentos"
  | "credito"
  | "ia"
  | "leiloes";

/** Cada módulo possui seu schema e suas políticas RLS. Não lê tabelas de outro módulo. */
export class RegistrosPostgres implements RepositorioRegistros {
  readonly modo = "postgres" as const;
  private tabela;
  private banco: Banco;
  private schema: SchemaRegistro;
  constructor(banco: Banco, schema: SchemaRegistro) {
    this.banco = banco;
    this.schema = schema;
    this.tabela = sql.identifier(schema);
  }
  async transacao<T>(tenantId: string, executar: (tx: TransacaoRegistros) => Promise<T>): Promise<T> {
    validarTenant(tenantId);
    return comTenant(this.banco, tenantId, async (banco) => {
      // Serializa as decisões do módulo por tenant, inclusive numeração e idempotência.
      await banco.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`${this.schema}:${tenantId}`}, 0))`);
      return executar({
        obter: async <V>(tipo: string, id: string, empresaId?: string) => {
          const filtro = ehUuidValido(empresaId) ? sql`and empresa_id=${empresaId}::uuid` : sql``;
          const r = await banco.execute(
            sql`select payload from ${this.tabela}.registro where tenant_id=${tenantId}::uuid and tipo=${tipo} and id=${id} ${filtro}`,
          );
          return (r.rows[0]?.payload ?? null) as V | null;
        },
        obterRegistro: async <V>(tipo: string, id: string) => {
          const r = await banco.execute(
            sql`select empresa_id, payload from ${this.tabela}.registro where tenant_id=${tenantId}::uuid and tipo=${tipo} and id=${id}`,
          );
          const linha = r.rows[0] as { empresa_id?: string | null; payload?: V } | undefined;
          return linha ? { empresaId: linha.empresa_id ?? null, valor: linha.payload as V } : null;
        },
        listar: async <V>(tipo: string, empresaId?: string) => {
          const filtro = ehUuidValido(empresaId) ? sql`and empresa_id=${empresaId}::uuid` : sql``;
          const r = await banco.execute(
            sql`select payload from ${this.tabela}.registro where tenant_id=${tenantId}::uuid and tipo=${tipo} ${filtro} order by id`,
          );
          return r.rows.map((l) => l.payload as V);
        },
        salvar: async <V>(tipo: string, id: string, empresaId: string | null, valor: V) => {
          const empUuid = ehUuidValido(empresaId) ? sql`${empresaId}::uuid` : sql`null`;
          await banco.execute(
            sql`insert into ${this.tabela}.registro (tenant_id,tipo,id,empresa_id,payload) values (${tenantId}::uuid,${tipo},${id},${empUuid},${JSON.stringify(valor)}::jsonb) on conflict (tenant_id,tipo,id) do update set empresa_id=excluded.empresa_id,payload=excluded.payload,atualizado_em=now()`,
          );
        },
        remover: async (tipo: string, id: string, empresaId?: string) => {
          const filtro = ehUuidValido(empresaId) ? sql`and empresa_id=${empresaId}::uuid` : sql``;
          await banco.execute(
            sql`delete from ${this.tabela}.registro where tenant_id=${tenantId}::uuid and tipo=${tipo} and id=${id} ${filtro}`,
          );
        },
      });
    });
  }
}
