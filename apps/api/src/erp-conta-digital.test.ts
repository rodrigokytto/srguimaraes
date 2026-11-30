import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { ClienteAsaas } from "./asaas-cliente.ts";
import { fetchAsaasFalso } from "./asaas-falso-teste.ts";
import { criarCofre } from "./avisos-equipe.ts";
import { registrarContaDigitalErp } from "./erp-conta-digital.ts";

const TENANT = "44444444-4444-4444-8444-444444444444";

const sessoes: Record<string, { usuarioId: string; permissoes: string[]; site: string }> = {
  "Bearer adm-a": { usuarioId: "u-a", permissoes: ["financeiro.admin"], site: "a" },
  "Bearer op-a": { usuarioId: "u-o", permissoes: ["financeiro.operar"], site: "a" },
  "Bearer adm-b": { usuarioId: "u-b", permissoes: ["financeiro.admin"], site: "b" },
  "Bearer sem-fin": { usuarioId: "u-s", permissoes: ["imoveis.ver"], site: "a" },
};

function dadosEmpresa() {
  return {
    nome: faker.company.name(),
    email: faker.internet.email(),
    cnpj: faker.string.numeric(14),
    tipoEmpresa: "LIMITED",
    telefone: faker.string.numeric(11),
    endereco: faker.location.street(),
    numero: "100",
    bairro: "Centro",
    cep: faker.string.numeric(8),
    faturamentoMensal: 50000,
  };
}

async function montar(opcoes: { chave?: string; segredo?: string } = {}) {
  const app = Fastify();
  let n = 0;
  const falso = fetchAsaasFalso({
    "POST /accounts": () => ({ id: `acc_${++n}`, walletId: `wal_${n}`, apiKey: `chave-subconta-${n}` }),
    "GET /finance/balance": { balance: 1234.56 },
    "GET /financialTransactions": {
      data: [
        {
          id: "ft_1",
          value: 250.5,
          balance: 1234.56,
          type: "PAYMENT_RECEIVED",
          date: "2026-11-20",
          paymentId: "pay_1",
        },
      ],
      hasMore: false,
    },
    "POST /transfers": { id: "tra_1", status: "PENDING", value: 100, transferFee: 0, effectiveDate: null },
    "GET /transfers/tra_1": { id: "tra_1", status: "DONE", value: 100, transferFee: 0, effectiveDate: "2026-11-21" },
  });
  registrarContaDigitalErp(app, {
    repositorio: new RegistrosMemoria(),
    asaas: () => new ClienteAsaas(opcoes.chave ?? "chave-principal", { ambiente: "homologacao", fetch: falso.http }),
    cofre: criarCofre(opcoes.segredo ?? "segredo-de-teste-com-16+", "asaas-subcontas"),
    sessao: async (cab) => {
      const s = cab ? sessoes[cab] : undefined;
      return s ? { ...s, tenantId: TENANT, expiraEm: 0 } : null;
    },
    resolverSite: async (k) =>
      k === "a"
        ? { tenantId: TENANT, empresaId: "emp-a" }
        : k === "b"
          ? { tenantId: TENANT, empresaId: "emp-b" }
          : null,
    agora: () => new Date("2026-11-21T12:00:00Z"),
  });
  return { app, chamadas: falso.chamadas };
}

const P = "/api/admin/financeiro/conta-digital";

describe("conta digital pelo Asaas", () => {
  it("exige sessão; sem conta criada não há saldo inventado", async () => {
    const { app, chamadas } = await montar();
    expect((await app.inject({ url: `${P}/saldo` })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: `${P}/transferencias`, payload: {} })).statusCode).toBe(401);
    const h = { authorization: "Bearer op-a" };
    expect((await app.inject({ url: P, headers: h })).json()).toEqual({ asaasConfigurado: true, conta: null });
    expect((await app.inject({ url: `${P}/saldo`, headers: h })).statusCode).toBe(404);
    // Leitura exige permissão financeira (LER do razão): autenticado sem ela não vê saldo, extrato nem transferências.
    const semFin = { authorization: "Bearer sem-fin" };
    for (const u of [P, `${P}/saldo`, `${P}/extrato`, `${P}/transferencias`])
      expect((await app.inject({ url: u, headers: semFin })).statusCode, u).toBe(403);
    expect(chamadas).toHaveLength(0);
  });

  it("sem chave do Asaas ou sem cofre a subconta não é criada (503) e ninguém é chamado", async () => {
    const semChave = await montar({ chave: "" });
    const r1 = await semChave.app.inject({
      method: "POST",
      url: `${P}/subconta`,
      headers: { authorization: "Bearer adm-a" },
      payload: dadosEmpresa(),
    });
    expect(r1.statusCode).toBe(503);
    const semCofre = await montar({ segredo: "" });
    const r2 = await semCofre.app.inject({
      method: "POST",
      url: `${P}/subconta`,
      headers: { authorization: "Bearer adm-a" },
      payload: dadosEmpresa(),
    });
    expect(r2.statusCode).toBe(503);
    expect(semCofre.chamadas).toHaveLength(0);
  });

  it("cria subconta por empresa, lê saldo e extrato do provedor e transfere para outra empresa do grupo", async () => {
    const { app, chamadas } = await montar();
    const a = { authorization: "Bearer adm-a" };
    const b = { authorization: "Bearer adm-b" };
    // Operador não cria conta.
    expect(
      (
        await app.inject({
          method: "POST",
          url: `${P}/subconta`,
          headers: { authorization: "Bearer op-a" },
          payload: dadosEmpresa(),
        })
      ).statusCode,
    ).toBe(403);
    const criada = await app.inject({ method: "POST", url: `${P}/subconta`, headers: a, payload: dadosEmpresa() });
    expect(criada.statusCode).toBe(201);
    expect(criada.json().conta).toMatchObject({ asaasContaId: "acc_1", walletId: "wal_1", ambiente: "homologacao" });
    expect(JSON.stringify(criada.json())).not.toContain("chave-subconta");
    expect(
      (await app.inject({ method: "POST", url: `${P}/subconta`, headers: a, payload: dadosEmpresa() })).statusCode,
    ).toBe(409);

    // Isolamento: a empresa B não enxerga a conta da A.
    expect((await app.inject({ url: P, headers: b })).json().conta).toBeNull();

    const saldo = (await app.inject({ url: `${P}/saldo`, headers: a })).json();
    expect(saldo).toMatchObject({ saldo: 1234.56, origem: "asaas" });
    const extrato = (await app.inject({ url: `${P}/extrato?inicio=2026-11-01&fim=2026-11-30`, headers: a })).json();
    expect(extrato.movimentos[0]).toMatchObject({ id: "ft_1", valor: 250.5, cobrancaId: "pay_1" });

    // Destino sem conta digital: recusa.
    const semDestino = await app.inject({
      method: "POST",
      url: `${P}/transferencias`,
      headers: a,
      payload: { destinoEmpresaId: "emp-b", valor: 100, descricao: "Aporte" },
    });
    expect(semDestino.statusCode).toBe(404);
    await app.inject({ method: "POST", url: `${P}/subconta`, headers: b, payload: dadosEmpresa() });
    // Operador do financeiro não movimenta dinheiro entre empresas: só a administração.
    const porOperador = await app.inject({
      method: "POST",
      url: `${P}/transferencias`,
      headers: { authorization: "Bearer op-a" },
      payload: { destinoEmpresaId: "emp-b", valor: 100, descricao: "Aporte" },
    });
    expect(porOperador.statusCode).toBe(403);
    expect(chamadas.some((c) => c.metodo === "POST" && c.url.startsWith("/v3/transfers"))).toBe(false);
    const t = await app.inject({
      method: "POST",
      url: `${P}/transferencias`,
      headers: a,
      payload: { destinoEmpresaId: "emp-b", valor: 100, descricao: "Aporte" },
    });
    expect(t.statusCode).toBe(201);
    expect(t.json()).toMatchObject({
      asaasTransferenciaId: "tra_1",
      statusProvedor: "PENDING",
      walletDestino: "wal_2",
    });
    // A transferência saiu com a chave da subconta da empresa A, para a carteira da B.
    const post = chamadas.find((c) => c.metodo === "POST" && c.url.startsWith("/v3/transfers"));
    expect(post?.corpo).toMatchObject({ value: 100, walletId: "wal_2" });
    expect(post?.chave).toBe("chave-subconta-1");

    const s = await app.inject({
      method: "POST",
      url: `${P}/transferencias/${t.json().id}/sincronizar`,
      headers: a,
    });
    expect(s.json()).toMatchObject({ statusProvedor: "DONE", dataEfetivacao: "2026-11-21" });
    expect((await app.inject({ url: `${P}/transferencias`, headers: b })).json()).toEqual([]);
  });
});
