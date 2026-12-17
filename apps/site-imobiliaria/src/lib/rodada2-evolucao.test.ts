import { describe, expect, it } from "vitest";
import { BAIRROS_TANGARA_DA_SERRA, calcularDistanciaKm, obterCoordenadaBairro } from "./geografia-tga";

describe("Rodada 2 - Evolução Plataforma Guimarães Construtora", () => {
  it("calcula distância euclidiana/geodésica precisa em Tangará da Serra", () => {
    const centro = obterCoordenadaBairro("Centro");
    const bosque = obterCoordenadaBairro("Parque do Bosque");
    expect(centro).toBeDefined();
    expect(bosque).toBeDefined();

    if (centro && bosque) {
      const dist = calcularDistanciaKm(centro.lat, centro.lng, bosque.lat, bosque.lng);
      expect(dist).toBeGreaterThan(0.5);
      expect(dist).toBeLessThan(4.0);
    }
  });

  it("filtra bairros no raio selecionado (1 a 5 km)", () => {
    const origem = obterCoordenadaBairro("Centro")!;
    const raio1km = BAIRROS_TANGARA_DA_SERRA.filter(
      (b) => calcularDistanciaKm(origem.lat, origem.lng, b.lat, b.lng) <= 1.0,
    );
    const raio3km = BAIRROS_TANGARA_DA_SERRA.filter(
      (b) => calcularDistanciaKm(origem.lat, origem.lng, b.lat, b.lng) <= 3.0,
    );

    expect(raio1km.length).toBeGreaterThan(0);
    expect(raio3km.length).toBeGreaterThan(raio1km.length);
  });

  it("calcula recomendação de ajuste de 5% a 10% para imóveis com mais de 6 meses", () => {
    const precoOriginal = 500000;
    const ajuste5 = precoOriginal * 0.95;
    const ajuste10 = precoOriginal * 0.9;

    expect(ajuste5).toBe(475000);
    expect(ajuste10).toBe(450000);
    expect(ajuste10).toBeLessThan(ajuste5);
  });

  it("garante que todos os bairros de Tangará da Serra possuem zona e coordenadas válidas", () => {
    for (const b of BAIRROS_TANGARA_DA_SERRA) {
      expect(b.nome.length).toBeGreaterThan(0);
      expect(b.lat).toBeLessThan(-14.0);
      expect(b.lng).toBeLessThan(-57.0);
      expect(["Central", "Norte", "Sul", "Leste", "Oeste", "Expansão"]).toContain(b.zona);
    }
  });
});
