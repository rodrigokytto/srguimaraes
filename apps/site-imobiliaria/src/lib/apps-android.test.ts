import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

const item = (app: string, assinatura: string) => ({
  app,
  arquivo: `${app}.apk`,
  pacote: "br.com.kytto.teste",
  versao: "5.4.0",
  versaoCodigo: 50400,
  sha256: "a".repeat(64),
  certificadoSha256: "b".repeat(64),
  assinatura,
});

describe("APKs publicados", () => {
  it("oferece só APK assinado com a chave de release", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ apps: [item("campo-tablet", "release"), item("resolve-tecnico", "teste")] })),
    );
    const { carregarApksPublicados } = await import("./apps-android");
    expect((await carregarApksPublicados()).map((a) => a.app)).toEqual(["campo-tablet"]);
  });

  it("sem manifesto (ou resposta que não é JSON) não oferece APK nenhum", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<!doctype html>", { status: 200 })),
    );
    const { carregarApksPublicados } = await import("./apps-android");
    expect(await carregarApksPublicados()).toEqual([]);
  });
});
