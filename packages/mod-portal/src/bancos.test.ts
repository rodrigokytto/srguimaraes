import { describe, expect, it } from "vitest";
import { AsaasConsulta, urlAsaas } from "./bancos.ts";

describe("Adaptador Asaas", () => {
  it("trata confirmado como aguardando liquidação, valida identificador e só permite URLs oficiais HTTPS", async () => {
    expect(urlAsaas("javascript:alert(1)")).toBeUndefined();
    expect(urlAsaas("https://asaas.com.evil.invalid/a")).toBeUndefined();
    expect(urlAsaas("https://sandbox.asaas.com/boleto/123")).toBeTruthy();
    const chamadas: string[] = [];
    const fetchFalso = (async (url: string) => {
      chamadas.push(url);
      return new Response(
        JSON.stringify(
          url.endsWith("identificationField")
            ? { identificationField: "1".repeat(47) }
            : url.endsWith("pixQrCode")
              ? { payload: "000201-PIX-FICTICIO", expirationDate: "2099-12-01T20:00:00Z" }
              : {
                  id: "pay_teste123",
                  customer: "cus_teste",
                  value: 123.45,
                  dueDate: "2026-11-01",
                  status: "CONFIRMED",
                  billingType: "BOLETO",
                  bankSlipUrl: "https://evil.invalid/boleto",
                  invoiceUrl: "https://sandbox.asaas.com/i/teste",
                },
        ),
      );
    }) as typeof fetch;
    const p = await new AsaasConsulta("token-ficticio", "homologacao", fetchFalso).consultar("pay_teste123");
    expect(p.situacao).toBe("aberta");
    expect(p.valorCentavos).toBe(12345);
    expect(p.boletoUrl).toBeUndefined();
    expect(p.linhaDigitavel).toHaveLength(47);
    expect(chamadas.every((c) => c.startsWith("https://api-sandbox.asaas.com/v3/"))).toBe(true);
  });
  it("não expõe erro bruto nem aceita desvio de caminho", async () => {
    const a = new AsaasConsulta(
      "token-ficticio",
      "homologacao",
      (async () => new Response("segredo-ficticio", { status: 403 })) as typeof fetch,
    );
    await expect(a.consultar("../../customers")).rejects.toThrow();
    await expect(a.consultar("pay_teste123")).rejects.toThrow("Provedor indisponível");
  });
});
