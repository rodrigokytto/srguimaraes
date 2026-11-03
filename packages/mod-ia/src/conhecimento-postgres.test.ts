import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { comTenant, conectar, RegistrosPostgres } from "@plataforma/db";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BaseConhecimento } from "./conhecimento.ts";
import { pesquisaDocumentalPostgres } from "./pesquisa-documental.ts";

const T = "00000000-0000-4000-8000-000000000201",
  OUTRO = "00000000-0000-4000-8000-000000000202",
  E = "00000000-0000-4000-8000-000000000211";
const escopo = { tenantId: T, empresaId: E };
describe.skipIf(!process.env.TESTES_IA_POSTGRES_URL)("Pesquisa documental em PostgreSQL real", () => {
  let admin: ReturnType<typeof conectar>, restrita: ReturnType<typeof conectar>, urlRestrita: string;
  beforeAll(async () => {
    const url = process.env.TESTES_IA_POSTGRES_URL!;
    admin = conectar(url);
    const migration = readFileSync(new URL("../migrations/0001_ia.sql", import.meta.url), "utf8");
    await admin.pool.query(migration);
    await admin.pool.query(migration);
    const pesquisa = readFileSync(new URL("../migrations/0003_pesquisa_documental.sql", import.meta.url), "utf8");
    await admin.pool.query(pesquisa);
    await admin.pool.query(pesquisa);
    const papel = `ia_teste_${randomUUID().replaceAll("-", "")}`;
    await admin.pool.query(
      `CREATE ROLE ${papel} LOGIN PASSWORD 'senha-ficticia-local';GRANT USAGE ON SCHEMA ia TO ${papel};GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA ia TO ${papel};`,
    );
    const u = new URL(url);
    u.username = papel;
    u.password = "senha-ficticia-local";
    urlRestrita = u.toString();
    restrita = conectar(urlRestrita);
  }, 120000);
  afterAll(async () => {
    await restrita?.pool.end();
    await admin?.pool.end();
  });
  it("trata aspas em identificadores como nome literal, sem executar SQL adicional", async () => {
    const nome = 'teste"; SELECT 2 AS inesperado; --';
    const r = await comTenant(restrita.banco, T, (tx) => tx.execute(sql`SELECT 1 AS ${sql.identifier(nome)}`));
    expect(r.rows).toEqual([{ [nome]: 1 }]);
  });
  it("pesquisa em português com fontes persistentes, autorização e retirada", async () => {
    const base = new BaseConhecimento(
      new RegistrosPostgres(restrita.banco, "ia"),
      pesquisaDocumentalPostgres(restrita.banco),
      true,
    );
    const v = await base.registrar(escopo, "equipe", {
      chave: randomUUID(),
      titulo: "Procedimento fictício PG",
      origem: "Manual fictício",
      visibilidade: "equipe",
      paginas: [{ numero: 4, texto: "Os pagamentos de aluguéis dependem de conciliação financeira." }],
    });
    expect(await base.buscar(escopo, "pagamento", false)).toEqual([]);
    await base.aprovar(escopo, v.id, "admin");
    const nova = conectar(urlRestrita);
    try {
      const reaberta = new BaseConhecimento(
        new RegistrosPostgres(nova.banco, "ia"),
        pesquisaDocumentalPostgres(nova.banco),
        true,
      );
      expect(await reaberta.buscar(escopo, "pagamento", false)).toMatchObject([{ versaoId: v.id, pagina: 4 }]);
      expect(await reaberta.buscar({ ...escopo, tenantId: OUTRO }, "pagamento", true)).toEqual([]);
      expect(
        await reaberta.buscar({ ...escopo, empresaId: "00000000-0000-4000-8000-000000000212" }, "pagamento", true),
      ).toEqual([]);
      await reaberta.retirar(escopo, v.id, "admin");
      expect(await reaberta.buscar(escopo, "pagamento", true)).toEqual([]);
    } finally {
      await nova.pool.end();
    }
  });
  it("filtra restritos antes do limite e não mistura fonte de outra versão", async () => {
    const base = new BaseConhecimento(
      new RegistrosPostgres(restrita.banco, "ia"),
      pesquisaDocumentalPostgres(restrita.banco),
      true,
    );
    for (let i = 0; i < 9; i++) {
      const v = await base.registrar(escopo, "admin", {
        chave: randomUUID(),
        titulo: "Conferência restrita",
        origem: "Teste fictício",
        visibilidade: "restrito",
        paginas: [{ numero: 1, texto: "chavebuscaespecial ".repeat(30) }],
      });
      await base.aprovar(escopo, v.id, "admin");
    }
    const entrada = {
      chave: randomUUID(),
      titulo: "Procedimento da equipe",
      origem: "Teste fictício",
      visibilidade: "equipe" as const,
      paginas: [{ numero: 8, texto: "A chavebuscaespecial consta neste procedimento revisado." }],
    };
    const v = await base.registrar(escopo, "admin", entrada);
    await base.aprovar(escopo, v.id, "admin");
    expect(await base.buscar(escopo, "chavebuscaespecial", false)).toMatchObject([{ versaoId: v.id, pagina: 8 }]);
    const atual = await base.registrar(escopo, "admin", {
      ...entrada,
      chave: randomUUID(),
      documentoId: v.documentoId,
      paginas: [{ numero: 9, texto: "A nova chavebuscaespecial segue o procedimento atualizado." }],
    });
    await base.aprovar(escopo, atual.id, "admin");
    const fontes = await base.buscar(escopo, "chavebuscaespecial", false);
    expect(fontes).toHaveLength(1);
    expect(fontes[0]).toMatchObject({ versaoId: atual.id, versao: 2, pagina: 9 });
  });
});
