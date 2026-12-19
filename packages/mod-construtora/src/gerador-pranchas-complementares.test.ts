import { describe, expect, it } from "vitest";
import {
  gerarArquivosPdfComplementaresProjetoIa,
  gerarPranchasComplementaresProjetoIa,
} from "./gerador-pranchas-complementares.ts";

describe("Gerador de Pranchas e Documentos Complementares Executivos", () => {
  it("deve gerar conjunto completo das 6 pranchas complementares para planta básica importada", () => {
    const pranchas = gerarPranchasComplementaresProjetoIa({
      idProjeto: "TESTE-CASA-TERREA-70M2",
      nomeProjeto: "Casa Térrea Residencial 70 m²",
      areaConstruidaM2: 70.0,
      cidadeDestino: "Tangará da Serra",
      ufDestino: "MT",
      padraoConstrucao: "padrao",
      responsavelTecnico: "Eng. Thiago Guimarães · CREA-MT 120489/D",
      artRrtNumero: "ART-MT-2026-TESTE",
    });

    expect(pranchas).toHaveLength(6);

    const disciplinas = pranchas.map((p) => p.disciplina);
    expect(disciplinas).toContain("Arquitetura");
    expect(disciplinas).toContain("Estrutura & Fundações");
    expect(disciplinas).toContain("Instalações Hidrossanitárias");
    expect(disciplinas).toContain("Instalações Elétricas");
    expect(disciplinas).toContain("Cobertura & Drenagem");
    expect(disciplinas).toContain("Acabamentos & Revestimentos");

    // Verificar se todas as URLs são Data URLs SVG válidas
    for (const prancha of pranchas) {
      expect(prancha.url).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
      expect(prancha.sizeBytes).toBeGreaterThan(1000);
      expect(prancha.width).toBe(1600);
      expect(prancha.height).toBe(1130);
      expect(prancha.autor).toContain("Guimarães");
      expect(prancha.pdfFileName).toBeTruthy();
    }

    // Prancha arquitetônica deve conter o nome e a área real
    const pranchaArq = pranchas.find((p) => p.disciplina === "Arquitetura")!;
    expect(pranchaArq.title).toContain("70.0 m²");
    const svgDecodificado = decodeURIComponent(pranchaArq.url.replace("data:image/svg+xml;charset=utf-8,", ""));
    expect(svgDecodificado).toContain("GUIMARÃES CONSTRUTORA");
    expect(svgDecodificado).toContain("70.00 m²");
    expect(svgDecodificado).toContain("SALA DE ESTAR");
    expect(svgDecodificado).toContain("DORMITÓRIO 1");
    expect(svgDecodificado).toContain("BANHEIRO SOCIAL");
  });

  it("deve gerar arquivos executivos complementares correspondentes", () => {
    const pdfs = gerarArquivosPdfComplementaresProjetoIa({
      idProjeto: "TESTE-CASA-TERREA-70M2",
      nomeProjeto: "Casa Térrea Residencial 70 m²",
      areaConstruidaM2: 70.0,
    });

    expect(pdfs.length).toBeGreaterThanOrEqual(6);
    const nomes = pdfs.map((p) => p.fileName);
    expect(nomes).toContain("ARQ-01-Planta-Baixa-Executiva.pdf");
    expect(nomes).toContain("EST-01-Locacao-Fundacoes-Baldrames.pdf");
    expect(nomes).toContain("HID-01-Instalacoes-Hidrossanitarias.pdf");
    expect(nomes).toContain("ELE-01-Instalacoes-Eletricas-QDC.pdf");
    expect(nomes).toContain("COB-01-Planta-Cobertura-Drenagem.pdf");
    expect(nomes).toContain("ACAB-01-Paginacao-Pisos-Esquadrias.pdf");
  });
});
