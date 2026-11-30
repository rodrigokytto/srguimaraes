import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { criarModuloOtica, ReceitasMemoria } from "@plataforma/mod-otica";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarOticaAvancadaRotas } from "./otica-avancada-rotas.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const BALCAO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os", "otica.receita.ler", "otica.receita.gravar"];
const FOTO = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2045, 7)]).toString("base64");

/** Sessões de teste: o cabeçalho "Bearer <tenant>:<perm1,perm2>" vira uma sessão daquele tenant. */
const sessao = async (req: { headers: { authorization?: string } }): Promise<Sessao | null> => {
  const t = req.headers.authorization?.replace(/^Bearer /, "");
  if (!t) return null;
  const [tenantId, permissoes = ""] = t.split(":");
  return { tenantId: tenantId!, usuarioId: "usuario-teste", permissoes: permissoes.split(","), site: "x", expiraEm: 0 };
};
const auth = (tenant: string, perms: string[]) => ({ authorization: `Bearer ${tenant}:${perms.join(",")}` });
/** Procedimentos do módulo direto (para preparar dados gravados no tenant). */
const operar = (otica: ReturnType<typeof criarModuloOtica>, tenantId: string, perms: string[]) =>
  otica.router.createCaller({
    tenantId,
    usuarioId: "usuario-teste",
    permissoes: new Set(perms),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });

async function montarApp(opcoes: { leitor?: (dados: Uint8Array) => Promise<unknown> } = {}) {
  const otica = criarModuloOtica({
    repositorio: new RegistrosMemoria(),
    receitas: new ReceitasMemoria(),
    resolverEmpresa: async (tenant) => ({
      id: tenant === A ? "00000000-0000-4000-8000-0000000000e1" : "00000000-0000-4000-8000-0000000000e2",
      nome: "Óticas",
    }),
    agora: () => new Date("2026-11-20T15:00:00Z"),
    leitorReceita: opcoes.leitor ? { descricao: "Leitor de teste", ler: (a) => opcoes.leitor!(a.dados) } : undefined,
  });
  const app = fastify();
  await registrarOticaAvancadaRotas(app, { sessao, otica });
  return { app, otica };
}

describe("POST /api/otica/receitas/extrair-ia (receita lida pela foto)", () => {
  const corpo = () => ({ pessoaId: faker.string.uuid(), mime: "image/jpeg", arquivoBase64: FOTO });
  const leitura = {
    legivel: true,
    dataExame: "2026-11-10",
    profissional: { nome: "Profissional Sintético", registro: "CRM-MT 0000" },
    olhoDireito: { esferico: -1.25, cilindrico: -0.5, eixo: 90, dnp: 31.5 },
    olhoEsquerdo: { esferico: -1, cilindrico: 0, eixo: 0, dnp: 31.5 },
  };

  it("401 sem sessão e 403 sem permissão de gravar receita", async () => {
    const { app } = await montarApp({ leitor: async () => leitura });
    expect(
      (await app.inject({ method: "POST", url: "/api/otica/receitas/extrair-ia", payload: corpo() })).statusCode,
    ).toBe(401);
    const r = await app.inject({
      method: "POST",
      url: "/api/otica/receitas/extrair-ia",
      headers: auth(A, ["otica.ler", "otica.vender"]),
      payload: corpo(),
    });
    expect(r.statusCode).toBe(403);
  });

  it("503 honesto sem leitor configurado", async () => {
    const { app } = await montarApp();
    const r = await app.inject({
      method: "POST",
      url: "/api/otica/receitas/extrair-ia",
      headers: auth(A, BALCAO),
      payload: corpo(),
    });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("OTICA_LEITOR_RECEITA");
  });

  it("lê a foto pelo modelo, devolve rascunho que não vale sem conferência e deixa trilha só no tenant", async () => {
    const lidas: number[] = [];
    const { app, otica } = await montarApp({
      leitor: async (dados) => {
        lidas.push(dados.length);
        return JSON.stringify(leitura);
      },
    });
    const pedido = corpo();
    const r = await app.inject({
      method: "POST",
      url: "/api/otica/receitas/extrair-ia",
      headers: auth(A, BALCAO),
      payload: pedido,
    });
    expect(r.statusCode).toBe(200);
    const b = r.json();
    expect(lidas).toEqual([2048]);
    expect(b).toMatchObject({ ok: true, origem: "ia", leitor: "Leitor de teste", validoParaProducao: false });
    expect(b.conferencia.obrigatoria).toBe(true);
    expect(b.rascunho.olhoDireito).toMatchObject({ esferico: -1.25, cilindrico: -0.5, eixo: 90 });
    // A leitura entra na trilha da receita (sem valores), no tenant A; o tenant B não vê nada.
    const trilhaA = await otica.receitas.repo.acessos(A, "00000000-0000-4000-8000-0000000000e1");
    expect(trilhaA).toEqual([expect.objectContaining({ acao: "ler", pessoaId: pedido.pessoaId, receitaId: null })]);
    expect(JSON.stringify(trilhaA)).not.toContain("esferico");
    expect(await otica.receitas.repo.acessos(B, "00000000-0000-4000-8000-0000000000e2")).toEqual([]);
  });
});

describe("POST /api/otica/crediario/analisar (histórico gravado, sem score do chamador)", () => {
  const url = "/api/otica/crediario/analisar";
  const corpo = (pessoaId = faker.string.uuid()) => ({
    pessoaId,
    valorVendaCentavos: 60000,
    numeroParcelasDesejadas: 3,
  });

  it("401 sem sessão, 403 sem otica.vender e 400 se vier score do chamador", async () => {
    const { app } = await montarApp();
    expect((await app.inject({ method: "POST", url, payload: corpo() })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "POST", url, headers: auth(A, ["otica.ler"]), payload: corpo() })).statusCode,
    ).toBe(403);
    const comScore = await app.inject({
      method: "POST",
      url,
      headers: auth(A, BALCAO),
      payload: { ...corpo(), scoreMesaCredito: 750 },
    });
    expect(comScore.statusCode).toBe(400);
  });

  it("analisa pelo histórico do tenant da sessão e rotula a falta de birô", async () => {
    const { app, otica } = await montarApp();
    const pessoaId = faker.string.uuid();
    // Uma venda no crediário com parcela vencida em aberto, no tenant A.
    const op = operar(otica, A, BALCAO);
    const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja", cidade: "Cuiabá" });
    const p = await op.produtos.salvar({
      codigo: "ARM-1",
      descricao: "Armação",
      marca: "Teste",
      tipo: "armacao",
      precoVendaCentavos: 30000,
      custoCentavos: 10000,
    });
    await op.estoque.movimentar({
      lojaId: loja.id,
      produtoId: p.id,
      tipo: "entrada",
      quantidade: 2,
      referencia: "NF 1",
    });
    await op.vendas.registrar({
      chave: "venda-crediario-01",
      lojaId: loja.id,
      pessoaId,
      itens: [{ produtoId: p.id, quantidade: 1 }],
      formaPagamento: "crediario",
      parcelas: 2,
    });
    // Data do módulo é 2026-11-20: as parcelas vencem em 20/12 e 20/01, nada vencido ainda.
    const rA = await app.inject({ method: "POST", url, headers: auth(A, BALCAO), payload: corpo(pessoaId) });
    expect(rA.statusCode).toBe(200);
    const res = rA.json().resultado;
    expect(res).toMatchObject({ origem: "historico", decisao: "analise_manual", biro: null });
    expect(res.historico).toMatchObject({ compras: 1, comprasCrediario: 1, parcelasAVencer: 2 });
    expect(res.motivos.join(" ")).toContain("Sem birô");
    const rB = await app.inject({ method: "POST", url, headers: auth(B, BALCAO), payload: corpo(pessoaId) });
    expect(rB.json().resultado.historico.compras).toBe(0);
  });
});

describe("laboratório: fila e arquivo VCA", () => {
  it("fila vem das OS gravadas do tenant (vazia sem OS) e o VCA com graus no corpo responde 410", async () => {
    const { app } = await montarApp();
    expect((await app.inject({ method: "GET", url: "/api/otica/fila-laboratorio" })).statusCode).toBe(401);
    const fila = await app.inject({ method: "GET", url: "/api/otica/fila-laboratorio", headers: auth(A, BALCAO) });
    expect(fila.json()).toEqual({ ok: true, totalOsNaFila: 0, ordens: [] });
    const vca = await app.inject({
      method: "POST",
      url: "/api/otica/vca/gerar",
      headers: auth(A, BALCAO),
      payload: { numeroOs: "X", olhoDireito: { esferico: -2 }, olhoEsquerdo: { esferico: -2 } },
    });
    expect(vca.statusCode).toBe(410);
  });
});

describe("livro de receitas e fechamento cego pela API", () => {
  it("401, 403, livro por referência à receita gravada e caixa calculado das vendas, isolado por tenant", async () => {
    const { app, otica } = await montarApp();
    const TUDO = [...BALCAO, "otica.receita.conferir"];
    expect((await app.inject({ method: "GET", url: "/api/otica/livro-receitas/listar" })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "GET", url: "/api/otica/livro-receitas/listar", headers: auth(A, ["otica.ler"]) }))
        .statusCode,
    ).toBe(403);
    const op = operar(otica, A, TUDO);
    const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja", cidade: "Cuiabá" });
    const pessoaId = faker.string.uuid();
    const r = await op.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-11-01",
      profissional: { nome: "Profissional Sintético", registro: "CRM-MT 0000" },
      olhoDireito: { esferico: -1, cilindrico: 0, eixo: 0, adicao: null, dnp: 31, altura: null },
      olhoEsquerdo: { esferico: -1, cilindrico: 0, eixo: 0, adicao: null, dnp: 31, altura: null },
    });
    // Corpo antigo (nome e graus do paciente) é recusado.
    const antigo = await app.inject({
      method: "POST",
      url: "/api/otica/livro-receitas/registrar",
      headers: auth(A, TUDO),
      payload: { pacienteNome: "Paciente Sintético", olhoDireito: { esferico: -1 } },
    });
    expect(antigo.statusCode).toBe(400);
    const reg = await app.inject({
      method: "POST",
      url: "/api/otica/livro-receitas/registrar",
      headers: auth(A, TUDO),
      payload: { receitaId: r.id, pessoaId, responsavelTecnico: { nome: "Técnico Sintético", registro: "CRTO 1" } },
    });
    expect(reg.statusCode).toBe(200);
    expect(reg.json().registro).toMatchObject({ numeroOrdem: 1, receitaId: r.id });
    const ver = await app.inject({ method: "GET", url: "/api/otica/livro-receitas/verificar", headers: auth(A, TUDO) });
    expect(ver.json()).toMatchObject({ integro: true, lancamentos: 1 });
    const listaB = await app.inject({ method: "GET", url: "/api/otica/livro-receitas/listar", headers: auth(B, TUDO) });
    expect(listaB.json().totalRegistros).toBe(0);

    const ab = await app.inject({
      method: "POST",
      url: "/api/otica/caixa/abrir",
      headers: auth(A, TUDO),
      payload: { lojaId: loja.id, saldoAberturaCentavos: 5000 },
    });
    expect(ab.statusCode).toBe(200);
    const caixaId = ab.json().caixa.id;
    const comTotais = await app.inject({
      method: "POST",
      url: "/api/otica/caixa/fechamento-cego",
      headers: auth(A, TUDO),
      payload: { caixaId, dinheiroContadoCentavos: 5000, totalVendasSistema: { dinheiro: 0 } },
    });
    expect(comTotais.statusCode).toBe(400);
    const deB = await app.inject({
      method: "POST",
      url: "/api/otica/caixa/fechamento-cego",
      headers: auth(B, TUDO),
      payload: { caixaId, dinheiroContadoCentavos: 5000 },
    });
    expect(deB.statusCode).toBe(400);
    const fecha = await app.inject({
      method: "POST",
      url: "/api/otica/caixa/fechamento-cego",
      headers: auth(A, TUDO),
      payload: { caixaId, dinheiroContadoCentavos: 5000 },
    });
    expect(fecha.json().caixa.fechamento).toMatchObject({ situacao: "conforme", vendasConsideradas: 0 });
  });
});

describe("recompra pela API", () => {
  it("401, 410 na rota antiga com CPF/telefone e previsão com o modelo do tenant", async () => {
    const { app } = await montarApp();
    expect((await app.inject({ method: "GET", url: "/api/otica/recompra/previsao" })).statusCode).toBe(401);
    const antiga = await app.inject({
      method: "POST",
      url: "/api/otica/alerta-receita/verificar",
      headers: auth(A, BALCAO),
      payload: { clienteNome: "Cliente Sintético", dataExameOriginalIso: "2025-01-01" },
    });
    expect(antiga.statusCode).toBe(410);
    const r = await app.inject({ method: "GET", url: "/api/otica/recompra/previsao", headers: auth(A, BALCAO) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ ok: true, itens: [], modelo: { origem: "regra", amostras: 0 } });
  });
});

describe("lojas e transferências pela API (cadastro, nada fixo)", () => {
  it("lojas vêm do cadastro de empresas (tipo ótica) e das unidades cadastradas; sem dado fixo", async () => {
    const { otica } = await montarApp();
    const app = fastify();
    const cnpjSintetico = faker.string.numeric(14);
    await registrarOticaAvancadaRotas(app, {
      sessao,
      otica,
      empresasDoCadastro: async (tenant) =>
        tenant === A
          ? [
              {
                id: faker.string.uuid(),
                tipo: "otica",
                razaoSocial: "Ótica Sintética",
                nomeFantasia: null,
                cnpj: cnpjSintetico,
              },
              { id: faker.string.uuid(), tipo: "imobiliaria", razaoSocial: "Outra", nomeFantasia: null, cnpj: "0" },
            ]
          : [],
    });
    expect((await app.inject({ method: "GET", url: "/api/otica/lojas-reais" })).statusCode).toBe(401);
    await operar(otica, A, BALCAO).lojas.salvar({ codigo: "L01", nome: "Loja Centro", cidade: "Cuiabá" });
    const a = (await app.inject({ method: "GET", url: "/api/otica/lojas-reais", headers: auth(A, BALCAO) })).json();
    expect(a.empresas).toEqual([expect.objectContaining({ razaoSocial: "Ótica Sintética", cnpj: cnpjSintetico })]);
    expect(a.lojas.map((l: { codigo: string }) => l.codigo)).toEqual(["L01"]);
    const b = (await app.inject({ method: "GET", url: "/api/otica/lojas-reais", headers: auth(B, BALCAO) })).json();
    expect(b).toMatchObject({ empresas: [], lojas: [], totalLojas: 0 });
    expect(JSON.stringify(b)).not.toMatch(/12\.345\.678|Tangará/);
    const t = await app.inject({ method: "GET", url: "/api/otica/estoque/transferencias", headers: auth(B, BALCAO) });
    expect(t.json()).toEqual({ ok: true, totalTransferencias: 0, transferencias: [] });
  });
});
