import { type Banco, comTenant } from "@plataforma/db";
import { sql } from "drizzle-orm";
import { type RepositorioOportunidades, type TransacaoOportunidades, validarIds } from "./repositorio.ts";
import type { Criterio, EventoAuditoria, LoteImportacao, Oportunidade } from "./tipos.ts";

/**
 * Repositório Postgres do schema `oportunidades` (migration em ../migrations).
 * Toda consulta roda em `comTenant`; o RLS filtra o tenant mesmo se uma consulta esquecer o filtro.
 */
export class RepositorioOportunidadesPostgres implements RepositorioOportunidades {
  readonly modo = "postgres" as const;
  private readonly banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }

  async transacao<T>(
    tenantId: string,
    empresaId: string,
    bloco: (tx: TransacaoOportunidades) => Promise<T>,
  ): Promise<T> {
    validarIds(tenantId, empresaId);
    return comTenant(this.banco, tenantId, async (b) => {
      // Importações e decisões da mesma empresa acontecem uma de cada vez.
      await b.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`oportunidades:${tenantId}:${empresaId}`}, 0))`,
      );
      const escopo = sql`tenant_id=${tenantId}::uuid and empresa_id=${empresaId}::uuid`;
      const payloads = async <V>(consulta: ReturnType<typeof sql>) =>
        (await b.execute(consulta)).rows.map((l) => l.payload as V);
      return bloco({
        listarOportunidades: () =>
          payloads<Oportunidade>(sql`select payload from oportunidades.oportunidade where ${escopo} order by id`),
        obterOportunidade: async (id) => {
          if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
          const [o] = await payloads<Oportunidade>(
            sql`select payload from oportunidades.oportunidade where ${escopo} and id=${id}::uuid`,
          );
          return o ?? null;
        },
        salvarOportunidade: async (o) => {
          await b.execute(sql`insert into oportunidades.oportunidade
            (tenant_id, empresa_id, id, fonte, chave, uf, cidade, situacao_lista, status, payload)
            values (${tenantId}::uuid, ${empresaId}::uuid, ${o.id}::uuid, ${o.fonte}, ${o.chave}, ${o.uf}, ${o.cidade},
              ${o.situacaoLista}, ${o.analise.status}, ${JSON.stringify(o)}::jsonb)
            on conflict (tenant_id, empresa_id, id) do update set
              uf=excluded.uf, cidade=excluded.cidade, situacao_lista=excluded.situacao_lista,
              status=excluded.status, payload=excluded.payload, atualizado_em=now()`);
        },
        listarLotes: () =>
          payloads<LoteImportacao>(
            sql`select payload from oportunidades.lote_importacao where ${escopo} order by importado_em desc`,
          ),
        salvarLote: async (l) => {
          await b.execute(sql`insert into oportunidades.lote_importacao (tenant_id, empresa_id, id, fonte, importado_em, payload)
            values (${tenantId}::uuid, ${empresaId}::uuid, ${l.id}::uuid, ${l.fonte}, ${l.importadoEm}::timestamptz, ${JSON.stringify(l)}::jsonb)
            on conflict (tenant_id, empresa_id, id) do update set payload=excluded.payload`);
        },
        listarCriterios: (usuarioId) =>
          payloads<Criterio>(
            sql`select payload from oportunidades.criterio where ${escopo} and usuario_id=${usuarioId} order by id`,
          ),
        salvarCriterio: async (c) => {
          await b.execute(sql`insert into oportunidades.criterio (tenant_id, empresa_id, id, usuario_id, payload)
            values (${tenantId}::uuid, ${empresaId}::uuid, ${c.id}::uuid, ${c.usuarioId}, ${JSON.stringify(c)}::jsonb)
            on conflict (tenant_id, empresa_id, id) do update set payload=excluded.payload
            where oportunidades.criterio.usuario_id=excluded.usuario_id`);
        },
        removerCriterio: async (usuarioId, id) => {
          if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
          const r = await b.execute(
            sql`delete from oportunidades.criterio where ${escopo} and id=${id}::uuid and usuario_id=${usuarioId} returning id`,
          );
          return r.rows.length > 0;
        },
        registrarAuditoria: async (e) => {
          await b.execute(sql`insert into oportunidades.auditoria (tenant_id, empresa_id, id, oportunidade_id, em, payload)
            values (${tenantId}::uuid, ${empresaId}::uuid, ${e.id}::uuid, ${e.oportunidadeId}::uuid, ${e.em}::timestamptz, ${JSON.stringify(e)}::jsonb)`);
        },
        listarAuditoria: (oportunidadeId) =>
          payloads<EventoAuditoria>(
            oportunidadeId
              ? sql`select payload from oportunidades.auditoria where ${escopo} and oportunidade_id=${oportunidadeId}::uuid order by em desc, id`
              : sql`select payload from oportunidades.auditoria where ${escopo} order by em desc, id limit 500`,
          ),
      });
    });
  }
}
