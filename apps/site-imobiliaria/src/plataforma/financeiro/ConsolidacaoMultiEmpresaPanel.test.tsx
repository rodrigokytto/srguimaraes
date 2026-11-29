import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QuadroConsolidado, QuadroTrilha } from "./ConsolidacaoMultiEmpresaPanel";

const dre = (faturamentoBruto: number, ebitda: number) => ({
  faturamentoBruto,
  receitaLiquida: faturamentoBruto,
  ebitda,
  lucroLiquido: ebitda,
});

describe("Consolidação do grupo lida do razão", () => {
  it("mostra cada empresa, o total sem operações entre empresas e o que ficou sem par", () => {
    const html = renderToStaticMarkup(
      <QuadroConsolidado
        dados={{
          mesAno: "2026-11",
          empresas: [
            { empresaId: "a", empresa: "Empresa Teste A", dre: dre(1500, 900) },
            { empresaId: "b", empresa: "Empresa Teste B", dre: dre(200, -800) },
          ],
          total: dre(500, 300),
          eliminacoes: {
            pares: 1,
            valorEliminado: 1200,
            receitasEliminadas: 1200,
            despesasEliminadas: 1000,
            semPar: [
              {
                lancamentoId: "l1",
                empresaId: "b",
                empresa: "Empresa Teste B",
                contraparte: "Empresa Teste A",
                tipo: "receita",
                valor: 200,
              },
            ],
          },
          observacao: "Total do grupo sem as operações entre empresas do grupo.",
        }}
      />,
    );
    expect(html).toContain("Empresa Teste A");
    expect(html).toContain("Empresa Teste B");
    expect(html).toContain("1 par eliminado");
    expect(html).toContain("Sem par");
    expect(html).toContain("Total do grupo sem as operações entre empresas do grupo.");
    // Nenhum valor de exemplo fixo.
    expect(html).not.toContain("184.500");
  });

  it("sem lançamento no mês, diz que não há dados em vez de inventar", () => {
    const html = renderToStaticMarkup(
      <QuadroConsolidado
        dados={{
          mesAno: "2026-11",
          empresas: [],
          total: dre(0, 0),
          eliminacoes: { pares: 0, valorEliminado: 0, receitasEliminadas: 0, despesasEliminadas: 0, semPar: [] },
          observacao: "",
        }}
      />,
    );
    expect(html).toContain("Nenhum lançamento no razão neste mês");
  });

  it("trilha íntegra e trilha adulterada", () => {
    expect(renderToStaticMarkup(<QuadroTrilha verificacao={{ integra: true, total: 12, quebraEm: null }} />)).toContain(
      "Trilha íntegra: 12 eventos",
    );
    expect(renderToStaticMarkup(<QuadroTrilha verificacao={{ integra: false, total: 12, quebraEm: 5 }} />)).toContain(
      "a partir do evento 5",
    );
  });
});
