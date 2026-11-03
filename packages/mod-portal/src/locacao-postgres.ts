import { type Banco, comTenant } from "@plataforma/db";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  type ContratoLocacao,
  dadosLocacao,
  type RepositorioLocacao,
  type TransacaoLocacao,
} from "./locacao-cadastro.ts";
import { contratosLocacao as contratos, eventosLocacao as eventos, partesLocacao as partes } from "./locacao-schema.ts";
import type { EscopoPortal } from "./tipos-bancarios.ts";
export class LocacoesPostgres implements RepositorioLocacao {
  readonly modo = "postgres" as const;
  private banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }
  transacao<T>(e: EscopoPortal, fn: (tx: TransacaoLocacao) => Promise<T>) {
    return comTenant(this.banco, e.tenant, async (db) => {
      await db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`locacao:${e.tenant}:${e.empresa}`},0))`);
      const escopo = (t: typeof contratos | typeof partes | typeof eventos) =>
        and(eq(t.tenantId, e.tenant), eq(t.empresaId, e.empresa));
      async function montar(l: typeof contratos.$inferSelect): Promise<ContratoLocacao> {
        const ps = await db
          .select({ pessoaId: partes.pessoaId, papel: partes.papel, percentualRepasse: partes.percentualRepasse })
          .from(partes)
          .where(and(escopo(partes), eq(partes.contratoId, l.id)))
          .orderBy(asc(partes.ordem));
        const { tenantId: _, empresaId: __, id, revisao, estado: ___, criadoPor, criadoEm, atualizadoEm, ...dados } = l;
        return {
          ...dadosLocacao.parse({ ...dados, partes: ps }),
          id,
          revisao,
          estado: "rascunho",
          criadoPor,
          criadoEm,
          atualizadoEm,
        };
      }
      return fn({
        listar: async () =>
          Promise.all(
            (
              await db
                .select()
                .from(contratos)
                .where(escopo(contratos))
                .orderBy(desc(contratos.atualizadoEm))
                .limit(100)
            ).map(montar),
          ),
        pesquisar: async (d) => {
          const filtro = and(escopo(contratos), sql`position(lower(${d.texto}) in lower(${contratos.referencia})) > 0`);
          const [contagem] = await db.select({ total: sql<number>`count(*)::int` }).from(contratos).where(filtro);
          const linhas = await db
            .select()
            .from(contratos)
            .where(filtro)
            .orderBy(desc(contratos.atualizadoEm), desc(contratos.id))
            .limit(d.tamanho)
            .offset((d.pagina - 1) * d.tamanho);
          return { total: contagem?.total ?? 0, itens: await Promise.all(linhas.map(montar)) };
        },
        obter: async (id) => {
          const [r] = await db
            .select()
            .from(contratos)
            .where(and(escopo(contratos), eq(contratos.id, id)));
          return r ? montar(r) : null;
        },
        salvar: async (c) => {
          const { partes: ps, ...d } = c;
          await db
            .insert(contratos)
            .values({ ...d, tenantId: e.tenant, empresaId: e.empresa })
            .onConflictDoUpdate({ target: [contratos.tenantId, contratos.empresaId, contratos.id], set: d });
          await db.delete(partes).where(and(escopo(partes), eq(partes.contratoId, c.id)));
          if (ps.length)
            await db
              .insert(partes)
              .values(
                ps.map((p, ordem) => ({ ...p, ordem, contratoId: c.id, tenantId: e.tenant, empresaId: e.empresa })),
              );
        },
        auditar: async (a) => {
          await db.insert(eventos).values({ ...a, tenantId: e.tenant, empresaId: e.empresa });
        },
        historico: async (id) =>
          (
            await db
              .select()
              .from(eventos)
              .where(and(escopo(eventos), eq(eventos.contratoId, id)))
              .orderBy(desc(eventos.em))
              .limit(50)
          ).map(({ tenantId: _, empresaId: __, ...a }) => a),
      });
    });
  }
}
