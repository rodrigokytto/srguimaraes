import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import type { Banco } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cpfFicticio } from "./exemplo.ts";
import { pessoasRouterLegado } from "./legado.ts";
import { mascararDocumento, mascararEmail, mascararNascimento, mascararTelefone } from "./lgpd.ts";

const A = "00000000-0000-4000-8000-0000000000c1";
const B = "00000000-0000-4000-8000-0000000000c2";

describe("política de dados pessoais nas rotas legadas", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_pessoas.sql", import.meta.url), "utf8"));
    await pg.exec(`
      CREATE ROLE app_legado;
      GRANT USAGE ON SCHEMA pessoas TO app_legado;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pessoas TO app_legado;
      SET ROLE app_legado;
    `);
  }, 60_000);
  afterAll(async () => {
    await pg?.close();
  });

  const chamar = (permissoes: string[], tenantId = A) =>
    pessoasRouterLegado.createCaller({
      tenantId,
      usuarioId: "operador-teste",
      permissoes: new Set(permissoes),
      db: drizzle(pg) as unknown as Banco,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });

  it("mascara criação, busca por nome/documento/telefone e perfil sem permissão completa", async () => {
    const documento = cpfFicticio(faker.string.numeric(9));
    const telefone = `+55659${faker.string.numeric(8)}`;
    const email = faker.internet.email().toLowerCase();
    const nascimento = "1990-04-12";
    const nome = faker.person.fullName();
    const criada = await chamar(["pessoas.gravar"]).criar({
      nome,
      documento,
      nascimento,
      contatos: [
        { tipo: "whatsapp", valor: telefone },
        { tipo: "email", valor: email },
      ],
    });
    expect(criada.documento).toBe(mascararDocumento(documento));
    expect(criada.nascimento).toBe(mascararNascimento(nascimento));
    const leitura = chamar(["pessoas.ler"]);
    for (const termo of [nome, documento, telefone]) {
      const resultados = await leitura.buscar({ termo });
      expect(resultados).toHaveLength(1);
      expect(resultados[0]).toMatchObject({
        documento: mascararDocumento(documento),
        nascimento: mascararNascimento(nascimento),
      });
    }
    const perfil = await leitura.perfil({ pessoaId: criada.id });
    expect(perfil?.pessoa.documento).toBe(mascararDocumento(documento));
    expect(perfil?.contatos.map((c) => c.valor)).toEqual(
      expect.arrayContaining([mascararTelefone(telefone), mascararEmail(email)]),
    );
    const completo = await chamar(["pessoas.ler", "pessoas.ver_dados_completos"]).perfil({ pessoaId: criada.id });
    expect(completo?.pessoa).toMatchObject({ documento, nascimento });
    expect(completo?.contatos.map((c) => c.valor)).toEqual(expect.arrayContaining([telefone, email]));
    expect(await chamar(["pessoas.ler", "pessoas.ver_dados_completos"], B).perfil({ pessoaId: criada.id })).toBeNull();
    await expect(chamar([]).buscar({ termo: nome })).rejects.toThrow(/Permissão necessária/);
  });
});
