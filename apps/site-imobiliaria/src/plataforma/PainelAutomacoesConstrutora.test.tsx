import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NAV_SECTIONS } from "./navigation.config";
import { PainelAutomacoesConstrutora, rotuloIntervalo } from "./PainelAutomacoesConstrutora";

describe("Painel de Automações da Construtora", () => {
  afterEach(() => vi.restoreAllMocks());

  it("renderiza o estado de carregamento sem quebrar no SSR", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PainelAutomacoesConstrutora />
      </MemoryRouter>,
    );
    expect(html).toContain("Carregando automações da Construtora");
    expect(html).toContain("aria-busy");
    vi.unstubAllGlobals();
  });

  it("formata intervalos em min, horas, dias e semanas", () => {
    expect(rotuloIntervalo(30)).toBe("30 min");
    expect(rotuloIntervalo(360)).toBe("6 h");
    expect(rotuloIntervalo(1440)).toBe("1 dia(s)");
    expect(rotuloIntervalo(10080)).toBe("1 semana(s)");
  });

  it("o menu da plataforma tem a entrada de Automações Agendadas na Construtora", () => {
    const item = NAV_SECTIONS.find((i) => i.path === "/construtora/rotinas-automaticas");
    expect(item).toBeDefined();
    expect(item?.label).toBe("Automações Agendadas");
  });
});
