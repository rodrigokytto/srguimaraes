import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { comprimir, escolherCodificacao } from "./compressao-site.ts";

describe("compressão do site", () => {
  it("prefere Brotli, aceita gzip e respeita q=0", () => {
    expect(escolherCodificacao("gzip, deflate, br", "text/javascript", 5000)).toBe("br");
    expect(escolherCodificacao("gzip", "text/css", 5000)).toBe("gzip");
    expect(escolherCodificacao("br;q=0, gzip", "text/css", 5000)).toBe("gzip");
    expect(escolherCodificacao("br", "image/png", 5000)).toBeNull();
    expect(escolherCodificacao("br", "text/html; charset=utf-8", 200)).toBeNull();
    expect(escolherCodificacao(undefined, "text/html", 5000)).toBeNull();
  });

  it("comprime e o navegador recupera o mesmo conteúdo", () => {
    const js = Buffer.from("const x = 1;\n".repeat(2000));
    const br = comprimir(js, "br", "/assets/teste.js");
    expect(br.length).toBeLessThan(js.length / 5);
    expect(brotliDecompressSync(br).equals(js)).toBe(true);
    expect(comprimir(js, "br", "/assets/teste.js")).toBe(br);
    expect(gunzipSync(comprimir(js, "gzip")).equals(js)).toBe(true);
  });
});
