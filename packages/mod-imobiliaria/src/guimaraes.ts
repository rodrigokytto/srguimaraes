import type { SiteImobiliaria } from "./tipos.ts";

/** Ids fixos da Guimarães Construtora & Engenharia */
export const DEMO_TENANT_GUIMARAES = "00000000-0000-4000-8000-000000000001";
export const DEMO_EMPRESA_GUIMARAES = "00000000-0000-4000-8000-0000000000g1";

/**
 * Configuração oficial da Guimarães Construtora & Engenharia.
 * Identidade visual com paleta Terracota Meandro (#E0531A), Azul Noturno (#0B192C) e Ouro Champagne (#C5A059).
 */
export function siteGuimaraesConstrutora(urlPublica = "http://localhost:5173"): SiteImobiliaria {
  return {
    chave: "guimaraes",
    hosts: ["guimaraesconstrutora.com.br", "srguimaraes.com.br", "guimaraes.kytto.com.br", "localhost", "127.0.0.1"],
    tenantId: DEMO_TENANT_GUIMARAES,
    empresaId: DEMO_EMPRESA_GUIMARAES,
    marca: {
      nome: "Guimarães Construtora",
      nomeCurto: "Guimarães",
      creci: "CREA-MT / CAU",
      slogan: "Solidez que constrói. Confiança que realiza.",
      logoUrl: "/marcas/guimaraes/logo.svg",
      logoClaroUrl: "/marcas/guimaraes/logo-branco.svg",
      cores: {
        primaria: "#E0531A", // Laranja Meandro Oficial
        primariaEscura: "#0B192C", // Azul Noturno
        grafite: "#1E293B", // Grafite Titânio
        fundo: "#F8FAFC", // Concreto Claro
        destaque: "#C5A059", // Ouro Champagne
      },
    },
    contatos: {
      telefoneFixo: "+556533251310",
      whatsappVendas: "+5565999025800",
      whatsappLocacao: "",
      whatsappPlantao: "+5565999025800",
      email: "contato@srguimaraes.com.br",
      endereco: "Avenida Brasil, Centro Empresarial",
      cidade: "Tangará da Serra",
      uf: "MT",
      mapaUrl: null,
      instagram: "https://www.instagram.com/guimaraesconstrutora",
      facebook: null,
      horario: "Segunda a sexta, 7h30 às 18h · Sábado, 8h às 12h",
    },
    financiamento: { taxaReferenciaAnual: 10.5, prazoMaximoMeses: 420, entradaMinimaPct: 15 },
    institucional: {
      quemSomos:
        "A Guimarães Construtora atua com excelência em construção civil, obras de engenharia e compra e venda de imóveis em Tangará da Serra e região. Da concepção do projeto à entrega das chaves, entregamos solidez técnica, acabamento superior e total segurança para o seu patrimônio.",
      diferenciais: [
        "Construção civil e engenharia de precisão com acompanhamento de obras em tempo real",
        "Compra e venda exclusiva de imóveis, terrenos e loteamentos com segurança jurídica total",
        "Consultoria técnica especializada do projeto arquitetônico à entrega das chaves",
        "Solidez estrutural comprovada e conformidade técnica rigorosa com CREA-MT e CAU",
      ],
    },
    tokenFeed: "demo-feed-guimaraes",
    urlPublica,
  };
}
