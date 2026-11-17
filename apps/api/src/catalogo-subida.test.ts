import { describe, expect, it } from "vitest";

// Regressão de 17/11: um router de compatibilidade (objeto comum) unido ao appRouter estourava a pilha
// (RangeError) e derrubaria a API na subida. O catálogo precisa montar o appRouter sem erro.
describe("catálogo da API sobe", () => {
  it("monta o appRouter com os procedimentos dos módulos", async () => {
    const m = await import("./catalogo.ts");
    const procedimentos = Object.keys((m.appRouter as unknown as { _def: { procedures: object } })._def.procedures);
    expect(procedimentos.length).toBeGreaterThan(100);
  }, 60_000);
});
