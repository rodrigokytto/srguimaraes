import type { DadosItemCatalogo, ItemCatalogoErp } from "../../../api/src/erp-catalogo-modelo.ts";

/**
 * Cópia explícita dos campos do contrato de escrita. Metadados do servidor
 * (id, versão, tenant, saldo e datas) nunca entram no body de edição.
 */
export function cloneDadosItemCatalogo(source: DadosItemCatalogo): DadosItemCatalogo {
  return {
    sku: source.sku,
    nome: source.nome,
    tipo: source.tipo,
    status: source.status,
    descricao: source.descricao,
    categoria: source.categoria,
    marca: source.marca,
    fabricante: source.fabricante,
    modelo: source.modelo,
    referencia: source.referencia,
    codigoBarras: source.codigoBarras,
    unidade: source.unidade,
    preco: source.preco,
    custo: source.custo,
    controlarEstoque: source.controlarEstoque,
    estoqueMinimo: source.estoqueMinimo,
    localEstoque: source.localEstoque,
    fornecedor: source.fornecedor,
    pesoKg: source.pesoKg,
    larguraCm: source.larguraCm,
    alturaCm: source.alturaCm,
    comprimentoCm: source.comprimentoCm,
    garantiaMeses: source.garantiaMeses,
    duracaoMinutos: source.duracaoMinutos,
    caracteristicas: source.caracteristicas,
    imagemUrl: source.imagemUrl,
    publicarLoja: source.publicarLoja,
    disponivelPdv: source.disponivelPdv,
    fiscal: { ...source.fiscal },
  };
}

export function prepararDuplicacaoItemCatalogo(source: DadosItemCatalogo & { id: string }) {
  const dados = cloneDadosItemCatalogo(source);
  return {
    dados: {
      ...dados,
      sku: "",
      codigoBarras: "",
      status: "rascunho" as const,
      publicarLoja: false,
      disponivelPdv: false,
      fiscal: {
        ...dados.fiscal,
        gtinTributavel: "",
        revisadoContador: false,
      },
    },
    duplicadoDe: source.id,
  };
}

export type FiltroFiscalCatalogo = "todos" | "com_pendencias" | "sem_pendencias" | "revisado" | "pendente_revisao";
export type FiltroEstoqueCatalogo = "todos" | "zerado" | "baixo" | "disponivel" | "negativo";

export function filtrarItensCatalogoErp(
  itens: ItemCatalogoErp[],
  termo: string,
  filtroTipo: string,
  filtroStatus: string,
  filtroFiscal: FiltroFiscalCatalogo = "todos",
  filtroEstoque: FiltroEstoqueCatalogo = "todos",
): ItemCatalogoErp[] {
  const busca = termo.trim().toLocaleLowerCase("pt-BR");
  return itens.filter((item) => {
    if (filtroTipo !== "todos" && item.tipo !== filtroTipo) return false;
    if (filtroStatus !== "todos" && item.status !== filtroStatus) return false;
    if (filtroFiscal === "com_pendencias" && item.pendenciasFiscais.length === 0) return false;
    if (filtroFiscal === "sem_pendencias" && item.pendenciasFiscais.length > 0) return false;
    if (filtroFiscal === "revisado" && !item.fiscal.revisadoContador) return false;
    if (filtroFiscal === "pendente_revisao" && item.fiscal.revisadoContador) return false;

    if (filtroEstoque === "zerado" && item.estoqueAtual !== 0) return false;
    if (filtroEstoque === "baixo" && !(item.estoqueAtual > 0 && item.estoqueAtual <= item.estoqueMinimo)) return false;
    if (filtroEstoque === "disponivel" && item.estoqueAtual <= item.estoqueMinimo) return false;
    if (filtroEstoque === "negativo" && item.estoqueAtual >= 0) return false;

    if (!busca) return true;
    return [item.sku, item.nome, item.marca].some((campo) => (campo || "").toLocaleLowerCase("pt-BR").includes(busca));
  });
}

export function gerarCsvCatalogoErp(itens: ItemCatalogoErp[]): string {
  const cabecalho = [
    "SKU",
    "Nome",
    "Tipo",
    "Marca",
    "Preço (R$)",
    "Custo (R$)",
    "Estoque Atual",
    "Estoque Mínimo",
    "Unidade",
    "Status",
    "Revisão Contador",
    "Pendências Fiscais",
    "NCM",
    "Origem",
    "CFOP",
    "CST ICMS",
  ];
  const linhas = itens.map((item) => [
    `"${(item.sku || "").replace(/"/g, '""')}"`,
    `"${(item.nome || "").replace(/"/g, '""')}"`,
    item.tipo,
    `"${(item.marca || "").replace(/"/g, '""')}"`,
    (item.preco / 100).toFixed(2).replace(".", ","),
    (item.custo / 100).toFixed(2).replace(".", ","),
    item.estoqueAtual,
    item.estoqueMinimo,
    item.unidade,
    item.status,
    item.fiscal.revisadoContador ? "Sim" : "Não",
    item.pendenciasFiscais.length,
    `"${(item.fiscal.ncm || "").replace(/"/g, '""')}"`,
    `"${(item.fiscal.origem || "").replace(/"/g, '""')}"`,
    `"${(item.fiscal.cfopInterno || "").replace(/"/g, '""')}"`,
    `"${(item.fiscal.cstIcms || "").replace(/"/g, '""')}"`,
  ]);
  return `\uFEFF${cabecalho.join(";")}\n${linhas.map((l) => l.join(";")).join("\n")}`;
}
