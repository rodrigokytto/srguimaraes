import { describe, expect, it, vi } from "vitest";
import { MercadoPagoConsulta } from "./mercado-pago.ts";

const pagamento = {
  id: 123456,
  live_mode: false,
  status: "approved",
  transaction_amount: 123.45,
  transaction_amount_refunded: 0,
  date_of_expiration: "2026-11-01T23:59:59-03:00",
  date_approved: "2026-10-22T14:00:00-03:00",
  payer: { id: "cliente-ficticio" },
  currency_id: "BRL",
};
function preparar(mudanca = {}) {
  const chamar = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ...pagamento, ...mudanca })));
  return { a: new MercadoPagoConsulta("token-ficticio", "homologacao", chamar), chamar };
}
describe("Consulta Mercado Pago", () => {
  it("consulta endpoint fixo e converte apenas liquidação confirmada", async () => {
    const { a, chamar } = preparar();
    const r = await a.consultar("123456");
    expect(r.situacao).toBe("paga");
    expect(r.valorCentavos).toBe(12345);
    expect(r.pagoEm).toBe("2026-10-22");
    expect(chamar.mock.calls[0]?.[0]).toBe("https://api.mercadopago.com/v1/payments/123456");
    expect(chamar.mock.calls[0]?.[1]?.redirect).toBe("error");
  });
  it.each([
    { id: 999 },
    { live_mode: true },
    { transaction_amount_refunded: 10 },
    { currency_id: "USD" },
    { status: "chargeback" },
    { status: "rejected" },
    { status: "cancelled" },
    { date_approved: null },
    { payer: { id: null } },
  ])("recusa divergência ou situação que exige revisão %j", async (m) => {
    await expect(preparar(m).a.consultar("123456")).rejects.toThrow();
  });
  it("não transforma pendência em liquidação nem aceita caminho arbitrário", async () => {
    expect((await preparar({ status: "pending", date_approved: null }).a.consultar("123456")).situacao).toBe("aberta");
    const { a, chamar } = preparar();
    await expect(a.consultar("../x")).rejects.toThrow();
    expect(chamar).not.toHaveBeenCalled();
  });
  it("não expõe resposta privada em erro", async () => {
    const chamar = vi.fn<typeof fetch>().mockResolvedValue(new Response("conteudo-privado", { status: 401 }));
    await expect(new MercadoPagoConsulta("ficticio", "homologacao", chamar).consultar("123456")).rejects.toThrow(
      "Provedor indisponível",
    );
  });
});
