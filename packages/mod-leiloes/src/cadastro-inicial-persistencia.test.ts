import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { expect, it } from "vitest";
import { CadastroInicial } from "./cadastro-inicial.ts";
import { MUNICIPIOS, SinaisConstrutora } from "./sinais-construtora.ts";

it("cadastro inicial persiste no schema existente e respeita RLS com papel restrito", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(
      `CREATE SCHEMA integracoes; CREATE TABLE integracoes.registro (tenant_id uuid,tipo text,id text,empresa_id uuid,payload jsonb,atualizado_em timestamptz);`,
    );
    await pg.exec(readFileSync(new URL("../migrations/0005_mercado_regional.sql", import.meta.url), "utf8"));
    await pg.exec(
      `CREATE ROLE cadastro_runtime; GRANT USAGE ON SCHEMA leiloes TO cadastro_runtime; GRANT SELECT,INSERT,UPDATE ON leiloes.registro TO cadastro_runtime; SET ROLE cadastro_runtime;`,
    );
    const banco = drizzle(pg) as unknown as Banco;
    const tenant = "00000000-0000-4000-8000-000000000001",
      outro = "00000000-0000-4000-8000-000000000002",
      empresa = "00000000-0000-4000-8000-000000000003";
    const montar = () =>
      new CadastroInicial(new RegistrosPostgres(banco, "leiloes"), () => new Date("2026-10-26T14:00:00Z"));
    await montar().importar(
      tenant,
      empresa,
      [
        {
          idExterno: "documento-ficticio",
          nome: "Empresa fictícia",
          cidade: "Tangará da Serra",
          papelPesquisado: "locador",
          tipoEvidencia: "ato_preparatorio",
          evidencia: "Evidência fictícia sem contrato assinado.",
          fonteUrl: "https://example.com/ficticio",
          dataEvidencia: "2026-02-01",
        },
      ],
      "testador",
    );
    expect((await montar().listar(tenant, empresa)).registros).toHaveLength(1);
    expect((await montar().listar(outro, empresa)).registros).toHaveLength(0);
    const sinais = () =>
      new SinaisConstrutora(new RegistrosPostgres(banco, "leiloes"), async () => [
        {},
        ...Object.keys(MUNICIPIOS).map((D1C) => ({ D1C, D2C: "93", D3C: "2022", V: "12345" })),
      ]);
    await sinais().atualizar(tenant, empresa, "ibge");
    expect((await sinais().consultar(tenant, empresa))?.fontes.ibge.dados).toHaveLength(8);
    expect(await sinais().consultar(outro, empresa)).toBeNull();
    expect(await sinais().consultar(tenant, "00000000-0000-4000-8000-000000000004")).toBeNull();
    await expect(pg.query("SELECT * FROM leiloes.registro")).rejects.toThrow();
  } finally {
    await pg.close();
  }
}, 30000);
