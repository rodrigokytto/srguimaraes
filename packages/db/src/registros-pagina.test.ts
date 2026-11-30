import { describe, expect, it } from "vitest";
import { listarPorVinculo, RegistrosMemoria } from "./registros.ts";

const t = "00000000-0000-4000-8000-000000000001";
const e = "00000000-0000-4000-8000-000000000002";
const op = { vinculo: { campo: "conviteId", valor: "convite" }, campoOrdem: "recebidaEm", limite: 2 };
describe("página de registros vinculados", () => {
  it("limita, desempata e mantém cursor estável com inserção posterior", async () => {
    const r = new RegistrosMemoria();
    await r.transacao(t, async (tx) => {
      for (const id of ["a", "b", "c", "d", "e"])
        await tx.salvar("versao", id, e, {
          conviteId: "convite",
          recebidaEm: "2026-11-12T12:00:00.000Z",
          versao: 1,
          anexos: [id],
        });
      await tx.salvar("versao", "outro", e, { conviteId: "outro", recebidaEm: "2026-11-12T12:00:00.000Z" });
      await tx.salvar("versao", "empresa", t, { conviteId: "convite", recebidaEm: "2026-11-12T12:00:00.000Z" });
    });
    const a = await r.transacao(t, (tx) => tx.paginaPorVinculo("versao", e, op));
    expect(a.itens.map((x) => x.id)).toEqual(["e", "d"]);
    await r.transacao(t, (tx) =>
      tx.salvar("versao", "f", e, { conviteId: "convite", recebidaEm: "2026-11-13T12:00:00.000Z" }),
    );
    const b = await r.transacao(t, (tx) => tx.paginaPorVinculo("versao", e, { ...op, antes: a.proximo! }));
    expect(b.itens.map((x) => x.id)).toEqual(["c", "b"]);
    const c = await r.transacao(t, (tx) => tx.paginaPorVinculo("versao", e, { ...op, antes: b.proximo! }));
    expect(c.itens.map((x) => x.id)).toEqual(["a"]);
    expect(c.proximo).toBeNull();
    expect((await r.transacao(e, (tx) => tx.paginaPorVinculo("versao", e, op))).itens).toEqual([]);
  });
  it("filtra período, atributos e anexos antes do limite", async () => {
    const r = new RegistrosMemoria();
    await r.transacao(t, async (tx) => {
      for (let n = 1; n <= 6; n++)
        await tx.salvar("versao", String(n), e, {
          conviteId: "convite",
          recebidaEm: `2026-11-0${n}T12:00:00.000Z`,
          versao: n,
          anexos: n % 2 ? [] : ["anexo"],
        });
    });
    const p = await r.transacao(t, (tx) =>
      tx.paginaPorVinculo("versao", e, {
        ...op,
        de: "2026-11-02",
        ate: "2026-11-06",
        iguais: { versao: 4 },
        colecao: { campo: "anexos", presente: true },
      }),
    );
    expect(p.itens.map((x) => x.id)).toEqual(["4"]);
    await expect(r.transacao(t, (tx) => tx.paginaPorVinculo("versao", e, { ...op, limite: 5000 }))).rejects.toThrow();
    await expect(
      r.transacao(t, (tx) => tx.paginaPorVinculo("versao", e, { ...op, campoOrdem: "x');drop table x;--" })),
    ).rejects.toThrow();
  });
  it("listarPorVinculo percorre todas as páginas filtrando no banco, sem trazer outros vínculos", async () => {
    const r = new RegistrosMemoria();
    await r.transacao(t, async (tx) => {
      for (let n = 0; n < 120; n++)
        await tx.salvar("venda", `v${n}`, e, {
          caixaId: n % 2 ? "c1" : "c2",
          em: `2026-11-20T12:${String(n % 60).padStart(2, "0")}:00Z`,
        });
    });
    const todas = await r.transacao(t, (tx) =>
      listarPorVinculo<{ caixaId: string }>(tx, "venda", e, {
        vinculo: { campo: "caixaId", valor: "c1" },
        campoOrdem: "em",
      }),
    );
    expect(todas).toHaveLength(60);
    expect(todas.every((v) => v.caixaId === "c1")).toBe(true);
  });
});
