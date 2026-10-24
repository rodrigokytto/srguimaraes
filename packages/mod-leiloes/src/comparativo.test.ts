import { describe, expect, it } from "vitest";
import {
  type AnuncioComparavel,
  compararBairro,
  compararImovel,
  compararRegiao,
  estatisticaPrecos,
  indiceDoDia,
  mesmoPadrao,
  type ParametrosComparativo,
  semelhanca,
} from "./comparativo.ts";

const agora = new Date("2026-10-23T12:00:00Z");
const parametros: ParametrosComparativo = {
  agora,
  taxaAa: 11.5,
  taxaReferencia: "09/2026",
  custoM2: 2137.17,
  custoM2Referencia: "09/2026",
};
let seq = 0;
const anuncio = (p: Partial<AnuncioComparavel> = {}): AnuncioComparavel => {
  seq++;
  return {
    id: `a${seq}`,
    fonte: "kcf",
    referencia: `r${seq}`,
    titulo: `Casa ${seq}`,
    url: `https://www.exemplo.com.br/imovel/${seq}`,
    cidade: "Tangará da Serra",
    uf: "MT",
    bairro: "Centro",
    tipo: "casa",
    operacao: "venda",
    preco: 400_000,
    area: 100,
    baseArea: "construida",
    observadoEm: "2026-10-23T09:20:00Z",
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    ...p,
  };
};
const nosso = (p: Partial<AnuncioComparavel> = {}) =>
  anuncio({ fonte: "acervo", titulo: "CA2615 · Casa no Centro", anunciadoDesde: "2026-08-24T12:00:00Z", ...p });

describe("estatística e semelhança", () => {
  it("mediana e quartis por interpolação", () => {
    expect(estatisticaPrecos([4, 1, 3, 2])).toMatchObject({ n: 4, mediana: 2.5, p25: 1.75, p75: 3.25, min: 1, max: 4 });
    expect(estatisticaPrecos([])).toBeNull();
  });
  it("mesmo padrão exige operação, tipo e cidade; área só ±30% na mesma base; leilão fica fora", () => {
    const a = nosso();
    expect(mesmoPadrao(a, anuncio())).toBe(true);
    expect(mesmoPadrao(a, anuncio({ operacao: "locacao" }))).toBe(false);
    expect(mesmoPadrao(a, anuncio({ tipo: "apartamento" }))).toBe(false);
    expect(mesmoPadrao(a, anuncio({ cidade: "Denise" }))).toBe(false);
    expect(mesmoPadrao(a, anuncio({ area: 140 }))).toBe(false);
    expect(mesmoPadrao(a, anuncio({ area: 125 }))).toBe(true);
    expect(mesmoPadrao(a, anuncio({ baseArea: "terreno" }))).toBe(false);
    expect(mesmoPadrao(a, anuncio({ operacao: "leilao" }))).toBe(false);
  });
  it("nota explica cada campo e não pontua o que a fonte não informa", () => {
    const igual = semelhanca(nosso(), anuncio());
    expect(igual.nota).toBe(100);
    const parcial = semelhanca(nosso(), anuncio({ bairro: "Jardim Tarumã", area: 115, quartos: 2, vagas: null }));
    expect(parcial.campos.find((c) => c.campo === "bairro")?.situacao).toBe("diferente");
    expect(parcial.campos.find((c) => c.campo === "area")).toMatchObject({ situacao: "proximo", pontos: 20 });
    expect(parcial.campos.find((c) => c.campo === "quartos")).toMatchObject({ situacao: "proximo", pontos: 8 });
    expect(parcial.campos.find((c) => c.campo === "vagas")).toMatchObject({ situacao: "sem_dado", pontos: 0 });
    expect(parcial.nota).toBe(0 + 20 + 8 + 8 + 7);
  });
});

describe("comparativo do imóvel", () => {
  it("não mistura área construída e privativa para derivar faixa de preço", () => {
    const alvo = nosso({ preco: 500_000 });
    const mercado = [380_000, 400_000, 420_000].map((preco) => anuncio({ preco, baseArea: "privativa" }));
    const r = compararImovel({ alvo, mercado, parametros });
    expect(r.faixaPreco).toBeNull();
    expect(r.posicao).toBeNull();
  });
  it("não estima valor quando a base de área do imóvel é desconhecida", () => {
    const alvo = nosso({ baseArea: null, preco: 500_000 });
    const mercado = [380_000, 400_000, 420_000].map((preco) => anuncio({ preco }));
    expect(compararImovel({ alvo, mercado, parametros }).faixaPreco).toBeNull();
  });
  it("republicações da mesma URL não completam uma amostra de três imóveis", () => {
    const alvo = nosso({ preco: 500_000 });
    const original = anuncio();
    const mercado = [
      original,
      anuncio({ fonte: "outro", url: original.url }),
      anuncio({ fonte: "terceiro", url: `${original.url}/` }),
    ];
    const r = compararImovel({ alvo, mercado, parametros });
    expect(r.amostra).toBe(1);
    expect(r.faixaPreco).toBeNull();
  });
  it("compara com o mercado do mesmo padrão, posiciona o m² e calcula custos com fonte", () => {
    const alvo = nosso({ preco: 500_000 });
    const mercado = [
      anuncio({ preco: 380_000 }),
      anuncio({
        preco: 400_000,
        historico: [
          { em: "2026-09-01T00:00:00Z", preco: 430_000 },
          { em: "2026-10-01T00:00:00Z", preco: 400_000 },
        ],
      }),
      anuncio({ preco: 420_000, primeiraVezEm: "2026-09-23T00:00:00Z" }),
      anuncio({ preco: 410_000, bairro: "Jardim Europa" }),
      anuncio({ operacao: "locacao", preco: 2_500 }),
      anuncio({ operacao: "locacao", preco: 2_800 }),
      anuncio({ operacao: "locacao", preco: 2_600 }),
      anuncio({ fonte: "acervo", preco: 100_000 }), // nosso: não entra como mercado
      anuncio({ observadoEm: "2026-08-01T00:00:00Z", preco: 100_000 }), // antigo
      anuncio({ operacao: "leilao", preco: 150_000 }),
    ];
    const r = compararImovel({ alvo, mercado, parametros });
    expect(r.totalNoPadrao).toBe(4);
    expect(r.faixa).toMatchObject({ escopo: "bairro", n: 3, mediana: 4000 });
    expect(r.posicao).toBe("acima");
    expect(r.diferencaMedianaPct).toBe(25);
    expect(r.faixaPreco).toMatchObject({ mediana: 400_000 });
    expect(r.comparaveis[0]!.nota).toBeGreaterThanOrEqual(r.comparaveis.at(-1)!.nota);
    expect(r.alvo.diasAnunciado).toBe(60);
    expect(r.alvo.custos.aquisicao?.itens.map((i) => i.id)).toEqual(["itbi", "escritura", "registro"]);
    expect(r.alvo.custos.reposicao).toBeCloseTo(213_717, 0);
    expect(r.aluguelMercado).toMatchObject({ n: 3, mediana: 2_600 });
    const textos = r.insights.map((i) => i.texto).join("\n");
    expect(textos).toMatch(/25% acima da mediana de 3 casas do mesmo padrão no Centro/);
    expect(textos).toMatch(/baixou o preço/);
    expect(textos).toMatch(/ITBI, escritura e registro/);
    expect(textos).toMatch(/Rendimento bruto de aluguel/);
    expect(textos).toMatch(/SINAPI-MT/);
  });

  it("com menos de 3 com área no bairro usa a cidade; sem amostra não estima", () => {
    const alvo = nosso();
    const cidade = [
      anuncio({ bairro: "A", preco: 390_000 }),
      anuncio({ bairro: "B", preco: 410_000 }),
      anuncio({ bairro: "C", preco: 420_000 }),
    ];
    expect(compararImovel({ alvo, mercado: cidade, parametros }).faixa?.escopo).toBe("cidade");
    const pouco = compararImovel({ alvo, mercado: cidade.slice(0, 2), parametros });
    expect(pouco.faixa).toBeNull();
    expect(pouco.posicao).toBeNull();
    expect(pouco.insights[0]!.texto).toMatch(/Amostra insuficiente/);
  });

  it("anúncio de terceiro com o mesmo preço e área vira alerta e não entra na amostra", () => {
    const alvo = nosso({ preco: 333_000 });
    const r = compararImovel({
      alvo,
      mercado: [anuncio({ fonte: "olx", preco: 333_000 }), anuncio(), anuncio(), anuncio()],
      parametros,
    });
    expect(r.possiveisMesmoImovel).toHaveLength(1);
    expect(r.totalNoPadrao).toBe(3);
    expect(r.insights.some((i) => /mesmo imóvel/.test(i.texto))).toBe(true);
  });

  it("sem taxa do Banco Central não inventa parcela", () => {
    const r = compararImovel({ alvo: nosso(), mercado: [], parametros: { ...parametros, taxaAa: null } });
    expect(r.alvo.custos.mensal.parcela).toBeNull();
  });
});

describe("bairro, região e índice diário", () => {
  const mercado = [
    anuncio({ preco: 300_000 }),
    anuncio({ preco: 320_000 }),
    anuncio({ preco: 340_000 }),
    anuncio({ operacao: "locacao", preco: 2_000 }),
    anuncio({ operacao: "locacao", preco: 2_200 }),
    anuncio({ operacao: "locacao", preco: 2_400 }),
    anuncio({ tipo: "terreno", baseArea: "terreno", area: 300, preco: 150_000, quartos: null }),
    anuncio({ bairro: "Jardim Europa", preco: 500_000 }),
    anuncio({ bairro: "Jardim Europa", preco: 520_000 }),
    anuncio({ bairro: "Jardim Europa", preco: 540_000 }),
  ];
  it("índice do dia por cidade e bairro só com 3 ou mais anúncios", () => {
    const idx = indiceDoDia(mercado, agora);
    expect(idx.find((l) => !l.bairro && l.tipo === "casa" && l.operacao === "venda")).toMatchObject({ n: 6 });
    expect(idx.find((l) => l.bairro === "Centro" && l.operacao === "venda" && l.tipo === "casa")).toMatchObject({
      n: 3,
      mediana: 3200,
    });
    expect(idx.some((l) => l.tipo === "terreno")).toBe(false);
  });
  it("bairro: participação, unidades nossas posicionadas, rendimento e evolução", () => {
    const nossos = [nosso({ preco: 420_000 })];
    const r = compararBairro({
      bairro: "centro",
      cidade: "Tangará da Serra",
      nossos,
      mercado,
      indices: [
        {
          dia: "2026-08-01",
          itens: [
            {
              cidade: "Tangará da Serra",
              bairro: "Centro",
              tipo: "casa",
              operacao: "venda",
              n: 3,
              baseArea: "construida",
              mediana: 3000,
              p25: 2900,
              p75: 3100,
            },
          ],
        },
        { dia: "2026-10-23", itens: indiceDoDia(mercado, agora) },
      ],
      parametros,
    });
    const casaVenda = r.grupos.find((g) => g.tipo === "casa" && g.operacao === "venda")!;
    expect(casaVenda).toMatchObject({ nossos: 1, mercado: 3, participacaoPct: 25 });
    expect(casaVenda.unidades[0]).toMatchObject({ posicao: "acima" });
    expect(casaVenda.evolucao.map((e) => e.mediana)).toEqual([3000, 3200]);
    expect(r.rendimentos.find((x) => x.tipo === "casa")?.rendimentoAaPct).toBeCloseTo(
      (((2200 * 12) / 3300) * 100) / 100,
      0,
    );
    const textos = r.insights.map((i) => i.texto).join("\n");
    expect(textos).toMatch(/participação de 25%/);
    expect(textos).toMatch(/subiu 6,7%/);
    expect(textos).toMatch(/Nenhuma unidade nossa de terrenos/);
  });
  it("região: ranking de bairros e cidades sem nossa oferta", () => {
    const r = compararRegiao({ nossos: [nosso()], mercado, parametros });
    const casas = r.ranking.filter((l) => l.tipo === "casa" && l.operacao === "venda" && l.bairro);
    expect(casas[0]!.bairro).toBe("Jardim Europa");
    expect(r.porFonte).toEqual([{ fonte: "kcf", anuncios: 10 }]);
    expect(r.insights.some((i) => /mais alto em Jardim Europa/.test(i.texto))).toBe(true);
  });
});

it("não agrega m² nem pontua área quando as bases são incompatíveis", () => {
  const mistos = [
    anuncio({ preco: 300000 }),
    anuncio({ preco: 400000 }),
    anuncio({ preco: 500000, baseArea: "privativa" }),
  ];
  expect(indiceDoDia(mistos, agora)).toEqual([]);
  const r = compararBairro({
    bairro: "Centro",
    cidade: "Tangará da Serra",
    nossos: [nosso()],
    mercado: mistos,
    indices: [],
    parametros,
  });
  expect(r.grupos[0]?.medianaM2Mercado).toBeNull();
  expect(semelhanca(nosso(), anuncio({ baseArea: null })).campos.find((c) => c.campo === "area")).toMatchObject({
    situacao: "sem_dado",
    pontos: 0,
  });
});

it("índice e bairro não contam preços históricos da mesma URL como referências independentes", () => {
  const mercado = [300000, 400000, 500000].map((preco, i) =>
    anuncio({ preco, url: "https://exemplo.com/imovel/unico", observadoEm: `2026-10-23T0${i + 1}:00:00Z` }),
  );
  expect(indiceDoDia(mercado, agora)).toEqual([]);
  const r = compararBairro({
    bairro: "Centro",
    cidade: "Tangará da Serra",
    nossos: [],
    mercado,
    indices: [],
    parametros,
  });
  expect(r.totalMercado).toBe(1);
  expect(r.grupos[0]?.medianaM2Mercado).toBeNull();
});
