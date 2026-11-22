import { describe, expect, it } from "vitest";
import { ExtratorMatriculaIa } from "./extrator-matricula-ia.ts";

const textoMatriculaExemplo = `
COMARCA DE TANGARÁ DA SERRA - ESTADO DE MATO GROSSO
1º SERVIÇO NOTARIAL E REGISTRAL
LIVRO Nº 2 - REGISTRO GERAL - MATRÍCULA Nº 45.892
IMÓVEL: Lote de terras nº 12, da Quadra nº 08, situado no Loteamento Jardim Europa, nesta cidade de Tangará da Serra/MT, com a área total de 360,00 metros quadrados. Benfeitoria averbada: Uma residência em alvenaria com área construída de 180,00 metros quadrados.
PROPRIETÁRIO: MARCOS AURELIO SILVEIRA, brasileiro, casado em regime de Comunhão Parcial de Bens com JULIANA MENDES SILVEIRA, portador do CPF nº 123.456.789-00.
R-01-45.892 - COMPRA E VENDA.
R-02-45.892 - ALIENAÇÃO FIDUCIÁRIA em favor da CAIXA ECONÔMICA FEDERAL para garantia do financiamento habitacional.
`;

describe("Extrator de Matrícula por IA", () => {
  it("deve extrair número de matrícula, proprietário, medidas e gravames", () => {
    const dados = ExtratorMatriculaIa.processar(textoMatriculaExemplo);
    expect(dados.numeroMatricula).toBe("45892");
    expect(dados.proprietarioAtual.cpfCnpj).toBe("123.456.789-00");
    expect(dados.imovel.loteamentoOuBairro).toBe("Jardim Europa");
    expect(dados.imovel.areaTerrenoM2).toBe(360);
    expect(dados.imovel.areaConstruidaAverbadaM2).toBe(180);
    expect(dados.onusEGravames.temAlienacaoFiduciaria).toBe(true);
    expect(dados.onusEGravames.credorFiduciario).toBe("Caixa Econômica Federal");
    expect(dados.scoreConfiancaLeitura).toBeGreaterThan(95);
    expect(dados.hashDocumentoSha256.length).toBe(64);
  });
});
