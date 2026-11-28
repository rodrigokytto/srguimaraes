import { describe, expect, it } from "vitest";
import { descricaoSelo, obterCertificadoIcpPadrao } from "./imobiliaria-vistoria-icp.ts";

describe("selo do laudo de vistoria", () => {
  it("certificado de teste não é apresentado como ICP-Brasil", () => {
    const cert = obterCertificadoIcpPadrao();
    expect(cert.info.icpBrasil).toBe(false);
    const d = descricaoSelo(cert.info);
    expect(d.padrao).toMatch(/homologação/i);
    expect(d.padrao).not.toMatch(/ICP-Brasil A1/);
    expect(d.rodape).toMatch(/sem validade ICP-Brasil/);
  });

  it("certificado da cadeia ICP-Brasil mantém a descrição PAdES", () => {
    const d = descricaoSelo({ icpBrasil: true });
    expect(d.padrao).toBe("PAdES / ICP-Brasil A1");
    expect(d.rodape).toMatch(/ICP-Brasil \(PAdES\)/);
  });
});
