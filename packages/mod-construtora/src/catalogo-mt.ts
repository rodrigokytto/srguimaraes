import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export interface ItemCatalogoMt {
  id: string;
  codigo: string;
  tipo: "material" | "servico";
  descricao: string;
  categoria: string;
  unidade: string;
  precoReferenciaCentavos: number;
  politicaMarca: "sem_marca" | "marcas_homologadas" | "marca_obrigatoria";
  marcasHomologadas: string[];
  marcaSugerida: string;
  especificacaoTecnica: string;
  ncm: string;
  cest: string;
  cfopPadrao: string;
  origem: number;
  tipoSped: string;
  aliquotaIcmsMt: number;
  sujeitoIcmsSt: boolean;
  fethabAplicavel: boolean;
  cstPis: string;
  aliquotaPis: number;
  cstCofins: string;
  aliquotaCofins: number;
  ufReferencia: string;
  codigoServicoLc116?: string;
  aliquotaIssqnTangara?: number;
  retencaoIssqnTomador?: boolean;
  cnaeFiscal?: string;
  retencaoInss?: number;
  codigoCaixa?: string;
  perdaTecnicaPadrao?: number;
  precoNaoDesoneradoCentavos?: number;
  estoqueMinimo?: number;
  pontoPedido?: number;
  origemRegistro?: string;
  mesReferencia?: string;
}

export interface FiltroCatalogoMt {
  termo?: string;
  categoria?: string;
  tipo?: "todos" | "material" | "servico";
  politicaMarca?: "todas" | "sem_marca" | "marcas_homologadas" | "marca_obrigatoria";
  sujeitoIcmsSt?: boolean;
  fethabAplicavel?: boolean;
  pagina?: number;
  limite?: number;
}

export interface ResultadoCatalogoMt {
  itens: ItemCatalogoMt[];
  total: number;
  pagina: number;
  totalPaginas: number;
  categorias: string[];
}

let catalogoCache: ItemCatalogoMt[] | null = null;
let jaAvisouCatalogoAusente = false;
let diretorioCatalogo: string | null = null;
let composicoesOficiaisCache: ItemCatalogoMt[] | null = null;

/** Códigos de serviço vieram do Excel como fórmula: =HYPERLINK(...MATCH(98522,...),98522). Devolve "98522". */
export function numeroComposicao(valor: string): string {
  if (!valor.includes("HYPERLINK")) return valor;
  const m = valor.match(/MATCH\((\d+)/) ?? valor.match(/\((\d+)\)$/);
  return m ? m[1]! : "";
}

function sanearCodigos(itens: ItemCatalogoMt[]): ItemCatalogoMt[] {
  for (const i of itens) {
    const n = numeroComposicao(i.codigo);
    if (n !== i.codigo) {
      i.codigo = n ? `SINAPI-${n.padStart(8, "0")}` : "";
      if (i.codigoCaixa !== undefined) i.codigoCaixa = n;
      if (i.id.includes("HYPERLINK")) i.id = n ? `SRV-${n}` : i.id;
      if (i.especificacaoTecnica?.includes("HYPERLINK")) {
        i.especificacaoTecnica = i.especificacaoTecnica.replace(/=HYPERLINK\(.*?,\d+\)/, n);
      }
    }
  }
  return itens;
}

type PrecoOficial = [number, number, string?, string?, "c"?];

/** Termos significativos de uma descrição (sem acento, sem plural simples, sem unidades/pontuação). */
function termosDescricao(desc: string): string[] {
  return desc
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/x/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .split(" ")
    .filter(
      (t) => t.length > 2 && !["para", "com", "dos", "das", "por", "tipo", "cm", "mm", "kg", "litros"].includes(t),
    )
    .map((t) => (t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t));
}

/**
 * Um código SINAPI (insumo ou composição) só vale para o item do catálogo se descrever o mesmo produto:
 * mesma cabeça do sintagma ("tinta" não é "pintura", "perfil" não é "emboço") ou um termo contido no outro.
 */
export function mesmoProduto(descricaoCatalogo: string, descricaoSinapi: string | undefined): boolean {
  if (!descricaoSinapi) return true;
  const a = termosDescricao(descricaoCatalogo);
  const b = termosDescricao(descricaoSinapi);
  if (a.length === 0 || b.length === 0) return true;
  const [ca, cb] = [a[0] ?? "", b[0] ?? ""];
  if (ca === cb || ca.startsWith(cb) || cb.startsWith(ca)) return true;
  const inter = a.filter((t) => b.includes(t)).length;
  return inter / Math.min(a.length, b.length) >= 0.8;
}

/**
 * A expansão do catálogo nacional herdou números (código Caixa) que coincidem com códigos SINAPI de
 * outros produtos (893 itens). Limpa esses códigos para o item não herdar preço/código SINAPI errado.
 */
function sanearCodigosSinapiColididos(
  itens: ItemCatalogoMt[],
  oficiais: { itens: Record<string, PrecoOficial> } | null,
  composicoes: [string, string][],
): number {
  const descComp = new Map(composicoes);
  let corrigidos = 0;
  for (const i of itens) {
    const chave = (i.codigoCaixa ?? "").trim();
    if (!chave) continue;
    const sinapi = oficiais?.itens[chave];
    const descSinapi = Array.isArray(sinapi) ? sinapi[2] : descComp.get(chave);
    if (!descSinapi || mesmoProduto(i.descricao, descSinapi)) continue;
    i.codigoCaixa = undefined;
    if (/^SINAPI-0*\d+$/.test(i.codigo)) i.codigo = "";
    corrigidos++;
  }
  return corrigidos;
}

const precosOficiaisCache = new Map<string, { ref: string; itens: Record<string, PrecoOficial> } | null>();

/**
 * Relatório oficial de preços SINAPI-MT (arquivo `sinapi-mt-oficial.json` ao lado do catálogo).
 * Substitui os preços de referência quando o código do item (código Caixa) consta no relatório.
 */
export function carregarPrecosOficiaisSinapiMt(diretorio: string) {
  if (precosOficiaisCache.has(diretorio)) return precosOficiaisCache.get(diretorio) ?? null;
  let achado: { ref: string; itens: Record<string, PrecoOficial> } | null = null;
  try {
    const parsed = JSON.parse(readFileSync(join(diretorio, "sinapi-mt-oficial.json"), "utf-8")) as {
      ref?: string;
      itens?: Record<string, PrecoOficial>;
    };
    if (parsed.itens && typeof parsed.itens === "object")
      achado = { ref: String(parsed.ref ?? ""), itens: parsed.itens };
  } catch {
    achado = null;
  }
  precosOficiaisCache.set(diretorio, achado);
  return achado;
}

/** Aplica os preços oficiais SINAPI-MT. Devolve quantos itens foram atualizados. */
export function aplicarPrecosOficiais<
  T extends {
    codigo: string;
    codigoCaixa?: string;
    descricao: string;
    unidade: string;
    precoReferenciaCentavos: number;
    precoNaoDesoneradoCentavos?: number;
    origemRegistro?: string;
    mesReferencia?: string;
    ufReferencia?: string;
  },
>(itens: T[], oficiais: { ref: string; itens: Record<string, PrecoOficial> } | null): number {
  if (!oficiais) return 0;
  const [ano, mes] = oficiais.ref.split("-");
  const mesRef = ano && mes ? `${mes}/${ano}` : "10/2026";
  let atualizados = 0;
  for (const i of itens) {
    const chave = (i.codigoCaixa ?? "").trim() || numeroComposicao(i.codigo).replace(/^SINAPI-0*/, "");
    const p = oficiais.itens[chave];
    if (!p || !Array.isArray(p)) continue;
    // Nunca herdar o preço oficial de outro produto ("Olho Mágico" com código 88489 = pintura m²).
    if (!mesmoProduto(i.descricao, p[2])) continue;
    // Só o preço muda: a descrição do catálogo já é a casada com as planilhas dos projetos.
    const [desonerado, naoDesonerado, _descricao, _unidade, calculado] = p;
    i.precoReferenciaCentavos = desonerado;
    i.precoNaoDesoneradoCentavos = naoDesonerado;
    i.origemRegistro = calculado
      ? `SINAPI_MT_${oficiais.ref}_DESONERADO_COMPOSICAO_CALCULADA`
      : `SINAPI_MT_${oficiais.ref}_DESONERADO`;
    i.mesReferencia = mesRef;
    i.ufReferencia = "MT";
    atualizados++;
  }
  return atualizados;
}

/**
 * Composições SINAPI-MT com custo oficial que não estão no catálogo base (alvenaria por m², emboço,
 * chapisco, telhado, pintura...). São serviços: perda 0, sem marca e sem fornecedor fictício.
 */
export function carregarComposicoesOficiaisSinapiMt(): ItemCatalogoMt[] {
  if (composicoesOficiaisCache) return composicoesOficiaisCache;
  carregarCatalogo();
  composicoesOficiaisCache = [];
  if (!diretorioCatalogo) return composicoesOficiaisCache;
  try {
    const parsed = JSON.parse(readFileSync(join(diretorioCatalogo, "sinapi-mt-composicoes.json"), "utf-8")) as {
      ref?: string;
      itens?: [string, string, string, number, number][];
    };
    const ref = String(parsed.ref ?? "2026-10");
    const [ano, mes] = ref.split("-");
    composicoesOficiaisCache = (parsed.itens ?? []).map(([codigo, descricao, unidade, sd, cd]) => ({
      id: `COMP-SINAPI-${codigo}`,
      codigo: `SINAPI-${codigo.padStart(8, "0")}`,
      codigoCaixa: codigo,
      tipo: "servico" as const,
      descricao,
      categoria: "Serviços SINAPI-MT (composições)",
      unidade,
      precoReferenciaCentavos: sd,
      precoNaoDesoneradoCentavos: cd,
      perdaTecnicaPadrao: 0,
      politicaMarca: "sem_marca" as const,
      marcaSugerida: "",
      marcasHomologadas: [],
      especificacaoTecnica: descricao,
      ncm: "",
      cest: "",
      cfopPadrao: "1.102",
      origem: 0,
      tipoSped: "00",
      aliquotaIcmsMt: 0,
      sujeitoIcmsSt: false,
      fethabAplicavel: false,
      cstPis: "01",
      aliquotaPis: 1.65,
      cstCofins: "01",
      aliquotaCofins: 7.6,
      ufReferencia: "MT",
      origemRegistro: `SINAPI_MT_${ref}_COMPOSICAO_DESONERADO`,
      mesReferencia: `${mes}/${ano}`,
    }));
  } catch {
    composicoesOficiaisCache = [];
  }
  return composicoesOficiaisCache;
}

function lerComposicoesCruas(diretorio: string): [string, string][] {
  try {
    const parsed = JSON.parse(readFileSync(join(diretorio, "sinapi-mt-composicoes.json"), "utf-8")) as {
      itens?: [string, string][];
    };
    return (parsed.itens ?? []).map((x) => [String(x[0]), String(x[1])]);
  } catch {
    return [];
  }
}

let insumosOficiaisCache: ItemCatalogoMt[] | null = null;

/** Insumos do relatório SINAPI-MT que não estão no catálogo base: pesquisa e preço oficial sem fornecedor fictício. */
export function carregarInsumosOficiaisSinapiMt(): ItemCatalogoMt[] {
  if (insumosOficiaisCache) return insumosOficiaisCache;
  insumosOficiaisCache = [];
  carregarCatalogo();
  if (!diretorioCatalogo) return insumosOficiaisCache;
  const oficiais = carregarPrecosOficiaisSinapiMt(diretorioCatalogo);
  if (!oficiais) return insumosOficiaisCache;
  const [ano, mes] = oficiais.ref.split("-");
  insumosOficiaisCache = Object.entries(oficiais.itens)
    .filter(([, p]) => Array.isArray(p) && p[2] && !p[4])
    .map(([codigo, [sd, cd, descricao, unidade]]) => ({
      id: `INS-SINAPI-${codigo}`,
      codigo: `SINAPI-${codigo.padStart(8, "0")}`,
      codigoCaixa: codigo,
      tipo: "material" as const,
      descricao: String(descricao ?? ""),
      categoria: "Insumos SINAPI-MT (oficiais)",
      unidade: String(unidade ?? "UN"),
      precoReferenciaCentavos: sd,
      precoNaoDesoneradoCentavos: cd,
      perdaTecnicaPadrao: 0,
      politicaMarca: "sem_marca" as const,
      marcaSugerida: "",
      marcasHomologadas: [],
      especificacaoTecnica: String(descricao ?? ""),
      ncm: "",
      cest: "",
      cfopPadrao: "1.102",
      origem: 0,
      tipoSped: "00",
      aliquotaIcmsMt: 0,
      sujeitoIcmsSt: false,
      fethabAplicavel: false,
      cstPis: "01",
      aliquotaPis: 1.65,
      cstCofins: "01",
      aliquotaCofins: 7.6,
      ufReferencia: "MT",
      origemRegistro: `SINAPI_MT_${oficiais.ref}_DESONERADO_INSUMO`,
      mesReferencia: `${mes}/${ano}`,
    }));
  return insumosOficiaisCache;
}

export function carregarCatalogo(): ItemCatalogoMt[] {
  if (catalogoCache && catalogoCache.length > 0) return catalogoCache;
  try {
    // Tenta caminho relativo ao pacote mod-construtora
    // Caminhos relativos ao próprio módulo (funciona no CI, no Render e no bundle dist/servidor.mjs).
    const relativosAoModulo = ["./dados", "../dados", "../../dados", "../../../dados", "../../../../dados"].map((r) => {
      try {
        return fileURLToPath(new URL(`${r}/catalogo-materiais-mt.json`, import.meta.url));
      } catch {
        return "";
      }
    });
    const caminhos = [
      ...relativosAoModulo,
      join(process.cwd(), "packages/mod-construtora/dados/catalogo-materiais-mt.json"),
      join(process.cwd(), "dados/catalogo-materiais-mt.json"),
      join(process.cwd(), "site/dados/catalogo-materiais-mt.json"),
      join(process.cwd(), "apps/site-imobiliaria/public/dados/catalogo-materiais-mt.json"),
      join(process.cwd(), "apps/site-imobiliaria/dist/dados/catalogo-materiais-mt.json"),
      process.env.SITE_DIR ? join(process.env.SITE_DIR, "dados/catalogo-materiais-mt.json") : "",
      "/app/dados/catalogo-materiais-mt.json",
      "/app/site/dados/catalogo-materiais-mt.json",
      "/home/ubuntu/srguimaraes/packages/mod-construtora/dados/catalogo-materiais-mt.json",
      "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-mt.json",
      "/home/ubuntu/Imob_facil/packages/mod-construtora/dados/catalogo-materiais-mt.json",
      "/home/ubuntu/Imob_facil/apps/site-imobiliaria/public/dados/catalogo-materiais-mt.json",
      "/home/ubuntu/imob-facil/packages/mod-construtora/dados/catalogo-materiais-mt.json",
      "/home/ubuntu/nossaguimaraes/catalogo-materiais-mt.json",
    ].filter(Boolean);
    let achado = false;
    for (const p of caminhos) {
      if (!p) continue;
      try {
        const conteudo = readFileSync(p, "utf-8");
        const parsed = JSON.parse(conteudo);
        if (Array.isArray(parsed) && parsed.length > 0) {
          catalogoCache = sanearCodigos(parsed);
          diretorioCatalogo = dirname(p);
          const oficiais = carregarPrecosOficiaisSinapiMt(diretorioCatalogo);
          sanearCodigosSinapiColididos(catalogoCache, oficiais, lerComposicoesCruas(diretorioCatalogo));
          aplicarPrecosOficiais(catalogoCache, oficiais);
          achado = true;
          return catalogoCache;
        }
      } catch {
        // tenta proximo caminho
      }
    }
    if (!achado && !jaAvisouCatalogoAusente) {
      jaAvisouCatalogoAusente = true;
      console.error(
        `Catálogo SINAPI-MT não encontrado. Caminhos tentados: ${caminhos.join(", ")} (cwd ${process.cwd()}).`,
      );
    }
  } catch (e) {
    console.error("Falha ao carregar catálogo de materiais MT:", e);
  }
  return [];
}

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function buscarCatalogoMateriais(filtro: FiltroCatalogoMt = {}): ResultadoCatalogoMt {
  const todos = carregarCatalogo();
  const termo = filtro.termo ? normalizar(filtro.termo) : "";
  const cat = filtro.categoria?.trim();
  const tipo = filtro.tipo && filtro.tipo !== "todos" ? filtro.tipo : undefined;
  const pol = filtro.politicaMarca && filtro.politicaMarca !== "todas" ? filtro.politicaMarca : undefined;

  const categoriasSet = new Set<string>();
  for (const item of todos) {
    if (item.categoria) categoriasSet.add(item.categoria);
  }
  const categorias = Array.from(categoriasSet).sort();

  const filtrados = todos.filter((it) => {
    if (tipo && it.tipo !== tipo) return false;
    if (cat && it.categoria !== cat) return false;
    if (filtro.sujeitoIcmsSt !== undefined && it.sujeitoIcmsSt !== filtro.sujeitoIcmsSt) return false;
    if (filtro.fethabAplicavel !== undefined && it.fethabAplicavel !== filtro.fethabAplicavel) return false;
    if (pol && it.politicaMarca !== pol) return false;
    if (termo) {
      const desc = normalizar(it.descricao);
      const cod = normalizar(it.codigo);
      const ncm = normalizar(it.ncm);
      const marcas = it.marcasHomologadas.map(normalizar).join(" ");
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

  return {
    itens: paginados,
    total: filtrados.length,
    pagina,
    totalPaginas,
    categorias,
  };
}

export function obterItemCatalogo(id: string): ItemCatalogoMt | null {
  const todos = carregarCatalogo();
  return todos.find((it) => it.id === id || it.codigo === id) ?? null;
}

export function obterEstatisticasCatalogo() {
  const todos = carregarCatalogo();
  const materiais = todos.filter((it) => it.tipo === "material");
  const servicos = todos.filter((it) => it.tipo === "servico");
  const comSt = todos.filter((it) => it.sujeitoIcmsSt);
  const comFethab = todos.filter((it) => it.fethabAplicavel);
  const semMarca = todos.filter((it) => it.politicaMarca === "sem_marca");
  const marcasHomologadas = todos.filter((it) => it.politicaMarca === "marcas_homologadas");
  const marcaObrigatoria = todos.filter((it) => it.politicaMarca === "marca_obrigatoria");

  return {
    totalItens: todos.length,
    totalMateriais: materiais.length,
    totalServicos: servicos.length,
    sujeitoIcmsSt: comSt.length,
    fethabMt: comFethab.length,
    politicaMarcas: {
      semMarca: semMarca.length,
      marcasHomologadas: marcasHomologadas.length,
      marcaObrigatoria: marcaObrigatoria.length,
    },
    aliquotaIcmsPadraoMt: 17.0,
    aliquotaIssqnTangaraPadrao: 3.0,
    fonteOficial: "SINAPI-MT / SEFAZ-MT / Legislação Tributária Federal e Estadual",
    atualizadoEm: "2026-11-09",
  };
}
