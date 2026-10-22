import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CaixaAprovacao } from "./caixa.ts";
import { GovernancaIA } from "./governanca.ts";
import { InstrucoesVersionadas } from "./instrucoes.ts";

const T = "00000000-0000-4000-8000-0000000000b1";
const OUTRO = "00000000-0000-4000-8000-0000000000b2";

describe("schema ia no Postgres (PGlite)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_ia.sql", import.meta.url), "utf8"));
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });

  it("grava chamada, agregado, span e versão; outra instância lê; RLS isola o tenant", async () => {
    const repo = () => new RegistrosPostgres(drizzle(pg) as unknown as Banco, "ia");
    const gov = new GovernancaIA(repo());
    await gov.registrar({
      tenantId: T,
      tarefa: "copiloto",
      origem: "producao",
      rota: "principal",
      provedorId: "vertex",
      modeloId: "gemini-3.5-flash",
      tokensEntrada: 1000,
      tokensSaida: 200,
      custoExatoCentavos: 0.432,
      inicioEm: Date.now() - 500,
      fimEm: Date.now(),
      sucesso: true,
      entrada: "Quantos imóveis temos?",
      saida: "Temos 120.",
      bloqueado: false,
    });
    const caixa = new CaixaAprovacao(repo());
    const v = await new InstrucoesVersionadas(repo(), caixa).criar(T, {
      tarefa: "copiloto",
      fonte: "Responda com a fonte de cada número.",
      autor: "ana",
    });
    const outra = new GovernancaIA(repo());
    expect((await outra.visaoGeral(T, 1)).custoCentavos).toBeCloseTo(0.432);
    expect((await outra.listarRastros(T))[0]).toMatchObject({ spans: 1, tokens: 1200 });
    expect(await new InstrucoesVersionadas(repo(), new CaixaAprovacao(repo())).listar(T)).toEqual([
      expect.objectContaining({ id: v.id, numero: 1 }),
    ]);
    expect((await outra.visaoGeral(OUTRO, 1)).chamadas).toBe(0);

    await pg.exec(
      "CREATE ROLE ia_restrito;GRANT USAGE ON SCHEMA ia TO ia_restrito;GRANT SELECT,INSERT ON ia.registro TO ia_restrito;SET ROLE ia_restrito;",
    );
    await pg.query("select set_config('app.tenant_id',$1,false)", [OUTRO]);
    expect((await pg.query("select * from ia.registro")).rows).toHaveLength(0);
    await expect(
      pg.query("insert into ia.registro(tenant_id,tipo,id,payload) values($1,'chamada','invasao','{}')", [T]),
    ).rejects.toThrow();
    await pg.exec("RESET ROLE");
  });
});
