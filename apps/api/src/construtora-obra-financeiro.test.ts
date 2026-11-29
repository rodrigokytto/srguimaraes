import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { calcularDigitosCnpj } from "@plataforma/modulo-sdk";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { type IndicadoresObraFinanceiro, registrarConstrutoraObraFinanceiro } from "./construtora-obra-financeiro.ts";
import { ServicoRazao } from "./erp-razao.ts";

const TENANT_A = "33333333-3333-4333-8333-333333333333";
const TENANT_B = "44444444-4444-4444-8444-444444444444";

function cnpjSintetico() {
  const base = `${faker.string.numeric(8)}0001`;
  return base + calcularDigitosCnpj(base);
}

const sessoes: Record<string, Sessao> = {
  "Bearer eng": { tenantId: TENANT_A, usuarioId: "u-eng", permissoes: ["construtora.orcar"], site: "a", expiraEm: 0 },
  "Bearer leitor": { tenantId: TENANT_A, usuarioId: "u-l", permissoes: ["construtora.ler"], site: "a", expiraEm: 0 },
  "Bearer sem": { tenantId: TENANT_A, usuarioId: "u-s", permissoes: ["imoveis.ver"], site: "a", expiraEm: 0 },
  "Bearer outra": { tenantId: TENANT_B, usuarioId: "u-b", permissoes: ["*"], site: "b", expiraEm: 0 },
};

const curva: IndicadoresObraFinanceiro["curva"] = [
  { data: "2026-10-01", previstoCentavos: 0 },
  { data: "2026-10-15", previstoCentavos: 400_000 },
  { data: "2026-11-30", previstoCentavos: 1_000_000 },
  { data: "2026-12-31", previstoCentavos: 2_000_000 },
];

async function montar() {
  const app = Fastify();
  const dados = new RegistrosMemoria();
  const construtora = new RegistrosMemoria();
  const razao = new ServicoRazao({
    repositorio: dados,
    resolverSite: async () => null,
    sessao: async () => null,
    agora: () => new Date("2026-12-05T15:00:00Z"),
  });
  const obrasPorEmpresa: Record<string, { id: string; codigo: string; nome: string; status: string }[]> = {
    "emp-a": [{ id: "obra-1", codigo: "OB-01", nome: "Residencial teste", status: "em_andamento" }],
    "emp-b": [{ id: "obra-b", codigo: "OB-B", nome: "Obra da outra", status: "em_andamento" }],
  };
  await registrarConstrutoraObraFinanceiro(app, {
    repositorio: construtora,
    sessao: async (cab) => (cab ? (sessoes[cab] ?? null) : null),
    empresa: async (s) => ({ id: s.tenantId === TENANT_A ? "emp-a" : "emp-b", nome: "Construtora" }),
    obras: {
      listar: async (_t, e) => obrasPorEmpresa[e] ?? [],
      indicadores: async () => ({
        evm: { ontCentavos: 2_000_000, percentualPrevisto: 50, percentualRealizado: 40, dataStatus: "2026-12-05" },
        curva,
        avisos: [],
      }),
    },
    razao: {
      lancar: (t, e, l) => razao.lancar(t, e, l),
      lancamentosDoCentro: (t, e, c) => razao.lancamentosDoCentro(t, e, c),
      salvarCentro: (t, e, c) => razao.salvarCentro(t, e, c),
      mudarStatus: (t, e, a, id, c) => razao.mudarStatus(t, e, a, id, c),
    },
    agora: () => new Date("2026-12-05T15:00:00Z"),
  });
  return { app, razao };
}

const eng = { authorization: "Bearer eng" };

describe("pagar e receber da obra no razão do ERP (item 26)", () => {
  it("exige sessão e permissão", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/construtora/financeiro/centros-custo" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/api/construtora/obras/obra-1/financeiro" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/construtora/obras/obra-1/financeiro", headers: { authorization: "Bearer sem" } }))
        .statusCode,
    ).toBe(403);
    const leitorGrava = await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/titulos",
      headers: { authorization: "Bearer leitor" },
      payload: { tipo: "pagar", descricao: "Cimento", valorCentavos: 100, vencimento: "2026-12-10" },
    });
    expect(leitorGrava.statusCode).toBe(403);
  });

  it("começa sem lançamento (sem curva fixa) e lança títulos no centro de custo da obra", async () => {
    const { app, razao } = await montar();
    const vazio = (await app.inject({ url: "/api/construtora/obras/obra-1/financeiro", headers: eng })).json();
    expect(vazio.titulos).toEqual([]);
    expect(vazio.resumo.pagoCentavos).toBe(0);
    expect(vazio.curvaS.map((p: { realizadoCentavos: number | null }) => p.realizadoCentavos)).toEqual([0, 0, 0, null]);

    const fornecedor = faker.company.name();
    const pagar = await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/titulos",
      headers: eng,
      payload: {
        tipo: "pagar",
        descricao: "Concreto usinado",
        valorCentavos: 300_000,
        vencimento: "2026-10-10",
        pago: true,
        dataPagamento: "2026-10-12",
        contraparteNome: fornecedor,
      },
    });
    expect(pagar.statusCode).toBe(201);
    const pendente = (
      await app.inject({
        method: "POST",
        url: "/api/construtora/obras/obra-1/titulos",
        headers: eng,
        payload: { tipo: "pagar", descricao: "Aço", valorCentavos: 150_000, vencimento: "2026-12-20" },
      })
    ).json().lancamento;
    await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/titulos",
      headers: eng,
      payload: { tipo: "receber", descricao: "Parcela unidade 01", valorCentavos: 500_000, vencimento: "2026-11-05" },
    });

    // O lançamento está no razão do ERP, com o centro de custo da obra.
    const noRazao = await razao.lancamentos(TENANT_A, "emp-a");
    expect(noRazao).toHaveLength(3);
    expect(noRazao.every((l) => l.rateios[0]?.centroCustoId === "cc-obra-obra-1")).toBe(true);
    expect(noRazao.find((l) => l.contraparteNome === fornecedor)?.status).toBe("pago");
    expect((await razao.centros(TENANT_A, "emp-a")).map((c) => c.id)).toEqual(["cc-obra-obra-1"]);

    const baixa = await app.inject({
      method: "POST",
      url: `/api/construtora/obras/obra-1/titulos/${pendente.id}/baixar`,
      headers: eng,
      payload: { dataPagamento: "2026-11-20" },
    });
    expect(baixa.statusCode).toBe(200);

    const f = (await app.inject({ url: "/api/construtora/obras/obra-1/financeiro", headers: eng })).json();
    expect(f.resumo).toMatchObject({
      orcadoCentavos: 2_000_000,
      pagoCentavos: 450_000,
      aPagarCentavos: 0,
      aReceberCentavos: 500_000,
      avancoFinanceiroPct: 22.5,
    });
    expect(f.curvaS).toEqual([
      { data: "2026-10-01", previstoCentavos: 0, realizadoCentavos: 0 },
      { data: "2026-10-15", previstoCentavos: 400_000, realizadoCentavos: 300_000 },
      { data: "2026-11-30", previstoCentavos: 1_000_000, realizadoCentavos: 450_000 },
      { data: "2026-12-31", previstoCentavos: 2_000_000, realizadoCentavos: null },
    ]);
    const cc = (await app.inject({ url: "/api/construtora/financeiro/centros-custo", headers: eng })).json();
    expect(cc.centrosCusto).toHaveLength(1);
    expect(cc.centrosCusto[0]).toMatchObject({ centroCustoId: "cc-obra-obra-1", pagoCentavos: 450_000 });
  });

  it("isola as empresas: outra construtora não vê nem lança na obra", async () => {
    const { app } = await montar();
    const outra = { authorization: "Bearer outra" };
    expect((await app.inject({ url: "/api/construtora/obras/obra-1/financeiro", headers: outra })).statusCode).toBe(
      404,
    );
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/titulos",
      headers: outra,
      payload: { tipo: "pagar", descricao: "Invasão", valorCentavos: 100, vencimento: "2026-12-10" },
    });
    expect(r.statusCode).toBe(404);
    const cc = (await app.inject({ url: "/api/construtora/financeiro/centros-custo", headers: outra })).json();
    expect(cc.centrosCusto.map((c: { obraId: string }) => c.obraId)).toEqual(["obra-b"]);
  });
});

describe("RET por obra com DARF e provisão no razão (item 27)", () => {
  it("exige sessão, permissão e patrimônio de afetação configurado", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/construtora/obras/obra-1/ret" })).statusCode).toBe(401);
    const leitor = { authorization: "Bearer leitor" };
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/construtora/obras/obra-1/ret/apurar",
          headers: leitor,
          payload: { competencia: "2026-11" },
        })
      ).statusCode,
    ).toBe(403);
    const sem = await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/ret/apurar",
      headers: eng,
      payload: { competencia: "2026-11" },
    });
    expect(sem.statusCode).toBe(409);
    const cnpjRuim = await app.inject({
      method: "PUT",
      url: "/api/construtora/obras/obra-1/ret/afetacao",
      headers: eng,
      payload: { cnpj: "11111111111111", regime: "ret_geral_4pct" },
    });
    expect(cnpjRuim.statusCode).toBe(400);
  });

  it("apura 4% sobre as receitas recebidas gravadas, grava por competência e lança a provisão no razão", async () => {
    const { app, razao } = await montar();
    const cnpj = cnpjSintetico();
    expect(
      (
        await app.inject({
          method: "PUT",
          url: "/api/construtora/obras/obra-1/ret/afetacao",
          headers: eng,
          payload: { cnpj, regime: "ret_geral_4pct" },
        })
      ).statusCode,
    ).toBe(200);
    for (const [valorCentavos, dataPagamento] of [
      [10_000_000, "2026-11-05"],
      [5_000_000, "2026-11-28"],
      [7_000_000, "2026-10-30"],
    ] as const)
      await app.inject({
        method: "POST",
        url: "/api/construtora/obras/obra-1/titulos",
        headers: eng,
        payload: {
          tipo: "receber",
          descricao: "Parcela recebida",
          valorCentavos,
          vencimento: dataPagamento,
          pago: true,
          dataPagamento,
        },
      });
    // Receita pendente não entra na base.
    await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/titulos",
      headers: eng,
      payload: { tipo: "receber", descricao: "Parcela a vencer", valorCentavos: 9_000_000, vencimento: "2026-11-20" },
    });
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/ret/apurar",
      headers: eng,
      payload: { competencia: "2026-11" },
    });
    expect(r.statusCode).toBe(200);
    const a = r.json().apuracao;
    expect(a.baseCentavos).toBe(15_000_000);
    expect(a.totalCentavos).toBe(600_000);
    expect(a.tributos).toEqual({
      irpjCentavos: 189_000,
      csllCentavos: 99_000,
      pisCentavos: 55_500,
      cofinsCentavos: 256_500,
    });
    expect(a.darf).toMatchObject({
      codigoReceita: "4095",
      cnpj,
      vencimento: "2026-12-18",
      periodoApuracao: "2026-11-30",
    });

    const provisao = (await razao.lancamentos(TENANT_A, "emp-a")).find((l) => l.id === a.lancamentoRazaoId);
    expect(provisao).toMatchObject({
      tipo: "despesa",
      valor: 6000,
      status: "pendente",
      categoria: "RET do patrimônio de afetação",
      vencimento: "2026-12-18",
      competencia: "2026-11-01",
    });
    expect(provisao?.rateios[0]?.centroCustoId).toBe("cc-obra-obra-1");
    const dre = await razao.dre(TENANT_A, "emp-a", "2026-11");
    expect(dre.deducoes).toBe(6000);

    // Reapurar não duplica a provisão; a competência fica gravada.
    await app.inject({
      method: "POST",
      url: "/api/construtora/obras/obra-1/ret/apurar",
      headers: eng,
      payload: { competencia: "2026-11" },
    });
    expect((await razao.lancamentos(TENANT_A, "emp-a")).filter((l) => l.origem === "construtora-ret")).toHaveLength(1);
    const lista = (await app.inject({ url: "/api/construtora/obras/obra-1/ret", headers: eng })).json();
    expect(lista.afetacao.cnpj).toBe(cnpj);
    expect(lista.apuracoes.map((x: { competencia: string }) => x.competencia)).toEqual(["2026-11"]);

    // Competência aberta não é apurada; DARF pago bloqueia o recálculo.
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/construtora/obras/obra-1/ret/apurar",
          headers: eng,
          payload: { competencia: "2026-12" },
        })
      ).statusCode,
    ).toBe(409);
    await razao.mudarStatus(TENANT_A, "emp-a", "u", a.lancamentoRazaoId, {
      status: "pago",
      dataPagamento: "2026-12-18",
    });
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/construtora/obras/obra-1/ret/apurar",
          headers: eng,
          payload: { competencia: "2026-11" },
        })
      ).statusCode,
    ).toBe(409);

    // Outra empresa não vê a apuração.
    const outra = await app.inject({
      url: "/api/construtora/obras/obra-1/ret",
      headers: { authorization: "Bearer outra" },
    });
    expect(outra.statusCode).toBe(404);
  });

  it("competência sem recebimento apura zero e não lança provisão", async () => {
    const { app, razao } = await montar();
    await app.inject({
      method: "PUT",
      url: "/api/construtora/obras/obra-1/ret/afetacao",
      headers: eng,
      payload: { cnpj: cnpjSintetico(), regime: "ret_social_1pct" },
    });
    const a = (
      await app.inject({
        method: "POST",
        url: "/api/construtora/obras/obra-1/ret/apurar",
        headers: eng,
        payload: { competencia: "2026-09" },
      })
    ).json().apuracao;
    expect(a.totalCentavos).toBe(0);
    expect(a.lancamentoRazaoId).toBeNull();
    expect(await razao.lancamentos(TENANT_A, "emp-a")).toEqual([]);
  });
});
