import { describe, expect, it } from "vitest";
import {
  gerarArquivoIfcMultiPavimentos,
  gerarArquivoIfcProjeto,
  processarArquivoIfcTexto,
  TABELA_DEPARA_IFC_SINAPI_MT,
} from "./bim-ifc-integrador.ts";

describe("Módulo Integrador BIM / IFC & Quantity Takeoff (QTO) SINAPI", () => {
  const ifcMockExemplo = `
ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');
FILE_NAME('PROJETO_CASA_TARUMA_REV03.ifc','2026-11-17T10:00:00',('Eng. Marcos Almeida'),('Guimarães Engenharia'),'Autodesk Revit 2026','Revit','CREA-MT');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#100= IFCPROJECT('0Yv$23mQX1$h9G$K9P23QW',#1,'Projeto Taruma Residencial',$,$,$,$,(#101),#102);
#201= IFCWALLSTANDARDASE('2O2Fr$t4X7Zf8NOew3FL9r',#2,'Parede Externa Alvenaria Bloco Ceramico',$,$,#202,#203,$);
#202= IFCWALL('2O2Fr$t4X7Zf8NOew3FL9s',#2,'Parede Interna Banheiro',$,$,#204,#205,$);
#301= IFCSLAB('3P3Gs$u5Y8Ag9OPfx4GM0t',#2,'Laje Macica FCK 25',$,$,#302,#303,$);
#401= IFCCOLUMN('4Q4Ht$v6Z9Bh0PQgy5HN1u',#2,'Pilar P1 20x20',$,$,#402,#403,$);
#501= IFCBEAM('5R5Iu$w7A0Ci1QRhz6IO2v',#2,'Viga V1 15x40',$,$,#502,#503,$);
#601= IFCDOOR('6S6Jv$x8B1Dj2RSi07JP3w',#2,'Porta Entrada 80x210',$,$,#602,#603,$);
#701= IFCWINDOW('7T7Kw$y9C2Ek3STj18KQ4x',#2,'Janela Sala 120x100',$,$,#702,#703,$);
#801= IFCPIPESEGMENT('8U8Lx$z0D3Fl4TUk29LR5y',#2,'Tubo Esgoto Tigre DN 100',$,$,#802,$);
#901= IFCJUNCTIONBOX('9V9My$a1E4Gm5UVl30MS6A',#2,'Quadro QDC 24 disjuntores',$,$,#902,$);
ENDSEC;
END-ISO-10303-21;
`;

  it("deve mapear classes IFC para a base de composições SINAPI-MT incluindo disciplinas MEP", () => {
    expect(TABELA_DEPARA_IFC_SINAPI_MT["IfcWall"]?.codigoSinapi).toBe("87529");
    expect(TABELA_DEPARA_IFC_SINAPI_MT["IfcSlab"]?.codigoSinapi).toBe("94968");
    expect(TABELA_DEPARA_IFC_SINAPI_MT["IfcColumn"]?.codigoSinapi).toBe("103673");
    expect(TABELA_DEPARA_IFC_SINAPI_MT["IfcDoor"]?.codigoSinapi).toBe("90842");
    expect(TABELA_DEPARA_IFC_SINAPI_MT["IfcPipeSegment"]?.codigoSinapi).toBe("89950");
    expect(TABELA_DEPARA_IFC_SINAPI_MT["IfcJunctionBox"]?.codigoSinapi).toBe("101878");
    expect(TABELA_DEPARA_IFC_SINAPI_MT["IfcCovering"]?.codigoSinapi).toBe("96111");
  });

  it("deve fazer parse do arquivo STEP IFC e extrair elementos construtivos com QTO", () => {
    const relatorio = processarArquivoIfcTexto({
      nomeArquivo: "PROJETO_CASA_TARUMA_REV03.ifc",
      conteudoIfcTexto: ifcMockExemplo,
    });

    expect(relatorio.nomeArquivoIfc).toBe("PROJETO_CASA_TARUMA_REV03.ifc");
    expect(relatorio.versaoEsquemaIfc).toBe("IFC4");
    expect(relatorio.totalElementosProcessados).toBeGreaterThanOrEqual(7);

    // Verifica presença dos elementos extraídos
    const temParede = relatorio.elementos.some((e) => e.tipoIfc === "IfcWall");
    const temLaje = relatorio.elementos.some((e) => e.tipoIfc === "IfcSlab");
    const temPilar = relatorio.elementos.some((e) => e.tipoIfc === "IfcColumn");
    const temPorta = relatorio.elementos.some((e) => e.tipoIfc === "IfcDoor");
    const temTubo = relatorio.elementos.some((e) => e.tipoIfc === "IfcPipeSegment");
    const temQdc = relatorio.elementos.some((e) => e.tipoIfc === "IfcJunctionBox");

    expect(temParede).toBe(true);
    expect(temLaje).toBe(true);
    expect(temPilar).toBe(true);
    expect(temPorta).toBe(true);
    expect(temTubo).toBe(true);
    expect(temQdc).toBe(true);

    // Verifica que o orçamento paramétrico SINAPI foi calculado
    expect(relatorio.orcamentoParametricoEstimadoSinapiCentavos).toBeGreaterThan(0);
    expect(relatorio.resumoPorCategoria["IfcSlab"]?.volumeTotalM3).toBeGreaterThan(0);
  });

  it("deve gerar um arquivo IFC4 ISO 10303-21 válido com hierarquia espacial e entidades MEP", () => {
    const ifcGerado = gerarArquivoIfcProjeto({
      nomeProjeto: "Chalé das Mães Haras Aroeira",
      areaConstruidaM2: 74.5,
      cidadeDestino: "Tangará da Serra",
      responsavelTecnico: "Eng. Thiago Guimarães · CREA-MT 120489/D",
    });

    expect(ifcGerado).toContain("ISO-10303-21;");
    expect(ifcGerado).toContain("FILE_SCHEMA(('IFC4'));");
    expect(ifcGerado).toContain("IFCPROJECT");
    expect(ifcGerado).toContain("IFCSITE");
    expect(ifcGerado).toContain("IFCBUILDING");
    expect(ifcGerado).toContain("IFCBUILDINGSTOREY");
    expect(ifcGerado).toContain("IFCSLAB");
    expect(ifcGerado).toContain("IFCWALLSTANDARDCASE");
    expect(ifcGerado).toContain("IFCPIPESEGMENT");
    expect(ifcGerado).toContain("IFCCABLECARRIERSEGMENT");
    expect(ifcGerado).toContain("IFCJUNCTIONBOX");
    expect(ifcGerado).toContain("IFCSANITARYTERMINAL");
    expect(ifcGerado).toContain("IFCRELCONTAINEDINSPATIALSTRUCTURE");
    expect(ifcGerado).toContain("END-ISO-10303-21;");

    // Valida que o parser consegue ler o próprio arquivo gerado
    const parsed = processarArquivoIfcTexto({
      nomeArquivo: "chale-gerado.ifc",
      conteudoIfcTexto: ifcGerado,
    });

    expect(parsed.versaoEsquemaIfc).toBe("IFC4");
    expect(parsed.totalElementosProcessados).toBeGreaterThanOrEqual(15);
    expect(parsed.orcamentoParametricoEstimadoSinapiCentavos).toBeGreaterThan(500000); // Mais de R$ 5.000
  });

  it("deve gerar e processar modelo IFC4 de grande porte multi-pavimentos com milhares de entidades", () => {
    const t0 = performance.now();
    const ifcTorre = gerarArquivoIfcMultiPavimentos({
      nomeProjeto: "Residencial Guimarães Prime Tower",
      numeroPavimentos: 16,
      areaPorPavimentoM2: 320,
      cidadeDestino: "Tangará da Serra",
      responsavelTecnico: "Eng. Thiago Guimarães · CREA-MT 120489/D",
    });
    const tGeracao = performance.now() - t0;

    expect(ifcTorre).toContain("ISO-10303-21;");
    expect(ifcTorre).toContain("FILE_SCHEMA(('IFC4'));");
    expect(ifcTorre).toContain("Pavimento Tipo 05");
    expect(ifcTorre).toContain("Pavimento Cobertura");
    expect(tGeracao).toBeLessThan(1000); // Geração rápida em menos de 1 segundo

    // Processa com parser IFC
    const tParse0 = performance.now();
    const relatorio = processarArquivoIfcTexto({
      nomeArquivo: "torre-16-andares.ifc",
      conteudoIfcTexto: ifcTorre,
    });
    const tParse = performance.now() - tParse0;

    expect(relatorio.versaoEsquemaIfc).toBe("IFC4");
    expect(relatorio.totalElementosProcessados).toBeGreaterThanOrEqual(1200);
    expect(tParse).toBeLessThan(500); // Menos de 500ms para mais de 1.200 entidades
    expect(relatorio.resumoPorCategoria["IfcColumn"]?.contagem).toBe(16 * 12);
    expect(relatorio.resumoPorCategoria["IfcBeam"]?.contagem).toBe(16 * 12);
    expect(relatorio.orcamentoParametricoEstimadoSinapiCentavos).toBeGreaterThan(10000000); // > R$ 100.000
  });
});
