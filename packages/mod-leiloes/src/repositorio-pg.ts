import { type Banco, comTenant } from "@plataforma/db";
import { and, desc, eq, sql } from "drizzle-orm";
import type { RepositorioLeiloes } from "./repositorio.ts";
import { acompanhamentos, buscasSalvas, fontesExternas, importacoes, oportunidades } from "./schema.ts";
import type { Acompanhamento, BuscaSalva, FonteExterna, FonteLeilao, Importacao, Oportunidade } from "./tipos.ts";

type Json = Record<string, unknown>;
const LOTE = 500;

/** Datas viram texto ISO no jsonb; na volta, voltam a ser Date. */
function paraJson(o: Oportunidade): Json {
  const { id: _i, tenantId: _t, ...resto } = o;
  return {
    ...resto,
    primeiraVezEm: o.primeiraVezEm.toISOString(),
    atualizadoEm: o.atualizadoEm.toISOString(),
    saiuEm: o.saiuEm?.toISOString() ?? null,
    dataLeilao: o.dataLeilao?.toISOString() ?? null,
    historicoPreco: o.historicoPreco.map((h) => ({ em: h.em.toISOString(), preco: h.preco })),
  };
}

function deJson(id: string, tenantId: string, d: Json): Oportunidade {
  const data = (v: unknown) => (v ? new Date(v as string) : null);
  return {
    ...(d as unknown as Oportunidade),
    id,
    tenantId,
    primeiraVezEm: new Date(d.primeiraVezEm as string),
    atualizadoEm: new Date(d.atualizadoEm as string),
    saiuEm: data(d.saiuEm),
    dataLeilao: data(d.dataLeilao),
    historicoPreco: ((d.historicoPreco as { em: string; preco: number }[]) ?? []).map((h) => ({
      em: new Date(h.em),
      preco: h.preco,
    })),
    detalhes: d.detalhes
      ? (() => {
          const x = d.detalhes as Record<string, unknown>;
          return {
            ...(x as unknown as NonNullable<Oportunidade["detalhes"]>),
            consultadoEm: new Date(x.consultadoEm as string),
            primeiroLeilao: data(x.primeiroLeilao),
            segundoLeilao: data(x.segundoLeilao),
          };
        })()
      : null,
  };
}

/** Implementação em Postgres (schema "leiloes"), sempre com RLS por tenant (comTenant). */
export class RepositorioPostgresLeiloes implements RepositorioLeiloes {
  private readonly banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }

  async listarOportunidades(tenantId: string) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select({ id: oportunidades.id, dados: oportunidades.dados })
        .from(oportunidades)
        .where(eq(oportunidades.tenantId, tenantId)),
    );
    return linhas.map((l) => deJson(l.id, tenantId, l.dados as Json));
  }

  async salvarOportunidades(tenantId: string, lista: Oportunidade[]) {
    for (let i = 0; i < lista.length; i += LOTE) {
      const valores = lista
        .slice(i, i + LOTE)
        .filter((o) => o.tenantId === tenantId)
        .map((o) => ({
          id: o.id,
          tenantId,
          fonte: o.fonte,
          codigoFonte: o.codigoFonte,
          uf: o.uf,
          cidade: o.cidade,
          ativo: o.ativo,
          preco: o.preco.toFixed(2),
          dados: paraJson(o),
          atualizadoEm: o.atualizadoEm,
        }));
      if (!valores.length) continue;
      await comTenant(this.banco, tenantId, (tx) =>
        tx
          .insert(oportunidades)
          .values(valores)
          .onConflictDoUpdate({
            target: oportunidades.id,
            set: {
              uf: sql`excluded.uf`,
              cidade: sql`excluded.cidade`,
              ativo: sql`excluded.ativo`,
              preco: sql`excluded.preco`,
              dados: sql`excluded.dados`,
              atualizadoEm: sql`excluded.atualizado_em`,
            },
          }),
      );
    }
  }

  async listarBuscas(tenantId: string) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx.select().from(buscasSalvas).where(eq(buscasSalvas.tenantId, tenantId)).orderBy(buscasSalvas.nome),
    );
    return linhas.map((l) => ({ ...l, filtros: l.filtros as BuscaSalva["filtros"] }));
  }

  async salvarBusca(busca: BuscaSalva) {
    await comTenant(this.banco, busca.tenantId, (tx) =>
      tx
        .insert(buscasSalvas)
        .values(busca)
        .onConflictDoUpdate({
          target: buscasSalvas.id,
          set: { nome: busca.nome, filtros: busca.filtros, ultimaVerificacao: busca.ultimaVerificacao },
        }),
    );
    return busca;
  }

  async removerBusca(tenantId: string, id: string) {
    await comTenant(this.banco, tenantId, (tx) =>
      tx.delete(buscasSalvas).where(and(eq(buscasSalvas.tenantId, tenantId), eq(buscasSalvas.id, id))),
    );
  }

  async listarAcompanhamentos(tenantId: string) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx.select().from(acompanhamentos).where(eq(acompanhamentos.tenantId, tenantId)),
    );
    return linhas.map(
      (l) =>
        ({
          ...l,
          situacao: l.situacao as Acompanhamento["situacao"],
          checklist: l.checklist as Acompanhamento["checklist"],
          parametros: l.parametros as Acompanhamento["parametros"],
        }) satisfies Acompanhamento,
    );
  }

  async salvarAcompanhamento(a: Acompanhamento) {
    await comTenant(this.banco, a.tenantId, (tx) =>
      tx
        .insert(acompanhamentos)
        .values(a)
        .onConflictDoUpdate({
          target: [acompanhamentos.tenantId, acompanhamentos.oportunidadeId],
          set: {
            situacao: a.situacao,
            checklist: a.checklist,
            parametros: a.parametros,
            nota: a.nota,
            atualizadoEm: a.atualizadoEm,
            atualizadoPor: a.atualizadoPor,
          },
        }),
    );
    return a;
  }

  async listarImportacoes(tenantId: string, limite = 20) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(importacoes)
        .where(eq(importacoes.tenantId, tenantId))
        .orderBy(desc(importacoes.inicio))
        .limit(limite),
    );
    return linhas.map((l) => ({ ...l, fonte: l.fonte as FonteLeilao, erros: l.erros as string[] }));
  }

  async salvarImportacao(i: Importacao) {
    await comTenant(this.banco, i.tenantId, (tx) => tx.insert(importacoes).values(i));
  }

  async listarFontesExternas(tenantId: string) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx.select().from(fontesExternas).where(eq(fontesExternas.tenantId, tenantId)).orderBy(fontesExternas.nome),
    );
    return linhas.map((l) => ({
      ...l,
      origem: l.origem as FonteExterna["origem"],
      formato: l.formato as FonteExterna["formato"],
    }));
  }

  async salvarFonteExterna(f: FonteExterna) {
    await comTenant(this.banco, f.tenantId, (tx) =>
      tx
        .insert(fontesExternas)
        .values(f)
        .onConflictDoUpdate({
          target: fontesExternas.id,
          set: {
            nome: f.nome,
            origem: f.origem,
            url: f.url,
            formato: f.formato,
            ativa: f.ativa,
            ultimaColeta: f.ultimaColeta,
            ultimoResultado: f.ultimoResultado,
          },
        }),
    );
    return f;
  }

  async removerFonteExterna(tenantId: string, id: string) {
    await comTenant(this.banco, tenantId, (tx) =>
      tx.delete(fontesExternas).where(and(eq(fontesExternas.tenantId, tenantId), eq(fontesExternas.id, id))),
    );
  }
}
