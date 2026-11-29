import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * NFC-e da ótica é emitida pelo módulo fiscal. Nenhuma tela da ótica pode dizer que a nota foi autorizada pela
 * SEFAZ sem a chave devolvida pelo provedor; e as telas de lojas/NFC-e fictícias saíram.
 */
describe("telas da ótica sem NFC-e autorizada fictícia", () => {
  const pasta = new URL("./", import.meta.url);
  const telas = readdirSync(pasta).filter((f) => /^(Otica|PainelOtica|Provador).*\.tsx$/.test(f));

  it("nenhuma tela da ótica afirma autorização da SEFAZ nem traz chave/CNPJ fixos", () => {
    expect(telas.length).toBeGreaterThan(0);
    for (const f of telas) {
      const texto = readFileSync(new URL(f, pasta), "utf8");
      expect(texto, f).not.toMatch(/autorizad[ao]\s+(pela|para uso|na)\s+sefaz/i);
      expect(texto, f).not.toMatch(/Autorizada para Uso/);
      expect(texto, f).not.toMatch(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/);
    }
  });

  it("o painel fictício de 4 lojas e NFC-e não existe mais", () => {
    expect(telas).not.toContain("PainelOticaNfceCaixa.tsx");
    expect(telas).not.toContain("OticaReceitaEstoqueIa.tsx");
  });
});
