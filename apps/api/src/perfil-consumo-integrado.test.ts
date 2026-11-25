import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { moduloCore, NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { expect, it } from "vitest";

/** Migration 0004 no Postgres (PGlite): `perfil_consumo` existe e só aceita consentimento explícito. */
it("perfil_consumo: finalidade nova no banco, exige consentimento e é revogável", async () => {
  const db = new PGlite();
  const pasta = new URL("../../../packages/mod-core/migrations/", import.meta.url);
  for (const f of readdirSync(pasta).sort()) await db.exec(readFileSync(new URL(f, pasta), "utf8"));
  const servicos = new RegistroServicos(),
    eventos = new BarramentoMemoria(),
    banco = drizzle(db);
  await moduloCore.iniciar?.({ db: banco, servicos, eventos });
  const tenant = "00000000-0000-4000-8000-000000000001",
    pessoa = "00000000-0000-4000-8000-0000000000a1";
  await db.exec(`insert into core.tenants (id, nome) values ('${tenant}', 'Tenant fictício') on conflict do nothing`);
  const core = moduloCore.router.createCaller({
    tenantId: tenant,
    usuarioId: "teste",
    permissoes: new Set(["core.consentimento.registrar"]),
    db: banco,
    eventos,
    servicos,
  }) as unknown as {
    consentimentos: {
      registrar(i: Record<string, string>): Promise<unknown>;
      revogar(i: { pessoaId: string; finalidade: string }): Promise<unknown>;
    };
  };
  const c = servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS);
  const base = {
    pessoaId: pessoa,
    finalidade: "perfil_consumo",
    canal: "ensaio",
    textoApresentado: "Autorizo usar meus dados do Open Finance para personalizar o atendimento.",
  };

  await expect(core.consentimentos.registrar({ ...base, baseLegal: "legitimo_interesse" })).rejects.toThrow(
    "exige consentimento explícito",
  );
  expect(await c.possuiBase(tenant, pessoa, "perfil_consumo")).toBe(false);

  await core.consentimentos.registrar({ ...base, baseLegal: "consentimento" });
  expect(await c.possuiBase(tenant, pessoa, "perfil_consumo")).toBe(true);
  // Finalidades separadas: autorizar o perfil de consumo não autoriza o Open Finance de crédito.
  expect(await c.possuiBase(tenant, pessoa, "open_finance")).toBe(false);

  await core.consentimentos.revogar({ pessoaId: pessoa, finalidade: "perfil_consumo" });
  expect(await c.possuiBase(tenant, pessoa, "perfil_consumo")).toBe(false);
  await db.close();
}, 30000);
