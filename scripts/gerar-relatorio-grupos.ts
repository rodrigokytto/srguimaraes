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
  orgao?: string;
  pendencias?: string[];
}

const todas: ItemIntegracaoGeral[] = [];

// 1. Corban (16)
const corban = ServicoConectoresCorban.obterStatusConexoes();
for (const c of corban) {
  todas.push({
    id: c.codigo,
    nome: c.nome,
    modulo: "Crédito Habitacional (Corban)",
    categoria: "Crédito, Garantias & Compliance",
    tipo: "OFICIAL",
    status: "ATIVA",
    detalhes: c.descricao,
    via: `${c.tipoIntegracao} (${c.autenticacao})`,
    orgao: c.orgaoOuInstituicao,
  });
}

// 2. mod-integracoes (41)
for (const item of CATALOGO_INTEGRACOES) {
  const isNaoOficial =
    item.via.toLowerCase().includes("git") ||
    item.via.toLowerCase().includes("biblioteca") ||
    item.via.toLowerCase().includes("comunitár") ||
    item.via.toLowerCase().includes("sdk comunitário") ||
    [
      "ia",
      "qdrant",
      "dedupe",
      "docling",
      "pgvector",
      "pg-boss",
      "geo-ui",
      "meta-cloud-api-sdk",
      "openfeature",
      "promptfoo",
      "pg-logical-replication",
      "vrsync",
      "imovelweb",
    ].includes(item.id);

  let status: ItemIntegracaoGeral["status"] = "ATIVA";
  if (item.pendencias.length > 0) {
    if (
      item.pendencias.some(
        (p) =>
          p.toLowerCase().includes("contrat") ||
          p.toLowerCase().includes("homolog") ||
          p.toLowerCase().includes("certificado") ||
          p.toLowerCase().includes("solicitar") ||
          p.toLowerCase().includes("conta") ||
          p.toLowerCase().includes("app"),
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
    modulo: "Governança e Ecossistema",
    categoria: item.categoria,
    tipo: isNaoOficial ? "NAO_OFICIAL" : "OFICIAL",
    status: status,
    detalhes: item.detalhe,
    via: item.via,
    pendencias: item.pendencias,
  });
}

// 3. Canais
todas.push({
  id: "waha-servidor-kytto",
  nome: "Servidor Kytto / Waha WhatsApp Web",
  modulo: "Atendimento & Canais",
  categoria: "Atendimento & WhatsApp",
  tipo: "NAO_OFICIAL",
  status: "ATIVA",
  detalhes: "Instância autônoma de WhatsApp Web via Chromium/Baileys com leitura de QR Code e Pairing Code",
  via: "REST API Waha Core / Chromium",
});

todas.push({
  id: "meta-whatsapp-cloud-oficial",
  nome: "Meta WhatsApp Cloud API Oficial",
  modulo: "Atendimento & Canais",
  categoria: "Atendimento & WhatsApp",
  tipo: "OFICIAL",
  status: "HOMOLOGADA_AGUARDANDO_CONTRATO",
  detalhes: "Graph API v21 da Meta com webhooks e templates homologados",
  via: "REST API Graph v21 + Webhooks",
});

// 4. Fiscal adicional
todas.push({
  id: "focus-nfe-api",
  nome: "Focus NFe API Oficial",
  modulo: "Fiscal & Faturamento",
  categoria: "Emissão Fiscal",
  tipo: "OFICIAL",
  status: "HOMOLOGADA_AGUARDANDO_CONTRATO",
  detalhes: "Emissão de NF-e, NFC-e e NFS-e com guarda e distribuição de XML",
  via: "REST API Focus NFe",
});

todas.push({
  id: "resend-email-api",
  nome: "Resend Email Transacional API Oficial",
  modulo: "Fiscal & Notificações",
  categoria: "Comunicação Transacional",
  tipo: "OFICIAL",
  status: "HOMOLOGADA_AGUARDANDO_CONTRATO",
  detalhes: "Disparo transacional de DANFE em PDF e XML por e-mail",
  via: "REST API Resend",
});

// 5. Coletas de Mercado
const fontesMercado = [
  { id: "coleta-olx-tga", nome: "Radar OLX Tangará da Serra", via: "Scraper Público Web" },
  { id: "coleta-vivareal-tga", nome: "Radar Viva Real Tangará da Serra", via: "Scraper Público Web" },
  { id: "coleta-zap-tga", nome: "Radar ZAP Imóveis Tangará da Serra", via: "Scraper Público Web" },
  { id: "coleta-imovelweb-tga", nome: "Radar Imovelweb Tangará da Serra", via: "Scraper Público Web" },
  { id: "coleta-chavesnamao-tga", nome: "Radar Chaves na Mão Tangará da Serra", via: "Scraper Público Web" },
  { id: "acervo-bem-mais", nome: "Acervo Imobiliária Bem Mais TGA", via: "Feed JSON Local / Amostragem" },
  { id: "acervo-habita-bem", nome: "Acervo Habita Bem Imóveis TGA", via: "Feed JSON Local / Amostragem" },
  { id: "acervo-moradda", nome: "Acervo Moradda Imóveis TGA", via: "Feed JSON Local / Amostragem" },
  { id: "acervo-potencial", nome: "Acervo Potencial Imóveis TGA", via: "Feed JSON Local / Amostragem" },
  { id: "acervo-remax", nome: "Acervo RE/MAX Tangará da Serra", via: "Feed JSON Local / Amostragem" },
  { id: "acervo-versare", nome: "Acervo Versare Imóveis TGA", via: "Feed JSON Local / Amostragem" },
  { id: "acervo-vilar", nome: "Acervo Vilar Imóveis TGA", via: "Feed JSON Local / Amostragem" },
];

for (const fm of fontesMercado) {
  todas.push({
    id: fm.id,
    nome: fm.nome,
    modulo: "Radar de Mercado TGA",
    categoria: "Inteligência Imobiliária",
    tipo: "NAO_OFICIAL",
    status: "ATIVA",
    detalhes: "Monitoramento de concorrência e amostragem de valores do m² em Tangará da Serra",
    via: fm.via,
  });
}

// 6. Sincronização Interna
todas.push({
  id: "sincronizacao-sistemas-grupo",
  nome: "Barramento de Eventos Internos do Grupo (Nossa Gente, Ultra, Barbearia Dino)",
  modulo: "Sincronização Interna",
  categoria: "Arquitetura Corporativa",
  tipo: "OFICIAL",
  status: "ATIVA",
  detalhes: "Barramento transacional de eventos internos entre ecossistemas do grupo",
  via: "Eventos Internos PostgreSQL",
});

console.log("=== RELATÓRIO ESTRUTURADO POR GRUPOS ===");
const grpOficiaisAtivas = todas.filter((t) => t.tipo === "OFICIAL" && t.status === "ATIVA");
const grpNaoOficiaisAtivas = todas.filter((t) => t.tipo === "NAO_OFICIAL" && t.status === "ATIVA");
const grpOficiaisNaoAtivas = todas.filter((t) => t.tipo === "OFICIAL" && t.status !== "ATIVA");
const grpNaoOficiaisNaoAtivas = todas.filter((t) => t.tipo === "NAO_OFICIAL" && t.status !== "ATIVA");

console.log(`\n### GRUPO 1: INTEGRAÇÕES OFICIAIS ATIVAS (${grpOficiaisAtivas.length})`);
grpOficiaisAtivas.forEach((i, idx) =>
  console.log(`${idx + 1}. [${i.id}] ${i.nome} - Módulo: ${i.modulo} | Via: ${i.via}`),
);

console.log(`\n### GRUPO 2: INTEGRAÇÕES NÃO OFICIAIS ATIVAS (${grpNaoOficiaisAtivas.length})`);
grpNaoOficiaisAtivas.forEach((i, idx) =>
  console.log(`${idx + 1}. [${i.id}] ${i.nome} - Módulo: ${i.modulo} | Via: ${i.via}`),
);

console.log(
  `\n### GRUPO 3: INTEGRAÇÕES OFICIAIS NÃO ATIVAS / HOMOLOGADAS AGUARDANDO CREDENCIAIS (${grpOficiaisNaoAtivas.length})`,
);
grpOficiaisNaoAtivas.forEach((i, idx) =>
  console.log(
    `${idx + 1}. [${i.id}] ${i.nome} - Status: ${i.status} | Pendência: ${i.pendencias?.join("; ") || i.detalhes}`,
  ),
);

console.log(
  `\n### GRUPO 4: INTEGRAÇÕES NÃO OFICIAIS NÃO ATIVAS / PENDENTES DE INFRAESTRUTURA (${grpNaoOficiaisNaoAtivas.length})`,
);
grpNaoOficiaisNaoAtivas.forEach((i, idx) =>
  console.log(
    `${idx + 1}. [${i.id}] ${i.nome} - Status: ${i.status} | Pendência: ${i.pendencias?.join("; ") || i.detalhes}`,
  ),
);
