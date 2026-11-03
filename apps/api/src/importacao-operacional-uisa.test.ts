import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, comTenant, RegistrosPostgres } from "@plataforma/db";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { expect, it } from "vitest";
import { executarCargaOperacionalUisa } from "./importacao-operacional-uisa.ts";

it("simula sem gravar, importa sem consentimentos, preserva vínculos, repete sem duplicar e isola tenants", async () => {
  const pg = new PGlite();
  try {
    for (const caminho of [
      "../../../packages/mod-pessoas/migrations/0001_pessoas.sql",
      "../../../packages/mod-pessoas/migrations/0002_cliente360.sql",
      "../../../packages/mod-integracoes/migrations/0001_registros.sql",
    ])
      await pg.exec(readFileSync(new URL(caminho, import.meta.url), "utf8"));
    await pg.exec(
      "CREATE ROLE carga; GRANT USAGE ON SCHEMA pessoas,integracoes TO carga; GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA pessoas,integracoes TO carga; SET ROLE carga;",
    );
    const banco = drizzle(pg) as unknown as Banco;
    const tenantId = "00000000-0000-4000-8000-0000000000a1";
    const empresaId = "00000000-0000-4000-8000-0000000000c1";
    const colunas = ["ID Colaborador", "Colaborador", "CPF", "Nº Contrato", "RG"];
    const dados = {
      tenantId,
      empresaId,
      sha256Original: "a".repeat(64),
      colunas,
      linhas: [
        {
          linha: 2,
          operacional: {
            colunas,
            valores: ["01", "Pessoa Fictícia de Teste", "40120330504", "contrato-ficticio-1", "RG fictício"],
          },
        },
        {
          linha: 3,
          operacional: {
            colunas,
            valores: ["02", "Pessoa Fictícia de Teste", "40120330504", "contrato-ficticio-2", "RG fictício"],
          },
        },
      ],
    };
    const contar = async () =>
      comTenant(banco, tenantId, (tx) => tx.execute(sql`select count(*)::int as n from pessoas.pessoa`));
    const simulado = await executarCargaOperacionalUisa(banco, dados, "simular");
    expect(simulado.cadastros).toBe(2);
    expect((await contar()).rows[0]?.n).toBe(0);
    const real = await executarCargaOperacionalUisa(banco, dados, "gravar");
    expect(real).toMatchObject({ cadastros: 2, pessoasDistintas: 1, registrosOperacionais: 2, novosCadastros: 2 });
    expect((await contar()).rows[0]?.n).toBe(1);
    const repeticao = await executarCargaOperacionalUisa(banco, dados, "gravar");
    expect(repeticao.novosCadastros).toBe(0);
    const repositorio = new RegistrosPostgres(banco, "integracoes");
    const originais = await repositorio.transacao(tenantId, (tx) =>
      tx.listar<{ operacional: { valores: string[] } }>("uisa_cadastro_operacional_v1", empresaId),
    );
    expect(originais).toHaveLength(2);
    expect(originais.map((r) => r.operacional.valores[3])).toEqual(["contrato-ficticio-1", "contrato-ficticio-2"]);
    expect(
      await repositorio.transacao("00000000-0000-4000-8000-0000000000a2", (tx) =>
        tx.listar("uisa_cadastro_operacional_v1"),
      ),
    ).toEqual([]);
    const consentimentos = await comTenant(banco, tenantId, (tx) =>
      tx.execute(sql`select count(*)::int n from pessoas.consentimento`),
    );
    expect(consentimentos.rows[0]?.n).toBe(0);
    const retomavel = {
      ...dados,
      linhas: dados.linhas.map((l, i) => ({
        ...l,
        operacional: { colunas, valores: [String(i + 3), ...l.operacional.valores.slice(1)] },
      })),
    };
    await expect(
      executarCargaOperacionalUisa(banco, retomavel, "gravar", (n) => {
        if (n === 1) throw new Error("interrupção fictícia");
      }),
    ).rejects.toThrow("interrupção fictícia");
    expect(
      await repositorio.transacao(tenantId, (tx) => tx.listar("uisa_cadastro_operacional_v1", empresaId)),
    ).toHaveLength(3);
    const retomada = await executarCargaOperacionalUisa(banco, retomavel, "gravar");
    expect(retomada.novosCadastros).toBe(1);
    expect(
      await repositorio.transacao(tenantId, (tx) => tx.listar("uisa_cadastro_operacional_v1", empresaId)),
    ).toHaveLength(4);
  } finally {
    await pg.close();
  }
}, 60_000);
