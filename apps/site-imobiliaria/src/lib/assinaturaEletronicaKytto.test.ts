import { describe, expect, it } from "vitest";
import {
  assinarContratoEletronicamente,
  gerarOtp,
  listarCertificadosAssinatura,
  obterCertificadoAssinatura,
  registrarAssinaturaEletronica,
  verificarIntegridadeContrato,
} from "./assinaturaEletronicaKytto";
import { listarContratosArmazenados, obterContratoPorId } from "./contratosArmazenamentoKytto";

describe("Cofre Permanente de Contratos Kytto x Gama Patrimonial", () => {
  it("deve carregar todos os contratos assinados fixados em cofre", () => {
    const contratos = listarContratosArmazenados();
    expect(contratos.length).toBeGreaterThanOrEqual(3);

    const ids = contratos.map((c) => c.id);
    expect(ids).toContain("ctr-kytto-gama-saas-002");
    expect(ids).toContain("ctr-kytto-gama-rep-003");
    expect(ids).toContain("ctr-kytto-gama-2026-001");
  });

  it("deve conter os hashes SHA-256 de não-repúdio corretos dos PDFs reais", () => {
    const saas = obterContratoPorId("ctr-kytto-gama-saas-002");
    expect(saas).toBeDefined();
    expect(saas?.hashSha256).toBe("b79d7c7c498a0f2843b0ce0c4fb2ce94e7c17558c579ac6c6e83cc8e23a7f9e6");
    expect(saas?.arquivoNome).toBe("Contrato_SaaS_Guilherme_assinado.pdf");
    expect(saas?.signatarios.length).toBe(2);

    const rep = obterContratoPorId("ctr-kytto-gama-rep-003");
    expect(rep).toBeDefined();
    expect(rep?.hashSha256).toBe("fdbc34ce7eb8d1d4cddb91defbe82f94671777fda8bbc02bab792fb2a1b8f1aa");
    expect(rep?.arquivoNome).toBe("Contrato_Representacao_Comercial_Guilherme.pdf");
  });

  it("deve verificar integridade do hash do documento", () => {
    const ok = verificarIntegridadeContrato(
      "ctr-kytto-gama-saas-002",
      "b79d7c7c498a0f2843b0ce0c4fb2ce94e7c17558c579ac6c6e83cc8e23a7f9e6",
    );
    expect(ok).toBe(true);

    const adulterado = verificarIntegridadeContrato(
      "ctr-kytto-gama-saas-002",
      "0000000000000000000000000000000000000000000000000000000000000000",
    );
    expect(adulterado).toBe(false);

    const inexistente = verificarIntegridadeContrato("contrato-inexistente", "abc1234");
    expect(inexistente).toBe(false);
  });
});

describe("Motor de Assinatura Eletrônica Kytto (MP 2.200-2/2001 & Lei 14.063/2020)", () => {
  it("deve gerar código OTP numérico de 6 dígitos", () => {
    const otp = gerarOtp();
    expect(otp).toMatch(/^\d{6}$/);
  });

  it("deve carregar certificados iniciais pré-homologados para contratos vigentes", () => {
    const certs = listarCertificadosAssinatura();
    expect(certs.length).toBeGreaterThanOrEqual(2);

    const certSaas = obterCertificadoAssinatura("ctr-kytto-gama-saas-002");
    expect(certSaas).toBeDefined();
    expect(certSaas?.conformidadeLegal).toContain("MP nº 2.200-2/2001");
    expect(certSaas?.status).toBe("assinado_valido");
    expect(certSaas?.signatarios.some((s) => s.nome.includes("Guilherme"))).toBe(true);
    expect(certSaas?.signatarios.some((s) => s.nome.includes("Patricia"))).toBe(true);
  });

  it("deve registrar nova assinatura eletrônica síncrona com trilha de auditoria", () => {
    const cert = registrarAssinaturaEletronica({
      contratoId: "ctr-kytto-gama-2026-001",
      signatario: {
        nome: "Guilherme Henrique Gama de Souza",
        cpf: "731.125.181-87",
        email: "guilherme@gamapatrimonial.com.br",
        telefone: "(65) 99988-1200",
        papel: "LICENCIADA / CONTRATANTE",
        tipoAssinatura: "AVANCADA_OTP_E_RUBRICA",
        ipOrigem: "177.136.241.80",
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        geolocalizacao: "Cuiabá, Mato Grosso, Brasil",
        rubricaBase64:
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      },
      otpInformado: "847291",
    });

    expect(cert).toBeDefined();
    expect(cert.contratoId).toBe("ctr-kytto-gama-2026-001");
    expect(cert.protocolo).toMatch(/^KYTTO-AUTH-/);
    expect(cert.signatarios.length).toBeGreaterThanOrEqual(1);
    expect(cert.status).toBe("assinado_valido");
  });

  it("deve executar assinarContratoEletronicamente assíncrono com hashing de evidências", async () => {
    const cert = await assinarContratoEletronicamente({
      contratoId: "ctr-kytto-gama-saas-002",
      tituloContrato: "Contrato de Licenciamento de Uso e Prestação de Serviços de Software SaaS",
      numeroContrato: "CTR-KYTTO-SAAS-2026/002-GHG",
      hashDocumentoOriginal: "b79d7c7c498a0f2843b0ce0c4fb2ce94e7c17558c579ac6c6e83cc8e23a7f9e6",
      signatario: {
        nome: "Guilherme Henrique Gama de Souza",
        cpfCnpj: "731.125.181-87",
        email: "contato@gamapatrimonial.com.br",
        telefone: "(65) 99988-1200",
        papel: "Contratante Licenciado",
      },
      tipoAssinatura: "rubrica_manuscrita",
      rubricaBase64:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    });

    expect(cert).toBeDefined();
    expect(cert.protocolo).toMatch(/^KYTTO-SIGN-/);
    expect(cert.hashDocumentoOriginalSha256).toBe("b79d7c7c498a0f2843b0ce0c4fb2ce94e7c17558c579ac6c6e83cc8e23a7f9e6");
    expect(cert.hashEvidenciasSha256.length).toBe(64);
    expect(cert.status).toBe("assinado_valido");
  });
});
