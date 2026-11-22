import { describe, expect, it } from "vitest";
import { MotorMatchmakingIa, type PerfilCompradorMatchmaking } from "./matchmaking-ia.ts";
import type { Imovel } from "./tipos.ts";

const perfilMock: PerfilCompradorMatchmaking = {
  nome: "Dr. Marcelo Arantes",
  rendaBrutaFamiliarMensal: 18000,
  valorEntradaDisponivel: 200000,
  fgtsDisponivel: 50000,
  tiposPreferidos: ["casa", "casa_condominio"],
  bairrosDesejados: ["Jardim Europa", "Tarumã"],
  quartosMinimos: 3,
  aceitaFinanciamento: true,
  scoreSerasaOuQuod: 850,
};

const imoveisMock: Imovel[] = [
  {
    id: "imob-01",
    codigo: "CN-101",
    titulo: "Casa Alto Padrão no Jardim Europa",
    descricao: "Casa com 3 suítes, piscina e área gourmet.",
    tipo: "casa",
    finalidades: ["venda"],
    status: "publicado",
    precoVenda: 850000,
    areaConstruida: 240,
    quartos: 3,
    endereco: {
      logradouro: "Rua das Flores",
      numero: "123",
      bairro: "Jardim Europa",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    fotos: [{ id: "f1", url: "https://casanova.kytto.com.br/f1.jpg", ordem: 1 }],
    destaque: true,
    tags: [],
    criadoEm: "2026-10-01T00:00:00Z",
    atualizadoEm: "2026-10-01T00:00:00Z",
  },
  {
    id: "imob-02",
    codigo: "CN-102",
    titulo: "Apartamento 1 Quarto no Centro",
    descricao: "Apartamento compacto para solteiro.",
    tipo: "apartamento",
    finalidades: ["venda"],
    status: "publicado",
    precoVenda: 220000,
    areaConstruida: 45,
    quartos: 1,
    endereco: {
      logradouro: "Av. Brasil",
      numero: "500",
      bairro: "Centro",
      cidade: "Tangará da Serra",
      uf: "MT",
    },
    fotos: [{ id: "f2", url: "https://casanova.kytto.com.br/f2.jpg", ordem: 1 }],
    destaque: false,
    tags: [],
    criadoEm: "2026-10-01T00:00:00Z",
    atualizadoEm: "2026-10-01T00:00:00Z",
  },
];

describe("Motor Matchmaking IA Imobiliária", () => {
  it("deve ranquear e recomendar o imóvel compatível com alta pontuação", () => {
    const res = MotorMatchmakingIa.analisar(perfilMock, imoveisMock);
    expect(res.totalAnalisados).toBe(2);
    expect(res.totalCompativeis).toBeGreaterThanOrEqual(1);

    const melhorMatch = res.recomendacoes[0];
    expect(melhorMatch.codigoImovel).toBe("CN-101");
    expect(melhorMatch.bairro).toBe("Jardim Europa");
    expect(melhorMatch.scoreMatch).toBeGreaterThanOrEqual(75);
    expect(melhorMatch.enquadramentoFinanceiro.viavel).toBe(true);
    expect(melhorMatch.enquadramentoFinanceiro.parcelaInicialEstimada).toBeGreaterThan(0);
    expect(melhorMatch.pontosFortes.length).toBeGreaterThan(0);
  });
});
