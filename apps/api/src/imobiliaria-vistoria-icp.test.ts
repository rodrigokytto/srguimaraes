import { describe, expect, it } from "vitest";
import { assinarLaudoVistoria, obterCertificadoIcpPadrao } from "./imobiliaria-vistoria-icp.ts";

describe("selo do laudo de vistoria", () => {
  it("sem certificado da empresa no ambiente, não há certificado de teste", () => {
    const antes = process.env.DOCUMENTOS_CERT_P12_B64;
    delete process.env.DOCUMENTOS_CERT_P12_B64;
    try {
      expect(obterCertificadoIcpPadrao()).toBeNull();
    } finally {
      if (antes !== undefined) process.env.DOCUMENTOS_CERT_P12_B64 = antes;
    }
  });

  it("sem certificado, o laudo sai com assinatura eletrônica simples e não se diz ICP-Brasil", async () => {
    const { registro } = await assinarLaudoVistoria(new Uint8Array([1, 2, 3]), null, "VIST-2026-000001", new Date());
    expect(registro.assinatura).toBe("eletronica_simples");
    expect(registro.icpBrasil).toBe(false);
    expect(registro.padrao).not.toMatch(/ICP-Brasil A1/);
    expect(registro.pendencias.join(" ")).toMatch(/Certificado A1 da empresa não configurado/);
  });
});
