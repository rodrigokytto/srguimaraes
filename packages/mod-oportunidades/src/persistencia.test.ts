import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fonteCaixa } from "./caixa.ts";
import { RepositorioOportunidadesPostgres } from "./repositorio-pg.ts";
import { ServicoOportunidades } from "./servico.ts";

const T = "00000000-0000-4000-8000-0000000000e1";
const OUTRO = "00000000-0000-4000-8000-0000000000e2";
const E = "00000000-0000-4000-8000-0000000000f1";
const ctx = { tenantId: T, empresaId: E, ator: "analista-1" };
const fixture = new Uint8Array(readFileSync(new URL("./fixtures/Lista_imoveis_MT.csv", import.meta.url)));

describe("persistência no Postgres (PGlite) com RLS", () => {
  let pg: PGlite;
  // A inicialização do PostgreSQL em WASM varia com os recursos da máquina: só a preparação tem janela própria.
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_oportunidades.sql", import.meta.url), "utf8"));
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });
  const servico = () =>
    new ServicoOportunidades(new RepositorioOportunidadesPostgres(drizzle(pg) as unknown as Banco), [fonteCaixa]);

  it("importa, reimporta sem duplicar, guarda histórico, análise e critérios entre instâncias", async () => {
    const a = servico();
    const primeiro = await a.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    expect(primeiro.lote.novos).toBe(4);
    const segundo = await a.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    expect(segundo.lote).toMatchObject({ novos: 0, inalterados: 4, repetido: true });

    const alterado = new Uint8Array(
      Buffer.from(Buffer.from(fixture).toString("latin1").replace("120.000,00", "115.000,00"), "latin1"),
    );
    const terceiro = await a.importar(ctx, "caixa", "Lista_imoveis_MT.csv", alterado);
    expect(terceiro.lote.alterados).toBe(1);

    const id = primeiro.novosIds[0]!;
    await a.alterarStatus(ctx, id, "em_analise");
    await a.atualizarChecklist(ctx, id, "ocupacao", { situacao: "atencao", anotacao: "Verificar no local" });
    await a.salvarCriterio(ctx, {
      nome: "MT",
      ufs: ["MT"],
      cidades: [],
      tipos: [],
      modalidades: [],
      precoMin: null,
      precoMax: null,
      descontoMin: null,
    });

    const b = servico();
    const detalhe = await b.obter(ctx, id);
    expect(detalhe?.oportunidade.preco).toBe(115000);
    expect(detalhe?.oportunidade.historico[0]).toMatchObject({ campo: "preco", anterior: 120000, novo: 115000 });
    expect(detalhe?.oportunidade.analise.status).toBe("em_analise");
    expect(detalhe?.auditoria.map((e) => e.acao)).toEqual(["checklist", "status"]);
    expect((await b.listar(ctx, { situacao: "todas" })).total).toBe(4);
    expect(await b.lotes(ctx)).toHaveLength(3);
    expect(await b.criteriosComAlertas(ctx)).toHaveLength(1);
    expect((await pg.query("select count(*)::int as n from oportunidades.oportunidade")).rows).toEqual([{ n: 4 }]);

    expect((await b.listar({ ...ctx, tenantId: OUTRO })).total).toBe(0);
  });

  it("RLS impede leitura e gravação em nome de outro tenant", async () => {
    await pg.exec(`CREATE ROLE radar_restrito;
      GRANT USAGE ON SCHEMA oportunidades TO radar_restrito;
      GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA oportunidades TO radar_restrito;
      SET ROLE radar_restrito;`);
    try {
      await pg.query("select set_config('app.tenant_id', $1, false)", [OUTRO]);
      expect((await pg.query("select * from oportunidades.oportunidade")).rows).toHaveLength(0);
      expect((await pg.query("select * from oportunidades.auditoria")).rows).toHaveLength(0);
      await expect(
        pg.query(
          "insert into oportunidades.oportunidade (tenant_id, empresa_id, id, fonte, chave, uf, cidade, situacao_lista, status, payload) values ($1, $2, gen_random_uuid(), 'caixa', '1', 'MT', 'X', 'na_lista', 'nova', '{}')",
          [T, E],
        ),
      ).rejects.toThrow();
      await pg.query("select set_config('app.tenant_id', $1, false)", [T]);
      expect((await pg.query("select * from oportunidades.oportunidade")).rows).toHaveLength(4);
    } finally {
      await pg.exec("RESET ROLE");
    }
  });
});
