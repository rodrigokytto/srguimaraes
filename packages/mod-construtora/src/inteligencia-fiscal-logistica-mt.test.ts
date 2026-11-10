import { describe, expect, it } from "vitest";
import {
  calcularDifalMt,
  consultarEstoqueAlmoxarifadoUltra,
  POLOS_REGIONAIS_MT,
  validarChaveNfeSefazMt,
} from "./inteligencia-fiscal-logistica-mt.js";

describe("Inteligência Fiscal e Logística de Mato Grosso (Onda 2)", () => {
  describe("Validador Fiscal Automatizado SEFAZ-MT (Módulo 11)", () => {
    it("deve validar com sucesso uma chave de NF-e válida de MT (51)", () => {
      // Chave estruturada com dígito verificador calculado
      // cUF=51 (MT), AAMM=2611, CNPJ=03456789000112, MOD=55, SERIE=001, N=000049201, TP=1, CNF=12345678
      const chaveBase = "5126110345678900011255001000049201112345678";
      // Calculando DV módulo 11
      let peso = 2;
      let soma = 0;
      for (let i = chaveBase.length - 1; i >= 0; i--) {
        soma += Number.parseInt(chaveBase[i] || "0", 10) * peso;
        peso = peso === 9 ? 2 : peso + 1;
      }
      const resto = soma % 11;
      const dv = resto === 0 || resto === 1 ? 0 : 11 - resto;
      const chaveCompleta = `${chaveBase}${dv}`;

      const res = validarChaveNfeSefazMt(chaveCompleta);
      expect(res.valida).toBe(true);
      expect(res.dados?.cUF).toBe("51");
      expect(res.dados?.nomeUf).toContain("Mato Grosso");
      expect(res.dados?.digitoVerificadorCalculado).toBe(dv);
    });

    it("deve rejeitar chave com tamanho diferente de 44 dígitos", () => {
      const res = validarChaveNfeSefazMt("123456");
      expect(res.valida).toBe(false);
      expect(res.motivo).toContain("44 dígitos");
    });

    it("deve rejeitar chave com dígito verificador incorreto", () => {
      const chaveInvalida = "51261103456789000112550010000492011123456789";
      const res = validarChaveNfeSefazMt(chaveInvalida);
      expect(res.valida).toBe(false);
      expect(res.motivo).toContain("Dígito verificador inválido");
    });
  });

  describe("Equalizador de DIFAL MT & TCO Fiscal", () => {
    it("deve calcular 10% de DIFAL para mercadorias vindas de SP (17% interno - 7% interestadual)", () => {
      const entrada = {
        valorMercadoriaCentavos: 100000, // R$ 1.000,00
        freteCentavos: 10000, // R$ 100,00 (Total base = R$ 1.100,00)
        ufOrigem: "SP",
      };

      const res = calcularDifalMt(entrada);
      expect(res.ufOrigem).toBe("SP");
      expect(res.aliquotaInterestadualOrigem).toBe(7);
      expect(res.aliquotaInternaMt).toBe(17);
      expect(res.percentualDifal).toBe(10);
      // 10% de R$ 1.100,00 = R$ 110,00 = 11000 centavos
      expect(res.valorDifalCentavos).toBe(11000);
      expect(res.tcoFiscalTotalCentavos).toBe(110000 + 11000); // R$ 1.210,00
      expect(res.impactoBarreiraFiscal).toBe("alto");
      expect(res.parecerFiscal).toContain("DIFAL de 10%");
    });

    it("deve isentar de DIFAL compras internas dentro de MT", () => {
      const entrada = {
        valorMercadoriaCentavos: 100000,
        freteCentavos: 5000,
        ufOrigem: "MT",
      };

      const res = calcularDifalMt(entrada);
      expect(res.ufOrigem).toBe("MT");
      expect(res.percentualDifal).toBe(0);
      expect(res.valorDifalCentavos).toBe(0);
      expect(res.tcoFiscalTotalCentavos).toBe(105000); // Apenas mercadoria + frete
      expect(res.impactoBarreiraFiscal).toBe("sem_impacto");
      expect(res.parecerFiscal).toContain("livre de barreira fiscal");
    });

    it("deve aplicar FETHAB quando aplicável sobre Madeira", () => {
      const entrada = {
        valorMercadoriaCentavos: 100000, // R$ 1.000,00
        freteCentavos: 0,
        ufOrigem: "MT",
        categoriaInsumo: "Madeira",
      };

      const res = calcularDifalMt(entrada);
      expect(res.valorFethabCentavos).toBe(1500); // 1.5% = R$ 15,00
      expect(res.tcoFiscalTotalCentavos).toBe(101500);
    });
  });

  describe("Sincronização de Estoque Almoxarifado Ultra ⇄ Construtora", () => {
    it("deve recomendar transferência interna quando houver saldo em estoque Ultra", () => {
      const res = consultarEstoqueAlmoxarifadoUltra("Cimento", 50);
      expect(res.saldoSuficiente).toBe(true);
      expect(res.recomendacaoIa).toBe("transferencia_interna_imediata");
      expect(res.itemEncontrado?.codigoSku).toBe("CIM-CP2-50KG");
      expect(res.economiaEstimadaCentavos).toBeGreaterThan(0);
      expect(res.mensagem).toContain("transferência interna imediata");
    });

    it("deve recomendar compra externa de mercado quando o saldo for insuficiente", () => {
      const res = consultarEstoqueAlmoxarifadoUltra("Cimento", 500); // Ultra tem 140
      expect(res.saldoSuficiente).toBe(false);
      expect(res.recomendacaoIa).toBe("comprar_externamente_mercado");
      expect(res.mensagem).toContain("compra externa");
    });

    it("deve liberar cotação de mercado para itens inexistentes no almoxarifado", () => {
      const res = consultarEstoqueAlmoxarifadoUltra("ItemInexistenteXyz", 10);
      expect(res.saldoSuficiente).toBe(false);
      expect(res.recomendacaoIa).toBe("comprar_externamente_mercado");
      expect(res.mensagem).toContain("não encontrado no estoque");
    });
  });

  describe("Polos Regionais de Mato Grosso Homologados", () => {
    it("deve conter os 4 polos fundamentais de MT", () => {
      const codigos = POLOS_REGIONAIS_MT.map((p) => p.codigoPolo);
      expect(codigos).toContain("POLO_TANGARA");
      expect(codigos).toContain("POLO_CUIABA_VG");
      expect(codigos).toContain("POLO_RONDONOPOLIS");
      expect(codigos).toContain("POLO_SINOP_NORTE");
    });

    it("deve ter o Polo Tangará da Serra com distância 0km e tempo mínimo", () => {
      const poloTangara = POLOS_REGIONAIS_MT.find((p) => p.codigoPolo === "POLO_TANGARA");
      expect(poloTangara).toBeDefined();
      expect(poloTangara?.distanciaKmTangara).toBe(0);
      expect(poloTangara?.fornecedoresHomologados.length).toBeGreaterThanOrEqual(3);
    });
  });
});
