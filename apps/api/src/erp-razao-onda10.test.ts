import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRazaoErp } from "./erp-razao.ts";

const TENANT = "22222222-2222-4222-8222-222222222222";

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const eventos: { tipo: string; tenantId: string; dados: Record<string, unknown> }[] = [];
  const razao = await registrarRazaoErp(app, {
    repositorio,
    resolverSite: async (chave) =>
      chave === "casanova"
        ? { tenantId: TENANT, empresaId: "emp-a" }
        : chave === "outra"
          ? { tenantId: TENANT, empresaId: "emp-b" }
          : null,
    sessao: async (cab) => {
      if (cab === "Bearer fin")
        return {
          tenantId: TENANT,
          usuarioId: "u-fin",
          permissoes: ["financeiro.operar"],
          site: "casanova",
          expiraEm: 0,
        };
      if (cab === "Bearer outra")
        return { tenantId: TENANT, usuarioId: "u-b", permissoes: ["*"], site: "outra", expiraEm: 0 };
      if (cab === "Bearer leitor")
        return { tenantId: TENANT, usuarioId: "u-l", permissoes: ["financeiro.ler"], site: "casanova", expiraEm: 0 };
      return null;
    },
    eventos: {
      publicar: async (tipo, tenantId, dados) => {
        eventos.push({ tipo, tenantId, dados: dados as Record<string, unknown> });
      },
    },
    nomeEmpresa: async (_tenant, empresaId) => (empresaId === "emp-a" ? "Empresa A" : "Empresa B"),
    agora: () => new Date("2026-11-19T15:00:00Z"),
  });
  return {
    app,
    razao,
    repositorio,
    eventos,
    h: { authorization: "Bearer fin" },
    hb: { authorization: "Bearer outra" },
  };
}

type App = Awaited<ReturnType<typeof montar>>["app"];
const lancar = async (app: App, headers: Record<string, string>, corpo: Record<string, unknown>) => {
  const r = await app.inject({ method: "POST", url: "/api/admin/razao/lancamentos", headers, payload: corpo });
  expect(r.statusCode, r.body).toBe(201);
  return r.json().lancamentos[0] as { id: string };
};

/** Linha de largura fixa: cada campo é [posição inicial (1-based), texto]. */
function linha(tamanho: number, campos: Array<[number, string]>) {
  const l = Array.from({ length: tamanho }, () => " ");
  for (const [pos, txt] of campos) for (let i = 0; i < txt.length; i++) l[pos - 1 + i] = txt[i] as string;
  return l.join("");
}
const num = (v: number) => String(Math.round(v * 100)).padStart(15, "0");
function retorno240(nosso: string, mov: string, pago: number) {
  return [
    linha(240, [
      [1, "748"],
      [8, "0"],
    ]),
    linha(240, [
      [1, "748"],
      [8, "1"],
    ]),
    linha(240, [
      [1, "748"],
      [8, "3"],
      [14, "T"],
      [16, mov],
      [38, nosso.padEnd(20, " ")],
      [82, num(pago)],
    ]),
    linha(240, [
      [1, "748"],
      [8, "3"],
      [14, "U"],
      [16, mov],
      [78, num(pago)],
      [93, num(pago)],
      [138, "18112026"],
      [146, "19112026"],
    ]),
    linha(240, [
      [1, "748"],
      [8, "5"],
    ]),
    linha(240, [
      [1, "748"],
      [8, "9"],
    ]),
  ].join("\r\n");
}

describe("conciliação pelo retorno CNAB", () => {
  it("importa só liquidações, sugere pelo nosso número e baixa com a data de crédito", async () => {
    const { app, h } = await montar();
    const conta = (
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/contas-bancarias",
        headers: h,
        payload: { nome: "Cobrança", banco: "Banco 748" },
      })
    ).json();
    const titulo = await lancar(app, h, {
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: "Mensalidade",
      valor: 480.5,
      vencimento: "2026-11-10",
      documentoRef: "00098765",
    });
    const arquivo = `${retorno240("00098765", "06", 480.5)}\r\n`;
    const leitor = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-cnab",
      headers: { authorization: "Bearer leitor" },
      payload: { contaId: conta.id, conteudo: arquivo },
    });
    expect(leitor.statusCode).toBe(403);
    const r = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-cnab",
      headers: h,
      payload: { contaId: conta.id, conteudo: arquivo },
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toMatchObject({ ok: true, formato: "240", importadas: 1, ignoradas: 0, semLiquidacao: 0 });
    // Reenviar o mesmo arquivo não duplica.
    const de_novo = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-cnab",
      headers: h,
      payload: { contaId: conta.id, conteudo: arquivo },
    });
    expect(de_novo.json()).toMatchObject({ importadas: 0, ignoradas: 1 });
    const linhas = (await app.inject({ url: "/api/admin/razao/conciliacao/linhas", headers: h })).json();
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({
      nossoNumero: "00098765",
      dataTransacao: "2026-11-19",
      valor: 480.5,
      tipoTransacao: "CREDIT",
      sugestaoLancamentoId: titulo.id,
      scoreConfianca: 100,
    });
    const c = await app.inject({
      method: "POST",
      url: `/api/admin/razao/conciliacao/linhas/${encodeURIComponent(linhas[0].id)}/conciliar`,
      headers: h,
      payload: { lancamentoId: titulo.id },
    });
    expect(c.statusCode, c.body).toBe(200);
    const baixado = (await app.inject({ url: "/api/admin/razao/lancamentos?status=pago", headers: h })).json();
    expect(baixado[0]).toMatchObject({
      id: titulo.id,
      dataPagamento: "2026-11-19",
      autenticacaoBancaria: "CNAB 00098765",
    });
  });

  it("entrada confirmada não vira dinheiro e arquivo inválido responde 400", async () => {
    const { app, h } = await montar();
    const conta = (
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/contas-bancarias",
        headers: h,
        payload: { nome: "Conta", banco: "Banco 748" },
      })
    ).json();
    const r = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-cnab",
      headers: h,
      payload: { contaId: conta.id, conteudo: retorno240("1", "02", 10) },
    });
    expect(r.json()).toMatchObject({ importadas: 0, semLiquidacao: 1 });
    const ruim = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-cnab",
      headers: h,
      payload: { contaId: conta.id, conteudo: "isto não é um arquivo de banco qualquer" },
    });
    expect(ruim.statusCode).toBe(400);
    expect(ruim.json().erro).toMatch(/CNAB/);
  });
});

describe("trilha de auditoria encadeada por SHA-256", () => {
  it("cada gravação entra na trilha com o hash do anterior, e a verificação acusa adulteração", async () => {
    const { app, h, hb, repositorio } = await montar();
    expect((await app.inject({ url: "/api/admin/razao/trilha" })).statusCode).toBe(401);
    const cliente = faker.person.fullName();
    const l = await lancar(app, h, {
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: "Serviço",
      valor: 100,
      vencimento: "2026-11-20",
      contraparteNome: cliente,
    });
    await app.inject({
      method: "PATCH",
      url: `/api/admin/razao/lancamentos/${l.id}/status`,
      headers: h,
      payload: { status: "pago" },
    });
    await app.inject({
      method: "PATCH",
      url: `/api/admin/razao/lancamentos/${l.id}/status`,
      headers: h,
      payload: { status: "pendente" },
    });
    await lancar(app, hb, {
      tipo: "despesa",
      categoria: "Outras despesas",
      descricao: "Outra",
      valor: 5,
      vencimento: "2026-11-20",
    });

    const trilha = (
      await app.inject({ url: "/api/admin/razao/trilha", headers: { authorization: "Bearer leitor" } })
    ).json();
    expect(trilha.eventos.map((e: { acao: string }) => e.acao)).toEqual([
      "lancamento.criado",
      "lancamento.status",
      "lancamento.status",
    ]);
    expect(trilha.eventos.map((e: { sequencia: number }) => e.sequencia)).toEqual([1, 2, 3]);
    expect(trilha.eventos[0].hashAnterior).toBe("0".repeat(64));
    expect(trilha.eventos[1].hashAnterior).toBe(trilha.eventos[0].hash);
    expect(trilha.eventos[0]).toMatchObject({ autor: "u-fin", alvoId: l.id, resumo: { tipo: "receita", valor: 100 } });
    // A trilha guarda o fato, não dado de pessoa.
    expect(JSON.stringify(trilha)).not.toContain(cliente);
    // A outra empresa tem a própria trilha.
    expect((await app.inject({ url: "/api/admin/razao/trilha", headers: hb })).json().eventos).toHaveLength(1);

    const ok = (await app.inject({ url: "/api/admin/razao/trilha/verificar", headers: h })).json();
    expect(ok).toMatchObject({ integra: true, total: 3, quebraEm: null });

    // Alguém muda o valor de um evento direto no banco.
    await repositorio.transacao(TENANT, async (tx) => {
      const id = "emp-a:000000000002";
      const e = await tx.obter<{ resumo: { valor: number } }>("erp_trilha", id);
      if (!e) throw new Error("evento 2 não encontrado");
      e.resumo.valor = 1;
      await tx.salvar("erp_trilha", id, "emp-a", e);
    });
    const quebrada = (await app.inject({ url: "/api/admin/razao/trilha/verificar", headers: h })).json();
    expect(quebrada).toMatchObject({ integra: false, quebraEm: 2 });
  });
});

describe("consolidação com eliminação entre empresas do grupo", () => {
  it("elimina o par receita/despesa entre empresas e aponta o lado sem par", async () => {
    const { app, h, hb } = await montar();
    // Empresa A cobra 1.000 da Empresa B; B registra a despesa com A.
    await lancar(app, h, {
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: "Serviço para a B",
      valor: 1000,
      vencimento: "2026-11-15",
      empresaContraparteId: "emp-b",
    });
    await lancar(app, hb, {
      tipo: "despesa",
      categoria: "Mão de obra terceirizada",
      descricao: "Serviço da A",
      valor: 1000,
      vencimento: "2026-11-15",
      empresaContraparteId: "emp-a",
    });
    // Venda a terceiro (fica no consolidado).
    await lancar(app, h, {
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: "Cliente",
      valor: 500,
      vencimento: "2026-11-15",
    });
    // B lança uma receita com A, mas A não lançou a despesa: fica sem par.
    await lancar(app, hb, {
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: "Aluguel para a A",
      valor: 200,
      vencimento: "2026-11-15",
      empresaContraparteId: "emp-a",
    });

    // Operador ou leitor de uma empresa não vê os números do grupo.
    expect((await app.inject({ url: "/api/admin/razao/consolidado?mesAno=2026-11", headers: h })).statusCode).toBe(403);
    expect(
      (
        await app.inject({
          url: "/api/admin/razao/consolidado?mesAno=2026-11",
          headers: { authorization: "Bearer leitor" },
        })
      ).statusCode,
    ).toBe(403);
    const r = await app.inject({ url: "/api/admin/razao/consolidado?mesAno=2026-11", headers: hb });
    expect(r.statusCode).toBe(200);
    const c = r.json();
    expect(c.empresas.map((e: { empresa: string }) => e.empresa)).toEqual(["Empresa A", "Empresa B"]);
    // Por empresa, o DRE é o da própria empresa (com tudo).
    expect(c.empresas[0].dre.faturamentoBruto).toBe(1500);
    // No consolidado, sai o que é entre empresas do grupo.
    expect(c.total.faturamentoBruto).toBe(500);
    expect(c.eliminacoes).toMatchObject({
      pares: 1,
      valorEliminado: 1200,
      semPar: [{ valor: 200, empresa: "Empresa B" }],
    });
    expect(c.observacao).not.toMatch(/sem eliminação/);
  });

  it("a empresa não é contraparte de si mesma", async () => {
    const { app, h } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/admin/razao/lancamentos",
      headers: h,
      payload: {
        tipo: "receita",
        categoria: "Serviços prestados",
        descricao: "x",
        valor: 10,
        vencimento: "2026-11-15",
        empresaContraparteId: "emp-a",
      },
    });
    expect(r.statusCode).toBe(400);
  });
});

describe("eventos do financeiro no barramento (outbox)", () => {
  it("publica criado, baixado, cancelado e conciliação, sem dado de pessoa", async () => {
    const { app, h, eventos } = await montar();
    const cliente = faker.person.fullName();
    const l = await lancar(app, h, {
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: "Serviço",
      valor: 70,
      vencimento: "2026-11-20",
      contraparteNome: cliente,
    });
    await app.inject({
      method: "PATCH",
      url: `/api/admin/razao/lancamentos/${l.id}/status`,
      headers: h,
      payload: { status: "pago" },
    });
    await app.inject({
      method: "PATCH",
      url: `/api/admin/razao/lancamentos/${l.id}/status`,
      headers: h,
      payload: { status: "pendente" },
    });
    await app.inject({
      method: "PATCH",
      url: `/api/admin/razao/lancamentos/${l.id}/status`,
      headers: h,
      payload: { status: "cancelado" },
    });
    expect(eventos.map((e) => e.tipo)).toEqual([
      "financeiro.lancamento.criado",
      "financeiro.lancamento.baixado",
      "financeiro.lancamento.cancelado",
    ]);
    expect(eventos[0]).toMatchObject({
      tenantId: TENANT,
      dados: { lancamentoId: l.id, empresaId: "emp-a", tipo: "receita", valor: 70, competencia: "2026-11-20" },
    });
    expect(JSON.stringify(eventos)).not.toContain(cliente);
  });

  it("edição publica alterado e exclusão de título pendente publica cancelado", async () => {
    const { app, h, eventos } = await montar();
    const l = await lancar(app, h, {
      tipo: "despesa",
      categoria: "Outras despesas",
      descricao: "Conta",
      valor: 30,
      vencimento: "2026-11-20",
    });
    await app.inject({
      method: "PUT",
      url: `/api/admin/razao/lancamentos/${l.id}`,
      headers: h,
      payload: { valor: 35 },
    });
    await app.inject({ method: "DELETE", url: `/api/admin/razao/lancamentos/${l.id}`, headers: h });
    expect(eventos.map((e) => e.tipo)).toEqual([
      "financeiro.lancamento.criado",
      "financeiro.lancamento.alterado",
      "financeiro.lancamento.cancelado",
    ]);
    expect(eventos[1]?.dados).toMatchObject({ lancamentoId: l.id, valor: 35 });
    expect(eventos[2]?.dados).toMatchObject({ lancamentoId: l.id, excluido: true });
  });
});
