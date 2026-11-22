import { ServicoConectoresCorban } from "../packages/mod-credito/src/conectores-oficiais-corban.ts";
import { CATALOGO_INTEGRACOES } from "../packages/mod-integracoes/src/index.ts";

interface ItemIntegracaoGeral {
  id: string;
  nome: string;
  modulo: string;
  categoria: string;
  tipo: "OFICIAL" | "NAO_OFICIAL";
  status: "ATIVA" | "PENDENTE_CONFIGURACAO" | "HOMOLOGADA_AGUARDANDO_CONTRATO" | "INATIVA";
  detalhes: string;
  via: string;
}

const todas: ItemIntegracaoGeral[] = [];

// 1. Barramento Oficial Corban (16 integrações)
const corban = ServicoConectoresCorban.obterStatusConexoes();
for (const c of corban) {
  todas.push({
    id: c.codigo,
    nome: c.nome,
    modulo: "mod-credito (Correspondente Imobiliário)",
    categoria: "Crédito, Garantias & Compliance",
    tipo: "OFICIAL",
    status: c.status === "ONLINE" || c.status === "HOMOLOGADO" ? "ATIVA" : "INATIVA",
    detalhes: `${c.orgaoOuInstituicao} - ${c.descricao}`,
    via: `${c.tipoIntegracao} (${c.autenticacao})`,
  });
}

// 2. Catálogo mod-integracoes (41 integrações)
for (const item of CATALOGO_INTEGRACOES) {
  // Evitar duplicidade caso já esteja no Corban
  const jaExiste = todas.some((t) => t.id.toLowerCase() === item.id.toLowerCase());

  const isNaoOficial =
    item.via.toLowerCase().includes("git") ||
    item.via.toLowerCase().includes("biblioteca") ||
    item.via.toLowerCase().includes("comunitár") ||
    item.via.toLowerCase().includes("sdk comunitário") ||
    item.id === "ia" ||
    item.id === "qdrant" ||
    item.id === "dedupe" ||
    item.id === "docling" ||
    item.id === "pgvector" ||
    item.id === "pg-boss" ||
    item.id === "geo-ui" ||
    item.id === "meta-cloud-api-sdk" ||
    item.id === "openfeature" ||
    item.id === "promptfoo" ||
    item.id === "pg-logical-replication";

  let status: ItemIntegracaoGeral["status"] = "ATIVA";
  if (item.pendencias.length > 0) {
    if (
      item.pendencias.some(
        (p) =>
          p.toLowerCase().includes("contrat") ||
          p.toLowerCase().includes("homolog") ||
          p.toLowerCase().includes("certificado") ||
          p.toLowerCase().includes("solicitar"),
      )
    ) {
      status = "HOMOLOGADA_AGUARDANDO_CONTRATO";
    } else {
      status = "PENDENTE_CONFIGURACAO";
    }
  }

  todas.push({
    id: item.id,
    nome: item.nome,
    modulo: "mod-integracoes (Governança & Ecossistema)",
    categoria: item.categoria,
    tipo: isNaoOficial ? "NAO_OFICIAL" : "OFICIAL",
    status: status,
    detalhes: item.detalhe + (item.pendencias.length ? ` [Pendências: ${item.pendencias.join("; ")}]` : ""),
    via: item.via,
  });
}

// 3. Canais de Comunicação (mod-canais)
todas.push({
  id: "waha-servidor-kytto",
  nome: "Servidor Kytto / Waha WhatsApp Web",
  modulo: "mod-canais (Atendimento & Mensageria)",
  categoria: "Atendimento & WhatsApp",
  tipo: "NAO_OFICIAL", // Web/Baileys/Chromium
  status: "ATIVA",
  detalhes:
    "Instância autônoma no Cloud Run com pairing code / QR code para atendimento imediato sem verificação Meta Business",
  via: "REST API Waha Core / Chromium Session",
});

todas.push({
  id: "meta-whatsapp-cloud-oficial",
  nome: "Meta WhatsApp Cloud API Oficial",
  modulo: "mod-canais (Atendimento & Mensageria)",
  categoria: "Atendimento & WhatsApp",
  tipo: "OFICIAL",
  status: "HOMOLOGADA_AGUARDANDO_CONTRATO",
  detalhes: "Graph API v21 da Meta com templates aprovados, exige WABA (WhatsApp Business Account) e token de produção",
  via: "REST API Graph v21 + Webhooks",
});

// 4. Módulo Fiscal Adicional (mod-fiscal)
todas.push({
  id: "focus-nfe-api",
  nome: "Focus NFe API Oficial",
  modulo: "mod-fiscal (Fiscal & Faturamento)",
  categoria: "Emissão de Notas Fiscais",
  tipo: "OFICIAL",
  status: "HOMOLOGADA_AGUARDANDO_CONTRATO",
  detalhes: "Gateway oficial credenciado para emissão de NF-e, NFC-e e NFS-e com guarda de XML e envio automático",
  via: "REST API Focus NFe",
});

todas.push({
  id: "resend-email-api",
  nome: "Resend Email Transacional API Oficial",
  modulo: "mod-fiscal (Fiscal & Notificações)",
  categoria: "Comunicação Transacional",
  tipo: "OFICIAL",
  status: "HOMOLOGADA_AGUARDANDO_CONTRATO",
  detalhes: "Envio de DANFE em PDF e XML para tomadores e compradores de imóveis via SMTP/REST Resend",
  via: "REST API Resend",
});

// 5. Coletas de Mercado Regionais (mod-leiloes / coletas)
const fontesMercado = [
  {
    id: "coleta-olx-tga",
    nome: "Radar OLX Tangará da Serra",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Scraper / Leitura Pública de Anúncios",
  },
  {
    id: "coleta-vivareal-tga",
    nome: "Radar Viva Real Tangará da Serra",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Scraper / Leitura Pública de Anúncios",
  },
  {
    id: "coleta-zap-tga",
    nome: "Radar ZAP Imóveis Tangará da Serra",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Scraper / Leitura Pública de Anúncios",
  },
  {
    id: "coleta-imovelweb-tga",
    nome: "Radar Imovelweb Tangará da Serra",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Scraper / Leitura Pública de Anúncios",
  },
  {
    id: "coleta-chavesnamao-tga",
    nome: "Radar Chaves na Mão Tangará da Serra",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Scraper / Leitura Pública de Anúncios",
  },
  {
    id: "acervo-bem-mais",
    nome: "Acervo Imobiliária Bem Mais TGA",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Feed JSON Local / Amostragem de Mercado",
  },
  {
    id: "acervo-habita-bem",
    nome: "Acervo Habita Bem Imóveis TGA",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Feed JSON Local / Amostragem de Mercado",
  },
  {
    id: "acervo-moradda",
    nome: "Acervo Moradda Imóveis TGA",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Feed JSON Local / Amostragem de Mercado",
  },
  {
    id: "acervo-potencial",
    nome: "Acervo Potencial Imóveis TGA",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Feed JSON Local / Amostragem de Mercado",
  },
  {
    id: "acervo-remax",
    nome: "Acervo RE/MAX Tangará da Serra",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Feed JSON Local / Amostragem de Mercado",
  },
  {
    id: "acervo-versare",
    nome: "Acervo Versare Imóveis TGA",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Feed JSON Local / Amostragem de Mercado",
  },
  {
    id: "acervo-vilar",
    nome: "Acervo Vilar Imóveis TGA",
    tipo: "NAO_OFICIAL" as const,
    status: "ATIVA" as const,
    via: "Feed JSON Local / Amostragem de Mercado",
  },
];

for (const fm of fontesMercado) {
  todas.push({
    id: fm.id,
    nome: fm.nome,
    modulo: "mod-leiloes / mod-integracoes (Radar de Mercado TGA)",
    categoria: "Inteligência de Mercado Imobiliário",
    tipo: fm.tipo,
    status: fm.status,
    detalhes: "Monitoramento de preços do m², novas ofertas e anúncios concorrentes em Tangará da Serra",
    via: fm.via,
  });
}

// 6. Sincronização entre Sistemas do Grupo (Nossa Gente, Ultra, Barbearia Dino)
todas.push({
  id: "sincronizacao-sistemas-grupo",
  nome: "Barramento de Eventos Internos do Grupo (Nossa Gente, Ultra, Barbearia Dino)",
  modulo: "mod-integracoes / mod-dados",
  categoria: "Sincronização Interna de Sistemas",
  tipo: "OFICIAL", // Arquitetura oficial interna homologada pela organização
  status: "ATIVA",
  detalhes: "Sincronização assíncrona orientada a eventos internos conforme diretriz de governança do grupo",
  via: "Barramento de Eventos Internos / PostgreSQL Transacional",
});

console.log(`\n================================================================================`);
console.log(`TOTAL GERAL DE INTEGRAÇÕES IDENTIFICADAS NO SISTEMA: ${todas.length}`);
console.log(`================================================================================\n`);

const oficiais = todas.filter((t) => t.tipo === "OFICIAL");
const naoOficiais = todas.filter((t) => t.tipo === "NAO_OFICIAL");

const ativas = todas.filter((t) => t.status === "ATIVA");
const homologadasAguardando = todas.filter((t) => t.status === "HOMOLOGADA_AGUARDANDO_CONTRATO");
const pendentesConfig = todas.filter((t) => t.status === "PENDENTE_CONFIGURACAO");
const inativas = todas.filter((t) => t.status === "INATIVA");

console.log("--- RESUMO QUANTITATIVO POR TIPO (OFICIAL VS NÃO OFICIAL) ---");
console.log(`Total Oficiais: ${oficiais.length}`);
console.log(`Total Não Oficiais (comunitárias, scrapers, bibliotecas, mocks): ${naoOficiais.length}`);

console.log("\n--- RESUMO QUANTITATIVO POR STATUS OPERACIONAL ---");
console.log(`Total ATIVAS (operacionais em PRD): ${ativas.length}`);
console.log(`Total HOMOLOGADAS / AGUARDANDO CONTRATO OU CERTIFICADO DE CLIENTE: ${homologadasAguardando.length}`);
console.log(`Total PENDENTES DE CONFIGURAÇÃO / PROVISIONAMENTO: ${pendentesConfig.length}`);
console.log(`Total INATIVAS / DESABILITADAS: ${inativas.length}`);

console.log("\n--- CRUZAMENTO: TIPO VS STATUS ---");
console.log(`Oficiais ATIVAS: ${oficiais.filter((t) => t.status === "ATIVA").length}`);
console.log(
  `Oficiais Homologadas / Aguardando Contrato ou Chave Privada: ${oficiais.filter((t) => t.status === "HOMOLOGADA_AGUARDANDO_CONTRATO").length}`,
);
console.log(`Oficiais Pendentes Configuração: ${oficiais.filter((t) => t.status === "PENDENTE_CONFIGURACAO").length}`);
console.log(`Não Oficiais ATIVAS: ${naoOficiais.filter((t) => t.status === "ATIVA").length}`);
console.log(
  `Não Oficiais Pendentes de Infraestrutura / Provisionamento: ${naoOficiais.filter((t) => t.status === "PENDENTE_CONFIGURACAO" || t.status === "HOMOLOGADA_AGUARDANDO_CONTRATO").length}`,
);
