import { expect, it } from "vitest";
import { periodoMapa } from "./periodo-mapa.ts";

const agora = new Date("2026-10-31T15:00:00Z");
it("aceita o dia final inteiro, limitado ao momento atual, e consulta a janela anterior", () => {
  const p = periodoMapa({ inicio: "2026-10-01", fim: "2026-10-31", dias: 30 }, agora);
  expect(p.inicio.toISOString()).toBe("2026-10-01T00:00:00.000Z");
  expect(p.fim.toISOString()).toBe(agora.toISOString());
  expect(p.consultarDesde < p.inicio).toBe(true);
});
it("recusa datas inexistentes, invertidas, incompletas, futuras e mais de 180 dias", () => {
  for (const [inicio, fim] of [
    ["2026-02-30", "2026-03-05"],
    ["2026-10-31", "2026-10-01"],
    ["2026-10-01", undefined],
    ["2026-11-01", "2026-11-02"],
    ["2026-01-01", "2026-10-31"],
  ]) {
    expect(() => periodoMapa({ inicio, fim, dias: 30 }, agora)).toThrow();
  }
});
