import { describe, expect, it } from "vitest";
import { verificarCadeiaIcp } from "./cadeia-icp.ts";
import { carregarCertificado, gerarCertificadoTeste } from "./selo-icp.ts";

describe("confiança da cadeia ICP", () => {
  it("não confia em certificado autoassinado mesmo com nome ICP-Brasil e indicador adulterado", () => {
    const agora = new Date("2026-10-29T15:00:00Z");
    const c = carregarCertificado(gerarCertificadoTeste("ICP-Brasil", "teste", agora), "teste", agora);
    c.info.icpBrasil = true;
    expect(verificarCadeiaIcp(c, agora)).toBe(false);
  });
});
