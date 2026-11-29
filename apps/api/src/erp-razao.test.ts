import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRazaoErp } from "./erp-razao.ts";

const TENANT = "22222222-2222-4222-8222-222222222222";

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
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
          permissoes: ["portal.financeiro"],
          site: "casanova",
          expiraEm: 0,
        };
      if (cab === "Bearer outra")
        return { tenantId: TENANT, usuarioId: "u-b", permissoes: ["*"], site: "outra", expiraEm: 0 };
      if (cab === "Bearer leitor")
        return { tenantId: TENANT, usuarioId: "u-l", permissoes: ["financeiro.ler"], site: "casanova", expiraEm: 0 };
      if (cab === "Bearer sem")
        return { tenantId: TENANT, usuarioId: "u-s", permissoes: ["imoveis.ver"], site: "casanova", expiraEm: 0 };
      return null;
    },
    agora: () => new Date("2026-11-19T15:00:00Z"),
  });
  return { app, razao, h: { authorization: "Bearer fin" } };
}

describe("razão do ERP gravado por empresa", () => {
  it("começa vazio, sem dado de exemplo, e exige login e permissão", async () => {
    const { app, h } = await montar();
    expect((await app.inject({ url: "/api/admin/razao/lancamentos" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/admin/razao/lancamentos", headers: { authorization: "Bearer sem" } })).statusCode,
    ).toBe(403);
    const r = await app.inject({ url: "/api/admin/razao/lancamentos", headers: h });
    expect(r.json()).toEqual([]);
    expect((await app.inject({ url: "/api/admin/razao/contas-bancarias", headers: h })).json()).toEqual([]);
    const leitor = { authorization: "Bearer leitor" };
    expect((await app.inject({ url: "/api/admin/razao/resumo", headers: leitor })).statusCode).toBe(200);
    const grava = await app.inject({
      method: "POST",
      url: "/api/admin/razao/lancamentos",
      headers: leitor,
      payload: {
        tipo: "receita",
        categoria: "Serviços prestados",
        descricao: "x",
        valor: 10,
        vencimento: "2026-11-20",
      },
    });
    expect(grava.statusCode).toBe(403);
  });

  it("parcela, baixa na conta, calcula saldo, DRE, fluxo e resumo", async () => {
    const { app, h } = await montar();
    const conta = (
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/contas-bancarias",
        headers: h,
        payload: { nome: "Conta principal", banco: "Banco 748", saldoInicial: 1000 },
      })
    ).json();
    const cliente = faker.person.fullName();
    const rec = await app.inject({
      method: "POST",
      url: "/api/admin/razao/lancamentos",
      headers: h,
      payload: {
        tipo: "receita",
        categoria: "Serviços prestados",
        descricao: "Reforma",
        valor: 900,
        vencimento: "2026-11-10",
        meses: 3,
        parcelarTotal: true,
        contraparteNome: cliente,
      },
    });
    expect(rec.statusCode).toBe(201);
    const parcelas = rec.json().lancamentos;
    expect(parcelas.map((p: { valor: number }) => p.valor)).toEqual([300, 300, 300]);
    expect(parcelas[1].vencimento).toBe("2026-12-10");
    await app.inject({
      method: "POST",
      url: "/api/admin/razao/lancamentos",
      headers: h,
      payload: {
        tipo: "despesa",
        categoria: "Materiais e insumos",
        descricao: "Cimento",
        valor: 120,
        vencimento: "2026-11-12",
      },
    });
    const desp = (await app.inject({ url: "/api/admin/razao/lancamentos?tipo=despesa", headers: h })).json()[0];
    const baixa = await app.inject({
      method: "PATCH",
      url: `/api/admin/razao/lancamentos/${parcelas[0].id}/status`,
      headers: h,
      payload: { status: "pago", dataPagamento: "2026-11-11", contaBancariaId: conta.id, meioPagamento: "pix" },
    });
    expect(baixa.statusCode).toBe(200);
    await app.inject({
      method: "PATCH",
      url: `/api/admin/razao/lancamentos/${desp.id}/status`,
      headers: h,
      payload: { status: "pago", dataPagamento: "2026-11-12", contaBancariaId: conta.id },
    });
    const contas = (await app.inject({ url: "/api/admin/razao/contas-bancarias", headers: h })).json();
    expect(contas[0].saldoAtual).toBe(1180);
    const dre = (await app.inject({ url: "/api/admin/razao/dre?mesAno=2026-11", headers: h })).json();
    expect(dre).toMatchObject({
      faturamentoBruto: 300,
      custosDiretos: 120,
      lucroBruto: 180,
      ebitda: 180,
      margemBrutaPct: 60,
    });
    const fluxo = (await app.inject({ url: "/api/admin/razao/fluxo", headers: h })).json();
    expect(fluxo.at(-1)).toEqual({ mes: "2026-11", receitas: 300, despesas: 120, saldo: 180 });
    const resumo = (await app.inject({ url: "/api/admin/razao/resumo", headers: h })).json();
    expect(resumo).toMatchObject({
      receitasMes: 300,
      despesasMes: 120,
      aReceberPendente: 600,
      contasAtivas: 1,
      saldoEmContas: 1180,
    });
    // Título pago não é excluído.
    expect(
      (await app.inject({ method: "DELETE", url: `/api/admin/razao/lancamentos/${parcelas[0].id}`, headers: h }))
        .statusCode,
    ).toBe(409);
  });

  it("isola as empresas e consolida o grupo", async () => {
    const { app, h } = await montar();
    for (const [cab, valor] of [
      ["Bearer fin", 500],
      ["Bearer outra", 200],
    ] as const)
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/lancamentos",
        headers: { authorization: cab },
        payload: {
          tipo: "receita",
          categoria: "Serviços prestados",
          descricao: "Serviço",
          valor,
          vencimento: "2026-11-05",
        },
      });
    expect((await app.inject({ url: "/api/admin/razao/lancamentos", headers: h })).json()).toHaveLength(1);
    // O consolidado mostra todas as empresas do grupo: o financeiro de uma empresa só não vê.
    expect((await app.inject({ url: "/api/admin/razao/consolidado?mesAno=2026-11", headers: h })).statusCode).toBe(403);
    const c = (
      await app.inject({
        url: "/api/admin/razao/consolidado?mesAno=2026-11",
        headers: { authorization: "Bearer outra" },
      })
    ).json();
    expect(c.empresas).toHaveLength(2);
    expect(c.total.faturamentoBruto).toBe(700);
  });

  it("lê o OFX de verdade, sugere e concilia baixando o título com a data do banco", async () => {
    const { app, h } = await montar();
    const conta = (
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/contas-bancarias",
        headers: h,
        payload: { nome: "Conta", banco: "Banco" },
      })
    ).json();
    const lanc = (
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/lancamentos",
        headers: h,
        payload: {
          tipo: "receita",
          categoria: "Serviços prestados",
          descricao: "OS",
          valor: 250.5,
          vencimento: "2026-11-14",
        },
      })
    ).json().lancamentos[0];
    const ofx = `OFXHEADER:100\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261115<TRNAMT>250.50<FITID>A1<MEMO>PIX RECEBIDO</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261115<TRNAMT>-12.00<FITID>A2<MEMO>TARIFA</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
    const imp = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-ofx",
      headers: h,
      payload: { contaId: conta.id, conteudo: ofx },
    });
    expect(imp.json()).toMatchObject({ importadas: 2, ignoradas: 0 });
    const de_novo = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-ofx",
      headers: h,
      payload: { contaId: conta.id, conteudo: ofx },
    });
    expect(de_novo.json()).toMatchObject({ importadas: 0, ignoradas: 2 });
    const linhas = (
      await app.inject({ url: "/api/admin/razao/conciliacao/linhas?status=pendente", headers: h })
    ).json();
    const credito = linhas.find((l: { fitid: string }) => l.fitid === "A1");
    expect(credito.sugestaoLancamentoId).toBe(lanc.id);
    const r = await app.inject({
      method: "POST",
      url: `/api/admin/razao/conciliacao/linhas/${encodeURIComponent(credito.id)}/conciliar`,
      headers: h,
      payload: { lancamentoId: lanc.id },
    });
    expect(r.statusCode).toBe(200);
    const pago = (await app.inject({ url: "/api/admin/razao/lancamentos", headers: h })).json()[0];
    expect(pago).toMatchObject({ status: "pago", dataPagamento: "2026-11-15", contaBancariaId: conta.id });
  });

  it("lançamento automático de outro módulo não duplica", async () => {
    const { app, razao, h } = await montar();
    const base = {
      chave: "resolve:ordem:RES-2026-000001",
      tipo: "receita" as const,
      categoria: "Serviços prestados",
      descricao: "Resolve",
      valor: 180,
      vencimento: "2026-11-19",
      status: "pago" as const,
      origem: "resolve",
      origemId: "RES-2026-000001",
    };
    await razao.lancar(TENANT, "emp-a", base);
    await razao.lancar(TENANT, "emp-a", base);
    const l = (await app.inject({ url: "/api/admin/razao/lancamentos", headers: h })).json();
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ status: "pago", origem: "resolve" });
    expect(
      (await app.inject({ method: "DELETE", url: `/api/admin/razao/lancamentos/${l[0].id}`, headers: h })).statusCode,
    ).toBe(409);
  });
});
