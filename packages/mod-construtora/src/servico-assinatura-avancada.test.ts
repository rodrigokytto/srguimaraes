import { describe, expect, it } from "vitest";
import { ServicoAssinaturaAvancada } from "./servico-assinatura-avancada.ts";

describe("Serviço de Assinatura Eletrônica Avançada (Lei 14.063/2020)", () => {
  it("deve assinar uma minuta no servidor gerando hash SHA-256 e envelope rastreável", async () => {
    const res = await ServicoAssinaturaAvancada.assinar("tenant-casanova", "usr-admin", {
      numeroContrato: "CTR-2026-TGA-01",
      tituloContrato: "Contrato de Fornecimento de Aço e Cimento",
      conteudoMinuta: "CLÁUSULA PRIMEIRA - O objeto deste contrato é o fornecimento de 5 toneladas de aço Gerdau.",
      signatarioNome: "Rodrigo Gonçalves",
      signatarioDocumento: "529.982.247-25",
      signatarioEmail: "rodrigo.goncalves@kytto.com.br",
    });

    expect(res.status).toBe("assinado");
    expect(res.envelopeId).toMatch(/^NC-ENV-\d+-[A-Z0-9]+$/);
    expect(res.hashSha256Minuta).toMatch(/^[a-f0-9]{64}$/);
    expect(res.signatario.hashAssinaturaIndividual).toMatch(/^[a-f0-9]{64}$/);
    expect(res.tipoAssinatura).toContain("Lei Federal nº 14.063/2020");
    expect(res.fundamentacaoLegal).toContain("Art. 4º, Inciso II");
    expect(res.dataHoraCarimboServidorIso).toBeTruthy();
    // Sem certificado A1 no ambiente de teste não há assinatura digital a validar.
    expect(res.trilhaAuditoria.integridadeValidada).toBe(false);
    expect(res.carimboIcp?.carimboTempoAplicado).toBe(false);
    // Nenhuma testemunha é incluída sem ter sido informada.
    expect(res.testemunhas).toEqual([]);

    // Consulta de conferência pública
    const consultado = await ServicoAssinaturaAvancada.consultarEnvelope(res.envelopeId, "tenant-casanova");
    expect(consultado).not.toBeNull();
    expect(consultado?.envelopeId).toBe(res.envelopeId);
    expect(consultado?.hashSha256Minuta).toBe(res.hashSha256Minuta);
  });

  it("rejeita documento com dígito verificador Módulo 11 inválido", async () => {
    await expect(
      ServicoAssinaturaAvancada.assinar("tenant-casanova", "usr-admin", {
        numeroContrato: "CTR-2026-TGA-01",
        tituloContrato: "Contrato de Fornecimento de Aço e Cimento",
        conteudoMinuta: "CLÁUSULA PRIMEIRA - O objeto deste contrato é o fornecimento de 5 toneladas de aço Gerdau.",
        signatarioNome: "Rodrigo Gonçalves",
        signatarioDocumento: "389.123.456-04",
        signatarioEmail: "rodrigo.goncalves@kytto.com.br",
      }),
    ).rejects.toThrow(/Módulo 11/);
  });
});
