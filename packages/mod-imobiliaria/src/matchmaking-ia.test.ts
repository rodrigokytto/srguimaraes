import { describe, expect, it } from "vitest";
import { MotorMatchmakingIa, type PerfilCompradorMatchmaking } from "./matchmaking-ia.ts";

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

const imoveisMock: any[] = [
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
    fotos: [{ id: "f1", url: "https://guimaraes.kytto.com.br/f1.jpg", ordem: 1 }],
    destaque: true,
    tags: [],
    criadoEm: new Date("2026-10-01T00:00:00Z"),
    atualizadoEm: new Date("2026-10-01T00:00:00Z"),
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
    fotos: [{ id: "f2", url: "https://guimaraes.kytto.com.br/f2.jpg", ordem: 1 }],
    destaque: false,
    tags: [],
    criadoEm: new Date("2026-10-01T00:00:00Z"),
    atualizadoEm: new Date("2026-10-01T00:00:00Z"),
  },
];

describe("Motor de Matchmaking IA", () => {
  it("deve ranquear primeiro o imóvel mais compatível financeiramente e por perfil", () => {
    const res = MotorMatchmakingIa.analisar(perfilMock, imoveisMock as any);
    expect(res.totalAnalisados).toBe(2);
    expect(res.recomendacoes.length).toBeGreaterThan(0);
    const melhorMatch = res.recomendacoes[0]!;
    expect(melhorMatch.codigoImovel).toBe("CN-101");
    expect(melhorMatch.scoreMatch).toBeGreaterThan(80);
    expect(melhorMatch.enquadramentoFinanceiro.viavel).toBe(true);
    expect(melhorMatch.enquadramentoFinanceiro.bancoRecomendado).toBeDefined();
  });
});
