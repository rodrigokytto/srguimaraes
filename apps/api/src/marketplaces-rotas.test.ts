import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoOutbox } from "@plataforma/modulo-sdk";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { ServicoRazao } from "./erp-razao.ts";
import {
  consumidorRazaoMarketplace,
  criarMarketplaceMercadoLivre,
  EVENTO_VENDA_MARKETPLACE,
  PREFIXO_ML_VENDEDOR,
} from "./marketplaces-mercadolivre.ts";
import { ROTA_NOTIFICACOES_ML, registrarMarketplacesRotas } from "./marketplaces-rotas.ts";
import { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { criarMercadoLivreFalso, type PedidoFalso } from "./mercadolivre-vendedor-falso.ts";

const T1 = "00000000-0000-4000-8000-0000000000b1",
  E1 = "00000000-0000-4000-8000-0000000000f1",
  T2 = "00000000-0000-4000-8000-0000000000b2",
  E2 = "00000000-0000-4000-8000-0000000000f2";
const APP = "515151",
  V1 = 9101;
const RETORNO = "https://guimaraes.kytto.com.br/integracoes/mercadolivre/vendedor/callback";
const ORIGEM = "https://guimaraes.kytto.com.br";
const SEGREDO = "segredo-notificacao-ficticio-com-32-caracteres";

const sessao = (tenantId: string, site: string, permissoes: string[]): Sessao => ({
  tenantId,
  site,
  usuarioId: faker.string.uuid(),
  permissoes,
  expiraEm: Date.now() + 3600_000,
});
const SESSOES: Record<string, Sessao> = {
  "Bearer admin1": sessao(T1, "loja1", ["*"]),
  "Bearer leitor1": sessao(T1, "loja1", ["financeiro.ler"]),
  "Bearer outro1": sessao(T1, "loja1", ["imobiliaria.ler"]),
  "Bearer admin2": sessao(T2, "loja2", ["*"]),
  "Bearer forasteiro": sessao(T2, "loja1", ["*"]),
};
const SITES: Record<string, { tenantId: string; empresaId: string }> = {
  loja1: { tenantId: T1, empresaId: E1 },
  loja2: { tenantId: T2, empresaId: E2 },
};

function pedido(n: number): PedidoFalso {
  return {
    id: 4000000000 + n,
    status: "paid",
    date_created: "2026-11-29T10:00:00.000-04:00",
    date_closed: "2026-11-29T10:05:00.000-04:00",
    last_updated: "2026-11-29T10:05:00.000-04:00",
    total_amount: 150,
    paid_amount: 150,
    currency_id: "BRL",
    order_items: [
      {
        item: { id: `MLB${n}`, title: faker.commerce.productName(), seller_sku: "SKU-1" },
        quantity: 1,
        unit_price: 150,
        sale_fee: 9,
      },
    ],
    buyer: { id: faker.number.int({ min: 1000, max: 99999 }) },
  };
}

async function montar(o: { configurado?: boolean; segredo?: string | null } = {}) {
  const ml = criarMercadoLivreFalso();
  const integracoes = new RegistrosMemoria();
  const oauth = criarOAuthMercadoLivre({
    repo: integracoes,
    prefixo: PREFIXO_ML_VENDEDOR,
    retorno: RETORNO,
    segredo: "segredo-ficticio-com-mais-de-32-caracteres",
    clientId: o.configurado === false ? undefined : APP,
    clientSecret: "segredo-app-ficticio",
    validarAtor: async () => true,
    empresa: async (tenant, sugerida) => {
      if (!Object.values(SITES).some((s) => s.tenantId === tenant && s.empresaId === sugerida))
        throw Error("Empresa fora do tenant.");
      return { id: sugerida! };
    },
    requisitar: ml.requisitar,
  });
  const razao = new ServicoRazao({
    repositorio: new RegistrosMemoria(),
    resolverSite: async () => null,
    sessao: async () => null,
  });
  const eventos = new BarramentoOutbox(new RegistrosMemoria());
  eventos.assinar(EVENTO_VENDA_MARKETPLACE, consumidorRazaoMarketplace(razao), "erp.razao.marketplace");
  const servico = criarMarketplaceMercadoLivre({
    repo: integracoes,
    oauth,
    eventos,
    catalogo: async () => [],
    empresas: async () => Object.values(SITES),
    aplicacaoId: APP,
    requisitar: ml.requisitar,
  });
  const tarefas: Promise<void>[] = [];
  const app = Fastify();
  await registrarMarketplacesRotas(app, {
    servico,
    oauth,
    sessao: async (h) => (h ? (SESSOES[h] ?? null) : null),
    resolverSite: async (chave) => SITES[chave] ?? null,
    segredoNotificacoes: o.segredo === null ? undefined : (o.segredo ?? SEGREDO),
    agendar: (t) => {
      tarefas.push(t());
    },
  });
  const conectar = async (auth = "Bearer admin1", vendedor = V1) => {
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/conectar",
      headers: { authorization: auth, origin: ORIGEM },
      payload: { confirmado: true },
    });
    expect(r.statusCode).toBe(200);
    const cookie = String(r.headers["set-cookie"]).split(";")[0]!;
    const state = new URL(r.json().url).searchParams.get("state")!;
    return app.inject({
      method: "GET",
      url: `/integracoes/mercadolivre/vendedor/callback?state=${encodeURIComponent(state)}&code=codigo-${vendedor}`,
      headers: { cookie },
    });
  };
  return { app, ml, razao, conectar, tarefas };
}

describe("rotas do hub de marketplaces", () => {
  it("401 sem sessão e 403 sem permissão, para leitura e para escrita", async () => {
    const { app } = await montar();
    expect((await app.inject({ method: "GET", url: "/api/erp/vendas/marketplaces/hub" })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/erp/vendas/marketplaces/mercadolivre/sincronizar",
          payload: { confirmado: true },
        })
      ).statusCode,
    ).toBe(401);
    const sem = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/hub",
      headers: { authorization: "Bearer outro1" },
    });
    expect(sem.statusCode).toBe(403);
    const leitorGrava = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/sincronizar",
      headers: { authorization: "Bearer leitor1" },
      payload: { confirmado: true },
    });
    expect(leitorGrava.statusCode).toBe(403);
    const siteDeOutroTenant = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/hub",
      headers: { authorization: "Bearer forasteiro" },
    });
    expect(siteDeOutroTenant.statusCode).toBe(403);
  });

  it("sem aplicação de vendedor: 503 honesto, sem número fixo", async () => {
    const { app } = await montar({ configurado: false });
    const r = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/hub",
      headers: { authorization: "Bearer leitor1" },
    });
    expect(r.statusCode).toBe(503);
    const corpo = r.json();
    expect(corpo.erro).toContain("aplicação de vendedor");
    expect(corpo.marketplaces.map((m: { estado: string }) => m.estado)).toEqual([
      "nao_configurado",
      "sem_integracao",
      "sem_integracao",
    ]);
    expect(JSON.stringify(corpo)).not.toMatch(/anunciosAtivos|pedidosSincronizadosHoje|reputacao/);
    expect(JSON.stringify(corpo.marketplaces)).not.toMatch(/\d/);
  });

  it("caminho feliz: conecta por OAuth com PKCE, sincroniza e mostra o estado real", async () => {
    const { app, ml, conectar, razao } = await montar();
    const antes = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/hub",
      headers: { authorization: "Bearer leitor1" },
    });
    expect(antes.statusCode).toBe(200);
    expect(antes.json().marketplaces[0]).toMatchObject({ estado: "desconectado" });
    const retorno = await conectar();
    expect(retorno.statusCode).toBe(303);
    expect(retorno.headers.location).toBe("/plataforma/erp?marketplaces=mercadolivre&situacao=conectado");
    const troca = ml.chamadas.find((c) => c.caminho === "/oauth/token")!;
    expect(String(troca.corpo)).toContain("code_verifier=");
    expect(String(troca.corpo)).toContain(encodeURIComponent(RETORNO));
    ml.pedidos.set(V1, [pedido(1), pedido(2)]);
    const s = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/sincronizar",
      headers: { authorization: "Bearer admin1" },
      payload: { confirmado: true },
    });
    expect(s.statusCode).toBe(200);
    expect(s.json()).toMatchObject({ pedidos: { novos: 2 }, anuncios: { lidos: 0 } });
    const repetir = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/sincronizar",
      headers: { authorization: "Bearer admin1" },
      payload: { confirmado: true },
    });
    expect(repetir.statusCode).toBe(429);
    const hub = (
      await app.inject({
        method: "GET",
        url: "/api/erp/vendas/marketplaces/hub",
        headers: { authorization: "Bearer leitor1" },
      })
    ).json();
    expect(hub.marketplaces[0]).toMatchObject({
      estado: "conectado",
      conta: String(V1),
      contagens: { pedidosImportados: 2, pedidosPagos: 2 },
    });
    expect(JSON.stringify(hub)).not.toContain("acesso-falso");
    expect((await razao.lancamentos(T1, E1)).filter((l) => l.tipo === "receita")).toHaveLength(2);
    const vendas = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/mercadolivre/vendas",
      headers: { authorization: "Bearer leitor1" },
    });
    expect(vendas.json().vendas).toHaveLength(2);
  });

  it("isolamento: outra empresa não vê conexão nem vendas da primeira", async () => {
    const { app, ml, conectar } = await montar();
    await conectar();
    ml.pedidos.set(V1, [pedido(1)]);
    await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/sincronizar",
      headers: { authorization: "Bearer admin1" },
      payload: { confirmado: true },
    });
    const hub2 = (
      await app.inject({
        method: "GET",
        url: "/api/erp/vendas/marketplaces/hub",
        headers: { authorization: "Bearer admin2" },
      })
    ).json();
    expect(hub2.empresaId).toBe(E2);
    expect(hub2.marketplaces[0]).toMatchObject({ estado: "desconectado", conta: null, contagens: null });
    const vendas2 = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/mercadolivre/vendas",
      headers: { authorization: "Bearer admin2" },
    });
    expect(vendas2.json().vendas).toHaveLength(0);
    const sinc2 = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/sincronizar",
      headers: { authorization: "Bearer admin2" },
      payload: { confirmado: true },
    });
    expect(sinc2.statusCode).toBe(409);
  });

  it("retorno do OAuth sem o cookie do navegador falha com motivo, sem conectar", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/conectar",
      headers: { authorization: "Bearer admin1", origin: ORIGEM },
      payload: { confirmado: true },
    });
    const state = new URL(r.json().url).searchParams.get("state")!;
    const cb = await app.inject({
      method: "GET",
      url: `/integracoes/mercadolivre/vendedor/callback?state=${encodeURIComponent(state)}&code=codigo-${V1}`,
    });
    expect(cb.headers.location).toMatch(/situacao=erro&motivo=navegador&referencia=/);
    const origemErrada = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/marketplaces/mercadolivre/conectar",
      headers: { authorization: "Bearer admin1", origin: "https://outro.exemplo" },
      payload: { confirmado: true },
    });
    expect(origemErrada.statusCode).toBe(400);
  });

  it("notificação: 503 sem segredo, 401 com chave errada, 403 de outra aplicação; repetida não duplica", async () => {
    const semSegredo = await montar({ segredo: null });
    expect(
      (await semSegredo.app.inject({ method: "POST", url: `${ROTA_NOTIFICACOES_ML}?chave=x`, payload: {} })).statusCode,
    ).toBe(503);

    const { app, ml, conectar, tarefas, razao } = await montar();
    await conectar();
    ml.pedidos.set(V1, [pedido(7)]);
    const corpo = {
      _id: faker.string.uuid(),
      resource: "/orders/4000000007",
      user_id: V1,
      topic: "orders_v2",
      application_id: Number(APP),
      attempts: 1,
      sent: "2026-11-30T12:00:00.000Z",
    };
    expect(
      (await app.inject({ method: "POST", url: `${ROTA_NOTIFICACOES_ML}?chave=errada`, payload: corpo })).statusCode,
    ).toBe(401);
    expect(
      (
        await app.inject({
          method: "POST",
          url: `${ROTA_NOTIFICACOES_ML}?chave=${SEGREDO}`,
          payload: { ...corpo, application_id: 1 },
        })
      ).statusCode,
    ).toBe(403);
    const primeira = await app.inject({
      method: "POST",
      url: `${ROTA_NOTIFICACOES_ML}?chave=${SEGREDO}`,
      payload: corpo,
    });
    expect(primeira.json()).toEqual({ recebida: true, repetida: false });
    const segunda = await app.inject({
      method: "POST",
      url: `${ROTA_NOTIFICACOES_ML}?chave=${SEGREDO}`,
      payload: corpo,
    });
    expect(segunda.json()).toEqual({ recebida: true, repetida: true });
    await Promise.all(tarefas);
    expect(tarefas).toHaveLength(1);
    expect((await razao.lancamentos(T1, E1)).filter((l) => l.tipo === "receita")).toHaveLength(1);
  });
});
