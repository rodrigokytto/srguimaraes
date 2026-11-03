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
    expect(d.fontesEstrategicas.find((f) => f.id === "pncp")?.estado).toBe(
      "Coletor disponível; aguardando primeira coleta",
    );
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

it("sinais respeitam cidade e prazo, sem depender do filtro de empreendimentos", async () => {
  const { projetarSinais } = await import("./sinais-publicos.ts");
  const fonte = <T>(dados: T) => ({
    dados,
    coletadoEm: "2026-10-24T12:00:00Z",
    tentativaEm: "2026-10-25T12:00:00Z",
    estado: "falha" as const,
    parcial: false,
    historico: [],
  });
  const e = {
    id: "teste",
    cidade: "Tangará da Serra",
    codigoIbge: "5107958",
    objeto: "Reforma fictícia",
    orgao: "Órgão fictício",
    modalidade: "Concorrência",
    valorEstimado: 1,
    publicadoEm: "2026-10-20",
    encerraEm: "2026-10-25T12:00:00Z",
    url: "https://pncp.gov.br",
  };
  const s = {
    fontes: {
      ibge: fonte([
        {
          codigoIbge: "5107958",
          cidade: e.cidade,
          habitantes: 100,
          referencia: "2022",
          url: "https://sidra.ibge.gov.br",
        },
      ]),
      sinapi: fonte(null),
      pncp: fonte([e, { ...e, id: "outro", cidade: "Sapezal", encerraEm: "2026-11-01T12:00:00Z" }]),
    },
  };
  const d = projetarSinais(s, (c) => c === "Tangará da Serra", new Date("2026-10-26T12:00:00Z"));
  expect(d.editais).toHaveLength(0);
  expect(d.prazosEncerrados).toBe(1);
  expect(d.populacao).toHaveLength(1);
  expect(d.fontes.find((f) => f.id === "pncp")?.desatualizada).toBe(true);
});

it("fonte ainda não consultada permanece pendente após coleta de outra fonte", async () => {
  const { projetarSinais } = await import("./sinais-publicos.ts");
  const vazia = {
    dados: null,
    coletadoEm: null,
    tentativaEm: "",
    estado: "falha" as const,
    parcial: false,
    historico: [],
  };
  const s = { fontes: { ibge: vazia, sinapi: vazia, pncp: vazia } };
  expect(projetarSinais(s, () => true, new Date()).fontes.every((f) => f.estado === "pendente")).toBe(true);
});

describe("cartórios regionais", () => {
  it("inclui sete serventias únicas sem inferir relações com empreendimentos", () => {
    const d = montar();
    const cartorios = d.grafo.nos.filter((n) => n.tipo === "cartorio");
    expect(cartorios).toHaveLength(7);
    expect(new Set(cartorios.map((n) => n.id)).size).toBe(7);
    expect(
      d.grafo.arestas.filter((a) => a.destino.startsWith("cartorio:")).every((a) => a.origem.startsWith("cidade:")),
    ).toBe(true);
    expect(cartorios.every((n) => n.link?.startsWith("https://gif.tjmt.jus.br/"))).toBe(true);
  });
  it("filtra municípios e preserva a distinção entre notas e registro de imóveis", () => {
    const d = montar("Nova Olímpia");
    const cartorios = d.grafo.nos.filter((n) => n.tipo === "cartorio");
    expect(cartorios.map((n) => n.id)).toEqual(["cartorio:065482"]);
    expect(cartorios[0]?.campos).toContainEqual({ nome: "Registro de imóveis", valor: "Não consta nesta atribuição" });
    expect(montar("Tangará da Serra").grafo.nos.filter((n) => n.tipo === "cartorio")).toHaveLength(4);
    expect(montar("Sapezal").grafo.nos.filter((n) => n.tipo === "cartorio")).toHaveLength(0);
  });
});
