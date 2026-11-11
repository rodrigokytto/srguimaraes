import { describe, expect, it } from "vitest";
import {
  executarCarimboTempoIcpServidor,
  gerarCertificadoA1ParaTeste,
  verificarCarimboTempoEAssinatura,
} from "./carimbo-tempo-icp.ts";

describe("Carimbo de Tempo e Assinatura ICP-Brasil Real", () => {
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

  it("2. Com certificado configurado: assina e carimba de verdade com RFC 3161 e CMS/CAdES", () => {
    const titular = "Construtora Nossa Casa LTDA: 18.308.662/0001-99";
    const senha = "senha-a1-casanova-segura";
    const { pfxBase64 } = gerarCertificadoA1ParaTeste(titular, senha);

    const res = executarCarimboTempoIcpServidor(hashDocumento, { contrato: "CTR-2026-0001" }, { pfxBase64, senha });

    expect(res.certificadoIcpBrasilConfigurado).toBe(true);
    expect(res.statusSeloIcp).toBe("selo_icp_brasil_a1_ativo");
    expect(res.assinadoDigitalmente).toBe(true);
    expect(res.carimboTempoAplicado).toBe(true);
    expect(res.autoridadeCarimboTempo).toContain("ACT ICP-Brasil");

    // Token RFC 3161 gerado de fato em DER Base64
    expect(res.tokenCarimboTempoDerBase64).toBeTruthy();
    expect(res.tokenCarimboTempoDerBase64!.length).toBeGreaterThan(100);

    // Assinatura digital CMS/CAdES gerada de fato
    expect(res.assinaturaDigitalCmsBase64).toBeTruthy();
    expect(res.assinaturaDigitalCmsBase64!.length).toBeGreaterThan(100);

    // Metadados reais extraídos do X.509
    expect(res.certificado).toBeDefined();
    expect(res.certificado?.titular).toContain("Construtora Nossa Casa LTDA");
    expect(res.certificado?.documentoTitular).toBe("18.308.662/0001-99");
    expect(res.verificacaoValida).toBe(true);

    // 3. Validação matemática do carimbo e assinatura
    const validacao = verificarCarimboTempoEAssinatura(
      hashDocumento,
      res.tokenCarimboTempoDerBase64,
      res.assinaturaDigitalCmsBase64,
    );

    expect(validacao.valido).toBe(true);
    expect(validacao.carimboVerificado).toBe(true);
    expect(validacao.assinaturaVerificada).toBe(true);
    expect(validacao.mensagem).toContain("validados criptograficamente");
  });

  it("3. Detecta adulteração do hash quando carimbo ou assinatura forem verificados contra outro documento", () => {
    const { pfxBase64, senha } = gerarCertificadoA1ParaTeste();
    const res = executarCarimboTempoIcpServidor(hashDocumento, {}, { pfxBase64, senha });

    const hashAdulterado = "0000000000000000000000000000000000000000000000000000000000000000";
    const validacaoAdulterada = verificarCarimboTempoEAssinatura(
      hashAdulterado,
      res.tokenCarimboTempoDerBase64,
      res.assinaturaDigitalCmsBase64,
    );

    expect(validacaoAdulterada.valido).toBe(false);
  });
});
