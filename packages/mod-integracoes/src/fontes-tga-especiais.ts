import { readFileSync } from "node:fs";
import { type AnuncioMercado, anuncioMercado, type FonteMercado } from "@plataforma/mod-leiloes";

export interface MetadadosFonteEspecial {
  id: string;
  nome: string;
  empresa: string;
  arquivo: string;
  descricao: string;
}

export const METADADOS_FONTES_ESPECIAIS: MetadadosFonteEspecial[] = [
  {
    id: "remax-tga",
    nome: "Remax Tga Imóveis",
    empresa: "Remax Tga Imóveis (Tangará da Serra)",
    arquivo: "remax-tga-acervo.json",
    descricao: "Catálogo oficial capturado via acervo validado (36 ofertas ativas com bairro, tipologia e valores).",
  },
  {
    id: "moradda",
    nome: "Grupo Moradda",
    empresa: "Grupo Moradda Empreendimentos (Tangará da Serra)",
    arquivo: "moradda-acervo.json",
    descricao:
      "Empreendimentos de alto padrão, loteamentos fechados e obras corporativas mapeadas em Tangará da Serra.",
  },
  {
    id: "bem-mais",
    nome: "Bem Mais Imobiliária",
    empresa: "Bem Mais Imobiliária LTDA (CRECI J 6054)",
    arquivo: "bem-mais-acervo.json",
    descricao: "Carteira homologada de residências, terrenos e locações em Tangará da Serra.",
  },
  {
    id: "versare",
    nome: "Versare Imóveis",
    empresa: "Versare Imóveis (CRECI MT 20440-J)",
    arquivo: "versare-acervo.json",
    descricao: "Acervo de ofertas e lotes residenciais/comerciais estruturados em 27 bairros de Tangará da Serra.",
  },
  {
    id: "habitabem",
    nome: "HabitaBem Imobiliária",
    empresa: "HabitaBem Construtora e Incorporadora (34 anos em Tangará da Serra)",
    arquivo: "habitabem-acervo.json",
    descricao: "Lançamentos imobiliários, condomínios fechados (Alto da Boa Vista) e moradias financiadas.",
  },
  {
    id: "vilar",
    nome: "Vilar Imobiliária",
    empresa: "Vilar Imóveis / Ivan Farias Corretor (CRECI/F 8534)",
    arquivo: "vilar-acervo.json",
    descricao: "Lotes e loteamentos prontos para construir ('Do lote ao pronto') em Tangará da Serra.",
  },
  {
    id: "potencial",
    nome: "Potencial Administradora",
    empresa: "Potencial Administradora LTDA (Desde 1995 em Tangará da Serra)",
    arquivo: "potencial-acervo.json",
    descricao: "Gestão e carteira de locação/venda residencial e comercial no Núcleo Novo Tarumã e Centro.",
  },
];

/**
 * Lê e valida em tempo de execução os dados oficiais capturados para a fonte regional.
 */
export function carregarAcervoEspecial(fonteId: string): AnuncioMercado[] {
  const meta = METADADOS_FONTES_ESPECIAIS.find((m) => m.id === fonteId);
  if (!meta) return [];

  try {
    const conteudo = readFileSync(new URL(`../dados/${meta.arquivo}`, import.meta.url), "utf8");
    const itensBrutos = JSON.parse(conteudo) as unknown[];
    const validados: AnuncioMercado[] = [];
    for (const item of itensBrutos) {
      const parsed = anuncioMercado.safeParse(item);
      if (parsed.success) {
        validados.push(parsed.data);
      }
    }
    return validados;
  } catch {
    return [];
  }
}

/**
 * Cria a instância da FonteMercado para integração no radar regional.
 */
export function criarFonteEspecial(meta: MetadadosFonteEspecial): FonteMercado {
  return {
    id: meta.id,
    nome: `${meta.nome} · acervo de referência (${meta.descricao})`,
    coletar: async () => carregarAcervoEspecial(meta.id),
    coletarDetalhado: async () => {
      const anuncios = carregarAcervoEspecial(meta.id);
      return {
        anuncios,
        cobertura: {
          estado: anuncios.length ? "percorrida" : "parcial",
          paginas: anuncios.length ? 1 : 0,
          descobertos: anuncios.length,
          lidos: anuncios.length,
          semDados: 0,
          falhas: anuncios.length ? 0 : 1,
          limite: anuncios.length,
        },
      };
    },
  };
}

/**
 * Retorna a lista de todas as fontes especiais prontas para o coletor.
 */
export function fontesTgaEspeciais(): FonteMercado[] {
  return METADADOS_FONTES_ESPECIAIS.filter((fonte) => fonte.id !== "potencial").map(criarFonteEspecial);
}
