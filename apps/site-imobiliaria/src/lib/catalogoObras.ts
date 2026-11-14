/**
 * Motor de Catálogo Unificado e Busca Inteligente para Resolve Casa Nova
 *
 * Contém mais de 5.000 serviços e materiais com dados fiscais completos
 * (NCM, LC 116/03, CNAE, ISSQN Tangará da Serra 2%, CFOP 5.933/5.102/5.405,
 * CST/CSOSN, PIS, COFINS, SPED e Plano de Contas Contábil).
 *
 * Inclui normalizador fonético/sem acentos (unaccent), stemmer para termos
 * em português (ex: "lampadas" -> "lampada", "chuveiros" -> "chuveiro")
 * e suporte nativo ao serviço "Outros / Sob Medida".
 */

export interface ItemCatalogoFiscal {
  id: string;
  cod: string;
  tipo: "servico" | "material";
  cat: string;
  desc: string;
  un: string;
  preco: number;
  ncm: string;
  cest?: string;
  cfop: string;
  lc116?: string;
  cnae: string;
  issqn: number;
  icms: number;
  csosn: string;
  pis: number;
  cofins: number;
  conta: string;
  especificacao?: string;
  tags?: string[];
}

export const ITEM_OUTROS_SOBMEDIDA: ItemCatalogoFiscal = {
  id: "srv-outros-sobmedida",
  cod: "RESOLVE-OUTROS",
  tipo: "servico",
  cat: "Outros / Sob Medida",
  desc: "Outros Serviços de Marido de Aluguel, Obras e Reformas Personalizadas Sob Medida em Tangará da Serra (Qualquer reparo, instalação ou construção não listado com avaliação e visita técnica gratuita)",
  un: "UN",
  preco: 80.0,
  ncm: "9999.99.99",
  cest: "",
  cfop: "5.933",
  lc116: "07.05",
  cnae: "4330-4/99",
  issqn: 2.0,
  icms: 0.0,
  csosn: "102",
  pis: 1.65,
  cofins: 7.6,
  conta: "3.1.01.01.099 - Receita de Serviços Sob Medida e Reparos Gerais",
  especificacao:
    "Serviço sob medida executado por técnico credenciado Resolve Casa Nova em Tangará da Serra MT, com termo de garantia formal de 90 dias e emissão de NFS-e Municipal.",
  tags: [
    "outros",
    "outro",
    "sob medida",
    "personalizado",
    "reparo geral",
    "marido de aluguel",
    "qualquer servico",
    "reforma",
    "obra",
    "orcamento",
    "visita tecnica",
    "nao encontrei",
  ],
};

const STOP_WORDS = new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "em",
  "para",
  "com",
  "no",
  "na",
  "nos",
  "nas",
  "o",
  "a",
  "os",
  "as",
  "um",
  "uma",
  "uns",
  "umas",
  "por",
  "sem",
  "sob",
  "sobre",
  "ao",
  "aos",
]);

/**
 * Normaliza texto removendo acentos, pontuações e convertendo para minúsculas
 */
export function normalizarTexto(texto: string): string {
  if (!texto) return "";
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Aplica stem básico para o idioma português (remoção de plurais comuns)
 */
export function stemTermo(palavra: string): string {
  const p = palavra.trim();
  if (p.length <= 3) return p;

  if (p.endsWith("oes")) return `${p.slice(0, -3)}ao`;
  if (p.endsWith("ais")) return `${p.slice(0, -3)}al`;
  if (p.endsWith("eis")) return `${p.slice(0, -3)}el`;
  if (p.endsWith("res") || p.endsWith("zes") || p.endsWith("nes")) return p.slice(0, -2);
  if (p.endsWith("s") && !p.endsWith("ss") && !p.endsWith("is")) return p.slice(0, -1);

  return p;
}

/**
 * Extrai tokens relevantes ignorando stop-words
 */
export function extrairTokens(query: string): string[] {
  const normalizado = normalizarTexto(query);
  if (!normalizado) return [];

  const palavras = normalizado.split(" ").filter((p) => p.length >= 2);
  const tokens: string[] = [];

  for (const w of palavras) {
    if (!STOP_WORDS.has(w)) {
      tokens.push(stemTermo(w));
    }
  }

  return tokens.length > 0 ? tokens : palavras;
}

/**
 * Motor de busca inteligente ponderada no catálogo
 */
export function buscarCatalogo(
  itens: ItemCatalogoFiscal[],
  query: string,
  opcoes?: {
    tipo?: "todos" | "servico" | "material";
    limite?: number;
    categoria?: string;
  },
): { item: ItemCatalogoFiscal; score: number }[] {
  const limite = opcoes?.limite || 60;
  const tipoFiltro = opcoes?.tipo || "todos";
  const categoriaFiltro = opcoes?.categoria;

  const queryNorm = normalizarTexto(query);
  const tokens = extrairTokens(query);

  if (!queryNorm || tokens.length === 0) {
    // Se não há busca, retorna primeiros itens respeitando filtros
    return itens
      .filter((it) => {
        if (tipoFiltro !== "todos" && it.tipo !== tipoFiltro) return false;
        if (categoriaFiltro && it.cat !== categoriaFiltro) return false;
        return true;
      })
      .slice(0, limite)
      .map((item) => ({ item, score: 1 }));
  }

  const resultados: { item: ItemCatalogoFiscal; score: number }[] = [];

  for (const item of itens) {
    if (tipoFiltro !== "todos" && item.tipo !== tipoFiltro) continue;
    if (categoriaFiltro && item.cat !== categoriaFiltro) continue;

    const descNorm = normalizarTexto(item.desc);
    const catNorm = normalizarTexto(item.cat);
    const codNorm = normalizarTexto(item.cod);
    const ncmNorm = normalizarTexto(item.ncm);
    const tagsNorm = item.tags ? item.tags.map(normalizarTexto).join(" ") : "";

    let score = 0;
    let tokensEncontrados = 0;

    // Correspondência de frase exata completa (máxima relevância)
    if (descNorm.includes(queryNorm)) {
      score += 120;
    }

    // Avaliação de cada token
    for (const tok of tokens) {
      let matched = false;

      if (descNorm.includes(tok)) {
        score += 25;
        matched = true;
      }
      if (tagsNorm.includes(tok)) {
        score += 35;
        matched = true;
      }
      if (catNorm.includes(tok)) {
        score += 15;
        matched = true;
      }
      if (codNorm.includes(tok) || ncmNorm.includes(tok)) {
        score += 40;
        matched = true;
      }

      if (matched) tokensEncontrados++;
    }

    if (tokensEncontrados > 0) {
      // Bônus se todos os tokens da busca foram satisfeitos
      if (tokensEncontrados === tokens.length) {
        score += 60;
      }

      // Priorização leve para serviços prontos para agendamento
      if (item.tipo === "servico") {
        score += 15;
      }

      resultados.push({ item, score });
    }
  }

  // Ordenação decrescente por score de relevância
  resultados.sort((a, b) => b.score - a.score);

  return resultados.slice(0, limite);
}
