import { describe, expect, it } from "vitest";
import { construirInteligencia, type MercadoConstrutora } from "./inteligencia.ts";

const mercado: MercadoConstrutora = {
  custo: null,
  regional: {
    coletadoEm: "2026-10-26T12:00:00Z",
    janela: { ate: "2026-08" },
    referencias: [],
    porCidade: [{ cidade: "Tangará da Serra", unidades12m: 12, financiamentoMedio12m: 100000 }],
    empreendimentos: [
      {
        id: "a",
        origem: "mcmv",
        nome: "Teste A",
        construtora: "Empresa Teste",
        cidade: "Tangará da Serra",
        situacao: "Em execução",
        unidades: 40,
        valorPorUnidade: 150000,
        assinadoEm: "2024-01-01",
        url: "https://www.gov.br/cidades/",
        area: null,
        quartos: null,
      },
      {
        id: "b",
        origem: "mcmv",
        nome: "Teste B",
        construtora: "Empresa Teste",
        cidade: "Tangará da Serra",
        situacao: "Em execução",
        unidades: null,
        valorPorUnidade: null,
        assinadoEm: null,
        url: null,
        area: null,
        quartos: null,
      },
    ],
  },
};
const montar = (cidade?: string, fonte: MercadoConstrutora | null = mercado) =>
  construirInteligencia({
    obras: [],
    mercado: fonte,
    cidade,
    agora: new Date("2026-10-26T15:00:00Z"),
    falhaMercado: false,
  });
describe("grafo estratégico", () => {
  it("expõe soma parcial com denominador e não funde empresas homônimas", () => {
    const d = montar();
    const t = d.diagnosticos.find((x) => x.cidade === "Tangará da Serra")!;
    expect(t.unidadesInformadas).toBe(40);
    expect(t.comUnidades).toBe(1);
    expect(t.empreendimentos).toBe(2);
    expect(t.semData).toBe(1);
    expect(t.financiamentos12m).toBe(12);
    expect(d.grafo.nos.filter((n) => n.tipo === "construtora")).toHaveLength(2);
    expect(d.grafo.nos.some((n) => n.tipo === "fonte")).toBe(true);
  });
  it("não inventa indicadores em cidade sem cobertura e respeita filtro", () => {
    const d = montar("Sapezal");
    expect(d.diagnosticos).toHaveLength(1);
    expect(d.diagnosticos[0]?.unidadesInformadas).toBeNull();
    expect(d.diagnosticos[0]?.financiamentos12m).toBeNull();
    expect(d.grafo.nos.some((n) => n.rotulo === "Tangará da Serra")).toBe(false);
  });
  it("distingue contexto editorial verificado de integração ativa", () => {
    const d = montar(undefined, null);
    expect(d.fontesEstrategicas.find((f) => f.id === "pncp")?.estado).toBe("Disponível para integração");
    expect(d.fontesEstrategicas.every((f) => f.url.startsWith("https://"))).toBe(true);
    expect(d.contextoVerificado.every((e) => e.consultadoEm === "2026-10-26" && e.url.startsWith("https://"))).toBe(
      true,
    );
    expect(d.grafo.nos.some((n) => n.tipo === "indicador")).toBe(false);
  });
  it("mostra cidade com financiamento mesmo sem empreendimento", () => {
    const m = structuredClone(mercado);
    m.regional!.empreendimentos = [];
    const d = montar(undefined, m);
    expect(d.grafo.nos.some((n) => n.tipo === "indicador")).toBe(true);
    const ids = new Set(d.grafo.nos.map((n) => n.id));
    expect(d.grafo.arestas.every((a) => ids.has(a.origem) && ids.has(a.destino))).toBe(true);
  });
  it("explica financiamento sem misturar janela temporal", () => {
    const d = montar();
    const indicador = d.grafo.nos.find((n) => n.tipo === "indicador");
    expect(indicador?.detalhe).toContain("2026-08");
    expect(indicador?.detalhe).toContain("12 meses");
  });
});
