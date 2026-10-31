import type { AnuncioMercado } from "./anuncio-mercado.ts";
/** Dados exclusivamente sintéticos para regressão e medição de desempenho. */
export function amostraAnalise(quantidade: number, semente = 17): AnuncioMercado[] {
  let estado = semente;
  const n = (max: number) => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return estado % max;
  };
  return Array.from({ length: quantidade }, (_, i) => ({
    id: String(i),
    fonte: i % 4 === 0 ? "acervo" : `fonte-${n(7)}`,
    referencia: String(i % 173),
    titulo: `Imóvel fictício ${i}`,
    url: `https://example.invalid/imovel/${i % 137}`,
    cidade: ["Tangará da Serra", "TANGARA DA SERRA", "Denise"][n(3)]!,
    // UF fora do contrato incluída deliberadamente para testar isolamento do comparável.
    uf: (n(11) ? "MT" : "SP") as AnuncioMercado["uf"],
    bairro: ["Centro", "CENTRO", "Jardim Itália", "Jardim Italia", "", "Parque do Bosque"][n(6)]!,
    tipo: (["casa", "terreno", "apartamento"] as const)[n(3)]!,
    operacao: (["venda", "locacao", "leilao"] as const)[n(3)]!,
    preco: (n(15) + 1) * 50000,
    area: n(7) ? (n(8) + 1) * 50 : null,
    baseArea: (["construida", "terreno", null] as const)[n(3)]!,
    observadoEm: new Date(Date.UTC(2026, 9, 31, 12) - [0, 6, 7, 29, 30, 31, -1][n(7)]! * 86400000).toISOString(),
  }));
}

export function amostraAlertas(): AnuncioMercado[] {
  return amostraAnalise(240).map((a, i) => ({
    ...a,
    id: String(i),
    referencia: String(i),
    url: `https://example.invalid/alerta/${i}`,
    cidade: "Tangará da Serra",
    uf: "MT",
    bairro: i % 2 ? "Jardim Itália" : "Jardim Italia",
    tipo: "casa",
    operacao: "venda",
    area: 100 + (i % 3) * 20,
    baseArea: "construida",
    preco: a.fonte === "acervo" ? 500000 + i * 123 : 220000 + i * 123,
    observadoEm: "2026-10-30T12:00:00Z",
  }));
}
