import type { AnuncioMercado } from "@plataforma/mod-leiloes";
import { describe, expect, it } from "vitest";
import { coberturaTga } from "./cobertura-tga.ts";

const agora = new Date("2026-10-27T12:00:00Z");
const item = (n: number, preco: number, fonte = "concorrente-a"): AnuncioMercado => ({
  id: String(n),
  referencia: String(n),
  fonte,
  titulo: "Casa fictícia",
  url: `https://example.com/imovel/${n}`,
  cidade: "Tangará da Serra",
  uf: "MT",
  bairro: "Centro",
  tipo: "casa",
  operacao: "venda",
  preco,
  area: 100,
  baseArea: "construida",
  observadoEm: agora.toISOString(),
});
describe("cobertura observada e candidatos TGA", () => {
  it("exige amostra, duas fontes e recorte comparável, sem misturar leilão ou acervo", () => {
    const candidatos = [
      item(0, 250000),
      ...[400000, 410000, 420000, 430000, 440000].map((v, n) =>
        item(n + 1, v, n < 3 ? "concorrente-a" : "concorrente-b"),
      ),
    ];
    expect(coberturaTga(candidatos, agora).oportunidades[0]).toMatchObject({ referencia: "0", amostra: 5, fontes: 2 });
    expect(
      coberturaTga(
        candidatos.map((a) => ({ ...a, fonte: "unica" })),
        agora,
      ).oportunidades,
    ).toHaveLength(0);
    expect(
      coberturaTga(
        candidatos.map((a) => ({ ...a, operacao: "leilao" })),
        agora,
      ).oportunidades,
    ).toHaveLength(0);
    expect(coberturaTga(candidatos.slice(0, 5), agora).oportunidades).toHaveLength(0);
  });
  it("não transforma poucas referências, coordenadas ausentes ou dados antigos em cobertura total", () => {
    const r = coberturaTga(
      [
        item(0, 200000),
        { ...item(1, 400000), observadoEm: "2025-01-01T00:00:00Z" },
        { ...item(2, 300000), cidade: "Outra" },
      ],
      agora,
    );
    expect(r.resumo).toMatchObject({ referencias: 2, recentes: 1, comCoordenadas: 0, candidatosCompra: 0 });
    expect(
      coberturaTga(
        [
          { ...item(8, 200000), bairro: "Não informado" },
          { ...item(9, 220000), bairro: "Casa à Venda por R$ 220 mil" },
        ],
        agora,
      ).resumo.semBairro,
    ).toBe(2);
    expect(r.pontos).toHaveLength(0);
    expect(r.aviso).toContain("parcial");
  });
});
