import { describe, expect, it } from "vitest";
import { lerRetornoCnab } from "./cnab.ts";

/** Monta uma linha de largura fixa: cada campo é [posição inicial (1-based), texto]. */
function linha(tamanho: number, campos: Array<[number, string]>) {
  const l = Array.from({ length: tamanho }, () => " ");
  for (const [pos, txt] of campos) for (let i = 0; i < txt.length; i++) l[pos - 1 + i] = txt[i] as string;
  return l.join("");
}
const num = (v: number, tam: number) => String(Math.round(v * 100)).padStart(tam, "0");

function cnab240(titulos: Array<{ nosso: string; mov: string; valor: number; pago: number; credito: string }>) {
  const linhas = [
    linha(240, [
      [1, "748"],
      [4, "0000"],
      [8, "0"],
    ]),
    linha(240, [
      [1, "748"],
      [4, "0001"],
      [8, "1"],
    ]),
  ];
  let seq = 1;
  for (const t of titulos) {
    linhas.push(
      linha(240, [
        [1, "748"],
        [4, "0001"],
        [8, "3"],
        [9, String(seq++).padStart(5, "0")],
        [14, "T"],
        [16, t.mov],
        [38, t.nosso.padEnd(20, " ")],
        [59, "DOC-1".padEnd(15, " ")],
        [74, "10112026"],
        [82, num(t.valor, 15)],
      ]),
      linha(240, [
        [1, "748"],
        [4, "0001"],
        [8, "3"],
        [9, String(seq++).padStart(5, "0")],
        [14, "U"],
        [16, t.mov],
        [78, num(t.pago, 15)],
        [93, num(t.pago - 1.5, 15)],
        [138, t.credito],
        [146, t.credito],
      ]),
    );
  }
  linhas.push(
    linha(240, [
      [1, "748"],
      [4, "0001"],
      [8, "5"],
    ]),
    linha(240, [
      [1, "748"],
      [4, "9999"],
      [8, "9"],
    ]),
  );
  return linhas.join("\r\n");
}

describe("retorno CNAB 240 (FEBRABAN)", () => {
  it("lê nosso número, ocorrência, valor pago, valor creditado e datas dos segmentos T e U", () => {
    const r = lerRetornoCnab(
      cnab240([
        { nosso: "00012345", mov: "06", valor: 350.9, pago: 352.4, credito: "12112026" },
        { nosso: "00012346", mov: "02", valor: 100, pago: 0, credito: "00000000" },
      ]),
    );
    expect(r.formato).toBe("240");
    expect(r.banco).toBe("748");
    expect(r.sha256).toHaveLength(64);
    expect(r.titulos).toHaveLength(2);
    expect(r.titulos[0]).toMatchObject({
      nossoNumero: "00012345",
      numeroDocumento: "DOC-1",
      ocorrencia: "06",
      liquidacao: true,
      valorTitulo: 350.9,
      valorPago: 352.4,
      valorCreditado: 350.9,
      dataOcorrencia: "2026-11-12",
      dataCredito: "2026-11-12",
    });
    // Entrada confirmada não é dinheiro na conta.
    expect(r.titulos[1]).toMatchObject({ ocorrencia: "02", liquidacao: false, dataCredito: null });
  });

  it("recusa arquivo que não é CNAB", () => {
    expect(() => lerRetornoCnab("OFXHEADER:100\n<OFX></OFX>")).toThrow(/CNAB/);
    expect(() => lerRetornoCnab("")).toThrow(/CNAB/);
    // Linha de largura certa, mas sem o header do arquivo no começo.
    expect(() =>
      lerRetornoCnab(
        linha(240, [
          [1, "748"],
          [8, "3"],
          [14, "T"],
        ]),
      ),
    ).toThrow(/header/);
  });
});

describe("datas do retorno", () => {
  it("data impossível no calendário não vira data", () => {
    const linhas = [
      linha(240, [
        [1, "748"],
        [8, "0"],
      ]),
      linha(240, [
        [1, "748"],
        [8, "3"],
        [14, "T"],
        [16, "06"],
        [38, "1"],
      ]),
      linha(240, [
        [1, "748"],
        [8, "3"],
        [14, "U"],
        [16, "06"],
        [138, "31022026"],
        [146, "15132026"],
      ]),
    ].join("\n");
    expect(lerRetornoCnab(linhas).titulos[0]).toMatchObject({ dataOcorrencia: null, dataCredito: null });
  });
});

describe("retorno CNAB 400", () => {
  const header = (banco: string) =>
    linha(400, [
      [1, "0"],
      [2, "2"],
      [77, banco],
    ]);
  const detalhe = (o: { nosso: string; oc: string; valor: number; pago: number; data: string; credito: string }) =>
    linha(400, [
      [1, "1"],
      [71, o.nosso.padStart(12, "0")],
      [109, o.oc],
      [111, o.data],
      [117, "DOC-9".padEnd(10, " ")],
      [147, "101126"],
      [153, num(o.valor, 13)],
      [254, num(o.pago, 13)],
      [296, o.credito],
    ]);

  it("lê o layout do Bradesco (237) com liquidação normal, em cartório e após baixa", () => {
    const conteudo = [
      header("237"),
      detalhe({ nosso: "77", oc: "06", valor: 200, pago: 200, data: "121126", credito: "131126" }),
      detalhe({ nosso: "78", oc: "15", valor: 90, pago: 95.3, data: "121126", credito: "131126" }),
      detalhe({ nosso: "79", oc: "09", valor: 50, pago: 0, data: "121126", credito: "000000" }),
      linha(400, [[1, "9"]]),
    ].join("\n");
    const r = lerRetornoCnab(conteudo);
    expect(r.formato).toBe("400");
    expect(r.banco).toBe("237");
    expect(r.titulos.map((t) => [t.nossoNumero, t.liquidacao])).toEqual([
      ["000000000077", true],
      ["000000000078", true],
      ["000000000079", false],
    ]);
    expect(r.titulos[1]).toMatchObject({ valorTitulo: 90, valorPago: 95.3, dataCredito: "2026-11-13" });
  });

  it("não adivinha layout de outro banco no CNAB 400", () => {
    expect(() => lerRetornoCnab([header("001"), linha(400, [[1, "1"]])].join("\n"))).toThrow(
      /CNAB 400 do banco 001 ainda não é lido/,
    );
  });
});
