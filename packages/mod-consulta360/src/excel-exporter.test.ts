import { describe, expect, it } from "vitest";
import { extrairEntradasZipXlsx, gerarPlanilhaExcelDossie } from "./excel-exporter.ts";
import { ServicoConsulta360 } from "./servico.ts";

describe("Exportador Corporativo de Planilhas Excel (.xlsx) em 8 Abas Auditáveis", () => {
  it("deve gerar arquivo Excel válido contendo as 8 abas temáticas auditáveis, estilos e larguras de coluna", async () => {
    const servico = new ServicoConsulta360({ apiKeyGemini: "" });
    const dossie = await servico.consultar({
      documentoOuNome: "00000000191",
      tipoEntrada: "CPF",
      profundidadeGrafo: 2,
      incluirProcessosJudiciais: true,
      incluirSocietario: true,
      incluirEmpregoRenda: true,
      incluirProtestos: true,
      incluirEsgSancoes: true,
      incluirHistoricoPolitico: true,
      incluirMarcasInpi: true,
      ativarIaGcp: false,
      forcarAtualizacao: true,
    });

    const buffer = await gerarPlanilhaExcelDossie(dossie);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(1000);

    // Extrai a estrutura real do pacote ZIP/OpenXML
    const entradas = extrairEntradasZipXlsx(buffer);
    expect(entradas.has("[Content_Types].xml")).toBe(true);
    expect(entradas.has("xl/workbook.xml")).toBe(true);
    expect(entradas.has("xl/styles.xml")).toBe(true);

    const workbookXml = entradas.get("xl/workbook.xml") ?? "";
    expect(workbookXml).toContain('name="Resumo Executivo"');
    expect(workbookXml).toContain('name="Societário &amp; QSA"');
    expect(workbookXml).toContain('name="Processos &amp; Jurídico"');
    expect(workbookXml).toContain('name="Emprego &amp; Renda"');
    expect(workbookXml).toContain('name="Grafo &amp; Relacionamentos"');
    expect(workbookXml).toContain('name="ESG &amp; Sanções"');
    expect(workbookXml).toContain('name="Indicadores &amp; Moedas Oficiais"');
    expect(workbookXml).toContain('name="Trilha de Auditoria &amp; Conectores"');

    const sheet1Xml = entradas.get("xl/worksheets/sheet1.xml") ?? "";
    expect(sheet1Xml).toContain('showGridLines="1"');
    expect(sheet1Xml).toContain('customWidth="1"');
    expect(sheet1Xml).toContain('<mergeCell ref="A1:B1"/>');
    expect(sheet1Xml).toContain("DOSSIÊ PERICIAL CADASTRAL 360");
    expect(entradas.has("xl/worksheets/sheet6.xml")).toBe(true);
    expect(entradas.has("xl/worksheets/sheet7.xml")).toBe(true);
    expect(entradas.has("xl/worksheets/sheet8.xml")).toBe(true);
  });
});
