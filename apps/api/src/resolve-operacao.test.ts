import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRazaoErp } from "./erp-razao.ts";
import { classificarAbc, registrarOperacaoResolve } from "./resolve-operacao.ts";
import { registrarResolveServidor } from "./resolve-servidor.ts";

const TENANT = "33333333-3333-4333-8333-333333333333";
const EMPRESA = "emp-resolve";
const PNG = `data:image/png;base64,${Buffer.from("imagem-de-teste").toString("base64")}`;

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  let agora = new Date("2026-11-19T13:00:00Z");
  const relogio = () => agora;
  const sessao = async (cab?: string) =>
    cab === "Bearer equipe"
      ? { tenantId: TENANT, usuarioId: "u-equipe", permissoes: ["portal.gerenciar"], site: "guimaraes", expiraEm: 0 }
      : cab === "Bearer tecnico"
        ? { tenantId: TENANT, usuarioId: "u-tec", permissoes: ["resolve.tecnico"], site: "guimaraes", expiraEm: 0 }
        : cab === "Bearer outro"
          ? { tenantId: TENANT, usuarioId: "u-outro", permissoes: ["resolve.tecnico"], site: "guimaraes", expiraEm: 0 }
          : null;
  const resolverSite = async (c: string) => (c === "guimaraes" ? { tenantId: TENANT, empresaId: EMPRESA } : null);
  const razao = await registrarRazaoErp(app, { repositorio, resolverSite, sessao, agora: relogio });
  const servico = await registrarResolveServidor(app, {
    repositorio,
    resolverSite,
    sessao,
    agora: relogio,
    aoConfirmarPagamento: async (t, e, o) => {
      await razao.lancar(t, e, {
        chave: `resolve:ordem:${o.protocolo}`,
        tipo: "receita",
        categoria: "Serviços prestados",
        descricao: o.protocolo,
        valor: (o.valorCombinadoCentavos ?? o.estimativaCentavos) / 100,
        vencimento: "2026-11-19",
        status: "pago",
        origem: "resolve",
        origemId: o.protocolo,
      });
    },
  });
  await registrarOperacaoResolve(app, {
    repositorio,
    servico,
    resolverSite,
    sessao,
    agora: relogio,
    lancarRazao: (t, e, l) => razao.lancar(t, e, l),
  });
  const eq = { authorization: "Bearer equipe" };
  const tec = { authorization: "Bearer tecnico" };
  const avancar = (dias: number) => {
    agora = new Date(agora.getTime() + dias * 86_400_000);
  };
  return { app, eq, tec, avancar };
}

const telefone = () => `659${faker.string.numeric(8)}`;

async function ordemAgendada(m: Awaited<ReturnType<typeof montar>>, tipo: "proprio" | "parceiro" = "parceiro") {
  const { app, eq } = m;
  await app.inject({
    method: "PUT",
    url: "/api/resolve/equipe/catalogo",
    headers: eq,
    payload: {
      codigo: "ELE-TOMADA",
      nome: "Troca de tomada",
      categoria: "Elétrica",
      precoCentavos: 10000,
      garantiaDias: 90,
    },
  });
  const t = (
    await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/tecnicos",
      headers: eq,
      payload: {
        nome: faker.person.fullName(),
        telefone: telefone(),
        categorias: ["Elétrica"],
        tipo,
        usuarioId: "u-tec",
      },
    })
  ).json().tecnico;
  const fone = telefone();
  const o = (
    await app.inject({
      method: "POST",
      url: "/api/publico/resolve/ordens",
      payload: {
        site: "guimaraes",
        nome: faker.person.fullName(),
        telefone: fone,
        endereco: faker.location.streetAddress(),
        bairro: "Centro",
        servicos: [{ codigo: "ELE-TOMADA", descricao: "Tomada", quantidade: 2 }],
        consentimento: true,
      },
    })
  ).json();
  await app.inject({
    method: "POST",
    url: `/api/resolve/equipe/ordens/${o.protocolo}/agendar`,
    headers: eq,
    payload: { data: "2026-11-19", faixa: "tarde", tecnicoId: t.id },
  });
  return { protocolo: o.protocolo as string, tecnicoId: t.id as string, final4: fone.slice(-4) };
}

async function executarAteConcluir(m: Awaited<ReturnType<typeof montar>>, protocolo: string) {
  const { app, tec } = m;
  const url = (p: string) => `/api/resolve/tecnico/ordens/${protocolo}/${p}`;
  expect((await app.inject({ method: "POST", url: url("a-caminho"), headers: tec })).statusCode).toBe(200);
  expect(
    (
      await app.inject({
        method: "POST",
        url: url("iniciar"),
        headers: tec,
        payload: { latitude: -14.62, longitude: -57.49 },
      })
    ).statusCode,
  ).toBe(200);
  const det = (await app.inject({ url: `/api/resolve/tecnico/ordens/${protocolo}`, headers: tec })).json();
  const itens = det.execucao.checklist.map((c: { item: string }) => ({ item: c.item, feito: true, obs: "" }));
  await app.inject({ method: "POST", url: url("checklist"), headers: tec, payload: { itens } });
  const foto = { envioId: faker.string.uuid(), tipo: "depois", dataUrl: PNG, legenda: "pronto" };
  const enviar = (payload: typeof foto) =>
    app.inject({
      method: "POST",
      url: url("fotos"),
      headers: tec,
      payload,
    });
  const [primeira, repeticao] = await Promise.all([enviar(foto), enviar(foto)]);
  expect(primeira.statusCode).toBe(200);
  expect(primeira.json().fotos).toHaveLength(1);
  expect(repeticao.statusCode).toBe(200);
  expect(repeticao.json().fotos).toEqual(primeira.json().fotos);
  expect((await enviar({ ...foto, legenda: "outro envio" })).statusCode).toBe(409);
  await app.inject({
    method: "POST",
    url: url("laudo"),
    headers: tec,
    payload: { diagnostico: "Tomadas queimadas", solucao: "Troca das duas tomadas", recomendacoes: "" },
  });
  await app.inject({
    method: "POST",
    url: url("assinatura"),
    headers: tec,
    payload: { nome: "Cliente", dataUrl: PNG },
  });
  return app.inject({ method: "POST", url: url("concluir"), headers: tec });
}

describe("operação da Resolve no servidor", () => {
  it("técnico só vê as próprias ordens e não conclui sem checklist, foto, laudo e assinatura", async () => {
    const m = await montar();
    const { protocolo } = await ordemAgendada(m);
    const lista = (await m.app.inject({ url: "/api/resolve/tecnico/ordens?data=2026-11-19", headers: m.tec })).json();
    expect(lista.ordens.map((o: { protocolo: string }) => o.protocolo)).toEqual([protocolo]);
    expect(
      (await m.app.inject({ url: "/api/resolve/tecnico/ordens", headers: { authorization: "Bearer outro" } }))
        .statusCode,
    ).toBe(403);
    await m.app.inject({ method: "POST", url: `/api/resolve/tecnico/ordens/${protocolo}/a-caminho`, headers: m.tec });
    await m.app.inject({
      method: "POST",
      url: `/api/resolve/tecnico/ordens/${protocolo}/iniciar`,
      headers: m.tec,
      payload: {},
    });
    const cedo = await m.app.inject({
      method: "POST",
      url: `/api/resolve/tecnico/ordens/${protocolo}/concluir`,
      headers: m.tec,
    });
    expect(cedo.statusCode).toBe(409);
    expect(cedo.json().erro).toMatch(/checklist.*foto.*laudo.*assinatura/);
  });

  it("conclui com laudo, gera garantia que o cliente consulta e aceita uma avaliação", async () => {
    const m = await montar();
    const { protocolo, final4 } = await ordemAgendada(m);
    const fim = await executarAteConcluir(m, protocolo);
    expect(fim.statusCode).toBe(200);
    expect(fim.json().ordem.status).toBe("concluida");
    const laudo = await m.app.inject({ url: `/api/resolve/tecnico/ordens/${protocolo}/laudo`, headers: m.tec });
    expect(laudo.body).toContain("Troca das duas tomadas");
    expect(laudo.body).toContain("SHA-256");
    const g = await m.app.inject({
      method: "POST",
      url: "/api/publico/resolve/garantia",
      payload: { site: "guimaraes", protocolo, final4 },
    });
    expect(g.json().garantias[0]).toMatchObject({ dias: 90, validaAte: "2027-02-17", vigente: true });
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: "/api/publico/resolve/garantia",
          payload: { site: "guimaraes", protocolo, final4: "0000" },
        })
      ).statusCode,
    ).toBe(404);
    const av = { site: "guimaraes", protocolo, final4, nota: 5, comentario: "Ótimo", autorizaPublicar: true };
    expect((await m.app.inject({ method: "POST", url: "/api/publico/resolve/avaliar", payload: av })).statusCode).toBe(
      201,
    );
    expect((await m.app.inject({ method: "POST", url: "/api/publico/resolve/avaliar", payload: av })).statusCode).toBe(
      409,
    );
    const pub = (await m.app.inject({ url: "/api/publico/resolve/avaliacoes?site=guimaraes" })).json();
    expect(pub).toMatchObject({ media: 5, total: 1 });
    expect(pub.avaliacoes[0].protocolo).toBeUndefined();
    const acion = await m.app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/acionar-garantia`,
      headers: m.eq,
      payload: { defeito: "Tomada voltou a falhar" },
    });
    expect(acion.statusCode).toBe(201);
    expect(acion.json().ordem.observacao).toContain(protocolo);
  });

  it("repasse do parceiro: calcula, registra o pagamento e lança no razão; financeiro do mês fecha", async () => {
    const m = await montar();
    const { protocolo, tecnicoId } = await ordemAgendada(m);
    await executarAteConcluir(m, protocolo);
    await m.app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${protocolo}/pagamento`,
      headers: m.eq,
      payload: { forma: "pix" },
    });
    let r = (await m.app.inject({ url: "/api/resolve/equipe/repasses", headers: m.eq })).json();
    expect(r.repasses[0]).toMatchObject({ protocolo, valorCentavos: null });
    await m.app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/repasses/config",
      headers: m.eq,
      payload: { tecnicoId, percentual: 40 },
    });
    r = (await m.app.inject({ url: "/api/resolve/equipe/repasses", headers: m.eq })).json();
    expect(r.repasses[0]).toMatchObject({ valorCentavos: 8000, status: "pendente" });
    const pg = await m.app.inject({
      method: "POST",
      url: `/api/resolve/equipe/repasses/${protocolo}/pagar`,
      headers: m.eq,
      payload: { forma: "pix", referencia: "E2E-TESTE-1" },
    });
    expect(pg.statusCode).toBe(200);
    const lanc = (
      await m.app.inject({ url: "/api/admin/razao/lancamentos", headers: { authorization: "Bearer equipe" } })
    ).statusCode;
    expect(lanc).toBe(403); // equipe da Resolve sem permissão financeira não vê o razão
    const fin = (await m.app.inject({ url: "/api/resolve/equipe/financeiro?mes=2026-11", headers: m.eq })).json();
    expect(fin).toMatchObject({
      receitaCentavos: 20000,
      repassesCentavos: 8000,
      margemCentavos: 12000,
      ordensPagas: 1,
      ticketMedioCentavos: 20000,
    });
    expect(fin.porCategoria[0]).toMatchObject({ categoria: "Elétrica", receitaCentavos: 20000 });
  });

  it("almoxarifado: entrada, consumo na ordem, saldo, mínimo e curva ABC", async () => {
    const m = await montar();
    const { protocolo } = await ordemAgendada(m);
    const mat = (
      await m.app.inject({
        method: "PUT",
        url: "/api/resolve/equipe/materiais",
        headers: m.eq,
        payload: { codigo: "TOM-10A", nome: "Tomada 10A", custoCentavos: 900, estoqueMinimo: 5 },
      })
    ).json().material;
    await m.app.inject({
      method: "POST",
      url: `/api/resolve/equipe/materiais/${mat.id}/entrada`,
      headers: m.eq,
      payload: { quantidade: 6, documento: "NF 123" },
    });
    await m.app.inject({ method: "POST", url: `/api/resolve/tecnico/ordens/${protocolo}/a-caminho`, headers: m.tec });
    await m.app.inject({
      method: "POST",
      url: `/api/resolve/tecnico/ordens/${protocolo}/iniciar`,
      headers: m.tec,
      payload: {},
    });
    const c = await m.app.inject({
      method: "POST",
      url: `/api/resolve/tecnico/ordens/${protocolo}/materiais`,
      headers: m.tec,
      payload: { materialId: mat.id, quantidade: 2 },
    });
    expect(c.statusCode).toBe(200);
    const demais = await m.app.inject({
      method: "POST",
      url: `/api/resolve/tecnico/ordens/${protocolo}/materiais`,
      headers: m.tec,
      payload: { materialId: mat.id, quantidade: 50 },
    });
    expect(demais.statusCode).toBe(409);
    const abc = (await m.app.inject({ url: "/api/resolve/equipe/materiais/curva-abc", headers: m.eq })).json();
    expect(abc.itens[0]).toMatchObject({ nome: "Tomada 10A", quantidade: 2, valor: 1800, classe: "A" });
    expect(abc.abaixoDoMinimo[0]).toMatchObject({ saldo: 4, minimo: 5 });
  });

  it("plano preventivo gera a ordem da visita, avança a próxima e mostra a receita recorrente", async () => {
    const m = await montar();
    const p = await m.app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/planos",
      headers: m.eq,
      payload: {
        cliente: {
          nome: faker.person.fullName(),
          telefone: telefone(),
          endereco: faker.location.streetAddress(),
          bairro: "Jardim",
        },
        itens: [{ codigo: null, descricao: "Limpeza de ar-condicionado", quantidade: 2 }],
        periodicidadeMeses: 3,
        valorMensalCentavos: 9000,
        proximaVisita: "2026-11-22",
        consentimento: true,
      },
    });
    expect(p.statusCode).toBe(200);
    const g = (
      await m.app.inject({ method: "POST", url: "/api/resolve/equipe/planos/gerar-ordens", headers: m.eq, payload: {} })
    ).json();
    expect(g.ordens).toHaveLength(1);
    const lista = (await m.app.inject({ url: "/api/resolve/equipe/planos", headers: m.eq })).json();
    expect(lista).toMatchObject({ receitaRecorrenteMensalCentavos: 9000, ativos: 1 });
    expect(lista.planos[0].proximaVisita).toBe("2027-02-22");
    const de_novo = (
      await m.app.inject({ method: "POST", url: "/api/resolve/equipe/planos/gerar-ordens", headers: m.eq, payload: {} })
    ).json();
    expect(de_novo.ordens).toHaveLength(0);
  });

  it("roteiro do dia: ordena por percurso dentro da faixa e manda as sem local para o fim", async () => {
    const m = await montar();
    const a = await ordemAgendada(m);
    const fone = telefone();
    const b = (
      await m.app.inject({
        method: "POST",
        url: "/api/publico/resolve/ordens",
        payload: {
          site: "guimaraes",
          nome: faker.person.fullName(),
          telefone: fone,
          endereco: faker.location.streetAddress(),
          bairro: "Vila",
          servicos: [{ codigo: null, descricao: "Vazamento", quantidade: 1 }],
          consentimento: true,
        },
      })
    ).json();
    await m.app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${b.protocolo}/agendar`,
      headers: m.eq,
      payload: { data: "2026-11-19", faixa: "tarde", tecnicoId: a.tecnicoId },
    });
    await m.app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/config",
      headers: m.eq,
      payload: { base: { latitude: -14.6, longitude: -57.5, endereco: "Base" } },
    });
    await m.app.inject({
      method: "POST",
      url: `/api/resolve/equipe/ordens/${b.protocolo}/local`,
      headers: m.eq,
      payload: { latitude: -14.61, longitude: -57.51 },
    });
    const r = (
      await m.app.inject({ url: `/api/resolve/equipe/rota?data=2026-11-19&tecnicoId=${a.tecnicoId}`, headers: m.eq })
    ).json();
    expect(r.paradas.map((p: { protocolo: string }) => p.protocolo)).toEqual([b.protocolo, a.protocolo]);
    expect(r.paradas[1].localizacao).toBe("sem_local");
    expect(r.linkMapa).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1/);
    expect(r.observacao).toMatch(/sem localização/);
  });

  it("curva ABC classifica pelo início da faixa", () => {
    const c = classificarAbc([{ valor: 70 }, { valor: 20 }, { valor: 6 }, { valor: 4 }]);
    expect(c.map((x) => x.classe)).toEqual(["A", "B", "C", "C"]);
  });

  it("equipe consulta ordens do dia em /api/resolve/tecnico/ordens mesmo sem informar tecnicoId", async () => {
    const m = await montar();
    const a = await ordemAgendada(m);
    const res = await m.app.inject({
      url: "/api/resolve/tecnico/ordens?data=2026-11-19",
      headers: m.eq,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().ordens.map((o: { protocolo: string }) => o.protocolo)).toContain(a.protocolo);
  });
});
