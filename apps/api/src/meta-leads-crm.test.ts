import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { criarModuloCrm } from "@plataforma/mod-crm";
import { ArmazemPessoasMemoria, criarModuloPessoas } from "@plataforma/mod-pessoas";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { expect, it } from "vitest";
import { criarPonteLeadsMeta } from "./meta-leads-crm.ts";

it("lead social da ótica chega ao funil correto uma vez, sem dado pessoal nos eventos", async () => {
  const db = new PGlite();
  try {
    await db.exec(readFileSync(new URL("../../../packages/mod-crm/migrations/0001_crm.sql", import.meta.url), "utf8"));
    const eventos = new BarramentoMemoria(),
      servicos = new RegistroServicos();
    const pessoas = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria(), exemplo: false });
    const crm = criarModuloCrm();
    const deps = { db: drizzle(db), eventos, servicos };
    await pessoas.modulo.iniciar?.(deps);
    await crm.iniciar?.(deps);
    for (const [tipo, handler] of Object.entries(crm.eventosConsumidos ?? {})) eventos.assinar(tipo, handler);
    const recebidos: unknown[] = [];
    eventos.assinar("pessoas.lead.vinculado", (e) => {
      recebidos.push(e.dados);
    });
    const entregar = criarPonteLeadsMeta({ pessoas: pessoas.servico, eventos });
    const lead = {
      tenantId: "00000000-0000-4000-8000-000000000001",
      empresaId: "00000000-0000-4000-8000-000000000011",
      leadId: "00000000-0000-4000-8000-000000000021",
      negocio: "otica" as const,
      empresaNome: "Ótica fictícia",
      nome: "Cliente fictício",
      telefone: "65900000001",
      email: null,
      origem: "instagram" as const,
    };
    await entregar(lead);
    await entregar(lead);
    const funis = (await db.query<{ nome: string }>("select nome from crm.funil")).rows;
    expect(funis).toEqual([{ nome: "Atendimento da ótica" }]);
    expect((await db.query("select * from crm.oportunidade")).rows).toHaveLength(1);
    expect(JSON.stringify(recebidos)).not.toMatch(/Cliente fictício|65900000001|email|telefone/);
    const perfil = await pessoas.servico.resumo(lead.tenantId);
    expect(perfil.cadastros).toBe(1);
  } finally {
    await db.close();
  }
}, 30000);
