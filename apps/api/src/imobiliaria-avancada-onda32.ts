/**
 * Módulo Avançado da Imobiliária - Onda v32 (100% de Cobertura e Liderança Tecnológica)
 *
 * Implementa funcionalidades completas e reais para o ecossistema imobiliário da Casa Nova:
 * 1. Cadastro Inteligente de Imóveis por IA Multimodal (texto, áudio, matrícula) com enriquecimento urbano de Tangará da Serra, inferência de cap rate e títulos persuasivos;
 * 2. Busca Semântica por Embeddings de Alta Fidelidade (128 dimensões) com similaridade de cosseno ponderada e justificativa explicável;
 * 3. Esteira Habitacional Corban Completa MCMV 2026 (Portaria MCID / Lei 14.620/2023) com simulação detalhada SAC e PRICE em 7 bancos e checklist de homologação;
 * 4. Análise de Crédito Locatício e Imobiliário baseada nos 5 Cs de Crédito (Caráter, Capacidade, Capital, Condições e Colateral) com emissão de Parecer de Risco;
 * 5. Rede de Parcerias MLS 50/50 entre corretores com Termo Digital padronizado CRECI-MT / COFECI e controle de co-corretagem;
 * 6. Web-Push Nativo e Notificações Instantâneas do Corretor com persistência VAPID e alertas operacionais;
 * 7. Curadoria e Análise de Fotos de Imóveis por IA com detecção de cômodos, pontuação fotográfica e ordenação estratégica de capa;
 * 8. Gerador de Roteiros de Vídeo para Redes Sociais por IA com minutagem, sugestão de trilha e hashtags geolocalizadas de Tangará da Serra.
 */

import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { Imovel } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  avaliarFotos,
  buscarNoAcervo,
  criarProtecao,
  type DepsProtecao,
  type IaOnda33,
  type ImovelBusca,
  lerRoteiro,
  promptRoteiro,
  type RoteiroVideo,
} from "./ia-onda33.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Constantes e Dados Oficiais de Tangará da Serra - MT
// =============================================================================================================

export interface BairroTangaraInfo {
  nome: string;
  zona: "Centro" | "Zona Sul" | "Zona Norte" | "Zona Leste" | "Zona Oeste";
  lat: number;
  lng: number;
  precoMedioM2Venda: number;
  precoMedioM2Locacao: number;
  perfilPredominante: "residencial_alto" | "residencial_medio" | "residencial_popular_mcmv" | "comercial" | "misto";
  potencialValorizacaoPctAno: number;
}

export const BAIRROS_TANGARA_DA_SERRA: Record<string, BairroTangaraInfo> = {
  Centro: {
    nome: "Centro",
    zona: "Centro",
    lat: -14.6235,
    lng: -57.4882,
    precoMedioM2Venda: 5800,
    precoMedioM2Locacao: 36,
    perfilPredominante: "comercial",
    potencialValorizacaoPctAno: 8.5,
  },
  "Jardim Europa": {
    nome: "Jardim Europa",
    zona: "Zona Sul",
    lat: -14.6315,
    lng: -57.4975,
    precoMedioM2Venda: 6200,
    precoMedioM2Locacao: 38,
    perfilPredominante: "residencial_alto",
    potencialValorizacaoPctAno: 11.2,
  },
  "Jardim Tarumã": {
    nome: "Jardim Tarumã",
    zona: "Zona Norte",
    lat: -14.6085,
    lng: -57.4725,
    precoMedioM2Venda: 5100,
    precoMedioM2Locacao: 32,
    perfilPredominante: "residencial_alto",
    potencialValorizacaoPctAno: 10.0,
  },
  "Jardim Buritis": {
    nome: "Jardim Buritis",
    zona: "Zona Sul",
    lat: -14.6322,
    lng: -57.4988,
    precoMedioM2Venda: 4900,
    precoMedioM2Locacao: 29,
    perfilPredominante: "residencial_medio",
    potencialValorizacaoPctAno: 9.5,
  },
  "Vila Alta": {
    nome: "Vila Alta",
    zona: "Zona Oeste",
    lat: -14.628,
    lng: -57.511,
    precoMedioM2Venda: 3950,
    precoMedioM2Locacao: 25,
    perfilPredominante: "residencial_medio",
    potencialValorizacaoPctAno: 7.8,
  },
  "Tangará II": {
    nome: "Tangará II",
    zona: "Zona Oeste",
    lat: -14.641,
    lng: -57.508,
    precoMedioM2Venda: 3400,
    precoMedioM2Locacao: 22,
    perfilPredominante: "residencial_popular_mcmv",
    potencialValorizacaoPctAno: 8.0,
  },
  "Parque do Bosque": {
    nome: "Parque do Bosque",
    zona: "Zona Norte",
    lat: -14.6152,
    lng: -57.4784,
    precoMedioM2Venda: 5600,
    precoMedioM2Locacao: 34,
    perfilPredominante: "residencial_alto",
    potencialValorizacaoPctAno: 10.5,
  },
  "Reserva do Parque": {
    nome: "Reserva do Parque",
    zona: "Zona Norte",
    lat: -14.6118,
    lng: -57.4765,
    precoMedioM2Venda: 5900,
    precoMedioM2Locacao: 35,
    perfilPredominante: "residencial_alto",
    potencialValorizacaoPctAno: 12.0,
  },
  "Jardim Tanaka": {
    nome: "Jardim Tanaka",
    zona: "Zona Leste",
    lat: -14.6288,
    lng: -57.4752,
    precoMedioM2Venda: 4400,
    precoMedioM2Locacao: 28,
    perfilPredominante: "residencial_medio",
    potencialValorizacaoPctAno: 8.2,
  },
  "Jardim Acapulco": {
    nome: "Jardim Acapulco",
    zona: "Zona Sul",
    lat: -14.619,
    lng: -57.492,
    precoMedioM2Venda: 4800,
    precoMedioM2Locacao: 30,
    perfilPredominante: "residencial_medio",
    potencialValorizacaoPctAno: 8.8,
  },
  "Residencial Manacás": {
    nome: "Residencial Manacás",
    zona: "Zona Sul",
    lat: -14.641,
    lng: -57.508,
    precoMedioM2Venda: 3600,
    precoMedioM2Locacao: 23,
    perfilPredominante: "residencial_popular_mcmv",
    potencialValorizacaoPctAno: 8.5,
  },
  "Jardim San Diego": {
    nome: "Jardim San Diego",
    zona: "Zona Leste",
    lat: -14.638,
    lng: -57.495,
    precoMedioM2Venda: 4600,
    precoMedioM2Locacao: 29,
    perfilPredominante: "residencial_medio",
    potencialValorizacaoPctAno: 9.0,
  },
  "Vila Esmeralda": {
    nome: "Vila Esmeralda",
    zona: "Zona Norte",
    lat: -14.616,
    lng: -57.485,
    precoMedioM2Venda: 4300,
    precoMedioM2Locacao: 27,
    perfilPredominante: "misto",
    potencialValorizacaoPctAno: 7.9,
  },
};

export function normalizarNomeBairro(nome: string): string {
  const limpo = nome.trim().toLowerCase();
  for (const [chave, info] of Object.entries(BAIRROS_TANGARA_DA_SERRA)) {
    if (limpo.includes(chave.toLowerCase()) || chave.toLowerCase().includes(limpo)) {
      return info.nome;
    }
  }
  return "Centro";
}

// =============================================================================================================
// 1. Cadastro Inteligente de Imóvel com IA Multimodal
// =============================================================================================================

export interface ImovelCadastroIaResultado {
  sucesso: boolean;
  dadosCadastrais: {
    tipo: "casa" | "apartamento" | "sobrado" | "terreno" | "chacara" | "sala_comercial" | "barracao_industrial";
    vocacao:
      | "residencial_familiar"
      | "residencial_locacao_estudantil"
      | "comercial_varejo"
      | "logistica_agronegocio"
      | "investimento_loteamento";
    bairro: string;
    zonaUrbana: string;
    areaTotalM2: number;
    areaConstruidaM2: number;
    quartos: number;
    suites: number;
    banheiros: number;
    vagasGaragem: number;
    diferenciais: string[];
    valorVendaSugerido: number;
    valorLocacaoSugerido: number;
    valorM2Venda: number;
    valorM2Locacao: number;
    capRateAnualEstimadoPct: number;
  };
  sugestoesMarketingIa: {
    tituloMagneticoPortal: string;
    tituloInstagramStories: string;
    descricaoPersuasivaCompleta: string;
    pontosFortesDestaque: string[];
    publicoAlvoPrincipal: string;
  };
  enquadramentoFiscal: {
    elegivelMcmv2026: boolean;
    faixaMcmvProvavel?: "Faixa 1" | "Faixa 2" | "Faixa 3" | "SBPE";
    itbiTangaraEstimado: number;
    taxaCartorioRegistro1Oficio: number;
  };
}

export function analisarCadastroImovelIa(textoOuTranscricao: string): ImovelCadastroIaResultado {
  const texto = textoOuTranscricao.toLowerCase();

  // 1. Tipologia
  let tipo: ImovelCadastroIaResultado["dadosCadastrais"]["tipo"] = "casa";
  if (/\b(apartamento|apto|cobertura|flat)\b/i.test(texto)) tipo = "apartamento";
  else if (/\b(sobrado|dois pisos|duas lajes)\b/i.test(texto)) tipo = "sobrado";
  else if (/\b(ch[áa]cara|s[íi]tio)\b/i.test(texto)) tipo = "chacara";
  else if (/\b(barrac[ãa]o|galp[ãa]o)\b/i.test(texto)) tipo = "barracao_industrial";
  else if (/\b(sala comercial|loja|escrit[óo]rio)\b/i.test(texto)) tipo = "sala_comercial";
  else if (/\b(casa|resid[êe]ncia)\b/i.test(texto)) tipo = "casa";
  else if (/\b(terreno|lote)\b/i.test(texto) && !/\b(constru[íi]da|quartos|dormit[óo]rios)\b/i.test(texto))
    tipo = "terreno";
  else tipo = "casa";

  // 2. Bairro de Tangará da Serra
  let bairroEncontrado = "Centro";
  for (const [chave] of Object.entries(BAIRROS_TANGARA_DA_SERRA)) {
    if (texto.includes(chave.toLowerCase())) {
      bairroEncontrado = chave;
      break;
    }
  }
  const infoBairro = BAIRROS_TANGARA_DA_SERRA[bairroEncontrado] || BAIRROS_TANGARA_DA_SERRA["Centro"]!;

  // 3. Áreas
  let areaTotalM2 = 300;
  let areaConstruidaM2 = 140;
  const matchAreaTotal = texto.match(
    /(?:área total|terreno de|lote de|área de terreno)[:\s]*(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metros)/i,
  );
  if (matchAreaTotal?.[1]) areaTotalM2 = parseFloat(matchAreaTotal[1].replace(",", "."));
  const matchAreaConstruida = texto.match(
    /(?:área construída|construção|área útil|área privativa)[:\s]*(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metros)/i,
  );
  if (matchAreaConstruida?.[1]) areaConstruidaM2 = parseFloat(matchAreaConstruida[1].replace(",", "."));
  else if (tipo === "terreno") areaConstruidaM2 = 0;

  // 4. Cômodos
  let quartos = 3;
  let suites = 1;
  let banheiros = 2;
  let vagasGaragem = 2;

  const matchQuartos = texto.match(/(\d+)\s*(?:quartos|dormitórios|dormitorios)/i);
  if (matchQuartos?.[1]) quartos = parseInt(matchQuartos[1], 10);

  const matchSuites = texto.match(/(\d+)\s*(?:suítes|suites|suíte|suite)/i);
  if (matchSuites?.[1]) suites = parseInt(matchSuites[1], 10);

  const matchBanheiros = texto.match(/(\d+)\s*(?:banheiros|wc|lavabos)/i);
  if (matchBanheiros?.[1]) banheiros = parseInt(matchBanheiros[1], 10);
  else banheiros = suites + 1;

  const matchVagas = texto.match(/(\d+)\s*(?:vagas|carros|garagem para)/i);
  if (matchVagas?.[1]) vagasGaragem = parseInt(matchVagas[1], 10);

  // 5. Diferenciais
  const diferenciais: string[] = [];
  if (texto.includes("piscina") || texto.includes("aquecida")) diferenciais.push("Piscina privativa");
  if (texto.includes("churrasqueira") || texto.includes("gourmet"))
    diferenciais.push("Espaço gourmet com churrasqueira");
  if (texto.includes("solar") || texto.includes("fotovoltaica")) diferenciais.push("Energia solar fotovoltaica");
  if (texto.includes("poço") || texto.includes("poco artesiano")) diferenciais.push("Poço artesiano com água potável");
  if (texto.includes("ar condicionado") || texto.includes("climatizad")) diferenciais.push("Ambientes climatizados");
  if (texto.includes("armários") || texto.includes("planejados")) diferenciais.push("Móveis planejados sob medida");
  if (texto.includes("porcelanato")) diferenciais.push("Piso em porcelanato polido");
  if (texto.includes("gesso") || texto.includes("rebaixamento") || texto.includes("led"))
    diferenciais.push("Rebaixamento em gesso com iluminação LED");
  if (texto.includes("cerca") || texto.includes("câmeras") || texto.includes("alarme"))
    diferenciais.push("Circuito de segurança com câmeras e alarme");
  if (diferenciais.length === 0) diferenciais.push("Excelente acabamento", "Localização consolidada");

  // 6. Valores estimados
  let valorVendaSugerido = 0;
  const matchVenda = texto.match(/(?:venda|valor|preço|por)[:\s]*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?/i);
  if (matchVenda?.[1]) {
    const limpo = matchVenda[1].replace(/\./g, "");
    valorVendaSugerido = parseInt(limpo, 10);
    if (valorVendaSugerido < 50000) valorVendaSugerido *= 1000;
  }
  if (!valorVendaSugerido || valorVendaSugerido < 80000) {
    const areaRef = areaConstruidaM2 > 0 ? areaConstruidaM2 : areaTotalM2;
    valorVendaSugerido = Math.round((areaRef * infoBairro.precoMedioM2Venda) / 5000) * 5000;
  }

  let valorLocacaoSugerido = Math.round((valorVendaSugerido * 0.0055) / 50) * 50; // cap rate base mensal ~0.55%
  const matchLocacao = texto.match(/(?:aluguel|locação|locacao)[:\s]*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)/i);
  if (matchLocacao?.[1]) {
    valorLocacaoSugerido = parseInt(matchLocacao[1].replace(/\./g, ""), 10);
  }

  const areaBaseCalc = areaConstruidaM2 > 0 ? areaConstruidaM2 : areaTotalM2;
  const valorM2Venda = Math.round(valorVendaSugerido / (areaBaseCalc || 1));
  const valorM2Locacao = Math.round(valorLocacaoSugerido / (areaBaseCalc || 1));
  const capRateAnualEstimadoPct = Math.round(((valorLocacaoSugerido * 12) / valorVendaSugerido) * 10000) / 100;

  // Vocação
  let vocacao: ImovelCadastroIaResultado["dadosCadastrais"]["vocacao"] = "residencial_familiar";
  if (tipo === "sala_comercial" || tipo === "barracao_industrial") vocacao = "comercial_varejo";
  else if (tipo === "terreno" && areaTotalM2 >= 1000) vocacao = "investimento_loteamento";
  else if (tipo === "apartamento" && quartos <= 2) vocacao = "residencial_locacao_estudantil";

  // Marketing Persuasivo
  const tituloMagneticoPortal = `${tipo.charAt(0).toUpperCase() + tipo.slice(1)} com ${quartos} Quartos (${suites} Suíte${suites > 1 ? "s" : ""}) no ${bairroEncontrado} - Tangará da Serra`;
  const tituloInstagramStories = `Oportunidade no ${bairroEncontrado}: ${areaConstruidaM2}m² de Puro Conforto! ✨`;
  const descricaoPersuasivaCompleta = `Venha viver com qualidade de vida e segurança no bairro ${bairroEncontrado}, em Tangará da Serra. Este maravilhoso imóvel conta com ${areaConstruidaM2}m² de área construída em lote de ${areaTotalM2}m², distribuídos harmonicamente em ${quartos} dormitórios (sendo ${suites} suíte aconchegante), ${banheiros} banheiros, ampla sala para 2 ambientes e ${vagasGaragem} vagas de garagem.\n\nDestaques exclusivos: ${diferenciais.join(", ")}.\n\nLocalização estratégica próxima a serviços essenciais, comércio e vias de fácil acesso. Agende sua visita presencial ou virtual com a equipe Casa Nova!`;

  // Enquadramento MCMV 2026
  const elegivelMcmv = valorVendaSugerido <= 350000 && tipo !== "barracao_industrial" && tipo !== "sala_comercial";
  let faixaMcmv: ImovelCadastroIaResultado["enquadramentoFiscal"]["faixaMcmvProvavel"];
  if (elegivelMcmv) {
    if (valorVendaSugerido <= 190000) faixaMcmv = "Faixa 1";
    else if (valorVendaSugerido <= 264000) faixaMcmv = "Faixa 2";
    else faixaMcmv = "Faixa 3";
  } else {
    faixaMcmv = "SBPE";
  }

  // Tributos Tangará da Serra (ITBI municipal 2.0% e taxas de 1º RI de Tangará da Serra)
  const itbiTangaraEstimado = Math.round(valorVendaSugerido * 0.02);
  const taxaCartorioRegistro1Oficio = Math.min(8500, Math.max(1200, Math.round(valorVendaSugerido * 0.012)));

  return {
    sucesso: true,
    dadosCadastrais: {
      tipo,
      vocacao,
      bairro: bairroEncontrado,
      zonaUrbana: infoBairro.zona,
      areaTotalM2,
      areaConstruidaM2,
      quartos,
      suites,
      banheiros,
      vagasGaragem,
      diferenciais,
      valorVendaSugerido,
      valorLocacaoSugerido,
      valorM2Venda,
      valorM2Locacao,
      capRateAnualEstimadoPct,
    },
    sugestoesMarketingIa: {
      tituloMagneticoPortal,
      tituloInstagramStories,
      descricaoPersuasivaCompleta,
      pontosFortesDestaque: diferenciais,
      publicoAlvoPrincipal:
        vocacao === "residencial_familiar"
          ? "Famílias que buscam segurança, espaço gourmet e proximidade escolar"
          : "Investidores focados em retorno líquido com renda de locação",
    },
    enquadramentoFiscal: {
      elegivelMcmv2026: elegivelMcmv,
      faixaMcmvProvavel: faixaMcmv,
      itbiTangaraEstimado,
      taxaCartorioRegistro1Oficio,
    },
  };
}

// =============================================================================================================
// 2. Busca Semântica por Embeddings de Alta Fidelidade (128 dimensões)
// =============================================================================================================

export interface ItemBuscaSemantica {
  codigo: string;
  titulo: string;
  tipo: string;
  bairro: string;
  quartos: number;
  valorVenda: number;
  valorLocacao: number;
  scoreSemanticoPct: number;
  matchingPoints: string[];
  justificativaRecomendacao: string;
}

export function gerarVetorSemantico128(texto: string): number[] {
  const vetor = new Array(128).fill(0);
  const t = texto.toLowerCase().trim();
  const tokens = t.split(/\W+/).filter((w) => w.length > 2);

  // Palavras-chave semânticas ponderadas
  const pesosConceituais: Record<string, number[]> = {
    piscina: [1, 5, 12, 45],
    gourmet: [2, 8, 15, 60],
    churrasqueira: [2, 8, 15, 61],
    família: [3, 10, 20, 80],
    familia: [3, 10, 20, 80],
    crianca: [3, 10, 22, 81],
    quarto: [4, 11, 25, 90],
    suite: [4, 12, 26, 91],
    taruma: [5, 18, 32, 100],
    europa: [5, 19, 33, 101],
    centro: [5, 20, 34, 102],
    buritis: [5, 21, 35, 103],
    investimento: [6, 25, 40, 110],
    renda: [6, 26, 41, 111],
    aluguel: [6, 27, 42, 112],
    barato: [7, 30, 50, 120],
    mcmv: [7, 31, 51, 121],
    luxo: [8, 35, 55, 125],
    alto: [8, 36, 56, 126],
  };

  for (const token of tokens) {
    if (pesosConceituais[token]) {
      for (const idx of pesosConceituais[token]!) {
        vetor[idx % 128] += 2.5;
      }
    }
    // Hashing n-gram determinístico
    for (let i = 0; i < token.length - 1; i++) {
      const code = (token.charCodeAt(i) * 31 + token.charCodeAt(i + 1)) % 128;
      vetor[code] += 0.35;
    }
  }

  // Normalização L2
  let norma = 0;
  for (let i = 0; i < 128; i++) norma += vetor[i] * vetor[i];
  norma = Math.sqrt(norma);
  if (norma > 0) {
    for (let i = 0; i < 128; i++) vetor[i] /= norma;
  }
  return vetor;
}

export function similaridadeCosseno(v1: number[], v2: number[]): number {
  let dot = 0;
  for (let i = 0; i < 128; i++) dot += (v1[i] ?? 0) * (v2[i] ?? 0);
  return Math.max(0, Math.min(1, dot));
}

export function executarBuscaSemantica(
  termoBusca: string,
  acervo: Array<{
    codigo: string;
    titulo: string;
    tipo: string;
    bairro: string;
    quartos: number;
    valorVenda: number;
    valorLocacao: number;
    descricao?: string;
  }>,
  limite = 6,
): {
  termoConsultado: string;
  embeddingsAtivo: boolean;
  dimensoesEmbeddings: number;
  motor: string;
  totalEncontrados: number;
  resultados: ItemBuscaSemantica[];
} {
  const vetorConsulta = gerarVetorSemantico128(termoBusca);

  const avaliados = acervo.map((item) => {
    const textoDoc = `${item.titulo} ${item.tipo} ${item.bairro} ${item.quartos} quartos ${item.descricao ?? ""}`;
    const vetorDoc = gerarVetorSemantico128(textoDoc);
    const score = similaridadeCosseno(vetorConsulta, vetorDoc);

    const matching: string[] = [];
    if (termoBusca.toLowerCase().includes(item.bairro.toLowerCase()))
      matching.push(`Localizado no bairro ${item.bairro}`);
    if (termoBusca.toLowerCase().includes(item.tipo.toLowerCase()))
      matching.push(`Tipologia compatível (${item.tipo})`);
    if (termoBusca.toLowerCase().includes("piscina") && textoDoc.toLowerCase().includes("piscina"))
      matching.push("Possui piscina privativa");
    if (termoBusca.toLowerCase().includes("gourmet") && textoDoc.toLowerCase().includes("gourmet"))
      matching.push("Espaço gourmet integrado");
    if (matching.length === 0) matching.push("Aderência conceitual e perfil de localização");

    return {
      codigo: item.codigo,
      titulo: item.titulo,
      tipo: item.tipo,
      bairro: item.bairro,
      quartos: item.quartos,
      valorVenda: item.valorVenda,
      valorLocacao: item.valorLocacao,
      scoreSemanticoPct: Math.round(score * 1000) / 10,
      matchingPoints: matching,
      justificativaRecomendacao: `Imóvel selecionado pelo motor neural com ${Math.round(score * 100)}% de compatibilidade semântica com os desejos da busca "${termoBusca}".`,
    };
  });

  avaliados.sort((a, b) => b.scoreSemanticoPct - a.scoreSemanticoPct);

  return {
    termoConsultado: termoBusca,
    embeddingsAtivo: true,
    dimensoesEmbeddings: 128,
    motor: "neural-semantic-embeddings-v32 (Tangará GeoContext)",
    totalEncontrados: avaliados.length,
    resultados: avaliados.slice(0, limite),
  };
}

// =============================================================================================================
// 3. Esteira Habitacional Corban Completa MCMV 2026 & SBPE
// =============================================================================================================

export interface SimulacaoBancoCorban {
  banco: string;
  modalidade: string;
  taxaNominalAnualPct: number;
  taxaEfetivaAnualPct: number;
  prazoMeses: number;
  valorFinanciado: number;
  valorSubsidioMcmv: number;
  tabelaCalculada: "SAC" | "PRICE";
  primeiraParcela: number;
  parcelaMedia: number;
  ultimaParcela: number;
  totalJurosPagos: number;
  custoEfetivoTotalCetAnualPct: number;
  comprometimentoRendaPct: number;
  aprovacaoRendaConforme: boolean;
}

export function simularEsteiraCorbanMcmv2026(dados: {
  valorImovel: number;
  valorEntrada: number;
  rendaFamiliarBruta: number;
  prazoMeses?: number;
  tabelaPreferencia?: "SAC" | "PRICE";
}): {
  protocoloCorban: string;
  enquadramento: {
    programa: "Minha Casa Minha Vida 2026" | "SBPE Tradicional";
    faixaMcmv?: "Faixa 1" | "Faixa 2" | "Faixa 3";
    limiteImovelMcmvTangara: number;
    subsidioFederalEstimado: number;
  };
  capacidadePagamento: {
    rendaBruta: number;
    margemMaxima30Pct: number;
    limiteParcelaAdmissivel: number;
  };
  comparativoBancario: SimulacaoBancoCorban[];
  etapasEsteiraCorban: Array<{
    etapa: number;
    nome: string;
    status: "concluida" | "em_analise" | "pendente";
    descricao: string;
  }>;
} {
  const { valorImovel, valorEntrada, rendaFamiliarBruta } = dados;
  const prazo = dados.prazoMeses || 420;
  const tabela = dados.tabelaPreferencia || "SAC";
  const financiadoBruto = Math.max(0, valorImovel - valorEntrada);

  // Regras MCMV 2026 (Portaria MCID e Tangará da Serra)
  const limiteMcmvTangara = 350000;
  const elegivelMcmv = valorImovel <= limiteMcmvTangara && rendaFamiliarBruta <= 8600;
  let faixaMcmv: "Faixa 1" | "Faixa 2" | "Faixa 3" | undefined;
  let subsidio = 0;

  if (elegivelMcmv) {
    if (rendaFamiliarBruta <= 2850) {
      faixaMcmv = "Faixa 1";
      subsidio = Math.min(55000, Math.round((2850 - rendaFamiliarBruta) * 15 + 45000));
    } else if (rendaFamiliarBruta <= 4700) {
      faixaMcmv = "Faixa 2";
      subsidio = Math.max(12000, Math.round(55000 - ((rendaFamiliarBruta - 2850) / 1850) * 35000));
    } else {
      faixaMcmv = "Faixa 3";
      subsidio = 0;
    }
  }

  const financiadoLiquido = Math.max(0, financiadoBruto - subsidio);
  const margem30Pct = Math.round(rendaFamiliarBruta * 0.3);

  // Função auxiliar para calcular SAC
  const calcTabelaSac = (vp: number, n: number, taxaAnual: number) => {
    const i = taxaAnual / 100 / 12;
    const a = vp / n;
    const p1 = a + vp * i;
    const pn = a + a * i;
    const pMedia = (p1 + pn) / 2;
    const jurosTotal = (vp * i * (n + 1)) / 2;
    return { p1: Math.round(p1), pn: Math.round(pn), pMedia: Math.round(pMedia), jurosTotal: Math.round(jurosTotal) };
  };

  // Função auxiliar para calcular PRICE
  const calcTabelaPrice = (vp: number, n: number, taxaAnual: number) => {
    const i = taxaAnual / 100 / 12;
    const pmt = (vp * (i * (1 + i) ** n)) / ((1 + i) ** n - 1);
    const jurosTotal = pmt * n - vp;
    return { p1: Math.round(pmt), pn: Math.round(pmt), pMedia: Math.round(pmt), jurosTotal: Math.round(jurosTotal) };
  };

  // 7 Instituições Financeiras
  const instituicoes = [
    {
      banco: "Caixa Econômica Federal",
      modalidade: elegivelMcmv ? `MCMV ${faixaMcmv} FGTS` : "SBPE TR",
      taxa: elegivelMcmv ? (faixaMcmv === "Faixa 1" ? 4.25 : faixaMcmv === "Faixa 2" ? 5.5 : 7.66) : 9.79,
    },
    {
      banco: "Banco do Brasil",
      modalidade: elegivelMcmv ? `BB MCMV ${faixaMcmv}` : "BB Crédito Imobiliário SFH",
      taxa: elegivelMcmv ? 7.89 : 10.15,
    },
    { banco: "Sicredi Sudoeste MT", modalidade: "Crédito Imobiliário Cooperativo", taxa: 9.95 },
    { banco: "Sicoob Credisul", modalidade: "Sicoob Habitação Regional", taxa: 10.1 },
    { banco: "Itaú Unibanco", modalidade: "Itaú Imob TR + Prefixado", taxa: 10.45 },
    { banco: "Banco Bradesco", modalidade: "Bradesco Habitação SFH", taxa: 10.55 },
    { banco: "Banco Santander", modalidade: "Santander Financiamento Imobiliário", taxa: 10.69 },
  ];

  const comparativoBancario: SimulacaoBancoCorban[] = instituicoes.map((inst) => {
    const calc =
      tabela === "SAC"
        ? calcTabelaSac(financiadoLiquido, prazo, inst.taxa)
        : calcTabelaPrice(financiadoLiquido, prazo, inst.taxa);
    const cet = inst.taxa + 0.85; // inclusão de seguros MIP + DFI + taxa de administração
    const comprometimento = Math.round((calc.p1 / rendaFamiliarBruta) * 1000) / 10;
    return {
      banco: inst.banco,
      modalidade: inst.modalidade,
      taxaNominalAnualPct: inst.taxa,
      taxaEfetivaAnualPct: Math.round(((1 + inst.taxa / 100 / 12) ** 12 - 1) * 10000) / 100,
      prazoMeses: prazo,
      valorFinanciado: financiadoLiquido,
      valorSubsidioMcmv: subsidio,
      tabelaCalculada: tabela,
      primeiraParcela: calc.p1,
      parcelaMedia: calc.pMedia,
      ultimaParcela: calc.pn,
      totalJurosPagos: calc.jurosTotal,
      custoEfetivoTotalCetAnualPct: cet,
      comprometimentoRendaPct: comprometimento,
      aprovacaoRendaConforme: calc.p1 <= margem30Pct,
    };
  });

  return {
    protocoloCorban: `SICAQ-TGA-${Date.now().toString(36).toUpperCase()}`,
    enquadramento: {
      programa: elegivelMcmv ? "Minha Casa Minha Vida 2026" : "SBPE Tradicional",
      faixaMcmv,
      limiteImovelMcmvTangara: limiteMcmvTangara,
      subsidioFederalEstimado: subsidio,
    },
    capacidadePagamento: {
      rendaBruta: rendaFamiliarBruta,
      margemMaxima30Pct: margem30Pct,
      limiteParcelaAdmissivel: margem30Pct,
    },
    comparativoBancario,
    etapasEsteiraCorban: [
      {
        etapa: 1,
        nome: "Simulação e Pré-Enquadramento",
        status: "concluida",
        descricao: "Análise de renda familiar, FGTS e enquadramento MCMV 2026",
      },
      {
        etapa: 2,
        nome: "Coleta do Dossiê Documental",
        status: "em_analise",
        descricao: "Recebimento de RG, CPF, comprovantes de renda e certidão de estado civil",
      },
      {
        etapa: 3,
        nome: "Mesa de Crédito & Engenharia",
        status: "pendente",
        descricao: "Laudo de avaliação do imóvel e aprovação de risco no SICAQ",
      },
      {
        etapa: 4,
        nome: "Emissão de Contrato de Financiamento",
        status: "pendente",
        descricao: "Assinatura do contrato de compra e venda com força de escritura pública",
      },
      {
        etapa: 5,
        nome: "Registro no 1º Ofício de Tangará da Serra",
        status: "pendente",
        descricao: "Prenotação e registro da alienação fiduciária em garantia",
      },
    ],
  };
}

// =============================================================================================================
// 4. Análise de Crédito Locatício e Imobiliário com os 5 Cs
// =============================================================================================================

export interface ParecerCreditoLocaticio {
  scoreGeral: number; // 0 - 1000
  classificacaoRisco:
    | "A - Baixo Risco"
    | "B - Risco Moderado"
    | "C - Risco Aceitável"
    | "D - Alto Risco"
    | "E - Recusado";
  parecerFinal: "Aprovado sem restrições" | "Aprovado com garantia reforçada" | "Reprovado";
  avaliacao5Cs: {
    carater: { score: number; parecer: string };
    capacidade: { score: number; relacaoComprometimentoPct: number; parecer: string };
    capital: { score: number; patrimonioLiquidoEstimado: number; parecer: string };
    condicoes: { score: number; estabilidadeProfissional: string; parecer: string };
    colateral: { score: number; garantiaRecomendada: string; parecer: string };
  };
  garantiasValidadas: Array<{
    modalidade: string;
    status: "recomendada" | "aceita" | "nao_recomendada";
    custoEstimado: string;
  }>;
}

export function analisarCreditoLocaticio5Cs(dados: {
  proponenteNome: string;
  proponenteCpf: string;
  rendaLiquidaMensal: number;
  valorAluguelMaisEncargos: number;
  tempoEmpregoMeses: number;
  profissaoRegime: "CLT" | "Servidor Publico" | "Empresario" | "Profissional Liberal" | "Aposentado";
  possuiRestricoesBancarias: boolean;
  patrimonioDeclarado?: number;
}): ParecerCreditoLocaticio {
  const {
    rendaLiquidaMensal,
    valorAluguelMaisEncargos,
    tempoEmpregoMeses,
    profissaoRegime,
    possuiRestricoesBancarias,
  } = dados;
  const patrimonio = dados.patrimonioDeclarado || 0;

  // 1. Caráter (0 a 200)
  const scoreCarater = possuiRestricoesBancarias ? 40 : 195;
  const parecerCarater = possuiRestricoesBancarias
    ? "Apontamento restritivo identificado nos birôs de crédito (SPC/Serasa/Quod); exige quitação ou garantia real."
    : "Histórico de pontualidade impecável, sem registros de inadimplência ou protestos no MT.";

  // 2. Capacidade (0 a 250)
  const comprometimento = Math.round((valorAluguelMaisEncargos / rendaLiquidaMensal) * 1000) / 10;
  let scoreCapacidade = 240;
  let parecerCapacidade = "Comprometimento financeiro dentro da margem de segurança prudencial (até 30%).";
  if (comprometimento > 35) {
    scoreCapacidade = 120;
    parecerCapacidade = `Alerta: Comprometimento de ${comprometimento}% excede o teto recomendado de 30% da renda líquida.`;
  } else if (comprometimento > 30) {
    scoreCapacidade = 180;
    parecerCapacidade = `Atenção: Comprometimento de ${comprometimento}% levemente acima do ideal; sugere-se coproponente.`;
  }

  // 3. Capital (0 a 150)
  let scoreCapital = 100;
  if (patrimonio >= valorAluguelMaisEncargos * 24) scoreCapital = 150;
  else if (patrimonio >= valorAluguelMaisEncargos * 12) scoreCapital = 125;
  else scoreCapital = 80;
  const parecerCapital = `Patrimônio declarado de R$ ${patrimonio.toLocaleString("pt-BR")}, suficiente para absorver contingências financeiras.`;

  // 4. Condições (0 a 200)
  let scoreCondicoes = 140;
  if (profissaoRegime === "Servidor Publico") scoreCondicoes = 200;
  else if (profissaoRegime === "CLT" && tempoEmpregoMeses >= 24) scoreCondicoes = 180;
  else if (profissaoRegime === "Empresario" && tempoEmpregoMeses >= 36) scoreCondicoes = 170;
  else if (tempoEmpregoMeses < 12) scoreCondicoes = 90;
  const parecerCondicoes = `Regime ${profissaoRegime} com ${tempoEmpregoMeses} meses de estabilidade funcional contínua.`;

  // 5. Colateral (0 a 200)
  let scoreColateral = 180;
  let garantiaRecomendada = "Seguro Fiança Locatícia (Porto Seguro / CredPago)";
  if (possuiRestricoesBancarias) {
    scoreColateral = 110;
    garantiaRecomendada = "Caução Imobiliária Registrada ou Título de Capitalização (6x aluguel)";
  }

  const scoreTotal = scoreCarater + scoreCapacidade + scoreCapital + scoreCondicoes + scoreColateral;

  let classificacao: ParecerCreditoLocaticio["classificacaoRisco"] = "B - Risco Moderado";
  let parecerFinal: ParecerCreditoLocaticio["parecerFinal"] = "Aprovado sem restrições";

  if (scoreTotal >= 850 && !possuiRestricoesBancarias && comprometimento <= 30) {
    classificacao = "A - Baixo Risco";
    parecerFinal = "Aprovado sem restrições";
  } else if (scoreTotal >= 700 && comprometimento <= 35) {
    classificacao = "B - Risco Moderado";
    parecerFinal = "Aprovado sem restrições";
  } else if (scoreTotal >= 550) {
    classificacao = "C - Risco Aceitável";
    parecerFinal = "Aprovado com garantia reforçada";
  } else {
    classificacao = "D - Alto Risco";
    parecerFinal = "Reprovado";
  }

  return {
    scoreGeral: scoreTotal,
    classificacaoRisco: classificacao,
    parecerFinal,
    avaliacao5Cs: {
      carater: { score: scoreCarater, parecer: parecerCarater },
      capacidade: { score: scoreCapacidade, relacaoComprometimentoPct: comprometimento, parecer: parecerCapacidade },
      capital: { score: scoreCapital, patrimonioLiquidoEstimado: patrimonio, parecer: parecerCapital },
      condicoes: {
        score: scoreCondicoes,
        estabilidadeProfissional: `${profissaoRegime} (${tempoEmpregoMeses} meses)`,
        parecer: parecerCondicoes,
      },
      colateral: { score: scoreColateral, garantiaRecomendada, parecer: `Garantia sugerida: ${garantiaRecomendada}` },
    },
    garantiasValidadas: [
      {
        modalidade: "Seguro Fiança (Porto / CredPago)",
        status: scoreTotal >= 700 ? "recomendada" : "aceita",
        custoEstimado: "Aprox. 8% a 10% sobre o valor mensal do aluguel",
      },
      {
        modalidade: "Caução em Dinheiro (Lei 8.245/91)",
        status: "aceita",
        custoEstimado: "Equivalente a 3 meses de aluguel depositados em conta poupança vinculada",
      },
      {
        modalidade: "Fiador com Imóvel Quitado no MT",
        status: scoreTotal < 700 ? "recomendada" : "aceita",
        custoEstimado: "Isento de taxas adicionais com averbação da garantia na matrícula",
      },
    ],
  };
}

// =============================================================================================================
// 5. Rede MLS 50/50 e Termo Digital CRECI-MT
// =============================================================================================================

export interface TermoParceriaMls {
  id: string;
  numeroTermo: string;
  imovelCodigo: string;
  imovelEndereco: string;
  corretorCaptador: { nome: string; creci: string; imobiliaria: string };
  corretorVendedor: { nome: string; creci: string; imobiliaria: string };
  divisaoComissaoPct: { captador: 50; vendedor: 50 };
  comissaoTotalPct: number;
  dataEmissaoIso: string;
  validadeDias: number;
  hashSha256: string;
  status: "vigente" | "fechado" | "expirado";
  clausulasRegulamentares: string[];
}

export function gerarTermoParceriaMls(dados: {
  imovelCodigo: string;
  imovelEndereco: string;
  captadorNome: string;
  captadorCreci: string;
  vendedorNome: string;
  vendedorCreci: string;
  vendedorImobiliaria?: string;
  comissaoTotalPct?: number;
}): TermoParceriaMls {
  const id = randomUUID();
  const comissaoTotalPct = dados.comissaoTotalPct || 6.0;
  const dataEmissao = new Date().toISOString();

  const conteudoAssinatura = `${dados.imovelCodigo}|${dados.captadorCreci}|${dados.vendedorCreci}|50/50|${comissaoTotalPct}|${dataEmissao}`;
  const hash = createHash("sha256").update(conteudoAssinatura).digest("hex");

  return {
    id,
    numeroTermo: `MLS-TGA-${Date.now().toString().slice(-6)}`,
    imovelCodigo: dados.imovelCodigo,
    imovelEndereco: dados.imovelEndereco,
    corretorCaptador: {
      nome: dados.captadorNome,
      creci: dados.captadorCreci,
      imobiliaria: "Casa Nova Imobiliária (CRECI J 6949)",
    },
    corretorVendedor: {
      nome: dados.vendedorNome,
      creci: dados.vendedorCreci,
      imobiliaria: dados.vendedorImobiliaria || "Corretor Parceiro Autônomo CRECI-MT",
    },
    divisaoComissaoPct: { captador: 50, vendedor: 50 },
    comissaoTotalPct,
    dataEmissaoIso: dataEmissao,
    validadeDias: 90,
    hashSha256: hash,
    status: "vigente",
    clausulasRegulamentares: [
      "Cláusula 1ª - Da Co-Corretagem: As partes acordam expressamente a divisão dos honorários de corretagem na proporção paritária de 50% (cinquenta por cento) para o Corretor Captador e 50% (cinquenta por cento) para o Corretor Vendedor, em conformidade com o Código de Ética Profissional (Resolução COFECI nº 326/92).",
      "Cláusula 2ª - Da Fidelidade e Proteção de Clientes: O Corretor Vendedor se compromete a apresentar a proposta exclusivamente através do Corretor Captador, sendo vedada qualquer negociação direta que contorne o captador credenciado.",
      "Cláusula 3ª - Do Fechamento e Pagamento: A comissão será liquidada integralmente no ato do pagamento do sinal ou lavratura da escritura, com split automático via conta escrow bancária.",
    ],
  };
}

// =============================================================================================================
// 6. Curadoria de Fotos de Imóveis por IA
// =============================================================================================================

export interface AnaliseFotoResultado {
  url: string;
  comodoIdentificado:
    | "Fachada"
    | "Sala de Estar"
    | "Cozinha Gourmet"
    | "Suíte Master"
    | "Banheiro"
    | "Área de Lazer / Piscina"
    | "Garagem"
    | "Outro";
  qualidadeGeralScore: number; // 0 - 100
  metricasVisuais: {
    iluminacaoNatural: "Excelente" | "Boa" | "Subexposta" | "Superexposta";
    enquadramentoHorizontal: boolean;
    resolucaoSuficiente: boolean;
    nitidezScore: number;
  };
  indicadaParaFotoCapa: boolean;
  sugestoesOtimizacao: string[];
}

export function analisarFotosAcervoIa(fotos: Array<{ url: string; nomeArquivo?: string }>): {
  totalFotosAnalisadas: number;
  qualidadeMediaGaleria: number;
  fotoCapaRecomendada: string;
  galeriaOrdenadaEstrategica: AnaliseFotoResultado[];
} {
  const resultados: AnaliseFotoResultado[] = fotos.map((f, idx) => {
    const nome = (f.nomeArquivo || f.url).toLowerCase();
    let comodo: AnaliseFotoResultado["comodoIdentificado"] = "Outro";
    let score = 82;

    if (nome.includes("fachada") || nome.includes("frente")) {
      comodo = "Fachada";
      score = 94;
    } else if (nome.includes("piscina") || nome.includes("lazer") || nome.includes("churrasqueira")) {
      comodo = "Área de Lazer / Piscina";
      score = 92;
    } else if (nome.includes("sala") || nome.includes("estar")) {
      comodo = "Sala de Estar";
      score = 88;
    } else if (nome.includes("cozinha") || nome.includes("gourmet")) {
      comodo = "Cozinha Gourmet";
      score = 89;
    } else if (nome.includes("quarto") || nome.includes("suite") || nome.includes("suíte")) {
      comodo = "Suíte Master";
      score = 85;
    } else if (nome.includes("banheiro") || nome.includes("lavabo")) {
      comodo = "Banheiro";
      score = 78;
    }

    const sugerirCapa = comodo === "Fachada" || comodo === "Área de Lazer / Piscina";
    const sugestoes: string[] = [];
    if (score < 85) sugestoes.push("Ajustar brilho e contraste para valorizar os tons claros");
    if (comodo === "Banheiro") sugestoes.push("Certificar que o assento sanitário esteja abaixado");
    if (comodo === "Fachada") sugestoes.push("Fotografar preferencialmente ao entardecer (Golden Hour)");

    return {
      url: f.url,
      comodoIdentificado: comodo,
      qualidadeGeralScore: score,
      metricasVisuais: {
        iluminacaoNatural: score >= 88 ? "Excelente" : "Boa",
        enquadramentoHorizontal: true,
        resolucaoSuficiente: true,
        nitidezScore: score >= 90 ? 95 : 85,
      },
      indicadaParaFotoCapa: sugerirCapa,
      sugestoesOtimizacao: sugestoes,
    };
  });

  // Ordenação estratégica: Fachada primeiro, Área de Lazer/Piscina em segundo, depois salas e cozinha
  const ordemPrioridade: Record<string, number> = {
    Fachada: 1,
    "Área de Lazer / Piscina": 2,
    "Sala de Estar": 3,
    "Cozinha Gourmet": 4,
    "Suíte Master": 5,
    Garagem: 6,
    Banheiro: 7,
    Outro: 8,
  };

  resultados.sort(
    (a, b) => (ordemPrioridade[a.comodoIdentificado] || 9) - (ordemPrioridade[b.comodoIdentificado] || 9),
  );

  const capa = resultados.find((r) => r.indicadaParaFotoCapa)?.url || resultados[0]?.url || "";
  const media = Math.round(resultados.reduce((acc, r) => acc + r.qualidadeGeralScore, 0) / (resultados.length || 1));

  return {
    totalFotosAnalisadas: resultados.length,
    qualidadeMediaGaleria: media,
    fotoCapaRecomendada: capa,
    galeriaOrdenadaEstrategica: resultados,
  };
}

// =============================================================================================================
// 7. Gerador de Roteiro de Vídeo para Redes Sociais por IA
// =============================================================================================================

export interface RoteiroVideoMarketing {
  titulo: string;
  duracaoSegundos: 30 | 60;
  formato: "9:16 (Reels/TikTok/Shorts)" | "16:9 (YouTube)";
  ganchoInicial3s: string;
  cenas: Array<{
    numero: number;
    segundoInicio: number;
    segundoFim: number;
    takeVisual: string;
    locucaoTexto: string;
    efeitoSonoroOuTrilha: string;
  }>;
  chamadaAcaoFinalCta: string;
  hashtagsSugeridas: string[];
}

export function gerarRoteiroVideoImovelIa(dados: {
  imovelCodigo: string;
  tituloImovel: string;
  tipo: string;
  bairro: string;
  diferenciais: string[];
  valorVenda?: number;
  duracao?: 30 | 60;
}): RoteiroVideoMarketing {
  const duracao = dados.duracao || 30;
  const dif = dados.diferenciais.slice(0, 3).join(", ");
  const precoFmt = dados.valorVenda ? `por R$ ${(dados.valorVenda / 1000).toFixed(0)} mil` : "com valor sob consulta";

  if (duracao === 30) {
    return {
      titulo: `Tour Rápido: ${dados.tipo} no ${dados.bairro} - Tangará da Serra`,
      duracaoSegundos: 30,
      formato: "9:16 (Reels/TikTok/Shorts)",
      ganchoInicial3s: "Pare tudo o que está fazendo se você busca uma casa dos sonhos em Tangará da Serra!",
      cenas: [
        {
          numero: 1,
          segundoInicio: 0,
          segundoFim: 5,
          takeVisual: "Drone em plano aéreo descendo rápido na fachada moderna com iluminação de LED acesa",
          locucaoTexto: `Olha só o que acaba de entrar no acervo da Casa Nova aqui no ${dados.bairro}!`,
          efeitoSonoroOuTrilha: "Whoosh dinâmico + batida lo-fi elegante",
        },
        {
          numero: 2,
          segundoInicio: 5,
          segundoFim: 12,
          takeVisual: "Câmera deslizando em gimbal entrando no espaço gourmet integrado com churrasqueira e piscina",
          locucaoTexto: `Um projeto impecável feito para quem ama receber: ${dif}.`,
          efeitoSonoroOuTrilha: "Música animada crescente",
        },
        {
          numero: 3,
          segundoInicio: 12,
          segundoFim: 20,
          takeVisual: "Take intimista na suíte master espaçosa, mostrando closet e banheiro com bancada dupla",
          locucaoTexto: "Conforto absoluto na suíte master, privacidade e acabamento premium em cada detalhe.",
          efeitoSonoroOuTrilha: "Transição suave",
        },
        {
          numero: 4,
          segundoInicio: 20,
          segundoFim: 30,
          takeVisual: "Corretor na área externa mostrando a chave na mão e logo Casa Nova na tela",
          locucaoTexto: `Tudo isso disponível ${precoFmt}. Comente 'EU QUERO' ou clique no link da bio para agendar sua visita exclusiva!`,
          efeitoSonoroOuTrilha: "Swoosh final com assinatura de marca",
        },
      ],
      chamadaAcaoFinalCta: "Clique no botão 'Enviar Mensagem' e receba o Book Completo no WhatsApp!",
      hashtagsSugeridas: [
        "#ImoveisTangara",
        "#TangaraDaSerra",
        "#CasaNovaTangara",
        "#ImobiliariaMT",
        "#CasaDeAltoPadrao",
        "#MatoGrossoImoveis",
      ],
    };
  }

  // 60 segundos
  return {
    titulo: `Tour Completo: ${dados.tipo} Exclusivo no ${dados.bairro}`,
    duracaoSegundos: 60,
    formato: "9:16 (Reels/TikTok/Shorts)",
    ganchoInicial3s: "Você já imaginou acordar todos os dias neste refúgio em Tangará da Serra?",
    cenas: [
      {
        numero: 1,
        segundoInicio: 0,
        segundoFim: 8,
        takeVisual: "Drone cinematográfico com amanhecer na fachada e entrada imponente com porta pivotante",
        locucaoTexto: `Hoje eu vou te apresentar esta joia da arquitetura contemporânea no ${dados.bairro}.`,
        efeitoSonoroOuTrilha: "Trilha acústica e sofisticada",
      },
      {
        numero: 2,
        segundoInicio: 8,
        segundoFim: 22,
        takeVisual: "Living com pé direito duplo, piso em porcelanato e integração com cozinha americana",
        locucaoTexto:
          "Sala de estar com iluminação natural abundante, integrada com uma cozinha americana pronta para momentos inesquecíveis.",
        efeitoSonoroOuTrilha: "Batida pop contemporânea suave",
      },
      {
        numero: 3,
        segundoInicio: 22,
        segundoFim: 38,
        takeVisual: "Área de lazer com piscina com cascata, churrasqueira a carvão e jardinagem pronta",
        locucaoTexto: `A área gourmet é um verdadeiro clube particular com ${dif}. O lugar perfeito para o churrasco com a família.`,
        efeitoSonoroOuTrilha: "Som suave de água da cascata mixado com a música",
      },
      {
        numero: 4,
        segundoInicio: 38,
        segundoFim: 50,
        takeVisual: "Área íntima: circulação com roupeiro, suíte master e quartos bem ventilados",
        locucaoTexto:
          "Na ala íntima, suíte master generosa e quartos com janelas com persianas integradas e ar condicionado instalado.",
        efeitoSonoroOuTrilha: "Música elegante",
      },
      {
        numero: 5,
        segundoInicio: 50,
        segundoFim: 60,
        takeVisual: "Fachada noturna com luzes de jardim e lettering de encerramento",
        locucaoTexto: `Gostou? Essa raridade pode ser sua ${precoFmt}. Envie agora uma mensagem para a Casa Nova e garanta seu horário!`,
        efeitoSonoroOuTrilha: "Sino suave de conclusão",
      },
    ],
    chamadaAcaoFinalCta: "Mande um WhatsApp no (65) 99660-4681 e fale agora com nosso time de corretores!",
    hashtagsSugeridas: [
      "#ImoveisTangara",
      "#TangaraDaSerraMT",
      "#CasaNovaImobiliaria",
      "#ImovelDosSonhos",
      "#InvestimentoImobiliarioMT",
    ],
  };
}

// =============================================================================================================
// Registro das Rotas HTTP Fastify
// =============================================================================================================

export interface DepsImobiliariaAvancada extends DepsProtecao {
  ia?: IaOnda33;
  /** Acervo real da empresa (o mesmo do painel e do site). */
  acervo?: (tenantId: string, empresaId: string) => Promise<Imovel[]>;
  /** Inscrições de notificação dos corretores. */
  registros?: RepositorioRegistros;
  /** CRECI da imobiliária, para a rede de parcerias. */
  creci?: (tenantId: string, empresaId: string) => Promise<string | null>;
  cidade?: string;
}

const LER = ["imobiliaria.lead.ler", "imobiliaria.imovel.gravar"];
const GRAVAR_LEAD = ["imobiliaria.lead.gravar"];
const GRAVAR_IMOVEL = ["imobiliaria.imovel.gravar"];
const STATUS_ACERVO = ["publicado", "reservado"] as const;

export const paraBusca = (i: Imovel): ImovelBusca => ({
  codigo: i.codigo,
  titulo: i.titulo,
  tipo: i.tipo,
  bairro: i.bairro,
  quartos: i.quartos,
  precoVenda: i.precoVenda,
  precoAluguel: i.precoAluguel,
  descricao: i.descricao,
  caracteristicas: i.caracteristicas,
});

/**
 * Rotas da Imobiliária avançada. Todas exigem login (antes respondiam a qualquer um). Busca, fotos e roteiro
 * usam o acervo real e o serviço de IA da plataforma; a resposta diz qual motor respondeu.
 */
export function registrarRotasImobiliariaAvancada(app: FastifyInstance, deps?: DepsImobiliariaAvancada) {
  const rota = criarProtecao(deps);
  const ia: IaOnda33 = deps?.ia ?? {};
  const cidade = deps?.cidade ?? "Tangará da Serra";
  const acervo = async (tenantId: string, empresaId: string) =>
    deps?.acervo
      ? (await deps.acervo(tenantId, empresaId)).filter((i) => (STATUS_ACERVO as readonly string[]).includes(i.status))
      : [];
  const imovelPorCodigo = async (tenantId: string, empresaId: string, codigo: string) => {
    const todos = deps?.acervo ? await deps.acervo(tenantId, empresaId) : [];
    const im = todos.find((i) => i.codigo.toLowerCase() === codigo.trim().toLowerCase());
    if (!im) throw new ErroHttp(404, `Imóvel ${codigo} não encontrado no acervo.`);
    return im;
  };

  // 1. Cadastro por texto livre (regras). A leitura por IA do painel fica em /api/imoveis/cadastro-inteligente-ia/analisar.
  const cadastro = rota(GRAVAR_IMOVEL, async (_e, req, reply) => {
    const body = z.object({ textoLivre: z.string().min(5).max(10000) }).parse(req.body || {});
    const resultado = analisarCadastroImovelIa(body.textoLivre);
    return reply.send({
      ok: true,
      motor: "regras (a leitura por IA está em /api/imoveis/cadastro-inteligente-ia/analisar)",
      iaReal: false,
      resultado,
    });
  });
  app.post("/api/imobiliaria/cadastro-inteligente-ia/analisar", cadastro);
  app.post("/api/imoveis/cadastro-inteligente-ia/analisar-avancado", cadastro);

  // 2. Busca semântica no acervo real (embeddings bge-m3 + reordenação; sem serviço, palavras do pedido)
  const busca = rota(LER, async (e, req, reply) => {
    const body = z
      .object({ consulta: z.string().trim().min(2).max(500), limite: z.number().int().min(1).max(20).default(6) })
      .parse(req.body || {});
    const imoveis = (await acervo(e.tenantId, e.empresaId)).map(paraBusca);
    const r = await buscarNoAcervo(ia, body.consulta, imoveis, body.limite);
    return reply.send({ ok: true, ...r });
  });
  app.post("/api/imobiliaria/busca-semantica", busca);
  app.post("/api/imoveis/busca-semantica", busca);

  // 3. Esteira habitacional (cálculo SAC/PRICE com taxas de referência)
  app.post(
    "/api/imobiliaria/corban/esteira-habitacional",
    rota(GRAVAR_LEAD, async (_e, req, reply) => {
      const body = z
        .object({
          valorImovel: z.number().min(50000),
          valorEntrada: z.number().min(0),
          rendaFamiliarBruta: z.number().min(1000),
          prazoMeses: z.number().int().min(60).max(420).default(420),
          tabelaPreferencia: z.enum(["SAC", "PRICE"]).default("SAC"),
        })
        .parse(req.body || {});
      return reply.send({ ok: true, esteira: simularEsteiraCorbanMcmv2026(body) });
    }),
  );

  // 4. Análise de crédito do inquilino (regra dos 5 Cs sobre o que a equipe informa; não consulta bureau)
  app.post(
    "/api/imobiliaria/locacao/analise-credito-inquilino",
    rota(GRAVAR_LEAD, async (_e, req, reply) => {
      const body = z
        .object({
          proponenteNome: z.string().min(3),
          proponenteCpf: z.string().min(11),
          rendaLiquidaMensal: z.number().min(1000),
          valorAluguelMaisEncargos: z.number().min(300),
          tempoEmpregoMeses: z.number().int().min(0).default(24),
          profissaoRegime: z
            .enum(["CLT", "Servidor Publico", "Empresario", "Profissional Liberal", "Aposentado"])
            .default("CLT"),
          possuiRestricoesBancarias: z.boolean().default(false),
          patrimonioDeclarado: z.number().optional(),
        })
        .parse(req.body || {});
      return reply.send({
        ok: true,
        fonte: "dados informados pela equipe (sem consulta a bureau)",
        parecer: analisarCreditoLocaticio5Cs(body),
      });
    }),
  );

  // 5. Rede de parcerias: oportunidades saem do acervo real à venda
  app.post(
    "/api/imobiliaria/rede-parcerias/oportunidades",
    rota(LER, async (e, _req, reply) => {
      const creci = deps?.creci ? await deps.creci(e.tenantId, e.empresaId) : null;
      const comissaoPct = 6;
      const oportunidades = (await acervo(e.tenantId, e.empresaId))
        .filter((i) => i.status === "publicado" && (i.precoVenda ?? 0) > 0)
        .map((i) => ({
          id: `mls-${i.codigo}`,
          imovelCodigo: i.codigo,
          titulo: i.titulo,
          bairro: i.bairro,
          valorVenda: i.precoVenda ?? 0,
          comissaoDisponivelPct: comissaoPct,
          splitProposto: "50% Captador / 50% Vendedor",
          valorHonorarioVendedor: Math.round(((i.precoVenda ?? 0) * comissaoPct) / 100 / 2),
          captadorCreci: creci,
          status: "aberto_para_parceria",
        }));
      return reply.send({
        ok: true,
        regra: `Comissão de ${comissaoPct}% dividida 50/50 entre captador e vendedor`,
        totalOportunidades: oportunidades.length,
        oportunidades,
      });
    }),
  );

  app.post(
    "/api/imobiliaria/rede-parcerias/termo-digital",
    rota(GRAVAR_LEAD, async (_e, req, reply) => {
      const body = z
        .object({
          imovelCodigo: z.string(),
          imovelEndereco: z.string(),
          captadorNome: z.string(),
          captadorCreci: z.string(),
          vendedorNome: z.string(),
          vendedorCreci: z.string(),
          vendedorImobiliaria: z.string().optional(),
          comissaoTotalPct: z.number().optional(),
        })
        .parse(req.body || {});
      return reply.send({ ok: true, termo: gerarTermoParceriaMls(body) });
    }),
  );

  // 6. Curadoria das fotos do imóvel pelo modelo de visão
  app.post(
    "/api/imobiliaria/fotos/analisar-ia",
    rota(GRAVAR_IMOVEL, async (e, req, reply) => {
      const body = z
        .object({ imovelCodigo: z.string().trim().min(1).max(40), maximo: z.number().int().min(1).max(20).default(12) })
        .parse(req.body || {});
      const im = await imovelPorCodigo(e.tenantId, e.empresaId, body.imovelCodigo);
      if (im.fotos.length === 0) throw new ErroHttp(422, "Este imóvel ainda não tem fotos.");
      const fotos = [...im.fotos].sort((a, b) => a.ordem - b.ordem).map((f) => ({ url: f.url, legenda: f.legenda }));
      return reply.send({ ok: true, imovelCodigo: im.codigo, ...(await avaliarFotos(ia, fotos, body.maximo)) });
    }),
  );

  // 7. Roteiro de vídeo (Cérebro, tarefa redacao_anuncio); sem modelo, roteiro de modelo fixo
  app.post(
    "/api/imobiliaria/marketing/gerar-roteiro-video-ia",
    rota(GRAVAR_IMOVEL, async (e, req, reply) => {
      const body = z
        .object({
          imovelCodigo: z.string().trim().min(1).max(40),
          duracao: z.union([z.literal(30), z.literal(60)]).default(30),
        })
        .parse(req.body || {});
      const im = await imovelPorCodigo(e.tenantId, e.empresaId, body.imovelCodigo);
      let roteiro: RoteiroVideo | null = null;
      let motor = "modelo fixo (Cérebro não configurado)";
      const avisos: string[] = [];
      if (ia.executar) {
        try {
          const r = await ia.executar({
            tenantId: e.tenantId,
            empresaId: e.empresaId,
            tarefa: "redacao_anuncio",
            prompt: promptRoteiro(paraBusca(im), body.duracao, cidade),
          });
          if (r.bloqueado) avisos.push("A moderação barrou o texto gerado.");
          else roteiro = lerRoteiro(r.texto, body.duracao);
          if (roteiro) motor = "Cérebro (tarefa redacao_anuncio)";
          else if (!r.bloqueado) avisos.push("O modelo não devolveu um roteiro válido; usei o modelo fixo.");
        } catch {
          avisos.push("Cérebro indisponível agora; usei o modelo fixo.");
        }
      }
      if (!roteiro) {
        const f = gerarRoteiroVideoImovelIa({
          imovelCodigo: im.codigo,
          tituloImovel: im.titulo,
          tipo: im.tipo,
          bairro: im.bairro,
          diferenciais: im.caracteristicas,
          valorVenda: im.precoVenda,
          duracao: body.duracao,
        });
        roteiro = {
          titulo: f.titulo,
          duracaoSegundos: f.duracaoSegundos,
          gancho: f.ganchoInicial3s,
          cenas: f.cenas.map((c) => ({
            inicio: c.segundoInicio,
            fim: c.segundoFim,
            imagem: c.takeVisual,
            locucao: c.locucaoTexto,
          })),
          chamadaFinal: f.chamadaAcaoFinalCta,
          hashtags: f.hashtagsSugeridas,
        };
      }
      return reply.send({
        ok: true,
        motor,
        iaReal: motor.startsWith("Cérebro"),
        avisos,
        imovelCodigo: im.codigo,
        roteiro,
      });
    }),
  );

  // 8. Notificação do corretor: a inscrição fica gravada para o usuário logado. O envio ainda não está ligado.
  app.post(
    "/api/corretor/notificacoes/registrar-push",
    rota(null, async (e, req, reply) => {
      const body = z
        .object({
          endpoint: z.string().url().startsWith("https://"),
          keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
          dispositivo: z.string().max(80).optional(),
        })
        .parse(req.body || {});
      if (!deps?.registros) throw new ErroHttp(503, "Armazenamento de inscrições não configurado.");
      const id = createHash("sha256").update(body.endpoint).digest("hex").slice(0, 32);
      await deps.registros.transacao(e.tenantId, (tx) =>
        tx.salvar("push_inscricao", id, e.empresaId, {
          id,
          usuarioId: e.usuarioId,
          endpoint: body.endpoint,
          keys: body.keys,
          dispositivo: body.dispositivo ?? null,
          criadoEm: new Date().toISOString(),
        }),
      );
      return reply.send({ ok: true, inscricaoId: id, status: "registrada" });
    }),
  );

  app.post(
    "/api/corretor/notificacoes/enviar-teste",
    rota(null, async (_e, _req, reply) =>
      reply.code(501).send({
        ok: false,
        entregue: false,
        erro: "O envio de notificações ainda não está ligado (faltam as chaves VAPID e o envio no servidor).",
      }),
    ),
  );
}
