import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DetalheAssinaturaLaudo, rotuloAssinaturaLaudo } from "./AssinaturaLaudoVistoria";

const base = {
  seladoEm: "2026-11-27T12:00:00.000Z",
  titular: "Sem certificado digital",
  emissor: "—",
  padrao: "Assinatura eletrônica simples (Lei 14.063/2020): SHA-256 do laudo e trilha de assinaturas",
  hashPdf: "a".repeat(64),
  carimboTempoRfc3161: false,
};

describe("Assinatura do laudo de vistoria", () => {
  it("assinatura eletrônica simples não é chamada de ICP-Brasil e mostra as pendências", () => {
    const a = {
      ...base,
      assinatura: "eletronica_simples" as const,
      icpBrasil: false,
      pendencias: ["Certificado A1 da empresa não configurado.", "Carimbo do tempo (RFC 3161) não configurado."],
    };
    expect(rotuloAssinaturaLaudo(a)).toBe("Assinatura eletrônica simples");
    const html = renderToStaticMarkup(<DetalheAssinaturaLaudo a={a} />);
    expect(html).not.toContain("ICP-Brasil");
    expect(html).toContain("não aplicado");
    expect(html).toContain("Certificado A1 da empresa não configurado.");
  });

  it("PAdES só diz ICP-Brasil quando o emissor é da ICP-Brasil", () => {
    expect(rotuloAssinaturaLaudo({ ...base, assinatura: "pades_certificado", icpBrasil: true })).toContain(
      "ICP-Brasil",
    );
    expect(rotuloAssinaturaLaudo({ ...base, assinatura: "pades_certificado", icpBrasil: false })).toContain(
      "fora da ICP-Brasil",
    );
    expect(rotuloAssinaturaLaudo(base)).not.toContain("ICP");
  });
});
