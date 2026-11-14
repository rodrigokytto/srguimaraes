import { expect, it, vi } from "vitest";
import { criarConsultaBB } from "./banco-do-brasil.ts";

const dados = { clientId: "fixture", clientSecret: "fixture", appKey: "fixture", convenio: "1234567" };
const id = "00012345670000000001";
const resposta = {
  numeroInscricaoSacadoCobranca: 1234567809,
  codigoTipoInscricaoSacado: 1,
  codigoEstadoTituloCobranca: 6,
  dataVencimentoTituloCobranca: "14.11.2026",
  dataRecebimentoTitulo: "13.11.2026",
  valorOriginalTituloCobranca: 40,
  valorPagoSacado: 40,
  valorPagamentoParcialTitulo: 0,
};
it("consulta pelo convênio oficial, preserva zero inicial e confirma pagamento integral", async () => {
  const chamar = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ access_token: "fixture" }))
    .mockResolvedValueOnce(Response.json(resposta));
  const bb = criarConsultaBB(dados, "homologacao", chamar);
  await expect(bb.consultar("00076543210000000001")).rejects.toThrow(/convênio/);
  expect(chamar).not.toHaveBeenCalled();
  await expect(bb.consultar(id)).resolves.toMatchObject({
    cliente: "01234567809",
    valorCentavos: 4000,
    vencimento: "2026-11-14",
    situacao: "paga",
    pagoEm: "2026-11-13",
  });
  expect(chamar.mock.calls[1]?.[0].href).toBe(
    `https://api.hm.bb.com.br/cobrancas/v2/boletos/${id}?numeroConvenio=1234567&gw-dev-app-key=fixture`,
  );
});
it("não lança pagamento parcial", async () => {
  const chamar = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ access_token: "fixture" }))
    .mockResolvedValueOnce(Response.json({ ...resposta, valorPagoSacado: 39 }));
  await expect(criarConsultaBB(dados, "producao", chamar).consultar(id)).rejects.toThrow(/revisão financeira/);
});
