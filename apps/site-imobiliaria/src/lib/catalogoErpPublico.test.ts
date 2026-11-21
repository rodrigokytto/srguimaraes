import { describe, expect, it, vi } from "vitest";
import {
  buscarCatalogoErpPublico,
  converterItemCatalogoErpParaServico,
  type ItemCatalogoErp,
  type ItemCatalogoErpPublico,
  identificadorBipagemCatalogoErp,
  mapearCategoriaCatalogoErp,
  selecionarItensCatalogoErpParaPdv,
} from "./catalogoErpPublico";

const itemPublico: ItemCatalogoErpPublico = {
  id: "erp-1",
  sku: "SKU-1",
  nome: "Torneira ERP",
  tipo: "produto",
  descricao: "Torneira de bancada",
  categoria: "Hidráulica Predial",
  marca: "Marca Exemplo",
  modelo: "MX-1",
  unidade: "UN",
  preco: 149.9,
  caracteristicas: "Bica móvel",
  imagemUrl: "https://cdn.exemplo.test/torneira.jpg",
  duracaoMinutos: 0,
  garantiaMeses: 12,
};

function itemPdv(overrides: Partial<ItemCatalogoErp> = {}): ItemCatalogoErp {
  return {
    id: "erp-pdv-1",
    sku: "SKU-PDV-1",
    nome: "Mercadoria ERP",
    tipo: "produto",
    status: "ativo",
    descricao: "Descrição",
    categoria: "materiais",
    codigoBarras: "",
    unidade: "UN",
    preco: 10,
    disponivelPdv: true,
    empresaId: "empresa-1",
    versao: 4,
    pendenciasFiscais: [],
    ...overrides,
  };
}

describe("catálogo ERP público", () => {
  it("converte o DTO sem inferir NCM, rates ou código fiscal e identifica a origem", () => {
    const servico = converterItemCatalogoErpParaServico(itemPublico);

    expect(servico.id).toBe("erp-1");
    expect(servico.categoria).toBe("hidraulica");
    expect(servico.origemLabel).toBe("Catálogo ERP");
    expect(servico.origemTipo).toBe("outros");
    expect(servico.ncm).toBe("");
    expect(servico.codigoFiscal).toBe("");
    expect(servico.lc116).toBe("");
    expect(servico.cfop).toBe("");
    expect(servico.issqn).toBeUndefined();
    expect(servico.descricao).toContain("Torneira de bancada");
    expect(servico.descricao).toContain("Características: Bica móvel");
    expect(servico.imagemUrl).toBe(itemPublico.imagemUrl);
  });

  it("mantém categoria conhecida e envia categoria desconhecida para outros", () => {
    expect(mapearCategoriaCatalogoErp("Elétrica")).toBe("eletrica");
    expect(mapearCategoriaCatalogoErp("peças importadas sem mapeamento")).toBe("outros");
  });

  it("filtra no PDV somente mercadorias ativas, disponíveis e sem descartar o snapshot de pendências", () => {
    const elegivel = itemPdv();
    expect(
      selecionarItensCatalogoErpParaPdv([
        elegivel,
        itemPdv({ id: "servico", tipo: "servico" }),
        itemPdv({ id: "inativo", status: "inativo" }),
        itemPdv({ id: "indisponivel", disponivelPdv: false }),
        itemPdv({ id: "pendente", pendenciasFiscais: ["NCM ausente"] }),
      ]),
    ).toEqual([elegivel, itemPdv({ id: "pendente", pendenciasFiscais: ["NCM ausente"] })]);
  });

  it("usa SKU quando o código de barras está vazio, sem chave vazia compartilhada", () => {
    expect(identificadorBipagemCatalogoErp({ codigoBarras: "", sku: "SKU-1" })).toBe("SKU-1");
    expect(identificadorBipagemCatalogoErp({ codigoBarras: "789", sku: "SKU-1" })).toBe("789");
    expect(identificadorBipagemCatalogoErp({ codigoBarras: null as unknown as string, sku: "SKU-NULO" })).toBe(
      "SKU-NULO",
    );
    expect(identificadorBipagemCatalogoErp({ codigoBarras: undefined as unknown as string, sku: "SKU-UNDEF" })).toBe(
      "SKU-UNDEF",
    );
    const itemNulo = itemPdv({ id: "com-codigo-nulo", codigoBarras: null as unknown as string });
    const normalizados = selecionarItensCatalogoErpParaPdv([itemNulo]);
    expect(normalizados[0]?.codigoBarras).toBe("");
  });

  it("consulta a rota pública com o site codificado e retorna somente itens do envelope", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ itens: [itemPublico], extra: { fiscal: true } }), { status: 200 }),
      );

    await expect(buscarCatalogoErpPublico("loja com espaço", undefined, fetcher)).resolves.toEqual([itemPublico]);
    expect(fetcher).toHaveBeenCalledWith("/api/loja-resolve/catalogo?site=loja%20com%20espa%C3%A7o", {
      signal: undefined,
    });
  });
});
