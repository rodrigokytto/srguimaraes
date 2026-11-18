import { describe, expect, it } from "vitest";
import {
  BAIRROS_REFERENCIA_TANGARA,
  BASE_FRETES_TANGARA,
  DISTRITOS_REFERENCIA_TANGARA,
} from "./erp-fretes-tangara-base.ts";

describe("cobertura inicial de Tangará da Serra", () => {
  it("mantém os 28 bairros numerados e os quatro distritos sem duplicar cobertura", () => {
    expect(BAIRROS_REFERENCIA_TANGARA).toHaveLength(28);
    expect(DISTRITOS_REFERENCIA_TANGARA).toHaveLength(4);
    expect(BASE_FRETES_TANGARA).toHaveLength(32);
    expect(new Set(BASE_FRETES_TANGARA.map((f) => f.codigo)).size).toBe(32);
    expect(BASE_FRETES_TANGARA.flatMap((f) => f.bairros)).toEqual([...BAIRROS_REFERENCIA_TANGARA]);
    expect(BASE_FRETES_TANGARA.flatMap((f) => f.localidades)).toEqual([...DISTRITOS_REFERENCIA_TANGARA]);
  });
  it("não inventa tarifas, CEP, prazo, direção, distância máxima ou homologação", () => {
    for (const f of BASE_FRETES_TANGARA) {
      expect(f.status).toBe("rascunho");
      expect(f.coberturaConferida).toBe(false);
      expect(f.valorFixoCentavos).toBeNull();
      expect(f.valorKmCentavos).toBeNull();
      expect(f.prazoMaxHoras).toBeNull();
      expect(f.distanciaMaxKm).toBeNull();
      expect(f.faixasCep).toEqual([]);
      expect(f.diasAtendimento).toEqual([]);
      expect(f.fonteReferencia).toMatch(/^https:/);
      expect(["central", "personalizada", "rural"]).toContain(f.regiao);
    }
  });
});
