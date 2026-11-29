import { createHash } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { describe, expect, it, vi } from "vitest";
import { ClienteAsaas, ErroAsaas } from "./asaas-cliente.ts";
import { fetchAsaasFalso } from "./asaas-falso-teste.ts";
import { ClienteAsaasHttp } from "./imobiliaria-cobranca-asaas.ts";

describe("cliente comum do Asaas", () => {
  it("sem chave falha com 503 e não chama a rede", async () => {
    const { http, chamadas } = fetchAsaasFalso({});
    const c = new ClienteAsaas("", { fetch: http });
    await expect(c.saldo()).rejects.toMatchObject({ status: 503 });
    expect(chamadas).toHaveLength(0);
  });

  it("erro do provedor vira 502 sem copiar o corpo da resposta", async () => {
    const http = vi.fn(async () => new Response('{"cpf":"segredo"}', { status: 400 })) as unknown as typeof fetch;
    const c = new ClienteAsaas("chave-teste", { fetch: http });
    const erro = await c.saldo().catch((e) => e);
    expect(erro).toBeInstanceOf(ErroAsaas);
    expect(erro.status).toBe(502);
    expect(erro.message).not.toContain("segredo");
  });

  it("a cobrança da imobiliária continua emitindo boleto e Pix do provedor (sem documento na URL)", async () => {
    const doc = faker.string.numeric(11);
    const { http, chamadas } = fetchAsaasFalso({
      "GET /customers": { data: [] },
      "POST /customers": { id: "cus_1" },
      "POST /payments": { id: "pay_1", nossoNumero: "123", invoiceUrl: "https://asaas.test/i/pay_1" },
      "GET /payments/pay_1/identificationField": {
        identificationField: "linha",
        barCode: "barras",
        nossoNumero: "456",
      },
      "GET /payments/pay_1/pixQrCode": { encodedImage: "QUJD", payload: "000201pix" },
    });
    const emissor = new ClienteAsaasHttp("chave-teste", "homologacao", http);
    const d = await emissor.emitir({
      clienteNome: faker.person.fullName(),
      clienteCpfCnpj: doc,
      valorCentavos: 15000,
      vencimento: "2026-12-10",
      descricao: "Aluguel",
      referenciaExterna: "ref-1",
    });
    expect(d).toMatchObject({
      asaasId: "pay_1",
      nossoNumero: "456",
      linhaDigitavel: "linha",
      pixCopiaECola: "000201pix",
      pixQrCode: "data:image/png;base64,QUJD",
      ambiente: "homologacao",
    });
    expect(chamadas.every((c) => !c.url.includes(doc))).toBe(true);
  });

  it("referência do cliente separa tenants e empresas; sem escopo mantém o esquema da imobiliária", async () => {
    const doc = faker.string.numeric(11);
    const { http, chamadas } = fetchAsaasFalso({ "GET /customers": { data: [] }, "POST /customers": { id: "cus_1" } });
    const c = new ClienteAsaas("chave-teste", { fetch: http });
    const base = { nome: faker.person.fullName(), cpfCnpj: doc };
    await c.garantirCliente(base);
    await c.garantirCliente({ ...base, escopo: { tenant: "t-a", empresa: "e-1" } });
    await c.garantirCliente({ ...base, escopo: { tenant: "t-b", empresa: "e-1" } });
    await c.garantirCliente({ ...base, escopo: { tenant: "t-a", empresa: "e-2" } });
    const refs = chamadas
      .filter((x) => x.metodo === "POST")
      .map((x) => (x.corpo as { externalReference: string }).externalReference);
    expect(refs[0]).toBe(`doc-${createHash("sha256").update(doc).digest("hex").slice(0, 32)}`);
    expect(new Set(refs).size).toBe(4);
    expect(refs.every((r) => !r.includes(doc) && !r.includes("t-a"))).toBe(true);
  });

  it("consultar cobrança: 404 do Asaas é 'não existe'; 5xx e falha de rede lançam (não viram 'recriar')", async () => {
    const naoExiste = new ClienteAsaasHttp("chave-teste", "homologacao", fetchAsaasFalso({}).http);
    expect(await naoExiste.consultar("pay_x")).toBeNull();
    const fora = new ClienteAsaasHttp(
      "chave-teste",
      "homologacao",
      (async () => new Response("{}", { status: 503 })) as unknown as typeof fetch,
    );
    await expect(fora.consultar("pay_x")).rejects.toThrow("HTTP 503");
    const semRede = new ClienteAsaasHttp("chave-teste", "homologacao", (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch);
    await expect(semRede.consultar("pay_x")).rejects.toThrow("fetch failed");
  });
});
