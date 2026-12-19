import { describe, expect, it } from "vitest";
import { codigoSinapiValido } from "./index.ts";
import {
  candidatosCatalogoPara,
  casarCatalogo,
  classificarEtapa,
  definirSeletorCorrespondenciaIa,
  executarDetalhamentoQuantitativosReais,
  lerQuantitativosDeTabela,
  normalizarUnidade,
  sugerirCorrespondenciasIa,
} from "./kytto-ia-quantitativos-reais.ts";
import { lerCsv } from "./sinapi.ts";

const PLANILHA = `Obra: Torre A;Engenharia Guimarães\n\nCódigo;Descrição;Unidade;Quantidade;Preço Unitário\n8731;Cimento CP II-E 32 saco 50kg;SC;1200;32,50\n98458;Tapume de chapa de madeira compensada resinada e=10mm com pontaletes de eucalipto;M2;140;\n;Cabo flexível 2,5mm² azul;m;3500;1,85\n;Item inventado zzz qqq;un;10;\nTOTAL;;;;;

`;

describe("importação real de quantitativos", () => {
  it("lê a planilha, detecta colunas e ignora cabeçalho/total", () => {
    const r = lerQuantitativosDeTabela(lerCsv(PLANILHA));
    expect(r.aviso).toBeUndefined();
    expect(r.linhas).toHaveLength(4);
    expect(r.linhas[0]).toMatchObject({
      descricao: "Cimento CP II-E 32 saco 50kg",
      unidade: "saco",
      quantidade: 1200,
      precoUnitarioCentavos: 3250,
    });
    expect(r.linhas[1]!.unidade).toBe("m²");
    expect(r.linhas[1]!.precoUnitarioCentavos).toBeUndefined();
  });

  it("normaliza unidades", () => {
    expect(normalizarUnidade("UN")).toMatchObject({ bom: "un", req: "un" });
    expect(normalizarUnidade("M³")).toMatchObject({ bom: "m³", req: "m3" });
    expect(normalizarUnidade("t")).toMatchObject({ bom: "t", req: "kg", fator: 1000 });
    expect(normalizarUnidade("pç")).toMatchObject({ bom: "un" });
  });

  it("classifica etapas por palavra-chave", () => {
    expect(classificarEtapa("Cabo flexível 2,5mm²")).toBe("ELETRICA");
    expect(classificarEtapa("Estaca hélice contínua 40cm")).toBe("FUNDACAO");
    expect(classificarEtapa("Porcelanato 90x90")).toBe("PISOS");
    expect(classificarEtapa("Item inventado zzz qqq")).toBe("SERVICOS_COMPLEMENTARES");
  });

  it("casa catálogo por código e por descrição", () => {
    expect(casarCatalogo({ codigo: "98458", descricao: "tapume", unidade: "m2" }).metodo).toBe("codigo");
    expect(casarCatalogo({ codigo: "", descricao: "zzz qqq", unidade: "un" }).metodo).toBe("nenhum");
    expect(
      casarCatalogo({ codigo: "4911", descricao: "Limpeza manual do terreno", unidade: "m2" }, true).base?.codigoSinapi,
    ).not.toBe("4911");
    expect(
      casarCatalogo({ codigo: "34684", descricao: "Argamassa de reboco parede interna", unidade: "m2" }, true).base
        ?.codigoSinapi,
    ).not.toBe("34684");
    expect(
      casarCatalogo({ codigo: "966100", descricao: "Aço CA-60 4,2 mm (estribos e amarrações)", unidade: "barra" }, true)
        .base?.codigoSinapi,
    ).not.toBe("966100");
  });

  it("monta a BOM com quantidades reais, curva ABC e itens a cotar", () => {
    const { linhas } = lerQuantitativosDeTabela(lerCsv(PLANILHA));
    const p = executarDetalhamentoQuantitativosReais({
      nomeProjeto: "Torre A",
      cidadeDestino: "Tangará da Serra",
      linhas: linhas.map(({ linha: _l, ...resto }) => resto),
    });
    expect(p.itens).toHaveLength(4);
    const cimento = p.itens.find((i) => i.descricao.includes("Cimento"))!;
    expect(cimento.quantidadeFinal).toBe(1260);
    // Preço da planilha prevalece (R$ 32,50).
    expect(cimento.precoUnitarioCentavos).toBe(3250);
    const semPreco = p.itens.find((i) => i.descricao.includes("zzz"))!;
    expect(semPreco.precoUnitarioCentavos).toBe(0);
    expect(semPreco.marcaAtual).toBe("A cotar no mercado");
    expect(p.diagnosticoQuantitativos).toMatchObject({ linhasLidas: 4, semCasamento: 1, semPreco: 1 });
    expect(p.itens.some((i) => i.classeCurvaAbc === "A")).toBe(true);
    expect(p.parecerGeralKyttoIa).toContain("PLANILHA DE QUANTITATIVOS");
  });

  it("converte o preço por kg para a unidade do catálogo sem reduzir o valor da compra", () => {
    const projeto = executarDetalhamentoQuantitativosReais({
      nomeProjeto: "Compra de cimento",
      linhas: [
        { codigo: "88628", descricao: "Cimento Portland", unidade: "kg", quantidade: 50, precoUnitarioCentavos: 70 },
      ],
    });
    expect(projeto.itens[0]).toMatchObject({
      unidade: "saco 50kg",
      quantidadeLiquidaProjeto: 1,
      precoUnitarioCentavos: 3500,
    });
  });

  it("mantém a cotar especificações incompatíveis encontradas no orçamento do sobrado", () => {
    const projeto = executarDetalhamentoQuantitativosReais({
      nomeProjeto: "Sobrado",
      modeloIa: "fixture",
      padraoConstrucao: "alto_padrao",
      linhas: [
        { codigo: "", descricao: "Janela de alumínio J3 2,00 x 1,50 m", unidade: "un", quantidade: 1 },
        { codigo: "", descricao: "Argamassa colante AC-I", unidade: "saco 20kg", quantidade: 1 },
        { codigo: "", descricao: "Piso cerâmico PEI 4", unidade: "m²", quantidade: 1 },
      ],
    });
    expect(projeto.itens.every((item) => item.precoUnitarioCentavos === 0)).toBe(true);
    expect(projeto.diagnosticoQuantitativos.semPreco).toBe(3);
  });

  it("preserva os quantitativos antes do orçamento e deixa a janela importada a cotar", () => {
    const dados = {
      nomeProjeto: "Casa",
      areaConstruidaM2: 48,
      modeloIa: "fixture",
      linhas: [
        { codigo: "44053", descricao: "Janela de alumínio Al-01", unidade: "m²", quantidade: 9 },
        { codigo: "", descricao: "Tubo PVC série normal 100 mm", unidade: "m", quantidade: 21 },
      ],
    };
    const preliminar = executarDetalhamentoQuantitativosReais({ ...dados, somenteProjeto: true });
    expect(preliminar.itens.map((item) => item.quantidadeLiquidaProjeto)).toEqual([9, 21]);
    expect(preliminar.resumoFinanceiro.totalGeralCentavos).toBe(0);
    const orcamento = executarDetalhamentoQuantitativosReais(dados);
    expect(orcamento.itens.find((item) => item.descricao.includes("Janela"))).toMatchObject({
      precoUnitarioCentavos: 0,
      codigoSinapi: "",
      quantidadeLiquidaProjeto: 9,
    });
    expect(orcamento.resumoFinanceiro.totalGeralCentavos).toBeGreaterThan(0);
  });

  it("rejeita planilha sem colunas de descrição/quantidade", () => {
    const r = lerQuantitativosDeTabela([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(r.aviso).toMatch(/Descrição e Quantidade/);
  });
});

describe("segunda passada: IA escolhe entre candidatos reais do catálogo", () => {
  const VASO = "Vaso sanitário com caixa acoplada";

  it("lista só candidatos compatíveis em unidade, material e qualificadores", () => {
    const c = candidatosCatalogoPara(VASO, "un");
    expect(c.length).toBeGreaterThan(0);
    expect(c.every((i) => /vaso|bacia/i.test(i.descricao))).toBe(true);
    const telha = candidatosCatalogoPara("Telha cerâmica colonial ou romana", "m2");
    expect(telha.every((i) => !/termoacustic|sandu/i.test(i.descricao))).toBe(true);
  });

  it("aceita a escolha da IA quando produto, unidade e especificação conferem", async () => {
    const c = candidatosCatalogoPara(VASO, "un");
    definirSeletorCorrespondenciaIa(async (pedido) => {
      expect(pedido).toContain(VASO);
      return '```json\n{"escolhas":[{"id":"0","candidato":"a","motivo":"mesmo produto"}]}\n```';
    });
    const m = await sugerirCorrespondenciasIa([{ descricao: VASO, unidade: "un" }]);
    expect(m.get(0)?.descricao).toBe(c[0]!.descricao);
    definirSeletorCorrespondenciaIa(null);
  });

  it("recusa quando a IA não escolhe (null), quando a unidade diverge ou a especificação muda", async () => {
    definirSeletorCorrespondenciaIa(async () =>
      JSON.stringify({
        escolhas: [
          { id: "0", candidato: null, motivo: "nenhum" },
          { id: "1", candidato: "a", motivo: "unidade errada" },
          { id: "2", candidato: "a", motivo: "fck diferente" },
        ],
      }),
    );
    const m = await sugerirCorrespondenciasIa([
      { descricao: VASO, unidade: "un" },
      { descricao: "Escavação manual de valas para sapata corrida", unidade: "un" },
      { descricao: "Concreto para sapata corrida fck 20 MPa", unidade: "m3" },
    ]);
    expect(m.size).toBe(0);
    definirSeletorCorrespondenciaIa(null);
  });

  it("sem seletor (sem credencial de IA) devolve vazio sem quebrar", async () => {
    definirSeletorCorrespondenciaIa(null);
    const m = await sugerirCorrespondenciasIa([{ descricao: VASO, unidade: "un" }]);
    expect(m.size).toBe(0);
  });
});

describe("código SINAPI vindo da IA", () => {
  it("aceita só códigos numéricos", () => {
    expect(codigoSinapiValido("8731")).toBe("8731");
    expect(codigoSinapiValido(" 98458 ")).toBe("98458");
    expect(codigoSinapiValido('=HYPERLINK("http://x","y")')).toBe("");
    expect(codigoSinapiValido(undefined)).toBe("");
  });
});
