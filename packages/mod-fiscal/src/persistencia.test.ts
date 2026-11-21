import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosMemoria, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { ServicoRecibos } from "./documentos.ts";

const T1 = "00000000-0000-4000-8000-000000000001";
const T2 = "00000000-0000-4000-8000-000000000002";
const E = "00000000-0000-4000-8000-000000000011";
describe("Persistência dos módulos do grupo", () => {
  let pg: PGlite;
  let repo: RegistrosPostgres;
  beforeAll(async () => {
    pg = new PGlite();
    for (const modulo of ["dados", "fiscal", "integracoes"])
      await pg.exec(
        readFileSync(new URL(`../../mod-${modulo}/migrations/0001_registros.sql`, import.meta.url), "utf8"),
      );
    repo = new RegistrosPostgres(drizzle(pg) as unknown as Banco, "fiscal");
  }, 60_000);
  it("persiste documentos e isola tenants com a mesma chave", async () => {
    await repo.transacao(T1, (tx) => tx.salvar("teste", "mesma-chave", E, { valor: 1 }));
    await repo.transacao(T2, (tx) => tx.salvar("teste", "mesma-chave", E, { valor: 2 }));
    expect(await repo.transacao(T1, (tx) => tx.obter("teste", "mesma-chave"))).toEqual({ valor: 1 });
    expect(await repo.transacao(T2, (tx) => tx.obter("teste", "mesma-chave"))).toEqual({ valor: 2 });
  });
  it("reverte transação com erro em memória e em Postgres", async () => {
    for (const r of [repo, new RegistrosMemoria()]) {
      await expect(
        r.transacao(T1, async (tx) => {
          await tx.salvar("rollback", "teste", E, { segredo: "teste" });
          throw new Error("falha");
        }),
      ).rejects.toThrow("falha");
      expect(await r.transacao(T1, (tx) => tx.obter("rollback", "teste"))).toBeNull();
    }
  });
  it("não permite alterar o registro persistido por referência mutável", async () => {
    const r = new RegistrosMemoria();
    await r.transacao(T1, (tx) => tx.salvar("a", "b", E, { valor: 1 }));
    const lido = await r.transacao(T1, (tx) => tx.obter<{ valor: number }>("a", "b"));
    lido!.valor = 2;
    expect((await r.transacao(T1, (tx) => tx.obter<{ valor: number }>("a", "b")))?.valor).toBe(1);
  });
  it("numera recibos em transações persistentes sem duplicação", async () => {
    const s = new ServicoRecibos(repo, true, () => new Date("2026-10-21T15:00:00Z"));
    const dados = {
      chave: "persistencia-1",
      emitente: { nome: "Empresa fictícia", cnpj: "11222333000181" },
      pagador: { nome: "Pessoa fictícia", documento: "00000001244" },
      valorCentavos: 1234,
      referente: "Teste persistente de recibo",
      competencia: "2026-10",
      categoria: "outro" as const,
    };
    const d = await s.criar(T1, E, "teste", dados);
    const confirmado = await s.confirmar(T1, E, "teste", d.id, {
      pagoEm: "2026-10-21",
      comprovante: "COMPROVANTE-FICTICIO",
    });
    const outraInstancia = new ServicoRecibos(new RegistrosPostgres(drizzle(pg) as unknown as Banco, "fiscal"), true);
    expect((await outraInstancia.obter(T1, E, d.id))?.numero).toBe(confirmado.numero);
    expect(await outraInstancia.listar(T2, E)).toEqual([]);
  });
  it("RLS barra acesso direto sem depender dos filtros da aplicação", async () => {
    await pg.exec(
      "CREATE ROLE grupo_app; GRANT USAGE ON SCHEMA fiscal TO grupo_app; GRANT SELECT, INSERT, UPDATE ON fiscal.registro TO grupo_app; SET ROLE grupo_app;",
    );
    try {
      await pg.query("select set_config('app.tenant_id', $1, false)", [T1]);
      const lista = await pg.query<{ tenant_id: string }>("select tenant_id from fiscal.registro");
      expect(lista.rows.every((r) => r.tenant_id === T1)).toBe(true);
      await expect(
        pg.query(
          "insert into fiscal.registro(tenant_id,tipo,id,empresa_id,payload) values($1,'proibido','x',$2,'{}')",
          [T2, E],
        ),
      ).rejects.toThrow();
    } finally {
      await pg.exec("RESET ROLE");
    }
  });
});
