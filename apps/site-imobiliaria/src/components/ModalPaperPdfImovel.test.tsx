import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ImovelAdmin } from "../lib/api";
import { ModalPaperPdfImovel } from "./ModalPaperPdfImovel";

describe("ModalPaperPdfImovel - Paper Executivo em PDF e WhatsApp", () => {
  const imovelMock = {
    id: "imob-001",
    codigo: "CC9001",
    titulo: "Casa contemporânea com piscina no Reserva do Ipê",
    tipo: "casa",
    status: "publicado",
    slug: "casa-contemporanea-com-piscina-no-reserva-do-ipe-cc9001",
    bairro: "Jardim dos Ipês",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 2450000,
    precoAluguel: undefined,
    valorCondominio: 450,
    iptuAnual: 1800,
    areaConstruida: 240,
    areaTerreno: 450,
    quartos: 3,
    suites: 1,
    banheiros: 3,
    vagas: 2,
    caracteristicas: ["Piscina privativa", "Espaço gourmet", "Churrasqueira", "Móveis planejados"],
    descricao:
      "Excelente residência térrea de alto padrão no condomínio Reserva do Ipê, com acabamento impecável, pé-direito duplo e área de lazer integrada.",
    fotos: [
      { url: "https://exemplo.com/foto1.jpg", ordem: 0, legenda: "Fachada principal" },
      { url: "https://exemplo.com/foto2.jpg", ordem: 1, legenda: "Living integrado" },
      { url: "https://exemplo.com/foto3.jpg", ordem: 2, legenda: "Piscina e lazer" },
    ],
    destaque: true,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
    finalidades: ["venda"],
    validacao: { ok: true, erros: [], avisos: [] },
  } as unknown as ImovelAdmin;

  it("renderiza os dados essenciais do imóvel na lâmina do paper", () => {
    const html = renderToStaticMarkup(<ModalPaperPdfImovel imovel={imovelMock} aoFechar={() => {}} />);

    // Título e código
    expect(html).toContain("Casa contemporânea com piscina no Reserva do Ipê");
    expect(html).toContain("REF: CC9001");
    expect(html).toContain("Jardim dos Ipês");
    expect(html).toContain("Tangará da Serra");

    // Preço e especificações
    expect(html).toContain("2.450.000");
    expect(html).toContain("3 quartos");
    expect(html).toContain("1 suíte");
    expect(html).toContain("3 banheiros");
    expect(html).toContain("2 vagas");
    expect(html).toContain("240 m²");
    expect(html).toContain("450 m²");

    // Diferenciais e comodidades
    expect(html).toContain("Piscina privativa");
    expect(html).toContain("Espaço gourmet");
    expect(html).toContain("Aceita Financiamento");
  });

  it("renderiza botões de ação para WhatsApp e geração de PDF", () => {
    const html = renderToStaticMarkup(<ModalPaperPdfImovel imovel={imovelMock} aoFechar={() => {}} />);

    // Botões executivos
    expect(html).toContain("Baixar PDF / Imprimir");
    expect(html).toContain("WhatsApp");
    expect(html).toContain("Copiar Texto");
  });

  it("inclui regras de impressão @media print no documento", () => {
    const html = renderToStaticMarkup(<ModalPaperPdfImovel imovel={imovelMock} aoFechar={() => {}} />);

    expect(html).toContain("@media print");
    expect(html).toContain(".paper-folha-a4");
    expect(html).toContain("size: A4 portrait");
  });
});
