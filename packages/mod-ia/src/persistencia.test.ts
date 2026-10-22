import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FilaAprovacoes } from "./aprovacoes.ts";
import { ConfiguracaoCerebro } from "./configuracao.ts";
import { AgregadorUso } from "./uso.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

describe("persistência do Cérebro no schema ia (PGlite + RLS)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_registros.sql", import.meta.url), "utf8"));
    // Papel sem privilégio: superusuário ignora RLS.
    await pg.exec(`
      CREATE ROLE app_ia;
      GRANT USAGE ON SCHEMA ia TO app_ia;
      GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA ia TO app_ia;
      SET ROLE app_ia;
    `);
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });

  it("agregados de uso, versões e aprovações sobrevivem a uma nova instância e não vazam entre tenants", async () => {
    const repo = () => new RegistrosPostgres(drizzle(pg) as unknown as Banco, "ia");
    const agora = Date.parse("2026-10-21T15:00:00Z");
    const uso = new AgregadorUso({ repositorio: repo(), agora: () => agora });
    await uso.registrar({
      tenantId: A,
      tarefa: "copiloto",
      provedorId: "vertex",
      modeloId: "gemini",
      tokensEntrada: 10,
      tokensSaida: 5,
      custoCentavos: 7,
      ms: 900,
      sucesso: true,
      usouReserva: false,
    });
    const cfg = new ConfiguracaoCerebro(repo());
    await cfg.criarVersao(
      A,
      { tarefa: "copiloto", texto: "Instrução persistida no banco.", parametros: {}, nota: "" },
      "teste",
    );
    await new FilaAprovacoes(repo()).enviar(
      A,
      { tipo: "acao_agente", titulo: "Ação de teste", origem: "agente" },
      "teste",
    );

    const outra = new AgregadorUso({ repositorio: repo(), agora: () => agora });
    expect(await outra.gastoNoMes(A, "vertex")).toBe(7);
    expect((await outra.resumo(A, { dias: 1 })).periodo.p50Ms).toBe(750);
    expect(await outra.gastoNoMes(B, "vertex")).toBe(0);
    expect((await new ConfiguracaoCerebro(repo()).versoes(A, "copiloto")).versoes).toHaveLength(1);
    expect((await new ConfiguracaoCerebro(repo()).versoes(B, "copiloto")).versoes).toHaveLength(0);
    expect(await new FilaAprovacoes(repo()).listar(B)).toHaveLength(0);
  });
});
