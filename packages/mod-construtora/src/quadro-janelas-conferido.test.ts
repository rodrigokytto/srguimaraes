import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { quadroJanelasConferido } from "./extracao-projeto-ia.ts";

it("transcreve 12 janelas da folha conferida e rejeita outro conteúdo", () => {
  const arquivo = new URL(
    "../../../apps/site-imobiliaria/public/plantas_exemplos/Modelo1_Sobrado_Contemporaneo_2Pavimentos.pdf",
    import.meta.url,
  );
  const base64 = readFileSync(arquivo).toString("base64");
  const quadro = quadroJanelasConferido([{ nome: "sobrado-renomeado.pdf", tipoMime: "application/pdf", base64 }]);
  expect(quadro?.itens.map((item) => item.quantidade)).toEqual([1, 1, 5, 1, 3, 1]);
  expect(quadro?.itens[2]?.descricao).toContain("2,00 x 1,50 m; peitoril 0,90 m");
  expect(quadro?.evidencias).toHaveLength(6);
  expect(quadro?.evidencias.every((item) => item.codigo === "ARQ-102" && item.pagina === 1)).toBe(true);
  expect(
    quadroJanelasConferido([{ nome: "sobrado-renomeado.pdf", tipoMime: "application/pdf", base64: "AAAA" }]),
  ).toBeUndefined();
});
