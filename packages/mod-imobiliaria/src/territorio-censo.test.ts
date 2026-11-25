import { describe, expect, it } from "vitest";
import {
  AVISO_PERFIL_TERRITORIAL,
  bairrosDoMunicipio,
  coberturaTerritorial,
  decodificarPolyline,
  perfilBairro,
  perfilBairroPorCodigo,
  perfilMunicipio,
  perfilPorCoordenada,
  perfilTerritorial,
  pontoNoPoligono,
  setorPorCoordenada,
} from "./territorio-censo.ts";

/**
 * Valores esperados conferidos à mão nos CSVs oficiais do IBGE (Censo 2022) e, para os setores, com
 * ponto no polígono calculado sobre a malha original sem simplificação (scripts/censo2022).
 */
describe("perfil territorial do Censo 2022", () => {
  it("município de Tangará da Serra bate com o CSV de renda e o básico do IBGE", () => {
    const p = perfilMunicipio("Tangará da Serra", "MT")!;
    expect(p.codigo).toBe("5107958");
    expect(p.renda.media).toBe(3300.26);
    expect(p.renda.mediana).toBe(2100);
    expect(p.renda.responsaveis).toBe(38022);
    expect(p.populacao.pessoas).toBe(106434);
    expect(p.populacao.domicilios).toBe(42130);
    expect(p.renda.razaoMunicipio).toBeNull();
    expect(p.aviso).toBe(AVISO_PERFIL_TERRITORIAL);
  });

  it("acha o município pelo nome sem acento, em caixa alta e pelo código IBGE", () => {
    expect(perfilMunicipio("TANGARA DA SERRA")?.codigo).toBe("5107958");
    expect(perfilMunicipio("5107958")?.nome).toBe("Tangará da Serra");
    expect(perfilMunicipio("Tangará da Serra", "SP")).toBeUndefined();
    expect(perfilMunicipio("Cidade que não existe", "MT")).toBeUndefined();
  });

  it("bairro oficial com renda e comparação com o município", () => {
    const p = perfilBairro("Jd. Cidade Alta", "Tangará da Serra", "MT")!;
    expect(p.codigo).toBe("5107958010");
    expect(p.renda.media).toBe(4833.54);
    expect(p.renda.mediana).toBe(3000);
    expect(p.renda.razaoMunicipio).toBeCloseTo(3000 / 2100, 2);
    expect(p.renda.faixa).toBe("acima");
    expect(p.leitura[0]).toContain("43% acima da de Tangará da Serra");
  });

  it("bairro abaixo da mediana do município", () => {
    const p = perfilBairroPorCodigo("5107958012")!;
    expect(p.nome).toBe("Jardim Esmeralda");
    expect(p.renda.mediana).toBe(1700);
    expect(p.renda.faixa).toBe("abaixo");
    expect(p.renda.faixaSetores?.setores).toBeGreaterThan(1);
  });

  it("sem cidade, procura o bairro só em Tangará da Serra; nome desconhecido não é aproximado", () => {
    expect(perfilBairro("Jardim Tarumã")?.codigo).toBe("5107958023");
    expect(perfilBairro("Jardim Tarumã", "Cuiabá", "MT")).toBeUndefined();
    expect(perfilBairro("Jardim Tangará II", "Tangará da Serra")).toBeUndefined();
  });

  it("percentuais ficam entre 0 e 100", () => {
    for (const p of bairrosDoMunicipio("Tangará da Serra")) {
      for (const v of [
        p.moradia.casaPct,
        p.moradia.apartamentoPct,
        p.populacao.vagosPct,
        p.idade.de60maisPct,
        p.saneamento.aguaRedePct,
        p.entorno?.pavimentadaPct ?? null,
      ])
        if (v !== null) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(100);
        }
    }
  });

  it("ranking de bairros por mediana, maior primeiro", () => {
    const r = bairrosDoMunicipio("Tangará da Serra");
    expect(r).toHaveLength(28);
    const medianas = r.map((p) => p.renda.mediana ?? -1);
    expect([...medianas].sort((a, b) => b - a)).toEqual(medianas);
  });

  it.each([
    ["Jardim Esmeralda", -14.641159, -57.521331, "510795805000113", "5107958012"],
    ["Jardim Cidade Alta", -14.634157, -57.500717, "510795805000052", "5107958010"],
    ["Jardim Tarumã", -14.59773, -57.498191, "510795805000118", "5107958023"],
    ["Jardim Tanaka", -14.610548, -57.489294, "510795805000185", "5107958024"],
  ])("coordenada em %s cai no mesmo setor da malha original", (_n, lat, lng, setor, bairro) => {
    const s = setorPorCoordenada(lat, lng)!;
    expect(s.codigo).toBe(setor);
    expect(s.bairro).toBe(bairro);
    const p = perfilPorCoordenada(lat, lng)!;
    expect(p.nivel).toBe("setor");
    expect(p.bairro?.codigo).toBe(bairro);
    expect(p.municipio.codigo).toBe("5107958");
  });

  it("setor traz moradia, banheiros e saneamento (arquivos de setor usam a coluna 'setor')", () => {
    // Valores do CSV de domicílio 1 e 2 do IBGE para o setor 510795805000192.
    const p = perfilPorCoordenada(-14.6345, -57.5089)!;
    expect(p.codigo).toBe("510795805000192");
    expect(p.moradia.casaPct).toBe(100);
    expect(p.saneamento.aguaRedePct).toBeCloseTo((105 / 106) * 100, 1);
    expect(p.populacao.umMoradorPct).toBeCloseTo((18 / 106) * 100, 1);
    expect(p.leitura.some((l) => l.startsWith("Predomínio de casas"))).toBe(true);
  });

  it.each([
    ["Cuiabá", -15.596, -56.097, "510340305410084", "5103403002"],
    ["Sinop", -11.8642, -55.5093, "510790905000014", "5107909002"],
    ["Rondonópolis", -16.4673, -54.6372, "510760205000004", null],
    ["Várzea Grande", -15.6467, -56.1325, "510840205000070", "5108402060"],
  ])("todo MT: coordenada em %s cai no mesmo setor da malha original", (municipio, lat, lng, setor, bairro) => {
    const p = perfilPorCoordenada(lat, lng)!;
    expect(p.codigo).toBe(setor);
    expect(p.municipio.nome).toBe(municipio);
    expect(p.bairro?.codigo ?? null).toBe(bairro);
  });

  it("polyline decodifica o exemplo oficial do Google", () => {
    // Exemplo da documentação (pares lat,lng) — aqui só a decodificação dos números importa.
    expect(decodificarPolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@")).toEqual([
      [38.5, -120.2],
      [40.7, -120.95],
      [43.252, -126.453],
    ]);
  });

  it("busca por coordenada em todo MT é rápida", () => {
    const inicio = performance.now();
    for (let i = 0; i < 200; i++) perfilPorCoordenada(-15.5 - i * 0.001, -56.1);
    expect(performance.now() - inicio).toBeLessThan(2000);
  });

  it("setor rural fora de bairro, em Nova Olímpia", () => {
    const p = perfilPorCoordenada(-14.7967, -57.2881)!;
    expect(p.codigo).toBe("510623205000038");
    expect(p.bairro).toBeNull();
    expect(p.municipio.nome).toBe("Nova Olímpia");
  });

  it("fora de MT não inventa setor", () => {
    expect(perfilPorCoordenada(-23.55, -46.63)).toBeUndefined();
    expect(perfilPorCoordenada(-8, -40)).toBeUndefined(); // Pernambuco: fora de MT
  });

  it("escolhe do mais fino ao mais amplo e não geocodifica endereço", () => {
    expect(perfilTerritorial({ latitude: -14.641159, longitude: -57.521331, bairro: "Centro" })?.nivel).toBe("setor");
    expect(perfilTerritorial({ bairro: "Centro", cidade: "Tangará da Serra", uf: "MT" })?.nivel).toBe("bairro");
    expect(perfilTerritorial({ bairro: "Loteamento novo", cidade: "Cuiabá", uf: "MT" })?.nivel).toBe("municipio");
    expect(perfilTerritorial({ bairro: "Centro", cidade: "São Paulo", uf: "SP" })).toBeUndefined();
  });

  it("ponto no polígono respeita furos", () => {
    const quadrado = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ];
    const furo = [
      [4, 4],
      [6, 4],
      [6, 6],
      [4, 6],
      [4, 4],
    ];
    expect(pontoNoPoligono(1, 1, [quadrado, furo])).toBe(true);
    expect(pontoNoPoligono(5, 5, [quadrado, furo])).toBe(false);
    expect(pontoNoPoligono(11, 5, [quadrado])).toBe(false);
  });

  it("cobertura declarada", () => {
    const c = coberturaTerritorial();
    expect(c).toMatchObject({ uf: "MT", municipios: 141, bairros: 635, setoresComPoligono: 9385 });
  });
});
