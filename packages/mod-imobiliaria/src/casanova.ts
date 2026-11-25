import type { SiteImobiliaria } from "./tipos.ts";

/** Ids fixos da demonstração (em produção vêm do cadastro de empresas do mod-core). */
export const DEMO_TENANT = "00000000-0000-4000-8000-000000000001";
export const DEMO_EMPRESA_CASA_NOVA = "00000000-0000-4000-8000-0000000000c1";

/**
 * Configuração do site da Casa Nova Imóveis (Tangará da Serra - MT).
 * Marca e contatos conferidos no site atual em 21/10/2026.
 */
export function siteCasaNova(urlPublica = "http://localhost:5173"): SiteImobiliaria {
  return {
    chave: "casanova",
    hosts: ["casanovaimoveistga.com.br", "casanova.kytto.com.br", "nossacasa.kytto.com.br", "localhost", "127.0.0.1"],
    tenantId: DEMO_TENANT,
    empresaId: DEMO_EMPRESA_CASA_NOVA,
    marca: {
      nome: "Casa Nova Imóveis",
      nomeCurto: "Casa Nova",
      creci: "CRECI J 6949",
      slogan: "Venda e locação de imóveis em Tangará da Serra",
      logoUrl: "/marcas/casanova/logo.png",
      logoClaroUrl: "/marcas/casanova/logo-branco.png",
      cores: {
        primaria: "#0080A9",
        primariaEscura: "#005F7E",
        grafite: "#374850",
        fundo: "#F4F7F8",
        destaque: "#F2A93B",
      },
    },
    contatos: {
      telefoneFixo: "+5565900000001",
      whatsappVendas: "+5565900000001",
      whatsappLocacao: "+5565900000001",
      whatsappPlantao: "+5565900000001",
      email: "contato@casanovaimoveistga.com.br",
      endereco: "R. Antônio Hortolani, 663-W, Sala 01, Centro",
      cidade: "Tangará da Serra",
      uf: "MT",
      mapaUrl: "https://goo.gl/maps/7FuRcAA85R5CzkG48",
      instagram: "https://www.instagram.com/casanovaimoveistga",
      facebook: "https://facebook.com/casanovaimoveistga",
      horario: "Segunda a sexta, 8h às 18h · Sábado, 8h às 12h",
    },
    financiamento: { taxaReferenciaAnual: 11.5, prazoMaximoMeses: 420, entradaMinimaPct: 20 },
    institucional: {
      quemSomos:
        "A Casa Nova Imóveis atende Tangará da Serra com venda e locação de casas, apartamentos, terrenos, salas comerciais e áreas rurais. Cuidamos de toda a negociação: avaliação, anúncio, visitas, documentação e financiamento.",
      diferenciais: [
        "Atendimento no WhatsApp todos os dias",
        "Correspondente bancário para o seu financiamento",
        "Avaliação gratuita para quem quer vender ou alugar",
        "Contratos e vistorias com fotos, tudo digital",
      ],
    },
    tokenFeed: "demo-feed",
    urlPublica,
  };
}
