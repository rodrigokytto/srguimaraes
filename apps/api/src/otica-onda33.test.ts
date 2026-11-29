import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { type DepsOticaOnda33, registrarOticaOnda33 } from "./otica-onda33.ts";

describe("Ótica Especializada - Onda v33", () => {
  const criarApp = async (deps: DepsOticaOnda33 = {}) => {
    const app = Fastify();
    await registrarOticaOnda33(app, deps);
    await app.ready();
    return app;
  };
  const venda = {
    chave: "otica-venda-0001",
    lojaId: "otica-loja-01",
    clienteNome: "Consumidor Sintético",
    itensVenda: [
      {
        descricao: "Armação Acetato",
        tipo: "armacao",
        ncm: "9003.11.00",
        quantidade: 1,
        valorUnitarioCentavos: 45000,
      },
    ],
    formaPagamento: "pix",
  };

  it("1. Venda balcão sem emissor configurado responde 503 (nada de chave montada aqui)", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "POST", url: "/api/otica/vendas/pdv-balcao", payload: venda });
    expect(resp.statusCode).toBe(503);
    expect(resp.json().erro).toContain("não configurado");
  });

  it("1b. Venda balcão chama emitirNfce e devolve a chave do provedor; item sem NCM é recusado", async () => {
    const chave = `51${"7".repeat(42)}`;
    const emitirNfce = vi.fn(async () => ({
      estado: "autorizada",
      numero: "15",
      serie: "1",
      chaveAcesso: chave,
      protocolo: "151260000000099",
      qrcodeUrl: "https://www.sefaz.mt.gov.br/nfce/consultanfce?p=x",
      urlConsulta: null,
      mensagem: null,
      ambiente: "homologacao",
      cnpjEmitente: "00000000000000",
    }));
    const app = await criarApp({ emitirNfce });
    const resp = await app.inject({
      method: "POST",
      url: "/api/otica/vendas/pdv-balcao",
      payload: venda,
      headers: { authorization: "Bearer x" },
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.venda.documentoFiscal.chaveAcesso).toBe(chave);
    expect(body.venda.documentoFiscal.protocoloAutorizacao).toBe("151260000000099");
    const [autorizacao, entrada] = emitirNfce.mock.calls[0] as unknown as [string, { itens: { ncm: string }[] }];
    expect(autorizacao).toBe("Bearer x");
    expect(entrada.itens[0]!.ncm).toBe("9003.11.00");
    const semNcm = await app.inject({
      method: "POST",
      url: "/api/otica/vendas/pdv-balcao",
      payload: { ...venda, itensVenda: [{ ...venda.itensVenda[0], ncm: undefined }] },
    });
    expect(semNcm.statusCode).toBe(400);
  });

  it("1c. Erro do emissor (sessão, permissão, Focus) sai com o status dele", async () => {
    const app = await criarApp({
      emitirNfce: async () => {
        throw Object.assign(new Error("Seu perfil não tem permissão para esta ação."), { status: 403 });
      },
    });
    const resp = await app.inject({ method: "POST", url: "/api/otica/vendas/pdv-balcao", payload: venda });
    expect(resp.statusCode).toBe(403);
  });

  it("rota antiga de receita responde 410 (dado sensível fora do módulo próprio)", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "POST", url: "/api/otica/receitas/registro-sensivel-lgpd", payload: {} });
    expect(resp.statusCode).toBe(410);
  });

  it("4. O especialista de estoque em JSON fixo saiu daqui (cálculo sobre o estoque gravado em erp-estoque.ts)", async () => {
    const app = await criarApp();
    expect((await app.inject({ method: "POST", url: "/api/otica/ia/especialista-estoque" })).statusCode).toBe(404);
  });

  it("6. Indicadores fixos das 4 lojas saíram (painel do razão)", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/otica/gestao/indicadores-reais-lojas",
    });
    // Sem faturamento fixo: o painel vem do razão.
    expect(resp.statusCode).toBe(410);
    expect(JSON.stringify(resp.json())).not.toContain("184");
  });

  it("3. Régua Weibull e OS de laboratório com dados fixos saíram (410, sem nome nem telefone de exemplo)", async () => {
    const app = await criarApp();
    for (const url of [
      "/api/otica/relacionamento/regua-disparo-recompra-weibull",
      "/api/otica/laboratorio/ordem-servico-os",
    ]) {
      const r = await app.inject({ method: "POST", url, payload: { clienteNome: "X" } });
      expect(r.statusCode, url).toBe(410);
      expect(r.payload).not.toMatch(/WAHA|Tangará|\d{10,}/);
    }
  });
});
