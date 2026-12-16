import { describe, expect, it } from "vitest";
import { gerarConteudoHtmlWord } from "./exportadorDocumentosObra";
import { gerarCadernosProjetosPadrao } from "./geradorCadernosProjetosIa";

describe("KyttoIA - Gerador de Cadernos e Projetos Completos", () => {
  it("deve gerar o conjunto oficial de 7 cadernos técnicos a partir de uma planta de 88.68 m²", () => {
    const cadernos = gerarCadernosProjetosPadrao({
      nomeObra: "Residencial Suíte Master & Espaço Gourmet",
      areaConstruidaM2: 88.68,
      cidade: "Tangará da Serra",
      marcaAco: "Gerdau",
      marcaCimento: "Votorantim",
      marcaTubos: "Tigre",
      marcaLoucas: "Deca",
      marcaPisos: "Portobello",
      marcaTintas: "Suvinil",
      marcaEletrica: "Schneider Electric",
    });

    expect(cadernos).toHaveLength(7);

    // 1. Arquitetônico
    const arq = cadernos.find((c) => c.disciplina === "ARQUITETURA");
    expect(arq).toBeDefined();
    expect(arq?.titulo).toContain("Projeto Arquitetônico Executivo");
    expect(arq?.conteudoMarkdown).toContain("88.68");
    expect(arq?.conteudoMarkdown).toContain("Suíte Master");

    // 2. Estrutural
    const est = cadernos.find((c) => c.disciplina === "ESTRUTURAL");
    expect(est).toBeDefined();
    expect(est?.conteudoMarkdown).toContain("NBR 6118");
    expect(est?.conteudoMarkdown).toContain("Gerdau");

    // 3. Hidrossanitário
    const hid = cadernos.find((c) => c.disciplina === "HIDROSSANITARIO");
    expect(hid).toBeDefined();
    expect(hid?.conteudoMarkdown).toContain("Tigre");
    expect(hid?.conteudoMarkdown).toContain("Deca");

    // 4. Elétrico
    const ele = cadernos.find((c) => c.disciplina === "ELETRICO");
    expect(ele).toBeDefined();
    expect(ele?.conteudoMarkdown).toContain("Schneider Electric");
    expect(ele?.conteudoMarkdown).toContain("Chuveiro Elétrico Suíte Master");

    // 5. Especificações & Marcas
    const esp = cadernos.find((c) => c.disciplina === "ESPECIFICACOES");
    expect(esp).toBeDefined();
    expect(esp?.conteudoMarkdown).toContain("Portobello");
    expect(esp?.conteudoMarkdown).toContain("Suvinil");

    // 6. Cronograma Físico-Financeiro
    const pla = cadernos.find((c) => c.disciplina === "PLANEJAMENTO");
    expect(pla).toBeDefined();
    expect(pla?.conteudoMarkdown).toContain("180 DIAS");

    // 7. Conformidade NBR 15575
    const conf = cadernos.find((c) => c.disciplina === "CONFORMIDADE");
    expect(conf).toBeDefined();
    expect(conf?.conteudoMarkdown).toContain("NBR 15575");
    expect(conf?.conteudoMarkdown).toContain("Zona Bioclimática");
  });

  it("deve gerar HTML timbrado compatível com Microsoft Word (.doc/.docx)", () => {
    const cadernos = gerarCadernosProjetosPadrao({
      nomeObra: "Obra Teste Guimarães",
      areaConstruidaM2: 88.68,
    });
    const htmlWord = gerarConteudoHtmlWord(cadernos[0]!, "Obra Teste Guimarães");

    expect(htmlWord).toContain("schemas-microsoft-com:office:word");
    expect(htmlWord).toContain("GUIMARÃES CONSTRUTORA &amp; ENGENHARIA");
    expect(htmlWord).toContain("WordDocument");
    expect(htmlWord).toContain("PROJETO ARQUITETÔNICO EXECUTIVO");
  });
});
