import type { SiteImobiliaria } from "./tipos.ts";

/** Ids fixos da demonstração (em produção vêm do cadastro de empresas do mod-core). */
export const DEMO_TENANT_GUIMARAES = "00000000-0000-4000-8000-000000000001";
export const DEMO_EMPRESA_GUIMARAES = "00000000-0000-4000-8000-0000000000c1";

/**
 * Configuração do site da Guimarães Construtora & Engenharia (Tangará da Serra - MT).
 * Slogan: "Solidez que constrói. Confiança que realiza."
 */
export function siteGuimaraes(urlPublica = "http://localhost:5173"): SiteImobiliaria {
  return {
    chave: "guimaraes",
    hosts: [
      "guimaraes.kytto.com.br",
      "srguimaraes.kytto.com.br",
      "construtora.kytto.com.br",
      "nossaguimaraes.kytto.com.br",
      "localhost",
      "127.0.0.1",
    ],
    tenantId: DEMO_TENANT,
    empresaId: DEMO_EMPRESA_GUIMARAES,
    marca: {
      nome: "Guimarães Construtora",
      nomeCurto: "Guimarães",
      creci: "CREA-MT 2026.1102 / CRECI-MT J 8940",
      slogan: "Solidez que constrói. Confiança que realiza.",
      logoUrl: "/marcas/guimaraes/logo-oficial-guimaraes.svg",
      logoClaroUrl: "/marcas/guimaraes/logo-oficial-guimaraes.svg",
      cores: {
        primaria: "#E0531A",
        primariaEscura: "#0B192C",
        grafite: "#1E293B",
        fundo: "#F8FAFC",
        destaque: "#C5A059",
      },
    },
    contatos: {
      telefoneFixo: "+556533251310",
      whatsappVendas: "+5565999814422",
      whatsappLocacao: "+5565999814422",
      whatsappPlantao: "+5565999814422",
      email: "contato@guimaraesconstrutora.com.br",
      endereco: "R. Antônio Hortolani, 663-W, Sala 01, Centro",
      cidade: "Tangará da Serra",
      uf: "MT",
      mapaUrl: "https://goo.gl/maps/7FuRcAA85R5CzkG48",
      instagram: "https://www.instagram.com/guimaraesconstrutoramt",
      facebook: "https://facebook.com/guimaraesconstrutoramt",
      horario: "Segunda a sexta, 7h30 às 18h · Sábado, 8h às 12h",
    },
    financiamento: { taxaReferenciaAnual: 10.5, prazoMaximoMeses: 420, entradaMinimaPct: 20 },
    institucional: {
      quemSomos:
        "A Guimarães Construtora atua com excelência em engenharia civil, construção residencial de alto padrão, galpões corporativos e compra e venda de imóveis em Tangará da Serra e Mato Grosso. Alinhando precisão técnica, cumprimento rigoroso de prazos e total transparência orçamentária com referências SINAPI-MT e CUB-MT.",
      diferenciais: [
        "Obras executadas com rigoroso cronograma físico-financeiro",
        "Orçamentação técnica de precisão integrada ao SINAPI-MT e CUB",
        "Engenharia de alto padrão, estabilidade e garantia legal quinquenal",
        "Transparência total de suprimentos, medições e homologação de materiais",
      ],
    },
    tokenFeed: "demo-feed",
    urlPublica,
  };
}
export const DEMO_TENANT = DEMO_TENANT_GUIMARAES;
