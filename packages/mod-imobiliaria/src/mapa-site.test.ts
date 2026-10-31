import { describe, expect, it } from "vitest";
import { DEMO_EMPRESA_CASA_NOVA, DEMO_TENANT, imoveisDemonstracao } from "./demo.ts";
import type { RegistroBusca } from "./inteligencia.ts";
import { mapaTerritorialSite } from "./mapa-site.ts";

const agora = new Date("2026-10-30T15:00:00Z");
const imoveis = imoveisDemonstracao(agora);
const base = { tenantId: DEMO_TENANT, empresaId: DEMO_EMPRESA_CASA_NOVA, agora, dias: 30 };
const busca = (id: string, bairros?: string[], extra = {}): RegistroBusca => ({
  id,
  tenantId: base.tenantId,
  empresaId: base.empresaId,
  criadoEm: agora,
  texto: "texto privado que não pode sair",
  total: 0,
  filtros: { cidade: "Tangará da Serra", bairros },
  ...extra,
});

describe("mapa territorial do site", () => {
  it("deduplica a busca e o bairro sem inventar ponto para falta de oferta", () => {
    const b = busca("b", ["Centro", "CENTRO", "Bairro sem oferta"]);
    const r = mapaTerritorialSite({ ...base, imoveis, buscas: [b, b], leads: [] });
    expect(r.buscasLocalizadasPorBairro).toBe(1);
    expect(r.regioes.find((x) => x.chave === "centro")).toMatchObject({ buscas: 1, semResultado: 1 });
    expect(r.regioes.find((x) => x.chave === "bairro sem oferta")).toMatchObject({
      buscas: 1,
      ofertas: 0,
      centro: null,
    });
    expect(JSON.stringify(r)).not.toContain("texto privado");
    expect(JSON.stringify(r)).not.toContain("enderecoPrivado");
  });
  it("não confunde cidade ausente, homônimos, outro tenant ou período", () => {
    const r = mapaTerritorialSite({
      ...base,
      imoveis,
      buscas: [
        busca("a", ["Centro"], { filtros: { cidade: "Cuiabá", bairros: ["Centro"] } }),
        busca("b", ["Centro"], { tenantId: "outro" }),
        busca("c", ["Centro"], { criadoEm: new Date("2020-01-01") }),
        busca("d", undefined, { filtros: {} }),
      ],
      leads: null,
    });
    expect(r.buscasLocalizadasPorBairro).toBe(0);
    expect(r.buscasSemRegiao).toBe(1);
    expect(r.pedidosDisponiveis).toBe(false);
    expect(r.regioes.every((x) => x.pedidos === null)).toBe(true);
  });
  it("coordenadas inválidas não viram referência e o filtro não redistribui demanda ampla", () => {
    const alvo = { ...imoveis[0]!, bairro: "Coordenada inválida", latitude: 0, longitude: 0 };
    const r = mapaTerritorialSite({
      ...base,
      imoveis: [alvo],
      buscas: [
        busca("a", ["Coordenada inválida"]),
        busca("b", ["Centro"], { filtros: { cidade: "Tangará da Serra", bairros: ["Centro"], finalidade: "aluguel" } }),
      ],
      leads: [],
      finalidade: "venda",
    });
    expect(r.regioes[0]?.centro).toBeNull();
    expect(r.buscasSemRegiao).toBe(1);
    expect(r.regioes.some((x) => x.chave === "centro")).toBe(false);
  });
});

it("usa referência pública nominal do bairro sem alterar o cadastro e mantém a fonte", () => {
  const i = { ...imoveis[0]!, bairro: "Centro", latitude: undefined, longitude: undefined };
  const r = mapaTerritorialSite({ ...base, imoveis: [i], buscas: [], leads: [] });
  expect(r.regioes[0]?.centro).not.toBeNull();
  expect(r.regioes[0]).toMatchObject({ fonteCentro: "IBGE/Censo 2022", codigoBairroIbge: "5107958001" });
  expect(i.latitude).toBeUndefined();
});

it("recorta múltiplos tipos, faixa de preço, quartos e compara janelas sem misturar estoque e período", () => {
  const casa = {
    ...imoveis[0]!,
    tipo: "casa" as const,
    bairro: "Centro",
    precoVenda: 200000,
    quartos: 3,
    publicadoEm: agora,
    visualizacoes: 10,
  };
  const terreno = {
    ...casa,
    id: "terreno",
    tipo: "terreno" as const,
    precoVenda: 300000,
    quartos: 0,
    visualizacoes: 20,
  };
  const ap = { ...casa, id: "apartamento", tipo: "apartamento" as const };
  const b = busca("hoje", ["Centro"], {
    filtros: {
      cidade: "Tangará da Serra",
      bairros: ["Centro"],
      tipos: ["casa"],
      finalidade: "venda",
      precoMin: 200000,
      precoMax: 300000,
    },
  });
  const r = mapaTerritorialSite({
    ...base,
    tipos: ["casa", "terreno"],
    finalidade: "venda",
    precoMin: 150000,
    precoMax: 350000,
    imoveis: [casa, terreno, ap],
    buscas: [b, { ...b, id: "anterior", criadoEm: new Date(agora.getTime() - 40 * 86400000) }],
    leads: [],
  });
  expect(r.resumo).toMatchObject({
    ofertas: 2,
    buscas: 1,
    buscasAnteriores: 1,
    novasPublicacoes: 2,
    visualizacoesAcumuladas: 30,
  });
  expect(r.regioes[0]).toMatchObject({ precoVendaMediano: 250000, novasPublicacoes: 2 });
  expect(r.porTipo.map((x) => x.tipo)).toEqual(["casa", "terreno"]);
  expect(r.vendasDisponiveis).toBe(false);
  const quartos = mapaTerritorialSite({
    ...base,
    tipos: ["casa", "terreno"],
    quartosMin: 2,
    imoveis: [casa, terreno, ap],
    buscas: [],
    leads: null,
  });
  expect(quartos.resumo.ofertas).toBe(1);
});

it("não usa edição/status como venda datada e não mistura preço de venda com aluguel", () => {
  const i = {
    ...imoveis[0]!,
    bairro: "Centro",
    finalidades: ["venda", "aluguel"] as ("venda" | "aluguel")[],
    precoVenda: 200000,
    precoAluguel: 1500,
  };
  const r = mapaTerritorialSite({
    ...base,
    imoveis: [
      i,
      { ...i, id: "vendido", status: "vendido" },
      { ...i, id: "sem-preco", precoVenda: 0, precoAluguel: undefined },
    ],
    buscas: [],
    leads: [],
  });
  expect(r.regioes[0]).toMatchObject({ ofertas: 2, precoVendaMediano: 200000, precoAluguelMediano: 1500 });
  expect(r.resumo).not.toHaveProperty("vendas");
  const semFinalidade = mapaTerritorialSite({
    ...base,
    precoMin: 1000,
    precoMax: 2000,
    imoveis: [i],
    buscas: [],
    leads: [],
  });
  expect(semFinalidade.resumo.ofertas).toBe(0);
});

it("ranking usa contratos confirmados deduplicados e mantém fonte sem acesso indisponível", () => {
  const imovel = { ...imoveis[0]!, bairro: "Centro", tipo: "casa" as const, status: "vendido" as const };
  const c = {
    contratoId: "c1",
    imovelId: imovel.id,
    confirmadoEm: agora.toISOString(),
    valorNegocioCentavos: 20000000,
  };
  const r = mapaTerritorialSite({
    ...base,
    imoveis: [imovel],
    buscas: [],
    leads: null,
    historico: { itens: [c, c, { ...c, contratoId: "c2" }], semVinculo: 1 },
    valoresVendasDisponiveis: false,
  });
  expect(r.resumo.contratosConfirmados).toBe(2);
  expect(r.resumo.imoveisVendidos).toBe(1);
  expect(r.regioes[0]).toMatchObject({
    ofertas: 0,
    contratosConfirmados: 2,
    imoveisVendidos: 1,
    valorConfirmadoCentavos: null,
  });
  expect(r.porTipo[0]).toMatchObject({ tipo: "casa", contratosConfirmados: 2 });
  const sem = mapaTerritorialSite({ ...base, imoveis: [imovel], buscas: [], leads: null });
  expect(sem.resumo.contratosConfirmados).toBeNull();
});
