import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { criarModuloCrm } from "@plataforma/mod-crm";
import { ArmazemPessoasMemoria, criarModuloPessoas } from "@plataforma/mod-pessoas";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { expect, it } from "vitest";

it("lead recebido chega a Pessoas e CRM uma única vez, com evento downstream sem contatos", async () => {
  const db = new PGlite();
  await db.exec(readFileSync(new URL("../../../packages/mod-crm/migrations/0001_crm.sql", import.meta.url), "utf8"));
  const eventos = new BarramentoMemoria(),
    servicos = new RegistroServicos(),
    banco = drizzle(db);
  const pessoas = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria(), exemplo: false });
  const crm = criarModuloCrm();
  const deps = { db: banco, eventos, servicos };
  await pessoas.modulo.iniciar?.(deps);
  await crm.iniciar?.(deps);
  for (const m of [pessoas.modulo, crm])
    for (const [tipo, handler] of Object.entries(m.eventosConsumidos ?? {})) eventos.assinar(tipo, handler);
  const recebidos: unknown[] = [];
  eventos.assinar("pessoas.lead.vinculado", async (e) => {
    recebidos.push(e.dados);
  });
  const t = "00000000-0000-4000-8000-000000000001",
    e = "00000000-0000-4000-8000-000000000011";
  const lead = {
    leadId: "00000000-0000-4000-8000-000000000021",
    empresaId: e,
    tipo: "visita",
    imovelId: null,
    imovelCodigo: null,
    nome: "Cliente fictício do fluxo",
    telefone: "(65) 90000-0001",
    email: null,
    consentimentoContato: true,
    consentimentoGrupo: false,
    origem: "site",
  };
  await eventos.publicar("imobiliaria.lead.recebido", t, lead);
  await eventos.publicar("imobiliaria.lead.recebido", t, lead);
  expect((await db.query("select * from crm.oportunidade")).rows).toHaveLength(1);
  expect((await db.query("select * from crm.funil")).rows).toHaveLength(1);
  expect(JSON.stringify(recebidos)).not.toContain("telefone");
  expect(JSON.stringify(recebidos)).not.toContain("nome");
  const row = (await db.query<{ pessoa_id: string }>("select pessoa_id from crm.oportunidade")).rows[0]!;
  expect(await pessoas.servico.empresasDaPessoa(t, row.pessoa_id)).toContain(e);
  await db.close();
}, 30000);
