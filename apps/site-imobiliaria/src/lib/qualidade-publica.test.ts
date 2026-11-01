import { describe, expect, it } from "vitest";
import { conferirAreaDescricao, coordenadaPublica, custosPublicos } from "./qualidade-publica";

describe("confiança na ficha pública", () => {
  it("não transforma custos ausentes em zero nem subtotal em total mensal", () => {
    expect(custosPublicos({ precoAluguel: 2000 })).toMatchObject({ completo: false, mensal: null });
    expect(custosPublicos({ precoAluguel: 2000, valorCondominio: 0, iptuAnual: 1200 })).toMatchObject({
      completo: true,
      mensal: 2100,
    });
    expect(custosPublicos({ valorCondominio: Number.NaN, iptuAnual: -1 }).completo).toBe(false);
  });
  it("sinaliza divergência sem substituir a área cadastrada pela descrição", () => {
    expect(conferirAreaDescricao({ areaConstruida: 130, descricao: "Construção: 129,88m²" })).toEqual({
      cadastrada: 130,
      descrita: 129.88,
      arredondamento: true,
    });
    expect(conferirAreaDescricao({ areaConstruida: 130, descricao: "Construção: 120 m²" })).toMatchObject({
      arredondamento: false,
    });
    expect(conferirAreaDescricao({ areaConstruida: 129.88, descricao: "Área construída: 129,88 m²" })).toBeNull();
    expect(conferirAreaDescricao({ areaConstruida: 130, descricao: "Terreno: 250 m²" })).toBeNull();
  });
  it("aceita somente coordenadas aproximadas válidas; não inventa um ponto para bairro", () => {
    expect(coordenadaPublica({ latitude: -14.6, longitude: -57.5 })).toEqual([-14.6, -57.5]);
    for (const i of [
      {},
      { latitude: 0, longitude: 0 },
      { latitude: 91, longitude: -57 },
      { latitude: -14, longitude: Number.NaN },
    ])
      expect(coordenadaPublica(i)).toBeNull();
  });
});
