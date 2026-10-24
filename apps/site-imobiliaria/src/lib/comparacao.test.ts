import { expect, it } from "vitest";
import { resumoComparacao } from "./comparacao";

const base = {
  tipo: "casa",
  finalidades: ["venda", "aluguel"],
  precoVenda: 300000,
  precoAluguel: 1500,
  areaConstruida: 100,
  areaTerreno: 300,
  valorCondominio: 200,
  iptuAnual: 1200,
};
it("separa compra, locação, manutenção e bases de área", () => {
  expect(resumoComparacao(base)).toEqual({
    baseArea: "construída",
    precoM2: 3000,
    custoLocacao: 1800,
    manutencao: 300,
    pendencias: [],
  });
  expect(resumoComparacao({ ...base, tipo: "terreno" }).precoM2).toBe(1000);
  expect(resumoComparacao({ ...base, tipo: "casa", areaConstruida: undefined }).precoM2).toBeNull();
});
it("ausência não vira custo zero e zero informado é válido", () => {
  expect(resumoComparacao({ ...base, iptuAnual: undefined }).custoLocacao).toBeNull();
  expect(resumoComparacao({ ...base, iptuAnual: undefined }).pendencias).toContain("IPTU anual");
  expect(resumoComparacao({ ...base, iptuAnual: 0, valorCondominio: 0 }).custoLocacao).toBe(1500);
});
