import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosMemoria, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { type DadosItemCatalogo, type ItemCatalogoErp, novoItemCatalogo } from "./erp-catalogo-modelo.ts";
import { registrarErpCatalogo } from "./erp-catalogo-rotas.ts";
import { type ContextoCatalogo, ServicoCatalogoErp, TIPO_REGISTRO_CATALOGO } from "./erp-catalogo-servico.ts";

const TENANT_A = "00000000-0000-4000-8000-000000000001";
const TENANT_B = "00000000-0000-4000-8000-000000000002";
const EMPRESA_A = "00000000-0000-4000-8000-000000000011";
const EMPRESA_B = "00000000-0000-4000-8000-000000000012";
const EMPRESA_C = "00000000-0000-4000-8000-000000000013";

const siteA = { tenantId: TENANT_A, empresaId: EMPRESA_A, marca: { nome: "Empresa A" } };
const siteB = { tenantId: TENANT_A, empresaId: EMPRESA_B, marca: { nome: "Empresa B" } };
const siteC = { tenantId: TENANT_B, empresaId: EMPRESA_C, marca: { nome: "Empresa C" } };

function dados(
  nome = "Argamassa AC III",
  tipo: "produto" | "material" | "servico" = "produto",
  extras: Partial<DadosItemCatalogo> = {},
): DadosItemCatalogo {
  const base = novoItemCatalogo(tipo);
  return {
    ...base,
    nome,
    unidade: tipo === "servico" ? "HR" : "UN",
    ...extras,
    fiscal: { ...base.fiscal, ...(extras.fiscal ?? {}) },
  };
}

function fiscalCompleta(tipo: "produto" | "servico" = "produto") {
  return tipo === "produto"
    ? {
        ...novoItemCatalogo("produto").fiscal,
        descricaoFiscal: "Argamassa colante AC III",
        origem: "0",
        ncm: "32149000",
        cfopInterno: "5102",
        cfopInterestadual: "6102",
        unidadeTributavel: "UN",
        cstIcms: "00",
        cstIbsCbs: "000",
        classificacaoTributaria: "000001",
        revisadoContador: true,
      }
    : {
        ...novoItemCatalogo("servico").fiscal,
        descricaoFiscal: "Serviço de instalação",
        unidadeTributavel: "HR",
        codigoServicoLc116: "7.02",
        codigoTributacaoMunicipal: "702",
        codigoTributacaoNacional: "070201",
        nbs: "101010100",
        municipioIncidencia: "5107958",
        aliquotaIss: 2.5,
        cstIbsCbs: "000",
        classificacaoTributaria: "000001",
        revisadoContador: true,
      };
}

function sessao(permissoes: string[], tenantId = TENANT_A, site = "guimaraes"): Sessao {
  return {
    tenantId,
    usuarioId: "00000000-0000-4000-8000-000000000099",
    permissoes,
    site,
    expiraEm: Date.now() + 60_000,
    versaoUsuario: 1,
  };
}

function contexto(tenantId = TENANT_A, empresaId = EMPRESA_A, empresaNome = "Empresa A"): ContextoCatalogo {
  return { tenantId, empresaId, empresaNome, ator: "usuario-teste" };
}

const ler = ["fiscal.ler"];
const gravar = ["fiscal.ler", "erp.catalogo.gravar"];

const apps: FastifyInstance[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

async function criarApp(repo = new RegistrosMemoria(), autorizacao = sessao(gravar), siteAutenticado = siteA) {
  const app = Fastify();
  await registrarErpCatalogo(app, {
    repositorio: repo,
    sessao: async (cabecalho) => (cabecalho === "Bearer teste" ? autorizacao : null),
    resolverSite: async (chave) => {
      if (chave === "guimaraes") return siteA;
      if (chave === "outra") return siteB;
      if (chave === "tenant-b") return siteC;
      return chave === siteAutenticado.empresaId ? siteAutenticado : null;
    },
  });
  apps.push(app);
  return { app, repo };
}

async function criarViaApi(app: FastifyInstance, item = dados()) {
  const resposta = await app.inject({
    method: "POST",
    url: "/api/erp/loja/catalogo",
    headers: { authorization: "Bearer teste" },
    payload: { dados: item },
  });
  expect(resposta.statusCode, resposta.body).toBe(201);
  return resposta.json().item as ItemCatalogoErp;
}

describe("serviço do catálogo ERP", () => {
  it("aceita CST ICMS de dois dígitos com origem separada e MVA acima de 100%", async () => {
    const { app } = await criarApp();
    const item = dados("Mercadoria fiscal de teste");
    item.fiscal.origem = "0";
    item.fiscal.cstIcms = "00";
    item.fiscal.mvaSt = 137.42;
    const salvo = await criarViaApi(app, item);
    expect(salvo.fiscal).toMatchObject({ origem: "0", cstIcms: "00", mvaSt: 137.42 });
    for (const alteracao of [{ cstIcms: "000" }, { mvaSt: -1 }]) {
      const resposta = await app.inject({
        method: "POST",
        url: "/api/erp/loja/catalogo",
        headers: { authorization: "Bearer teste" },
        payload: { dados: { ...item, fiscal: { ...item.fiscal, ...alteracao } } },
      });
      expect(resposta.statusCode).toBe(400);
    }
  });

  it("persiste no repositório e sobrevive à reinicialização do serviço", async () => {
    const repo = new RegistrosMemoria();
    const primeiro = new ServicoCatalogoErp(repo);
    const salvo = await primeiro.criar(contexto(), dados("Item persistente"));
    const reiniciado = new ServicoCatalogoErp(repo);
    await expect(reiniciado.listar(contexto())).resolves.toHaveLength(1);
    await expect(reiniciado.obter(contexto(), salvo.id)).resolves.toMatchObject({
      id: salvo.id,
      nome: "Item persistente",
    });
  });

  it("persiste no schema construtora com PGlite e reverte gravação incompleta", async () => {
    const pg = new PGlite();
    try {
      await pg.exec(
        readFileSync(
          new URL("../../../packages/mod-construtora/migrations/0001_registros.sql", import.meta.url),
          "utf8",
        ),
      );
      const repo = new RegistrosPostgres(drizzle(pg) as unknown as Banco, "construtora");
      const primeiro = new ServicoCatalogoErp(repo);
      const salvo = await primeiro.criar(contexto(), dados("PGlite persistente"));
      const reiniciado = new ServicoCatalogoErp(new RegistrosPostgres(drizzle(pg) as unknown as Banco, "construtora"));
      await expect(reiniciado.listar(contexto())).resolves.toHaveLength(1);
      await expect(
        repo.transacao(TENANT_A, async (tx) => {
          await tx.salvar("erp_catalogo_item", "nao-deve-comitar", EMPRESA_A, { nome: "rollback" });
          throw new Error("rollback de teste");
        }),
      ).rejects.toThrow("rollback de teste");
      await expect(reiniciado.obter(contexto(), salvo.id)).resolves.toMatchObject({ nome: "PGlite persistente" });
      await expect(reiniciado.listar(contexto())).resolves.toHaveLength(1);
    } finally {
      await pg.close();
    }
  });

  it("isola tenant e empresa sem confiar no payload", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoCatalogoErp(repo);
    const salvo = await servico.criar(contexto(), dados("Somente A"));
    await expect(servico.listar(contexto(TENANT_A, EMPRESA_B, "Empresa B"))).resolves.toEqual([]);
    await expect(servico.obter(contexto(TENANT_A, EMPRESA_B, "Empresa B"), salvo.id)).rejects.toMatchObject({
      status: 404,
    });
    await expect(servico.listar(contexto(TENANT_B, EMPRESA_C, "Empresa C"))).resolves.toEqual([]);
  });

  it("aplica SKU case insensitive e conflito de versão na mesma transação", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoCatalogoErp(repo);
    const salvo = await servico.criar(contexto(), dados("Primeiro", "produto", { sku: "ABC-01" }));
    await expect(servico.criar(contexto(), dados("Duplicado", "produto", { sku: "abc-01" }))).rejects.toMatchObject({
      status: 409,
    });
    await expect(
      servico.atualizar(contexto(), salvo.id, dados("Editado", "produto", { sku: "ABC-01" }), 99),
    ).rejects.toMatchObject({
      status: 409,
    });
    const atualizado = await servico.atualizar(contexto(), salvo.id, dados("Editado", "produto", { sku: "ABC-01" }), 1);
    expect(atualizado.versao).toBe(2);
  });

  it("faz soft delete preservando item e auditoria", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoCatalogoErp(repo);
    const salvo = await servico.criar(contexto(), dados("Excluir"));
    await servico.excluir(contexto(), salvo.id, salvo.versao);
    await expect(servico.listar(contexto())).resolves.toEqual([]);
    await expect(servico.obter(contexto(), salvo.id)).rejects.toMatchObject({ status: 404 });
    await expect(servico.obter(contexto(), salvo.id, true)).resolves.toMatchObject({
      excluidoEm: expect.any(String),
      status: "inativo",
    });
    const auditorias = await repo.transacao(TENANT_A, (tx) =>
      tx.listar<{ acao: string; exclusaoLogica?: boolean }>("auditoria", EMPRESA_A),
    );
    expect(auditorias.at(-1)).toMatchObject({ acao: "erp.catalogo.excluido", exclusaoLogica: true });
  });

  it("rejeita exclusão quando há saldo de estoque positivo ou negativo em aberto", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoCatalogoErp(repo);
    const itemPositivo = await servico.criar(contexto(), dados("Com estoque positivo"));
    await repo.transacao(TENANT_A, async (tx) => {
      await tx.salvar(TIPO_REGISTRO_CATALOGO, itemPositivo.id, EMPRESA_A, {
        ...itemPositivo,
        estoqueAtual: 10,
      });
    });
    await expect(servico.excluir(contexto(), itemPositivo.id, itemPositivo.versao)).rejects.toMatchObject({
      status: 409,
      codigo: "saldo_estoque",
    });

    const itemNegativo = await servico.criar(contexto(), dados("Com estoque negativo"));
    await repo.transacao(TENANT_A, async (tx) => {
      await tx.salvar(TIPO_REGISTRO_CATALOGO, itemNegativo.id, EMPRESA_A, {
        ...itemNegativo,
        estoqueAtual: -3,
      });
    });
    await expect(servico.excluir(contexto(), itemNegativo.id, itemNegativo.versao)).rejects.toMatchObject({
      status: 409,
      codigo: "saldo_estoque",
    });
  });

  it("duplica sem salvar, limpa SKU/GTIN/publicação e reduz status para rascunho", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoCatalogoErp(repo);
    const origem = await servico.criar(
      contexto(),
      dados("Com GTIN", "produto", {
        sku: "SKU-ORIGEM",
        codigoBarras: "7891234567895",
        publicarLoja: true,
        disponivelPdv: true,
        status: "ativo",
        fiscal: { ...novoItemCatalogo("produto").fiscal, gtinTributavel: "7891234567895", revisadoContador: true },
      }),
    );
    const draft = await servico.duplicar(contexto(), origem.id);
    expect(draft).toMatchObject({
      sku: "",
      codigoBarras: "",
      publicarLoja: false,
      disponivelPdv: false,
      status: "rascunho",
      duplicadoDe: origem.id,
    });
    expect(draft.fiscal.gtinTributavel).toBe("");
    await expect(servico.listar(contexto())).resolves.toHaveLength(1);
  });
});

describe("rotas do catálogo ERP", () => {
  it("exige sessão e autorização de leitura/escrita sem liberar financeiro/consulta", async () => {
    const { app } = await criarApp(new RegistrosMemoria(), sessao([]));
    expect((await app.inject({ url: "/api/erp/loja/catalogo" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/erp/loja/catalogo", headers: { authorization: "Bearer teste" } })).statusCode,
    ).toBe(403);

    const leitura = await criarApp(new RegistrosMemoria(), sessao(ler));
    expect(
      (
        await leitura.app.inject({
          method: "POST",
          url: "/api/erp/loja/catalogo",
          headers: { authorization: "Bearer teste" },
          payload: { dados: dados() },
        })
      ).statusCode,
    ).toBe(403);

    const financeiro = await criarApp(new RegistrosMemoria(), sessao(["fiscal.ler"]));
    expect(
      (
        await financeiro.app.inject({
          method: "POST",
          url: "/api/erp/loja/catalogo",
          headers: { authorization: "Bearer teste" },
          payload: { dados: dados() },
        })
      ).statusCode,
    ).toBe(403);

    const somenteGravacao = await criarApp(new RegistrosMemoria(), sessao(["erp.catalogo.gravar"]));
    expect(
      (
        await somenteGravacao.app.inject({
          method: "POST",
          url: "/api/erp/loja/catalogo",
          headers: { authorization: "Bearer teste" },
          payload: { dados: dados("Gravação autorizada") },
        })
      ).statusCode,
    ).toBe(201);
  });

  it("expõe contexto real e rejeita seleção de empresa não autorizada", async () => {
    const { app } = await criarApp();
    const ok = await app.inject({
      url: "/api/erp/loja/catalogo?empresa=resolve",
      headers: { authorization: "Bearer teste" },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ empresaId: EMPRESA_A, empresaNome: "Empresa A", modo: "memoria" });

    const aliasTodas = await app.inject({
      url: "/api/erp/loja/catalogo?empresa=todas",
      headers: { authorization: "Bearer teste" },
    });
    expect(aliasTodas.statusCode).toBe(200);
    const gravacaoTodas = await app.inject({
      method: "POST",
      url: "/api/erp/loja/catalogo?empresa=todas",
      headers: { authorization: "Bearer teste" },
      payload: { dados: dados() },
    });
    expect(gravacaoTodas.statusCode).toBe(400);

    const outro = await app.inject({
      url: "/api/erp/loja/catalogo?empresa=outra",
      headers: { authorization: "Bearer teste" },
    });
    expect(outro.statusCode).toBe(403);
  });

  it("executa CRUD com PUT/DELETE otimistas e não aceita estoque inicial", async () => {
    const { app } = await criarApp();
    const criado = await criarViaApi(app, dados("CRUD", "produto", { sku: "CRUD-1", status: "ativo" }));
    expect(criado.estoqueAtual).toBe(0);

    const atualizadoDados = dados("CRUD atualizado", "produto", { sku: "CRUD-1", status: "ativo" });
    const atualizado = await app.inject({
      method: "PUT",
      url: `/api/erp/loja/catalogo/${criado.id}`,
      headers: { authorization: "Bearer teste" },
      payload: { dados: atualizadoDados, versao: criado.versao },
    });
    expect(atualizado.statusCode).toBe(200);
    expect(atualizado.json().item).toMatchObject({ nome: "CRUD atualizado", versao: 2, estoqueAtual: 0 });

    const conflito = await app.inject({
      method: "PUT",
      url: `/api/erp/loja/catalogo/${criado.id}`,
      headers: { authorization: "Bearer teste" },
      payload: { dados: atualizadoDados, versao: criado.versao },
    });
    expect(conflito.statusCode).toBe(409);

    const excluido = await app.inject({
      method: "DELETE",
      url: `/api/erp/loja/catalogo/${criado.id}`,
      headers: { authorization: "Bearer teste" },
      payload: { versao: 2 },
    });
    expect(excluido.statusCode).toBe(200);
    expect(excluido.json()).toEqual({ ok: true });
  });

  it("valida formatos fiscais, URLs, GTIN e números não finitos", async () => {
    const { app } = await criarApp();
    const base = dados();
    for (const alteracao of [
      { fiscal: { ...base.fiscal, cfopInterno: "51" } },
      { codigoBarras: "7891234567894" },
      { imagemUrl: "javascript:alert(1)" },
      { preco: -1 },
      { preco: Number.NaN },
      { fiscal: { ...base.fiscal, cstIbsCbs: "00" } },
      { tipo: "servico", controlarEstoque: false, fiscal: { ...base.fiscal, documento: "nfse", ncm: "32149000" } },
    ]) {
      const r = await app.inject({
        method: "POST",
        url: "/api/erp/loja/catalogo",
        headers: { authorization: "Bearer teste" },
        payload: { dados: { ...base, ...alteracao } },
      });
      expect(r.statusCode, r.body).toBe(400);
    }
  });

  it("retorna 422 para fiscal incompleto e não declara autorização de emissão", async () => {
    const { app } = await criarApp();
    const criado = await criarViaApi(app, dados("Pendente", "produto"));
    const r = await app.inject({
      url: `/api/erp/loja/catalogo/${criado.id}/fiscal`,
      headers: { authorization: "Bearer teste" },
    });
    expect(r.statusCode).toBe(422);
    expect(r.json()).toMatchObject({
      codigo: "pendencias_fiscais",
      fiscal: expect.any(Object),
      readiness: { cadastroParametrizado: false, emissaoAutorizada: false, autorizacaoSefaz: false },
    });
  });

  it("duplica por endpoint e o POST subsequente salva somente quando solicitado", async () => {
    const { app } = await criarApp();
    const origem = await criarViaApi(app, dados("Origem", "produto", { sku: "ORIGEM" }));
    const duplicado = await app.inject({
      method: "POST",
      url: `/api/erp/loja/catalogo/${origem.id}/duplicar`,
      headers: { authorization: "Bearer teste" },
    });
    expect(duplicado.statusCode).toBe(200);
    expect(duplicado.json().item).toMatchObject({ sku: "", duplicadoDe: origem.id, status: "rascunho" });

    const listaAntes = await app.inject({ url: "/api/erp/loja/catalogo", headers: { authorization: "Bearer teste" } });
    expect(listaAntes.json().itens).toHaveLength(1);
    const salvo = await criarViaApi(app, dados("Cópia salva", "produto", { sku: "COPIA" }));
    expect(salvo).toHaveProperty("id");
  });

  it("PDV inclui somente produto/material ativos e mantém pendências para exibição interna", async () => {
    const { app } = await criarApp();
    await criarViaApi(app, dados("Produto PDV", "produto", { disponivelPdv: true, status: "ativo" }));
    await criarViaApi(
      app,
      dados("Serviço fora do PDV", "servico", { controlarEstoque: false, disponivelPdv: false, status: "ativo" }),
    );
    const r = await app.inject({ url: "/api/erp/loja/catalogo/pdv", headers: { authorization: "Bearer teste" } });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({
      empresaId: EMPRESA_A,
      itens: [{ nome: "Produto PDV", pendenciasFiscais: expect.any(Array) }],
    });
  });

  it("publica apenas itens ativos marcados e nunca fiscal/custo/tenant", async () => {
    const { app } = await criarApp();
    const publico = dados("Produto público", "produto", {
      status: "ativo",
      publicarLoja: true,
      custo: 999,
      fiscal: fiscalCompleta("produto"),
    });
    await criarViaApi(app, publico);
    await criarViaApi(app, dados("Rascunho privado", "produto", { publicarLoja: false }));
    const r = await app.inject({ url: "/api/loja-resolve/catalogo?site=guimaraes" });
    expect(r.statusCode).toBe(200);
    expect(r.json().itens).toHaveLength(1);
    expect(r.json().itens[0]).toEqual(expect.objectContaining({ nome: "Produto público", preco: 0, tipo: "produto" }));
    expect(JSON.stringify(r.json())).not.toContain("fiscal");
    expect(JSON.stringify(r.json())).not.toContain("tenantId");
    expect(JSON.stringify(r.json())).not.toContain("custo");
  });

  it("audita criação, atualização e exclusão no mesmo repositório", async () => {
    const repo = new RegistrosMemoria();
    const { app } = await criarApp(repo);
    const criado = await criarViaApi(app, dados("Auditar"));
    await app.inject({
      method: "PUT",
      url: `/api/erp/loja/catalogo/${criado.id}`,
      headers: { authorization: "Bearer teste" },
      payload: { dados: dados("Auditar 2"), versao: 1 },
    });
    await app.inject({
      method: "DELETE",
      url: `/api/erp/loja/catalogo/${criado.id}`,
      headers: { authorization: "Bearer teste" },
      payload: { versao: 2 },
    });
    const auditorias = await repo.transacao(TENANT_A, (tx) =>
      tx.listar<{ acao: string; versaoNova?: number }>("auditoria", EMPRESA_A),
    );
    expect(auditorias.map((a) => a.acao)).toEqual([
      "erp.catalogo.criado",
      "erp.catalogo.atualizado",
      "erp.catalogo.excluido",
    ]);
    expect(auditorias.map((a) => a.versaoNova)).toEqual([1, 2, 3]);
  });
});
