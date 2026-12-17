import { describe, expect, it } from "vitest";
import { type AnuncioMercado, analisarAnuncios } from "./mercado.ts";
import { diagnosticarRegiao, referenciasGrafoConfirmadas } from "./negocios-regionais.ts";

const agora = new Date("2026-10-27T15:00:00Z");
const anuncio = (id: string, preco = 200000, fonte = "acervo"): AnuncioMercado => ({
  id,
  fonte,
  referencia: id,
  titulo: `Imóvel fictício ${id}`,
  url: `https://example.com/imovel/${id}`,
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
const saude = [
  {
    id: "parceiro",
    nome: "Parceiro fictício",
    habilitado: true,
    ultima: { estado: "concluida", iniciadaEm: agora.toISOString() },
    sucesso: { estado: "concluida", iniciadaEm: agora.toISOString() },
  },
];
const concorrentes = [
  {
    id: "ficticio",
    nome: "Empresa fictícia",
    cidade: "Tangará da Serra",
    url: "https://example.com",
    verificadoEm: "2026-10-27",
    segmento: "imobiliaria" as const,
  },
];
const diagnostico = (anuncios: AnuncioMercado[], fontes = saude) =>
  diagnosticarRegiao({ analises: analisarAnuncios(anuncios, agora), fontes, concorrentes, agora });
describe("Negócios regionais por evidência", () => {
  it("conecta referência externa recente a três comparáveis sem inventar receita ou aprovação", () => {
    const d = diagnostico([
      anuncio("externo", 150000, "parceiro"),
      anuncio("a", 200000),
      anuncio("b", 210000),
      anuncio("c", 220000),
    ]);
    expect(d.candidatos).toHaveLength(1);
    expect(d.candidatos[0]).toMatchObject({ precoCentavos: 15000000, amostra: 3, natureza: "preco_anunciado" });
    expect(d.concorrentes[0]).toMatchObject({ recentes: 1, estado: "observado" });
    expect(d.cidades.find((c) => c.cidade === "Tangará da Serra")).toMatchObject({
      ofertasProprias: 3,
      ofertasExternas: 1,
      candidatos: 1,
    });
  });
  it("não confunde a contagem de anúncios, concorrentes e compradores", () => {
    const d = diagnostico([anuncio("a", 150000, "parceiro"), anuncio("b", 160000, "parceiro")]);
    expect(d.indicadores.concorrentesObservados).toBe(1);
    expect(d.indicadores.anunciosExternosRecentes).toBe(2);
    expect(d.candidatos).toEqual([]);
    expect(d.concorrentes[0]).not.toHaveProperty("clientes");
  });
  it("retira dados fora da região, antigos e futuros sem somá-los à cobertura recente", () => {
    const d = diagnostico([
      { ...anuncio("fora", 150000, "parceiro"), cidade: "Cuiabá" },
      { ...anuncio("antigo", 150000, "parceiro"), observadoEm: "2026-01-01T00:00:00Z" },
      { ...anuncio("futuro", 150000, "parceiro"), observadoEm: "2026-10-28T00:00:00Z" },
    ]);
    expect(d.indicadores.anunciosExternosRecentes).toBe(0);
    expect(d.candidatos).toHaveLength(0);
    expect(d.concorrentes[0]?.estado).toBe("desatualizado");
  });
  it("falha posterior, fonte desligada ou sem sucesso não gera candidato", () => {
    const itens = [anuncio("x", 150000, "parceiro"), anuncio("a"), anuncio("b", 210000), anuncio("c", 220000)];
    for (const fontes of [
      [],
      [{ ...saude[0]!, habilitado: false }],
      [{ ...saude[0]!, ultima: { estado: "falha", iniciadaEm: "2026-10-27T15:01:00Z" } }],
      [{ ...saude[0]!, sucesso: { estado: "concluida", iniciadaEm: "2026-10-20T00:00:00Z" } }],
    ])
      expect(diagnostico(itens, fontes).candidatos).toEqual([]);
  });
  it("mantém leilões e possíveis duplicados fora dos candidatos", () => {
    const d = diagnostico([
      anuncio("x", 150000, "parceiro"),
      anuncio("duplicado", 150000, "parceiro"),
      { ...anuncio("leilao", 100000, "parceiro"), operacao: "leilao" },
      anuncio("a"),
      anuncio("b", 210000),
      anuncio("c", 220000),
    ]);
    expect(d.candidatos).toEqual([]);
  });
  it("aceita Nortelândia no recorte e não atribui host falso a concorrente", () => {
    const d = diagnostico([
      { ...anuncio("n", 150000, "parceiro"), cidade: "Nortelândia", url: "https://example.com.evil.invalid/imovel/n" },
    ]);
    expect(d.cidades.find((c) => c.cidade === "Nortelândia")?.ofertasExternas).toBe(1);
    expect(d.concorrentes[0]?.recentes).toBe(0);
  });
});
it("só liga oferta ao grafo depois de sincronização confirmada que cubra a observação", () => {
  const a = { ...analisarAnuncios([anuncio("a")], agora)[0]!, grafoId: "no-ficticio" };
  expect(referenciasGrafoConfirmadas([a], null)[0]?.grafoId).toBeNull();
  expect(
    referenciasGrafoConfirmadas([a], { estado: "falha_reparavel", em: agora.toISOString() })[0]?.grafoId,
  ).toBeNull();
  expect(
    referenciasGrafoConfirmadas([a], { estado: "sincronizado", em: "2026-10-26T00:00:00Z" })[0]?.grafoId,
  ).toBeNull();
  expect(referenciasGrafoConfirmadas([a], { estado: "sincronizado", em: agora.toISOString() })[0]?.grafoId).toBe(
    "no-ficticio",
  );
});
it("reúne a relação oficial e o catálogo de captura sem tratar a própria empresa como concorrente", () => {
  const d = diagnosticarRegiao({ analises: [], fontes: [], agora });
  expect(d.concorrentes.map((c) => c.nome)).toEqual(
    expect.arrayContaining(["Aí Achei Imóveis", "Grupo Moradda", "Construtora Lorenzetti", "Elevare Construtora"]),
  );
  expect(d.concorrentes.some((c) => c.nome === "Guimarães Imóveis")).toBe(false);
  expect(d.concorrentes.find((c) => c.nome === "Aí Achei Imóveis")).toMatchObject({
    estado: "catalogado",
    naturezaReferencia: "documental",
  });
});
