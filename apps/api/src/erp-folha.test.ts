import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { calcularDigitosCnpj } from "@plataforma/modulo-sdk";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { ServicoEventosErp } from "./erp-eventos.ts";
import { calcularInss, calcularIrrf, conferirEstruturaEsocial, registrarFolhaErp } from "./erp-folha.ts";
import { resolverSiteErp, sessoesErp, TENANT_ERP } from "./erp-operacao-teste.ts";
import type { LancamentoErp } from "./erp-razao.ts";
import { ServicoTrilhaErp } from "./erp-trilha.ts";

/** CPF sintético com dígitos verificadores corretos. */
function cpfSintetico() {
  const n = faker.string.numeric(9).split("").map(Number);
  const dv = (base: number[]) => {
    const s = base.reduce((acc, d, i) => acc + d * (base.length + 1 - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  n.push(dv(n));
  n.push(dv(n));
  return n.join("");
}
const cnpjSintetico = () => {
  const b = faker.string.numeric(12);
  return b + calcularDigitosCnpj(b);
};

// Tabelas sintéticas de teste (valores redondos para conferir a conta), cadastradas como a equipe faria.
const TABELA_INSS = {
  tipo: "inss",
  vigenciaInicio: "2026-01-01",
  fonte: "Tabela sintética de teste (portaria fictícia)",
  faixasInss: [
    { ateCentavos: 100000, aliquota: 0.075 },
    { ateCentavos: 200000, aliquota: 0.09 },
    { ateCentavos: 300000, aliquota: 0.12 },
    { ateCentavos: 400000, aliquota: 0.14 },
  ],
};
const TABELA_IRRF = {
  tipo: "irrf",
  vigenciaInicio: "2026-01-01",
  fonte: "Tabela sintética de teste (lei fictícia)",
  faixasIrrf: [
    { ateCentavos: 200000, aliquota: 0, deducaoCentavos: 0 },
    { ateCentavos: 300000, aliquota: 0.1, deducaoCentavos: 20000 },
    { ateCentavos: null, aliquota: 0.2, deducaoCentavos: 50000 },
  ],
  deducaoDependenteCentavos: 10000,
};

const receita = (valor: number, categoria: string, dataPagamento: string) =>
  ({ tipo: "receita", status: "pago", valor, categoria, dataPagamento, rateios: [] }) as unknown as LancamentoErp;

async function montar() {
  const app = Fastify();
  const lancarRazao = vi.fn(async () => ({}));
  const deps = {
    repositorio: new RegistrosMemoria(),
    resolverSite: resolverSiteErp,
    sessao: sessoesErp,
    agora: () => new Date("2026-11-29T15:00:00Z"),
    lancarRazao,
    lancamentosRazao: async () => [
      receita(800, "Venda de mercadorias", "2026-11-10"),
      receita(200, "Venda de mercadorias", "2026-11-20"),
      receita(5000, "Venda de mercadorias", "2026-10-20"),
      receita(9000, "Aluguéis e taxa de administração", "2026-11-05"),
    ],
  };
  const trilha = new ServicoTrilhaErp(deps);
  const eventos = new ServicoEventosErp(deps);
  await registrarFolhaErp(app, deps, trilha, eventos);
  return { app, lancarRazao, eventos };
}

const adm = { authorization: "Bearer adm" };
const P = "/api/admin/erp/folha";

describe("folha gravada por competência", () => {
  it("exige sessão e permissão de folha (operador financeiro não vê salário)", async () => {
    const { app } = await montar();
    for (const url of [`${P}/tabelas`, `${P}/colaboradores`, `${P}/competencias`]) {
      expect((await app.inject({ url })).statusCode, url).toBe(401);
      expect((await app.inject({ url, headers: { authorization: "Bearer fin" } })).statusCode, url).toBe(403);
    }
  });

  it("INSS progressivo e IRRF pela tabela cadastrada", () => {
    // 1000×7,5% + 1000×9% + 500×12% = 75 + 90 + 60 = R$ 225
    expect(calcularInss(250000, TABELA_INSS.faixasInss)).toBe(22500);
    // Acima do teto não incide: 75 + 90 + 120 + 140 = R$ 425
    expect(calcularInss(900000, TABELA_INSS.faixasInss)).toBe(42500);
    const t = { ...TABELA_IRRF, descontoSimplificadoCentavos: null, redutor: null };
    // base = 2500 − 225 − 1 dependente (100) = 2175; 2175 × 10% − 200 = 17,50
    expect(calcularIrrf(250000, 22500, 1, t)).toEqual({ base: 217500, imposto: 1750 });
    // Redutor: rendimento até a isenção zera o imposto.
    expect(
      calcularIrrf(250000, 22500, 1, {
        ...t,
        redutor: { isencaoAteCentavos: 300000, faixaAteCentavos: 400000, constanteCentavos: 0, fator: 0 },
      }).imposto,
    ).toBe(0);
  });

  it("sem tabela vigente não calcula; com tabelas, calcula, fecha, lança no razão e gera o eSocial", async () => {
    const { app, lancarRazao, eventos } = await montar();
    const cnpj = cnpjSintetico();
    const folha = { competencia: "2026-11", cnpjEmpregador: cnpj, dataPagamento: "2026-12-05" };
    const cpf = cpfSintetico();
    const col = await app.inject({
      method: "POST",
      url: `${P}/colaboradores`,
      headers: adm,
      payload: {
        nome: faker.person.fullName(),
        cpf,
        // Matrícula com caracteres reservados do XML: precisa sair escapada no eSocial.
        matricula: "0001<A&B>",
        cargo: "Vendedor",
        admissao: "2025-03-01",
        salarioBaseCentavos: 245000,
        dependentesIrrf: 1,
        comissao: { percentual: 5, categorias: ["Venda de mercadorias"] },
      },
    });
    expect(col.statusCode).toBe(201);
    expect(JSON.stringify(col.json())).not.toContain(cpf);
    const semTabela = await app.inject({ method: "POST", url: `${P}/competencias`, headers: adm, payload: folha });
    expect(semTabela.statusCode).toBe(409);
    expect(semTabela.json().erro).toContain("não cadastrada");
    for (const t of [TABELA_INSS, TABELA_IRRF])
      expect((await app.inject({ method: "POST", url: `${P}/tabelas`, headers: adm, payload: t })).statusCode).toBe(
        201,
      );
    const calc = await app.inject({ method: "POST", url: `${P}/competencias`, headers: adm, payload: folha });
    expect(calc.statusCode).toBe(201);
    const [linha] = calc.json().folha.linhas;
    // Comissão: 5% de (800 + 200) das vendas pagas em 11/2026 = R$ 50
    expect(linha).toMatchObject({
      baseComissaoCentavos: 100000,
      comissaoCentavos: 5000,
      brutoCentavos: 250000,
      inssCentavos: 22500,
      irrfCentavos: 1750,
      liquidoCentavos: 225750,
    });
    expect(calc.json().folha.tabelas.inss.fonte).toContain("sintética");
    const antes = await app.inject({ url: `${P}/competencias/2026-11/esocial`, headers: adm });
    expect(antes.statusCode).toBe(409);
    // Razão fora do ar: a folha não fecha sem o lançamento (fica calculada para tentar de novo).
    lancarRazao.mockRejectedValueOnce(new Error("razão indisponível"));
    const semRazao = await app.inject({ method: "POST", url: `${P}/competencias/2026-11/fechar`, headers: adm });
    expect(semRazao.statusCode).toBe(503);
    expect(semRazao.json().erro).toContain("não foi fechada");
    expect((await app.inject({ url: `${P}/competencias/2026-11`, headers: adm })).json().folha).toMatchObject({
      status: "calculada",
      razaoLancado: false,
    });
    const fechar = await app.inject({ method: "POST", url: `${P}/competencias/2026-11/fechar`, headers: adm });
    expect(fechar.json().folha).toMatchObject({ status: "fechada", razaoLancado: true });
    expect(lancarRazao).toHaveBeenCalledWith(
      TENANT_ERP,
      "emp-a",
      expect.objectContaining({
        chave: "folha:2026-11",
        tipo: "despesa",
        valor: 2500,
        categoria: "Salários e encargos",
      }),
    );
    expect(
      (await app.inject({ method: "POST", url: `${P}/competencias`, headers: adm, payload: folha })).statusCode,
    ).toBe(409);
    const es = (await app.inject({ url: `${P}/competencias/2026-11/esocial`, headers: adm })).json();
    expect(es.eventos.map((e: { evento: string }) => e.evento)).toEqual(["S-1200", "S-1210"]);
    expect(es.validacao).toMatchObject({ estruturaOk: true, erros: [] });
    expect(es.transmissao).toEqual({ realizada: false, situacao: "depende do certificado A1 e da decisão de escopo" });
    expect(es.eventos[0].xml).toContain("<vrRubr>2450.00</vrRubr>");
    expect(es.eventos[1].xml).toContain("<vrLiq>2257.50</vrLiq>");
    for (const e of es.eventos as { xml: string }[]) {
      expect(e.xml).not.toContain("0001<A&B>");
      expect(e.xml).toContain("<ideDmDev>2026110001&#60;A&#38;B&#62;</ideDmDev>");
    }
    expect((await eventos.listar(TENANT_ERP, "emp-a")).map((e) => e.tipo)).toEqual(["erp.folha.fechada"]);
  });

  it("rejeita tabela sem fonte ou com faixas fora de ordem", async () => {
    const { app } = await montar();
    const semFonte = await app.inject({
      method: "POST",
      url: `${P}/tabelas`,
      headers: adm,
      payload: { ...TABELA_INSS, fonte: "" },
    });
    expect(semFonte.statusCode).toBe(400);
    const fora = await app.inject({
      method: "POST",
      url: `${P}/tabelas`,
      headers: adm,
      payload: {
        ...TABELA_INSS,
        faixasInss: [
          { ateCentavos: 200000, aliquota: 0.1 },
          { ateCentavos: 100000, aliquota: 0.2 },
        ],
      },
    });
    expect(fora.statusCode).toBe(400);
  });

  it("isola colaboradores e folhas por empresa", async () => {
    const { app } = await montar();
    await app.inject({
      method: "POST",
      url: `${P}/colaboradores`,
      headers: adm,
      payload: {
        nome: faker.person.fullName(),
        cpf: cpfSintetico(),
        matricula: "9",
        cargo: "Auxiliar",
        admissao: "2025-01-01",
        salarioBaseCentavos: 150000,
      },
    });
    const outra = { authorization: "Bearer outra" };
    expect((await app.inject({ url: `${P}/colaboradores`, headers: outra })).json().colaboradores).toEqual([]);
    expect((await app.inject({ url: `${P}/competencias/2026-11`, headers: outra })).statusCode).toBe(404);
  });

  it("a conferência de estrutura aponta CPF e período inválidos", () => {
    const xml =
      '<eSocial><evtPgtos Id="ID1"><ideEvento><perApur>2026-13</perApur></ideEvento><ideEmpregador><nrInsc>123</nrInsc></ideEmpregador><ideBenef><cpfBenef>1</cpfBenef><infoPgto><dtPgto>2026-12-05</dtPgto><vrLiq>10</vrLiq></infoPgto></ideBenef></evtPgtos></eSocial>';
    const erros = conferirEstruturaEsocial("S-1210", xml);
    expect(erros.join(" ")).toMatch(/perApur/);
    expect(erros.join(" ")).toMatch(/CPF/);
    expect(erros.join(" ")).toMatch(/vrLiq/);
  });
});
