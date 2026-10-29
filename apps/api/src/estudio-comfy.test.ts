import { describe, expect, it, vi } from "vitest";
import { comfyApi } from "./estudio-comfy.ts";

const workflow = {
  prompt: {
    "1": { class_type: "LoadImage", inputs: { image: "" } },
    "2": { class_type: "CLIPTextEncode", inputs: { text: "" } },
    "3": { class_type: "LatenteTeste", inputs: { length: 1, width: 1, height: 1 } },
    "4": { class_type: "SaidaTeste", inputs: {} },
  },
  vinculos: {
    imagem: { no: "1", entrada: "image" },
    texto: { no: "2", entrada: "text" },
    quadros: { no: "3", entrada: "length" },
    largura: { no: "3", entrada: "width" },
    altura: { no: "3", entrada: "height" },
  },
  saida: "4",
  fps: 24,
  maxSegundos: 6,
};
const cfg = { url: "https://gpu-ficticia.example", token: "segredo-ficticio", workflow, tipo: "video" as const };
describe("motor próprio — protocolo ComfyUI", () => {
  it("envia imagem privada e altera somente entradas declaradas, sem repetir POST", async () => {
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ name: "entrada.png", subfolder: "privado", type: "input" }))
      .mockResolvedValueOnce(Response.json({ prompt_id: "pedido-ficticio" }));
    const v = comfyApi(cfg, buscar);
    expect(await v.gerar(Buffer.from("imagem-ficticia"), "image/png", "Mantenha o projeto", 47, "vertical")).toBe(
      "pedido-ficticio",
    );
    expect(buscar).toHaveBeenCalledTimes(2);
    const corpo = JSON.parse(buscar.mock.calls[1]![1].body);
    expect(corpo.prompt["1"].inputs.image).toBe("privado/entrada.png");
    expect(corpo.prompt["2"].inputs.text).toBe("Mantenha o projeto");
    expect(corpo.prompt["3"].inputs).toEqual({ length: 145, width: 720, height: 1280 });
    expect(workflow.prompt["1"].inputs.image).toBe("");
    expect(buscar.mock.calls[0]![1].headers.authorization).toBe("Bearer segredo-ficticio");
  });
  it("exige e envia o último quadro da transformação antes de criar o pedido", async () => {
    const duplo = {
      ...workflow,
      prompt: { ...workflow.prompt, "5": { class_type: "LoadImage", inputs: { image: "" } } },
      vinculos: { ...workflow.vinculos, imagemFinal: { no: "5", entrada: "image" } },
    };
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ name: "inicio.png", type: "input" }))
      .mockResolvedValueOnce(Response.json({ name: "fim.png", type: "input" }))
      .mockResolvedValueOnce(Response.json({ prompt_id: "transformacao" }));
    const v = comfyApi({ ...cfg, workflow: duplo }, buscar);
    await expect(v.gerar(Buffer.from("inicio"), "image/png", "Transformar", 5)).rejects.toThrow(/último quadro/);
    expect(buscar).not.toHaveBeenCalled();
    expect(
      await v.gerar(Buffer.from("inicio"), "image/png", "Transformar", 5, "vertical", {
        bytes: Buffer.from("fim"),
        mime: "image/png",
      }),
    ).toBe("transformacao");
    const pedido = JSON.parse(buscar.mock.calls[2]![1].body);
    expect(pedido.prompt["1"].inputs.image).toBe("inicio.png");
    expect(pedido.prompt["5"].inputs.image).toBe("fim.png");
  });
  it("consulta somente a saída declarada e baixa resultado na mesma origem", async () => {
    const video = Buffer.from("video-ficticio");
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          "pedido-ficticio": {
            status: { completed: true, status_str: "success" },
            outputs: {
              "4": { images: [{ filename: "resultado.mp4", subfolder: "privado", type: "output" }] },
              "5": { images: [{ filename: "outra.png" }] },
            },
          },
        }),
      )
      .mockResolvedValueOnce(new Response(video));
    expect(await comfyApi(cfg, buscar).consultar("pedido-ficticio")).toEqual({ estado: "completed", video });
    expect(buscar.mock.calls[1]![0]).toBe(
      "https://gpu-ficticia.example/view?filename=resultado.mp4&subfolder=privado&type=output",
    );
  });
  it("não baixa caminhos externos e não interrompe trabalho de outras pessoas", async () => {
    const buscar = vi.fn().mockResolvedValueOnce(
      Response.json({
        "pedido-ficticio": {
          status: { completed: true },
          outputs: { "4": { videos: [{ filename: "../../segredo.mp4", type: "output" }] } },
        },
      }),
    );
    const v = comfyApi(cfg, buscar);
    await expect(v.consultar("pedido-ficticio")).rejects.toThrow();
    await expect(v.cancelar("pedido-ficticio")).rejects.toThrow(/não interrompe/);
    expect(buscar).toHaveBeenCalledTimes(1);
    expect(() => comfyApi({ ...cfg, url: "http://metadata.google.internal" }, buscar)).toThrow();
  });
  it("recebe imagem tratada e informa falha do motor sem retornar seus detalhes internos", async () => {
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          "imagem-pronta": {
            status: { completed: true },
            outputs: { "4": { images: [{ filename: "tratada.png", type: "output" }] } },
          },
        }),
      )
      .mockResolvedValueOnce(new Response(Buffer.from("imagem")))
      .mockResolvedValueOnce(
        Response.json({ falha: { status: { status_str: "error", messages: [["exception", "conteudo-privado"]] } } }),
      );
    const v = comfyApi({ ...cfg, tipo: "imagem" }, buscar);
    expect((await v.consultar("imagem-pronta")).imagem).toEqual(Buffer.from("imagem"));
    expect(await v.consultar("falha")).toEqual({ estado: "failed" });
  });
});
