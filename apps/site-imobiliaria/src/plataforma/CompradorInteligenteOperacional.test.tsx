import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

// Mock das permissões do ambiente para permitir orçar
vi.mock("../lib/ambiente", () => ({
  useAmbiente: () => ({
    revisao: "1",
    commit: "a777",
    armazenamento: { imobiliaria: "postgres", grupo: "postgres" },
    modulos: ["construtora"],
    permissoes: ["*"],
    agendamentoSolicitado: false,
  }),
  temPermissao: () => true,
}));

import CompradorInteligenteOperacional from "./CompradorInteligenteOperacional";

describe("CompradorInteligenteOperacional - Módulo de Compras e Suprimentos da Construtora", () => {
  it("renderiza o cabeçalho, abas operacionais e formulário de nova cotação", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/construtora/comprador-inteligente"]}>
        <CompradorInteligenteOperacional />
      </MemoryRouter>,
    );

    // Título e diretriz operacional
    expect(html).toContain("Comprador Inteligente");
    expect(html).toContain("Solicitações reais, fornecedores da região e propostas documentadas.");

    // Abas do comprador
    expect(html).toContain("Cotações e propostas");
    expect(html).toContain("Cadastro de fornecedores");
    expect(html).toContain("Catálogo de materiais");
    expect(html).toContain("Viabilidade &amp; TCO (VPL/TIR)");
    expect(html).toContain("Contratos, NF-e &amp; Assinatura (Lei 14.063)");

    // Formulário de nova solicitação de cotação
    expect(html).toContain("Nova solicitação de cotação");
    expect(html).toContain("Título / obra");
    expect(html).toContain("Local completo da entrega e CEP");
    expect(html).toContain("Prazo para responder");

    // Links SPA para Minutas e Documentos
    expect(html).not.toContain("Validação de XML NF-e &amp; Ticket de Balança (3-Way Match)");
  });

  it("preenche automaticamente item pré-selecionado vindo do Catálogo SINAPI-MT", () => {
    const itemPreSelecionado = {
      termo: "Cimento Portland CP II-Z-32 (Votorantim)",
      unidade: "saco 50kg",
      precoCentavos: 3850,
      codigoSinapi: "SINAPI-001",
      categoria: "Aglomerantes",
    };

    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/construtora/comprador-inteligente"]}>
        <CompradorInteligenteOperacional itemPreSelecionado={itemPreSelecionado} />
      </MemoryRouter>,
    );

    expect(html).toContain("Comprador Inteligente");
    // O item pré-selecionado deve constar no formulário de itens de cotação
    expect(html).toContain(itemPreSelecionado.termo);
    expect(html).toContain(itemPreSelecionado.unidade);
  });

  it("renderiza a aba de fornecedores quando abaInicial for fornecedores", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/construtora/comprador-inteligente?aba=fornecedores"]}>
        <CompradorInteligenteOperacional abaInicial="fornecedores" />
      </MemoryRouter>,
    );

    expect(html).toContain("Comprador Inteligente");
    // Aba Fornecedores ativa
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Cadastro de fornecedores");
  });
});
