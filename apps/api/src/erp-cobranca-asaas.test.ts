import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { ClienteAsaas } from "./asaas-cliente.ts";
import { fetchAsaasFalso } from "./asaas-falso-teste.ts";
import { registrarCobrancaErp } from "./erp-cobranca-asaas.ts";
import { registrarRazaoErp } from "./erp-razao.ts";

const TENANT = "33333333-3333-4333-8333-333333333333";
const TOKEN = "token-webhook-de-teste";

function sessoes(cab?: string) {
  if (cab === "Bearer fin")
    return { tenantId: TENANT, usuarioId: "u-a", permissoes: ["financeiro.operar"], site: "a", expiraEm: 0 };
  if (cab === "Bearer outra")
    return { tenantId: TENANT, usuarioId: "u-b", permissoes: ["financeiro.operar"], site: "b", expiraEm: 0 };
  return null;
}

async function montar(opcoes: { chave?: string; statusPagamento?: string } = {}) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const resolverSite = async (k: string) =>
    k === "a" ? { tenantId: TENANT, empresaId: "emp-a" } : k === "b" ? { tenantId: TENANT, empresaId: "emp-b" } : null;
  const sessao = async (cab?: string) => sessoes(cab);
  const agora = () => new Date("2026-11-20T15:00:00Z");
  const razao = await registrarRazaoErp(app, { repositorio, resolverSite, sessao, agora });
  const pagamento = { id: "pay_1", status: "PENDING", value: 250.5, externalReference: "" };
  const falso = fetchAsaasFalso({
    "GET /customers": { data: [] },
    "POST /customers": { id: "cus_1" },
    "POST /payments": pagamento,
    "GET /payments/pay_1/identificationField": {
      identificationField: "7489.linha",
      barCode: "748barras",
      nossoNumero: "000777",
    },
    "GET /payments/pay_1/pixQrCode": { encodedImage: "UVI=", payload: "00020101pixdinamico" },
    "GET /payments/pay_1": pagamento,
  });
  const servico = registrarCobrancaErp(app, {
    repositorio,
    razao,
    sessao,
    resolverSite,
    agora,
    asaas: () => new ClienteAsaas(opcoes.chave ?? "chave-teste", { ambiente: "homologacao", fetch: falso.http }),
    tokenWebhook: () => TOKEN,
  });
  const h = { authorization: "Bearer fin" };
  const lanc = (
    await app.inject({
      method: "POST",
      url: "/api/admin/razao/lancamentos",
      headers: h,
      payload: {
        tipo: "receita",
        categoria: "Serviços prestados",
        descricao: "Serviço",
        valor: 250.5,
        vencimento: "2026-11-25",
      },
    })
  ).json().lancamentos[0];
  return { app, h, lanc, pagamento, chamadas: falso.chamadas, servico, razao };
}

const pagador = () => ({ nome: faker.person.fullName(), cpfCnpj: faker.string.numeric(11) });

describe("cobrança do ERP pelo Asaas", () => {
  it("exige sessão e responde 503 sem a chave do Asaas, sem chamar a rede", async () => {
    const { app, lanc, chamadas } = await montar({ chave: "" });
    expect((await app.inject({ url: "/api/admin/razao/cobrancas" })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "POST", url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`, payload: {} }))
        .statusCode,
    ).toBe(401);
    const r = await app.inject({
      method: "POST",
      url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`,
      headers: { authorization: "Bearer fin" },
      payload: { forma: "UNDEFINED", pagador: pagador() },
    });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("ASAAS_API_KEY");
    expect(chamadas).toHaveLength(0);
  });

  it("emite boleto e Pix dinâmico do provedor e grava a referência no título", async () => {
    const { app, h, lanc, chamadas } = await montar();
    const p = pagador();
    const r = await app.inject({
      method: "POST",
      url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`,
      headers: h,
      payload: { forma: "UNDEFINED", pagador: p },
    });
    expect(r.statusCode).toBe(201);
    const c = r.json().cobranca;
    expect(c).toMatchObject({
      asaasId: "pay_1",
      status: "pendente",
      nossoNumero: "000777",
      linhaDigitavel: "7489.linha",
      pixCopiaECola: "00020101pixdinamico",
      ambiente: "homologacao",
    });
    expect(c.referenciaExterna).toBe(`erp:${TENANT}:${c.id}`);
    expect(JSON.stringify(c)).not.toContain(p.cpfCnpj);
    expect(chamadas.every((x) => !x.url.includes(p.cpfCnpj))).toBe(true);
    // O cliente no Asaas é por tenant e empresa: outro tenant com a mesma chave não reaproveita o cadastro.
    const cadastro = chamadas.find((x) => x.metodo === "POST" && x.url.endsWith("/customers"));
    expect((cadastro?.corpo as { externalReference?: string } | undefined)?.externalReference).toMatch(
      /^cli-[0-9a-f]{32}$/,
    );
    const titulo = (await app.inject({ url: "/api/admin/razao/lancamentos", headers: h })).json()[0];
    expect(titulo.documentoRef).toBe("000777");
    // Segunda emissão para o mesmo título é recusada.
    const de_novo = await app.inject({
      method: "POST",
      url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`,
      headers: h,
      payload: { forma: "PIX", pagador: p },
    });
    expect(de_novo.statusCode).toBe(409);
  });

  it("outra empresa não vê nem sincroniza a cobrança", async () => {
    const { app, h, lanc } = await montar();
    const c = (
      await app.inject({
        method: "POST",
        url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`,
        headers: h,
        payload: { forma: "BOLETO", pagador: pagador() },
      })
    ).json().cobranca;
    const outra = { authorization: "Bearer outra" };
    expect((await app.inject({ url: "/api/admin/razao/cobrancas", headers: outra })).json()).toEqual([]);
    expect(
      (await app.inject({ method: "POST", url: `/api/admin/razao/cobrancas/${c.id}/sincronizar`, headers: outra }))
        .statusCode,
    ).toBe(404);
  });

  it("webhook exige token, consulta o Asaas e baixa o título uma vez só", async () => {
    const { app, h, lanc, pagamento } = await montar();
    const c = (
      await app.inject({
        method: "POST",
        url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`,
        headers: h,
        payload: { forma: "UNDEFINED", pagador: pagador() },
      })
    ).json().cobranca;
    pagamento.externalReference = c.referenciaExterna;
    const evento = { event: "PAYMENT_RECEIVED", payment: { id: "pay_1", externalReference: c.referenciaExterna } };
    expect((await app.inject({ method: "POST", url: "/api/webhooks/erp/asaas", payload: evento })).statusCode).toBe(
      401,
    );

    // O corpo diz "recebido", mas o Asaas ainda diz PENDING: nada é baixado.
    const pendente = await app.inject({
      method: "POST",
      url: "/api/webhooks/erp/asaas",
      headers: { "asaas-access-token": TOKEN },
      payload: evento,
    });
    expect(pendente.json()).toMatchObject({ status: "pendente", baixou: false });

    Object.assign(pagamento, {
      status: "RECEIVED",
      value: 250.5,
      netValue: 248.51,
      paymentDate: "2026-11-21",
      billingType: "PIX",
    });
    const pago = await app.inject({
      method: "POST",
      url: "/api/webhooks/erp/asaas",
      headers: { "asaas-access-token": TOKEN },
      payload: evento,
    });
    expect(pago.json()).toMatchObject({ status: "paga", baixou: true });
    const repetido = await app.inject({
      method: "POST",
      url: "/api/webhooks/erp/asaas",
      headers: { "asaas-access-token": TOKEN },
      payload: evento,
    });
    expect(repetido.json()).toMatchObject({ baixou: false });

    const titulo = (await app.inject({ url: "/api/admin/razao/lancamentos", headers: h })).json()[0];
    expect(titulo).toMatchObject({ status: "pago", dataPagamento: "2026-11-21", meioPagamento: "pix" });
    const cob = (await app.inject({ url: `/api/admin/razao/cobrancas/${c.id}`, headers: h })).json();
    expect(cob).toMatchObject({ status: "paga", valorPago: 250.5, valorLiquido: 248.51, taxa: 1.99 });

    // A taxa informada pelo Asaas (não uma taxa fixa) vira despesa paga, uma vez só.
    const despesas = (await app.inject({ url: "/api/admin/razao/lancamentos?tipo=despesa", headers: h })).json();
    expect(despesas).toHaveLength(1);
    expect(despesas[0]).toMatchObject({ valor: 1.99, status: "pago", categoria: "Taxas de cartão e Pix" });

    // Evento de cobrança que não é do ERP é ignorado.
    const alheio = await app.inject({
      method: "POST",
      url: "/api/webhooks/erp/asaas",
      headers: { "asaas-access-token": TOKEN },
      payload: { event: "PAYMENT_RECEIVED", payment: { id: "pay_x", externalReference: "imob-123" } },
    });
    expect(alheio.json()).toMatchObject({ ignorado: true });
  });

  it("razão fora do ar na baixa deixa a cobrança paga com razão pendente; webhook repetido ou sincronizar conclui", async () => {
    const { app, h, lanc, pagamento, razao } = await montar();
    const c = (
      await app.inject({
        method: "POST",
        url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`,
        headers: h,
        payload: { forma: "UNDEFINED", pagador: pagador() },
      })
    ).json().cobranca;
    Object.assign(pagamento, {
      externalReference: c.referenciaExterna,
      status: "RECEIVED",
      value: 250.5,
      netValue: 248.51,
      paymentDate: "2026-11-21",
      billingType: "PIX",
    });
    const evento = { event: "PAYMENT_RECEIVED", payment: { id: "pay_1", externalReference: c.referenciaExterna } };
    const webhook = () =>
      app.inject({
        method: "POST",
        url: "/api/webhooks/erp/asaas",
        headers: { "asaas-access-token": TOKEN },
        payload: evento,
      });
    const despesas = async () =>
      (await app.inject({ url: "/api/admin/razao/lancamentos?tipo=despesa", headers: h })).json();
    const cobranca = async () => (await app.inject({ url: `/api/admin/razao/cobrancas/${c.id}`, headers: h })).json();

    // 1) A taxa falha no razão depois da baixa do título: o webhook responde 5xx (o Asaas reenvia).
    const lancar = vi.spyOn(razao, "lancar").mockRejectedValueOnce(new Error("banco fora"));
    const falhou = await webhook();
    expect(falhou.statusCode).toBeGreaterThanOrEqual(500);
    expect(await cobranca()).toMatchObject({ status: "paga", baixaRazao: "pendente" });
    expect(await despesas()).toHaveLength(0);
    // O reenvio conclui: título continua pago uma vez, a taxa entra uma vez e a pendência é encerrada.
    expect((await webhook()).json()).toMatchObject({ status: "paga", baixou: true });
    expect(await cobranca()).toMatchObject({ status: "paga", baixaRazao: "concluida" });
    expect(await despesas()).toHaveLength(1);
    expect((await webhook()).json()).toMatchObject({ baixou: false });
    expect(await despesas()).toHaveLength(1);
    lancar.mockRestore();
    const titulo = (await app.inject({ url: "/api/admin/razao/lancamentos?tipo=receita", headers: h })).json()[0];
    expect(titulo).toMatchObject({ status: "pago", dataPagamento: "2026-11-21" });
  });

  it("baixa do título que falha no razão é concluída pela rota de sincronizar", async () => {
    const { app, h, lanc, pagamento, razao } = await montar();
    const c = (
      await app.inject({
        method: "POST",
        url: `/api/admin/razao/lancamentos/${lanc.id}/cobranca`,
        headers: h,
        payload: { forma: "PIX", pagador: pagador() },
      })
    ).json().cobranca;
    Object.assign(pagamento, {
      externalReference: c.referenciaExterna,
      status: "CONFIRMED",
      value: 250.5,
      netValue: 250.5,
      paymentDate: "2026-11-21",
    });
    const sinc = () =>
      app.inject({ method: "POST", url: `/api/admin/razao/cobrancas/${c.id}/sincronizar`, headers: h });
    vi.spyOn(razao, "mudarStatus").mockRejectedValueOnce(new Error("banco fora"));
    expect((await sinc()).statusCode).toBeGreaterThanOrEqual(500);
    const pendente = (await app.inject({ url: `/api/admin/razao/cobrancas/${c.id}`, headers: h })).json();
    expect(pendente).toMatchObject({ status: "paga", baixaRazao: "pendente" });
    let titulo = (await app.inject({ url: "/api/admin/razao/lancamentos?tipo=receita", headers: h })).json()[0];
    expect(titulo.status).toBe("pendente");
    expect((await sinc()).json()).toMatchObject({ baixou: true, cobranca: { baixaRazao: "concluida" } });
    titulo = (await app.inject({ url: "/api/admin/razao/lancamentos?tipo=receita", headers: h })).json()[0];
    expect(titulo).toMatchObject({ status: "pago", dataPagamento: "2026-11-21" });
  });

  it("gateway único: cobrança avulsa por cartão cria o título e segue o status do Asaas", async () => {
    const { app, h, pagamento } = await montar();
    expect((await app.inject({ method: "POST", url: "/api/admin/razao/cobrancas", payload: {} })).statusCode).toBe(401);
    const r = await app.inject({
      method: "POST",
      url: "/api/admin/razao/cobrancas",
      headers: h,
      payload: {
        descricao: "Venda balcão",
        valor: 250.5,
        vencimento: "2026-11-30",
        forma: "CREDIT_CARD",
        pagador: pagador(),
      },
    });
    expect(r.statusCode).toBe(201);
    const c = r.json().cobranca;
    // Cartão: sem linha digitável nem Pix; o pagador paga na fatura do Asaas.
    expect(c).toMatchObject({ forma: "CREDIT_CARD", origem: "gateway", status: "pendente", linhaDigitavel: null });
    expect(JSON.stringify(c)).not.toMatch(/APROVADA|1\.49/);
    const titulos = (await app.inject({ url: "/api/admin/razao/lancamentos?tipo=receita", headers: h })).json();
    expect(titulos.find((t: { id: string }) => t.id === c.lancamentoId)).toMatchObject({ status: "pendente" });

    Object.assign(pagamento, {
      status: "CONFIRMED",
      netValue: 240.0,
      confirmedDate: "2026-11-22",
      externalReference: c.referenciaExterna,
    });
    const s = await app.inject({ method: "POST", url: `/api/admin/razao/cobrancas/${c.id}/sincronizar`, headers: h });
    expect(s.json()).toMatchObject({ baixou: true, cobranca: { status: "paga", taxa: 10.5 } });
  });

  it("sem chave do Asaas a cobrança avulsa não cria título", async () => {
    const { app, h } = await montar({ chave: "" });
    const r = await app.inject({
      method: "POST",
      url: "/api/admin/razao/cobrancas",
      headers: h,
      payload: { descricao: "Venda", valor: 10, vencimento: "2026-11-30", forma: "PIX", pagador: pagador() },
    });
    expect(r.statusCode).toBe(503);
    const titulos = (await app.inject({ url: "/api/admin/razao/lancamentos", headers: h })).json();
    expect(titulos).toHaveLength(1); // só o título criado pelo montar()
  });
});
