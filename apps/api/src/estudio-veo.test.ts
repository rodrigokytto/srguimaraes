import { describe, expect, it, vi } from "vitest";
import { validarModeloGlb } from "./estudio-modelo.ts";
import { googleVeo } from "./estudio-veo.ts";

const nome = "projects/projeto-teste/locations/us-central1/publishers/google/models/veo-3.1-generate-001";
const cfg = { projeto: "projeto-teste", armazenamento: "gs://bucket-teste/estudio" };
describe("Google Veo — imagem, operação e resultado privado", () => {
  it("envia uma única referência, usa a conta do servidor e limita cada chamada a 8s", async () => {
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "token-ficticio", expires_in: 3600 })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ name: `${nome}/operations/teste-1` })));
    const v = googleVeo(cfg, buscar);
    expect(await v.gerar(Buffer.from("referencia-ficticia"), "image/png", "Preservar geometria", 120, "vertical")).toBe(
      `${nome}/operations/teste-1`,
    );
    const corpo = JSON.parse(buscar.mock.calls[1]![1].body);
    expect(corpo.instances).toHaveLength(1);
    expect(corpo.parameters).toMatchObject({
      sampleCount: 1,
      durationSeconds: 8,
      resolution: "1080p",
      aspectRatio: "9:16",
      generateAudio: false,
      resizeMode: "crop",
    });
    expect(buscar.mock.calls[1]![1].headers.authorization).toBe("Bearer token-ficticio");
  });
  it("aguarda a operação e recusa resultado fora do armazenamento autorizado", async () => {
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "teste", expires_in: 3600 })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ done: false })))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            done: true,
            response: { videos: [{ mimeType: "video/mp4", gcsUri: "gs://outro-bucket/video.mp4" }] },
          }),
        ),
      );
    const v = googleVeo(cfg, buscar);
    expect(await v.consultar(`${nome}/operations/espera`)).toEqual({ estado: "in_progress" });
    await expect(v.consultar(`${nome}/operations/espera`)).rejects.toThrow(/autorizado/);
    await expect(v.cancelar("teste")).rejects.toThrow(/não está disponível/);
  });
  it("baixa apenas o MP4 privado retornado pelo modelo", async () => {
    const video = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom0000")]);
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "teste", expires_in: 3600 })))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            done: true,
            response: {
              videos: [{ mimeType: "video/mp4", gcsUri: "gs://bucket-teste/estudio/geracoes/teste/sample_0.mp4" }],
            },
          }),
        ),
      )
      .mockResolvedValueOnce(new Response(video));
    const r = await googleVeo(cfg, buscar).consultar(`${nome}/operations/concluida`);
    expect(r.estado).toBe("completed");
    expect(r.video).toEqual(video);
    expect(buscar.mock.calls[2]![0]).toContain(
      "storage.googleapis.com/storage/v1/b/bucket-teste/o/estudio%2Fgeracoes%2Fteste%2Fsample_0.mp4",
    );
  });
  it("não consulta identificadores de outro modelo/projeto", async () => {
    const buscar = vi.fn();
    await expect(googleVeo(cfg, buscar).consultar("projects/externo/operations/teste")).rejects.toThrow(/inválida/);
    expect(buscar).not.toHaveBeenCalled();
  });
});
describe("GLB privado autocontido", () => {
  function glb(json: unknown) {
    const texto = Buffer.from(JSON.stringify(json)),
      n = Math.ceil(texto.length / 4) * 4,
      b = Buffer.alloc(20 + n, 32);
    b.write("glTF");
    b.writeUInt32LE(2, 4);
    b.writeUInt32LE(b.length, 8);
    b.writeUInt32LE(n, 12);
    b.writeUInt32LE(0x4e4f534a, 16);
    texto.copy(b, 20);
    return b;
  }
  it("aceita recursos incorporados e recusa URI que faria o navegador buscar conteúdo externo", () => {
    expect(() =>
      validarModeloGlb(glb({ asset: { version: "2.0" }, buffers: [{ byteLength: 0 }], images: [{ bufferView: 0 }] })),
    ).not.toThrow();
    expect(() => validarModeloGlb(glb({ images: [{ uri: "https://externo.invalid/rastreio.png" }] }))).toThrow(
      /incorporados/,
    );
    expect(() => validarModeloGlb(glb({ buffers: [{ uri: "file:///etc/passwd" }] }))).toThrow(/incorporados/);
  });
  it("recusa contêiner truncado e limites de geometria inválidos", () => {
    expect(() => validarModeloGlb(Buffer.from("glTF"))).toThrow();
    expect(() => validarModeloGlb(glb({ accessors: [{ count: 10000001 }] }))).toThrow();
  });
});
