import { describe, expect, it } from "vitest";
import { type CotacaoMaterial, compararSuprimentos, type DemandaMaterial } from "./suprimentos.ts";

const demanda: DemandaMaterial = {
  referenciaTecnica: "PISO-60-ACETINADO",
  marca: "Marca Teste",
  modelo: "Linha A",
  unidade: "m2",
  quantidade: 10,
  destinoCep: "78300000",
  necessariaEm: "2026-11-10",
  condicaoPagamento: "avista",
};
const oferta: CotacaoMaterial = {
  id: "local",
  fornecedor: "Fornecedor fictício local",
  cidadeOrigem: "Tangará da Serra",
  referenciaTecnica: demanda.referenciaTecnica,
  marca: demanda.marca,
  modelo: demanda.modelo,
  unidade: "m2",
  conteudoEmbalagem: 2,
  minimoEmbalagens: 1,
  precoEmbalagemCentavos: 10000,
  freteCentavos: 1000,
  descargaCentavos: 0,
  adicionaisCentavos: 0,
  descontoCentavos: 0,
  custosConfirmados: true,
  estoqueEmbalagens: 30,
  entregaEm: "2026-11-05",
  prazoConfirmado: true,
  cotadaEm: "2026-10-24",
  validaAte: "2026-10-30",
  destinoCep: "78300000",
  condicaoPagamento: "avista",
  evidencia: "Cotação fictícia 001",
  natureza: "cotacao_fornecedor",
};
const comparar = (cotacoes: CotacaoMaterial[] = [oferta], d = demanda) =>
  compararSuprimentos({ demanda: d, cotacoes }, new Date("2026-10-24T15:00:00Z"));

describe("comparação de suprimentos pelo custo entregue", () => {
  it("frete pode inverter o menor preço de etiqueta", () => {
    const r = comparar([oferta, { ...oferta, id: "nacional", precoEmbalagemCentavos: 9000, freteCentavos: 12000 }]);
    expect(r.elegiveis.map((o) => o.id)).toEqual(["local", "nacional"]);
    expect(r.elegiveis[0]?.totalEntregueCentavos).toBe(51000);
  });
  it("arredonda embalagem e mínimo, mostrando excedente", () => {
    const o = comparar([{ ...oferta, conteudoEmbalagem: 2.2, minimoEmbalagens: 6 }]).elegiveis[0]!;
    expect(o.embalagens).toBe(6);
    expect(o.quantidadeComprada).toBe(13.2);
    expect(o.excedente).toBe(3.2);
  });
  it("desconhecido não é zero e não ganha ranking", () => {
    const r = comparar([{ ...oferta, freteCentavos: null }]);
    expect(r.elegiveis).toEqual([]);
    expect(r.pendentes[0]?.totalEntregueCentavos).toBeNull();
    expect(r.pendentes[0]?.motivos.join()).toMatch(/custo/i);
  });
  it.each([
    { modelo: "Linha B" },
    { unidade: "un" },
    { destinoCep: "78000000" },
    { validaAte: "2026-10-23" },
    { cotadaEm: "2026-10-25" },
    { estoqueEmbalagens: 1 },
    { entregaEm: "2026-11-11" },
    { prazoConfirmado: false },
    { custosConfirmados: false },
    { entregaEm: null },
    { condicaoPagamento: "30_dias" },
  ])("exclui alternativa inadequada: %j", (alteracao) => {
    expect(comparar([{ ...oferta, ...alteracao } as CotacaoMaterial]).elegiveis).toHaveLength(0);
  });
  it("rejeita referência pública como cotação, duplicatas e datas impossíveis", () => {
    expect(() => comparar([{ ...oferta, natureza: "sinapi" } as never])).toThrow();
    expect(() => comparar([oferta, oferta])).toThrow();
    expect(() => comparar([{ ...oferta, conteudoEmbalagem: 0.0000000001 }])).toThrow();
    expect(() => comparar([{ ...oferta, entregaEm: "2026-02-31" }])).toThrow();
  });
  it("não permite desconto maior que o lote nem estouro numérico", () => {
    expect(comparar([{ ...oferta, descontoCentavos: 999999 }]).elegiveis).toHaveLength(0);
    expect(
      comparar([{ ...oferta, conteudoEmbalagem: 0.001, precoEmbalagemCentavos: 1000000000 }], {
        ...demanda,
        quantidade: 1000000,
      }).elegiveis,
    ).toHaveLength(0);
  });
  it("usa a data local de Cuiabá e rejeita necessidade passada", () => {
    expect(() =>
      compararSuprimentos(
        { demanda: { ...demanda, necessariaEm: "2026-10-23" }, cotacoes: [oferta] },
        new Date("2026-10-24T15:00:00Z"),
      ),
    ).toThrow();
  });

  it("aceita marcas diferentes quando política de compras for 'sem_marca'", () => {
    const dSemMarca: DemandaMaterial = {
      ...demanda,
      politicaMarca: "sem_marca",
      marca: "Qualquer marca ABNT",
    };
    const ofertaOutraMarca: CotacaoMaterial = {
      ...oferta,
      marca: "Marca Alternativa Barata",
    };
    const r = comparar([ofertaOutraMarca], dSemMarca);
    expect(r.elegiveis).toHaveLength(1);
    expect(r.elegiveis[0]?.id).toBe("local");
  });

  it("valida marcas homologadas: aprova marcas da lista e rejeita marcas não homologadas", () => {
    const dHomologada: DemandaMaterial = {
      ...demanda,
      politicaMarca: "marcas_homologadas",
      marcasHomologadas: ["Portobello", "Portinari", "Eliane"],
    };
    const ofertaAprovada: CotacaoMaterial = {
      ...oferta,
      marca: "Portobello",
    };
    const ofertaReprovada: CotacaoMaterial = {
      ...oferta,
      id: "reprovada",
      marca: "Marca Desconhecida",
    };
    const r = comparar([ofertaAprovada, ofertaReprovada], dHomologada);
    expect(r.elegiveis.map((o) => o.id)).toEqual(["local"]);
    expect(r.pendentes.map((o) => o.id)).toEqual(["reprovada"]);
    expect(r.pendentes[0]?.motivos[0]).toMatch(/não homologada/i);
  });
});
