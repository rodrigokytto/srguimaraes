import { readFileSync } from "node:fs";
import { join } from "node:path";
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
