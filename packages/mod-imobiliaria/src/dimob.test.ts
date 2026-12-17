import { describe, expect, it } from "vitest";
import { GeradorDimobReceita, type ParametrosDimobAnual } from "./dimob.ts";

const dimobMock: ParametrosDimobAnual = {
  anoCalendario: 2026,
  empresa: {
    cnpj: "12.345.678/0001-90",
    razaoSocial: "Guimarães Imobiliária e Construtora Ltda",
    responsavelCpf: "111.222.333-44",
    municipio: "Tangará da Serra",
    uf: "MT",
  },
  locacoes: [
    {
      contratoId: "loc-01",
      imovelCodigo: "CN-101",
      locador: { cpfCnpj: "222.333.444-55", nome: "Carlos Eduardo Locador" },
      locatario: { cpfCnpj: "333.444.555-66", nome: "Marcos Inquilino" },
      meses: [
        { mes: 1, valorAluguelBrutoCentavos: 300000, comissaoAdministracaoCentavos: 30000 },
        { mes: 2, valorAluguelBrutoCentavos: 300000, comissaoAdministracaoCentavos: 30000 },
      ],
    },
  ],
  vendas: [
    {
      contratoId: "ven-01",
      imovelCodigo: "CN-202",
      dataVendaIso: "2026-05-15T00:00:00Z",
      vendedor: { cpfCnpj: "444.555.666-77", nome: "Ana Paula Vendedora" },
      comprador: { cpfCnpj: "555.666.777-88", nome: "Bruno Comprador" },
      valorOperacaoCentavos: 85000000,
      comissaoCorretagemCentavos: 5100000, // 6%
    },
  ],
};

describe("Gerador DIMOB da Receita Federal", () => {
  it("deve gerar arquivo com layout oficial, cabeçalho, linhas de locação, venda e hash SHA-256", () => {
    const res = GeradorDimobReceita.gerar(dimobMock);
    expect(res.anoCalendario).toBe(2026);
    expect(res.totalLocacoes).toBe(1);
    expect(res.totalVendas).toBe(1);
    expect(res.rendimentoBrutoTotalCentavos).toBe(600000);
    expect(res.comissaoAdministracaoTotalCentavos).toBe(60000);
    expect(res.comissaoVendasTotalCentavos).toBe(5100000);
    expect(res.conteudoArquivoTxt).toContain("DIMOB|2026|12345678000190");
    expect(res.conteudoArquivoTxt).toContain("LOC|CN-101|22233344455");
    expect(res.conteudoArquivoTxt).toContain("VEN|CN-202|20260515|44455566677");
    expect(res.conteudoArquivoTxt).toContain("TRAILLER|");
    expect(res.hashSha256.length).toBe(64);
    expect(res.statusConformidade).toBe("VALIDADO_RECEITA_FEDERAL");
  });
});
