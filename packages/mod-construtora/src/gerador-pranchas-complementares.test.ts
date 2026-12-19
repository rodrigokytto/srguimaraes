import { describe, expect, it } from "vitest";
import {
  gerarArquivosPdfComplementaresProjetoIa,
  gerarPranchasComplementaresProjetoIa,
} from "./gerador-pranchas-complementares.ts";

describe("Gerador de Pranchas e Documentos Complementares Executivos", () => {
  it("deve gerar conjunto completo das 16 pranchas complementares e especializadas dos anexos", () => {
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

    expect(pranchas).toHaveLength(16);

    const disciplinas = pranchas.map((p) => p.disciplina);
    expect(disciplinas).toContain("Arquitetura");
    expect(disciplinas).toContain("Arquitetura & Esquadrias");
    expect(disciplinas).toContain("Climatização & HVAC");
    expect(disciplinas).toContain("Instalações Elétricas");
    expect(disciplinas).toContain("Acabamentos & Paginação");
    expect(disciplinas).toContain("Forro & Luminotécnico");
    expect(disciplinas).toContain("Estrutura & Fundações");
    expect(disciplinas).toContain("Instalações Hidrossanitárias");
    expect(disciplinas).toContain("Cobertura & Drenagem");
    expect(disciplinas).toContain("Acabamentos & Revestimentos");
    expect(disciplinas).toContain("Modelagem Tridimensional 3D");

    // Verificar se todas as URLs são Data URLs SVG válidas
    for (const prancha of pranchas) {
      expect(prancha.url).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
      expect(prancha.sizeBytes).toBeGreaterThan(1000);
      expect(prancha.width).toBe(1600);
      expect(prancha.height).toBe(1130);
      expect(prancha.pdfFileName).toBeTruthy();
    }

    // Prancha arquitetônica deve conter o nome e a área real
    const pranchaArq = pranchas.find((p) => p.disciplina === "Arquitetura")!;
    expect(pranchaArq.title).toContain("70.0 m²");
    const svgDecodificado = decodeURIComponent(pranchaArq.url.replace("data:image/svg+xml;charset=utf-8,", ""));
    expect(svgDecodificado).toContain("GUIMARÃES CONSTRUTORA");
    expect(svgDecodificado).toContain("70.00 m²");

    // Prancha ARQ 102 (Caixilhos e Esquadrias)
    const pranchaCaixilhos = pranchas.find((p) => p.fileName.includes("ARQ-102"))!;
    expect(pranchaCaixilhos).toBeDefined();
    const svgCaixilhos = decodeURIComponent(pranchaCaixilhos.url.replace("data:image/svg+xml;charset=utf-8,", ""));
    expect(svgCaixilhos).toContain("RELAÇÃO DE PORTAS EXTERNAS");
    expect(svgCaixilhos).toContain("RELAÇÃO DE CAIXILHOS");

    // Prancha ARQ 104 (Tomadas e Detalhe Bacia Sanitária)
    const pranchaTomadas = pranchas.find((p) => p.fileName.includes("ARQ-104"))!;
    expect(pranchaTomadas).toBeDefined();
    const svgTomadas = decodeURIComponent(pranchaTomadas.url.replace("data:image/svg+xml;charset=utf-8,", ""));
    expect(svgTomadas).toContain("TOMADA BAIXA");
    expect(svgTomadas).toContain("BACIA SANITÁRIA HIGH-TECH");

    // Prancha ARQ 107 (Paginação de Piso e Soleiras)
    const pranchaPiso = pranchas.find((p) => p.fileName.includes("ARQ-107"))!;
    expect(pranchaPiso).toBeDefined();
    const svgPiso = decodeURIComponent(pranchaPiso.url.replace("data:image/svg+xml;charset=utf-8,", ""));
    expect(svgPiso).toContain("PONTO DE PARTIDA (0,0)");
    expect(svgPiso).toContain("RELAÇÃO DE FILETES E SOLEIRAS");

    // Prancha 3D deve conter modelagem volumétrica e especificações BIM LOD 350
    const prancha3d = pranchas.find((p) => p.disciplina === "Modelagem Tridimensional 3D")!;
    expect(prancha3d.fileName).toContain("3D-01");
    const svg3dDecodificado = decodeURIComponent(prancha3d.url.replace("data:image/svg+xml;charset=utf-8,", ""));
    expect(svg3dDecodificado).toContain("MODELAGEM TRIDIMENSIONAL 3D");
    expect(svg3dDecodificado).toContain("LOD 350");

    // Prancha Isométrica Hidráulica
    const pranchaHidIso = pranchas.find((p) => p.fileName.includes("HID-02"))!;
    expect(pranchaHidIso).toBeDefined();
    const svgHidIsoDecodificado = decodeURIComponent(
      pranchaHidIso.url.replace("data:image/svg+xml;charset=utf-8,", ""),
    );
    expect(svgHidIsoDecodificado).toContain("ISOMÉTRICO");

    // Prancha Unifilar Elétrica
    const pranchaEleUni = pranchas.find((p) => p.fileName.includes("ELE-02"))!;
    expect(pranchaEleUni).toBeDefined();
    const svgEleUniDecodificado = decodeURIComponent(
      pranchaEleUni.url.replace("data:image/svg+xml;charset=utf-8,", ""),
    );
    expect(svgEleUniDecodificado).toContain("UNIFILAR");
    expect(svgEleUniDecodificado).toContain("ATERRAMENTO TN-S");
  });

  it("deve gerar arquivos executivos complementares correspondentes", () => {
    const pdfs = gerarArquivosPdfComplementaresProjetoIa({
      idProjeto: "TESTE-CASA-TERREA-70M2",
      nomeProjeto: "Casa Térrea Residencial 70 m²",
      areaConstruidaM2: 70.0,
    });

    expect(pdfs.length).toBeGreaterThanOrEqual(10);
    const nomes = pdfs.map((p) => p.fileName);
    expect(nomes).toContain("ARQ-01-Planta-Baixa-Executiva.pdf");
    expect(nomes).toContain("EST-01-Locacao-Fundacoes-Baldrames.pdf");
    expect(nomes).toContain("EST-02-Detalhamento-Ferragens.pdf");
    expect(nomes).toContain("HID-01-Instalacoes-Hidrossanitarias.pdf");
    expect(nomes).toContain("HID-02-Esquema-Isometrico-Hidraulico.pdf");
    expect(nomes).toContain("ELE-01-Instalacoes-Eletricas-QDC.pdf");
    expect(nomes).toContain("ELE-02-Diagrama-Unifilar-QDC.pdf");
    expect(nomes).toContain("COB-01-Planta-Cobertura-Drenagem.pdf");
    expect(nomes).toContain("ACAB-01-Paginacao-Pisos-Esquadrias.pdf");
    expect(nomes).toContain("3D-01-Maquete-Eletronica-Perspectivas.pdf");
  });
});
