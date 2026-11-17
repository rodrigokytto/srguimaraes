import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ModalValidacaoXmlNfe } from "./ModalValidacaoXmlNfe";

describe("ModalValidacaoXmlNfe - Validação 3-Way Match NF-e & Balança", () => {
  it("não renderiza quando aberto é falso", () => {
    const html = renderToStaticMarkup(<ModalValidacaoXmlNfe aberto={false} aoFechar={() => {}} />);
    expect(html).toBe("");
  });

  it("renderiza os campos da NF-e 44 dígitos, balança de canteiro e parâmetros 3-way quando aberto", () => {
    const html = renderToStaticMarkup(
      <ModalValidacaoXmlNfe
        aberto={true}
        aoFechar={() => {}}
        pedidoIdPadrao="PED-TGA-2026-0042"
        fornecedorNomePadrao="Votorantim Cimentos"
        fornecedorCnpjPadrao="01.637.895/0001-32"
        quantidadePedidaPadrao={32.5}
        unidadePadrao="t"
        valorUnitarioPedidoPadrao={780}
      />,
    );

    // Cabeçalho e identificação
    expect(html).toContain("Validação XML NF-e (44 dígitos) × Ordem de Compra × Pesagem (3 casas)");
    expect(html).toContain("PED-TGA-2026-0042");
    expect(html).toContain("Votorantim Cimentos");

    // Campos fiscais
    expect(html).toContain("Chave de Acesso NF-e SEFAZ (44 dígitos com DV Módulo 11)");
    expect(html).toContain("NCM no XML");
    expect(html).toContain("CEST ICMS-ST");

    // Balança de canteiro
    expect(html).toContain("Nº Ticket Balança Rodoviária");
    expect(html).toContain("Peso Bruto Balança (t)");
    expect(html).toContain("Tara do Veículo (t) · Placa");
    expect(html).toContain("Placa Mercosul do veículo");

    // Regras e parecer de tolerância 3-Way Match
    expect(html).toContain("dentro da tolerância de ±2,0%");
  });

  it("exibe o status de liberação ou bloqueio conforme os dados apurados", () => {
    const aoConfirmar = vi.fn();
    const html = renderToStaticMarkup(
      <ModalValidacaoXmlNfe
        aberto={true}
        aoFechar={() => {}}
        pedidoIdPadrao="PED-001"
        quantidadePedidaPadrao={32.43}
        valorUnitarioPedidoPadrao={780}
        aoConfirmarValidacao={aoConfirmar}
      />,
    );

    // Com os valores padrão (peso líquido 32.430t vs pedido 32.430t e preço 780), deve indicar aptidão
    expect(html).toContain("Status 3-Way Match:");
    expect(html).toContain("LIBERADO_PAGAMENTO");
    expect(html).toContain("Homologar 3-Way Match &amp; Liberar Pagamento");
  });
});
