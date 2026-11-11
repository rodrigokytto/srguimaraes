import { afterEach, describe, expect, it, vi } from "vitest";
import { executarCarimboTempoIcpServidor, verificarCarimboTempoEAssinatura } from "./carimbo-tempo-icp.ts";

const hash = "a".repeat(64);

describe("evidência temporal da Construtora", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("registra horário interno sem declarar ICP mesmo com um PFX configurado", () => {
    vi.stubEnv("CASANOVA_CERT_PFX_BASE64", "certificado-ficticio");
    vi.stubEnv("CASANOVA_CERT_SENHA", "senha-ficticia");
    const resultado = executarCarimboTempoIcpServidor(hash, { minuta: "ficticia" });
    expect(resultado).toMatchObject({
      carimboTempoAplicado: false,
      certificadoIcpBrasilConfigurado: false,
      assinadoDigitalmente: false,
      verificacaoValida: false,
    });
    expect(resultado.tokenCarimboTempoDerBase64).toBeUndefined();
    expect(resultado.hashCadeiaEvidencia).toMatch(/^[a-f0-9]{64}$/);
  });

  it("recusa tokens e assinaturas sem confiança configurada", async () => {
    vi.stubEnv("NOSSACASA_ACT_CONFIANCA_PEM", undefined);
    await expect(verificarCarimboTempoEAssinatura(hash, "YWJj", "ZGVm")).resolves.toMatchObject({
      valido: false,
      carimboVerificado: false,
      assinaturaVerificada: false,
      dataHoraUtc: null,
    });
  });

  it("recusa token que não pode ser verificado criptograficamente", async () => {
    vi.stubEnv("NOSSACASA_ACT_CONFIANCA_PEM", "PEM inválido");
    await expect(verificarCarimboTempoEAssinatura(hash, "YWJj")).resolves.toMatchObject({
      valido: false,
      carimboVerificado: false,
    });
  });
});
