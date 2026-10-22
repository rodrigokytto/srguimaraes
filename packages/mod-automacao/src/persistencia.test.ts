import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MotorAutomacao } from "./motor.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000002",
  OUTRO = "00000000-0000-4000-8000-000000000003";
describe("Checkpoints persistentes", () => {
  let pg: PGlite;
  // A inicialização do PostgreSQL em WASM varia com os recursos do CI. O teste
  // das regras mantém o limite padrão; somente a preparação tem janela própria.
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_registros.sql", import.meta.url), "utf8"));
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });
  it("outra instância retoma checkpoint e RLS protege a fila", async () => {
    const repo = () => new RegistrosPostgres(drizzle(pg) as unknown as Banco, "automacao");
    let chamadas = 0;
    const ferramentas = [
      {
        id: "ler",
        permissao: "ler",
        risco: "leitura" as const,
        idempotente: true,
        executar: async () => ({ chamada: ++chamadas }),
      },
    ];
    const fluxos = [
      {
        id: "teste",
        versao: 1,
        nome: "Teste",
        descricao: "Teste persistente",
        passos: [
          { id: "primeiro", ferramenta: "ler" },
          { id: "segundo", ferramenta: "ler" },
        ],
      },
    ];
    const a = new MotorAutomacao(repo(), fluxos, ferramentas);
    const j = await a.enfileirar(
      { tenantId: T, empresaId: E, site: "teste", ator: "teste", permissoes: ["ler"] },
      "teste",
      "persistente",
    );
    await a.processarUma(T, E);
    const b = new MotorAutomacao(repo(), fluxos, ferramentas);
    expect((await b.obter(T, E, j.id))?.passo).toBe(1);
    await b.processarUma(T, E);
    expect((await b.obter(T, E, j.id))?.estado).toBe("concluida");
    expect(chamadas).toBe(2);
    expect(await b.listar(OUTRO, E)).toEqual([]);
    await pg.exec(
      "CREATE ROLE executor_restrito;GRANT USAGE ON SCHEMA automacao TO executor_restrito;GRANT SELECT,INSERT ON automacao.registro TO executor_restrito;SET ROLE executor_restrito;",
    );
    await pg.query("select set_config('app.tenant_id',$1,false)", [OUTRO]);
    expect((await pg.query("select * from automacao.registro")).rows).toHaveLength(0);
    await expect(
      pg.query("insert into automacao.registro(tenant_id,tipo,id,payload) values($1,'teste','invasao','{}')", [T]),
    ).rejects.toThrow();
    await pg.exec("RESET ROLE");
  });
});

it("ponte Harvey retoma registros em outra instância Postgres", async () => {
  const { ComercialHarvey } = await import("./harvey.ts");
  const pg = new PGlite();
  try {
    await pg.exec(readFileSync(new URL("../migrations/0001_registros.sql", import.meta.url), "utf8"));
    const repo = () => new RegistrosPostgres(drizzle(pg) as unknown as Banco, "automacao");
    await new ComercialHarvey(repo()).importar(
      T,
      E,
      [{ id: "externo", company: "Empresa de Teste", source_url: "https://example.org" }],
      "teste",
    );
    const registros = await new ComercialHarvey(repo()).listar(T, E);
    expect(registros).toHaveLength(1);
    expect(registros[0]?.nome).toBe("Empresa de Teste");
    expect(await new ComercialHarvey(repo()).listar(OUTRO, E)).toEqual([]);
  } finally {
    await pg.close();
  }
}, 30_000);
