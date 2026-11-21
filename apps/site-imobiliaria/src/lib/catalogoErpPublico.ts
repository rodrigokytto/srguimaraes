import type { CategoriaResolve, ServicoResolve } from "./catalogoServicosStorage";

export type TipoItemCatalogoErp = "produto" | "material" | "servico";

/** DTO deliberadamente público: não contém status, disponibilidade ou qualquer dado fiscal. */
export interface ItemCatalogoErpPublico {
  id: string;
  sku: string;
  nome: string;
  tipo: TipoItemCatalogoErp;
  descricao: string;
  categoria: string;
  marca: string;
  modelo: string;
  unidade: string;
  preco: number;
  caracteristicas: string;
  imagemUrl: string;
  duracaoMinutos: number;
  garantiaMeses: number;
}

export interface RespostaCatalogoErpPublico {
  itens: ItemCatalogoErpPublico[];
}

/** Campos do contrato ERP necessários para o PDV autenticado. O restante não é carregado na UI. */
export interface ItemCatalogoErp {
  id: string;
  sku: string;
  nome: string;
  tipo: TipoItemCatalogoErp;
  status: "rascunho" | "ativo" | "inativo";
  descricao: string;
  categoria: string;
  codigoBarras: string;
  unidade: string;
  preco: number;
  disponivelPdv: boolean;
  empresaId: string;
  versao: number;
  pendenciasFiscais: string[];
}

export interface RespostaCatalogoErp {
  empresaId: string;
  empresaNome: string;
  podeEditar: boolean;
  modo: "postgres" | "memoria";
  itens: ItemCatalogoErp[];
}

export interface ServicoResolveCatalogoErp extends ServicoResolve {
  origemLabel: "Catálogo ERP";
  imagemUrl?: string;
  sku?: string;
  garantiaMeses?: number;
}

const CATEGORIAS_RESOLVE: CategoriaResolve[] = [
  "poco_bomba",
  "climatizacao",
  "telhados_calhas",
  "limpeza_pressao",
  "seguranca",
  "eletrica",
  "hidraulica",
  "alvenaria",
  "pintura",
  "montagem",
  "decks_madeira",
  "marcenaria",
  "materiais_madeira",
  "gesso_drywall",
  "vidros_esquadrias",
  "jardinagem_lotes",
  "desentupimento_fossas",
  "diarias",
  "outros",
  "sinapi_obras",
  "sinapi_materiais",
];

function normalizarCategoria(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Mantém categorias conhecidas; categoria ERP desconhecida permanece honestamente em "outros". */
export function mapearCategoriaCatalogoErp(categoria: string): CategoriaResolve {
  const normalizada = normalizarCategoria(categoria);
  if (CATEGORIAS_RESOLVE.includes(normalizada as CategoriaResolve)) {
    return normalizada as CategoriaResolve;
  }

  const aliases: Record<string, CategoriaResolve> = {
    servicos: "outros",
    servico: "outros",
    produtos: "outros",
    materiais: "materiais_madeira",
    material: "materiais_madeira",
    hidraulica_predial: "hidraulica",
    eletrica_predial: "eletrica",
    obras: "alvenaria",
    reforma: "alvenaria",
    reformas: "alvenaria",
    climatizacao_ar_condicionado: "climatizacao",
    marcenaria_moveis: "marcenaria",
  };
  return aliases[normalizada] ?? "outros";
}

function numeroValido(valor: number, padrao = 0): number {
  return Number.isFinite(valor) ? valor : padrao;
}

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

function itemPublicoValido(item: unknown): item is ItemCatalogoErpPublico {
  if (!item || typeof item !== "object") return false;
  const candidato = item as Partial<ItemCatalogoErpPublico>;
  return typeof candidato.id === "string" && typeof candidato.nome === "string" && typeof candidato.tipo === "string";
}

/** Uma chamada por acionamento: sem polling e sem fallback de mock. */
export async function buscarCatalogoErpPublico(
  site: string,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<ItemCatalogoErpPublico[]> {
  const resposta = await fetcher(`/api/loja-resolve/catalogo?site=${encodeURIComponent(site)}`, { signal });
  const corpo = (await resposta.json().catch(() => ({}))) as Partial<RespostaCatalogoErpPublico> & { erro?: string };
  if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível carregar o catálogo ERP da loja.");
  if (!Array.isArray(corpo.itens)) throw new Error("Resposta inválida do catálogo ERP da loja.");
  return corpo.itens.filter(itemPublicoValido);
}

export function converterItemCatalogoErpParaServico(item: ItemCatalogoErpPublico): ServicoResolveCatalogoErp {
  const categoria = mapearCategoriaCatalogoErp(texto(item.categoria));
  const categoriaOriginal = texto(item.categoria);
  const detalhes = [
    texto(item.descricao),
    texto(item.marca) && `Marca: ${texto(item.marca)}`,
    texto(item.modelo) && `Modelo: ${texto(item.modelo)}`,
    texto(item.caracteristicas) && `Características: ${texto(item.caracteristicas)}`,
  ].filter(Boolean);
  const nome = texto(item.nome) || texto(item.sku) || "Item do Catálogo ERP";
  const unidade = texto(item.unidade);
  const duracao = numeroValido(item.duracaoMinutos);
  const garantia = numeroValido(item.garantiaMeses);

  return {
    id: item.id,
    categoria,
    categoriaNome: categoriaOriginal ? `Catálogo ERP · ${categoriaOriginal}` : "Catálogo ERP",
    titulo: nome,
    descricao: detalhes.join(" · ") || "Item publicado no Catálogo ERP.",
    incluso: [
      texto(item.sku) ? `SKU: ${texto(item.sku)}` : "SKU não informado",
      unidade ? `Unidade: ${unidade}` : "Unidade não informada",
      item.tipo === "servico" ? "Serviço cadastrado no Catálogo ERP" : "Mercadoria cadastrada no Catálogo ERP",
      garantia > 0 ? `Garantia informada: ${garantia} ${garantia === 1 ? "mês" : "meses"}` : "Garantia não informada",
    ],
    tempoEstimado: duracao > 0 ? `${duracao} min` : "Prazo sob consulta",
    preco: numeroValido(item.preco),
    tipoPreco: "fixo",
    // O DTO público não oferece classificação fiscal; não inferir nem exibir valores-padrão.
    ncm: "",
    lc116: "",
    cnae: "",
    cfop: "",
    issqn: undefined,
    unidade: unidade || undefined,
    codigoFiscal: "",
    origemTipo: "outros",
    origemLabel: "Catálogo ERP",
    imagemUrl: texto(item.imagemUrl) || undefined,
    sku: texto(item.sku) || undefined,
    garantiaMeses: garantia || undefined,
    tags: [texto(item.sku), texto(item.marca), texto(item.modelo), categoriaOriginal].filter(Boolean),
  };
}

/** O backend já entrega o catálogo filtrado; este filtro é uma barreira adicional de segurança no cliente. */
export function selecionarItensCatalogoErpParaPdv(itens: ItemCatalogoErp[]): ItemCatalogoErp[] {
  return itens
    .filter(
      (item) =>
        item.status === "ativo" &&
        item.disponivelPdv &&
        (item.tipo === "produto" || item.tipo === "material") &&
        Array.isArray(item.pendenciasFiscais),
    )
    .map((item) => ({
      ...item,
      codigoBarras: item.codigoBarras || "",
    }));
}

export function identificadorBipagemCatalogoErp(item: Pick<ItemCatalogoErp, "codigoBarras" | "sku">): string {
  return texto(item?.codigoBarras) || texto(item?.sku);
}
