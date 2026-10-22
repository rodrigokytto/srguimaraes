import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarModuloCredito } from "./index.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

describe("persistência da mesa de crédito no schema credito (PGlite + RLS)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_credito.sql", import.meta.url), "utf8"));
    await pg.exec(`
      CREATE ROLE app_credito;
      GRANT USAGE ON SCHEMA credito TO app_credito;
      GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA credito TO app_credito;
      SET ROLE app_credito;
    `);
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });
  const montar = () =>
    criarModuloCredito({
      repositorio: new RegistrosPostgres(drizzle(pg) as unknown as Banco, "credito"),
      agora: () => new Date("2026-10-21T15:00:00Z"),
    });
  const chamador = (m: ReturnType<typeof montar>, tenantId: string) =>
    m.router.createCaller({
      tenantId,
      usuarioId: "analista",
      permissoes: new Set(["credito.ler", "credito.analisar", "credito.decidir", "credito.configurar"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });

  it("persiste dossiê, numeração e regras por tenant; RLS isola", async () => {
    const a = chamador(montar(), A);
    const pessoa = faker.string.uuid();
    const entrada = {
      operacao: "locacao_fiador" as const,
      participantes: [
        { pessoaId: pessoa, papel: "titular" as const, rendaMensalCentavos: 900_000, tipoRenda: "formal" as const },
      ],
      valores: { valorBemCentavos: 0, prazoMeses: 30, aluguelCentavos: 250_000 },
    };
    const d1 = await a.dossies.criar(entrada);
    const d2 = await a.dossies.criar(entrada);
    expect([d1.numero, d2.numero]).toEqual(["CR-2026-000001", "CR-2026-000002"]);
    await a.dossies.cancelar({ id: d2.id, motivo: "Cliente desistiu" });
    await a.regras.salvar({
      regras: [
        {
          id: "renda_4x",
          descricao: "Renda menor que 4x",
          indicador: "rendaSobreAluguel",
          operador: "<",
          valor: 4,
          efeito: "alcada_dupla",
        },
      ],
    });

    const outra = chamador(montar(), A);
    expect((await outra.dossies.listar()).map((d) => [d.numero, d.etapa]).sort()).toEqual([
      ["CR-2026-000001", "documentos"],
      ["CR-2026-000002", "encerrado"],
    ]);
    const det = await outra.dossies.detalhar({ id: d1.id });
    expect(det.analise.indicadores.rendaSobreAluguel).toBe(3.6);
    expect(det.analise.regras.disparadas.map((r) => r.id)).toEqual(["renda_4x"]);

    const b = chamador(montar(), B);
    expect(await b.dossies.listar()).toEqual([]);
    expect((await b.regras.obter()).padrao).toBe(true);
    expect((await b.dossies.criar(entrada)).numero).toBe("CR-2026-000001");
    await pg.query("select set_config('app.tenant_id', $1, false)", [B]);
    expect((await pg.query("select * from credito.registro where tenant_id <> $1", [B])).rows).toHaveLength(0);
    await expect(
      pg.query("insert into credito.registro (tenant_id,tipo,id,payload) values ($1,'dossie','x','{}')", [A]),
    ).rejects.toThrow();
  });
});
