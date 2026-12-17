import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarResolveServidor } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const EMPRESA = "emp-resolve";

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  await registrarResolveServidor(app, {
    repositorio,
    resolverSite: async (chave) => (chave === "guimaraes" ? { tenantId: TENANT, empresaId: EMPRESA } : null),
    sessao: async (cab) =>
      cab === "Bearer equipe"
        ? { tenantId: TENANT, usuarioId: "u-equipe", permissoes: ["portal.gerenciar"], site: "guimaraes", expiraEm: 0 }
        : cab === "Bearer leitor"
          ? { tenantId: TENANT, usuarioId: "u-leitor", permissoes: ["imoveis.ver"], site: "guimaraes", expiraEm: 0 }
          : null,
    agora: () => new Date("2026-11-19T12:00:00Z"),
  });
  const equipe = { authorization: "Bearer equipe" };
  return { app, equipe };
}

const pedido = {
  site: "guimaraes",
  nome: "Cliente Teste",
  telefone: "(65) 90000-1234",
  endereco: "Rua A, 10",
  bairro: "Centro",
  servicos: [
    { codigo: "ELE-CHUVEIRO", descricao: "Troca de chuveiro", quantidade: 1 },
    { codigo: null, descricao: "Vazamento na laje", quantidade: 1 },
  ],
  consentimento: true,
};

describe("Resolve no servidor", () => {
  it("abre pedido com protocolo sequencial, preço só do catálogo e o resto a orçar", async () => {
    const { app, equipe } = await montar();
    const item = await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/catalogo",
      headers: equipe,
      payload: { codigo: "ELE-CHUVEIRO", nome: "Troca de chuveiro", categoria: "Elétrica", precoCentavos: 12000 },
    });
    expect(item.statusCode).toBe(200);
    const r1 = await app.inject({ method: "POST", url: "/api/publico/resolve/ordens", payload: pedido });
    const r2 = await app.inject({ method: "POST", url: "/api/publico/resolve/ordens", payload: pedido });
    expect(r1.statusCode).toBe(201);
    expect(r1.json()).toMatchObject({ protocolo: "RES-2026-000001", estimativaCentavos: 12000, aOrcar: true });
    expect(r2.json().protocolo).toBe("RES-2026-000002");
  });

  it("exige consentimento e site existente", async () => {
    const { app } = await montar();
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/publico/resolve/ordens",
          payload: { ...pedido, consentimento: false },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await app.inject({ method: "POST", url: "/api/publico/resolve/ordens", payload: { ...pedido, site: "outro" } }))
        .statusCode,
    ).toBe(404);
  });

  it("acompanhamento pede o final do telefone e não mostra técnico antes do agendamento", async () => {
    const { app, equipe } = await montar();
    const { protocolo } = (
      await app.inject({ method: "POST", url: "/api/publico/resolve/ordens", payload: pedido })
    ).json();
    const errado = await app.inject({
      method: "POST",
      url: "/api/publico/resolve/acompanhar",
      payload: { site: "guimaraes", protocolo, final4: "9999" },
    });
    expect(errado.statusCode).toBe(404);
    const certo = await app.inject({
      method: "POST",
      url: "/api/publico/resolve/acompanhar",
      payload: { site: "guimaraes", protocolo, final4: "1234" },
    });
    expect(certo.json()).toMatchObject({ status: "recebida", agendamento: null, cobranca: null, pago: false });
    expect(JSON.stringify(certo.json())).not.toContain("90000");

    const tec = (
      await app.inject({
        method: "PUT",
        url: "/api/resolve/equipe/tecnicos",
        headers: equipe,
        payload: { nome: "Técnico Um", telefone: "65900002222", categorias: ["Elétrica"] },
      })
    ).json().tecnico;
    const ag = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/agendar`,
      headers: equipe,
      payload: { data: "2026-11-20", faixa: "manha", tecnicoId: tec.id, valorCombinadoCentavos: 25000 },
    });
    expect(ag.statusCode).toBe(200);
    const depois = (
      await app.inject({
        method: "POST",
        url: "/api/publico/resolve/acompanhar",
        payload: { site: "guimaraes", protocolo, final4: "1234" },
      })
    ).json();
    expect(depois).toMatchObject({
      status: "agendada",
      valorCombinadoCentavos: 25000,
      agendamento: { tecnico: "Técnico Um" },
    });
  });

  it("fluxo de status segue a ordem e cobrança só aceita https de provedor conhecido", async () => {
    const { app, equipe } = await montar();
    const { protocolo } = (
      await app.inject({ method: "POST", url: "/api/publico/resolve/ordens", payload: pedido })
    ).json();
    const pulo = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/status`,
      headers: equipe,
      payload: { status: "concluida" },
    });
    expect(pulo.statusCode).toBe(409);
    const ruim = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/cobranca`,
      headers: equipe,
      payload: { link: "http://exemplo.com/pagar" },
    });
    expect(ruim.statusCode).toBe(400);
    const bom = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/cobranca`,
      headers: equipe,
      payload: { link: "https://www.asaas.com/c/abc123" },
    });
    expect(bom.statusCode).toBe(200);
    const pago = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/pagamento`,
      headers: equipe,
      payload: { forma: "pix" },
    });
    expect(pago.json().ordem.pagamento.forma).toBe("pix");
  });

  it("rotas da equipe exigem login e permissão", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/resolve/equipe/ordens" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/resolve/equipe/ordens", headers: { authorization: "Bearer leitor" } })).statusCode,
    ).toBe(403);
  });

  it("credenciamento aprovado vira técnico parceiro; recusa exige motivo", async () => {
    const { app, equipe } = await montar();
    const cred = await app.inject({
      method: "POST",
      url: "/api/publico/resolve/credenciamento",
      payload: {
        site: "guimaraes",
        nome: "Parceiro",
        documento: "12.345.678/0001-95",
        whatsapp: "65900003333",
        cidade: "Tangará da Serra",
        categorias: ["Hidráulica"],
        consentimento: true,
      },
    });
    expect(cred.statusCode).toBe(201);
    const id = cred.json().id;
    const semMotivo = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/credenciamentos/${id}/decidir`,
      headers: equipe,
      payload: { aprovar: false },
    });
    expect(semMotivo.statusCode).toBe(400);
    const ok = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/credenciamentos/${id}/decidir`,
      headers: equipe,
      payload: { aprovar: true },
    });
    expect(ok.json().pedido.status).toBe("aprovado");
    const tecs = (await app.inject({ url: "/api/resolve/equipe/tecnicos", headers: equipe })).json().tecnicos;
    expect(tecs).toHaveLength(1);
    expect(tecs[0].tipo).toBe("parceiro");
  });

  it("limita pedidos por IP", async () => {
    const { app } = await montar();
    let ultimo = 0;
    for (let i = 0; i < 21; i++)
      ultimo = (await app.inject({ method: "POST", url: "/api/publico/resolve/ordens", payload: pedido })).statusCode;
    expect(ultimo).toBe(429);
  });

  it("catálogo vazio até a equipe cadastrar (nada semeado com preço do código) e não inventa técnicos", async () => {
    const { app, equipe } = await montar();
    const vazio = await app.inject({ method: "GET", url: "/api/publico/resolve/catalogo?site=guimaraes" });
    expect(vazio.statusCode).toBe(200);
    expect(vazio.json().itens).toEqual([]);

    await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/catalogo",
      headers: equipe,
      payload: { codigo: "SRV-030", nome: "Bomba submersa", categoria: "poco_bomba", precoCentavos: 38000 },
    });
    const r = await app.inject({
      method: "POST",
      url: "/api/publico/resolve/ordens",
      payload: {
        ...pedido,
        servicos: [{ codigo: "srv-030", descricao: "Bomba submersa", quantidade: 1 }],
      },
    });
    expect(r.statusCode).toBe(201);
    expect(r.json()).toMatchObject({ estimativaCentavos: 38000, aOrcar: false });

    const tecRes = await app.inject({ url: "/api/resolve/equipe/tecnicos", headers: equipe });
    expect(tecRes.statusCode).toBe(200);
    expect(tecRes.json().tecnicos).toEqual([]);
  });

  it("referência SINAPI do catálogo só com código da tabela carregada; o preço vem do banco", async () => {
    const app = Fastify();
    await registrarResolveServidor(app, {
      repositorio: new RegistrosMemoria(),
      resolverSite: async () => ({ tenantId: TENANT, empresaId: EMPRESA }),
      sessao: async () => ({
        tenantId: TENANT,
        usuarioId: "u",
        permissoes: ["portal.gerenciar"],
        site: "guimaraes",
        expiraEm: 0,
      }),
      referenciaSinapi: async (_t, _e, codigo, mes) => (codigo === "93112" ? { mes, precoCentavos: 8350 } : null),
    });
    const base = { codigo: "ELE-01", nome: "Disjuntor", categoria: "eletrica", precoCentavos: 15000 };
    const errado = await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/catalogo",
      headers: { authorization: "Bearer x" },
      payload: { ...base, referenciaSinapi: { codigo: "00000", mes: "2026-10", precoCentavos: 1 } },
    });
    expect(errado.statusCode).toBe(400);
    const certo = await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/catalogo",
      headers: { authorization: "Bearer x" },
      payload: { ...base, referenciaSinapi: { codigo: "93112", mes: "2026-10", precoCentavos: 1 } },
    });
    expect(certo.statusCode).toBe(200);
    expect(certo.json().item.referenciaSinapi).toEqual({ codigo: "93112", mes: "2026-10", precoCentavos: 8350 });
  });
});
