import { describe, expect, it, vi } from "vitest";
import { arquivosGcs } from "./estudio-arquivos.ts";

const uuid = "00000000-0000-4000-8000-000000000001",
  chave = `${uuid}/${uuid}/${uuid}/${uuid}`;
describe("arquivos grandes do estúdio", () => {
  it("compõe partes no bucket privado, autentica e lê por fluxo", async () => {
    const chamadas: { url: string; init?: RequestInit }[] = [];
    const buscar = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      chamadas.push({ url: u, init });
      if (u.includes("metadata.google"))
        return new Response(JSON.stringify({ access_token: "token-ficticio", expires_in: 3600 }));
      if (u.includes("alt=media")) return new Response(Buffer.from("video-privado"));
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    const a = arquivosGcs("gs://bucket-ficticio/estudio", buscar);
    await a.compor!([chave], chave, "video/mp4");
    const c = chamadas.find((c) => c.url.includes("/compose"))!;
    expect(JSON.parse(c.init!.body as string).sourceObjects).toEqual([{ name: `estudio/${chave}` }]);
    expect(c.url).toContain("ifGenerationMatch=0");
    expect(c.init?.headers).toMatchObject({ authorization: "Bearer token-ficticio" });
    const partes = [];
    for await (const b of await a.abrir!(chave)) partes.push(b);
    expect(Buffer.concat(partes).toString()).toBe("video-privado");
    await expect(a.compor!(["https://externo.example/arquivo"], chave, "video/mp4")).rejects.toThrow();
    expect(chamadas.every((c) => !c.url.includes("token-ficticio"))).toBe(true);
  });
});
