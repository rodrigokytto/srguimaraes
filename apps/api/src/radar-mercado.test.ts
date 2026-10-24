import { RegistrosMemoria } from "@plataforma/db";
import { CerebroDados } from "@plataforma/mod-dados";
import { imoveisDemonstracao } from "@plataforma/mod-imobiliaria";
import { anuncioMercado, RadarMercado } from "@plataforma/mod-leiloes";
import { describe, expect, it, vi } from "vitest";
import { anunciosAcervo, fonteCaixaMercado, projetarMercado } from "./radar-mercado.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
describe("Coletores e grafo do mercado", () => {
  it("acervo publicado não expõe endereço privado nem proprietário e separa operações", () => {
    const lista = anunciosAcervo(imoveisDemonstracao(), "https://nossacasa.kytto.com.br", new Date());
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
    const anuncio = anunciosAcervo(imoveisDemonstracao(), "https://nossacasa.kytto.com.br", new Date())[0]!;
    const analises = [
      {
        anuncio,
        precoM2: 2000,
        medianaM2: null,
        amostra: 0,
        diferencaPct: null,
        comparaveis: [],
        versaoComparaveis: "teste",
        oportunidade: false,
        motivo: "Sem amostra",
        possiveisDuplicados: [],
      },
    ];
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
