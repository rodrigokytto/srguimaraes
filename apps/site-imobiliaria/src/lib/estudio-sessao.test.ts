import { expect, it } from "vitest";
import type { CapacidadesEstudio, Projeto } from "./estudio";
import { gpuDisponivel, previaDaExportacao } from "./estudio-sessao";

const projeto = { id: "projeto-a", render: { id: "render-a", estado: "pronto", arquivo: "filme-a" } } as Projeto;
it("nunca apresenta o filme de outro projeto ou de outra exportação", () => {
  const previa = { url: "blob:filme-a", projetoId: "projeto-a", renderId: "render-a" };
  expect(previaDaExportacao(previa, projeto, "projeto-a")).toBe(previa.url);
  expect(previaDaExportacao(previa, projeto, "projeto-b")).toBeNull();
  expect(previaDaExportacao(previa, { ...projeto, id: "projeto-b" }, "projeto-b")).toBeNull();
  expect(
    previaDaExportacao(previa, { ...projeto, render: { ...projeto.render!, id: "render-b" } }, "projeto-a"),
  ).toBeNull();
  expect(
    previaDaExportacao(previa, { ...projeto, render: { ...projeto.render!, estado: "renderizando" } }, "projeto-a"),
  ).toBeNull();
  expect(previaDaExportacao(null, projeto, "projeto-a")).toBeNull();
});
it("reconhece GPU de servidor sem exigir conectores do fluxo de navegador", () => {
  const caps = { producaoGpu: true, provedores: [] } as unknown as CapacidadesEstudio;
  expect(gpuDisponivel(caps)).toBe(true);
  expect(gpuDisponivel(null)).toBe(false);
  expect(gpuDisponivel({ ...caps, producaoGpu: false })).toBe(false);
  expect(
    gpuDisponivel({
      ...caps,
      producaoGpu: false,
      provedores: [
        { id: "comfyui_archviz", configurado: true },
        { id: "comfyui_wan", configurado: true },
      ],
    } as CapacidadesEstudio),
  ).toBe(true);
  expect(
    gpuDisponivel({
      ...caps,
      producaoGpu: false,
      provedores: [
        { id: "comfyui_archviz", configurado: true },
        { id: "comfyui_wan", configurado: false },
      ],
    } as CapacidadesEstudio),
  ).toBe(false);
});
