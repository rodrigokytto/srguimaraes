import { describe, expect, it } from "vitest";
import {
  type ArmacaoCatalogo,
  armacoesParecidas,
  calcularMetricas,
  crostonSba,
  inteligenciaEstoque,
  preverRecompra,
  recomendarArmacoes,
  simularCrediario,
} from "./inteligencia.ts";

const L1 = "00000000-0000-4000-8000-000000000001";
const L2 = "00000000-0000-4000-8000-000000000002";
const hoje = "2026-10-22";
const diasAtras = (n: number) => new Date(Date.parse(`${hoje}T15:00:00Z`) - n * 86_400_000).toISOString();

describe("estoque inteligente", () => {
  it("Croston/SBA prevê demanda intermitente sem inflar pelos zeros", () => {
    expect(crostonSba([0, 0, 0])).toBe(0);
    const f = crostonSba([0, 2, 0, 0, 2, 0, 0, 2, 0, 0, 2]);
    expect(f).toBeGreaterThan(0.5);
    expect(f).toBeLessThan(1);
  });

  it("aponta falta, parado e sugere transferir antes de comprar", () => {
    const produtos = [
      {
        id: "a",
        codigo: "ARM-A",
        descricao: "Armação A",
        tipo: "armacao" as const,
        custoCentavos: 10000,
        precoVendaCentavos: 30000,
        ativo: true,
      },
      {
        id: "b",
        codigo: "ARM-B",
        descricao: "Armação B",
        tipo: "armacao" as const,
        custoCentavos: 8000,
        precoVendaCentavos: 20000,
        ativo: true,
      },
    ];
    const movimentos = [];
    for (let s = 1; s <= 25; s++)
      movimentos.push({
        lojaId: L1,
        produtoId: "a",
        tipo: "venda" as const,
        quantidade: -1,
        referencia: `venda:${s}`,
        em: diasAtras(s * 7),
      });
    movimentos.push({
      lojaId: L2,
      produtoId: "a",
      tipo: "entrada" as const,
      quantidade: 10,
      referencia: "entrada",
      em: diasAtras(300),
    });
    movimentos.push({
      lojaId: L2,
      produtoId: "b",
      tipo: "entrada" as const,
      quantidade: 4,
      referencia: "entrada",
      em: diasAtras(250),
    });
    const r = inteligenciaEstoque({
      hoje,
      produtos,
      saldos: [
        { lojaId: L1, produtoId: "a", quantidade: 0 },
        { lojaId: L2, produtoId: "a", quantidade: 10 },
        { lojaId: L2, produtoId: "b", quantidade: 4 },
      ],
      movimentos,
    });
    const falta = r.itens.find((i) => i.lojaId === L1 && i.produtoId === "a")!;
    expect(falta.situacao).toBe("falta");
    expect(falta.demandaSemanal).toBeGreaterThan(0.8);
    const parado = r.itens.find((i) => i.lojaId === L2 && i.produtoId === "b")!;
    expect(parado).toMatchObject({ situacao: "parado", diasSemVenda: 250, valorParadoCentavos: 32000 });
    expect(r.transferencias).toEqual([
      expect.objectContaining({ produtoId: "a", origemId: L2, destinoId: L1, quantidade: expect.any(Number) }),
    ]);
    expect(r.transferencias[0]!.quantidade).toBeGreaterThanOrEqual(1);
    expect(r.itens[0]!.situacao).toBe("falta");
  });
});

describe("recompra preditiva", () => {
  it("usa o ritmo do próprio cliente e separa reativação", () => {
    const compras = [
      { pessoaId: "p1", lojaId: L1, criadaEm: diasAtras(800), status: "paga" as const, totalCentavos: 50000 },
      { pessoaId: "p1", lojaId: L1, criadaEm: diasAtras(400), status: "paga" as const, totalCentavos: 70000 },
      { pessoaId: "p2", lojaId: L1, criadaEm: diasAtras(60), status: "paga" as const, totalCentavos: 40000 },
      { pessoaId: "p3", lojaId: L2, criadaEm: diasAtras(1500), status: "paga" as const, totalCentavos: 30000 },
      { pessoaId: "p4", lojaId: L1, criadaEm: diasAtras(500), status: "cancelada" as const, totalCentavos: 30000 },
    ];
    const r = preverRecompra({ hoje, compras });
    expect(r.map((x) => [x.pessoaId, x.momento])).toEqual([
      ["p1", "agora"],
      ["p3", "reativar"],
      ["p2", "cedo"],
    ]);
    expect(r[0]).toMatchObject({ intervaloTipicoDias: 400, compras: 2, ticketMedioCentavos: 60000 });
    expect(r[0]!.motivos[1]).toContain("a cada 400 dias");
    expect(preverRecompra({ hoje, compras, lojaId: L2 }).map((x) => x.pessoaId)).toEqual(["p3"]);
  });
});

describe("recomendação de armação", () => {
  const arm = (
    id: string,
    formato: string,
    extra: Partial<ArmacaoCatalogo["atributos"]> = {},
    preco = 30000,
    saldo = 2,
  ): ArmacaoCatalogo => ({
    id,
    codigo: id.toUpperCase(),
    descricao: `Armação ${id}`,
    marca: "M",
    precoVendaCentavos: preco,
    saldoNaLoja: saldo,
    atributos: {
      formato: formato as never,
      material: "acetato",
      estilo: "classico",
      publico: "unissex",
      cor: "preto",
      ...extra,
    },
  });
  const catalogo = [
    arm("ret", "retangular", { aroVerticalMm: 36 }),
    arm("red", "redondo", { aroVerticalMm: 28 }),
    arm("quad", "quadrado", { estilo: "moderno", aroVerticalMm: 40 }, 80000),
    arm("sem", "retangular", {}, 30000, 0),
  ];
  it("explica cada sugestão e respeita estoque, preço e aro para multifocal", () => {
    const r = recomendarArmacoes(
      { lojaId: L1, formatoRosto: "redondo", precoMaxCentavos: 50000, tipoLente: "multifocal", somenteEmEstoque: true },
      catalogo,
    );
    expect(r.map((x) => x.produtoId)).toEqual(["ret", "quad", "red"]);
    expect(r[0]!.motivos).toEqual(
      expect.arrayContaining([
        "Formato retangular costuma equilibrar rosto redondo.",
        "Dentro da faixa de preço.",
        "Aro de 36 mm de altura comporta lente com adição.",
      ]),
    );
    expect(r.some((x) => x.produtoId === "sem")).toBe(false);
    expect(JSON.stringify(r)).not.toMatch(/grau|dioptria|esférico/i);
  });
  it("parecidas por atributos, com o motivo", () => {
    const r = armacoesParecidas(catalogo[0]!, catalogo);
    expect(r[0]!.produtoId).toBe("sem");
    expect(r[0]!.motivos).toContain("Mesmo formato (retangular).");
  });
});

describe("crediário no balcão", () => {
  const c = { taxaMensalPercent: 2.99, parcelasMaximas: 12, parcelasSemJuros: 3 };
  it("mostra o que o CDC art. 52 exige", () => {
    const s = simularCrediario({ valorCentavos: 120000, entradaCentavos: 20000, parcelas: 10 }, c);
    expect(s.valorFinanciadoCentavos).toBe(100000);
    expect(s.parcelaCentavos).toBe(11718);
    expect(s.totalAPrazoCentavos).toBe(20000 + 11718 * 10);
    expect(s.jurosTotalCentavos).toBe(s.totalAPrazoCentavos - 120000);
    expect(s.taxaEfetivaAnualPercent).toBe(42.41);
    expect(simularCrediario({ valorCentavos: 90000, parcelas: 3 }, c)).toMatchObject({
      semJuros: true,
      parcelaCentavos: 30000,
      jurosTotalCentavos: 0,
    });
    expect(() => simularCrediario({ valorCentavos: 90000, parcelas: 13 }, c)).toThrow("12 parcelas");
  });
});

describe("métricas", () => {
  it("conversão de receita, prazo de OS, remontagem, giro e recompra", () => {
    const m = calcularMetricas({
      hoje,
      periodoDias: 90,
      vendas: [
        { pessoaId: "p1", lojaId: L1, criadaEm: diasAtras(500), status: "paga", totalCentavos: 50000 },
        { pessoaId: "p1", lojaId: L1, criadaEm: diasAtras(20), status: "paga", totalCentavos: 70000 },
        { pessoaId: "p2", lojaId: L1, criadaEm: diasAtras(400), status: "paga", totalCentavos: 30000 },
      ],
      vendasComLente: [{ pessoaId: "p1", criadaEm: diasAtras(20) }],
      receitasGravadas: [
        { pessoaId: "p1", em: diasAtras(25) },
        { pessoaId: "p9", em: diasAtras(10) },
      ],
      os: [
        {
          status: "entregue",
          prazoPrometido: "2026-10-10",
          criadaEm: diasAtras(30),
          historico: [
            { acao: "conferida", em: diasAtras(13) },
            { acao: "entregue", em: diasAtras(11) },
          ],
          remontagem: null,
        },
        {
          status: "aberta",
          prazoPrometido: "2026-10-30",
          criadaEm: diasAtras(5),
          historico: [],
          remontagem: { motivo: "medida" },
        },
      ],
      estoque: [],
      custoVendido12mArmacoesCentavos: 300000,
      valorEstoqueArmacoesCentavos: 100000,
    });
    const v = Object.fromEntries(m.map((x) => [x.chave, x.valor]));
    expect(v).toMatchObject({
      conversao_receita: 50,
      os_no_prazo: 100,
      remontagem: 50,
      ticket_medio: 700,
      giro_armacoes: 3,
      recompra_24m: 50,
    });
    expect(m.find((x) => x.chave === "remontagem")!.ok).toBe(false);
  });
});
