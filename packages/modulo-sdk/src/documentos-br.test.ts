import { describe, expect, it } from "vitest";
import {
  crc16Pix,
  extrairCodigosVerificaveis,
  lerBoleto,
  lerChaveDfe,
  lerPixCopiaECola,
  modulo10,
  vencimentoPorFator,
} from "./documentos-br.ts";

// Exemplo público de linha digitável do Banco do Brasil (R$ 1,00).
const LINHA_BB = "00190.50095 40144.816069 06809.350314 3 37370000000100";
// Exemplo de BR Code estático do Manual de Padrões para Iniciação do Pix (BCB), CRC 1D3D.
const PIX_MANUAL =
  "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D";

function dvChave(n: string) {
  let s = 0;
  let p = 2;
  for (let i = n.length - 1; i >= 0; i--) {
    s += (n.charCodeAt(i) - 48) * p;
    p = p === 9 ? 2 : p + 1;
  }
  const r = s % 11;
  return r < 2 ? 0 : 11 - r;
}
const CHAVE_43 = "5126110000000000019155001000001234100000001";
const CHAVE = CHAVE_43 + dvChave(CHAVE_43);

describe("boleto bancário", () => {
  it("lê banco, valor e código de barras da linha digitável com pontuação", () => {
    const r = lerBoleto(LINHA_BB);
    expect(r.ok).toBe(true);
    if (!r.ok || r.boleto.tipo !== "bancario") throw new Error("esperava boleto bancário");
    expect(r.boleto.banco).toBe("001");
    expect(r.boleto.valorCentavos).toBe(100);
    expect(r.boleto.codigoBarras).toBe("00193373700000001000500940144816060680935031");
  });
  it("lê o mesmo boleto pelo código de barras de 44 dígitos", () => {
    const r = lerBoleto("00193373700000001000500940144816060680935031");
    expect(r.ok && r.boleto.valorCentavos).toBe(100);
  });
  it("recusa dígito de campo trocado", () => {
    const r = lerBoleto(LINHA_BB.replace("00190.50095", "00190.50096"));
    expect(r).toEqual({ ok: false, erro: expect.stringContaining("dígito verificador") });
  });
  it("recusa DV geral trocado", () => {
    const r = lerBoleto("00194373700000001000500940144816060680935031");
    expect(r.ok).toBe(false);
  });
  it("recusa tamanho errado", () => expect(lerBoleto("123").ok).toBe(false));
});

describe("fator de vencimento (FEBRABAN)", () => {
  it("usa o ciclo novo a partir de 22/02/2025", () => {
    expect(vencimentoPorFator(1000)).toBe("2025-02-22");
    expect(vencimentoPorFator(1001)).toBe("2025-02-23");
  });
  it("calcula o ciclo antigo quando pedido", () => expect(vencimentoPorFator(9999, true)).toBe("2025-02-21"));
  it("fator zero é boleto sem vencimento", () => expect(vencimentoPorFator(0)).toBeNull());
});

describe("arrecadação (contas e tributos)", () => {
  const sem = "8360000000123456789012345678901234567890123";
  const cb = sem.slice(0, 3) + modulo10(sem) + sem.slice(3);
  it("lê segmento e valor do código de 44 dígitos", () => {
    const r = lerBoleto(cb);
    expect(r.ok).toBe(true);
    if (!r.ok || r.boleto.tipo !== "arrecadacao") throw new Error("esperava arrecadação");
    expect(r.boleto.segmentoDescricao).toBe("Energia elétrica e gás");
    expect(r.boleto.valorCentavos).toBe(1234);
  });
  it("lê a linha de 48 dígitos (4 blocos com DV)", () => {
    const linha = [0, 1, 2, 3].map((b) => {
      const bloco = cb.slice(b * 11, b * 11 + 11);
      return bloco + modulo10(bloco);
    });
    const r = lerBoleto(linha.join(" "));
    expect(r.ok && r.boleto.codigoBarras).toBe(cb);
  });
  it("recusa bloco com DV errado", () => {
    const linha = [0, 1, 2, 3].map((b) => `${cb.slice(b * 11, b * 11 + 11)}0`).join("");
    expect(lerBoleto(linha).ok).toBe(false);
  });
});

describe("chave de acesso de NF-e", () => {
  it("decompõe UF, mês, emitente, modelo, série e número", () => {
    const r = lerChaveDfe(CHAVE);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.chave).toMatchObject({
      uf: "MT",
      anoMesEmissao: "2026-11",
      documentoEmitente: "00000000000191",
      modeloDescricao: "NF-e",
      serie: 1,
      numero: 1234,
    });
  });
  it("aceita CNPJ alfanumérico no emitente (2026)", () => {
    const c43 = "512611" + "12ABC34501DE35" + "55" + "001" + "000001234" + "1" + "00000001";
    const r = lerChaveDfe(c43 + dvChave(c43));
    expect(r.ok).toBe(true);
  });
  it("recusa DV errado", () => {
    const errado = CHAVE.slice(0, 43) + ((Number(CHAVE[43]) + 1) % 10);
    expect(lerChaveDfe(errado).ok).toBe(false);
  });
});

describe("PIX Copia e Cola", () => {
  it("confere o CRC do exemplo do manual do BCB", () => {
    expect(crc16Pix(PIX_MANUAL.slice(0, -4))).toBe("1D3D");
  });
  it("extrai chave, recebedor e cidade", () => {
    const r = lerPixCopiaECola(PIX_MANUAL);
    expect(r).toEqual({
      ok: true,
      pix: expect.objectContaining({
        chave: "123e4567-e12b-12d1-a456-426655440000",
        nomeRecebedor: "Fulano de Tal",
        cidadeRecebedor: "BRASILIA",
        dinamico: false,
        txid: null,
      }),
    });
  });
  it("recusa PIX adulterado (CRC não bate)", () => {
    expect(lerPixCopiaECola(PIX_MANUAL.replace("Fulano", "Fulana")).ok).toBe(false);
  });
});

describe("extração de códigos num texto", () => {
  it("acha só o que passa na conferência", () => {
    const texto = `Pague com a linha ${LINHA_BB} ou PIX ${PIX_MANUAL}. Chave da nota: ${CHAVE}. Número solto 12346678901234567890123456789012345678901234.`;
    const tipos = extrairCodigosVerificaveis(texto).map((a) => a.tipo);
    expect(tipos.sort()).toEqual(["boleto", "chave_dfe", "pix"]);
  });
});
