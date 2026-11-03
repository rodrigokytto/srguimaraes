import { identidadeEntidade } from "./grafo.ts";

export interface ImovelHistorico {
  id: string;
  titulo: string;
  codigo: string;
  status: string;
  atualizadoEm: Date;
  cidade?: string;
  uf?: string;
  bairro?: string;
  tipo?: string;
  precoVenda?: number | null;
  areaConstruida?: number;
  areaTerreno?: number;
}
export interface TransacaoImobiliariaPropria {
  contratoId: string;
  imovelId: string;
  confirmadoEm: string;
  valorNegocioCentavos: number;
}
export interface HistoricoProprio {
  itens: TransacaoImobiliariaPropria[];
  semVinculo: number;
}
export interface FonteHistoricoImobiliario {
  listar(tenant: string, empresa: string): Promise<HistoricoProprio>;
  comprador(
    tenant: string,
    empresa: string,
    contratoId: string,
    autor: string,
  ): Promise<{ contratoId: string; nome: string; pessoaId: string | null; confirmadoEm: string }>;
}
const chave = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Visão operacional da própria empresa. Não coleta compradores externos nem demonstra propriedade registral. */
export function montarGrafoImobiliario(
  tenant: string,
  empresa: string,
  acervo: ImovelHistorico[],
  historico: HistoricoProprio | null,
  financeiro: boolean,
  termo = "",
) {
  const regiao = acervo.filter((i) => chave(i.cidade ?? "") === "tangara da serra" && i.uf?.toUpperCase() === "MT");
  const ids = new Set(regiao.map((i) => i.id));
  const encontrados = regiao.filter((i) => chave(`${i.codigo} ${i.titulo} ${i.bairro ?? ""}`).includes(chave(termo)));
  const selecionados = encontrados.sort((a, b) => a.codigo.localeCompare(b.codigo)).slice(0, 50);
  const nos = new Map<string, { id: string; tipo: "municipio" | "bairro" | "imovel" | "contrato"; rotulo: string }>();
  const arestas: { de: string; para: string; tipo: string }[] = [];
  const municipio = identidadeEntidade(tenant, empresa, "municipio", "ibge", "5107958");
  nos.set(municipio, { id: municipio, tipo: "municipio", rotulo: "Tangará da Serra/MT" });
  const imoveis = selecionados.map((i) => {
    const id = identidadeEntidade(tenant, empresa, "imovel", "imobiliaria", i.id);
    nos.set(id, { id, tipo: "imovel", rotulo: `${i.codigo} · ${i.titulo}` });
    if (i.bairro?.trim()) {
      const bairro = identidadeEntidade(tenant, empresa, "bairro", "acervo", `5107958:${chave(i.bairro)}`);
      nos.set(bairro, { id: bairro, tipo: "bairro", rotulo: i.bairro.trim() });
      if (!arestas.some((a) => a.de === bairro && a.para === municipio))
        arestas.push({ de: bairro, para: municipio, tipo: "localizado_em" });
      arestas.push({ de: id, para: bairro, tipo: "situado_em" });
    } else arestas.push({ de: id, para: municipio, tipo: "situado_em" });
    const terreno = i.tipo === "terreno" || i.tipo === "rural";
    const area = terreno ? i.areaTerreno : i.areaConstruida;
    const preco =
      i.precoVenda != null && i.precoVenda > 0 && Number.isSafeInteger(Math.round(i.precoVenda * 100))
        ? i.precoVenda
        : null;
    const contratos = (historico?.itens ?? [])
      .filter((c) => c.imovelId === i.id)
      .map((c) => {
        const contratoNo = identidadeEntidade(tenant, empresa, "contrato", "portal", c.contratoId);
        nos.set(contratoNo, { id: contratoNo, tipo: "contrato", rotulo: "Compra e venda · contrato confirmado" });
        arestas.push({ de: contratoNo, para: id, tipo: "contrato_confirmado_sobre" });
        return {
          contratoId: c.contratoId,
          confirmadoEm: c.confirmadoEm,
          valorNegocioCentavos: financeiro ? c.valorNegocioCentavos : null,
          natureza: "contrato_compra_venda_confirmado" as const,
        };
      });
    return {
      id,
      imovelId: i.id,
      codigo: i.codigo,
      titulo: i.titulo,
      bairro: i.bairro ?? null,
      tipo: i.tipo ?? null,
      statusAcervo: i.status,
      area: area && area > 0 ? area : null,
      baseArea: terreno ? "terreno" : "construida",
      precoAnunciadoCentavos: preco !== null ? Math.round(preco * 100) : null,
      precoAnunciadoM2: preco !== null && area && area > 0 ? preco / area : null,
      fonte: "Acervo da imobiliária",
      observadoEm: i.atualizadoEm.toISOString(),
      contratos,
    };
  });
  return {
    municipioIbge: 5107958,
    totalImoveis: regiao.length,
    encontrados: encontrados.length,
    truncado: encontrados.length > 50,
    imoveis,
    nos: [...nos.values()],
    arestas,
    fonteContratos: historico ? ("configurada" as const) : ("pendente" as const),
    contratosSemVinculo: historico?.semVinculo ?? null,
    contratosSemImovelNoRecorte: historico?.itens.filter((c) => !ids.has(c.imovelId)).length ?? null,
    coberturaExterna:
      "Sem histórico municipal homologado de transações. Esta visão cobre somente o acervo e contratos explícitos da própria operação.",
  };
}
