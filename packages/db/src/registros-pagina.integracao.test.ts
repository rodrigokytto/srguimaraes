import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { conectar, RegistrosPostgres } from "./index.ts";

// Banco efêmero exclusivamente de teste; nunca usa a conexão da aplicação.
const urlLocal = process.env.TESTE_HISTORICO_POSTGRES_URL;
describe.skipIf(!process.env.TESTES_INTEGRACAO && !urlLocal)("histórico paginado em PostgreSQL real", () => {
  let container: StartedPostgreSqlContainer | undefined;
  let admin: pg.Client;
  let app: ReturnType<typeof conectar>;
  let repo: RegistrosPostgres;
  const t = randomUUID(),
    e = randomUUID(),
    outro = randomUUID();
  const op = { vinculo: { campo: "conviteId", valor: "alvo" }, campoOrdem: "recebidaEm", limite: 20 };
  beforeAll(async () => {
    let url = urlLocal;
    if (!url) {
      const { PostgreSqlContainer } = await import("@testcontainers/postgresql");
      container = await new PostgreSqlContainer("postgres:17").start();
      url = container.getConnectionUri();
    }
    admin = new pg.Client({ connectionString: url });
    await admin.connect();
    await admin.query(
      readFileSync(new URL("../../mod-construtora/migrations/0001_registros.sql", import.meta.url), "utf8"),
    );
    await admin.query("BEGIN");
    await admin.query(
      readFileSync(new URL("../../mod-construtora/migrations/0003_historico_propostas.sql", import.meta.url), "utf8"),
    );
    await admin.query("COMMIT");
    await admin.query(
      "create role pagina_app login password 'teste-pagina'; grant usage on schema construtora to pagina_app; grant select,insert,update,delete on construtora.registro to pagina_app;",
    );
    const acesso = new URL(url);
    acesso.username = "pagina_app";
    acesso.password = "teste-pagina";
    app = conectar(acesso.toString());
    repo = new RegistrosPostgres(app.banco, "construtora");
    await admin.query(
      `insert into construtora.registro(tenant_id,tipo,id,empresa_id,payload)
      select $1, 'compras_proposta_versao', lpad(n::text,8,'0'), $2,
      jsonb_build_object('conviteId', case when n<=101 then 'alvo' else 'outro-'||(n%1000)::text end,
        'recebidaEm','2026-11-12T12:00:00.000Z','versao',n,'anexos',case when n%2=0 then '["anexo"]'::jsonb else '[]'::jsonb end)
      from generate_series(1,100000) n`,
      [t, e],
    );
    await admin.query(
      `insert into construtora.registro values($1,'compras_proposta_versao','intruso',$2,'{"conviteId":"alvo","recebidaEm":"2026-11-13T12:00:00.000Z"}',now())`,
      [outro, e],
    );
    await admin.query("analyze construtora.registro");
  }, 120000);
  afterAll(async () => {
    await app?.pool.end();
    await admin?.end();
    await container?.stop();
  });
  it("percorre 101 versões sem duplicar em base de 100 mil e mantém isolamento", async () => {
    let cursor: { id: string; ordem: string } | undefined;
    const ids: string[] = [];
    do {
      const p = await repo.transacao(t, (tx) =>
        tx.paginaPorVinculo("compras_proposta_versao", e, { ...op, antes: cursor }),
      );
      expect(p.itens.length).toBeLessThanOrEqual(20);
      ids.push(...p.itens.map((x) => x.id));
      cursor = p.proximo ?? undefined;
    } while (cursor);
    expect(ids).toHaveLength(101);
    expect(new Set(ids).size).toBe(101);
    expect(ids[0]).toBe("00000101");
    expect(ids.at(-1)).toBe("00000001");
    expect((await repo.transacao(t, (tx) => tx.paginaPorVinculo("compras_proposta_versao", outro, op))).itens).toEqual(
      [],
    );
    expect(
      (await repo.transacao(outro, (tx) => tx.paginaPorVinculo("compras_proposta_versao", e, op))).itens.map(
        (x) => x.id,
      ),
    ).toEqual(["intruso"]);
  });
  it("aplica filtros no SQL antes de limitar", async () => {
    const p = await repo.transacao(t, (tx) =>
      tx.paginaPorVinculo("compras_proposta_versao", e, {
        ...op,
        iguais: { versao: 2 },
        colecao: { campo: "anexos", presente: true },
        de: "2026-11-12",
        ate: "2026-11-13",
      }),
    );
    expect(p.itens.map((x) => x.id)).toEqual(["00000002"]);
    expect(p.proximo).toBeNull();
  });
  it("usa índice de vínculo e data em página profunda sem varrer a empresa", async () => {
    const plano = await admin.query(
      `explain (analyze, buffers, format json) select id,payload from construtora.registro
      where tenant_id=$1 and empresa_id=$2 and tipo=$3 and (payload->>'conviteId') COLLATE "C"=$4
      and ((payload->>'recebidaEm') COLLATE "C",id COLLATE "C") < ($5,$6)
      order by (payload->>'recebidaEm') COLLATE "C" desc,id COLLATE "C" desc limit 21`,
      [t, e, "compras_proposta_versao", "alvo", "2026-11-12T12:00:00.000Z", "00000040"],
    );
    const texto = JSON.stringify(plano.rows);
    expect(texto).toContain("historico_propostas_convite_data");
    expect(texto).not.toContain('"Node Type":"Seq Scan"');
    console.log("Ensaio de 100 mil registros: índice confirmado", texto);
  });
});
