import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface ItemCatalogoBrasil {
  id: string;
  codigo: string;
  codigoCaixa: string;
  tipo: "material" | "servico";
  categoria: string;
  descricao: string;
  unidade: string;
  especificacaoTecnica: string;
  ncm: string;
  cest: string;
  cfopPadrao: string;
  origem: number;
  tipoSped: string;
  perdaTecnicaPadrao: number;
  precoReferenciaCentavos: number;
  precoNaoDesoneradoCentavos: number;
  mesReferencia: string;
  ufReferencia: string;
  politicaMarca: "sem_marca" | "marcas_homologadas" | "marca_obrigatoria";
  marcaSugerida: string;
  marcasHomologadas: string[];
  aliquotaIcmsPadrao: number;
  sujeitoIcmsSt: boolean;
  cstPis: string;
  aliquotaPis: number;
  cstCofins: string;
  aliquotaCofins: number;

  // Campos calculados dinamicamente quando uma UF é selecionada
  precoAjustadoUfCentavos?: number;
  aliquotaIcmsUf?: number;
  fatorRegionalUf?: number;
  regiaoUf?: string;
  difalEstimadoPct?: number;
}

export interface FatorRegionalInfo {
  fator: number;
  icms: number;
  regiao: "Sudeste" | "Sul" | "Centro-Oeste" | "Nordeste" | "Norte";
}

export const FATORES_REGIONAL_UF: Record<string, FatorRegionalInfo> = {
  SP: { fator: 0.98, icms: 18, regiao: "Sudeste" },
  RJ: { fator: 1.03, icms: 20, regiao: "Sudeste" },
  MG: { fator: 0.99, icms: 18, regiao: "Sudeste" },
  ES: { fator: 1.01, icms: 17, regiao: "Sudeste" },
  PR: { fator: 0.97, icms: 19.5, regiao: "Sul" },
  SC: { fator: 0.99, icms: 17, regiao: "Sul" },
  RS: { fator: 1.02, icms: 17, regiao: "Sul" },
  DF: { fator: 1.04, icms: 20, regiao: "Centro-Oeste" },
  GO: { fator: 1.02, icms: 19, regiao: "Centro-Oeste" },
  MT: { fator: 1.08, icms: 17, regiao: "Centro-Oeste" },
  MS: { fator: 1.05, icms: 17, regiao: "Centro-Oeste" },
  BA: { fator: 1.01, icms: 20.5, regiao: "Nordeste" },
  PE: { fator: 1.02, icms: 20.5, regiao: "Nordeste" },
  CE: { fator: 1.03, icms: 20, regiao: "Nordeste" },
  RN: { fator: 1.04, icms: 18, regiao: "Nordeste" },
  PB: { fator: 1.03, icms: 18, regiao: "Nordeste" },
  AL: { fator: 1.05, icms: 19, regiao: "Nordeste" },
  SE: { fator: 1.04, icms: 19, regiao: "Nordeste" },
  PI: { fator: 1.06, icms: 21, regiao: "Nordeste" },
  MA: { fator: 1.07, icms: 22, regiao: "Nordeste" },
  PA: { fator: 1.12, icms: 19, regiao: "Norte" },
  AM: { fator: 1.15, icms: 20, regiao: "Norte" },
  RO: { fator: 1.09, icms: 19.5, regiao: "Norte" },
  TO: { fator: 1.06, icms: 20, regiao: "Norte" },
  AC: { fator: 1.18, icms: 19, regiao: "Norte" },
  AP: { fator: 1.16, icms: 18, regiao: "Norte" },
  RR: { fator: 1.2, icms: 20, regiao: "Norte" },
};

export interface FiltroCatalogoBrasil {
  termo?: string;
  categoria?: string;
  tipo?: "todos" | "material" | "servico";
  uf?: string; // Ex: "SP", "RJ", "MG", "MT", "BA", etc.
  marca?: string; // Filtro por marca homologada ou sugerida
  politicaMarca?: "todas" | "sem_marca" | "marcas_homologadas" | "marca_obrigatoria";
  sujeitoIcmsSt?: boolean;
  pagina?: number;
  limite?: number;
}

export interface ResultadoCatalogoBrasil {
  itens: ItemCatalogoBrasil[];
  total: number;
  pagina: number;
  totalPaginas: number;
  categorias: string[];
  ufConsultada: string;
  fatorRegionalAplicado: number;
}

let catalogoBrasilCache: ItemCatalogoBrasil[] | null = null;

export function carregarCatalogoBrasil(): ItemCatalogoBrasil[] {
  if (catalogoBrasilCache && catalogoBrasilCache.length > 0) return catalogoBrasilCache;
  try {
    const caminhos = [
      join(process.cwd(), "packages/mod-construtora/dados/catalogo-materiais-brasil.json"),
      join(process.cwd(), "dados/catalogo-materiais-brasil.json"),
      join(process.cwd(), "apps/site-imobiliaria/public/dados/catalogo-materiais-brasil.json"),
      join(process.cwd(), "packages/mod-construtora/dados/catalogo-materiais-mt.json"),
      "/home/ubuntu/srguimaraes/packages/mod-construtora/dados/catalogo-materiais-brasil.json",
      "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-brasil.json",
    ].filter(Boolean);

    for (const p of caminhos) {
      try {
        const conteudo = readFileSync(p, "utf-8");
        const parsed = JSON.parse(conteudo);
        if (Array.isArray(parsed) && parsed.length > 0) {
          catalogoBrasilCache = parsed;
          return catalogoBrasilCache;
        }
      } catch {
        // Tenta próximo caminho
      }
    }
  } catch (e) {
    console.error("Falha ao carregar catálogo nacional de materiais Brasil:", e);
  }
  return [];
}

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function buscarCatalogoBrasil(filtro: FiltroCatalogoBrasil = {}): ResultadoCatalogoBrasil {
  const todos = carregarCatalogoBrasil();
  const termo = filtro.termo ? normalizar(filtro.termo) : "";
  const cat = filtro.categoria?.trim();
  const tipo = filtro.tipo && filtro.tipo !== "todos" ? filtro.tipo : undefined;
  const pol = filtro.politicaMarca && filtro.politicaMarca !== "todas" ? filtro.politicaMarca : undefined;
  const ufDesejada = (filtro.uf || "SP").toUpperCase().trim();
  const uf = ufDesejada in FATORES_REGIONAL_UF ? ufDesejada : "SP";
  const infoUf = FATORES_REGIONAL_UF[uf] ?? { fator: 1.0, icms: 18, regiao: "Sudeste" };

  const categoriasSet = new Set<string>();
  for (const item of todos) {
    if (item.categoria) categoriasSet.add(item.categoria);
  }
  const categorias = Array.from(categoriasSet).sort();

  const filtrados = todos.filter((it) => {
    if (tipo && it.tipo !== tipo) return false;
    if (cat && it.categoria !== cat) return false;
    if (filtro.sujeitoIcmsSt !== undefined && it.sujeitoIcmsSt !== filtro.sujeitoIcmsSt) return false;
    if (pol && it.politicaMarca !== pol) return false;
    if (filtro.marca) {
      const mNorm = normalizar(filtro.marca);
      const temMarca =
        (it.marcasHomologadas || []).some((m) => normalizar(m).includes(mNorm)) ||
        normalizar(it.marcaSugerida || "").includes(mNorm);
      if (!temMarca) return false;
    }
    if (termo) {
      const desc = normalizar(it.descricao);
      const cod = normalizar(it.codigo);
      const ncm = normalizar(it.ncm);
      const marcas = (it.marcasHomologadas || []).map(normalizar).join(" ");
      if (!desc.includes(termo) && !cod.includes(termo) && !ncm.includes(termo) && !marcas.includes(termo)) {
        return false;
      }
    }
    return true;
  });

  const limite = Math.max(1, Math.min(filtro.limite ?? 30, 100));
  const pagina = Math.max(1, filtro.pagina ?? 1);
  const offset = (pagina - 1) * limite;
  const paginados = filtrados.slice(offset, offset + limite);
  const totalPaginas = Math.ceil(filtrados.length / limite) || 1;

  // Aplica enriquecimento com dados da UF solicitada
  const enriquecidos = paginados.map((it) => {
    const precoAjustado = Math.round(it.precoReferenciaCentavos * infoUf.fator);
    // DIFAL interestadual (origem SP 7% vs interna da UF)
    const difal = Math.max(0, infoUf.icms - 7);
    return {
      ...it,
      precoAjustadoUfCentavos: precoAjustado,
      aliquotaIcmsUf: infoUf.icms,
      fatorRegionalUf: infoUf.fator,
      regiaoUf: infoUf.regiao,
      difalEstimadoPct: difal,
    };
  });

  return {
    itens: enriquecidos,
    total: filtrados.length,
    pagina,
    totalPaginas,
    categorias,
    ufConsultada: uf,
    fatorRegionalAplicado: infoUf.fator,
  };
}

export function obterItemCatalogoBrasil(idOuCodigo: string, uf = "SP"): ItemCatalogoBrasil | null {
  const todos = carregarCatalogoBrasil();
  const it = todos.find((x) => x.id === idOuCodigo || x.codigo === idOuCodigo || x.codigoCaixa === idOuCodigo);
  if (!it) return null;
  const ufNorm = uf.toUpperCase().trim() in FATORES_REGIONAL_UF ? uf.toUpperCase().trim() : "SP";
  const infoUf = FATORES_REGIONAL_UF[ufNorm] ?? { fator: 1.0, icms: 18, regiao: "Sudeste" };
  const precoAjustado = Math.round(it.precoReferenciaCentavos * infoUf.fator);
  return {
    ...it,
    precoAjustadoUfCentavos: precoAjustado,
    aliquotaIcmsUf: infoUf.icms,
    fatorRegionalUf: infoUf.fator,
    regiaoUf: infoUf.regiao,
    difalEstimadoPct: Math.max(0, infoUf.icms - 7),
  };
}

export function obterEstatisticasCatalogoBrasil() {
  const todos = carregarCatalogoBrasil();
  const porCategoria: Record<string, number> = {};
  const marcasSet = new Set<string>();
  let totalMateriais = 0;
  let totalServicos = 0;
  for (const it of todos) {
    porCategoria[it.categoria] = (porCategoria[it.categoria] || 0) + 1;
    if (it.tipo === "servico") totalServicos++;
    else totalMateriais++;
    for (const m of it.marcasHomologadas || []) {
      if (m && m.length > 1) marcasSet.add(m);
    }
  }
  return {
    totalItens: todos.length,
    totalMateriais,
    totalServicos,
    totalCategorias: Object.keys(porCategoria).length,
    totalMarcasHomologadas: marcasSet.size,
    porCategoria,
    ufsSuportadas: Object.keys(FATORES_REGIONAL_UF),
    mesReferencia: "12/2026",
    fonte: "SINAPI / Caixa Econômica Federal / IBGE / Guimarães Construtora",
  };
}

export function listarMarcasHomologadasCatalogo(): { marca: string; totalItens: number }[] {
  const todos = carregarCatalogoBrasil();
  const contagem: Record<string, number> = {};
  for (const it of todos) {
    for (const m of it.marcasHomologadas || []) {
      if (m && m.length > 1) {
        contagem[m] = (contagem[m] || 0) + 1;
      }
    }
  }
  return Object.entries(contagem)
    .map(([marca, totalItens]) => ({ marca, totalItens }))
    .sort((a, b) => b.totalItens - a.totalItens);
}
