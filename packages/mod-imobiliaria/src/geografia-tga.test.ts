import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { referenciaBairroTga } from "./geografia-tga.ts";

function dentro(x: number, y: number, anel: number[][]) {
  let resultado = false;
  for (let i = 0; i < anel.length - 1; i++) {
    const a = anel[i]!,
      b = anel[i + 1]!;
    if (a[1]! > y !== b[1]! > y && x < ((b[0]! - a[0]!) * (y - a[1]!)) / (b[1]! - a[1]!) + a[0]!)
      resultado = !resultado;
  }
  return resultado;
}
describe("referências geográficas públicas", () => {
  it("preserva os28 bairros oficiais e pontos representativos dentro dos polígonos, sem cair nos furos", () => {
    const base = JSON.parse(
      readFileSync(
        new URL("../../../apps/site-imobiliaria/public/mapas/tga-bairros-ibge-2022.geojson", import.meta.url),
        "utf8",
      ),
    ) as {
      features: {
        properties: { bairro: string; codigoIbge: string };
        geometry: { type: string; coordinates: unknown };
      }[];
    };
    expect(base.features).toHaveLength(28);
    for (const f of base.features) {
      expect(f.properties.codigoIbge.startsWith("5107958")).toBe(true);
      const r = referenciaBairroTga(f.properties.bairro)!;
      expect(r.fonte).toBe("IBGE/Censo 2022");
      const [lat, lon] = r.centro;
      const poligonos = (
        f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates
      ) as number[][][][];
      expect(
        poligonos.some((p) => dentro(lon, lat, p[0]!) && !p.slice(1).some((anel) => dentro(lon, lat, anel))),
        f.properties.bairro,
      ).toBe(true);
    }
  });
  it("normaliza abreviação explícita e prioriza IBGE sem escolher lugar ambíguo", () => {
    expect(referenciaBairroTga("JD. EUROPA")?.fonte).toBe("IBGE/Censo 2022");
    expect(referenciaBairroTga("Jardim Tangará II")).toBeUndefined();
    expect(referenciaBairroTga("Bairro totalmente inexistente para validação")).toBeUndefined();
  });
});
