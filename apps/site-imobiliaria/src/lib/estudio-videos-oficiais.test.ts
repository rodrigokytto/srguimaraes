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
