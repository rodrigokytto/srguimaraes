import { describe, expect, it } from "vitest";
import { gerarConteudoHtmlWord } from "./exportadorDocumentosObra";
import { gerarCadernosProjetosPadrao } from "./geradorCadernosProjetosIa";

describe("KyttoIA - Gerador de Cadernos e Projetos Completos", () => {
  it("deve gerar o conjunto executivo completo de 22 cadernos técnicos a partir do Edifício Tangará Prime", () => {
    const cadernos = gerarCadernosProjetosPadrao({
      nomeObra: "Edifício Tangará Prime Residencial & Comercial",
      areaConstruidaM2: 1840.0,
      cidade: "Tangará da Serra",
      marcaAco: "Gerdau",
      marcaCimento: "Votorantim",
      marcaTubos: "Tigre",
      marcaLoucas: "Deca",
      marcaPisos: "Portobello",
      marcaTintas: "Suvinil",
      marcaEletrica: "Schneider Electric",
    });

    expect(cadernos).toHaveLength(22);

    // 1. Arquitetura Geral
    const arq01 = cadernos.find((c) => c.codigo === "GUIM-ARQ-01");
    expect(arq01).toBeDefined();
    expect(arq01?.conteudoMarkdown).toContain("1.840,00");
    expect(arq01?.conteudoMarkdown).toContain("Tangará Prime");

    // 2. Layout (ARQ-100)
    const arq100 = cadernos.find((c) => c.codigo === "GUIM-ARQ-100");
    expect(arq100).toBeDefined();
    expect(arq100?.conteudoMarkdown).toContain("LAYOUT HUMANIZADO");
    expect(arq100?.conteudoMarkdown).toContain("Cama King");

    // 3. Caixilhos (ARQ-102)
    const arq102 = cadernos.find((c) => c.codigo === "GUIM-ARQ-102");
    expect(arq102).toBeDefined();
    expect(arq102?.conteudoMarkdown).toContain("P01");
    expect(arq102?.conteudoMarkdown).toContain("J01");
    expect(arq102?.conteudoMarkdown).toContain("Linha Gold");

    // 4. Climatização (ARQ-103)
    const arq103 = cadernos.find((c) => c.codigo === "GUIM-ARQ-103");
    expect(arq103).toBeDefined();
    expect(arq103?.conteudoMarkdown).toContain("18.000 BTU");

    // 5. Tomadas (ARQ-104)
    const ele104 = cadernos.find((c) => c.codigo === "GUIM-ELE-104");
    expect(ele104).toBeDefined();
    expect(ele104?.conteudoMarkdown).toContain("Tomadas Baixas");

    // 6. Interruptores (ARQ-105)
    const ele105 = cadernos.find((c) => c.codigo === "GUIM-ELE-105");
    expect(ele105).toBeDefined();
    expect(ele105?.conteudoMarkdown).toContain("Tree-way");

    // 7. Luminotécnico (LUM-106)
    const lum106 = cadernos.find((c) => c.codigo === "GUIM-LUM-106");
    expect(lum106).toBeDefined();
    expect(lum106?.disciplina).toBe("LUMINOTECNICO");
    expect(lum106?.conteudoMarkdown).toContain("L01");

    // 8. Paginação Piso (ARQ-107)
    const pag107 = cadernos.find((c) => c.codigo === "GUIM-PAG-107");
    expect(pag107).toBeDefined();
    expect(pag107?.conteudoMarkdown).toContain("PONTO ZERO");

    // 9. Paginação Parede (ARQ-108)
    const pag108 = cadernos.find((c) => c.codigo === "GUIM-PAG-108");
    expect(pag108).toBeDefined();
    expect(pag108?.conteudoMarkdown).toContain("NICHO ESCULPIDO");

    // 10. Paginação Teto (ARQ-110)
    const tet110 = cadernos.find((c) => c.codigo === "GUIM-TET-110");
    expect(tet110).toBeDefined();
    expect(tet110?.conteudoMarkdown).toContain("Tabica Metálica");

    // 11. Revestimentos Nobres (REV-01)
    const rev01 = cadernos.find((c) => c.codigo === "GUIM-REV-01");
    expect(rev01).toBeDefined();
    expect(rev01?.conteudoMarkdown).toContain("Cumaru");

    // 12. Hidráulica Água Fria (01-HID)
    const hid01 = cadernos.find((c) => c.codigo === "GUIM-HID-01");
    expect(hid01).toBeDefined();
    expect(hid01?.conteudoMarkdown).toContain("2.000 L");

    // 13. Hidráulica Esgoto (02-HID)
    const hid02 = cadernos.find((c) => c.codigo === "GUIM-HID-02");
    expect(hid02).toBeDefined();
    expect(hid02?.conteudoMarkdown).toContain("CV-01");

    // 14. Hidráulica Pluvial (03-HID)
    const hid03 = cadernos.find((c) => c.codigo === "GUIM-HID-03");
    expect(hid03).toBeDefined();
    expect(hid03?.conteudoMarkdown).toContain("Área Permeável");

    // 15 a 19. Estrutural (EF-01 a EF-05)
    const ef01 = cadernos.find((c) => c.codigo === "GUIM-EF-01");
    const ef02 = cadernos.find((c) => c.codigo === "GUIM-EF-02");
    const ef03 = cadernos.find((c) => c.codigo === "GUIM-EF-03");
    const ef04 = cadernos.find((c) => c.codigo === "GUIM-EF-04");
    const ef05 = cadernos.find((c) => c.codigo === "GUIM-EF-05");
    expect(ef01).toBeDefined();
    expect(ef02).toBeDefined();
    expect(ef03).toBeDefined();
    expect(ef04).toBeDefined();
    expect(ef05).toBeDefined();
    expect(ef05?.conteudoMarkdown).toContain("Sanduíche Termoacústica PIR");

    // 20 a 22. Especificações, Cronograma e Conformidade
    const esp05 = cadernos.find((c) => c.codigo === "GUIM-ESP-05");
    const cro06 = cadernos.find((c) => c.codigo === "GUIM-CRO-06");
    const conf07 = cadernos.find((c) => c.codigo === "GUIM-CONF-07");
    expect(esp05).toBeDefined();
    expect(cro06).toBeDefined();
    expect(conf07).toBeDefined();
    expect(cro06?.conteudoMarkdown).toContain("180 DIAS");
    expect(conf07?.conteudoMarkdown).toContain("NBR 15575");
  });

  it("deve gerar HTML timbrado compatível com Microsoft Word (.doc/.docx)", () => {
    const cadernos = gerarCadernosProjetosPadrao({
      nomeObra: "Obra Teste Guimarães",
      areaConstruidaM2: 1840.0,
    });
    const primeiroDoc = cadernos[0];
    expect(primeiroDoc).toBeDefined();
    if (!primeiroDoc) return;

    const htmlWord = gerarConteudoHtmlWord(primeiroDoc, "Obra Teste Guimarães");

    expect(htmlWord).toContain("schemas-microsoft-com:office:word");
    expect(htmlWord).toContain("GUIMARÃES CONSTRUTORA &amp; ENGENHARIA");
    expect(htmlWord).toContain("WordDocument");
    expect(htmlWord).toContain("PROJETO ARQUITETÔNICO EXECUTIVO");
  });
});
