import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoOutbox } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { ServicoRazao } from "./erp-razao.ts";
import {
  consumidorRazaoMarketplace,
  criarMarketplaceMercadoLivre,
  EVENTO_VENDA_MARKETPLACE,
  type ItemEstoqueErp,
  PREFIXO_ML_VENDEDOR,
} from "./marketplaces-mercadolivre.ts";
import { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { criarMercadoLivreFalso, type PedidoFalso } from "./mercadolivre-vendedor-falso.ts";

const T1 = "00000000-0000-4000-8000-0000000000a1",
  E1 = "00000000-0000-4000-8000-0000000000e1",
  T2 = "00000000-0000-4000-8000-0000000000a2",
  E2 = "00000000-0000-4000-8000-0000000000e2";
const APP = "424242";
const V1 = 8101,
  V2 = 8202;

function pedido(n: number, status = "paid", extra: Partial<PedidoFalso> = {}): PedidoFalso {
  return {
    id: 3000000000 + n,
    status,
    date_created: `2026-11-${String((n % 28) + 1).padStart(2, "0")}T10:00:00.000-04:00`,
    date_closed: `2026-11-${String((n % 28) + 1).padStart(2, "0")}T10:05:00.000-04:00`,
    last_updated: `2026-11-${String((n % 28) + 1).padStart(2, "0")}T10:05:00.000-04:00`,
    total_amount: 200,
    paid_amount: status === "paid" ? 200 : 0,
    currency_id: "BRL",
    order_items: [
      {
        item: { id: `MLB${7000 + n}`, title: faker.commerce.productName(), seller_sku: "SKU-1" },
        quantity: 2,
        unit_price: 100,
        sale_fee: 11,
      },
    ],
    buyer: { id: faker.number.int({ min: 1000, max: 999999 }) },
    ...extra,
  };
}

function montar(opcoes: { configurado?: boolean } = {}) {
  const ml = criarMercadoLivreFalso();
  let instante = Date.parse("2026-11-30T12:00:00Z");
  const integracoes = new RegistrosMemoria(),
    dados = new RegistrosMemoria(),
    diario = new RegistrosMemoria();
  const empresasDoTenant: Record<string, string> = { [T1]: E1, [T2]: E2 };
  const oauth = criarOAuthMercadoLivre({
    repo: integracoes,
    prefixo: PREFIXO_ML_VENDEDOR,
    retorno: "https://guimaraes.kytto.com.br/integracoes/mercadolivre/vendedor/callback",
    segredo: "segredo-ficticio-com-mais-de-32-caracteres",
    clientId: opcoes.configurado === false ? undefined : APP,
    clientSecret: "segredo-app-ficticio",
    validarAtor: async () => true,
    empresa: async (tenant, sugerida) => {
      if (!sugerida || empresasDoTenant[tenant] !== sugerida) throw Error("Empresa fora do tenant.");
      return { id: sugerida };
    },
    agora: () => instante,
    requisitar: ml.requisitar,
  });
  const razao = new ServicoRazao({
    repositorio: dados,
    resolverSite: async () => null,
    sessao: async () => null,
    agora: () => new Date(instante),
  });
  const eventos = new BarramentoOutbox(diario, () => new Date(instante));
  eventos.assinar(EVENTO_VENDA_MARKETPLACE, consumidorRazaoMarketplace(razao), "erp.razao.marketplace");
  const catalogo: Record<string, ItemEstoqueErp[]> = { [E1]: [], [E2]: [] };
  const servico = criarMarketplaceMercadoLivre({
    repo: integracoes,
    oauth,
    eventos,
    catalogo: async (_t, e) => catalogo[e] ?? [],
    empresas: async () => [
      { tenantId: T1, empresaId: E1 },
      { tenantId: T2, empresaId: E2 },
    ],
    aplicacaoId: APP,
    requisitar: ml.requisitar,
    agora: () => new Date(instante),
  });
  const conectar = async (tenant: string, empresa: string, vendedor: number) => {
    const inicio = await oauth.iniciar(tenant, "equipe", empresa);
    await oauth.concluir(new URL(inicio.url).searchParams.get("state")!, `codigo-${vendedor}`, inicio.cookie);
  };
  const notificacao = (vendedor: number, topic: string, resource: string, extra: Record<string, unknown> = {}) => ({
    _id: faker.string.uuid(),
    resource,
    user_id: vendedor,
    topic,
    application_id: Number(APP),
    attempts: 1,
    sent: "2026-11-30T12:00:00.000Z",
    ...extra,
  });
  return {
    ml,
    oauth,
    razao,
    eventos,
    diario,
    servico,
    catalogo,
    conectar,
    notificacao,
    avancar: (ms: number) => {
      instante += ms;
    },
  };
}

describe("marketplaces: Mercado Livre como vendedor", () => {
  it("sem aplicação configurada o estado é honesto e nada é sincronizado", async () => {
    const { servico, ml } = montar({ configurado: false });
    expect(await servico.estado(T1, E1)).toEqual({
      canal: "mercadolivre",
      nome: "Mercado Livre",
      configurado: false,
      estado: "nao_configurado",
    });
    await expect(servico.sincronizarPedidos(T1, E1)).rejects.toMatchObject({ status: 503 });
    expect(ml.chamadas).toHaveLength(0);
  });

  it("caminho feliz: conecta, importa pedidos, publica a venda e lança receita e comissão no razão", async () => {
    const { servico, ml, conectar, razao, diario } = montar();
    expect((await servico.estado(T1, E1)).estado).toBe("desconectado");
    await conectar(T1, E1, V1);
    ml.pedidos.set(V1, [pedido(1), pedido(2), pedido(3, "payment_required")]);
    const r = await servico.sincronizarPedidos(T1, E1);
    expect(r).toMatchObject({ lidos: 3, novos: 3, atualizados: 0, truncado: false });
    const lancs = await razao.lancamentos(T1, E1);
    expect(lancs.filter((l) => l.tipo === "receita")).toHaveLength(2);
    expect(lancs.filter((l) => l.tipo === "despesa")).toHaveLength(2);
    const receita = lancs.find((l) => l.chave === "mercadolivre:pedido:3000000001:receita")!;
    expect(receita).toMatchObject({
      valor: 200,
      status: "pendente",
      categoria: "Venda de mercadorias",
      origem: "mercadolivre",
    });
    expect(lancs.find((l) => l.chave === "mercadolivre:pedido:3000000001:tarifa")!.valor).toBe(22);
    const outbox = await diario.transacao(T1, (tx) => tx.listar<{ estado: string }>("outbox"));
    expect(outbox.map((o) => o.estado)).toEqual(["entregue", "entregue"]);
    const estado = await servico.estado(T1, E1);
    expect(estado).toMatchObject({
      estado: "conectado",
      conta: String(V1),
      contagens: { pedidosImportados: 3, pedidosPagos: 2 },
      erros: [],
    });
    expect((estado as { ultimoSincronismo: { pedidos: string } }).ultimoSincronismo.pedidos).toBeTruthy();
    const vendas = await servico.vendas(T1, E1);
    expect(JSON.stringify(vendas)).not.toMatch(/buyer|nickname/);
  });

  it("pagina pedidos (120 em três páginas) e a segunda leitura é incremental e não duplica", async () => {
    const { servico, ml, conectar, razao } = montar();
    await conectar(T1, E1, V1);
    ml.pedidos.set(
      V1,
      Array.from({ length: 120 }, (_, i) => pedido(i)),
    );
    expect((await servico.sincronizarPedidos(T1, E1)).novos).toBe(120);
    expect(ml.chamadas.filter((c) => c.caminho.startsWith("/orders/search")).length).toBe(3);
    const r2 = await servico.sincronizarPedidos(T1, E1, { completo: true });
    expect(r2).toMatchObject({ novos: 0, repetidos: 120 });
    expect((await razao.lancamentos(T1, E1)).filter((l) => l.tipo === "receita")).toHaveLength(120);
    const ultima = ml.chamadas.filter((c) => c.caminho.startsWith("/orders/search")).at(-1)!;
    expect(ultima.caminho).not.toContain("date_last_updated");
    await servico.sincronizarPedidos(T1, E1);
    expect(ml.chamadas.at(-1)!.caminho).toContain("order.date_last_updated.from");
  });

  it("renova o token vencido antes de sincronizar e segue com o novo", async () => {
    const { servico, ml, conectar, avancar } = montar();
    await conectar(T1, E1, V1);
    ml.pedidos.set(V1, [pedido(1)]);
    avancar(7 * 3600_000);
    await servico.sincronizarPedidos(T1, E1);
    const renovacao = ml.chamadas.find(
      (c) => c.caminho === "/oauth/token" && String(c.corpo).includes("grant_type=refresh_token"),
    );
    expect(renovacao).toBeTruthy();
    const busca = ml.chamadas.find((c) => c.caminho.startsWith("/orders/search"))!;
    expect(busca.token).toBe(`acesso-falso-${V1}-2`);
  });

  it("401 e 403 do provedor ficam como erro no hub, sem quebrar nem inventar números", async () => {
    const { servico, ml, conectar } = montar();
    await conectar(T1, E1, V1);
    ml.forcar(401, 1, /orders/);
    await expect(servico.sincronizarPedidos(T1, E1)).rejects.toMatchObject({ motivo: "token" });
    ml.forcar(403, 1, /items/);
    await expect(servico.sincronizarAnuncios(T1, E1)).rejects.toMatchObject({ motivo: "permissao" });
    const e = (await servico.estado(T1, E1)) as { erros: { etapa: string; motivo: string }[]; contagens: unknown };
    expect(e.erros.map((x) => [x.etapa, x.motivo])).toEqual([
      ["anuncios", "permissao"],
      ["pedidos", "token"],
    ]);
    expect(e.contagens).toMatchObject({ pedidosImportados: 0 });
  });

  it("notificação repetida não duplica pedido, venda nem lançamento", async () => {
    const { servico, ml, conectar, notificacao, razao, diario } = montar();
    await conectar(T1, E1, V1);
    ml.pedidos.set(V1, [pedido(9)]);
    const n = notificacao(V1, "orders_v2", "/orders/3000000009");
    for (let i = 0; i < 3; i++) {
      const r = await servico.receberNotificacao(n);
      expect(r.aceita).toBe(true);
      if (r.aceita) await r.processar();
    }
    // Outra notificação do mesmo pedido (outro _id) também não duplica.
    const outra = await servico.receberNotificacao(notificacao(V1, "orders_v2", "/orders/3000000009"));
    if (outra.aceita) await outra.processar();
    expect(await servico.vendas(T1, E1)).toHaveLength(1);
    expect((await razao.lancamentos(T1, E1)).filter((l) => l.tipo === "receita")).toHaveLength(1);
    expect(await diario.transacao(T1, (tx) => tx.listar("outbox"))).toHaveLength(1);
    expect(ml.chamadas.filter((c) => c.caminho === "/orders/3000000009")).toHaveLength(2);
  });

  it("notificação recebida e não processada (processo reiniciado) volta a ser aceita depois de 5 minutos", async () => {
    const { servico, ml, conectar, notificacao, avancar } = montar();
    await conectar(T1, E1, V1);
    ml.pedidos.set(V1, [pedido(10)]);
    const n = notificacao(V1, "orders_v2", "/orders/3000000010");
    expect(await servico.receberNotificacao(n)).toMatchObject({ aceita: true, repetida: false });
    expect(await servico.receberNotificacao(n)).toMatchObject({ aceita: true, repetida: true });
    avancar(6 * 60_000);
    const r = await servico.receberNotificacao(n);
    expect(r).toMatchObject({ aceita: true, repetida: false });
    if (r.aceita) await r.processar();
    expect(await servico.vendas(T1, E1)).toHaveLength(1);
  });

  it("isolamento: notificação de uma conta só grava na empresa dona; outra empresa não vê nada", async () => {
    const { servico, ml, conectar, notificacao } = montar();
    await conectar(T1, E1, V1);
    await conectar(T2, E2, V2);
    ml.pedidos.set(V1, [pedido(1)]);
    ml.pedidos.set(V2, [pedido(2)]);
    const r = await servico.receberNotificacao(notificacao(V1, "orders_v2", "/orders/3000000001"));
    if (r.aceita) await r.processar();
    expect(await servico.vendas(T1, E1)).toHaveLength(1);
    expect(await servico.vendas(T2, E2)).toHaveLength(0);
    // Conta V2 tentando o pedido de V1: o provedor recusa (403) e nada é gravado em E2.
    const cruzada = await servico.receberNotificacao(notificacao(V2, "orders_v2", "/orders/3000000001"));
    if (cruzada.aceita) await cruzada.processar();
    expect(await servico.vendas(T2, E2)).toHaveLength(0);
    expect(((await servico.estado(T2, E2)) as { erros: { motivo: string }[] }).erros[0]!.motivo).toBe("permissao");
    expect(((await servico.estado(T1, E1)) as { conta: string }).conta).toBe(String(V1));
  });

  it("recusa notificação de outra aplicação, de conta desconhecida, tópico ou recurso inválido", async () => {
    const { servico, conectar, notificacao, ml } = montar();
    await conectar(T1, E1, V1);
    expect(
      await servico.receberNotificacao(notificacao(V1, "orders_v2", "/orders/1", { application_id: 999 })),
    ).toMatchObject({ aceita: false, motivo: "aplicacao" });
    expect(await servico.receberNotificacao(notificacao(5555, "orders_v2", "/orders/1"))).toMatchObject({
      aceita: false,
      motivo: "conta",
    });
    expect(await servico.receberNotificacao(notificacao(V1, "payments", "/payments/1"))).toMatchObject({
      aceita: false,
      motivo: "topico",
    });
    expect(await servico.receberNotificacao(notificacao(V1, "orders_v2", "/orders/../users/me"))).toMatchObject({
      aceita: false,
      motivo: "recurso",
    });
    expect(ml.chamadas.filter((c) => c.caminho.startsWith("/orders"))).toHaveLength(0);
  });

  it("pedido cancelado depois de pago cancela receita e comissão pendentes", async () => {
    const { servico, ml, conectar, razao, avancar } = montar();
    await conectar(T1, E1, V1);
    ml.pedidos.set(V1, [pedido(4)]);
    await servico.sincronizarPedidos(T1, E1);
    avancar(60_000);
    ml.pedidos.set(V1, [pedido(4, "cancelled", { last_updated: "2026-11-30T09:00:00.000-04:00" })]);
    await servico.sincronizarPedidos(T1, E1, { completo: true });
    const lancs = await razao.lancamentos(T1, E1);
    expect(lancs.map((l) => l.status)).toEqual(["cancelado", "cancelado"]);
    expect((await servico.vendas(T1, E1))[0]!.situacao).toBe("cancelada");
  });

  it("notificações de anúncio e pergunta gravam o mínimo e entram no hub", async () => {
    const { servico, ml, conectar, notificacao } = montar();
    await conectar(T1, E1, V1);
    ml.anuncios.set(V1, [
      { id: "MLB900", title: faker.commerce.productName(), price: 10, available_quantity: 1, status: "active" },
    ]);
    ml.perguntas.set(77, { id: 77, item_id: "MLB900", status: "UNANSWERED", seller_id: V1 });
    for (const n of [notificacao(V1, "items", "/items/MLB900"), notificacao(V1, "questions", "/questions/77")]) {
      const r = await servico.receberNotificacao(n);
      if (r.aceita) await r.processar();
    }
    const e = (await servico.estado(T1, E1)) as { contagens: Record<string, number> };
    expect(e.contagens).toMatchObject({ anunciosLidos: 1, perguntasSemResposta: 1 });
  });

  it("estoque e preço saem do catálogo do ERP por SKU; variações e SKU ausente viram pendência", async () => {
    const { servico, ml, conectar, catalogo } = montar();
    await conectar(T1, E1, V1);
    const titulo = () => faker.commerce.productName();
    ml.anuncios.set(V1, [
      { id: "MLB1", title: titulo(), price: 50, available_quantity: 3, status: "active", seller_custom_field: "sku-a" },
      { id: "MLB2", title: titulo(), price: 80, available_quantity: 1, status: "active", seller_custom_field: "SKU-B" },
      { id: "MLB3", title: titulo(), price: 80, available_quantity: 1, status: "active" },
      {
        id: "MLB4",
        title: titulo(),
        price: 80,
        available_quantity: 1,
        status: "active",
        seller_custom_field: "SKU-C",
        variations: [{ id: 1 }],
      },
      { id: "MLB5", title: titulo(), price: 80, available_quantity: 1, status: "active", seller_custom_field: "SKU-Z" },
    ]);
    catalogo[E1] = [
      { id: "i-a", sku: "SKU-A", preco: 61.9, estoqueAtual: 9, controlarEstoque: true, status: "ativo" },
      { id: "i-b", sku: "SKU-B", preco: 80, estoqueAtual: 1, controlarEstoque: true, status: "ativo" },
      { id: "i-c", sku: "SKU-C", preco: 80, estoqueAtual: 4, controlarEstoque: true, status: "ativo" },
    ];
    await servico.sincronizarAnuncios(T1, E1);
    const plano = await servico.planejarEstoquePreco(T1, E1, { preco: true });
    expect(plano.mudancas).toEqual([
      {
        anuncioId: "MLB1",
        sku: "sku-a",
        itemId: "i-a",
        estoque: { de: 3, para: 9 },
        precoCentavos: { de: 5000, para: 6190 },
      },
    ]);
    expect(plano.pendencias).toEqual([
      { anuncioId: "MLB3", motivo: "sem_sku" },
      { anuncioId: "MLB4", motivo: "com_variacoes" },
      { anuncioId: "MLB5", motivo: "sku_fora_do_catalogo" },
    ]);
    expect(ml.chamadas.some((c) => c.metodo === "PUT")).toBe(false);
    const r = await servico.aplicarEstoquePreco(T1, E1, "equipe", { preco: false });
    expect(r.aplicadas).toEqual(["MLB1"]);
    expect(ml.anuncios.get(V1)![0]).toMatchObject({ available_quantity: 9, price: 50 });
  });
});
