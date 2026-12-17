import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registrarPagamentoResolve } from "./resolve-pagamento.ts";
import { ServicoResolve } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO = "22222222-2222-4222-8222-222222222222";
const TOKEN = "token-webhook-de-teste-123";
const cpfFicticio = () => fakerPT_BR.string.numeric(11);

async function montar(opcoes: { semCobranca?: boolean; semToken?: boolean } = {}) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const site = async (chave: string) =>
    chave === "guimaraes"
      ? { tenantId: TENANT, empresaId: "emp-a" }
      : chave === "outra"
        ? { tenantId: OUTRO, empresaId: "emp-b" }
        : null;
  const razao = vi.fn(async () => undefined);
  const servico = new ServicoResolve({
    repositorio,
    resolverSite: site,
    sessao: async () => null,
    agora: () => new Date("2026-11-20T12:00:00Z"),
    aoConfirmarPagamento: razao,
  });
  const emitir = vi.fn(async (p: { valorCentavos: number; referenciaExterna: string }) => ({
    provedor: "asaas" as const,
    asaasId: "pay_teste_1",
    nossoNumero: "1",
    linhaDigitavel: "",
    codigoBarras: "",
    pixQrCode: "data:image/png;base64,AAAA",
    pixCopiaECola: `pix-do-provedor-${p.valorCentavos}`,
    bankSlipUrl: "",
    invoiceUrl: "https://sandbox.asaas.com/i/pay_teste_1",
    ambiente: "homologacao" as const,
  }));
  registrarPagamentoResolve(app, {
    site,
    sessao: async (cab) =>
      cab === "Bearer a"
        ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["portal.gerenciar"], site: "guimaraes", expiraEm: 0 }
        : cab === "Bearer b"
          ? { tenantId: OUTRO, usuarioId: "u-b", permissoes: ["portal.gerenciar"], site: "outra", expiraEm: 0 }
          : null,
    repositorio,
    servico,
    cobranca: opcoes.semCobranca ? undefined : { emitir },
    tokenWebhookAsaas: opcoes.semToken ? undefined : TOKEN,
    agora: () => new Date("2026-11-20T12:00:00Z"),
  });
  const ordem = await servico.abrirPedido({
    site: "guimaraes",
    nome: fakerPT_BR.person.fullName(),
    telefone: "65900001234",
    endereco: "Rua de Teste, 10",
    bairro: "Centro",
    servicos: [{ codigo: null, descricao: "Troca de torneira", quantidade: 1 }],
    consentimento: true,
  });
  return { app, servico, emitir, razao, protocolo: ordem.protocolo, repositorio };
}

const pagador = () => ({ nomePagador: fakerPT_BR.person.fullName(), cpfCnpjPagador: cpfFicticio() });

describe("Cobrança da Resolve pelo Asaas", () => {
  it("401 sem sessão e 503 sem provedor configurado", async () => {
    const { app, protocolo } = await montar({ semCobranca: true });
    const url = `/api/resolve/equipe/ordens/${protocolo}/cobranca-asaas`;
    expect((await app.inject({ method: "POST", url, payload: pagador() })).statusCode).toBe(401);
    const r = await app.inject({ method: "POST", url, headers: { authorization: "Bearer a" }, payload: pagador() });
    expect(r.statusCode).toBe(503);
  });

  it("exige valor combinado antes de cobrar e isola a ordem por empresa", async () => {
    const { app, protocolo } = await montar();
    const url = `/api/resolve/equipe/ordens/${protocolo}/cobranca-asaas`;
    const semValor = await app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer a" },
      payload: pagador(),
    });
    expect(semValor.statusCode).toBe(409);
    const outra = await app.inject({ method: "POST", url, headers: { authorization: "Bearer b" }, payload: pagador() });
    expect(outra.statusCode).toBe(404);
  });

  it("caminho feliz: Pix dinâmico do provedor, baixa só pelo webhook e lançamento no razão", async () => {
    const { app, servico, emitir, razao, protocolo, repositorio } = await montar();
    await repositorio.transacao(TENANT, async (tx) => {
      const o = await tx.obter<{ valorCombinadoCentavos: number | null }>("resolve_ordem", `emp-a:${protocolo}`);
      await tx.salvar("resolve_ordem", `emp-a:${protocolo}`, "emp-a", { ...o, valorCombinadoCentavos: 15000 });
    });
    const url = `/api/resolve/equipe/ordens/${protocolo}/cobranca-asaas`;
    const quem = pagador();
    const r = await app.inject({ method: "POST", url, headers: { authorization: "Bearer a" }, payload: quem });
    expect(r.statusCode).toBe(200);
    expect(r.json().ordem.cobranca).toMatchObject({
      provedor: "asaas",
      asaasId: "pay_teste_1",
      pixCopiaECola: "pix-do-provedor-15000",
      situacao: "pendente",
    });
    expect(emitir).toHaveBeenCalledWith(
      expect.objectContaining({ referenciaExterna: `resolve:guimaraes:${protocolo}` }),
    );
    // O CPF do pagador não fica gravado na ordem.
    expect(JSON.stringify(r.json().ordem)).not.toContain(quem.cpfCnpjPagador);

    // Repetir não duplica a cobrança.
    await app.inject({ method: "POST", url, headers: { authorization: "Bearer a" }, payload: pagador() });
    expect(emitir).toHaveBeenCalledTimes(1);

    // Baixa manual de Pix é recusada enquanto a cobrança do provedor está pendente.
    await expect(servico.confirmarPagamento(TENANT, "emp-a", "u-a", protocolo, { forma: "pix" })).rejects.toThrow(
      /webhook/,
    );

    const aviso = {
      event: "PAYMENT_RECEIVED",
      payment: {
        id: "pay_teste_1",
        value: 150,
        billingType: "PIX",
        externalReference: `resolve:guimaraes:${protocolo}`,
        paymentDate: "2026-11-20",
      },
    };
    const semToken = await app.inject({ method: "POST", url: "/api/webhooks/cobranca/asaas/resolve", payload: aviso });
    expect(semToken.statusCode).toBe(401);
    const ok = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas/resolve",
      headers: { "asaas-access-token": TOKEN },
      payload: aviso,
    });
    expect(ok.json()).toMatchObject({ ok: true, pagamento: "confirmado" });
    const paga = await servico.obter(TENANT, "emp-a", protocolo);
    expect(paga?.pagamento).toMatchObject({ forma: "pix", autor: "asaas" });
    expect(razao).toHaveBeenCalledTimes(1);

    const repetido = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas/resolve",
      headers: { "asaas-access-token": TOKEN },
      payload: aviso,
    });
    expect(repetido.json()).toMatchObject({ repetido: true });
    expect(razao).toHaveBeenCalledTimes(1);
  });

  it("webhook ignora valor menor e referência de outra empresa", async () => {
    const { app, servico, protocolo, repositorio } = await montar();
    await repositorio.transacao(TENANT, async (tx) => {
      const o = await tx.obter<object>("resolve_ordem", `emp-a:${protocolo}`);
      await tx.salvar("resolve_ordem", `emp-a:${protocolo}`, "emp-a", { ...o, valorCombinadoCentavos: 15000 });
    });
    await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/cobranca-asaas`,
      headers: { authorization: "Bearer a" },
      payload: pagador(),
    });
    const menor = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas/resolve",
      headers: { "asaas-access-token": TOKEN },
      payload: {
        event: "PAYMENT_CONFIRMED",
        payment: { id: "pay_teste_1", value: 1, externalReference: `resolve:guimaraes:${protocolo}` },
      },
    });
    expect(menor.json().ignorado).toBe(true);
    const trocada = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas/resolve",
      headers: { "asaas-access-token": TOKEN },
      payload: {
        event: "PAYMENT_CONFIRMED",
        payment: { id: "pay_teste_1", value: 150, externalReference: `resolve:outra:${protocolo}` },
      },
    });
    expect(trocada.json().ignorado).toBe(true);
    expect((await servico.obter(TENANT, "emp-a", protocolo))?.pagamento).toBeNull();
  });

  it("webhook sem token configurado responde 503", async () => {
    const { app } = await montar({ semToken: true });
    const r = await app.inject({ method: "POST", url: "/api/webhooks/cobranca/asaas/resolve", payload: {} });
    expect(r.statusCode).toBe(503);
  });

  it("aviso de transferência (repasse) vai para o tratador do repasse, com token", async () => {
    const app = Fastify();
    const aviso = vi.fn(async () => undefined);
    registrarPagamentoResolve(app, {
      site: async () => null,
      sessao: async () => null,
      repositorio: new RegistrosMemoria(),
      servico: {} as ServicoResolve,
      tokenWebhookAsaas: TOKEN,
      aoAvisoTransferencia: aviso,
    });
    const corpo = {
      event: "TRANSFER_DONE",
      transfer: { id: "tra_1", externalReference: "resolve-repasse:guimaraes:RES-2026-000001" },
    };
    const r = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas/resolve",
      headers: { "asaas-access-token": TOKEN },
      payload: corpo,
    });
    expect(r.statusCode).toBe(200);
    expect(aviso).toHaveBeenCalledWith({
      evento: "TRANSFER_DONE",
      transferenciaId: "tra_1",
      referencia: "resolve-repasse:guimaraes:RES-2026-000001",
    });
  });
});
