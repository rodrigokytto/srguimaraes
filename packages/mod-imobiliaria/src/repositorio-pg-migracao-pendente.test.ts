import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { DEMO_EMPRESA_GUIMARAES, DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { RepositorioPostgres } from "./repositorio-pg.ts";
import { STATUS_VISIVEIS } from "./tipos.ts";

/**
 * Banco de produção sem a migração 0007 (pgvector não habilitado): o site público não pode cair.
 * Antes da correção, toda listagem selecionava analise_fotos/embedding/embedding_versao e falhava.
 */
describe("repositório Postgres sem a migração 0007", () => {
  let repo: RepositorioPostgres;
  const agora = new Date("2026-11-24T12:00:00Z");

  beforeAll(async () => {
    const pg = new PGlite();
    for (const m of [
      "0001_imobiliaria.sql",
      "0002_inteligencia.sql",
      "0003_auditoria.sql",
      "0004_proxima_acao.sql",
      "0005_eventos_pedido.sql",
      "0006_videos_ficha.sql",
    ])
      await pg.exec(readFileSync(new URL(`../migrations/${m}`, import.meta.url), "utf8"));
    repo = new RepositorioPostgres(drizzle(pg) as unknown as Banco);
    await repo.salvarSite(siteGuimaraes());
    for (const i of imoveisDemonstracao(agora)) await repo.salvarImovel(i);
  }, 30000);

  it("lista, abre e grava imóveis sem as colunas de IA", async () => {
    const lista = await repo.listarImoveis(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, STATUS_VISIVEIS);
    expect(lista.length).toBeGreaterThan(0);
    const primeiro = lista[0]!;
    expect(primeiro.embedding).toBeUndefined();
    expect(primeiro.analiseFotos).toBeUndefined();

    const porChave = await repo.obterImovelPorChave(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, primeiro.slug);
    expect(porChave?.id).toBe(primeiro.id);
    expect((await repo.obterImovel(DEMO_TENANT, primeiro.id))?.id).toBe(primeiro.id);

    // Gravar com dados de IA não pode derrubar o cadastro: as colunas ausentes são ignoradas.
    await repo.salvarImovel({ ...primeiro, titulo: "Título revisado", embedding: [0.1, 0.2], embeddingVersao: "v1" });
    expect((await repo.obterImovel(DEMO_TENANT, primeiro.id))?.titulo).toBe("Título revisado");
  });
});
