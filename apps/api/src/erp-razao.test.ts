import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRazaoErp } from "./erp-razao.ts";

const TENANT = "22222222-2222-4222-8222-222222222222";

async function montar(opcoes: { empresasDoGrupo?: (tenant: string) => Promise<string[]> } = {}) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const razao = await registrarRazaoErp(app, {
    repositorio,
    empresasDoGrupo: opcoes.empresasDoGrupo,
    resolverSite: async (chave) =>
      chave === "guimaraes"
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
          site: "guimaraes",
          expiraEm: 0,
        };
      if (cab === "Bearer outra")
        return { tenantId: TENANT, usuarioId: "u-b", permissoes: ["*"], site: "outra", expiraEm: 0 };
      if (cab === "Bearer leitor")
        return { tenantId: TENANT, usuarioId: "u-l", permissoes: ["financeiro.ler"], site: "guimaraes", expiraEm: 0 };
      if (cab === "Bearer admin")
        return {
          tenantId: TENANT,
          usuarioId: "u-adm",
          permissoes: ["financeiro.admin"],
          site: "guimaraes",
          expiraEm: 0,
        };
      if (cab === "Bearer sem")
        return { tenantId: TENANT, usuarioId: "u-s", permissoes: ["imoveis.ver"], site: "guimaraes", expiraEm: 0 };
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
    const adm = { authorization: "Bearer admin" };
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
    // Consolidar o grupo expõe o razão das outras empresas: só a administração financeira.
    for (const cab of ["Bearer fin", "Bearer leitor"])
      for (const rota of ["consolidado", "balancete-consolidado"])
        expect(
          (await app.inject({ url: `/api/admin/razao/${rota}?mesAno=2026-11`, headers: { authorization: cab } }))
            .statusCode,
        ).toBe(403);
    const c = (await app.inject({ url: "/api/admin/razao/consolidado?mesAno=2026-11", headers: adm })).json();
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

/** Linha de largura fixa a partir de [posição 1-indexada, valor]. */
function linhaFixa(largura: number, campos: Array<[number, string]>) {
  const l = Array.from({ length: largura }, () => " ");
  for (const [ini, v] of campos) for (let i = 0; i < v.length; i++) l[ini - 1 + i] = v[i]!;
  return l.join("");
}
function retornoCnab240(nossoNumero: string, pagoCentavos: number, ocorrencia = "06") {
  const n = (v: number, t: number) => String(v).padStart(t, "0");
  return [
    linhaFixa(240, [
      [1, "748"],
      [4, "0000"],
      [8, "0"],
      [144, "18112026"],
    ]),
    linhaFixa(240, [
      [1, "748"],
      [8, "3"],
      [14, "T"],
      [16, ocorrencia],
      [38, nossoNumero.padEnd(20)],
      [82, n(pagoCentavos, 15)],
    ]),
    linhaFixa(240, [
      [1, "748"],
      [8, "3"],
      [14, "U"],
      [16, ocorrencia],
      [78, n(pagoCentavos, 15)],
      [138, "17112026"],
      [146, "18112026"],
    ]),
    linhaFixa(240, [
      [1, "748"],
      [8, "9"],
    ]),
  ].join("\r\n");
}

describe("conciliação por retorno CNAB", () => {
  it("exige sessão e grava por empresa: a outra empresa não vê as linhas", async () => {
    const { app, h } = await montar();
    expect(
      (await app.inject({ method: "POST", url: "/api/admin/razao/conciliacao/upload-cnab", payload: {} })).statusCode,
    ).toBe(401);
    const conta = (
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/contas-bancarias",
        headers: h,
        payload: { nome: "Cobrança", banco: "Banco 748" },
      })
    ).json();
    const imp = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-cnab",
      headers: h,
      payload: { contaId: conta.id, conteudo: retornoCnab240("123", 10000) },
    });
    expect(imp.json()).toMatchObject({ layout: "cnab240", importadas: 1 });
    const outra = (
      await app.inject({ url: "/api/admin/razao/conciliacao/linhas", headers: { authorization: "Bearer outra" } })
    ).json();
    expect(outra).toEqual([]);
  });

  it("sugere pelo nosso número, não baixa sozinho e concilia quando a equipe confirma", async () => {
    const { app, h } = await montar();
    const conta = (
      await app.inject({
        method: "POST",
        url: "/api/admin/razao/contas-bancarias",
        headers: h,
        payload: { nome: "Cobrança", banco: "Banco 748" },
      })
    ).json();
    const criar = async (valor: number, documentoRef: string) =>
      (
        await app.inject({
          method: "POST",
          url: "/api/admin/razao/lancamentos",
          headers: h,
          payload: {
            tipo: "receita",
            categoria: "Serviços prestados",
            descricao: faker.commerce.productName(),
            valor,
            vencimento: "2026-10-01",
            documentoRef,
          },
        })
      ).json().lancamentos[0];
    // Mesmo valor nos dois: só o nosso número diz qual é o título.
    await criar(250.5, "000999");
    const alvo = await criar(250.5, "000123");
    const imp = await app.inject({
      method: "POST",
      url: "/api/admin/razao/conciliacao/upload-cnab",
      headers: h,
      payload: {
        contaId: conta.id,
        conteudo: [retornoCnab240("00000000000123", 25050), retornoCnab240("777", 1000, "02")].join("\r\n"),
      },
    });
    expect(imp.statusCode).toBe(200);
    expect(imp.json()).toMatchObject({ importadas: 1 });
    const linhas = (await app.inject({ url: "/api/admin/razao/conciliacao/linhas", headers: h })).json();
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({
      origemArquivo: "cnab240",
      dataTransacao: "2026-11-18",
      valor: 250.5,
      sugestaoLancamentoId: alvo.id,
      scoreConfianca: 100,
    });
    // Nada foi baixado só por importar.
    const antes = (await app.inject({ url: "/api/admin/razao/lancamentos?status=pago", headers: h })).json();
    expect(antes).toEqual([]);
    const r = await app.inject({
      method: "POST",
      url: `/api/admin/razao/conciliacao/linhas/${encodeURIComponent(linhas[0].id)}/conciliar`,
      headers: h,
      payload: { lancamentoId: alvo.id },
    });
    expect(r.statusCode).toBe(200);
    const pagos = (await app.inject({ url: "/api/admin/razao/lancamentos?status=pago", headers: h })).json();
    expect(pagos).toHaveLength(1);
    expect(pagos[0]).toMatchObject({ id: alvo.id, dataPagamento: "2026-11-18" });
    expect(pagos[0].autenticacaoBancaria).toMatch(/^CNAB /);
  });
});

describe("contraparte do grupo validada no cadastro de empresas", () => {
  it("recusa empresa que não é do grupo, aceita a que é e falha fechado se o cadastro cair", async () => {
    let cadastroFora = false;
    const { app, h } = await montar({
      empresasDoGrupo: async (tenant) => {
        if (cadastroFora) throw new Error("cadastro indisponível");
        return tenant === TENANT ? ["emp-a", "emp-b"] : [];
      },
    });
    const lancar = (contraparteGrupoEmpresaId: string) =>
      app.inject({
        method: "POST",
        url: "/api/admin/razao/lancamentos",
        headers: h,
        payload: {
          vencimento: "2026-11-10",
          descricao: faker.commerce.productName(),
          tipo: "receita",
          categoria: "Serviços prestados",
          valor: 10,
          contraparteGrupoEmpresaId,
        },
      });
    const fora = await lancar("emp-de-outro-grupo");
    expect(fora.statusCode).toBe(400);
    expect(fora.json().erro).toMatch(/não é do grupo/);
    expect((await lancar("emp-b")).statusCode).toBe(201);
    cadastroFora = true;
    expect((await lancar("emp-b")).statusCode).toBe(503);
  });
});

describe("consolidação com eliminação intercompany", () => {
  it("elimina o que uma empresa do grupo lançou contra a outra e monta o balancete do razão", async () => {
    const { app, h } = await montar();
    const outra = { authorization: "Bearer outra" };
    const adm = { authorization: "Bearer admin" };
    expect((await app.inject({ url: "/api/admin/razao/balancete-consolidado" })).statusCode).toBe(401);
    const lancar = (headers: Record<string, string>, payload: Record<string, unknown>) =>
      app.inject({
        method: "POST",
        url: "/api/admin/razao/lancamentos",
        headers,
        payload: { vencimento: "2026-11-10", descricao: faker.commerce.productName(), ...payload },
      });
    // Contraparte do grupo não pode ser a própria empresa.
    expect(
      (
        await lancar(h, {
          tipo: "receita",
          categoria: "Serviços prestados",
          valor: 1,
          contraparteGrupoEmpresaId: "emp-a",
        })
      ).statusCode,
    ).toBe(400);
    await lancar(h, { tipo: "receita", categoria: "Serviços prestados", valor: 500 });
    await lancar(h, {
      tipo: "receita",
      categoria: "Serviços prestados",
      valor: 100,
      contraparteGrupoEmpresaId: "emp-b",
    });
    await lancar(outra, {
      tipo: "despesa",
      categoria: "Repasses a técnicos e parceiros",
      valor: 80,
      contraparteGrupoEmpresaId: "emp-a",
    });

    const c = (await app.inject({ url: "/api/admin/razao/consolidado?mesAno=2026-11", headers: adm })).json();
    expect(c.totalSemEliminacao.faturamentoBruto).toBe(600);
    expect(c.total.faturamentoBruto).toBe(500);
    expect(c.total.lucroLiquido).toBe(500);
    expect(c.eliminacoes).toEqual([
      expect.objectContaining({
        receitaDe: "emp-a",
        despesaDe: "emp-b",
        receitaEliminada: 100,
        despesaEliminada: 80,
        divergencia: 20,
      }),
    ]);

    const b = (await app.inject({ url: "/api/admin/razao/balancete-consolidado?mesAno=2026-11", headers: adm })).json();
    const servicos = b.linhas.find((l: { categoria: string }) => l.categoria === "Serviços prestados");
    expect(servicos).toMatchObject({
      natureza: "credora",
      porEmpresa: { "emp-a": 600, "emp-b": 0 },
      soma: 600,
      eliminacao: 100,
      consolidado: 500,
    });
    const repasse = b.linhas.find((l: { categoria: string }) => l.categoria === "Repasses a técnicos e parceiros");
    expect(repasse).toMatchObject({ natureza: "devedora", soma: 80, eliminacao: 80, consolidado: 0 });
    expect(b.totais.credoras).toEqual({ soma: 600, eliminacao: 100, consolidado: 500 });
    expect(b.disponibilidades).toHaveLength(2);
  });
});
