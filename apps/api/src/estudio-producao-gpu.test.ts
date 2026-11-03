import { describe, expect, it, vi } from "vitest";
import { producaoGpu } from "./estudio-producao-gpu.ts";

describe("produção completa privada GPU", () => {
  it("recusa origens inseguras e mantém identidade de nuvem separada do segredo", async () => {
    expect(() => producaoGpu({ url: "http://metadata.google.internal", token: "x" })).toThrow();
    const buscar = vi
      .fn()
      .mockResolvedValue(Response.json({ id: "11111111-1111-4111-8111-111111111111", estado: "aguardando" }));
    const p = producaoGpu(
      {
        url: "https://gpu.example",
        token: "privado",
        identidade: async () => ({ "X-Serverless-Authorization": "Bearer identidade" }),
      },
      buscar,
    );
    await p.consultar("11111111-1111-4111-8111-111111111111");
    expect(buscar.mock.calls[0]![1].headers).toMatchObject({
      authorization: "Bearer privado",
      "X-Serverless-Authorization": "Bearer identidade",
    });
    await expect(p.consultar("../../outro")).rejects.toThrow();
    expect(buscar).toHaveBeenCalledTimes(1);
  });
  it("não repete envio ambíguo de produção", async () => {
    const buscar = vi.fn().mockRejectedValue(Error("conexão interrompida"));
    const p = producaoGpu({ url: "https://gpu.example", token: "privado" }, buscar);
    await expect(p.iniciar({ id: "11111111-1111-4111-8111-111111111111" })).rejects.toThrow();
    expect(buscar).toHaveBeenCalledTimes(1);
  });
});

it("não envia Cinema a um worker antigo que ignora ritmo e tratamento", async () => {
  const buscar = vi.fn().mockResolvedValue(Response.json({ cinema: 0 }));
  const p = producaoGpu({ url: "https://gpu.example", token: "ficticio" }, buscar);
  await expect(p.iniciar({ id: "11111111-1111-4111-8111-111111111111", acabamento: "cinema" })).rejects.toThrow(
    "Cinema",
  );
  expect(buscar).toHaveBeenCalledTimes(1);
  expect(buscar.mock.calls[0]![1].method).toBe("GET");
});
