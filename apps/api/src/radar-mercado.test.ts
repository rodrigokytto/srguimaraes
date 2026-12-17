import { RegistrosMemoria } from "@plataforma/db";
import { CerebroDados } from "@plataforma/mod-dados";
import { imoveisDemonstracao } from "@plataforma/mod-imobiliaria";
import { analisarAnuncios, anuncioMercado, RadarMercado } from "@plataforma/mod-leiloes";
import { describe, expect, it, vi } from "vitest";
import {
  anunciosAcervo,
  fonteCaixaDaBase,
  fonteCaixaMercado,
  projetarMercado,
  ultimaImportacaoCaixaMercado,
} from "./radar-mercado.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
describe("Coletores e grafo do mercado", () => {
  it("acervo publicado não expõe endereço privado nem proprietário e separa operações", () => {
    const lista = anunciosAcervo(imoveisDemonstracao(), "https://nossaguimaraes.kytto.com.br", new Date());
    expect(lista.length).toBeGreaterThan(0);
    expect(JSON.stringify(lista)).not.toContain("enderecoPrivado");
    expect(new Set(lista.map((i) => i.referencia)).size).toBe(lista.length);
    // Especificações do acervo entram no contrato público do radar (para o comparativo do grafo).
    for (const a of lista) expect(() => anuncioMercado.parse(a)).not.toThrow();
    const casa = lista.find((a) => a.tipo === "casa" && a.operacao === "venda")!;
    expect(typeof casa.quartos).toBe("number");
    expect(casa.anunciadoDesde === null || !Number.isNaN(Date.parse(casa.anunciadoDesde!))).toBe(true);
    expect(lista.filter((a) => a.tipo === "terreno").every((a) => a.quartos === undefined)).toBe(true);
  });
  it("recusa HTML/bloqueio sem contorno e usa URL fixa com limite de prazo", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("<html>bloqueado</html>"));
    await expect(fonteCaixaMercado(fetcher).coletar(T, E)).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_MT.csv");
    expect(fetcher.mock.calls[0]?.[1]?.redirect).toBe("error");
  });
  it("projeta análise, preço e ligação ao anúncio com identidade idempotente", async () => {
    const c = new CerebroDados(new RegistrosMemoria());
    const anuncio = anunciosAcervo(imoveisDemonstracao(), "https://nossaguimaraes.kytto.com.br", new Date())[0]!;
    const analises = analisarAnuncios([anuncio], new Date());
    await projetarMercado(c, T, E, analises);
    await projetarMercado(c, T, E, analises);
    const g = await c.consultar(T, E);
    expect(g.totalNos).toBe(2);
    expect(g.totalArestas).toBe(1);
    expect(g.nos.some((n) => n.tipo === "analise_mercado")).toBe(true);
  });
});

it("Caixa preserva identificação pública e não propaga parâmetros alheios", async () => {
  const csv = [
    "Data de geração:;24/10/2026",
    "Nº do imóvel;UF;Cidade;Bairro;Endereço;Preço;Avaliação;Desconto;Financia;Descrição;Modalidade;Link",
    ...["1234567890123", "1234567890124"].map(
      (c) =>
        `${c};MT;Cuiabá;Centro;endereço fictício;200.000,00;250.000,00;20;Sim;Casa, 80 de área privativa;Venda direta;https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=${c}&utm_source=teste`,
    ),
  ].join("\n");
  const itens = await fonteCaixaMercado(
    vi.fn<typeof fetch>().mockResolvedValue(new Response(Buffer.from(csv, "latin1"))),
  ).coletar(T, E);
  expect(itens).toHaveLength(2);
  expect(new Set(itens.map((i) => i.url)).size).toBe(2);
  for (const i of itens) {
    expect(new URL(i.url).searchParams.get("hdnimovel")).toBe(i.referencia);
    expect(i.url).not.toContain("utm_source");
    expect(() => anuncioMercado.parse(i)).not.toThrow();
  }
});

it("referência diária Caixa não fica no futuro durante a coleta das 06h40 em MT", async () => {
  const csv = [
    "Data de geração:;24/10/2026",
    "Nº do imóvel;UF;Cidade;Bairro;Endereço;Preço;Avaliação;Desconto;Financia;Descrição;Modalidade;Link",
    "1234567890123;MT;Tangará da Serra;Centro;endereço fictício;200.000,00;250.000,00;20;Sim;Casa, 80 de área privativa;Venda direta;https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=1234567890123",
  ].join("\n");
  const fonte = fonteCaixaMercado(vi.fn<typeof fetch>().mockResolvedValue(new Response(Buffer.from(csv, "latin1"))));
  const radar = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    fontes: [fonte],
    agora: () => new Date("2026-10-24T10:40:00Z"),
  });
  await radar.coletar(T, E);
  expect((await radar.execucoes(T, E))[0]).toMatchObject({ estado: "concluida", recebidos: 1 });
});

it("Caixa regional usa base oficial importada, mantém data de origem e não busca o endereço recusado", async () => {
  const base = {
    fonte: "caixa" as const,
    codigoFonte: "1234567890123",
    ativo: true,
    uf: "MT",
    cidade: "Tangará da Serra",
    bairro: "Centro",
    tipo: "casa" as const,
    preco: 200000,
    areaPrivativa: 80,
    areaTerreno: null,
    quartos: 2,
    vagas: 1,
  };
  const ler = vi.fn().mockResolvedValue({
    oportunidades: [base, { ...base, uf: "SP" }, { ...base, ativo: false }],
    importacao: { fim: new Date("2026-10-24T10:20:00Z"), dataGeracaoFonte: "23/10/2026" },
  });
  const f = fonteCaixaDaBase(ler, () => new Date("2026-10-24T18:00:00Z"));
  const itens = await f.coletar(T, E);
  expect(itens).toHaveLength(1);
  expect(ler).toHaveBeenCalledWith(T);
  expect(itens[0]?.observadoEm).toBe("2026-10-23T04:00:00Z");
  expect(() => anuncioMercado.parse(itens[0])).not.toThrow();
  ler.mockResolvedValue({ ...(await ler(T)), oportunidades: [{ ...base, areaPrivativa: 0 }] });
  expect((await f.coletar(T, E))[0]?.area).toBeNull();
  ler.mockResolvedValue({
    ...(await ler(T)),
    importacao: { fim: new Date("2026-10-20T10:20:00Z"), dataGeracaoFonte: "20/10/2026" },
  });
  await expect(f.coletar(T, E)).rejects.toThrow(/atualizada/);
});

it("usa conferência idêntica da base Caixa sem aceitar importação com erro de leitura", () => {
  const anterior = {
    fonte: "caixa" as const,
    lidos: 10,
    fim: new Date("2026-10-24T12:00:00Z"),
    dataGeracaoFonte: "23/10/2026",
    erros: [],
  };
  const repetida = {
    ...anterior,
    fim: new Date("2026-10-26T12:00:00Z"),
    erros: ["Arquivo idêntico ao da importação anterior."],
  };
  const invalida = {
    ...repetida,
    fim: new Date("2026-10-26T13:00:00Z"),
    erros: [...repetida.erros, "Linha incompleta"],
  };
  expect(ultimaImportacaoCaixaMercado([invalida, anterior, repetida])).toBe(repetida);
  expect(ultimaImportacaoCaixaMercado([invalida])).toBeUndefined();
});

it("projeta alerta vermelho com validade e evidências e mantém isolamento por empresa", async () => {
  const c = new CerebroDados(new RegistrosMemoria());
  const agora = new Date("2026-10-27T12:00:00Z");
  const base = {
    id: "externo",
    referencia: "externo",
    fonte: "parceiro",
    titulo: "Casa de teste fictícia",
    url: "https://example.com/oferta",
    cidade: "Tangará da Serra",
    uf: "MT" as const,
    bairro: "Centro",
    tipo: "casa" as const,
    operacao: "venda" as const,
    preco: 150000,
    area: 100,
    baseArea: "construida" as const,
    observadoEm: agora.toISOString(),
  };
  const refs = [200000, 205000, 210000, 215000, 220000].map((preco, i) => ({
    ...base,
    id: `ref-${i}`,
    referencia: `ref-${i}`,
    fonte: "acervo",
    url: `https://example.com/ref-${i}`,
    preco,
  }));
  const analises = analisarAnuncios([base, ...refs], agora);
  await projetarMercado(c, T, E, analises);
  await projetarMercado(c, T, E, analises);
  const g = await c.consultar(T, E);
  const alertas = g.nos.filter((n) => n.propriedades.alertaMercado?.nivel === "vermelho");
  expect(alertas).toHaveLength(1);
  expect(
    g.nos.find((n) => n.tipo === "imovel" && n.propriedades.codigo === "externo")?.propriedades.evidenciaMercado,
  ).toMatchObject({ url: base.url, fonte: "parceiro", referencia: "externo", observadoEm: agora.toISOString() });
  expect(alertas[0]?.propriedades.alertaMercado?.validoAte).toBe("2026-10-28T12:00:00.000Z");
  expect(g.arestas.filter((a) => a.de === alertas[0]?.id && a.tipo === "BASEIA_SE")).toHaveLength(5);
  expect((await c.consultar(T, "00000000-0000-4000-8000-000000000012")).nos).toHaveLength(0);
});
