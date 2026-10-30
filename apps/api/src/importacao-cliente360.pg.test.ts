import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { executarImportacao, lerArquivoJsonl } from "./importacao-cliente360.ts";

const TENANT = "00000000-0000-4000-8000-0000000000b1";
const OUTRO_TENANT = "00000000-0000-4000-8000-0000000000b2";
const EMPRESA = "00000000-0000-4000-8360-00000000a001";

const pastaPessoas = dirname(createRequire(import.meta.url).resolve("@plataforma/mod-pessoas/package.json"));

const cadastro = (idExterno: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    empresaId: EMPRESA,
    empresaTipo: "outra",
    empresaNome: "Origem de teste",
    sistema: "teste-lote",
    idExterno,
    nome: faker.person.fullName(),
    emails: [faker.internet.email().toLowerCase()],
    vinculos: ["cliente"],
    consentimentos: [
      { finalidade: "atendimento", situacao: "concedido", baseLegal: "legitimo_interesse", canal: "importacao" },
    ],
    ...extra,
  });

describe("Importação em lote do Cliente 360 no Postgres (PGlite + migrations + RLS)", () => {
  let pg: PGlite;
  let banco: Banco;

  beforeAll(async () => {
    pg = new PGlite();
    for (const m of ["0001_pessoas.sql", "0002_cliente360.sql"])
      await pg.exec(readFileSync(join(pastaPessoas, "migrations", m), "utf8"));
    // Papel sem privilégio, como o de produção: superusuário ignoraria o RLS.
    await pg.exec(`
      CREATE ROLE app_pessoas;
      GRANT USAGE ON SCHEMA pessoas TO app_pessoas;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pessoas TO app_pessoas;
      SET ROLE app_pessoas;
    `);
    banco = drizzle(pg) as unknown as Banco;
  }, 60_000);

  afterAll(async () => {
    await pg?.close();
  });

  const totalCadastros = async (tenant: string) => {
    await pg.exec(`select set_config('app.tenant_id', '${tenant}', false)`);
    const r = await pg.query<{ total: number }>("select count(*)::int as total from pessoas.registro_fonte");
    await pg.exec("select set_config('app.tenant_id', '', false)");
    return r.rows[0]!.total;
  };

  it("simular mede a unificação real e não deixa nada gravado", async () => {
    const r = await executarImportacao({
      banco,
      tenantId: TENANT,
      linhas: [cadastro("1"), cadastro("2"), "linha quebrada"],
      modo: "simular",
      autor: "importacao:teste",
    });
    expect(r.modo).toBe("simular");
    expect(r.resumo.gravados).toBe(2);
    expect(r.resumo.rejeitados.json_invalido?.quantidade).toBe(1);
    expect(r.situacaoFinal.cadastrosPorSistema).toEqual({ "teste-lote": 2 });
    expect(r.situacaoFinal.pessoasPorStatus.ativa).toBe(2);
    expect(await totalCadastros(TENANT)).toBe(0);
  });

  it("gravar persiste no tenant informado e respeita o isolamento por RLS", async () => {
    const r = await executarImportacao({
      banco,
      tenantId: TENANT,
      linhas: [cadastro("1"), cadastro("2")],
      modo: "gravar",
      autor: "importacao:teste",
    });
    expect(r.resumo.novosCadastros).toBe(2);
    expect(r.situacaoFinal.cadastrosPorSistema).toEqual({ "teste-lote": 2 });
    expect(await totalCadastros(TENANT)).toBe(2);
    expect(await totalCadastros(OUTRO_TENANT)).toBe(0);

    const repetida = await executarImportacao({
      banco,
      tenantId: TENANT,
      linhas: [cadastro("1"), cadastro("2")],
      modo: "gravar",
      autor: "importacao:teste",
    });
    expect(repetida.resumo.novosCadastros).toBe(0);
    expect(repetida.resumo.atualizados).toBe(2);
    expect(await totalCadastros(TENANT)).toBe(2);
  });

  it("simular lê o arquivo inteiro mesmo quando ele termina antes de a transação abrir", async () => {
    const pasta = mkdtempSync(join(tmpdir(), "c360-"));
    const arquivo = join(pasta, "entrada.jsonl");
    writeFileSync(arquivo, `${[cadastro("a1"), cadastro("a2"), cadastro("a3")].join("\n")}\n`);
    const linhas = lerArquivoJsonl(arquivo);
    // Dá tempo de o arquivo ser lido por inteiro antes de a importação começar (o que travava a simulação).
    await new Promise((r) => setTimeout(r, 50));
    const r = await executarImportacao({ banco, tenantId: TENANT, linhas, modo: "simular", autor: "importacao:teste" });
    expect(r.resumo.linhas).toBe(3);
    expect(r.resumo.gravados).toBe(3);
  }, 15_000);
});
