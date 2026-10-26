import { expect, it } from "vitest";
import { construirInteligencia, type MercadoConstrutora } from "./inteligencia.ts";

it("recorta 60 meses por assinatura sem interpretar como data de conclusão e informa exclusões", () => {
  const base = {
    origem: "mcmv" as const,
    nome: "Empreendimento fictício",
    construtora: "Empresa fictícia",
    cidade: "Tangará da Serra",
    situacao: "Concluído",
    unidades: 10,
    valorPorUnidade: null,
    url: null,
    area: null,
    quartos: null,
  };
  const mercado: MercadoConstrutora = {
    custo: null,
    regional: {
      coletadoEm: "2026-10-26T12:00:00Z",
      janela: { ate: "2026-08" },
      referencias: [],
      porCidade: [],
      empreendimentos: [
        { ...base, id: "limite", assinadoEm: "2021-10-26" },
        { ...base, id: "antigo", assinadoEm: "2021-10-25" },
        { ...base, id: "sem-data", assinadoEm: null },
        { ...base, id: "futuro", assinadoEm: "2026-10-27" },
        { ...base, id: "invalido", assinadoEm: "2026-02-30" },
      ],
    },
  };
  const r = construirInteligencia({
    obras: [],
    mercado,
    falhaMercado: false,
    agora: new Date("2026-10-26T14:00:00Z"),
    periodo: "60_meses",
  });
  expect(r.empreendimentos.map((e) => e.id)).toEqual(["limite"]);
  expect(r.cobertura.temporal.excluidos).toBe(4);
  expect(r.cobertura.temporal.de).toBe("2021-10-26");
  expect(r.historicoProprio).toEqual([]);
  const ids = new Set(r.grafo.nos.map((n) => n.id));
  expect(r.grafo.arestas.every((a) => ids.has(a.origem) && ids.has(a.destino))).toBe(true);
});
