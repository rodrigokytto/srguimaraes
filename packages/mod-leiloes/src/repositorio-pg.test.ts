import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { conciliar, dadosDaListaCaixa } from "./importador.ts";
import { Localidades } from "./localidades.ts";
import { RepositorioPostgresLeiloes } from "./repositorio-pg.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";

/** Postgres embutido (PGlite) com a migration real do módulo. */
describe("repositório Postgres de leilões", () => {
  let repo: RepositorioPostgresLeiloes;
  const agora = new Date("2026-10-21T09:00:00Z");
  let n = 0;
  const gerarId = () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`;

  beforeAll(async () => {
    const pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_leiloes.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0002_fonte_uniao.sql", import.meta.url), "utf8"));
    repo = new RepositorioPostgresLeiloes(drizzle(pg) as unknown as Banco);
  });

  it("grava e relê oportunidades com datas e histórico", async () => {
    const { dados } = dadosDaListaCaixa(
      readFileSync(new URL("../dados/amostra-caixa-MT.csv", import.meta.url)),
      Localidades.doArquivo(),
    );
    const r = conciliar([], dados, { tenantId: TENANT, fonte: "caixa", agora, gerarId, completa: true });
    await repo.salvarOportunidades(TENANT, r.alteradas);
    await repo.salvarImportacao(r.importacao);
    const lidas = await repo.listarOportunidades(TENANT);
    expect(lidas).toHaveLength(dados.length);
    const o = lidas.find((x) => x.codigoFonte === dados[0]!.codigoFonte)!;
    expect(o.primeiraVezEm).toEqual(agora);
    expect(o.historicoPreco[0]?.em).toEqual(agora);

    const r2 = conciliar(lidas, dados.slice(1), {
      tenantId: TENANT,
      fonte: "caixa",
      agora: new Date("2026-10-22T09:00:00Z"),
      gerarId,
      completa: true,
    });
    await repo.salvarOportunidades(TENANT, r2.alteradas);
    expect((await repo.listarOportunidades(TENANT)).filter((x) => !x.ativo)).toHaveLength(1);
    expect((await repo.listarImportacoes(TENANT))[0]?.novos).toBe(dados.length);
  });

  it("buscas salvas e acompanhamento", async () => {
    const [o] = await repo.listarOportunidades(TENANT);
    await repo.salvarBusca({
      id: gerarId(),
      tenantId: TENANT,
      nome: "Casas MT",
      filtros: { ufs: ["MT"], tipos: ["casa"] },
      criadoEm: agora,
      criadoPor: "u1",
      ultimaVerificacao: agora,
    });
    expect((await repo.listarBuscas(TENANT))[0]?.filtros).toEqual({ ufs: ["MT"], tipos: ["casa"] });
    const a = {
      id: gerarId(),
      tenantId: TENANT,
      oportunidadeId: o!.id,
      situacao: "acompanhando" as const,
      checklist: {},
      parametros: {},
      nota: "",
      atualizadoEm: agora,
      atualizadoPor: "u1",
    };
    await repo.salvarAcompanhamento(a);
    await repo.salvarAcompanhamento({ ...a, id: gerarId(), situacao: "proposta", nota: "Proposta enviada" });
    const lista = await repo.listarAcompanhamentos(TENANT);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ situacao: "proposta", nota: "Proposta enviada" });
  });
});

describe("migration 0002", () => {
  it("aceita a fonte União na restrição da tabela", async () => {
    const pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_leiloes.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0002_fonte_uniao.sql", import.meta.url), "utf8"));
    const r = await pg.query<{ def: string }>(
      "select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'oportunidade_fonte_check'",
    );
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]!.def).toContain("uniao");
    await pg.close();
  });
});
