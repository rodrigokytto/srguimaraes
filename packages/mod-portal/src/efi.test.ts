import { describe, expect, it, vi } from "vitest";
import { EfiConsulta, SicoobPixConsulta } from "./efi.ts";

const id = "a".repeat(30);
const pfx = Buffer.from("fixture");
const credencial = { clientId: "teste", clientSecret: "fixture", pfx };
const pix = { txid: id, endToEndId: "fixture", valor: "32.10", horario: "2026-11-14T01:30:00Z" };
const dados = {
  txid: id,
  status: "CONCLUIDA",
  calendario: { dataDeVencimento: "2026-11-13" },
  devedor: { cnpj: "12345678000195" },
  valor: { original: "32.10" },
  pix: [pix],
};

describe("Consulta Pix com vencimento na Efí", () => {
  it("usa mTLS nas duas chamadas e registra a data local do Pix confirmado", async () => {
    const chamada = vi.fn().mockResolvedValueOnce({ access_token: "fixture" }).mockResolvedValueOnce(dados);
    const provedor = new EfiConsulta(credencial, "homologacao", chamada);
    await expect(provedor.consultar(id)).resolves.toMatchObject({
      id,
      cliente: dados.devedor.cnpj,
      valorCentavos: 3210,
      pagoEm: "2026-11-13",
      situacao: "paga",
    });
    expect(chamada).toHaveBeenNthCalledWith(
      1,
      new URL("https://pix-h.api.efipay.com.br/oauth/token"),
      expect.objectContaining({ pfx, method: "POST" }),
      JSON.stringify({ grant_type: "client_credentials" }),
    );
    expect(chamada).toHaveBeenNthCalledWith(
      2,
      new URL(`https://pix-h.api.efipay.com.br/v2/cobv/${id}`),
      expect.objectContaining({ pfx, method: "GET", headers: { Authorization: "Bearer fixture" } }),
    );
  });

  it.each([
    { ...dados, pix: [] },
    { ...dados, pix: [{ ...pix, valor: "31.10" }] },
    { ...dados, pix: [{ ...pix, devolucoes: [{}] }] },
    { ...dados, txid: "b".repeat(30) },
  ])("recusa liquidação sem evidência compatível", async (resposta) => {
    const chamada = vi.fn().mockResolvedValueOnce({ access_token: "fixture" }).mockResolvedValueOnce(resposta);
    await expect(new EfiConsulta(credencial, "producao", chamada).consultar(id)).rejects.toThrow();
  });
});

it("consulta Pix do Sicoob com mTLS e escopo de leitura", async () => {
  const chamada = vi.fn().mockResolvedValueOnce({ access_token: "fixture" }).mockResolvedValueOnce(dados);
  await expect(new SicoobPixConsulta(credencial, "producao", chamada).consultar(id)).resolves.toMatchObject({
    situacao: "paga",
    pagoEm: "2026-11-13",
  });
  expect(chamada).toHaveBeenNthCalledWith(
    1,
    new URL("https://apis.sisbr.com.br/cooperado/pix/token"),
    expect.objectContaining({ pfx, method: "POST" }),
    expect.stringContaining("scope=cobv.read"),
  );
  expect(chamada).toHaveBeenNthCalledWith(
    2,
    new URL(`https://apis.sisbr.com.br/cooperado/pix/api/v2/cobv/${id}`),
    expect.objectContaining({ pfx, headers: { client_id: credencial.clientId, Authorization: "Bearer fixture" } }),
  );
});
