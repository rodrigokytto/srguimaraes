import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { analiseReferenciaV1 } from "./fixtures/analise-referencia-v1.ts";
import { type AnuncioMercado, analisarAnuncios, RadarMercado, type RegistroAnuncio } from "./mercado.ts";

const agora = new Date("2026-10-31T20:00:00.000Z");
const dia = 86_400_000;
const anuncio = (i: number, extra: Partial<AnuncioMercado> = {}): AnuncioMercado => ({
  id: `sintetico-${i}`,
  fonte: "acervo",
  referencia: `${i}`,
  titulo: "Imóvel exclusivamente fictício",
  url: `https://example.com/imovel/${i}`,
  cidade: "Tangará da Serra",
  uf: "MT",
  bairro: "Centro",
  tipo: "casa",
  operacao: "venda",
  preco: 180000 + i * 1000,
  area: 100,
  baseArea: "construida",
  observadoEm: agora.toISOString(),
  ...extra,
});
function conferir(entradas: AnuncioMercado[]) {
  const original = structuredClone(entradas);
  expect(analisarAnuncios(entradas, agora)).toStrictEqual(analiseReferenciaV1(entradas, agora));
  expect(entradas).toStrictEqual(original);
}

describe("análise de mercado preserva a regra publicada com índices por recorte", () => {
  it("preserva limiares reais, arredondamento, validade e fronteiras de idade e área", () => {
    for (const preco of [79999, 80000, 80001, 149999, 150000, 150001, 169999, 170000, 170001]) {
      for (const idade of [-1, 0, 7 * dia - 1, 7 * dia, 30 * dia, 30 * dia + 1]) {
        const refs = [180000, 190000, 200000, 210000, 220000].map((preco, i) =>
          anuncio(i, { preco, observadoEm: new Date(+agora - idade).toISOString() }),
        );
        conferir([
          anuncio(100, { fonte: "parceiro", preco }),
          ...refs,
          ...[69.999, 70, 130, 130.001, null].map((area, i) => anuncio(200 + i, { area })),
        ]);
      }
    }
    const vermelha = analisarAnuncios(
      [
        anuncio(100, { fonte: "parceiro", preco: 150000 }),
        ...[180000, 190000, 200000, 210000, 220000].map((preco, i) => anuncio(i, { preco })),
      ],
      agora,
    )[0];
    expect(vermelha).toMatchObject({ alerta: { nivel: "vermelho" }, oportunidade: true, amostra: 5 });
  });

  it("conserva ordem, última referência, URL mais recente, empates e duplicidades", () => {
    const entradas = [
      anuncio(90, { fonte: "parceiro", preco: 100000 }),
      anuncio(1, { preco: 200000, observadoEm: new Date(+agora - dia).toISOString() }),
      anuncio(2, { preco: 210000, url: "https://example.com/mesma-pagina" }),
      anuncio(3, { preco: 220000, url: "https://example.com/mesma-pagina" }),
      anuncio(4, { preco: 230000, cidade: " TANGARA  DA SERRA ", bairro: " cÉntro " }),
      anuncio(5, { preco: 230000 }),
      anuncio(6, { preco: 240000, bairro: "Centro|outro" }),
      anuncio(7, { preco: 250000, cidade: "Denise" }),
      anuncio(8, { preco: 260000, baseArea: "terreno" }),
      anuncio(9, { preco: 270000, bairro: "" }),
      anuncio(10, { preco: 280000, operacao: "leilao" }),
      anuncio(1, { preco: 201000 }),
      anuncio(91, { fonte: "captura", preco: 100000 }),
    ];
    conferir(entradas);
    conferir([...entradas].reverse());
    conferir([]);
  });

  it("equivale à versão publicada em lotes determinísticos de recortes mistos", () => {
    let semente = 417;
    const proximo = (n: number) => {
      semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
      return semente % n;
    };
    for (let lote = 0; lote < 24; lote++) {
      const entradas = Array.from({ length: 80 }, (_, i) =>
        anuncio(i, {
          fonte: ["acervo", "parceiro", "captura"][proximo(3)]!,
          cidade: ["Tangará da Serra", " tangara  da serra ", "Denise"][proximo(3)]!,
          bairro: ["Centro", " CÉNTRO ", "Jardim dos Ipês", "", "bairro|especial"][proximo(5)]!,
          tipo: (["casa", "terreno", "apartamento"] as const)[proximo(3)]!,
          operacao: (["venda", "locacao", "leilao"] as const)[proximo(3)]!,
          baseArea: ([null, "construida", "terreno", "privativa"] as const)[proximo(4)]!,
          area: [null, 70, 100, 130, 131][proximo(5)]!,
          preco: 100000 + proximo(8) * 10000,
          url: `https://example.com/pagina/${proximo(60)}`,
          observadoEm: new Date(
            +agora - [-1, 0, 7 * dia - 1, 7 * dia, 30 * dia, 30 * dia + 1][proximo(6)]!,
          ).toISOString(),
        }),
      );
      entradas.push({ ...entradas[0]!, preco: 150000 });
      conferir(entradas);
    }
  });

  it("normaliza cidade e bairro uma vez por anúncio único, sem depender do número de pares", () => {
    const entradas = Array.from({ length: 600 }, (_, i) => anuncio(i));
    const normalizar = vi.spyOn(String.prototype, "normalize");
    try {
      analisarAnuncios(entradas, agora);
      expect(normalizar).toHaveBeenCalledTimes(2 * entradas.length);
    } finally {
      normalizar.mockRestore();
    }
  });

  it("consulta mantém a primeira ocorrência do histórico usada antes por find", async () => {
    const tenant = "00000000-0000-4000-8000-000000000001",
      empresa = "00000000-0000-4000-8000-000000000011";
    const radar = new RadarMercado({ repositorio: new RegistrosMemoria(), fontes: [], agora: () => agora });
    const base = await radar.referencias(tenant, empresa);
    const registro = (preco: number): RegistroAnuncio => ({
      ...anuncio(1, { fonte: "parceiro", preco }),
      primeiraVezEm: new Date(+agora - dia).toISOString(),
      ultimaColetaEm: agora.toISOString(),
      historico: [
        {
          em: new Date(+agora - dia).toISOString(),
          preco: 200000,
          operacao: "venda",
          tipo: "casa",
          area: 100,
          baseArea: "construida",
        },
        { em: agora.toISOString(), preco, operacao: "venda", tipo: "casa", area: 100, baseArea: "construida" },
      ],
    });
    const primeiro = registro(180000),
      ultimo = registro(100000);
    vi.spyOn(radar, "referencias").mockResolvedValue({ ...base, anuncios: [primeiro, ultimo], ativos: [ultimo] });
    expect((await radar.consultar(tenant, empresa)).analises[0]?.quedaPrecoPct).toBe(-10);
  });
});
