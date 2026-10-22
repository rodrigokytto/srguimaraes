import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { moduloCore, NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import { ArmazemPessoasMemoria, criarModuloPessoas } from "@plataforma/mod-pessoas";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { expect, it } from "vitest";

it("Core e Cliente 360 tomam a mesma decisão após descadastro sem autorização antiga no Core", async () => {
  const db = new PGlite();
  for (const f of ["0001_core.sql", "0002_lembrete_saude_visual.sql", "0003_consentimento_empresa.sql"])
    await db.exec(readFileSync(new URL(`../../../packages/mod-core/migrations/${f}`, import.meta.url), "utf8"));
  const pessoas = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria(), exemplo: false }),
    servicos = new RegistroServicos(),
    eventos = new BarramentoMemoria(),
    banco = drizzle(db),
    deps = { db: banco, servicos, eventos };
  await moduloCore.iniciar?.(deps);
  await pessoas.modulo.iniciar?.(deps);
  for (const [tipo, handler] of Object.entries(pessoas.modulo.eventosConsumidos ?? {})) eventos.assinar(tipo, handler);
  const t = "00000000-0000-4000-8000-000000000001",
    e = "00000000-0000-4000-8000-000000000011";
  const p = await pessoas.servico.identificar(
    t,
    {
      empresaId: e,
      empresaTipo: "imobiliaria",
      empresaNome: "Empresa fictícia",
      sistema: "ensaio",
      idExterno: "ficticio-1",
      nome: "Cliente fictício consentimento",
      consentimentos: [
        { finalidade: "compartilhamento_grupo", situacao: "concedido", baseLegal: "consentimento", canal: "ensaio" },
      ],
    },
    "teste",
  );
  const c = servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS);
  expect(await c.possuiBase(t, p.pessoaId, "compartilhamento_grupo")).toBe(true);
  const chamar = moduloCore.router.createCaller({
    tenantId: t,
    usuarioId: "teste",
    permissoes: new Set(["core.consentimento.registrar"]),
    db: banco,
    eventos,
    servicos,
  }) as unknown as { consentimentos: { revogar(input: { pessoaId: string; finalidade: string }): Promise<unknown> } };
  await chamar.consentimentos.revogar({ pessoaId: p.pessoaId, finalidade: "compartilhamento_grupo" });
  expect(await c.possuiBase(t, p.pessoaId, "compartilhamento_grupo")).toBe(false);
  expect((await pessoas.servico.evidenciasConsentimento(t, p.pessoaId, "compartilhamento_grupo"))[0]?.situacao).toBe(
    "revogado",
  );
  await db.close();
}, 30000);
