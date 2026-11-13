import { describe, expect, it } from "vitest";
import { confrontarItens, interpretarItens } from "./comparacao-itens-propostas.ts";

const solicitados = [{ descricao: "Cimento CP II", quantidade: 2, unidade: "saco" }];
const proposta = {
  itens: [
    {
      precoUnitarioCentavos: 3500,
      marca: "Marca Teste",
      quantidade: 2,
      unidade: "saco",
      tributacao: { situacao: "incluidos" as const, valorCentavos: 200 },
    },
  ],
  pagamento: "30 dias após entrega",
};
const item = {
  descricao: "Cimento CP II",
  quantidade: 2,
  unidade: "saco",
  marca: "Marca Teste",
  precoUnitarioCentavos: 3500,
  tributacao: { situacao: "incluidos" as const, valorCentavos: 200 },
  pagina: 2,
  trecho: "Cimento CP II | quantidade 2 saco | Marca Teste | unitário R$ 35,00 | impostos incluídos R$ 2,00",
};
const pagamento = { texto: "30 dias após entrega", pagina: 2, trecho: "Pagamento: 30 dias após entrega" };
describe("comparação por item com evidências", () => {
  it("compara campos com origem e sem divergências", () => {
    const leitura = interpretarItens({ itens: [item], pagamento });
    const r = confrontarItens(solicitados, proposta, [{ nome: "p.pdf", hash: "hash", ...leitura }]);
    expect(r.divergencias).toEqual([]);
    expect(r.pendencias).toEqual([]);
    expect(r.itens[0]?.evidencias[0]?.pagina).toBe(2);
  });
  it("não associa pela ordem e não presume equivalência", () => {
    const r = confrontarItens(solicitados, proposta, [
      { nome: "p.pdf", hash: "hash", itens: [{ ...item, descricao: "Outro produto" }] },
    ]);
    expect(r.pendencias.join()).toContain("associação");
  });
  it("identifica quantidade, unidade, marca, preço, tributos e pagamento diferentes", () => {
    const r = confrontarItens(solicitados, proposta, [
      {
        nome: "p.pdf",
        hash: "hash",
        itens: [
          {
            ...item,
            quantidade: 3,
            unidade: "caixa",
            marca: "Outra",
            precoUnitarioCentavos: 4000,
            tributacao: { situacao: "acrescidos", valorCentavos: 300 },
          },
        ],
        pagamento: { ...pagamento, texto: "à vista" },
      },
    ]);
    for (const campo of ["quantidade", "unidade", "marca", "preço", "impostos", "pagamento"])
      expect(r.divergencias.join()).toContain(campo);
  });
  it("mantém ausência como pendência", () => {
    expect(confrontarItens(solicitados, proposta, []).pendencias.length).toBeGreaterThan(0);
  });
  it("rejeita atributo sem trecho e número inventado", () => {
    expect(() => interpretarItens({ itens: [{ ...item, marca: "Marca inexistente" }] })).toThrow();
    expect(() => interpretarItens({ itens: [{ ...item, quantidade: 99 }] })).toThrow();
    expect(() => interpretarItens({ pagamento: { ...pagamento, texto: "12 parcelas" } })).toThrow();
  });
  it("permite associação explícita revisada pela equipe", () => {
    const r = confrontarItens(solicitados, proposta, [
      {
        nome: "p.pdf",
        hash: "hash",
        itens: [{ ...item, descricao: "Descrição abreviada" }],
        pagamento,
        vinculosItens: [{ itemDocumento: 0, itemSolicitado: 0 }],
      },
    ]);
    expect(r.divergencias).toEqual([]);
    expect(r.pendencias).toEqual([]);
  });
  it("não presume quantidade e unidade ausentes como confirmadas", () => {
    const r = confrontarItens(
      solicitados,
      {
        ...proposta,
        itens: [{ precoUnitarioCentavos: 3500, marca: "Marca Teste", tributacao: proposta.itens[0]!.tributacao }],
      },
      [{ nome: "p.pdf", hash: "hash", itens: [item], pagamento }],
    );
    expect(r.pendencias.join()).toContain("quantidade não declarada no cadastro");
    expect(r.pendencias.join()).toContain("unidade não declarada no cadastro");
  });
});
