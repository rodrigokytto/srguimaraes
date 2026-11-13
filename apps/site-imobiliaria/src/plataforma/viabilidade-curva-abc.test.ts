import { describe, expect, it } from "vitest";
import { CUB_MT_SINDUSCON_2026 } from "./PainelViabilidadeCurvaAbc";

describe("CUB-MT Sinduscon 2026 e Referenciais Normativos NBR 12.721", () => {
  it("contem os 6 padroes oficiais do CUB-MT", () => {
    expect(CUB_MT_SINDUSCON_2026.length).toBe(6);
    const codigos = CUB_MT_SINDUSCON_2026.map((p) => p.codigo);
    expect(codigos).toContain("R1-B");
    expect(codigos).toContain("R1-N");
    expect(codigos).toContain("R1-A");
    expect(codigos).toContain("PP-4-N");
    expect(codigos).toContain("R-8-N");
    expect(codigos).toContain("CSL-8-N");
  });

  it("verifica se a decomposicao percentual do padrao R1-N soma 100%", () => {
    const r1n = CUB_MT_SINDUSCON_2026.find((p) => p.codigo === "R1-N");
    expect(r1n).toBeDefined();
    if (r1n) {
      const soma = r1n.materiaisPerc + r1n.maoObraPerc + r1n.despAdmPerc + r1n.equipamentosPerc;
      expect(Math.round(soma)).toBe(100);
      expect(r1n.valorM2).toBeGreaterThan(2000);
      expect(r1n.valorM2).toBeLessThan(3000);
    }
  });

  it("valida precos coerentes entre padroes baixo, normal e alto", () => {
    const r1b = CUB_MT_SINDUSCON_2026.find((p) => p.codigo === "R1-B")!;
    const r1n = CUB_MT_SINDUSCON_2026.find((p) => p.codigo === "R1-N")!;
    const r1a = CUB_MT_SINDUSCON_2026.find((p) => p.codigo === "R1-A")!;

    expect(r1b.valorM2).toBeLessThan(r1n.valorM2);
    expect(r1n.valorM2).toBeLessThan(r1a.valorM2);
  });
});
