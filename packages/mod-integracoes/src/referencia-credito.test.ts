import { describe, expect, it, vi } from "vitest";
import { consultarReferenciaPessoal } from "./referencia-credito.ts";

const agora = new Date("2026-10-22T12:00:00Z");
function fonte(data = "01/08/2026", valor = "6.39") {
  return vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify([{ data, valor }])));
}
describe("Referência oficial de crédito pessoal", () => {
  it("consulta série mensal compatível, mantém fonte e período e não oferece crédito", async () => {
    const f = fonte(),
      r = await consultarReferenciaPessoal(f, agora);
    expect(r.taxaMensal).toBe(6.39);
    expect(r.periodo).toBe("2026-08");
    expect(r.unidade).toBe("percentual_ao_mes");
    expect(f.mock.calls[0]?.[0]).toContain("bcdata.sgs.25464/");
    expect(f.mock.calls[0]?.[1]?.redirect).toBe("error");
  });
  it.each([
    ["01/01/2026", "1"],
    ["01/12/2026", "1"],
    ["31/02/2026", "1"],
    ["01/08/2026", "NaN"],
    ["01/08/2026", "-1"],
  ])("recusa referência inválida %s %s", async (d, v) => {
    await expect(consultarReferenciaPessoal(fonte(d, v), agora)).rejects.toThrow();
  });
  it("não inventa dados em indisponibilidade", async () => {
    await expect(
      consultarReferenciaPessoal(
        vi.fn<typeof fetch>().mockResolvedValue(new Response("privado", { status: 503 })),
        agora,
      ),
    ).rejects.toThrow("indisponível");
  });
});
