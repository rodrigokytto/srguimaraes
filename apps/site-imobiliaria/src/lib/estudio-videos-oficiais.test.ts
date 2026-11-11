import { expect, it } from "vitest";
import type { Projeto } from "./estudio";
import { identificarVideoAutomatico } from "./estudio-videos-oficiais";

it("não inventa vídeo para projeto novo nem associa por semelhança de título", () => {
  const novo = { id: "novo", titulo: "Sobrado final Fabiano", ativos: [], confirmados: [] } as unknown as Projeto;
  expect(identificarVideoAutomatico(null, null)).toBeNull();
  expect(identificarVideoAutomatico(novo, "novo")).toBeNull();
});
it("resolve referência oficial pelo identificador confirmado e recusa projeto divergente", () => {
  const id = "fab1a000-0001-4000-8000-000000000001";
  expect(identificarVideoAutomatico(null, id)).toBe("/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4");
  expect(identificarVideoAutomatico({ id } as Projeto, id)).toBe(
    "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
  );
  expect(identificarVideoAutomatico({ id: "outro" } as Projeto, id)).toBeNull();
});

it("prioriza a exportação privada de um projeto oficial sobre o vídeo do catálogo", () => {
  const id = "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03";
  const projeto = { id, render: { arquivo: "filme-privado.mp4" } } as Projeto;
  expect(identificarVideoAutomatico(projeto, id)).toBeNull();
  expect(
    identificarVideoAutomatico(
      { id, render: { arquivo: "CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4" } } as Projeto,
      id,
    ),
  ).toBe("/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4");
});
