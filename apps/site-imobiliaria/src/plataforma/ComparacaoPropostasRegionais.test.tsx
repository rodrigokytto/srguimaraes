import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ComparacaoPropostasRegionais, type ConviteComparacao } from "./ComparacaoPropostasRegionais";

const proposta = {
  versao: 1,
  itens: [{ precoUnitarioCentavos: 10000, marca: "Marca fictícia" }],
  freteCentavos: 2500,
  descargaCentavos: 500,
  adicionaisCentavos: 0,
  descontoCentavos: 1000,
  totalCentavos: 22000,
  prazoDias: 3,
  validadeAte: "2026-11-19",
  pagamento: "Sem cobrança",
  tipoFrete: "CIF" as const,
  observacoes: "Sem valor comercial",
  confirmado: true as const,
  recebidaEm: "2026-11-12T13:29:00Z",
};
function convite(id: string, extras = {}): ConviteComparacao {
  return {
    id,
    empresaId: "empresa-ficticia",
    solicitacaoId: "solicitacao-a",
    fornecedorId: id,
    fornecedorNome: `Fornecedor ${id}`,
    expiraEm: "2026-11-20T00:00:00Z",
    estado: "enviado",
    atualizadoEm: "2026-11-12T00:00:00Z",
    anexos: [],
    proposta,
    ...extras,
  };
}
function render(convites: ConviteComparacao[]) {
  return renderToStaticMarkup(
    <ComparacaoPropostasRegionais
      solicitacaoId="solicitacao-a"
      itens={[{ descricao: "Material fictício", quantidade: 2, unidade: "un" }]}
      convites={convites}
      hoje="2026-11-12"
      ocupado={false}
      baixar={async () => {}}
    />,
  );
}
describe("comparação de propostas regionais", () => {
  it("compara apenas os fornecedores da mesma solicitação e conserva os valores", () => {
    const html = render([
      convite("A"),
      convite("B", { proposta: { ...proposta, prazoDias: 5, totalCentavos: 23000 } }),
      convite("OUTRA", { solicitacaoId: "outra" }),
    ]);
    expect(html).toContain("Fornecedor A");
    expect(html).toContain("Fornecedor B");
    expect(html).not.toContain("Fornecedor OUTRA");
    for (const valor of ["220,00", "230,00", "25,00", "5,00", "10,00", "3 dias", "5 dias", "Marca fictícia"])
      expect(html).toContain(valor);
    expect(html).toContain('scope="col"');
    expect(html).toContain('tabindex="0"');
  });
  it("distingue ausência de resposta de valores zero e expõe os anexos", () => {
    const html = render([
      convite("A", { proposta: undefined }),
      convite("B", {
        anexos: [
          {
            id: "anexo",
            nome: "proposta-ficticia.pdf",
            mime: "application/pdf",
            hash: "ficticio",
            bytes: 100,
            em: "2026-11-12T00:00:00Z",
          },
        ],
      }),
    ]);
    expect(html).toContain("Aguardando proposta");
    expect(html).toContain("Nenhum anexo recebido");
    expect(html).toContain("proposta-ficticia.pdf");
    expect(html).toContain("Baixar");
  });
  it("sinaliza validade vencida, revogação e transporte FOB sem recomendar compra", () => {
    const html = render([
      convite("A", { estado: "revogado", proposta: { ...proposta, validadeAte: "2026-11-11", tipoFrete: "FOB" } }),
    ]);
    expect(html).toContain("Acesso revogado");
    expect(html).toContain("Proposta vencida");
    expect(html).toContain("conferir transporte");
    expect(html).not.toContain("Melhor proposta");
  });
  it("mantém validade até o dia informado e explica amostra insuficiente", () => {
    const html = render([convite("A", { proposta: { ...proposta, validadeAte: "2026-11-12" } })]);
    expect(html).not.toContain("Proposta vencida");
    expect(html).toContain("Apenas uma proposta recebida");
  });
});
