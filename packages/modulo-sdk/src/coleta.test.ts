import { describe, expect, it } from "vitest";
import { validarColetaDocumento } from "./coleta.ts";

const agora = new Date("2026-10-29T15:00:00Z");
const coleta = () => ({
  origem: "camera",
  localizacao: { latitude: 0, longitude: 0, precisaoMetros: 20, obtidaEm: agora.toISOString() },
});
describe("proveniência da coleta", () => {
  it("aceita zero como coordenada válida e mantém precisão declarada", () => {
    expect(validarColetaDocumento(coleta(), agora).localizacao.latitude).toBe(0);
  });
  it("recusa coordenadas fora do intervalo, precisão inválida e data futura", () => {
    for (const alteracao of [
      { latitude: 91 },
      { longitude: -181 },
      { precisaoMetros: -1 },
      { obtidaEm: "2026-10-30T15:00:00Z" },
    ])
      expect(() =>
        validarColetaDocumento({ ...coleta(), localizacao: { ...coleta().localizacao, ...alteracao } }, agora),
      ).toThrow();
  });
  it("recusa coleta sem localização e localização antiga", () => {
    expect(() => validarColetaDocumento({ origem: "camera" }, agora)).toThrow();
    expect(() =>
      validarColetaDocumento(
        { ...coleta(), localizacao: { ...coleta().localizacao, obtidaEm: "2026-10-27T15:00:00Z" } },
        agora,
      ),
    ).toThrow();
  });
});
