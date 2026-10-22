import { describe, expect, it } from "vitest";
import { calcularCpm, ErroCronograma } from "./cpm.ts";
import { calcularEvm, curvaS } from "./evm.ts";
import { calcularBdi, comBdi, corrigirIncc, simularFinanciamento, taxaMensalEquivalente } from "./financeiro.ts";

describe("caminho crítico (CPM)", () => {
  // Grafo de livro: A(3) → B(2), C(4); B → D(5); C → E(2); D, E → F(3).
  const grafo = [
    { id: "A", duracao: 3, predecessoras: [] },
    { id: "B", duracao: 2, predecessoras: ["A"] },
    { id: "C", duracao: 4, predecessoras: ["A"] },
    { id: "D", duracao: 5, predecessoras: ["B"] },
    { id: "E", duracao: 2, predecessoras: ["C"] },
    { id: "F", duracao: 3, predecessoras: ["D", "E"] },
  ];

  it("calcula datas cedo/tarde, folgas e o caminho crítico conferidos à mão", () => {
    const r = calcularCpm(grafo);
    expect(r.duracao).toBe(13);
    const t = (id: string) => r.tarefas.get(id);
    expect(t("A")).toMatchObject({ ic: 0, tc: 3, it: 0, tt: 3, folgaTotal: 0, folgaLivre: 0, critica: true });
    expect(t("B")).toMatchObject({ ic: 3, tc: 5, it: 3, tt: 5, folgaTotal: 0 });
    expect(t("C")).toMatchObject({ ic: 3, tc: 7, it: 4, tt: 8, folgaTotal: 1, folgaLivre: 0, critica: false });
    expect(t("D")).toMatchObject({ ic: 5, tc: 10, it: 5, tt: 10, folgaTotal: 0 });
    expect(t("E")).toMatchObject({ ic: 7, tc: 9, it: 8, tt: 10, folgaTotal: 1, folgaLivre: 1 });
    expect(t("F")).toMatchObject({ ic: 10, tc: 13, it: 10, tt: 13, folgaTotal: 0 });
    expect(r.caminhoCritico).toEqual(["A", "B", "D", "F"]);
  });

  it("recusa ciclo de dependência mostrando o círculo, autodependência e predecessora inexistente", () => {
    const ciclo = [
      { id: "a", nome: "Fundação", duracao: 2, predecessoras: ["c"] },
      { id: "b", nome: "Estrutura", duracao: 2, predecessoras: ["a"] },
      { id: "c", nome: "Alvenaria", duracao: 2, predecessoras: ["b"] },
      { id: "d", nome: "Pintura", duracao: 2, predecessoras: [] },
    ];
    expect(() => calcularCpm(ciclo)).toThrow(ErroCronograma);
    expect(() => calcularCpm(ciclo)).toThrow(/Dependência circular: .*Fundação.*Estrutura.*Alvenaria/);
    expect(() => calcularCpm([{ id: "x", duracao: 1, predecessoras: ["x"] }])).toThrow("não pode depender de si mesma");
    expect(() => calcularCpm([{ id: "x", duracao: 1, predecessoras: ["y"] }])).toThrow("Predecessora inexistente");
    expect(() => calcularCpm([{ id: "x", duracao: 1.5, predecessoras: [] }])).toThrow("Duração inválida");
  });

  it("marco de duração zero e tarefas paralelas", () => {
    const r = calcularCpm([
      { id: "inicio", duracao: 0, predecessoras: [] },
      { id: "p1", duracao: 4, predecessoras: ["inicio"] },
      { id: "p2", duracao: 6, predecessoras: ["inicio"] },
    ]);
    expect(r.duracao).toBe(6);
    expect(r.tarefas.get("p1")?.folgaTotal).toBe(2);
    expect(r.caminhoCritico).toEqual(["inicio", "p2"]);
  });
});

describe("BDI, INCC e financiamento", () => {
  it("BDI composto pela fórmula do TCU", () => {
    // ((1 + 0,05 + 0,01 + 0,005 + 0,01) × 1,01 × 1,08 / 0,94) − 1 = 24,7457%
    expect(
      calcularBdi({
        administracao: 5,
        seguro: 1,
        garantia: 0.5,
        risco: 1,
        despesasFinanceiras: 1,
        tributos: 6,
        lucro: 8,
      }),
    ).toBe(24.7457);
    expect(comBdi(100_000, 24.7457)).toBe(124_746);
  });

  it("corrige parcela pelo INCC do mês anterior ao vencimento e marca índice provisório", () => {
    const indices = [
      { mes: "2026-01", indice: 1000 },
      { mes: "2026-02", indice: 1005 },
      { mes: "2026-03", indice: 1012 },
    ];
    // Vence em março: índice de fevereiro → 1005/1000.
    expect(corrigirIncc(100_000, "2026-01", "2026-03-10", indices)).toMatchObject({
      valorCentavos: 100_500,
      fator: 1.005,
      mesIndice: "2026-02",
      provisorio: false,
    });
    expect(corrigirIncc(100_000, "2026-01", "2026-04-10", indices).valorCentavos).toBe(101_200);
    // Abril ainda não informado: usa março e avisa.
    expect(corrigirIncc(100_000, "2026-01", "2026-05-10", indices)).toMatchObject({
      valorCentavos: 101_200,
      mesIndice: "2026-03",
      provisorio: true,
    });
    // Vencimento no próprio mês-base (ou antes): sem correção.
    expect(corrigirIncc(100_000, "2026-01", "2026-02-05", indices).valorCentavos).toBe(100_000);
  });

  it("Price: R$ 100.000 a 1% a.m. em 12 meses dá prestação de R$ 8.884,88", () => {
    const f = simularFinanciamento(10_000_000, 0.01, 12, "price");
    expect(f.primeiraParcelaCentavos).toBe(888_488);
    expect(f.parcelas.slice(0, 11).every((p) => p.parcelaCentavos === 888_488)).toBe(true);
    expect(f.parcelas.at(-1)?.saldoCentavos).toBe(0);
    expect(f.parcelas.reduce((s, p) => s + p.amortizacaoCentavos, 0)).toBe(10_000_000);
    // 12 × 8.884,88 − 100.000 = 6.618,56; a última absorve 3 centavos de arredondamento.
    expect(f.totalJurosCentavos).toBe(661_853);
  });

  it("SAC: amortização constante, juros totais = PV × i × (n + 1) / 2", () => {
    const f = simularFinanciamento(10_000_000, 0.01, 12, "sac");
    expect(f.primeiraParcelaCentavos).toBe(933_333); // 8.333,33 + 1.000,00
    expect(f.parcelas[1]?.jurosCentavos).toBe(91_667); // 1% de 91.666,67
    expect(f.totalJurosCentavos).toBe(650_000); // 100.000 × 0,01 × 13 / 2
    expect(f.parcelas.at(-1)?.saldoCentavos).toBe(0);
    expect(f.parcelas.at(-1)?.amortizacaoCentavos).toBe(833_337);
  });

  it("taxa anual efetiva vira mensal equivalente", () => {
    expect(taxaMensalEquivalente(12.682503)).toBeCloseTo(0.01, 8);
    expect(simularFinanciamento(120_000, 0, 12, "price").primeiraParcelaCentavos).toBe(10_000);
  });
});

describe("curva S e EVM", () => {
  // Etapa E1 (R$ 10.000) com a tarefa A de 10 dias a partir de 01/01; etapa E2 (R$ 20.000) com B
  // de 10 dias a partir de 11/01. Status em 15/01: A 100% planejada, B 5/10 = 50%.
  const entrada = {
    tarefas: [
      { etapaId: "E1", inicio: "2026-01-01", duracao: 10 },
      { etapaId: "E2", inicio: "2026-01-11", duracao: 10 },
    ],
    valorEtapas: { E1: 1_000_000, E2: 2_000_000 },
    medicoes: [
      { data: "2026-01-10", valorCentavos: 1_000_000 }, // A 100%
      { data: "2026-01-15", valorCentavos: 600_000 }, // B 30%
      { data: "2026-01-20", valorCentavos: 900_000 }, // depois da data de status: fora
    ],
    custos: [
      { data: "2026-01-05", valorCentavos: 1_100_000 },
      { data: "2026-01-14", valorCentavos: 700_000 },
    ],
    dataStatus: "2026-01-15",
  };

  it("VP, VA, CR, IDC, IDP e EAC conferidos à mão", () => {
    const e = calcularEvm(entrada);
    expect(e.ontCentavos).toBe(3_000_000);
    expect(e.vpCentavos).toBe(2_000_000); // 10.000 + 20.000 × 50%
    expect(e.vaCentavos).toBe(1_600_000);
    expect(e.crCentavos).toBe(1_800_000);
    expect(e.vcCentavos).toBe(-200_000);
    expect(e.vprCentavos).toBe(-400_000);
    expect(e.idc).toBe(0.8889); // 16.000 / 18.000
    expect(e.idp).toBe(0.8); // 16.000 / 20.000
    expect(e.eacCentavos).toBe(3_375_000); // 30.000 / (16/18) = 33.750
    expect(e.etcCentavos).toBe(1_575_000);
    expect(e.vtCentavos).toBe(-375_000);
    expect(e.percentualPrevisto).toBe(66.6667);
    expect(e.percentualRealizado).toBe(53.3333);
  });

  it("curva S semanal: previsto acumulado chega ao ONT e realizado para na data de status", () => {
    const c = curvaS(entrada);
    expect(c.map((p) => p.data)).toEqual(["2026-01-01", "2026-01-08", "2026-01-15", "2026-01-20"]);
    expect(c.map((p) => p.previstoCentavos)).toEqual([100_000, 800_000, 2_000_000, 3_000_000]);
    expect(c.map((p) => p.realizadoCentavos)).toEqual([0, 0, 1_600_000, null]);
    expect(c[2]?.custoRealCentavos).toBe(1_800_000);
  });

  it("sem custo real não inventa IDC nem EAC; etapa sem tarefa fica fora do VP e é avisada", () => {
    const e = calcularEvm({ ...entrada, custos: [], valorEtapas: { ...entrada.valorEtapas, E3: 500_000 } });
    expect(e.idc).toBeNull();
    expect(e.eacCentavos).toBeNull();
    expect(e.semCronogramaCentavos).toBe(500_000);
    expect(e.ontCentavos).toBe(3_500_000);
  });
});
