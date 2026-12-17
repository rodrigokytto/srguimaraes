import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { atualizarUrlPublica, URL_PRINCIPAL } from "./url-publica.ts";

it("usa o domínio correto como endereço principal", () => {
  expect(URL_PRINCIPAL).toBe("https://nossaguimaraes.kytto.com.br");
});

it("troca somente o endereço autorizado, preserva configuração e aceita repetição", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create schema imobiliaria; create table imobiliaria.site (
      chave text primary key, tenant_id uuid, empresa_id uuid, config jsonb, atualizado_em timestamptz);
      insert into imobiliaria.site values ('guimaraes','00000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-0000000000c1','{"urlPublica":"https://guimaraes.kytto.com.br","marca":{"nome":"Marca preservada"},"tokenFeed":"ficticio"}',now());`);
    await atualizarUrlPublica(db);
    await atualizarUrlPublica(db);
    const { rows } = await db.query<{ config: object }>("select config from imobiliaria.site");
    expect(rows[0]?.config).toEqual({
      urlPublica: URL_PRINCIPAL,
      marca: { nome: "Marca preservada" },
      tokenFeed: "ficticio",
    });
    await db.exec(`update imobiliaria.site set config=jsonb_set(config,'{urlPublica}','"https://outra.invalid"');`);
    await expect(atualizarUrlPublica(db)).rejects.toThrow("Endereço atual não autorizado");
    expect(
      (await db.query<{ url: string }>("select config->>'urlPublica' as url from imobiliaria.site")).rows[0]?.url,
    ).toBe("https://outra.invalid");
  } finally {
    await db.close();
  }
}, 30_000);
