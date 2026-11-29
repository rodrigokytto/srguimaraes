import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ListaOrdensServico } from "./PainelOrdensServicoResolveCliente";

describe("Ordens de serviço da Resolve no portal", () => {
  it("sem ordem mostra estado vazio honesto com o motivo do servidor", () => {
    const html = renderToStaticMarkup(
      <ListaOrdensServico ordens={[]} motivo="Ordens da Resolve não ligadas a este portal." />,
    );
    expect(html).toContain("Nenhuma ordem de serviço");
    expect(html).toContain("não ligadas a este portal");
    expect(html).not.toContain("OS-RESOLVE");
  });

  it("lista a ordem devolvida pela API, com valor só quando confirmado", () => {
    const html = renderToStaticMarkup(
      <ListaOrdensServico
        motivo={null}
        ordens={[
          {
            id: "1",
            protocolo: "RSV-TESTE-1",
            servicos: [{ nome: "Reparo hidráulico", quantidade: 1 }],
            status: "aberta",
            statusDescricao: "Aberta",
            dataAbertura: "2026-11-20",
            atualizadaEm: "2026-11-21",
            agendamento: null,
            valorCentavos: 15_000,
            valorConfirmado: false,
          },
        ]}
      />,
    );
    expect(html).toContain("RSV-TESTE-1");
    expect(html).toContain("1× Reparo hidráulico");
    expect(html).toContain("valor a confirmar");
    expect(html).toContain("sem agendamento");
  });
});
