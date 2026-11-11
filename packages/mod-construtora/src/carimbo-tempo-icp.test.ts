import { describe, expect, it, vi } from "vitest";
import {
  carregarCertificadoA1,
  emitirCarimboETokenIcp,
  executarCarimboTempoIcpServidor,
  gerarCertificadoA1ParaTeste,
  verificarCarimboTempoEAssinatura,
} from "./carimbo-tempo-icp.ts";

describe("Criptografia local experimental e bloqueio de evidência ICP", () => {
  const hashDocumento = "97d46c2dacd5e9b9ae57e9b353467a309e175ba3f99b077ae74bb3d1ecb8a8ef";

  it("1. Sem certificado configurado: reporta honestamente relógio UTC e ausência de ACT", () => {
    const res = executarCarimboTempoIcpServidor(hashDocumento, { contrato: "CTR-2026-0001" }, {});

    expect(res.certificadoIcpBrasilConfigurado).toBe(false);
    expect(res.statusSeloIcp).toBe("sem_certificado_icp_a1");
    expect(res.autoridadeCarimboTempo).toContain("Relógio UTC do servidor Cloud Run (sem ACT ICP-Brasil configurada)");
    expect(res.assinadoDigitalmente).toBe(false);
    expect(res.carimboTempoAplicado).toBe(false);
    expect(res.hashSha256Documento).toBe(hashDocumento);
    expect(res.hashCadeiaEvidencia).toHaveLength(64);
    expect(res.registradoEmUtc).toBeTruthy();
  });

  it("2. Certificado local não vira selo ICP na função de servidor", () => {
    const { pfxBase64, senha } = gerarCertificadoA1ParaTeste();
    const res = executarCarimboTempoIcpServidor(hashDocumento, {}, { pfxBase64, senha });
    expect(res).toMatchObject({
      certificadoIcpBrasilConfigurado: false,
      assinadoDigitalmente: false,
      carimboTempoAplicado: false,
      verificacaoValida: false,
    });
    expect(res.tokenCarimboTempoDerBase64).toBeUndefined();
    const cert = carregarCertificadoA1(pfxBase64, senha)!;
    // Prova matemática local, sem comprovação de ACT/ICP-Brasil.
    const local = emitirCarimboETokenIcp(hashDocumento, cert);
    expect(
      verificarCarimboTempoEAssinatura(
        hashDocumento,
        local.tokenCarimboTempoDerBase64,
        local.assinaturaDigitalCmsBase64,
      ).valido,
    ).toBe(true);
    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(() => emitirCarimboETokenIcp(hashDocumento, cert)).toThrow();
      expect(
        verificarCarimboTempoEAssinatura(
          hashDocumento,
          local.tokenCarimboTempoDerBase64,
          local.assinaturaDigitalCmsBase64,
        ).valido,
      ).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("3. Detecta adulteração do hash quando carimbo ou assinatura forem verificados contra outro documento", () => {
    const { pfxBase64, senha } = gerarCertificadoA1ParaTeste();
    const res = emitirCarimboETokenIcp(hashDocumento, carregarCertificadoA1(pfxBase64, senha)!);

    const hashAdulterado = "0000000000000000000000000000000000000000000000000000000000000000";
    const validacaoAdulterada = verificarCarimboTempoEAssinatura(
      hashAdulterado,
      res.tokenCarimboTempoDerBase64,
      res.assinaturaDigitalCmsBase64,
    );

    expect(validacaoAdulterada.valido).toBe(false);
  });
});
