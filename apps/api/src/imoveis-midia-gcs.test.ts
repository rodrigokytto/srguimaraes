import { describe, expect, it, vi } from "vitest";
import { assinaturaVideo, videosGcs } from "./imoveis-midia-gcs.ts";

const id = "00000000-0000-4000-8000-000000000001";
describe("armazenamento de vídeos GCS", () => {
  it("inicia sem sobrescrita, confirma progresso 308 e consulta antes de retomar", async () => {
    const uri = "https://storage.googleapis.com/upload/storage/v1/b/privado/o?upload_id=segredo";
    const buscar = vi.fn(async (u: string, o?: RequestInit) => {
      if (u.includes("metadata.google"))
        return new Response(JSON.stringify({ access_token: "interno", expires_in: 3600 }));
      if (o?.method === "POST") return new Response("", { headers: { location: uri } });
      const h = o?.headers as Record<string, string>;
      if (h?.["content-range"] === "bytes */16")
        return new Response(null, { status: 308, headers: { range: "bytes=0-7" } });
      return new Response("{}");
    });
    const a = videosGcs("gs://privado/imoveis", buscar as typeof fetch);
    const s = await a.iniciar(`${id}/${id}/${id}/${id}`, "video/mp4", 16);
    expect(s).toBe(uri);
    expect(buscar.mock.calls.find(([u]) => u.includes("uploadType"))?.[0]).toContain("ifGenerationMatch=0");
    expect(await a.consultar(s, 16)).toEqual({ recebido: 8, concluido: false });
    expect(await a.enviar(s, "video/mp4", 8, 16, Buffer.alloc(8))).toEqual({ recebido: 16, concluido: true });
    await expect(a.consultar("https://malicioso.test/session", 16)).rejects.toThrow("inválida");
    await expect(a.iniciar("../../arquivo", "video/mp4", 16)).rejects.toThrow("inválida");
    expect(buscar.mock.calls.filter(([u]) => u.includes("metadata.google"))).toHaveLength(1);
  });
  it("identifica contêineres e rejeita HTML, sem prometer validação de codec", () => {
    expect(assinaturaVideo(Buffer.from("<html>teste</html>"), "video/mp4")).toBe(false);
    expect(assinaturaVideo(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), "video/webm")).toBe(true);
    expect(assinaturaVideo(Buffer.from("0000ftypisom"), "video/mp4")).toBe(true);
  });
});
