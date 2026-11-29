import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { mascararToken, TokenMascarado } from "./TokenMascarado";

describe("Token mascarado", () => {
  const token = "AbCd1234567890efghijklmnopqrWXyz";
  it("mostra só o começo e o fim do token, também dentro de um link", () => {
    expect(mascararToken(token)).toBe(`AbCd${"•".repeat(16)}WXyz`);
    expect(mascararToken(`https://casanova.kytto.com.br/parcerias/aceitar/${token}?site=casanova`)).toBe(
      `https://casanova.kytto.com.br/parcerias/aceitar/AbCd${"•".repeat(16)}WXyz?site=casanova`,
    );
    expect(mascararToken("curto")).toBe("•••••");
  });
  it("não põe o token inteiro no HTML e oferece o botão de copiar", () => {
    const html = renderToStaticMarkup(<TokenMascarado valor={token} rotulo="token" />);
    expect(html).not.toContain(token);
    expect(html).toContain("Copiar token");
  });
});
