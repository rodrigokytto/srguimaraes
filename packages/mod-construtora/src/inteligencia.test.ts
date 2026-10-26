import { describe, expect, it } from "vitest";
import { construirInteligencia, type MercadoConstrutora, type ObraInteligencia } from "./inteligencia.ts";

const obra: ObraInteligencia = {
  id: "obra-1",
  codigo: "OB-01",
  status: "entregue",
  tipo: "casa_venda",
  endereco: { cidade: "Tangará da Serra", bairro: "Centro", uf: "MT" },
  areaConstruidaM2: 90,
  fimPrevisto: "2026-10-01",
  fimReal: "2026-09-20",
  entregueEm: "2026-10-03",
};
const mercado: MercadoConstrutora = {
  custo: null,
  regional: {
    coletadoEm: "2026-10-23T12:00:00Z",
    janela: { ate: "2026-08" },
    referencias: [],
    porCidade: [{ cidade: "Tangará da Serra", unidades12m: 8, financiamentoMedio12m: 120000 }],
    empreendimentos: [
      {
        id: "mcmv:1",
        origem: "mcmv",
        nome: "Residencial Público",
        construtora: "Empresa Regional",
        cidade: "Tangará da Serra",
        situacao: "Concluído",
        unidades: 40,
        valorPorUnidade: 150000,
        assinadoEm: "2020-01-01",
        url: "https://www.gov.br/cidades/",
        area: null,
        quartos: null,
      },
    ],
  },
};
const montar = (obras = [obra], fonte: MercadoConstrutora | null = mercado, cidade?: string) =>
  construirInteligencia({
    obras,
    mercado: fonte,
    cidade,
    agora: new Date("2026-10-24T15:00:00Z"),
    falhaMercado: false,
  });

describe("inteligência territorial da construtora", () => {
  it("separa entrega própria de conclusão externa e financiamento de vendas", () => {
    const r = montar();
    expect(r.historicoProprio).toEqual([{ ano: 2026, concluidas: 1, entregues: 1 }]);
    expect(r.resumo.empreendimentosObservados).toBe(1);
    expect(r.resumo.vendasMercado).toBeNull();
    expect(r.financiamentos[0]?.unidades12m).toBe(8);
    expect(r.empreendimentos[0]?.naturezaValor).toBe("contrato_mcmv");
  });
  it("deduplica IDs externos e não infere datas pela assinatura do contrato", () => {
    const duplicado = structuredClone(mercado);
    duplicado.regional!.empreendimentos.push(duplicado.regional!.empreendimentos[0]!);
    const r = montar([], duplicado);
    expect(r.resumo.empreendimentosObservados).toBe(1);
    expect(r.historicoProprio).toEqual([]);
  });
  it("filtra cidade normalizada em todas as projeções e não mistura UFs", () => {
    const r = montar(
      [obra, { ...obra, id: "fora", endereco: { cidade: "Tangará da Serra", bairro: "Centro", uf: "GO" } }],
      mercado,
      "tangara da serra",
    );
    expect(r.obras).toHaveLength(1);
    expect(r.empreendimentos).toHaveLength(1);
    expect(montar([obra], mercado, "Sapezal").obras).toEqual([]);
    expect(montar([obra], mercado, "Sapezal").financiamentos).toEqual([]);
  });
  it("não expõe nome do cliente, endereço exato ou responsável da obra", () => {
    const r = montar([
      {
        ...obra,
        nome: "Dado particular",
        clientePessoaId: "pessoa",
        responsavelTecnico: { nome: "Pessoa" },
        endereco: { ...obra.endereco, logradouro: "Rua particular" },
      } as ObraInteligencia,
    ]);
    const json = JSON.stringify(r);
    expect(json).not.toMatch(/Dado particular|clientePessoaId|responsavelTecnico|Rua particular/);
  });
  it("mostra lacuna em vez de zero de mercado e não infere vendas", () => {
    const r = montar([], null);
    expect(r.resumo.empreendimentosObservados).toBeNull();
    expect(r.cobertura.estado).toBe("sem_coleta");
    expect(r.oportunidades.map((x) => x.id)).toContain("conectar-portfolio");
  });
  it("distingue falha de serviço de fonte sem coleta", () => {
    const r = construirInteligencia({
      obras: [],
      mercado: null,
      falhaMercado: true,
      agora: new Date("2026-10-24T15:00:00Z"),
    });
    expect(r.cobertura.estado).toBe("indisponivel");
  });
  it("limita o grafo sem arestas penduradas e mantém tabela completa", () => {
    const m = structuredClone(mercado);
    m.regional!.empreendimentos = Array.from({ length: 250 }, (_, i) => ({
      ...m.regional!.empreendimentos[0]!,
      id: `e${i}`,
      construtora: `C${i}`,
    }));
    const r = montar([], m);
    expect(r.grafo.nos.length).toBeLessThanOrEqual(400);
    expect(r.grafo.limitado).toBe(true);
    expect(r.empreendimentos).toHaveLength(250);
    const ids = new Set(r.grafo.nos.map((n) => n.id));
    expect(r.grafo.arestas.every((a) => ids.has(a.origem) && ids.has(a.destino))).toBe(true);
  });
  it("exclui datas inválidas e futuras da série histórica", () => {
    expect(montar([{ ...obra, entregueEm: "2026-02-31", fimReal: "2027-01-01" }]).historicoProprio).toEqual([]);
  });
});
