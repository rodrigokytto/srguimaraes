import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type DiaClima, diaCurto, janelaServico, SecaoClimaObrasConstrutora } from "./SecaoClimaObrasConstrutora";

const dia = (
  data: string,
  chuvaMm: number,
  risco: DiaClima["risco"] = chuvaMm >= 20 ? "alto" : chuvaMm >= 5 ? "atencao" : "baixo",
): DiaClima => ({
  data,
  chuvaMm,
  probabilidadePct: 50,
  descricao: "Chuva fraca",
  tMaxC: 31,
  tMinC: 22,
  ventoMaxKmh: 10,
  risco,
});

describe("Seção Clima das Obras", () => {
  afterEach(() => vi.restoreAllMocks());

  it("renderiza carregamento sem quebrar no SSR", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    const html = renderToStaticMarkup(<SecaoClimaObrasConstrutora />);
    expect(html).toContain("Carregando previsão das obras");
    vi.unstubAllGlobals();
  });

  it("formata datas curtas", () => {
    expect(diaCurto("2026-12-16")).toBe("16/12");
    expect(diaCurto("x")).toBe("x");
  });

  it("encontra janela de 2 dias secos seguidos", () => {
    const dias = [dia("2026-12-16", 30), dia("2026-12-17", 0), dia("2026-12-18", 0), dia("2026-12-19", 6)];
    expect(
      janelaServico({ id: "c", nome: "Cobertura", chuvaMaximaMm: 3, diasNecessarios: 2, motivo: "" }, dias),
    ).toEqual({
      inicio: "2026-12-17",
      fim: "2026-12-18",
    });
    expect(janelaServico(undefined, dias)).toBeNull();
    expect(janelaServico({ id: "t", nome: "T", chuvaMaximaMm: 0, diasNecessarios: 3, motivo: "" }, dias)).toBeNull();
  });
});
