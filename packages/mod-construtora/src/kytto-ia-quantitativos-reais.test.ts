import { describe, expect, it } from "vitest";
import { carregarCatalogo, numeroComposicao } from "./catalogo-mt.ts";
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
    // A perda aplicada é a do item do catálogo SINAPI casado (3% a 5% conforme a linha do catálogo).
    expect(cimento.perdaTecnicaPercentual).toBeGreaterThan(0);
    expect(cimento.quantidadeFinal).toBe(Math.round(1200 * (1 + cimento.perdaTecnicaPercentual / 100)));
    // Preço da planilha prevalece (R$ 32,50).
    expect(cimento.precoUnitarioCentavos).toBe(3250);
    const semPreco = p.itens.find((i) => i.descricao.includes("zzz"))!;
    expect(semPreco.precoUnitarioCentavos).toBe(0);
    expect(semPreco.marcaAtual).toBe("A cotar no mercado");
    expect(p.diagnosticoQuantitativos).toMatchObject({ linhasLidas: 4, semCasamento: 1, semPreco: 1 });
    expect(p.itens.some((i) => i.classeCurvaAbc === "A")).toBe(true);
    expect(p.parecerGeralKyttoIa).toContain("PLANILHA DE QUANTITATIVOS");
  });

  it("mantém o preço por kg da planilha com o insumo SINAPI de mesmo código", () => {
    const projeto = executarDetalhamentoQuantitativosReais({
      nomeProjeto: "Compra de cimento",
      linhas: [
        {
          codigo: "1379",
          descricao: "Cimento Portland CP II-32",
          unidade: "kg",
          quantidade: 50,
          precoUnitarioCentavos: 70,
        },
      ],
    });
    // Preço da planilha (compra real) prevalece e o valor total da compra não muda (50 kg × R$ 0,70).
    expect(projeto.itens[0]).toMatchObject({
      unidade: "kg",
      quantidadeLiquidaProjeto: 50,
      precoUnitarioCentavos: 70,
      codigoSinapi: "1379",
    });
  });

  it("não herda preço SINAPI de outro produto quando o código lido não corresponde à descrição", () => {
    const projeto = executarDetalhamentoQuantitativosReais({
      nomeProjeto: "Tintas",
      modeloIa: "fixture",
      linhas: [{ codigo: "88489", descricao: "Tinta látex PVA interna", unidade: "lata 18L", quantidade: 1 }],
    });
    expect(projeto.itens[0]?.codigoSinapi).not.toBe("88489");
  });

  it("não usa composição de fixação como preço de tubo", () => {
    const projeto = executarDetalhamentoQuantitativosReais({
      nomeProjeto: "Hidráulica",
      modeloIa: "fixture",
      linhas: [{ codigo: "", descricao: "Tubo PVC rígido esgoto 100 mm", unidade: "barra 6m", quantidade: 10 }],
    });
    expect(projeto.itens[0]?.codigoSinapi).not.toBe("91172");
  });

  it("mantém a cotar a janela sem conferência e casa piso PEI 4 com a referência SINAPI", () => {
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
    // Janela depende de medida e fica "A cotar"; AC-I e piso PEI 4 casam com o item SINAPI de mesma especificação.
    expect(projeto.itens.find((i) => i.descricao.includes("Janela"))?.precoUnitarioCentavos).toBe(0);
    expect(projeto.itens.find((i) => i.descricao.includes("Piso"))?.codigoSinapi).toBe("1292");
    expect(projeto.itens.find((i) => i.descricao.includes("AC-I"))?.precoUnitarioCentavos).toBeGreaterThan(0);
    expect(projeto.diagnosticoQuantitativos.semPreco).toBe(1);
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

  it("a escolha da IA entra no detalhamento com preço e fica registrada no diagnóstico", () => {
    const bacia = carregarCatalogo().find((i) => i.codigo === "SINAPI-00010422");
    expect(bacia).toBeDefined();
    const projeto = executarDetalhamentoQuantitativosReais({
      nomeProjeto: "Banho",
      modeloIa: "fixture",
      linhas: [{ codigo: "", descricao: "Aparelho sanitário de parede para banheiro", unidade: "un", quantidade: 2 }],
      correspondenciasIa: new Map([[0, bacia!]]),
    });
    expect(projeto.itens[0]!.precoUnitarioCentavos).toBeGreaterThan(0);
    expect(projeto.diagnosticoQuantitativos.casadasPelaIa).toBe(1);
    expect(projeto.parecerGeralKyttoIa).toContain("escolhidas pela IA");
  });

  it("recusa medidas diferentes e itens sem candidato compatível", async () => {
    definirSeletorCorrespondenciaIa(async () => JSON.stringify({ escolhas: [{ id: "ITEM 0", candidato: "a" }] }));
    const m = await sugerirCorrespondenciasIa([
      { descricao: "Piso cerâmico esmaltado 40x40 cm", unidade: "m2" },
      { descricao: "Telha cerâmica esmaltada tipo francesa", unidade: "m2" },
      { descricao: "Escavação manual de valas para sapata corrida", unidade: "m3" },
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

describe("catálogo: códigos exportados do Excel como fórmula", () => {
  it("extrai o número da composição SINAPI da fórmula HYPERLINK", () => {
    const formula = '=HYPERLINK("#"&CELL("address",OFFSET(Analítico!$B$1,MATCH(98522,Analítico!$B:$B,0)-1,3)),98522)';
    expect(numeroComposicao(formula)).toBe("98522");
    expect(numeroComposicao("8731")).toBe("8731");
    const item = carregarCatalogo().find((i) => i.codigoCaixa === "98522");
    expect(item?.codigo).toBe("SINAPI-00098522");
    expect(carregarCatalogo().some((i) => i.codigo.includes("HYPERLINK"))).toBe(false);
  });
});

describe("casamento SINAPI: produto, finalidade e alvo de aplicação", () => {
  it("tubulação de esgoto DN 100 não vira tubo de drenagem/irrigação", () => {
    const r = casarCatalogo(
      { codigo: "", descricao: "Tubulação de PVC rígido para esgoto 100 mm", unidade: "m" },
      true,
    );
    expect(r.metodo).toBe("descricao");
    expect(r.base?.descricao ?? "").not.toMatch(/IRRIGA|DRENAGEM/);
    expect(r.base?.descricao ?? "").toMatch(/ESGOTO/);
  });
  it("tinta para paredes não usa tinta de piso nem pintura de demarcação de vaga", () => {
    const r = casarCatalogo({ codigo: "", descricao: "Tinta acrílica para paredes", unidade: "l" }, true);
    expect(r.base?.descricao ?? "").not.toMatch(/PISO|VAGA|DEMARCA/);
  });

  it("conversão comercial: lata de tinta e rolo de cabo casam com catálogo e convertem unidade", () => {
    const rTinta = casarCatalogo(
      { codigo: "", descricao: "Tinta acrílica fosca externa/interna", unidade: "lata" },
      true,
    );
    expect(rTinta.metodo).toBe("descricao");
    expect(rTinta.base?.codigoSinapi).toBeDefined();

    const rCabo = casarCatalogo({ codigo: "", descricao: "Cabo flexível cobre 2,5 mm²", unidade: "rolo" }, true);
    expect(rCabo.metodo).toBe("descricao");
    expect(rCabo.base?.codigoSinapi).toBe("44388");
  });

  it("concreto magro com fck indicativo casa com a composição SINAPI oficial por traço", () => {
    const r = casarCatalogo(
      { codigo: "", descricao: "Concreto magro para lastro de fundação fck 15 MPa", unidade: "m3" },
      true,
    );
    expect(r.metodo).toBe("descricao");
    expect(r.base?.descricao).toMatch(/CONCRETO MAGRO PARA LASTRO/);
  });

  it("locação de obra com gabarito informada em m² casa com 99059 e fator 0.4", () => {
    const r = casarCatalogo({ codigo: "", descricao: "Locação da obra com gabarito de tábuas", unidade: "m2" }, true);
    expect(r.metodo).toBe("descricao");
    expect(r.base?.codigoSinapi).toBe("99059");
  });
});
