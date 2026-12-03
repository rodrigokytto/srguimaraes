import { describe, expect, it } from "vitest";
import { emAppNativo } from "./app-nativo";

const safariIphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1";

describe("emAppNativo", () => {
  it("reconhece a casca Android oficial pelo user agent", () => {
    expect(
      emAppNativo("Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile CasaNovaApp/br.com.kytto.casanova.clientes"),
    ).toBe(true);
    expect(emAppNativo("Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile Safari/537.36")).toBe(false);
  });

  it("reconhece o app iOS pela ponte nativa casaNovaNative da WKWebView", () => {
    const janela = { webkit: { messageHandlers: { casaNovaNative: { postMessage: () => undefined } } } };
    expect(emAppNativo(safariIphone, janela)).toBe(true);
  });

  it("não confunde o Safari do iPhone com o app", () => {
    expect(emAppNativo(safariIphone, {})).toBe(false);
    expect(emAppNativo(safariIphone, { webkit: { messageHandlers: {} } })).toBe(false);
  });
});
