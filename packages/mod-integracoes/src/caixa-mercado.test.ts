import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodificarTexto, extrairDescricao, lerListaCaixa, numeroBR } from "./caixa-mercado.ts";

const fixture = new Uint8Array(readFileSync(new URL("./fixtures/Lista_imoveis_MT.csv", import.meta.url)));
const latin1 = (texto: string) => new Uint8Array(Buffer.from(texto, "latin1"));
const CAB =
  "N° do imóvel;UF;Cidade;Bairro;Endereço;Preço;Valor de avaliação;Desconto;Financiamento;Descrição;Modalidade de venda;Link de acesso";

describe("números em formato brasileiro", () => {
  it("lê milhar com ponto, decimal com vírgula e espaços", () => {
    expect(numeroBR(" 233.554,23 ")).toBe(233554.23);
    expect(numeroBR("R$ 1.500")).toBe(1500);
    expect(numeroBR("1.234.567")).toBe(1234567);
    expect(numeroBR("48.10")).toBe(48.1);
    expect(numeroBR("95500,5")).toBe(95500.5);
    expect(numeroBR("")).toBeNull();
    expect(numeroBR("abc")).toBeNull();
    expect(numeroBR("12,3,4")).toBeNull();
  });
});

describe("encoding", () => {
  it("lê Windows-1252/Latin-1 e UTF-8 (com ou sem BOM) do mesmo jeito", () => {
    const texto = "Várzea Grande; Rondonópolis; Preço";
    expect(decodificarTexto(latin1(texto))).toBe(texto);
    expect(decodificarTexto(new TextEncoder().encode(texto))).toBe(texto);
    expect(decodificarTexto(new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode(texto)]))).toBe(texto);
  });
});

describe("lista da Caixa (arquivo sintético em Latin-1)", () => {
  const r = lerListaCaixa(fixture, "Lista_imoveis_MT.csv");

  it("acha o cabeçalho depois das linhas de título e lê a data de geração", () => {
    expect(r.falhaGeral).toBeNull();
    expect(r.dataGeracao).toBe("2026-10-20");
    expect(r.escopoUfs).toEqual(["MT"]);
  });

  it("normaliza campos, acentos, números e a descrição", () => {
    const [a, b] = r.itens;
    expect(a).toMatchObject({
      chave: "1000000000001",
      uf: "MT",
      cidade: "CUIABA",
      preco: 120000,
      valorAvaliacao: 240000,
      descontoFonte: 50,
      financiamento: true,
      tipo: "Casa",
      areaPrivativa: 70,
      areaTotal: 80,
      areaTerreno: 250,
      quartos: 2,
      vagas: 1,
      modalidade: "Venda Direta Online",
    });
    expect(a?.link).toMatch(/^https:\/\/venda-imoveis\.caixa\.gov\.br\//);
    expect(b).toMatchObject({ cidade: "VÁRZEA GRANDE", preco: 95500.5, financiamento: false, tipo: "Apartamento" });
    expect(b?.areaTerreno).toBeNull();
    expect(b?.modalidade).toBe("Leilão SFI - Edital Único");
  });

  it("junta linha quebrada no meio da descrição", () => {
    const t = r.itens.find((i) => i.chave === "1000000000003");
    expect(t).toMatchObject({
      cidade: "RONDONÓPOLIS",
      tipo: "Terreno",
      areaTerreno: 300,
      modalidade: "Licitação Aberta",
    });
    expect(t?.descricao).toContain("sem benfeitorias");
  });

  it("reporta linha inválida e repetida sem derrubar o lote", () => {
    expect(r.itens.map((i) => i.chave)).toEqual(["1000000000001", "1000000000002", "1000000000003", "1000000000005"]);
    expect(r.erros).toHaveLength(2);
    expect(r.erros[0]?.motivo).toMatch(/Preço inválido no imóvel 1000000000004/);
    expect(r.erros[1]?.motivo).toMatch(/repetido/);
    expect(r.erros.every((e) => e.linha > 3)).toBe(true);
  });

  it("aceita avaliação vazia (desconto fica sem cálculo)", () => {
    const sem = r.itens.find((i) => i.chave === "1000000000005");
    expect(sem?.valorAvaliacao).toBeNull();
    expect(sem?.descontoFonte).toBeNull();
  });
});

describe("variações do arquivo", () => {
  it("mapeia colunas pelo nome (sem a coluna Financiamento e com Nº)", () => {
    const csv = [
      "Nº do imóvel;UF;Cidade;Bairro;Endereço;Preço;Valor de avaliação;Desconto;Descrição;Modalidade de venda;Link de acesso",
      "8000000000001;mt;SINOP;SETOR X;RUA Y;50.000,00;80.000,00;37.5;Casa, 40.00 de área privativa.;Venda Online;",
    ].join("\n");
    const r = lerListaCaixa(latin1(csv), "lista.csv");
    expect(r.erros).toEqual([]);
    expect(r.itens[0]).toMatchObject({ chave: "8000000000001", uf: "MT", financiamento: null, link: null });
    expect(r.escopoUfs).toEqual(["MT"]);
  });

  it("respeita aspas com ponto e vírgula e quebra de linha dentro do campo", () => {
    const csv = `${CAB}\n8000000000002;MT;CUIABA;CENTRO;"RUA A; LOTE 2";10.000,00;20.000,00;50;Não;"Casa,\n 30.00 de área privativa.";Venda Online;`;
    const r = lerListaCaixa(latin1(csv), "Lista_imoveis_MT.csv");
    expect(r.itens[0]?.endereco).toBe("RUA A; LOTE 2");
    expect(r.itens[0]?.areaPrivativa).toBe(30);
  });

  it("falha de forma clara quando não é a lista da Caixa", () => {
    const r = lerListaCaixa(latin1("nome;valor\nx;1\n"), "outra.csv");
    expect(r.falhaGeral).toMatch(/Cabeçalho/);
    expect(r.itens).toEqual([]);
    expect(r.escopoUfs).toEqual([]);
  });

  it("linha incompleta vira erro da linha", () => {
    const r = lerListaCaixa(
      latin1(
        `${CAB}\n8000000000003;MT;CUIABA\n8000000000004;MT;CUIABA;B;E;1.000,00;2.000,00;50;Sim;Casa;Venda Online;`,
      ),
      "x.csv",
    );
    expect(r.itens.map((i) => i.chave)).toEqual(["8000000000004"]);
    expect(r.erros[0]?.motivo).toMatch(/incompleta/);
  });

  it("extrai áreas com vírgula decimal", () => {
    expect(extrairDescricao("Apartamento, 45,50 de área privativa, 1 qto(s)")).toMatchObject({
      tipo: "Apartamento",
      areaPrivativa: 45.5,
      quartos: 1,
    });
  });
});
