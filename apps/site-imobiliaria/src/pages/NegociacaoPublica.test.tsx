import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SinalNegociacao } from "./NegociacaoPublica";

describe("Sinal da negociação (tela pública)", () => {
  const base = {
    valorReais: 25_000,
    provedor: "asaas" as const,
    pixCopiaECola: "00020126sintetico",
    qrCodeUrl: "data:image/png;base64,AAAA",
    faturaUrl: "https://sandbox.asaas.com/i/pay_sintetico",
    vencimento: "2026-12-02",
  };

  it("mostra a cobrança do provedor (Pix copia e cola, QR e fatura), sem chave Pix fixa nem envio de comprovante", () => {
    const html = renderToStaticMarkup(<SinalNegociacao sinal={{ ...base, status: "pendente" }} />);
    expect(html).toContain("00020126sintetico");
    expect(html).toContain("https://sandbox.asaas.com/i/pay_sintetico");
    expect(html).toContain("02/12/2026");
    expect(html).toContain("Asaas");
    expect(html).not.toMatch(/chave/i);
    expect(html).not.toContain("<form");
  });

  it("confirmado pelo provedor não mostra código de pagamento", () => {
    const html = renderToStaticMarkup(
      <SinalNegociacao sinal={{ ...base, status: "confirmado", confirmadoEm: "2026-11-29T15:00:00.000Z" }} />,
    );
    expect(html).toContain("confirmado pelo provedor");
    expect(html).not.toContain("00020126sintetico");
  });
});
