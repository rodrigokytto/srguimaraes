import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import type { Banco } from "@plataforma/db";
import { moduloCore, NOME_FONTE_EMPRESAS_OPERACIONAIS } from "@plataforma/mod-core";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cpfFicticio } from "./exemplo.ts";
import { pessoasRouterLegado } from "./legado.ts";
import { mascararDocumento, mascararEmail, mascararNascimento, mascararTelefone } from "./lgpd.ts";

const A = "00000000-0000-4000-8000-0000000000c1";
const B = "00000000-0000-4000-8000-0000000000c2";

const EMPRESA_A = "00000000-0000-4000-8000-0000000000e1";
const EMPRESA_B = "00000000-0000-4000-8000-0000000000e2";
const EMPRESA_OPERACIONAL = "00000000-0000-4000-8000-0000000000e3";

describe("política de dados pessoais nas rotas legadas", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../../mod-core/migrations/0001_core.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0001_pessoas.sql", import.meta.url), "utf8"));
    await pg.exec(`
      INSERT INTO core.tenants(id,nome) VALUES ('${A}','Grupo fictício A'),('${B}','Grupo fictício B');
      INSERT INTO core.empresas(id,tenant_id,tipo,razao_social,cnpj) VALUES
      ('${EMPRESA_A}','${A}','imobiliaria','Empresa fictícia A','00000000000001'),
      ('${EMPRESA_B}','${B}','imobiliaria','Empresa fictícia B','00000000000002');
    `);
    await pg.exec(`
      CREATE ROLE app_legado;
      GRANT USAGE ON SCHEMA pessoas, core TO app_legado;
      GRANT SELECT ON core.empresas TO app_legado;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pessoas TO app_legado;
      SET ROLE app_legado;
    `);
  }, 60_000);
  afterAll(async () => {
    await pg?.close();
  });

  const chamar = (permissoes: string[], tenantId = A, comCore = true, operacional = false) => {
    const db = drizzle(pg) as unknown as Banco;
    const eventos = new BarramentoMemoria();
    const servicos = new RegistroServicos();
    if (operacional)
      servicos.registrar(NOME_FONTE_EMPRESAS_OPERACIONAIS, {
        pertenceAoTenant: async (tenant: string, empresa: string) => tenant === A && empresa === EMPRESA_OPERACIONAL,
      });
    if (comCore) moduloCore.iniciar?.({ db, eventos, servicos });
    return pessoasRouterLegado.createCaller({
      tenantId,
      usuarioId: "operador-teste",
      permissoes: new Set(permissoes),
      db,
      eventos,
      servicos,
    });
  };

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

  it("recusa vínculo de outra empresa/tenant antes de criar pessoa ou contatos", async () => {
    const nome = faker.person.fullName();
    await expect(
      chamar(["pessoas.gravar"]).criar({
        nome,
        contatos: [{ tipo: "email", valor: faker.internet.email() }],
        vinculo: { empresaId: EMPRESA_B, papel: "fornecedor" },
      }),
    ).rejects.toThrow("Empresa não disponível neste contexto");
    expect(await chamar(["pessoas.ler"]).buscar({ termo: nome })).toEqual([]);
  });
  it("recusa empresa inexistente, inclusive com permissão administrativa", async () => {
    await expect(
      chamar(["*"]).criar({
        nome: faker.person.fullName(),
        vinculo: { empresaId: "00000000-0000-4000-8000-0000000000e9", papel: "cliente" },
      }),
    ).rejects.toThrow("Empresa não disponível neste contexto");
  });
  it("permite vínculo de empresa do tenant sem exigir acesso de gerenciamento", async () => {
    const pessoa = await chamar(["pessoas.gravar"]).criar({
      nome: faker.person.fullName(),
      vinculo: { empresaId: EMPRESA_A, papel: "fornecedor" },
    });
    const perfil = await chamar(["pessoas.ler"]).perfil({ pessoaId: pessoa.id });
    expect(perfil?.vinculos).toEqual(
      expect.arrayContaining([expect.objectContaining({ empresaId: EMPRESA_A, papel: "fornecedor" })]),
    );
  });
  it("falha fechado sem serviço de empresas e mantém criação sem vínculo compatível", async () => {
    await expect(
      chamar(["pessoas.gravar"], A, false).criar({
        nome: faker.person.fullName(),
        vinculo: { empresaId: EMPRESA_A, papel: "cliente" },
      }),
    ).rejects.toThrow("Serviço não disponível");
    await expect(chamar(["pessoas.gravar"], A, false).criar({ nome: faker.person.fullName() })).resolves.toHaveProperty(
      "id",
    );
  });
  it("preserva empresa operacional verificada sem duplicá-la no Core e recusa outro tenant", async () => {
    const pessoa = await chamar(["pessoas.gravar"], A, true, true).criar({
      nome: faker.person.fullName(),
      vinculo: { empresaId: EMPRESA_OPERACIONAL, papel: "cliente" },
    });
    expect((await chamar(["pessoas.ler"]).perfil({ pessoaId: pessoa.id }))?.vinculos).toEqual(
      expect.arrayContaining([expect.objectContaining({ empresaId: EMPRESA_OPERACIONAL })]),
    );
    await expect(
      chamar(["pessoas.gravar"], B, true, true).criar({
        nome: faker.person.fullName(),
        vinculo: { empresaId: EMPRESA_OPERACIONAL, papel: "cliente" },
      }),
    ).rejects.toThrow("Empresa não disponível neste contexto");
  });
});
