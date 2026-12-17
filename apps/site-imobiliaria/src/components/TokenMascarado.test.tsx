import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { mascararToken, TokenMascarado } from "./TokenMascarado";

describe("Token mascarado", () => {
  // Token sintético montado em tempo de execução (não é segredo; evita alarme do gitleaks).
  const token = ["AbCd", "1234567890", "efghijklmnopqr", "WXyz"].join("");
  it("mostra só o começo e o fim do token, também dentro de um link", () => {
    expect(mascararToken(token)).toBe(`AbCd${"•".repeat(16)}WXyz`);
    expect(mascararToken(`https://guimaraes.kytto.com.br/parcerias/aceitar/${token}?site=guimaraes`)).toBe(
      `https://guimaraes.kytto.com.br/parcerias/aceitar/AbCd${"•".repeat(16)}WXyz?site=guimaraes`,
    );
    expect(mascararToken("curto")).toBe("•••••");
  });
  it("não põe o token inteiro no HTML e oferece o botão de copiar", () => {
    const html = renderToStaticMarkup(<TokenMascarado valor={token} rotulo="token" />);
    expect(html).not.toContain(token);
    expect(html).toContain("Copiar token");
  });
});
