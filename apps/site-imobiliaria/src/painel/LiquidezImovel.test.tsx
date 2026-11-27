import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { BlocoLiquidez, ListaMenosLiquidos, textoMetodoLiquidez } from "./LiquidezImovel";

const item = {
  imovelId: "6d1f0c1e-1111-4a5b-9c9d-000000000001",
  codigo: "CA0001",
  titulo: "Casa sintética de teste",
  bairro: "Bairro Teste",
  finalidade: "venda" as const,
  preco: 400_000,
  diasNoMercado: 120,
  probabilidade: { d30: 0.08, d60: 0.15, d90: 0.22 },
  score: 22,
  fatores: [
    { fator: "preco" as const, efeito: "reduz" as const, impactoPct: -30, texto: "preço acima da faixa do modelo" },
  ],
  metodo: "estimativa_preliminar" as const,
  observacao: "estimativa preliminar: poucos negócios fechados para calibrar",
};
const metodo = {
  metodo: "estimativa_preliminar" as const,
  eventos: 12,
  observacao: null,
  validacao: null,
};

describe("Liquidez do imóvel", () => {
  it("mostra 30/60/90 dias, fatores, método e o texto de estimativa preliminar", () => {
    const html = renderToStaticMarkup(<BlocoLiquidez item={item} metodo={metodo} aviso="Aviso do servidor." />);
    expect(html).toContain("8%");
    expect(html).toContain("15%");
    expect(html).toContain("22%");
    expect(html).toContain("preço acima da faixa do modelo");
    expect(html).toContain("Estimativa preliminar: 12 negócios fechados");
    expect(html).toContain("estimativa preliminar: poucos negócios fechados para calibrar");
    expect(html).toContain("Aviso do servidor.");
  });

  it("no método modelo cita o Brier da validação", () => {
    const t = textoMetodoLiquidez({
      metodo: "modelo",
      eventos: 240,
      observacao: null,
      validacao: { brier: 0.123, brierReferencia: 0.2, linhas: 500 },
    });
    expect(t).toContain("240 negócios");
    expect(t).toContain("Brier 0,123");
  });

  it("lista vazia diz que não há imóvel publicado", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ListaMenosLiquidos dados={{ itens: [], metodos: {} as never, aviso: "" }} raiz="/plataforma" />
      </MemoryRouter>,
    );
    expect(html).toContain("Nenhum imóvel publicado");
  });

  it("lista os menos líquidos com link para a ficha", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ListaMenosLiquidos
          dados={{ itens: [item], metodos: { venda: metodo, aluguel: metodo } as never, aviso: "Aviso." }}
          raiz="/plataforma"
        />
      </MemoryRouter>,
    );
    expect(html).toContain(`/plataforma/imoveis/${item.imovelId}`);
    expect(html).toContain("CA0001");
  });
});
