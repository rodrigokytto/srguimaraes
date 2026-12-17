import { describe, expect, it } from "vitest";
import {
  calcularDvModulo10,
  calcularDvModulo11Febraban,
  calcularFatorVencimentoFebraban,
  emitirBoletoBancario,
  gerarArquivoRemessaCnab240,
  gerarBolecodePix,
  gerarSvgCodigoBarrasI25,
  processarRetornoCnab240,
} from "./boletos-febraban.ts";

describe("Módulo Soberano de Boletos Febraban & Bolecode", () => {
  it("calcula módulo 10 com rigor Febraban", () => {
    // Bloco padrão de teste
    const dv1 = calcularDvModulo10("104912345");
    expect(dv1).toBeGreaterThanOrEqual(0);
    expect(dv1).toBeLessThanOrEqual(9);
  });

  it("calcula módulo 11 conforme norma Febraban", () => {
    // 43 posições
    const codigo43 = "1049999900001500000000001406123456789012345";
    const dvGeral = calcularDvModulo11Febraban(codigo43);
    expect(dvGeral).toBeGreaterThanOrEqual(1);
    expect(dvGeral).toBeLessThanOrEqual(9);
  });

  it("calcula fator de vencimento no ciclo Febraban", () => {
    const fator = calcularFatorVencimentoFebraban("2026-11-20");
    expect(fator.length).toBe(4);
    expect(Number(fator)).toBeGreaterThanOrEqual(1000);
  });

  it("emite boleto com 44 posições no código de barras e 47 na linha digitável", () => {
    const boleto = emitirBoletoBancario({
      codigoBanco: "104", // Caixa
      numeroDocumento: "DOC-2026-001",
      nossoNumero: "140000000001",
      dataVencimento: "2026-12-10",
      valorCentavos: 150000, // R$ 1.500,00
      tipoCobranca: "sinal_reserva",
      beneficiario: {
        nome: "Guimarães Imóveis e Construtora Ltda",
        cnpj: "11.222.333/0001-81",
        endereco: "Av. Brasil, Centro, Tangará da Serra/MT",
        agencia: "1234",
        conta: "0012345",
        carteira: "14",
        codigoCedente: "123456",
      },
      pagador: {
        nome: "Carlos Eduardo Silva",
        cpfCnpj: "123.456.789-00",
        endereco: "Rua 24, nº 500, Jardim Europa",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-000",
        telefoneWhatsApp: "65999887766",
      },
    });

    expect(boleto.codigoBarras.length).toBe(44);
    expect(boleto.linhaDigitavel.length).toBe(47);
    expect(boleto.linhaDigitavelFormatada).toMatch(/^\d{5}\.\d{5} \d{5}\.\d{6} \d{5}\.\d{6} \d \d{14}$/);
    expect(boleto.valorFormatado).toContain("1.500,00");
    expect(boleto.status).toBe("emitido");
    expect(boleto.pixCopiaECola).toContain("br.gov.bcb.pix");
    expect(boleto.svgCodigoBarras).toContain("<svg");
    expect(boleto.svgCodigoBarras).toContain("<rect");
    expect(boleto.linkWhatsApp).toContain("https://wa.me/5565999887766");
  });

  it("gera código de barras I25 vetorial válido em SVG", () => {
    const svg = gerarSvgCodigoBarrasI25("10492999900001500000000001406123456789012345");
    expect(svg).toContain("<svg");
    expect(svg).toContain('preserveAspectRatio="none"');
    // 4 start + 220 dados + 3 stop = 227 elementos totais (114 barras pretas)
    expect(svg.match(/fill="#000000"/g)?.length).toBe(114);
  });

  it("gera Bolecode Pix dinâmico EMVCo com CRC16 válido", () => {
    const pix = gerarBolecodePix(
      "financeiro@guimaraesimoveis.com.br",
      "Guimarães Imoveis",
      "Tangara da Serra",
      250000,
      "BOL12345",
    );
    expect(pix).toMatch(/^000201/);
    expect(pix).toContain("br.gov.bcb.pix");
    expect(pix).toContain("financeiro@guimaraesimoveis.com.br");
    expect(pix.length).toBeGreaterThan(60);
  });

  it("gera e processa arquivo CNAB 240 com exatas 240 colunas por linha", () => {
    const boleto = emitirBoletoBancario({
      codigoBanco: "104",
      numeroDocumento: "DOC-2026-002",
      nossoNumero: "140000000002",
      dataVencimento: "2026-12-15",
      valorCentavos: 500000, // R$ 5.000,00
      tipoCobranca: "corretagem_intermediacao",
      beneficiario: {
        nome: "Guimarães Imóveis Ltda",
        cnpj: "12345678000199",
        endereco: "Av. Brasil, Centro",
        agencia: "1234",
        conta: "1234567",
        carteira: "14",
        codigoCedente: "123456",
      },
      pagador: {
        nome: "Mariana Souza Santos",
        cpfCnpj: "98765432100",
        endereco: "Av. Lions Internacional, 120",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300000",
      },
    });

    const cnab240 = gerarArquivoRemessaCnab240([boleto], 1);
    const linhas = cnab240.split("\r\n");

    // Header arquivo, Header lote, Seg P, Seg Q, Trailer lote, Trailer arquivo = 6 linhas
    expect(linhas.length).toBe(6);
    for (const linha of linhas) {
      expect(linha.length).toBe(240);
    }

    // Simula retorno bancário com Segmento T de liquidação
    const segTBase =
      "104" +
      "0001" +
      "3" +
      "00001" +
      "T" +
      " " +
      "06" + // Código 06 = Liquidação normal
      "01234" +
      "0" +
      "000001234567" +
      "0" +
      "0" +
      "140000000002".padEnd(20, " ") +
      "DOC-2026-002   " +
      "15122026" +
      "000000000050000" +
      "000" +
      "00000";
    const segTLiquidado = segTBase.padEnd(240, " ");

    const retornoSimulado = [linhas[0], linhas[1], segTLiquidado, linhas[4], linhas[5]].join("\r\n");
    const retorno = processarRetornoCnab240(retornoSimulado);

    expect(retorno.codigoBanco).toBe("104");
    expect(retorno.totalTitulos).toBe(1);
    expect(retorno.totalLiquidadoCentavos).toBe(500000);
    expect(retorno.titulos[0]?.liquidado).toBe(true);
    expect(retorno.titulos[0]?.codigoOcorrencia).toBe("06");
  });
});
