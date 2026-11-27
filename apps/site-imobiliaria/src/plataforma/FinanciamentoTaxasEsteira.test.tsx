import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReferenciaBancoCentral, TabelaTaxas } from "./FinanciamentoTaxasEsteira";

describe("Financiamento: taxas da equipe e referência do BCB", () => {
  it("sem taxa cadastrada não mostra taxa fixa", () => {
    const html = renderToStaticMarkup(<TabelaTaxas taxas={[]} />);
    expect(html).toContain("Nenhuma taxa vigente cadastrada");
    expect(html).not.toMatch(/\d+,\d+% a\.a\./);
  });

  it("taxa cadastrada aparece com vigência e fonte", () => {
    const html = renderToStaticMarkup(
      <TabelaTaxas
        taxas={[
          {
            id: "tx-caixa-sbpe",
            banco: "caixa",
            bancoNome: "Caixa",
            linha: "SBPE",
            taxaNominalAa: 10.5,
            taxaEfetivaAa: 11.02,
            prazoMaximoMeses: 420,
            cotaMaximaPct: 80,
            vigenciaInicio: "2026-11-01",
            fonteOficial: "Tabela publicada pelo banco em 01/11/2026",
            atualizadoEm: "2026-11-01T12:00:00.000Z",
          },
        ]}
      />,
    );
    expect(html).toContain("10,5% a.a.");
    expect(html).toContain("01/11/2026");
    expect(html).toContain("Tabela publicada pelo banco");
  });

  it("BCB indisponível diz o motivo, sem número", () => {
    const html = renderToStaticMarkup(
      <ReferenciaBancoCentral r={{ disponivel: false, motivo: "Consulta ao BCB não configurada." }} />,
    );
    expect(html).toContain("Consulta ao BCB não configurada.");
  });
});
