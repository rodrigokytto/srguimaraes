import { describe, expect, it } from "vitest";
import { lerSinapiIbge } from "./sinapi-ibge.ts";

const cabecalho = { NC: "Nível Territorial (Código)", V: "Valor", D1C: "UF", D2C: "Variável", D3C: "Mês" };
const linha = (variavel: string, mes: string, valor: string) => ({
  NC: "3",
  MN: variavel === "48" ? "Reais" : "%",
  V: valor,
  D1C: "51",
  D1N: "Mato Grosso",
  D2C: variavel,
  D3C: mes,
});
const agora = new Date("2026-10-23T12:00:00Z");

describe("SINAPI/IBGE (SIDRA 2296)", () => {
  it("pega o mês mais recente do custo médio do m² e a variação em 12 meses", () => {
    const r = lerSinapiIbge(
      [cabecalho, linha("48", "202608", "2068.00"), linha("48", "202609", "2137.17"), linha("1198", "202609", "7.70")],
      agora,
    );
    expect(r).toMatchObject({ uf: "Mato Grosso", valorM2: 2137.17, referencia: "09/2026", variacao12mPct: 7.7 });
  });
  it("recusa resposta vazia, valor fora da faixa e mês futuro", () => {
    expect(() => lerSinapiIbge([cabecalho], agora)).toThrow();
    expect(() => lerSinapiIbge([cabecalho, linha("48", "202609", "12")], agora)).toThrow();
    expect(() => lerSinapiIbge([cabecalho, linha("48", "202701", "2200")], agora)).toThrow();
    expect(() => lerSinapiIbge({ erro: true }, agora)).toThrow();
  });
});
