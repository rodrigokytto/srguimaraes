import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, novoEvento, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { CerebroDados, identidadeEntidade } from "./grafo.ts";
import { criarModuloDados } from "./index.ts";
import { exportarJsonLd } from "./jsonld.ts";

const T = "00000000-0000-4000-8000-000000000001";
const OUTRO_T = "00000000-0000-4000-8000-000000000002";
const E = "00000000-0000-4000-8000-000000000011";
const OUTRA_E = "00000000-0000-4000-8000-000000000012";
const agora = new Date("2026-10-21T14:00:00Z");
const entrada = (tipo = "imovel", registroId = "imovel-1") => ({
  tipo,
  rotulo: tipo === "empresa" ? "Empresa de teste" : "Imóvel de teste",
  fonte: { sistema: "origem_teste", registroId, observadoEm: agora.toISOString(), confianca: 0.95 },
  propriedades: { codigo: "CA1" },
});
const id = (tipo: string, registro: string, empresa = E, tenant = T) =>
  identidadeEntidade(tenant, empresa, tipo, "origem_teste", registro);
function criar() {
  return new CerebroDados(new RegistrosMemoria(), () => agora);
}
describe("Grafo canônico do grupo", () => {
  it("projeta os eventos reais de venda e devolução sem multiplicar centavos ou manter situação antiga", async () => {
    const m = criarModuloDados({
      repositorio: new RegistrosMemoria(),
      resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
      fonteImobiliaria: { listar: async () => [] },
    });
    const consumidores = m.modulo.eventosConsumidos!;
    expect(consumidores["otica.venda.registrada"]).toBeTypeOf("function");
    expect(consumidores["otica.venda.devolvida"]).toBeTypeOf("function");
    const criado = novoEvento("otica.venda.registrada", T, {
      empresaId: E,
      vendaId: "venda-1",
      totalCentavos: 15000,
      status: "pendente",
    });
    await consumidores[criado.tipo]!(criado);
    await consumidores[criado.tipo]!(criado);
    expect((await m.cerebro.consultar(T, E)).nos).toEqual([
      expect.objectContaining({
        tipo: "venda",
        propriedades: expect.objectContaining({ valorCentavos: 15000, situacao: "pendente" }),
      }),
    ]);
    const devolvido = novoEvento("otica.venda.devolvida", T, {
      empresaId: E,
      vendaId: "venda-1",
      totalCentavos: 15000,
      status: "devolvida",
    });
    await consumidores[devolvido.tipo]!(devolvido);
    const grafo = await m.cerebro.consultar(T, E);
    expect(grafo.totalNos).toBe(1);
    expect(grafo.nos[0]?.propriedades.situacao).toBe("devolvida");
    expect((await m.cerebro.consultar(OUTRO_T, E)).totalNos).toBe(0);
  });
  it("projeta a venda do PDV e a compra recebida do ERP no grafo da empresa", async () => {
    const m = criarModuloDados({
      repositorio: new RegistrosMemoria(),
      resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
      fonteImobiliaria: { listar: async () => [] },
    });
    const consumidores = m.modulo.eventosConsumidos!;
    const venda = novoEvento("erp.venda.registrada", T, { empresaId: E, vendaId: "pdv-1", totalCentavos: 2500 });
    const compra = novoEvento("erp.compra.recebida", T, { empresaId: E, compraId: "pc-1", valorCentavos: 9000 });
    await consumidores[venda.tipo]!(venda);
    await consumidores[compra.tipo]!(compra);
    const grafo = await m.cerebro.consultar(T, E);
    expect(grafo.nos.map((n) => n.tipo).sort()).toEqual(["compra", "venda"]);
    expect((await m.cerebro.consultar(T, OUTRA_E)).totalNos).toBe(0);
  });
  it("deduplica entidades e repete um lote idempotente sem criar nós novos", async () => {
    const c = criar();
    const r = await c.importar(T, E, "lote-001", [entrada()]);
    expect(await c.importar(T, E, "lote-001", [entrada()])).toEqual(r);
    await c.importar(T, E, "lote-002", [entrada()]);
    expect((await c.consultar(T, E)).totalNos).toBe(1);
    await expect(c.importar(T, E, "lote-001", [entrada("produto")])).rejects.toThrow("outro conteúdo");
  });
  it("rejeita tipos de saúde e propriedades não permitidas sem guardar o dado bruto", async () => {
    const c = criar();
    const r = await c.importar(T, E, "saude", [
      { ...entrada(), tipo: "receita_oftalmologica" },
      { ...entrada(), propriedades: { diagnostico: "DADO RESTRITO" } },
    ]);
    expect(r.rejeitados).toBe(2);
    expect((await c.consultar(T, E)).totalNos).toBe(0);
    expect(JSON.stringify(r)).not.toContain("DADO RESTRITO");
  });
  it("não substitui dado atual por versão antiga e rejeita origem futura", async () => {
    const c = criar();
    await c.importar(T, E, "atual", [entrada()]);
    const antiga = entrada();
    antiga.fonte.observadoEm = "2026-10-20T14:00:00Z";
    expect((await c.importar(T, E, "antiga", [antiga])).rejeitados).toBe(1);
    const futura = entrada();
    futura.fonte.observadoEm = "2026-10-22T14:00:00Z";
    expect((await c.importar(T, E, "futura", [futura])).rejeitados).toBe(1);
  });
  it("isola empresas e tenants mesmo com a mesma chave de origem", async () => {
    const c = criar();
    await c.importar(T, E, "a", [entrada()]);
    await c.importar(T, OUTRA_E, "a", [entrada()]);
    expect((await c.consultar(OUTRO_T, E)).totalNos).toBe(0);
    expect((await c.consultar(T, OUTRA_E, id("imovel", "imovel-1"))).nos).toHaveLength(0);
    expect((await c.consultar(T, E)).nos[0]?.id).not.toBe((await c.consultar(T, OUTRA_E)).nos[0]?.id);
  });
  it("valida os extremos das relações, deduplica arestas e usa vizinhança real", async () => {
    const c = criar();
    await c.importar(T, E, "a", [entrada(), entrada("empresa", "empresa-1")]);
    const relacao = {
      de: id("imovel", "imovel-1"),
      para: id("empresa", "empresa-1"),
      tipo: "PERTENCE_A" as const,
      fonte: "origem_teste",
      observadoEm: agora.toISOString(),
    };
    await c.ligar(T, E, relacao);
    await c.ligar(T, E, relacao);
    expect((await c.consultar(T, E, relacao.de)).nos).toHaveLength(2);
    expect((await c.consultar(T, E)).totalArestas).toBe(1);
    await expect(c.ligar(T, E, { ...relacao, tipo: "INTERESSADO_EM" })).rejects.toThrow("incompatível");
    await expect(c.ligar(T, OUTRA_E, relacao)).rejects.toThrow("fora da empresa");
  });
  it("conta qualidade, isolados e baixa confiança com base nos dados", async () => {
    const c = criar();
    const d = entrada();
    d.fonte.confianca = 0.3;
    await c.importar(T, E, "a", [d]);
    expect((await c.consultar(T, E)).qualidade).toMatchObject({ isolados: 1, baixaConfianca: 1, origemCompleta: true });
  });
  it("exporta JSON-LD com proveniência e ids opacos", async () => {
    const c = criar();
    await c.importar(T, E, "a", [entrada()]);
    const g = await c.consultar(T, E);
    const ld = exportarJsonLd(g.nos, g.arestas);
    expect(ld["@context"].prov).toBe("http://www.w3.org/ns/prov#");
    expect(ld["@graph"]).toHaveLength(2);
    expect(ld["@graph"][0]).toHaveProperty("prov:wasDerivedFrom");
    expect(JSON.stringify(ld)).not.toContain('"registroId"');
  });
  it("a API exige permissão e empresa correspondente ao tenant", async () => {
    const m = criarModuloDados({
      repositorio: new RegistrosMemoria(),
      resolverEmpresa: async (tenant) => (tenant === T ? { id: E, nome: "Teste" } : null),
      fonteImobiliaria: { listar: async () => [] },
    });
    const contexto = {
      tenantId: T,
      usuarioId: "teste",
      permissoes: new Set<string>(),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    };
    await expect(m.router.createCaller(contexto).grafo({ site: "teste" })).rejects.toThrow("Permissão");
    await expect(
      m.router
        .createCaller({ ...contexto, tenantId: OUTRO_T, permissoes: new Set(["dados.ler"]) })
        .grafo({ site: "teste" }),
    ).rejects.toThrow("Empresa");
  });
});

it("consultar grafo não confunde horário da consulta com atualização da projeção", async () => {
  let momento = agora;
  const c = new CerebroDados(new RegistrosMemoria(), () => momento);
  expect((await c.consultar(T, E)).atualizadoEm).toBeNull();
  await c.importar(T, E, "horario-001", [entrada()]);
  momento = new Date("2026-10-22T14:00:00Z");
  const consultado = await c.consultar(T, E);
  expect(consultado.atualizadoEm).toBe(agora.toISOString());
  expect(consultado.consultadoEm).toBe(momento.toISOString());
});

describe("Análise regional no grafo", () => {
  it("preserva análise estruturada e relação com evidências sem aceitar propriedades livres", async () => {
    const c = criar();
    const analise = {
      ...entrada("analise_mercado", "analise-1"),
      propriedades: {
        mercado: {
          cidade: "Tangará da Serra",
          bairro: "Centro",
          operacao: "venda",
          tipo: "casa",
          baseArea: "construida",
          area: 100,
          precoM2: 1500,
          medianaM2: 2000,
          amostra: 3,
          diferencaPct: -25,
          metodo: "mediana_acervo_v1",
        },
      },
    };
    expect((await c.importar(T, E, "radar-teste", [entrada(), analise])).aceitos).toBe(2);
    await c.ligar(T, E, {
      de: id("analise_mercado", "analise-1"),
      para: id("imovel", "imovel-1"),
      tipo: "BASEIA_SE",
      fonte: "radar",
      observadoEm: agora.toISOString(),
    });
    const g = await c.consultar(T, E);
    expect(g.totalArestas).toBe(1);
    expect(g.nos.find((n) => n.tipo === "analise_mercado")?.propriedades.mercado?.amostra).toBe(3);
    expect(JSON.stringify(exportarJsonLd(g.nos, g.arestas))).toContain("mediana_acervo_v1");
  });
});

it("projeta os eventos operacionais publicados com centavos, empresa e sem saúde", async () => {
  const m = criarModuloDados({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    fonteImobiliaria: { listar: async () => [] },
  });
  const receber = m.modulo.eventosConsumidos?.["otica.venda.registrada"];
  expect(receber).toBeTypeOf("function");
  await receber!({
    id: "evento-venda",
    eventId: "evento-venda",
    eventType: "otica.venda.registrada",
    versao: 1,
    tipo: "otica.venda.registrada",
    tenantId: T,
    ocorridoEm: agora.toISOString(),
    dados: { empresaId: E, vendaId: "venda-1", totalCentavos: 125050, pessoaId: "nao-projetar" },
  });
  await receber!({
    id: "evento-venda",
    eventId: "evento-venda",
    eventType: "otica.venda.registrada",
    versao: 1,
    tipo: "otica.venda.registrada",
    tenantId: T,
    ocorridoEm: agora.toISOString(),
    dados: { empresaId: E, vendaId: "venda-1", totalCentavos: 125050, pessoaId: "nao-projetar" },
  });
  const g = await m.cerebro.consultar(T, E);
  expect(g.totalNos).toBe(1);
  expect(g.nos[0]?.propriedades.valorCentavos).toBe(125050);
  expect(JSON.stringify(g)).not.toContain("nao-projetar");
});
