import { describe, expect, it } from "vitest";
import {
  filtrarItensCatalogoErp,
  gerarCsvCatalogoErp,
  prepararDuplicacaoItemCatalogo,
} from "./PainelCatalogoItensErp.helpers";

const item = {
  id: "item-original",
  sku: "SKU-ORIGINAL",
  nome: "Tinta de teste",
  tipo: "produto" as const,
  status: "ativo" as const,
  descricao: "Descrição original",
  categoria: "Pintura",
  marca: "Marca preservada",
  fabricante: "Fabricante",
  modelo: "Modelo 1",
  referencia: "REF-1",
  codigoBarras: "7890000000000",
  unidade: "UN",
  preco: 12,
  custo: 7,
  controlarEstoque: true,
  estoqueMinimo: 2,
  localEstoque: "A-01",
  fornecedor: "Fornecedor",
  pesoKg: 1,
  larguraCm: 10,
  alturaCm: 20,
  comprimentoCm: 30,
  garantiaMeses: 12,
  duracaoMinutos: 0,
  caracteristicas: "Acabamento fosco",
  imagemUrl: "https://example.invalid/imagem.jpg",
  publicarLoja: true,
  disponivelPdv: true,
  fiscal: {
    documento: "nfe" as const,
    descricaoFiscal: "Tinta",
    origem: "0",
    ncm: "32091010",
    cest: "0100100",
    cfopInterno: "5102",
    cfopInterestadual: "6102",
    unidadeTributavel: "UN",
    fatorConversao: 1,
    gtinTributavel: "7890000000000",
    cstIcms: "00",
    csosn: "",
    aliquotaIcms: null,
    reducaoBcIcms: null,
    mvaSt: null,
    aliquotaIcmsSt: null,
    cbenef: "",
    cstPis: "01",
    aliquotaPis: 1.65,
    cstCofins: "01",
    aliquotaCofins: 7.6,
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
    revisadoContador: true,
  },
};

describe("duplicação de item de catálogo ERP", () => {
  it("limpa identificadores comerciais e revisão, mas preserva dados editáveis", () => {
    const duplicado = prepararDuplicacaoItemCatalogo(item);

    expect(duplicado.duplicadoDe).toBe("item-original");
    expect(duplicado.dados.sku).toBe("");
    expect(duplicado.dados.codigoBarras).toBe("");
    expect(duplicado.dados.fiscal.gtinTributavel).toBe("");
    expect(duplicado.dados.status).toBe("rascunho");
    expect(duplicado.dados.publicarLoja).toBe(false);
    expect(duplicado.dados.disponivelPdv).toBe(false);
    expect(duplicado.dados.fiscal.revisadoContador).toBe(false);
    expect(duplicado.dados.marca).toBe("Marca preservada");
    expect(duplicado.dados.caracteristicas).toBe("Acabamento fosco");
    expect(duplicado.dados.fiscal.aliquotaPis).toBe(1.65);
    expect(duplicado.dados).not.toHaveProperty("id");
    expect(duplicado.dados).not.toHaveProperty("estoqueAtual");
  });
});

describe("filtros e exportação CSV do catálogo ERP", () => {
  const itemCompleto = {
    ...item,
    estoqueAtual: 5,
    pendenciasFiscais: [],
    versao: 1,
    tenantId: "t-1",
    empresaId: "e-1",
    criadoEm: "2026-11-19T00:00:00Z",
    atualizadoEm: "2026-11-19T00:00:00Z",
    excluidoEm: null,
    duplicadoDe: null,
  };
  const itemComPendencia = {
    ...itemCompleto,
    id: "item-pendente",
    sku: "SKU-PENDENTE",
    estoqueAtual: 0,
    pendenciasFiscais: ["NCM ausente"],
    fiscal: { ...itemCompleto.fiscal, revisadoContador: false },
  };

  it("filtra por status fiscal e estoque", () => {
    expect(filtrarItensCatalogoErp([itemCompleto, itemComPendencia], "", "todos", "todos", "com_pendencias")).toEqual([
      itemComPendencia,
    ]);
    expect(filtrarItensCatalogoErp([itemCompleto, itemComPendencia], "", "todos", "todos", "todos", "zerado")).toEqual([
      itemComPendencia,
    ]);
    expect(filtrarItensCatalogoErp([itemCompleto, itemComPendencia], "", "todos", "todos", "revisado")).toEqual([
      itemCompleto,
    ]);
  });

  it("gera CSV no formato compatível com Excel e cabeçalho completo", () => {
    const csv = gerarCsvCatalogoErp([itemCompleto]);
    expect(csv.startsWith("\uFEFFSKU;Nome;Tipo;Marca")).toBe(true);
    expect(csv).toContain('"SKU-ORIGINAL";"Tinta de teste";produto;"Marca preservada"');
    expect(csv).toContain('Sim;0;"32091010"');
  });
});
