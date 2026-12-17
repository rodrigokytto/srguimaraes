import { describe, expect, it } from "vitest";
import { acervoGuimaraes } from "./demo.ts";
import { buscarImoveis, noBairro, validarPublicacao } from "./regras.ts";
import { dadosImovel } from "./tipos.ts";
import { converterAnuncioWidesys, lerValorBR } from "./widesys.ts";

const url = (k: string) => `https://fotos.exemplo/${k}`;

describe("conversão do acervo Widesys", () => {
  it("separa bairro e cidade quando a ficha inclui rua, número e complemento", () => {
    const r = converterAnuncioWidesys(
      {
        url: "/imoveis-locacao/exemplo",
        codigo: "CA99999",
        nome: "Casa para aluguel",
        bairro: "Rua Exemplo, 999 - Bairro Teste",
        cidade: "Cidade Teste",
        uf: "MT",
        ficha: { "Endereço Principal": "Rua Exemplo, 999, N, Bairro Teste, Cidade Teste, Mato Grosso" },
        descricao: "",
        fotos: [],
      },
      url,
    )!;
    expect(r.dados).toMatchObject({ bairro: "Bairro Teste", cidade: "Cidade Teste", uf: "MT" });
    expect(r.dados.titulo).not.toContain("999");
    expect(r.dados.descricao).not.toContain("Rua Exemplo");
  });

  it("lê valores e medidas no formato brasileiro", () => {
    expect(lerValorBR("R$ 1.380.000,00")).toBe(1380000);
    expect(lerValorBR("R$ 0,00")).toBeUndefined();
  });

  it("converte casa: quartos e suíte da descrição, rodapé removido, caixa alta suavizada", () => {
    const r = converterAnuncioWidesys(
      {
        url: "https://site/imoveis-venda/2615-casa-para-venda-ca2615",
        nome: "Casa para venda, Parque Do Bosque, Tangará Da Serra",
        codigo: "CA2615",
        data: "2026-08-10",
        preco: 700000,
        funcao: "Sell",
        bairro: "PARQUE DO BOSQUE",
        cidade: "Tangará da Serra",
        uf: "MT",
        ficha: {
          "Valor Venda": "R$ 700.000,00",
          Casa: "Casa para venda",
          "Área construída": "116 M²",
          "Vagas(s)": "2 Vagas",
        },
        descricao:
          "Imóvel possui:\n3 dormitórios, sendo 1 suíte\nÁREA GOURMET COM CHURRASQUEIRA\n*Estuda terreno como forma de pagamento\nFale com a gente e agende sua visita: (65)99902-5800\nCRECI J-6949\n*Guimarães Imóveis*",
        fotos: ["images/a.jpg", "images/b.jpg"],
      },
      url,
    )!;
    expect(r.codigo).toBe("CA2615");
    expect(r.dados).toMatchObject({
      tipo: "casa",
      finalidades: ["venda"],
      precoVenda: 700000,
      quartos: 3,
      suites: 1,
      vagas: 2,
      areaConstruida: 116,
      bairro: "Parque do Bosque",
      aceitaPermuta: true,
    });
    expect(r.dados.titulo).toBe("Casa com 3 quartos e 1 suíte no Parque do Bosque");
    expect(r.dados.descricao).not.toContain("CRECI");
    expect(r.dados.descricao).toContain("Área gourmet com churrasqueira");
    expect(r.dados.caracteristicas).toEqual(expect.arrayContaining(["Churrasqueira", "Espaço gourmet"]));
    expect(r.dados.fotos[0]).toEqual({ url: "https://fotos.exemplo/images/a.jpg", ordem: 0 });
  });

  it("converte terreno pelas medidas e barracão de venda e aluguel", () => {
    const t = converterAnuncioWidesys(
      {
        url: "/imoveis-venda/x",
        nome: "Terreno para venda",
        codigo: "TE1",
        ficha: {
          "Valor Venda": "R$ 70.000,00",
          Terreno: "10 FRENTE x\n   25 ESQUERDO",
          "Endereço Principal": "PARQUE FIGUEIRA, Tangará da Serra, Mato Grosso",
        },
        descricao: "",
        fotos: [],
      },
      url,
    )!;
    expect(t.dados).toMatchObject({ tipo: "terreno", areaTerreno: 250, bairro: "Parque Figueira", uf: "MT" });
    expect(t.dados.titulo).toBe("Terreno de 250 m² no Parque Figueira");
    const b = converterAnuncioWidesys(
      {
        url: "/imoveis-locacao/y",
        nome: "Barracão para aluguel",
        codigo: "BA2",
        ficha: { Barracão: "x", "Valor Venda": "R$ 850.000,00", "Valor Aluguel": "R$ 4.000,00" },
        descricao: "",
        fotos: [],
        bairro: "Vila Goiania",
      },
      url,
    )!;
    expect(b.dados.finalidades.sort()).toEqual(["aluguel", "venda"]);
    expect(b.dados).toMatchObject({ precoVenda: 850000, precoAluguel: 4000 });
    expect(noBairro("Vila Goiania")).toBe("na Vila Goiania");
  });

  it("trata R$ 0,01 do site antigo como preço sob consulta", () => {
    const c = converterAnuncioWidesys(
      {
        url: "/imoveis-venda/z",
        nome: "Casa para venda",
        codigo: "CA3",
        funcao: "Sell",
        preco: 0.01,
        ficha: { Casa: "x", "Valor Venda": "R$ 0,01" },
        descricao: "",
        fotos: [],
      },
      url,
    )!;
    expect(c.dados.finalidades).toEqual(["venda"]);
    expect(c.dados.precoVenda).toBeUndefined();
  });
});

describe("acervo real da Guimarães", () => {
  const acervo = acervoGuimaraes();

  it("tem os 396 anúncios do site (coleta de 24/11/2026), todos válidos e publicáveis", () => {
    expect(acervo).toHaveLength(396);
    for (const i of acervo) {
      expect(dadosImovel.safeParse(i).success, i.codigo).toBe(true);
      expect(validarPublicacao(i).ok, i.codigo).toBe(true);
    }
    expect(new Set(acervo.map((i) => i.slug)).size).toBe(396);
  });

  it("a busca funciona sobre o acervo real", () => {
    const r = buscarImoveis(acervo, { finalidade: "venda", tipos: ["casa"], bairros: ["Parque do Bosque"] });
    expect(r.total).toBeGreaterThan(5);
    expect(buscarImoveis(acervo, { texto: "CA2615" }).itens[0]?.codigo).toBe("CA2615");
    expect(buscarImoveis(acervo, { finalidade: "aluguel" }).total).toBe(33);
  });
});

describe("fotos no nosso armazenamento", () => {
  it("troca o endereço do fornecedor pelo do bucket", () => {
    const [i] = acervoGuimaraes({ fotosBase: "https://storage.googleapis.com/b/guimaraes" });
    expect(i!.fotos[0]!.url).toMatch(/^https:\/\/storage\.googleapis\.com\/b\/guimaraes\/[^/]+\.jpg$/);
  });
});
