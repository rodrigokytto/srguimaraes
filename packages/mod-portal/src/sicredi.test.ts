import { describe, expect, it, vi } from "vitest";
import { criarConsultaSicredi } from "./sicredi.ts";

const id = "123456789";
const dados = {
  apiKey: "00000000-0000-4000-8000-000000000001",
  codigoAcesso: "fixture",
  beneficiario: "12345",
  cooperativa: "1234",
  posto: "01",
};
const boleto = {
  nossoNumero: id,
  pagador: { documento: "12345678000195" },
  dataVencimento: "2026-11-14",
  valorNominal: 32.1,
  situacao: "LIQUIDADO PIX",
  dadosLiquidacao: { data: "2026-11-15T01:30:00.000Z", valor: 32.1 },
};

describe("Consulta de cobrança Sicredi", () => {
  it("reutiliza a autenticação e confirma liquidação integral com data local", async () => {
    const chamar = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: "fixture", expires_in: 300 }))
      .mockImplementation(() => Promise.resolve(Response.json(boleto)));
    const sicredi = criarConsultaSicredi(dados, "homologacao", chamar);
    await expect(Promise.all([sicredi.consultar(id), sicredi.consultar(id)])).resolves.toEqual(
      Array.from({ length: 2 }, () =>
        expect.objectContaining({ situacao: "paga", valorCentavos: 3210, pagoEm: "2026-11-14" }),
      ),
    );
    expect(chamar).toHaveBeenCalledTimes(3);
    expect(chamar.mock.calls[0]?.[0]).toBe("https://api-parceiro.sicredi.com.br/sb/auth/openapi/token");
    expect(chamar.mock.calls[1]?.[0]).toBe(
      "https://api-parceiro.sicredi.com.br/sb/cobranca/boleto/v1/boletos?codigoBeneficiario=12345&nossoNumero=123456789",
    );
  });
  it.each([
    { ...boleto, nossoNumero: "987654321" },
    { ...boleto, dadosLiquidacao: null },
    { ...boleto, dadosLiquidacao: { ...boleto.dadosLiquidacao, valor: 31.95 } },
    { ...boleto, situacao: "BAIXADO POR SOLICITACAO" },
  ])("recusa registro divergente ou sem evidência suficiente", async (resposta) => {
    const chamar = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: "fixture", expires_in: 300 }))
      .mockResolvedValueOnce(Response.json(resposta));
    await expect(criarConsultaSicredi(dados, "producao", chamar).consultar(id)).rejects.toThrow();
  });
});
