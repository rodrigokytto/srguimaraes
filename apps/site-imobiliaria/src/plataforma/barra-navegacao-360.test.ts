import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MODULOS_ESTRATEGICOS_360 } from "./BarraNavegacaoRapidaModulos360";

describe("Barra de Navegação Rápida Módulos 360", () => {
  it("deve conter apenas atalhos válidos cujas rotas existem em App.tsx", () => {
    const caminhoApp = resolve(__dirname, "../App.tsx");
    const conteudoApp = readFileSync(caminhoApp, "utf-8");

    // A quantidade de atalhos é decisão de produto ("não tirar nada"); o que o teste garante é que
    // todo atalho leva a uma rota registrada.
    expect(MODULOS_ESTRATEGICOS_360.length).toBeGreaterThan(0);

    for (const modulo of MODULOS_ESTRATEGICOS_360) {
      const subRota = modulo.slug.replace(/^\/plataforma\/?/, "");
      const rotaPresente =
        conteudoApp.includes(`path="${subRota}"`) ||
        conteudoApp.includes(`path="/${subRota}"`) ||
        conteudoApp.includes(`to="${modulo.slug}"`);

      expect(
        rotaPresente,
        `O atalho '${modulo.curto}' com slug '${modulo.slug}' não possui rota registrada em App.tsx!`,
      ).toBe(true);
    }
  });

  it("não repete atalhos", () => {
    const slugs = MODULOS_ESTRATEGICOS_360.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
