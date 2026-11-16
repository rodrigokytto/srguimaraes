import { describe, expect, it } from "vitest";
import { aderencia } from "./aderencia.ts";

/** O formato de moeda usa espaço não separável depois de "R$". */
const texto = (l: string[]) => l.map((x) => x.replace(/\u00a0/g, " "));

const imovel = {
  finalidades: ["venda" as const],
  tipo: "casa" as const,
  cidade: "Tangará da Serra",
  bairro: "Jardim Itália",
  precoVenda: 420_000,
  precoAluguel: undefined,
  quartos: 3,
  suites: 1,
  vagas: 2,
  areaConstruida: 120,
  areaTerreno: 300,
  aceitaFinanciamento: true,
  mcmv: false,
  caracteristicas: ["Piscina", "Área gourmet"],
};

describe("aderência imóvel × perfil de busca", () => {
  it("atende tudo: 100 pontos com o motivo de cada item", () => {
    const a = aderencia(imovel, {
      finalidade: "venda",
      tipos: ["casa"],
      cidade: "tangara da serra",
      bairros: ["jardim italia"],
      precoMax: 450_000,
      quartosMin: 3,
      aceitaFinanciamento: true,
      caracteristicas: ["piscina"],
    });
    expect(a).toMatchObject({ pontos: 100, eliminado: false, atencao: [] });
    expect(a.atende).toContain("No bairro desejado (Jardim Itália)");
  });

  it("finalidade, tipo e cidade eliminam", () => {
    expect(aderencia(imovel, { finalidade: "aluguel" }).eliminado).toBe(true);
    expect(aderencia(imovel, { tipos: ["apartamento"] }).atencao[0]).toMatch(/fora dos tipos/);
    expect(aderencia(imovel, { cidade: "Cuiabá" }).eliminado).toBe(true);
  });

  it("tolera até 10% acima do teto e um quarto a menos, explicando o desconto", () => {
    const a = aderencia(imovel, { precoMax: 400_000, quartosMin: 4 });
    expect(a.eliminado).toBe(false);
    expect(a.pontos).toBe(50);
    expect(texto(a.atencao)).toEqual(["R$ 20.000 acima do teto (5%)", "3 quartos, pediu 4"]);
  });

  it("muito acima do teto e fora do bairro pontua baixo", () => {
    const a = aderencia(imovel, { precoMax: 300_000, bairros: ["Centro"] });
    expect(a.pontos).toBe(0);
    expect(texto(a.atencao)).toEqual(["40% acima do teto de R$ 300.000", "Fora dos bairros desejados (Jardim Itália)"]);
  });

  it("sem critério para comparar, nota neutra", () => {
    expect(aderencia(imovel, { finalidade: "venda" }).pontos).toBe(60);
  });
});
