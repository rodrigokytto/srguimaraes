import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosMemoria, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { type DadosCupomLoja, type DadosFreteLoja, novoCupomLoja, novoFreteLoja } from "./erp-loja-operacao-modelo.ts";
import { registrarErpLojaOperacao } from "./erp-loja-operacao-rotas.ts";
import { type ContextoOperacaoLoja, ServicoErpLojaOperacao } from "./erp-loja-operacao-servico.ts";

const TENANT_A = "00000000-0000-4000-8000-000000000001";
const TENANT_B = "00000000-0000-4000-8000-000000000002";
const EMPRESA_A = "00000000-0000-4000-8000-000000000011";
const EMPRESA_B = "00000000-0000-4000-8000-000000000012";
const EMPRESA_C = "00000000-0000-4000-8000-000000000013";
const siteA = { tenantId: TENANT_A, empresaId: EMPRESA_A, marca: { nome: "Empresa A" } };
const siteB = { tenantId: TENANT_A, empresaId: EMPRESA_B, marca: { nome: "Empresa B" } };
const siteC = { tenantId: TENANT_B, empresaId: EMPRESA_C, marca: { nome: "Empresa C" } };
const agora = () => new Date("2026-11-18T12:00:00.000Z");

function contexto(tenantId = TENANT_A, empresaId = EMPRESA_A, empresaNome = "Empresa A"): ContextoOperacaoLoja {
  return { tenantId, empresaId, empresaNome, ator: "00000000-0000-4000-8000-000000000099" };
}
function cupom(overrides: Partial<DadosCupomLoja> = {}): DadosCupomLoja {
  const base = novoCupomLoja();
  return {
    ...base,
    codigo: "PROMO10",
    titulo: "Promoção de teste",
    descricao: "",
    status: "ativo",
    regras: {
      ...base.regras,
      dataInicioIso: "2026-11-01T00:00:00.000Z",
      dataFimIso: "2026-12-01T00:00:00.000Z",
      ...overrides.regras,
    },
    canaisDivulgacao: ["loja_resolve"],
    ...overrides,
  };
}
function frete(overrides: Partial<DadosFreteLoja> = {}): DadosFreteLoja {
  const base = novoFreteLoja();
  return {
    ...base,
    codigo: "FRETE-CENTRO",
    nome: "Entrega centro",
    status: "ativo",
    bairros: ["Centro"],
    descricaoCobertura: "Centro conferido",
    coberturaConferida: true,
    tipoCalculo: "fixo",
    valorFixoCentavos: 1_000,
    inicioVigencia: "2026-11-01T00:00:00.000Z",
    fimVigencia: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}
function sessao(permissoes: string[], tenantId = TENANT_A, site = "guimaraes"): Sessao {
  return { tenantId, usuarioId: contexto().ator, permissoes, site, expiraEm: Date.now() + 60_000, versaoUsuario: 1 };
}

const apps: FastifyInstance[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

async function criarApp(repo = new RegistrosMemoria(), autorizacao = sessao(["fiscal.ler", "erp.catalogo.gravar"])) {
  const app = Fastify();
  await registrarErpLojaOperacao(app, {
    repositorio: repo,
    agora,
    sessao: async (cabecalho) => (cabecalho === "Bearer teste" ? autorizacao : null),
    resolverSite: async (chave) => {
      if (chave === "guimaraes") return siteA;
      if (chave === "guimaraes.kytto.com.br") return siteA;
      if (chave === "outra") return siteB;
      if (chave === "tenant-b") return siteC;
      if (chave === EMPRESA_A) return siteA;
      return null;
    },
  });
  apps.push(app);
  return { app, repo };
}

async function criarCupom(servico: ServicoErpLojaOperacao, dados = cupom()) {
  return servico.criarCupom(contexto(), dados);
}
async function criarFrete(servico: ServicoErpLojaOperacao, dados = frete()) {
  return servico.criarFrete(contexto(), dados);
}

describe("serviço ERP de operação da loja", () => {
  it("isola tenant e empresa usando o contexto da transação", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    const salvo = await criarCupom(servico);
    expect(await servico.listarCupons(contexto(TENANT_A, EMPRESA_B, "Empresa B"))).toEqual([]);
    await expect(servico.obterCupom(contexto(TENANT_A, EMPRESA_B, "Empresa B"), salvo.id)).rejects.toMatchObject({
      status: 404,
    });
    expect(await servico.listarCupons(contexto(TENANT_B, EMPRESA_C, "Empresa C"))).toEqual([]);
  });

  it("faz CRUD otimista, soft delete e auditoria sem perder o registro", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoErpLojaOperacao(repo, agora);
    const salvo = await criarCupom(servico);
    await expect(servico.atualizarCupom(contexto(), salvo.id, cupom({ titulo: "Editado" }), 99)).rejects.toMatchObject({
      status: 409,
    });
    const atualizado = await servico.atualizarCupom(contexto(), salvo.id, cupom({ titulo: "Editado" }), 1);
    expect(atualizado).toMatchObject({ titulo: "Editado", versao: 2, usosAtuais: 0, totalEconomizadoCentavos: 0 });
    await servico.excluirCupom(contexto(), salvo.id, atualizado.versao);
    expect(await servico.listarCupons(contexto())).toEqual([]);
    await expect(servico.obterCupom(contexto(), salvo.id)).rejects.toMatchObject({ status: 404 });
    await expect(servico.obterCupom(contexto(), salvo.id, true)).resolves.toMatchObject({
      excluidoEmIso: expect.any(String),
      status: "pausado",
      versao: 3,
    });
    const auditorias = await repo.transacao(TENANT_A, (tx) =>
      tx.listar<{ acao: string; versaoNova: number }>("auditoria", EMPRESA_A),
    );
    expect(auditorias.map((registro) => registro.acao)).toEqual([
      "erp.loja.cupom.criado",
      "erp.loja.cupom.atualizado",
      "erp.loja.cupom.excluido",
    ]);
    expect(auditorias.map((registro) => registro.versaoNova)).toEqual([1, 2, 3]);
  });

  it("mantém unicidade de código normalizado e duplica como rascunho sem gravar", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    const origem = await criarCupom(servico, cupom({ codigo: "Oferta-Única" }));
    await expect(criarCupom(servico, cupom({ codigo: " oferta-única " }))).rejects.toMatchObject({ status: 409 });
    const draft = await servico.duplicarCupom(contexto(), origem.id);
    expect(draft).toMatchObject({ codigo: "", status: "rascunho", duplicadoDe: origem.id });
    expect(await servico.listarCupons(contexto())).toHaveLength(1);
    await expect(
      servico.criarCupom(contexto(), cupom({ codigo: "NOVA-COPIA", status: "ativo" }), origem.id),
    ).resolves.toMatchObject({ status: "rascunho", duplicadoDe: origem.id });
  });

  it("rejeita números não finitos, datas invertidas e valor fixo zero", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    await expect(criarCupom(servico, cupom({ valorDesconto: Number.NaN }))).rejects.toThrow();
    await expect(criarCupom(servico, cupom({ tipoDesconto: "valor_fixo", valorDesconto: 0 }))).rejects.toThrow(
      /positivo/,
    );
    await expect(
      criarCupom(
        servico,
        cupom({
          regras: {
            ...cupom().regras,
            dataInicioIso: "2026-12-02T00:00:00.000Z",
            dataFimIso: "2026-12-01T00:00:00.000Z",
          },
        }),
      ),
    ).rejects.toThrow(/início/);
    await expect(criarFrete(servico, frete({ distanciaMinKm: Number.POSITIVE_INFINITY }))).rejects.toThrow();
    await expect(criarFrete(servico, frete({ distanciaMinKm: 10, distanciaMaxKm: 2 }))).rejects.toThrow(/Distância/);
    await expect(criarFrete(servico, frete({ tipoCalculo: "fixo", valorFixoCentavos: null }))).rejects.toThrow(
      /Tarifa fixa/,
    );
  });

  it("persiste no schema construtora, sobrevive ao restart e reverte transação incompleta", async () => {
    const pg = new PGlite();
    try {
      await pg.exec(
        readFileSync(
          new URL("../../../packages/mod-construtora/migrations/0001_registros.sql", import.meta.url),
          "utf8",
        ),
      );
      const repo = new RegistrosPostgres(drizzle(pg) as unknown as Banco, "construtora");
      const salvo = await criarCupom(new ServicoErpLojaOperacao(repo, agora), cupom({ codigo: "PGLITE" }));
      const reiniciado = new ServicoErpLojaOperacao(
        new RegistrosPostgres(drizzle(pg) as unknown as Banco, "construtora"),
        agora,
      );
      await expect(reiniciado.listarCupons(contexto())).resolves.toHaveLength(1);
      await expect(
        repo.transacao(TENANT_A, async (tx) => {
          await tx.salvar("erp_loja_cupom", "nao-comita", EMPRESA_A, { codigo: "rollback" });
          throw new Error("rollback de teste");
        }),
      ).rejects.toThrow("rollback de teste");
      await expect(reiniciado.obterCupom(contexto(), salvo.id)).resolves.toMatchObject({ codigo: "PGLITE" });
      await expect(reiniciado.listarCupons(contexto())).resolves.toHaveLength(1);
    } finally {
      await pg.close();
    }
  });

  it("simula porcentagem, fixo, frete grátis e não grava usos ou métricas", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoErpLojaOperacao(repo, agora);
    await criarCupom(servico, cupom({ codigo: "PCT", valorDesconto: 10 }));
    await criarCupom(servico, cupom({ codigo: "FIXO", tipoDesconto: "valor_fixo", valorDesconto: 500 }));
    await criarCupom(servico, cupom({ codigo: "FRETEGRATIS", tipoDesconto: "frete_gratis", valorDesconto: 0 }));
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, { codigo: "pct", valorPedidoCentavos: 10_000, freteCentavos: 1_000 }),
    ).resolves.toMatchObject({ valido: true, valorDescontoCentavos: 1_000, valorFinalCentavos: 10_000 });
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, { codigo: "FIXO", valorPedidoCentavos: 10_000, freteCentavos: 1_000 }),
    ).resolves.toMatchObject({ valido: true, valorDescontoCentavos: 500, valorFinalCentavos: 10_500 });
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, {
        codigo: "FRETEGRATIS",
        valorPedidoCentavos: 10_000,
        freteCentavos: 1_000,
      }),
    ).resolves.toMatchObject({
      valido: true,
      valorDescontoCentavos: 0,
      descontoFreteCentavos: 1_000,
      valorFinalCentavos: 10_000,
    });
    const salvo = await servico.obterCupom(contexto(), (await servico.listarCupons(contexto())).at(-1)!.id);
    expect(salvo).toMatchObject({ usosAtuais: 0, totalEconomizadoCentavos: 0, totalVendasGeradasCentavos: 0 });
  });

  it("recusa primeira compra e limite por CPF sem fabricar identidade", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    await criarCupom(servico, cupom({ codigo: "PRIMEIRA", regras: { ...cupom().regras, apenasPrimeiraCompra: true } }));
    await criarCupom(servico, cupom({ codigo: "CPF", regras: { ...cupom().regras, limitePorCpf: 1 } }));
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, { codigo: "PRIMEIRA", valorPedidoCentavos: 1_000, freteCentavos: 0 }),
    ).resolves.toMatchObject({ valido: false, motivoRecusa: expect.stringContaining("primeira compra") });
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, { codigo: "CPF", valorPedidoCentavos: 1_000, freteCentavos: 0 }),
    ).resolves.toMatchObject({ valido: false, motivoRecusa: expect.stringContaining("CPF") });
  });

  it("exige igualdade exata em bairro e categoria, sem substring", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    await criarCupom(
      servico,
      cupom({
        codigo: "RESTRITO",
        valorDesconto: 10,
        regras: { ...cupom().regras, bairrosPermitidos: ["Centro"], categoriasPermitidas: ["tintas"] },
      }),
    );
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, {
        codigo: "RESTRITO",
        valorPedidoCentavos: 1_000,
        freteCentavos: 0,
        bairro: "Centro Novo",
        categorias: ["tintas acrílicas"],
      }),
    ).resolves.toMatchObject({ valido: false });
    for (const categorias of [undefined, [], ["ferramentas"]]) {
      await expect(
        servico.simularCupom(TENANT_A, EMPRESA_A, {
          codigo: "RESTRITO",
          valorPedidoCentavos: 1_000,
          freteCentavos: 0,
          bairro: "Centro",
          ...(categorias === undefined ? {} : { categorias }),
        }),
      ).resolves.toMatchObject({ valido: false });
    }
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, {
        codigo: "RESTRITO",
        valorPedidoCentavos: 1_000,
        freteCentavos: 0,
        bairro: "Centro",
        categorias: ["tintas", "ferramentas"],
      }),
    ).resolves.toMatchObject({ valido: true, valorDescontoCentavos: 100 });
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, {
        codigo: "RESTRITO",
        valorPedidoCentavos: 1_000,
        freteCentavos: 0,
        bairro: " centro ",
        categorias: [" TINTAS "],
      }),
    ).resolves.toMatchObject({ valido: true });
    await expect(
      servico.simularCupom(TENANT_A, EMPRESA_A, {
        codigo: "RESTRITO",
        valorPedidoCentavos: 1_000,
        freteCentavos: 0,
        bairro: "Centro",
        categorias: [" TINTAS ", "tintas"],
      }),
    ).resolves.toMatchObject({ valido: true });
  });

  it("calcula frete fixo e por quilômetro sem inferir distância, inclusive peso nulo", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    const fixo = await criarFrete(servico, frete({ codigo: "FIXO", pesoMaxKg: null }));
    const porKm = await criarFrete(
      servico,
      frete({
        codigo: "KM",
        tipoCalculo: "por_km",
        valorFixoCentavos: null,
        valorKmCentavos: 100,
        distanciaMinKm: 2,
        distanciaMaxKm: 10,
        kmInclusos: 1,
      }),
    );
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: fixo.id,
        bairro: "centro",
        modalidade: "entrega_material",
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: true, valorFreteCentavos: 1_000 });
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: porKm.id,
        bairro: "centro",
        modalidade: "entrega_material",
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: false, motivo: expect.stringContaining("Distância") });
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: porKm.id,
        bairro: "centro",
        modalidade: "entrega_material",
        distanciaKm: 5,
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: true, valorFreteCentavos: 400 });
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: porKm.id,
        bairro: "centro novo",
        modalidade: "entrega_material",
        distanciaKm: 5,
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: false, motivo: expect.stringContaining("cobertura") });
  });

  it("confere localidades de distrito separadamente e não expõe campos operacionais", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    const distrito = await criarFrete(
      servico,
      frete({ codigo: "DISTRITO", bairros: [], localidades: ["Progresso"], diasAtendimento: [1, 2, 3] }),
    );
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: distrito.id,
        localidade: "Progresso",
        modalidade: "entrega_material",
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: true, valorFreteCentavos: 1_000 });
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: distrito.id,
        bairro: "Progresso",
        modalidade: "entrega_material",
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: false, motivo: expect.stringContaining("Localidade") });
    const publico = await servico.listarFretesPublicos(TENANT_A, EMPRESA_A);
    expect(publico[0]).toEqual(
      expect.objectContaining({
        id: distrito.id,
        versao: 1,
        nome: distrito.nome,
        codigo: distrito.codigo,
        regiao: distrito.regiao,
        bairros: [],
        localidades: ["Progresso"],
        faixasCep: [],
        modalidade: distrito.modalidade,
        prioridade: distrito.prioridade,
      }),
    );
    expect(publico[0]).not.toHaveProperty("tipoCalculo");
  });

  it("aceita qualquer cobertura explícita alternativa e não trata endereço ausente como curinga", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    const alternativas = await criarFrete(
      servico,
      frete({
        codigo: "ALTERNATIVAS",
        bairros: ["Centro"],
        localidades: ["Progresso"],
        faixasCep: [{ inicio: "78000000", fim: "78000099" }],
      }),
    );
    for (const endereco of [{ bairro: "Centro" }, { localidade: "Progresso" }, { cep: "78000050" }]) {
      await expect(
        servico.simularFrete(TENANT_A, EMPRESA_A, {
          freteId: alternativas.id,
          ...endereco,
          modalidade: "entrega_material",
          valorPedidoCentavos: 2_000,
        }),
      ).resolves.toMatchObject({ disponivel: true });
    }
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: alternativas.id,
        bairro: "Centro Novo",
        localidade: "Outro distrito",
        cep: "78100000",
        modalidade: "entrega_material",
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: false, motivo: expect.stringContaining("cobertura") });
    await expect(
      servico.simularFrete(TENANT_A, EMPRESA_A, {
        freteId: alternativas.id,
        modalidade: "entrega_material",
        valorPedidoCentavos: 2_000,
      }),
    ).resolves.toMatchObject({ disponivel: false, motivo: expect.stringContaining("cobertura") });
  });

  it("duplica frete sempre como rascunho e sem cobertura conferida", async () => {
    const servico = new ServicoErpLojaOperacao(new RegistrosMemoria(), agora);
    const origem = await criarFrete(servico);
    expect(await servico.duplicarFrete(contexto(), origem.id)).toMatchObject({
      status: "rascunho",
      coberturaConferida: false,
      duplicadoDe: origem.id,
    });
    await expect(
      servico.criarFrete(
        contexto(),
        frete({ codigo: "COPIA-FRETE", status: "ativo", coberturaConferida: true }),
        origem.id,
      ),
    ).resolves.toMatchObject({ status: "rascunho", coberturaConferida: false, duplicadoDe: origem.id });
  });

  it("mantém sob consulta indisponível e não expõe dados internos no público", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoErpLojaOperacao(repo, agora);
    const sobConsulta = await criarFrete(
      servico,
      frete({ codigo: "CONSULTA", tipoCalculo: "sob_consulta", valorFixoCentavos: null, status: "ativo" }),
    );
    const resultado = await servico.simularFrete(TENANT_A, EMPRESA_A, {
      freteId: sobConsulta.id,
      bairro: "centro",
      modalidade: "entrega_material",
      valorPedidoCentavos: 2_000,
    });
    expect(resultado).toMatchObject({ disponivel: false, valorFreteCentavos: null, simulacao: true });
    const publico = await servico.listarFretesPublicos(TENANT_A, EMPRESA_A);
    expect(publico[0]).not.toHaveProperty("tenantId");
    expect(publico[0]).not.toHaveProperty("excluidoEmIso");
    expect(JSON.stringify(publico)).not.toContain("auditoria");
  });
});

describe("rotas ERP e loja pública", () => {
  it("exige leitura/escrita, resolve somente a empresa autenticada e bloqueia consolidado", async () => {
    const semAcesso = await criarApp(new RegistrosMemoria(), sessao([]));
    expect((await semAcesso.app.inject({ url: "/api/erp/loja/cupons" })).statusCode).toBe(401);
    expect(
      (await semAcesso.app.inject({ url: "/api/erp/loja/cupons", headers: { authorization: "Bearer teste" } }))
        .statusCode,
    ).toBe(403);
    const leitura = await criarApp(new RegistrosMemoria(), sessao(["construtora.ler"]));
    expect(
      (
        await leitura.app.inject({
          method: "POST",
          url: "/api/erp/loja/cupons",
          headers: { authorization: "Bearer teste" },
          payload: { dados: cupom() },
        })
      ).statusCode,
    ).toBe(403);
    const app = await criarApp();
    const resolve = await app.app.inject({
      url: "/api/erp/loja/cupons?empresa=resolve",
      headers: { authorization: "Bearer teste" },
    });
    expect(resolve.statusCode).toBe(200);
    expect(resolve.json()).toMatchObject({ empresaId: EMPRESA_A, empresaNome: "Empresa A" });
    const host = await app.app.inject({
      url: "/api/erp/loja/cupons?empresa=guimaraes.kytto.com.br",
      headers: { authorization: "Bearer teste" },
    });
    expect(host.statusCode).toBe(200);
    expect(host.json()).toMatchObject({ empresaId: EMPRESA_A, empresaNome: "Empresa A" });
    expect(
      (await app.app.inject({ url: "/api/erp/loja/cupons?empresa=todas", headers: { authorization: "Bearer teste" } }))
        .statusCode,
    ).toBe(400);
    expect(
      (
        await app.app.inject({
          url: `/api/erp/loja/cupons?empresaId=${EMPRESA_A}`,
          headers: { authorization: "Bearer teste" },
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await app.app.inject({
          method: "POST",
          url: "/api/erp/loja/cupons",
          headers: { authorization: "Bearer teste" },
          payload: { dados: cupom({ codigo: "SEM-EMPRESA" }) },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await app.app.inject({
          method: "POST",
          url: "/api/erp/loja/cupons?empresa=todas",
          headers: { authorization: "Bearer teste" },
          payload: { dados: cupom() },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await app.app.inject({ url: "/api/erp/loja/cupons?empresa=outra", headers: { authorization: "Bearer teste" } }))
        .statusCode,
    ).toBe(403);
    for (const seletor of ["estralo", "imobiliaria", "construtora"]) {
      expect(
        (
          await app.app.inject({
            url: `/api/erp/loja/cupons?empresa=${seletor}`,
            headers: { authorization: "Bearer teste" },
          })
        ).statusCode,
      ).toBe(403);
    }
    const outra = await criarApp(new RegistrosMemoria(), sessao(["fiscal.ler"], TENANT_A, "outra"));
    expect(
      (
        await outra.app.inject({
          url: "/api/erp/loja/cupons?empresa=resolve",
          headers: { authorization: "Bearer teste" },
        })
      ).statusCode,
    ).toBe(403);
  });

  it("executa endpoints públicos sem tenant, auditoria ou consumo", async () => {
    const { app } = await criarApp();
    const criado = await app.inject({
      method: "POST",
      url: `/api/erp/loja/cupons?empresa=${EMPRESA_A}`,
      headers: { authorization: "Bearer teste" },
      payload: { dados: cupom({ codigo: "PUBLICO" }) },
    });
    expect(criado.statusCode).toBe(201);
    const simulacao = await app.inject({
      method: "POST",
      url: "/api/loja-resolve/cupons/simular?site=guimaraes",
      payload: { codigo: "publico", valorPedidoCentavos: 1_000, freteCentavos: 100 },
    });
    expect(simulacao.statusCode).toBe(200);
    expect(simulacao.json()).toMatchObject({ valido: true, simulacao: true, cupom: { id: criado.json().cupom.id } });
    expect(JSON.stringify(simulacao.json())).not.toContain("tenantId");
    expect(JSON.stringify(simulacao.json())).not.toContain("totalEconomizadoCentavos");
    expect((await app.inject({ url: "/api/loja-resolve/fretes?site=guimaraes" })).statusCode).toBe(200);
  });
});
