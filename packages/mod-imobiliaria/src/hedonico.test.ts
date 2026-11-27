import { describe, expect, it } from "vitest";
import {
  type AmostraHedonica,
  estimarHedonico,
  MINIMO_AMOSTRAS_HEDONICO,
  quantilT,
  treinarHedonico,
  treinarHedonicoAmostras,
} from "./hedonico.ts";
import type { Imovel, TipoImovel } from "./tipos.ts";

/** Gerador pseudoaleatório determinístico (mulberry32) para os dados sintéticos. */
function gerador(semente: number) {
  let a = semente >>> 0;
  const uniforme = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Box-Muller: normal padrão.
  const normal = () => {
    const u = Math.max(uniforme(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * uniforme());
  };
  return { uniforme, normal };
}

/** Fórmula conhecida do log do preço por m². */
const VERDADE = {
  intercepto: Math.log(4000),
  logArea: -0.15,
  quartos: 0.04,
  suites: 0.06,
  vagas: 0.07,
  apartamento: -0.1,
  centro: 0.2,
  jardim: -0.08,
  sigma: 0.08,
};

function sintetico(n: number, semente: number): AmostraHedonica[] {
  const r = gerador(semente);
  const bairros = ["Centro", "Jardim", "Vila Nova"];
  return Array.from({ length: n }, () => {
    const tipo: TipoImovel = r.uniforme() < 0.35 ? "apartamento" : "casa";
    const area = Math.round(50 + r.uniforme() * 250);
    const quartos = 1 + Math.floor(r.uniforme() * 4);
    const suites = Math.floor(r.uniforme() * (quartos + 1));
    const vagas = Math.floor(r.uniforme() * 4);
    const bairro = bairros[Math.floor(r.uniforme() * 3)]!;
    const lnm2 =
      VERDADE.intercepto +
      VERDADE.logArea * Math.log(area) +
      VERDADE.quartos * quartos +
      VERDADE.suites * suites +
      VERDADE.vagas * vagas +
      (tipo === "apartamento" ? VERDADE.apartamento : 0) +
      (bairro === "Centro" ? VERDADE.centro : bairro === "Jardim" ? VERDADE.jardim : 0) +
      VERDADE.sigma * r.normal();
    return { tipo, bairro, area, quartos, suites, vagas, preco: Math.exp(lnm2) * area };
  });
}

describe("quantil t de Student (80% bilateral)", () => {
  it("bate com a tabela para gl pequeno e converge para a normal", () => {
    expect(quantilT(0.9, 5)).toBeCloseTo(1.476, 2);
    expect(quantilT(0.9, 10)).toBeCloseTo(1.372, 2);
    expect(quantilT(0.9, 30)).toBeCloseTo(1.31, 2);
    expect(quantilT(0.9, 100_000)).toBeCloseTo(1.2816, 3);
  });
});

describe("modelo hedônico", () => {
  it("recupera os coeficientes da fórmula conhecida", () => {
    const m = treinarHedonicoAmostras(sintetico(600, 42), "venda")!;
    expect(m).not.toBeNull();
    const coef = (nome: string) => m.beta[m.variaveis.indexOf(nome)]!;
    expect(coef("logArea")).toBeCloseTo(VERDADE.logArea, 1);
    expect(Math.abs(coef("quartos") - VERDADE.quartos)).toBeLessThan(0.015);
    expect(Math.abs(coef("suites") - VERDADE.suites)).toBeLessThan(0.015);
    expect(Math.abs(coef("vagas") - VERDADE.vagas)).toBeLessThan(0.015);
    expect(Math.abs(coef("tipo:apartamento") - VERDADE.apartamento)).toBeLessThan(0.03);
    // Diferença entre bairros não depende de qual é a referência.
    const efeito = (b: string) => (m.variaveis.includes(`bairro:${b}`) ? coef(`bairro:${b}`) : 0);
    expect(Math.abs(efeito("Centro") - efeito("Jardim") - (VERDADE.centro - VERDADE.jardim))).toBeLessThan(0.03);
    expect(m.r2).toBeGreaterThan(0.7);
    expect(m.amostra).toBe(600);
    const vaga = m.coeficientes.find((c) => c.variavel === "vagas")!;
    expect(vaga.texto).toMatch(/^\+1 vaga: \+7,\d% no preço$/);
  });

  it("o intervalo de 80% cobre perto de 80% de uma amostra nova", () => {
    const m = treinarHedonicoAmostras(sintetico(400, 7), "venda")!;
    const teste = sintetico(2000, 99);
    let dentro = 0;
    for (const a of teste) {
      const e = estimarHedonico(m, a)!;
      if (a.preco >= e.faixa80.min && a.preco <= e.faixa80.max) dentro++;
    }
    const cobertura = dentro / teste.length;
    expect(cobertura).toBeGreaterThan(0.76);
    expect(cobertura).toBeLessThan(0.84);
  });

  it("com menos de 15 amostras devolve null", () => {
    expect(MINIMO_AMOSTRAS_HEDONICO).toBe(15);
    expect(treinarHedonicoAmostras(sintetico(14, 3), "venda")).toBeNull();
    expect(treinarHedonicoAmostras(sintetico(30, 3), "venda")).not.toBeNull();
  });

  it("bairro com menos de 3 amostras vai para o grupo outros; tipo desconhecido não é estimado", () => {
    const base = sintetico(60, 11);
    const raro = { ...base[0]!, bairro: "Raro A" };
    const m = treinarHedonicoAmostras([...base, raro], "venda")!;
    expect(m.variaveis.some((v) => v === "bairro:Raro A")).toBe(false);
    expect(estimarHedonico(m, { ...raro, bairro: "Bairro que não existe" })).not.toBeNull();
    expect(estimarHedonico(m, { ...raro, tipo: "fazenda" })).toBeNull();
  });

  it("treina só com imóveis visíveis do acervo, separando venda e aluguel", () => {
    const amostras = sintetico(20, 5);
    const imoveis = amostras.map(
      (a, n) =>
        ({
          id: `i${n}`,
          tipo: a.tipo,
          bairro: a.bairro,
          areaConstruida: a.area,
          quartos: a.quartos,
          suites: a.suites,
          vagas: a.vagas,
          finalidades: ["venda"],
          precoVenda: a.preco,
          status: n < 6 ? "vendido" : "publicado",
        }) as unknown as Imovel,
    );
    // 14 visíveis: insuficiente.
    expect(treinarHedonico(imoveis, "venda")).toBeNull();
    expect(treinarHedonico(imoveis, "aluguel")).toBeNull();
    const todos = imoveis.map((i) => ({ ...i, status: "publicado" as const }));
    expect(treinarHedonico(todos, "venda")?.amostra).toBe(20);
  });
});
