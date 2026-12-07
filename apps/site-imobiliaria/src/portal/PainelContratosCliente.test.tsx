import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PainelCliente } from "./api";
import { PainelContratosCliente } from "./PainelContratosCliente";

describe("Área do Cliente · contratos", () => {
  it("abre a seção quando não existem contratos ou documentos na resposta", () => {
    const tela = renderToStaticMarkup(<PainelContratosCliente />);
    expect(tela).toContain("Seus contratos e documentos");
    expect(tela).toContain("Nenhum contrato ou documento disponibilizado.");
  });

  it("exibe conteúdo real de registros antigos sem depender da data de início", () => {
    const contratos = [{ id: "contrato-teste", referencia: "CT-1", titulo: "Locação", texto: "Termos de teste" }];
    const documentos = [
      { id: "doc-teste", nome: "Contrato publicado.pdf", tamanho: 1024, criadoEm: null },
      { id: "doc-recente", nome: "Aditivo.pdf", tamanho: 2048, criadoEm: "2026-12-04T12:00:00Z" },
    ];
    const tela = renderToStaticMarkup(
      <PainelContratosCliente
        contratos={contratos as PainelCliente["contratos"]}
        documentos={documentos as PainelCliente["documentos"]}
      />,
    );
    expect(tela).toContain("CT-1 · Locação");
    expect(tela).toContain("Termos de teste");
    expect(tela).toContain("/api/cliente/documentos/doc-teste");
    expect(tela).toContain("Publicado em 04/12/2026");
    expect(tela).not.toContain("ICP-Brasil");
    expect(tela).not.toContain("Invalid Date");
  });
});
