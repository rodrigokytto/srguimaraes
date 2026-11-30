import { describe, expect, it } from "vitest";
import { lerRetornoCnab } from "./cnab.ts";

/** Monta uma linha de largura fixa a partir de campos [posição inicial 1-indexada, valor]. */
function linha(largura: number, campos: Array<[number, string]>): string {
  const l = Array.from({ length: largura }, () => " ");
  for (const [ini, valor] of campos) for (let i = 0; i < valor.length; i++) l[ini - 1 + i] = valor[i]!;
  return l.join("");
}
const num = (v: number, tam: number) => String(v).padStart(tam, "0");

function retorno240(titulos: Array<{ nosso: string; doc: string; ocorr: string; valor: number; pago: number }>) {
  const header = linha(240, [
    [1, "748"],
    [4, "0000"],
    [8, "0"],
    [144, "18112026"],
  ]);
  const detalhes = titulos.flatMap((t, i) => [
    linha(240, [
      [1, "748"],
      [8, "3"],
      [9, num(i * 2 + 1, 5)],
      [14, "T"],
      [16, t.ocorr],
      [38, t.nosso.padEnd(20)],
      [59, t.doc.padEnd(15)],
      [74, "20112026"],
      [82, num(t.valor, 15)],
      [106, `uso-${i}`.padEnd(25)],
      // CPF/CNPJ do pagador (posições 134-148) é ignorado pelo leitor.
      [134, "000000000000000"],
      [199, num(150, 15)],
    ]),
    linha(240, [
      [1, "748"],
      [8, "3"],
      [9, num(i * 2 + 2, 5)],
      [14, "U"],
      [16, t.ocorr],
      [18, num(Math.max(t.pago - t.valor, 0), 15)],
      [78, num(t.pago, 15)],
      [93, num(t.pago - 150, 15)],
      [138, "17112026"],
      [146, "18112026"],
    ]),
  ]);
  const trailer = linha(240, [
    [1, "748"],
    [8, "9"],
  ]);
  return [header, ...detalhes, trailer].join("\r\n");
}

describe("leitor de retorno CNAB (FEBRABAN)", () => {
  it("lê o CNAB 240 juntando os segmentos T e U, com valor pago e data do crédito", () => {
    const r = lerRetornoCnab(
      retorno240([
        { nosso: "00000000000123", doc: "LAN-1", ocorr: "06", valor: 25050, pago: 25550 },
        { nosso: "456", doc: "LAN-2", ocorr: "02", valor: 1000, pago: 0 },
      ]),
    );
    expect(r.layout).toBe("cnab240");
    expect(r.banco).toBe("748");
    expect(r.titulos).toHaveLength(2);
    const [t1, t2] = r.titulos;
    expect(t1).toMatchObject({
      nossoNumero: "00000000000123",
      numeroDocumento: "LAN-1",
      codigoOcorrencia: "06",
      liquidacao: true,
      valorTitulo: 250.5,
      valorPago: 255.5,
      valorLiquido: 254,
      tarifa: 1.5,
      jurosMulta: 5,
      vencimento: "2026-11-20",
      dataOcorrencia: "2026-11-17",
      dataCredito: "2026-11-18",
      usoEmpresa: "uso-0",
    });
    expect(t2?.liquidacao).toBe(false);
    expect(t2?.descricaoOcorrencia).toContain("Entrada confirmada");
    // Nada do pagador (nome, CPF/CNPJ) sai do leitor.
    expect(JSON.stringify(r)).not.toContain("000000000000000");
  });

  it("lê o CNAB 400 pelo mapa do banco e recusa banco não mapeado", () => {
    const header = linha(400, [
      [1, "02RETORNO"],
      [77, "237"],
      [95, "181126"],
    ]);
    const det = linha(400, [
      [1, "1"],
      [38, "uso-x".padEnd(25)],
      [71, "000000004521"],
      [109, "06"],
      [111, "171126"],
      [117, "DOC-9".padEnd(10)],
      [147, "201126"],
      [153, num(14500, 13)],
      [176, num(250, 13)],
      [254, num(14500, 13)],
      [267, num(0, 13)],
      [296, "181126"],
    ]);
    const r = lerRetornoCnab([header, det, linha(400, [[1, "9"]])].join("\n"));
    expect(r.layout).toBe("cnab400");
    expect(r.titulos[0]).toMatchObject({
      nossoNumero: "000000004521",
      numeroDocumento: "DOC-9",
      liquidacao: true,
      valorPago: 145,
      tarifa: 2.5,
      dataCredito: "2026-11-18",
      dataOcorrencia: "2026-11-17",
    });
    const outro = linha(400, [
      [1, "02RETORNO"],
      [77, "999"],
    ]);
    expect(() => lerRetornoCnab([outro, det].join("\n"))).toThrow(/não mapeado/);
  });

  it("recusa arquivo que não é retorno CNAB", () => {
    expect(() => lerRetornoCnab("isto não é cnab")).toThrow(/CNAB/);
  });
});
