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
      slogan: "Construções, Engenharia e Arquitetura de Alto Padrão",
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
      whatsappLocacao: "+5565999871239",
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
        "A Guimarães Construtora é referência em engenharia civil, incorporação imobiliária e arquitetura de alto padrão, aliando solidez técnica, inovação e acabamentos de máxima excelência.",
      diferenciais: [
        "Engenharia de precisão com projetos executivos e estruturais de alto padrão",
        "Soluções completas: incorporação, construção e gestão de obras",
        "Atendimento exclusivo e consultoria técnica do projeto à entrega das chaves",
        "Garantia de solidez estrutural e conformidade rigorosa com normas técnicas",
      ],
    },
    tokenFeed: "demo-feed-guimaraes",
    urlPublica,
  };
}
