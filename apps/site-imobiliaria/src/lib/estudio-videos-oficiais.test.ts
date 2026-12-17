import { expect, it } from "vitest";
import type { Projeto } from "./estudio";
import { identificarVideoAutomatico, PROJETOS_OFICIAIS_MAP } from "./estudio-videos-oficiais";

it("não inventa vídeo para projeto novo nem associa por semelhança de título", () => {
  const novo = { id: "novo", titulo: "Sobrado final Fabiano", ativos: [], confirmados: [] } as unknown as Projeto;
  expect(identificarVideoAutomatico(null, null)).toBeNull();
  expect(identificarVideoAutomatico(novo, "novo")).toBeNull();
});

it("catálogo oficial da Guimarães começa vazio, sem vídeos de outra marca", () => {
  for (const id of Object.keys(PROJETOS_OFICIAIS_MAP)) {
    expect(identificarVideoAutomatico(null, id)).toBeNull();
  }
});
