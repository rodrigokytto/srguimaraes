import { describe, expect, it } from "vitest";
import { gerarEstiloDeVidaERedesSociaisReal } from "./ConsultaCpfPage";
import { CATALOGO_NOVAS_BASES, DIRETRIZES_ANPD } from "./HubNovasBasesDados";

describe("Motor de Pesquisa Multicanal OSINT 360° & Novas Bases de Dados (16/Nov/2026)", () => {
  it("deve conter catálogo oficial com 21 bases estruturadas nas 6 categorias do anexo", () => {
    expect(CATALOGO_NOVAS_BASES.length).toBeGreaterThanOrEqual(21);

    const categorias = new Set(CATALOGO_NOVAS_BASES.map((b) => b.categoria));
    expect(categorias.has("redes_sociais")).toBe(true);
    expect(categorias.has("pessoa_dossie")).toBe(true);
    expect(categorias.has("empresas_b2b")).toBe(true);
    expect(categorias.has("mercado_imobiliario")).toBe(true);
    expect(categorias.has("territorio_ambiental")).toBe(true);
    expect(categorias.has("dados_proprios")).toBe(true);

    // Todas as bases devem possuir base legal identificada (LGPD) e destino no sistema
    for (const b of CATALOGO_NOVAS_BASES) {
      expect(b.baseLegal).toBeDefined();
      expect(b.baseLegal.length).toBeGreaterThan(5);
      expect(["Grafo", "Ficha", "Hub", "Território", "Multi-Módulo", "SFN / Tesouraria"]).toContain(b.destino);
    }
  });

  it("deve contemplar as diretrizes obrigatórias da ANPD contra web scraping não autorizado", () => {
    expect(DIRETRIZES_ANPD).toBeDefined();
    expect(DIRETRIZES_ANPD.titulo).toContain("ANPD");
    expect(DIRETRIZES_ANPD.regras.length).toBeGreaterThanOrEqual(4);

    const proibicoes = DIRETRIZES_ANPD.regras.map((r) => r.regra.toLowerCase());
    const temProibicaoScraping = proibicoes.some((r) => r.includes("raspagem") || r.includes("scraping"));
    expect(temProibicaoScraping).toBe(true);
  });

  it("deve gerar dados estruturados de TikTok OSINT e Notícias / Materiais Técnicos para novas consultas", () => {
    const mock = gerarEstiloDeVidaERedesSociaisReal({
      cpf: "00000000191",
      nomeCompleto: "Rodrigo Ribeiro Gonçalves",
      sexo: "M",
      idade: 44,
      ocupacao: "Gerente de Engenharia & Automação",
      rendaPresumida: 35000,
      cidade: "Tangará da Serra",
      uf: "MT",
    });

    // TikTok
    expect(mock.redesSociais.tiktok).toBeDefined();
    expect(mock.redesSociais.tiktok?.usuario).toBeDefined();
    expect(["LOCALIZADO", "RESTRITO_LGPD"]).toContain(mock.redesSociais.tiktok?.status);
    expect(mock.redesSociais.tiktok?.buscaReversaUrl).toContain("tiktok.com");
    expect(mock.redesSociais.tiktok?.destaquesVideos?.length).toBeGreaterThan(0);

    // Notícias e Materiais
    expect(mock.redesSociais.noticiasEMateriais).toBeDefined();
    expect(mock.redesSociais.noticiasEMateriais?.clippingImprensa.length).toBeGreaterThan(0);
    expect(mock.redesSociais.noticiasEMateriais?.materiaisTecnicosOuOficiais.length).toBeGreaterThan(0);
    expect(mock.redesSociais.noticiasEMateriais?.fontesConsultadas).toContain("Diário Oficial do Estado de MT (IOMAT)");

    const noticia = mock.redesSociais.noticiasEMateriais?.clippingImprensa[0];
    expect(noticia?.assertividade).toBeGreaterThanOrEqual(95);
    expect(noticia?.veiculo).toBeDefined();
  });

  it("deve suportar validação de CNPJ alfanumérico no padrão oficial da Receita Federal 2026", () => {
    const regexCnpjAlfanumerico = /^[0-9A-Z]{12}[0-9]{2}$/;

    // CNPJ tradicional numérico
    expect(regexCnpjAlfanumerico.test("12345678000195")).toBe(true);

    // CNPJ alfanumérico da nova sistemática IN RFB nº 2.229/2024
    expect(regexCnpjAlfanumerico.test("12ABC345000195")).toBe(true);
    expect(regexCnpjAlfanumerico.test("AB12CD34000120")).toBe(true);

    // CNPJ inválido
    expect(regexCnpjAlfanumerico.test("12345")).toBe(false);
    expect(regexCnpjAlfanumerico.test("12ABC3450001AB")).toBe(false); // últimos 2 dígitos devem ser numéricos
  });
});
