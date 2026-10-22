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

describe("Emissão e recuperação Asaas", () => {
  it("envia os centavos como reais e recupera pela referência exata", async () => {
    let ref = "",
      post = 0;
    const fetchFalso = (async (url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        post++;
        const d = JSON.parse(String(init.body));
        ref = d.externalReference;
        expect(d.value).toBe(100);
        expect(d.billingType).toBe("PIX");
      }
      const p = {
        id: "pay_ficticio123",
        customer: "cus_ficticio",
        value: 100,
        dueDate: "2026-12-01",
        status: "PENDING",
        billingType: "PIX",
        externalReference: ref,
      };
      return new Response(
        JSON.stringify(
          url.includes("externalReference=")
            ? { hasMore: false, data: [p] }
            : url.endsWith("pixQrCode")
              ? { payload: "PIX-FICTICIO" }
              : p,
        ),
      );
    }) as typeof fetch;
    const a = new AsaasConsulta("token-ficticio", "homologacao", fetchFalso);
    const r = await a.emitir(
      {
        cobrancaId: "00000000-0000-4000-8000-000000000001",
        conexaoId: "00000000-0000-4000-8000-000000000002",
        clienteExterno: "cus_ficticio",
        forma: "PIX",
        valorCentavos: 10000,
        vencimento: "2026-12-01",
        descricao: "Teste fictício",
      },
      "referencia-ficticia",
    );
    expect(r.id).toBe("pay_ficticio123");
    expect((await a.recuperar(ref))?.id).toBe(r.id);
    expect(post).toBe(1);
  });
  it("recusa múltiplos resultados e referência divergente", async () => {
    const p = {
      id: "pay_ficticio123",
      customer: "cus_ficticio",
      value: 100,
      dueDate: "2026-12-01",
      status: "PENDING",
      billingType: "PIX",
      externalReference: "outra",
    };
    for (const data of [[p], [p, p]]) {
      const a = new AsaasConsulta(
        "token-ficticio",
        "homologacao",
        (async () => new Response(JSON.stringify({ hasMore: false, data }))) as typeof fetch,
      );
      await expect(a.recuperar("esperada")).rejects.toThrow();
    }
  });
});
