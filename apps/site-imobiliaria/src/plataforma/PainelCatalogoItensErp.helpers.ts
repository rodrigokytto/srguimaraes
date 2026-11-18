import type { DadosItemCatalogo } from "../../../api/src/erp-catalogo-modelo.ts";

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
