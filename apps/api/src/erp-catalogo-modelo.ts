/** Contrato sem dependências de servidor: cadastro único para catálogo, PDV e faturamento. */
export type TipoItemCatalogo = "produto" | "material" | "servico";
export type StatusItemCatalogo = "rascunho" | "ativo" | "inativo";
export interface FiscalItemCatalogo {
  documento: "nfe" | "nfce" | "nfse";
  descricaoFiscal: string;
  origem: string;
  ncm: string;
  cest: string;
  cfopInterno: string;
  cfopInterestadual: string;
  unidadeTributavel: string;
  fatorConversao: number;
  gtinTributavel: string;
  cstIcms: string;
  csosn: string;
  aliquotaIcms: number | null;
  reducaoBcIcms: number | null;
  mvaSt: number | null;
  aliquotaIcmsSt: number | null;
  cbenef: string;
  cstPis: string;
  aliquotaPis: number | null;
  cstCofins: string;
  aliquotaCofins: number | null;
  cstIpi: string;
  aliquotaIpi: number | null;
  enquadramentoIpi: string;
  codigoServicoLc116: string;
  codigoTributacaoMunicipal: string;
  codigoTributacaoNacional: string;
  nbs: string;
  municipioIncidencia: string;
  aliquotaIss: number | null;
  issRetido: boolean;
  retencaoIr: number | null;
  retencaoInss: number | null;
  retencaoCsll: number | null;
  cstIbsCbs: string;
  classificacaoTributaria: string;
  aliquotaIbsUf: number | null;
  aliquotaIbsMunicipio: number | null;
  aliquotaCbs: number | null;
  observacoes: string;
  revisadoContador: boolean;
}
export interface DadosItemCatalogo {
  sku: string;
  nome: string;
  tipo: TipoItemCatalogo;
  status: StatusItemCatalogo;
  descricao: string;
  categoria: string;
  marca: string;
  fabricante: string;
  modelo: string;
  referencia: string;
  codigoBarras: string;
  unidade: string;
  preco: number;
  custo: number;
  controlarEstoque: boolean;
  estoqueMinimo: number;
  localEstoque: string;
  fornecedor: string;
  pesoKg: number;
  larguraCm: number;
  alturaCm: number;
  comprimentoCm: number;
  garantiaMeses: number;
  duracaoMinutos: number;
  caracteristicas: string;
  imagemUrl: string;
  publicarLoja: boolean;
  disponivelPdv: boolean;
  fiscal: FiscalItemCatalogo;
}
export interface ItemCatalogoErp extends DadosItemCatalogo {
  id: string;
  tenantId: string;
  empresaId: string;
  versao: number;
  estoqueAtual: number;
  criadoEm: string;
  atualizadoEm: string;
  excluidoEm: string | null;
  duplicadoDe: string | null;
  pendenciasFiscais: string[];
}
export interface ContextoCatalogoErp {
  empresaId: string;
  empresaNome: string;
  podeEditar: boolean;
  modo: "postgres" | "memoria";
}
export interface RespostaCatalogoErp extends ContextoCatalogoErp {
  itens: ItemCatalogoErp[];
}
export function novoItemCatalogo(tipo: TipoItemCatalogo = "produto"): DadosItemCatalogo {
  return {
    sku: "",
    nome: "",
    tipo,
    status: "rascunho",
    descricao: "",
    categoria: "",
    marca: "",
    fabricante: "",
    modelo: "",
    referencia: "",
    codigoBarras: "",
    unidade: tipo === "servico" ? "HR" : "UN",
    preco: 0,
    custo: 0,
    controlarEstoque: tipo !== "servico",
    estoqueMinimo: 0,
    localEstoque: "",
    fornecedor: "",
    pesoKg: 0,
    larguraCm: 0,
    alturaCm: 0,
    comprimentoCm: 0,
    garantiaMeses: 0,
    duracaoMinutos: 0,
    caracteristicas: "",
    imagemUrl: "",
    publicarLoja: false,
    disponivelPdv: false,
    fiscal: {
      documento: tipo === "servico" ? "nfse" : "nfe",
      descricaoFiscal: "",
      origem: "",
      ncm: "",
      cest: "",
      cfopInterno: "",
      cfopInterestadual: "",
      unidadeTributavel: "",
      fatorConversao: 1,
      gtinTributavel: "",
      cstIcms: "",
      csosn: "",
      aliquotaIcms: null,
      reducaoBcIcms: null,
      mvaSt: null,
      aliquotaIcmsSt: null,
      cbenef: "",
      cstPis: "",
      aliquotaPis: null,
      cstCofins: "",
      aliquotaCofins: null,
      cstIpi: "",
      aliquotaIpi: null,
      enquadramentoIpi: "",
      codigoServicoLc116: "",
      codigoTributacaoMunicipal: "",
      codigoTributacaoNacional: "",
      nbs: "",
      municipioIncidencia: "",
      aliquotaIss: null,
      issRetido: false,
      retencaoIr: null,
      retencaoInss: null,
      retencaoCsll: null,
      cstIbsCbs: "",
      classificacaoTributaria: "",
      aliquotaIbsUf: null,
      aliquotaIbsMunicipio: null,
      aliquotaCbs: null,
      observacoes: "",
      revisadoContador: false,
    },
  };
}
