import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { ClienteAsaas } from "./asaas-cliente.ts";
import { fetchAsaasFalso } from "./asaas-falso-teste.ts";
import { TIPO_REGISTRO_CATALOGO } from "./erp-catalogo-servico.ts";
import { type CobrancaErp, registrarCobrancaErp, type ServicoCobrancaErp } from "./erp-cobranca-asaas.ts";
import {
  ServicoErpLojaOperacao,
  TIPO_REGISTRO_CUPOM_LOJA,
  TIPO_REGISTRO_FRETE_LOJA,
} from "./erp-loja-operacao-servico.ts";
import { type PedidoLoja, registrarPedidosLoja, ServicoPedidosLoja } from "./erp-loja-pedidos.ts";
import { registrarRazaoErp } from "./erp-razao.ts";

const TENANT = "55555555-5555-4555-8555-555555555555";
const TOKEN = "token-webhook-loja";

async function montar(opcoes: { chave?: string } = {}) {
  const app = Fastify();
  const dados = new RegistrosMemoria();
  const catalogo = new RegistrosMemoria();
  const agora = () => new Date("2026-11-20T15:00:00Z");
  const resolverSite = async (k: string) =>
    k === "loja-a" || k === "a"
      ? { tenantId: TENANT, empresaId: "emp-a" }
      : k === "b"
        ? { tenantId: TENANT, empresaId: "emp-b" }
        : null;
  const sessao = async (cab?: string) =>
    cab === "Bearer a"
      ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["financeiro.operar"], site: "a", expiraEm: 0 }
      : cab === "Bearer b"
        ? { tenantId: TENANT, usuarioId: "u-b", permissoes: ["financeiro.operar"], site: "b", expiraEm: 0 }
        : null;
  const razao = await registrarRazaoErp(app, { repositorio: dados, resolverSite, sessao, agora });
  const pagamento: Record<string, unknown> = { id: "pay_loja", status: "PENDING", value: 0 };
  const falso = fetchAsaasFalso({
    "GET /customers": { data: [{ id: "cus_1" }] },
    "POST /payments": () => pagamento,
    "GET /payments/pay_loja/pixQrCode": { encodedImage: "UVI=", payload: "00020101pixasaas" },
    "GET /payments/pay_loja": () => pagamento,
  });
  const cobranca = registrarCobrancaErp(app, {
    repositorio: dados,
    razao,
    sessao,
    resolverSite,
    agora,
    asaas: () => new ClienteAsaas(opcoes.chave ?? "chave", { ambiente: "homologacao", fetch: falso.http }),
    tokenWebhook: () => TOKEN,
  });
  const loja = new ServicoErpLojaOperacao(catalogo, agora);
  // Conta as listagens completas de pedidos: a reserva do checkout deve filtrar os pendentes no banco.
  const listagensPedidos = { n: 0 };
  const repoPedidos: RegistrosMemoria = Object.assign(Object.create(dados), {
    transacao: <T>(t: string, fn: Parameters<RegistrosMemoria["transacao"]>[1]) =>
      dados.transacao(t, (tx) =>
        fn({
          ...tx,
          listar: (tipo, e) => {
            if (tipo === "erp_loja_pedido") listagensPedidos.n++;
            return tx.listar(tipo, e);
          },
        }),
      ) as Promise<T>,
  });
  registrarPedidosLoja(app, {
    repositorio: repoPedidos,
    catalogo,
    loja,
    razao,
    cobranca,
    sessao,
    resolverSite,
    agora,
  });

  // Cadastro: um produto com 5 unidades, um frete fixo de R$ 15 e um cupom de 10%.
  const itemId = randomUUID();
  const freteId = randomUUID();
  const cupomId = randomUUID();
  await catalogo.transacao(TENANT, async (tx) => {
    await tx.salvar(TIPO_REGISTRO_CATALOGO, itemId, "emp-a", {
      id: itemId,
      empresaId: "emp-a",
      sku: "SKU-1",
      nome: faker.commerce.productName(),
      categoria: "ferramentas",
      status: "ativo",
      publicarLoja: true,
      controlarEstoque: true,
      estoqueAtual: 5,
      preco: 100,
      pesoKg: 0,
      versao: 1,
      excluidoEm: null,
    });
    await tx.salvar(TIPO_REGISTRO_FRETE_LOJA, freteId, "emp-a", {
      id: freteId,
      status: "ativo",
      coberturaConferida: true,
      bairros: ["Centro"],
      localidades: [],
      faixasCep: [],
      inicioVigencia: null,
      fimVigencia: null,
      modalidade: "ambos",
      pedidoMinimoCentavos: 0,
      pesoMaxKg: null,
      tipoCalculo: "fixo",
      valorFixoCentavos: 1500,
      valorKmCentavos: null,
      distanciaMinKm: 0,
      distanciaMaxKm: null,
      kmInclusos: 0,
      cobrarRetorno: false,
      freteGratisAcimaCentavos: null,
      excluidoEmIso: null,
      versao: 1,
    });
    await tx.salvar(TIPO_REGISTRO_CUPOM_LOJA, cupomId, "emp-a", {
      id: cupomId,
      codigo: "DEZ",
      status: "ativo",
      canaisDivulgacao: ["loja_resolve"],
      tipoDesconto: "porcentagem",
      valorDesconto: 10,
      regras: {
        valorMinimoPedidoCentavos: 0,
        valorMaximoDescontoCentavos: null,
        limiteUsoGlobal: 0,
        limitePorCpf: 0,
        apenasPrimeiraCompra: false,
        bairrosPermitidos: [],
        categoriasPermitidas: [],
        dataInicioIso: "2026-01-01T00:00:00Z",
        dataFimIso: "2026-12-31T00:00:00Z",
      },
      usosAtuais: 0,
      totalEconomizadoCentavos: 0,
      totalVendasGeradasCentavos: 0,
      excluidoEmIso: null,
      versao: 1,
    });
  });
  const estoque = async () =>
    (
      await catalogo.transacao(TENANT, (tx) =>
        tx.obter<{ estoqueAtual: number }>(TIPO_REGISTRO_CATALOGO, itemId, "emp-a"),
      )
    )?.estoqueAtual;
  const cupom = async () =>
    catalogo.transacao(TENANT, (tx) => tx.obter<{ usosAtuais: number }>(TIPO_REGISTRO_CUPOM_LOJA, cupomId, "emp-a"));
  return { app, itemId, freteId, pagamento, estoque, cupom, listagensPedidos };
}

const pagador = () => ({ nome: faker.person.fullName(), cpfCnpj: faker.string.numeric(11) });

describe("pedidos da loja online gravados", () => {
  it("sem Asaas o checkout responde 503 e nada é gravado; equipe precisa de sessão", async () => {
    const { app, itemId } = await montar({ chave: "" });
    const r = await app.inject({
      method: "POST",
      url: "/api/loja-resolve/pedidos?site=loja-a",
      payload: { itens: [{ itemId, quantidade: 1 }], forma: "PIX", pagador: pagador() },
    });
    expect(r.statusCode).toBe(503);
    expect((await app.inject({ url: "/api/erp/loja/pedidos" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/api/erp/loja/pedidos", headers: { authorization: "Bearer a" } })).json()).toEqual(
      [],
    );
  });

  it("grava o pedido com preço do catálogo, frete e cupom do cadastro, reserva estoque e baixa no pagamento", async () => {
    const { app, itemId, freteId, pagamento, estoque, cupom, listagensPedidos } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/loja-resolve/pedidos?site=loja-a",
      payload: {
        // Preço enviado pelo cliente é ignorado: vale o do catálogo.
        itens: [{ itemId, quantidade: 3, precoUnitario: 1 }],
        forma: "PIX",
        pagador: pagador(),
        freteId,
        entrega: { bairro: "Centro" },
        cupom: "DEZ",
      },
    });
    expect(r.statusCode).toBe(201);
    const corpo = r.json();
    expect(corpo.pedido).toMatchObject({
      subtotal: 300,
      frete: 15,
      desconto: 30,
      total: 285,
      status: "aguardando_pagamento",
    });
    expect(corpo.pagamento.pixCopiaECola).toBe("00020101pixasaas");
    expect(JSON.stringify(corpo)).not.toContain("ABCD");

    // Reserva: só restam 2 disponíveis.
    const excesso = await app.inject({
      method: "POST",
      url: "/api/loja-resolve/pedidos?site=loja-a",
      payload: { itens: [{ itemId, quantidade: 3 }], forma: "PIX", pagador: pagador() },
    });
    expect(excesso.statusCode).toBe(409);
    expect(await estoque()).toBe(5);
    // A reserva vem só dos pedidos pendentes, filtrados no banco (sem carregar todos os pedidos da empresa).
    expect(listagensPedidos.n).toBe(0);

    // Cupom inexistente recusa com motivo.
    const semCupom = await app.inject({
      method: "POST",
      url: "/api/loja-resolve/pedidos?site=loja-a",
      payload: { itens: [{ itemId, quantidade: 1 }], forma: "PIX", pagador: pagador(), cupom: "NAOEXISTE" },
    });
    expect(semCupom.statusCode).toBe(409);
    expect(semCupom.json().erro).toContain("Cupom");

    // Isolamento: a empresa B não vê o pedido da A.
    expect((await app.inject({ url: "/api/erp/loja/pedidos", headers: { authorization: "Bearer b" } })).json()).toEqual(
      [],
    );

    // Pagamento confirmado no Asaas: título baixado, estoque baixado, cupom contado.
    const pedidos = (await app.inject({ url: "/api/erp/loja/pedidos", headers: { authorization: "Bearer a" } })).json();
    const cob = (
      await app.inject({ url: "/api/admin/razao/cobrancas", headers: { authorization: "Bearer a" } })
    ).json()[0];
    Object.assign(pagamento, {
      status: "RECEIVED",
      value: 285,
      netValue: 285,
      paymentDate: "2026-11-20",
      externalReference: cob.referenciaExterna,
    });
    const w = await app.inject({
      method: "POST",
      url: "/api/webhooks/erp/asaas",
      headers: { "asaas-access-token": TOKEN },
      payload: { event: "PAYMENT_RECEIVED", payment: { id: "pay_loja", externalReference: cob.referenciaExterna } },
    });
    expect(w.json()).toMatchObject({ baixou: true });
    expect(await estoque()).toBe(2);
    expect((await cupom())?.usosAtuais).toBe(1);
    const depois = (await app.inject({ url: "/api/erp/loja/pedidos", headers: { authorization: "Bearer a" } })).json();
    expect(depois.find((p: { id: string }) => p.id === pedidos[0].id)).toMatchObject({ status: "pago", reservas: [] });
  });

  it("cancelar libera a reserva e cancela o título", async () => {
    const { app, itemId } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/loja-resolve/pedidos?site=loja-a",
      payload: { itens: [{ itemId, quantidade: 5 }], forma: "PIX", pagador: pagador() },
    });
    expect(r.statusCode).toBe(201);
    const id = r.json().pedido.id;
    expect((await app.inject({ method: "POST", url: `/api/erp/loja/pedidos/${id}/cancelar` })).statusCode).toBe(401);
    const c = await app.inject({
      method: "POST",
      url: `/api/erp/loja/pedidos/${id}/cancelar`,
      headers: { authorization: "Bearer a" },
    });
    expect(c.json()).toMatchObject({ status: "cancelado" });
    const de_novo = await app.inject({
      method: "POST",
      url: "/api/loja-resolve/pedidos?site=loja-a",
      payload: { itens: [{ itemId, quantidade: 5 }], forma: "PIX", pagador: pagador() },
    });
    expect(de_novo.statusCode).toBe(201);
    const titulos = (
      await app.inject({ url: "/api/admin/razao/lancamentos?status=cancelado", headers: { authorization: "Bearer a" } })
    ).json();
    expect(titulos).toHaveLength(1);
  });

  it("pagamento repetido depois de falha ao gravar o pedido não baixa estoque nem conta cupom de novo", async () => {
    const catalogo = new RegistrosMemoria();
    const dados = new RegistrosMemoria();
    const itemId = randomUUID();
    const cupomId = randomUUID();
    const pedidoId = randomUUID();
    await catalogo.transacao(TENANT, async (tx) => {
      await tx.salvar(TIPO_REGISTRO_CATALOGO, itemId, "emp-a", { id: itemId, estoqueAtual: 5, versao: 1 });
      await tx.salvar(TIPO_REGISTRO_CUPOM_LOJA, cupomId, "emp-a", {
        id: cupomId,
        usosAtuais: 0,
        totalEconomizadoCentavos: 0,
        totalVendasGeradasCentavos: 0,
        versao: 1,
      });
    });
    await dados.transacao(TENANT, (tx) =>
      tx.salvar("erp_loja_pedido", pedidoId, "emp-a", {
        id: pedidoId,
        numero: "LJ-1",
        status: "aguardando_pagamento",
        reservas: [{ itemId, quantidade: 2 }],
        cupomId,
        desconto: 10,
        total: 90,
      } as unknown as PedidoLoja),
    );
    // A primeira gravação do pedido falha depois que o catálogo já confirmou a baixa.
    let falhar = true;
    const repositorio = {
      modo: "memoria" as const,
      transacao: <T>(t: string, fn: Parameters<RegistrosMemoria["transacao"]>[1]) =>
        dados.transacao(t, (tx) =>
          fn({
            ...tx,
            salvar: async (tipo, id, e, v) => {
              if (tipo === "erp_loja_pedido" && falhar) {
                falhar = false;
                throw new Error("falha simulada ao gravar o pedido");
              }
              return tx.salvar(tipo, id, e, v);
            },
          }),
        ) as Promise<T>,
    };
    let ouvinte!: (tenant: string, empresa: string, c: CobrancaErp) => Promise<void>;
    const cobranca = {
      aoPagar: (_o: string, fn: typeof ouvinte) => {
        ouvinte = fn;
      },
    } as unknown as ServicoCobrancaErp;
    new ServicoPedidosLoja({
      repositorio,
      catalogo,
      cobranca,
      loja: {} as never,
      razao: {} as never,
      sessao: async () => null,
      resolverSite: async () => null,
    });
    const c = { origemId: pedidoId, pagoEm: "2026-11-20" } as CobrancaErp;
    await expect(ouvinte(TENANT, "emp-a", c)).rejects.toThrow("falha simulada");
    await ouvinte(TENANT, "emp-a", c);
    const [item, cup] = await catalogo.transacao(TENANT, (tx) =>
      Promise.all([
        tx.obter<{ estoqueAtual: number }>(TIPO_REGISTRO_CATALOGO, itemId, "emp-a"),
        tx.obter<{ usosAtuais: number }>(TIPO_REGISTRO_CUPOM_LOJA, cupomId, "emp-a"),
      ]),
    );
    expect(item?.estoqueAtual).toBe(3);
    expect(cup?.usosAtuais).toBe(1);
    const pedido = await dados.transacao(TENANT, (tx) => tx.obter<PedidoLoja>("erp_loja_pedido", pedidoId, "emp-a"));
    expect(pedido).toMatchObject({ status: "pago", reservas: [] });
  });
});
