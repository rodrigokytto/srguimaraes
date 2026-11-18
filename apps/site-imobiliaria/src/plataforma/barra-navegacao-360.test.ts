import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MODULOS_ESTRATEGICOS_360 } from "./BarraNavegacaoRapidaModulos360";

describe("Barra de Navegação Rápida Módulos 360", () => {
  it("deve conter apenas atalhos válidos cujas rotas existem em App.tsx", () => {
    const caminhoApp = resolve(__dirname, "../App.tsx");
    const conteudoApp = readFileSync(caminhoApp, "utf-8");

    expect(MODULOS_ESTRATEGICOS_360.length).toBeGreaterThan(0);
    expect(MODULOS_ESTRATEGICOS_360.length).toBe(5);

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

  it("não deve conter atalhos para telas ou módulos descontinuados", () => {
    const slugs = MODULOS_ESTRATEGICOS_360.map((m) => m.slug);
    const telasRemovidas = [
      "/plataforma/open-finance-conciliacao",
      "/plataforma/fotografo-ia-acervo",
      "/plataforma/portais-push-corretor",
      "/plataforma/mcp-dados-ia",
      "/plataforma/ia-governanca-lgpd",
      "/plataforma/busca-embeddings",
      "/plataforma/sketchup-video-obras",
      "/plataforma/otica-receita-estoque",
      "/plataforma/cofre-a1-auditoria",
    ];

    for (const removida of telasRemovidas) {
      expect(slugs).not.toContain(removida);
    }
  });
});
