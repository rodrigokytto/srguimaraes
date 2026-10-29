import { expect, it, vi } from "vitest";
import { motoresComfy } from "./estudio-comfy.ts";

it("reconhece o fluxo interno configurado no serviço sem tentar abri-lo como arquivo", async () => {
  const ler = vi.fn(async () => {
    throw Error("Não abrir marcador interno como caminho de arquivo.");
  });
  const motores = await motoresComfy(
    {
      ESTUDIO_GPU_URL: "https://gpu.exemplo.invalid",
      ESTUDIO_GPU_TOKEN: "token-ficticio-de-teste",
      ESTUDIO_GPU_ARCHVIZ_FLUXO: "interno:arquitetura",
    },
    ler,
  );
  expect(motores.comfyui_archviz).toBeDefined();
  expect(ler).not.toHaveBeenCalled();
});
