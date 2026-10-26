import { expect, it } from "vitest";
import { enriquecerInteligencia } from "./inteligencia-estrategica.ts";
import { type ProjetoPublico, projetarSinais, type SinaisPublicos } from "./sinais-publicos.ts";

const fonte = <T>(dados: T) => ({
  dados,
  estado: "sucesso" as const,
  coletadoEm: "2026-10-26",
  tentativaEm: "2026-10-26",
  historico: [],
  parcial: false,
});
const projeto: ProjetoPublico = {
  id: "teste",
  fonte: "obrasgov",
  municipios: [
    { cidade: "Tangará da Serra", codigoIbge: "5107958" },
    { cidade: "Sapezal", codigoIbge: "5107875" },
  ],
  objeto: "Projeto fictício",
  orgao: "Órgão",
  etapa: "Em execução",
  referencia: "2022-01-01",
  previsao: null,
  valor: 100,
  naturezaValor: "Investimento previsto",
  execucaoPct: 20,
  execucaoEm: "2026-10-01",
  url: "https://example.com",
  compraId: null,
  projetoObrasgovId: "teste",
};
it("projeção filtra território e grafo não duplica projeto multicípio nem relaciona nomes iguais", () => {
  const s: SinaisPublicos = {
    fontes: {
      ibge: fonte([]),
      sinapi: fonte(null),
      pncp: fonte([]),
      obrasgov: fonte([projeto]),
      contratos: fonte([{ ...projeto, fonte: "contratos", id: "contrato", projetoObrasgovId: "teste" }]),
    },
  };
  const sinais = projetarSinais(s, (c) => c === "Tangará da Serra", new Date("2026-10-26"));
  expect(sinais.projetos).toHaveLength(2);
  expect(projetarSinais(s, (c) => c === "Denise", new Date()).projetos).toEqual([]);
  const r = enriquecerInteligencia({
    sinais,
    cidades: ["Tangará da Serra", "Sapezal"],
    cidade: "Tangará da Serra",
    obras: [],
    empreendimentos: [],
    financiamentos: [],
    cobertura: { estado: "ok", coletadoEm: null, referenciaFinanciamentos: null },
    grafo: { nos: [], arestas: [], limitado: false },
  });
  expect(r.grafo.nos.filter((n) => n.tipo === "projeto_publico")).toHaveLength(2);
  expect(r.grafo.nos.some((n) => n.rotulo === "Sapezal")).toBe(false);
  expect(
    r.grafo.arestas.some(
      (a) => a.origem === "projeto_publico:contratos:contrato" && a.destino === "projeto_publico:obrasgov:teste",
    ),
  ).toBe(true);
  expect(
    r.grafo.arestas.every(
      (a) => r.grafo.nos.some((n) => n.id === a.origem) && r.grafo.nos.some((n) => n.id === a.destino),
    ),
  ).toBe(true);
});
