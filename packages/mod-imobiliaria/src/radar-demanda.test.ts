import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import type { RegistroBusca } from "./inteligencia.ts";
import { radarDemanda } from "./radar-demanda.ts";
import type { Lead } from "./tipos.ts";

const agora = new Date("2026-10-26T12:00:00Z");
const site = siteGuimaraes();
function busca(
  id: string,
  dias = 1,
  filtros: RegistroBusca["filtros"] = { tipos: ["casa"], precoMax: 450000 },
): RegistroBusca {
  return {
    id,
    tenantId: DEMO_TENANT,
    empresaId: site.empresaId,
    texto: "texto privado não projetável",
    filtros,
    total: 0,
    criadoEm: new Date(+agora - dias * 86400000),
  };
}
const calcular = (buscas: RegistroBusca[], extra: Partial<Parameters<typeof radarDemanda>[0]> = {}) =>
  radarDemanda({ site, agora, dias: 30, buscas, leads: [], imoveis: [], ...extra });
describe("radar de demanda", () => {
  it("não conta eventos como compradores e elimina IDs repetidos", () => {
    const b = busca("a");
    const r = calcular([b, b, busca("b")]);
    expect(r.segmentos[0]?.buscas).toBe(2);
    expect(JSON.stringify(r)).not.toContain("texto privado");
    expect(r.segmentos[0]?.oferta).toBe(0);
  });
  it("ignora paginação, ordenação e ordem de listas, mas preserva critérios diferentes", () => {
    const r = calcular([
      busca("a", 1, { tipos: ["casa", "apartamento"], pagina: 1 }),
      busca("b", 1, { tipos: ["apartamento", "casa"], pagina: 2, ordem: "menor_preco" }),
      busca("c", 1, { tipos: ["casa"], precoMax: 100000 }),
    ]);
    expect(r.segmentos).toHaveLength(2);
    expect(r.segmentos.some((x) => x.buscas === 2)).toBe(true);
  });
  it("respeita tenant, empresa, datas e janelas sem sobreposição", () => {
    const r = calcular([
      busca("a"),
      busca("prev", 31),
      busca("limite", 30),
      busca("velha", 61),
      busca("futuro", -1),
      { ...busca("x"), tenantId: "outro" },
      { ...busca("y"), empresaId: "outra" },
      { ...busca("z"), criadoEm: new Date("inválida") },
    ]);
    expect(r.segmentos[0]).toMatchObject({ buscas: 2, buscasAnteriores: 1 });
  });
  it("não interpreta texto livre como perfil, nem lista sem critérios como demanda", () => {
    const r = calcular([busca("a", 1, {}), busca("b", 1, { texto: "nome privado" })]);
    expect(r.segmentos).toHaveLength(0);
    expect(r.cobertura.semCriterios).toBe(2);
  });
  it("conta somente oferta publicada, da cidade e empresa corretas", () => {
    const i = imoveisDemonstracao(agora)[0]!;
    const f = { tipos: [i.tipo], cidade: i.cidade };
    const r = calcular([busca("a", 1, f)], {
      imoveis: [
        { ...i, status: "publicado" },
        { ...i, id: "reservado", status: "reservado" },
        { ...i, id: "outra", empresaId: "outra", status: "publicado" },
      ],
    });
    expect(r.segmentos[0]?.oferta).toBe(1);
  });
  it("não inventa crescimento percentual quando não há base anterior", () => {
    const s = calcular([busca("a")]).segmentos[0]!;
    expect(s.variacaoPct).toBeNull();
    expect(s.evidencias.length).toBeGreaterThan(0);
    expect(s.pontuacao).toBeLessThanOrEqual(100);
  });
  it("mantém a série anterior sem transformá-la em demanda atual", () => {
    expect(calcular([busca("antiga", 31)]).segmentos[0]).toMatchObject({
      buscas: 0,
      buscasAnteriores: 1,
      pontuacao: 0,
    });
  });
  it("não lê identidades do pedido no resultado e exclui encerrados", () => {
    const lead = {
      id: "p",
      tenantId: DEMO_TENANT,
      empresaId: site.empresaId,
      tipo: "encomenda",
      status: "novo",
      encomenda: { tipos: ["casa"] },
      criadoEm: agora,
      atualizadoEm: agora,
      telefone: "NÃO EXPOR",
      nome: "NÃO EXPOR",
    } as Lead;
    const r = calcular([], { leads: [lead, { ...lead, id: "fim", status: "ganho" }] });
    expect(r.segmentos[0]?.encomendasAbertas).toBe(1);
    expect(JSON.stringify(r)).not.toContain("NÃO EXPOR");
  });
  it("todo vínculo do grafo tem origem e destino presentes", () => {
    const g = calcular([busca("a")]).grafo;
    const ids = new Set(g.nos.map((x) => x.id));
    expect(g.arestas.every((x) => ids.has(x.de) && ids.has(x.para))).toBe(true);
    expect(g.nos.some((x) => x.tipo === "demanda")).toBe(true);
  });
});
