import { sql } from "drizzle-orm";
import { type Banco, comTenant } from "./conexao.ts";

export type CursorRegistros = { ordem: string; id: string };
export type OpcoesPaginaRegistros = {
  vinculo: { campo: string; valor: string };
  campoOrdem: string;
  limite: number;
  antes?: CursorRegistros;
  de?: string;
  ate?: string;
  iguais?: Record<string, string | number | boolean>;
  colecao?: { campo: string; presente: boolean };
};
export type PaginaRegistros<T> = { itens: { id: string; valor: T }[]; proximo: CursorRegistros | null };
function validarPagina(o: OpcoesPaginaRegistros) {
  if (!Number.isInteger(o.limite) || o.limite < 1 || o.limite > 50) throw new Error("Tamanho de página inválido.");
  for (const campo of [
    o.vinculo.campo,
    o.campoOrdem,
    ...Object.keys(o.iguais ?? {}),
    ...(o.colecao ? [o.colecao.campo] : []),
  ]) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(campo)) throw new Error("Campo de consulta inválido.");
  }
}
// Nomes são validados acima; valores permanecem parametrizados. Expressão literal permite o índice funcional.
const campoTexto = (campo: string) => sql.raw(`(payload->>'${campo}') COLLATE "C"`);
function pagina<T>(linhas: { id: string; valor: T; ordem: string }[], limite: number): PaginaRegistros<T> {
  const itens = linhas.slice(0, limite);
  const ultimo = itens.at(-1);
  return {
    itens: itens.map(({ id, valor }) => ({ id, valor })),
    proximo: linhas.length > limite && ultimo ? { id: ultimo.id, ordem: ultimo.ordem } : null,
  };
}

/**
 * Todos os registros de um vínculo, página a página: o filtro (vínculo e atributos) roda no banco, sem carregar
 * os demais registros da empresa. Use quando o conjunto filtrado é pequeno mas o tipo inteiro pode crescer.
 */
export async function listarPorVinculo<T>(
  tx: Pick<TransacaoRegistros, "paginaPorVinculo">,
  tipo: string,
  empresaId: string,
  opcoes: Omit<OpcoesPaginaRegistros, "limite" | "antes">,
): Promise<T[]> {
  const todos: T[] = [];
  let antes: CursorRegistros | undefined;
  do {
    const p: PaginaRegistros<T> = await tx.paginaPorVinculo<T>(tipo, empresaId, { ...opcoes, limite: 50, antes });
    for (const i of p.itens) todos.push(i.valor);
    antes = p.proximo ?? undefined;
  } while (antes);
  return todos;
}

export interface TransacaoRegistros {
  obter<T>(tipo: string, id: string, empresaId?: string): Promise<T | null>;
  obterRegistro<T>(tipo: string, id: string): Promise<{ empresaId: string | null; valor: T } | null>;
  listar<T>(tipo: string, empresaId?: string): Promise<T[]>;
  paginaPorVinculo<T>(tipo: string, empresaId: string, opcoes: OpcoesPaginaRegistros): Promise<PaginaRegistros<T>>;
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
        paginaPorVinculo: async <V>(tipo: string, empresaId: string, o: OpcoesPaginaRegistros) => {
          validarPagina(o);
          const linhas = [...copia.values()]
            .filter((l) => l.tipo === tipo && l.empresaId === empresaId)
            .flatMap((l) => {
              const v = l.valor as Record<string, unknown>;
              const ordem = v[o.campoOrdem];
              if (typeof ordem !== "string" || v[o.vinculo.campo] !== o.vinculo.valor) return [];
              if ((o.de && ordem < o.de) || (o.ate && ordem >= o.ate)) return [];
              if (o.antes && !(ordem < o.antes.ordem || (ordem === o.antes.ordem && l.id < o.antes.id))) return [];
              if (Object.entries(o.iguais ?? {}).some(([k, valor]) => v[k] !== valor)) return [];
              if (
                o.colecao &&
                (Array.isArray(v[o.colecao.campo]) && (v[o.colecao.campo] as unknown[]).length > 0) !==
                  o.colecao.presente
              )
                return [];
              return [{ id: l.id, valor: structuredClone(v) as V, ordem }];
            })
            .sort((a, b) =>
              a.ordem === b.ordem ? (a.id === b.id ? 0 : a.id > b.id ? -1 : 1) : a.ordem > b.ordem ? -1 : 1,
            );
          return pagina(linhas, o.limite);
        },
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
          const filtro = empresaId ? sql`and empresa_id=${empresaId}::uuid` : sql``;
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
          const filtro = empresaId ? sql`and empresa_id=${empresaId}::uuid` : sql``;
          const r = await banco.execute(
            sql`select payload from ${this.tabela}.registro where tenant_id=${tenantId}::uuid and tipo=${tipo} ${filtro} order by id`,
          );
          return r.rows.map((l) => l.payload as V);
        },
        paginaPorVinculo: async <V>(tipo: string, empresaId: string, o: OpcoesPaginaRegistros) => {
          validarPagina(o);
          const ordem = campoTexto(o.campoOrdem);
          const vinculo = campoTexto(o.vinculo.campo);
          const filtros = [
            sql`tenant_id=${tenantId}::uuid`,
            sql`empresa_id=${empresaId}::uuid`,
            sql`tipo=${tipo}`,
            sql`${vinculo}=${o.vinculo.valor}`,
          ];
          if (o.de) filtros.push(sql`${ordem} >= ${o.de}`);
          if (o.ate) filtros.push(sql`${ordem} < ${o.ate}`);
          if (o.antes) filtros.push(sql`(${ordem}, id COLLATE "C") < (${o.antes.ordem}, ${o.antes.id})`);
          if (o.iguais && Object.keys(o.iguais).length)
            filtros.push(sql`payload @> ${JSON.stringify(o.iguais)}::jsonb`);
          if (o.colecao) {
            const colecao = sql.raw(`payload->'${o.colecao.campo}'`);
            filtros.push(
              sql`(case when jsonb_typeof(${colecao})='array' then jsonb_array_length(${colecao}) else 0 end > 0) = ${o.colecao.presente}`,
            );
          }
          const r = await banco.execute(
            sql`select id, payload, ${ordem} as ordem from ${this.tabela}.registro where ${sql.join(filtros, sql` and `)} order by ${ordem} desc, id COLLATE "C" desc limit ${o.limite + 1}`,
          );
          return pagina(
            r.rows.map((l) => ({ id: l.id as string, valor: l.payload as V, ordem: l.ordem as string })),
            o.limite,
          );
        },
        salvar: async <V>(tipo: string, id: string, empresaId: string | null, valor: V) => {
          await banco.execute(
            sql`insert into ${this.tabela}.registro (tenant_id,tipo,id,empresa_id,payload) values (${tenantId}::uuid,${tipo},${id},${empresaId}::uuid,${JSON.stringify(valor)}::jsonb) on conflict (tenant_id,tipo,id) do update set empresa_id=excluded.empresa_id,payload=excluded.payload,atualizado_em=now()`,
          );
        },
        remover: async (tipo: string, id: string, empresaId?: string) => {
          const filtro = empresaId ? sql`and empresa_id=${empresaId}::uuid` : sql``;
          await banco.execute(
            sql`delete from ${this.tabela}.registro where tenant_id=${tenantId}::uuid and tipo=${tipo} and id=${id} ${filtro}`,
          );
        },
      });
    });
  }
}
