import { describe, expect, it } from "vitest";
import { lerOfx, resumirExtratoOfx } from "./extrato-ofx.ts";

/** OFX 1.x fictício: salário mensal, parcela de empréstimo, aluguel, juros de cheque especial e uma devolução. */
function ofx() {
  const t = (data: string, valor: string, memo: string) =>
    `<STMTTRN>\n<TRNTYPE>OTHER\n<DTPOSTED>${data}120000[-3:BRT]\n<TRNAMT>${valor}\n<MEMO>${memo}\n</STMTTRN>`;
  const meses = ["202608", "202609", "202610"];
  const linhas = meses.flatMap((m, i) => [
    t(`${m}05`, "4500.00", "CRED SALARIO EMPRESA FICTICIA"),
    t(`${m}10`, "-650.00", `PARCELA EMPRESTIMO ${i + 1}/24`),
    t(`${m}11`, "-1200.00", "ALUGUEL IMOBILIARIA EXEMPLO"),
    t(`${m}15`, "-300.00", "MERCADO"),
    t(`${m}20`, "-38.90", "JUROS LIMITE CHEQUE ESPECIAL"),
    t(`${m}21`, "800.00", "TRANSF MESMA TITULARIDADE"),
  ]);
  linhas.push(t("20261022", "-150.00", "CHQ DEVOLVIDO MOTIVO 11"));
  return `OFXHEADER:100\nDATA:OFXSGML\nCHARSET:1252\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>341\n</BANKACCTFROM><BANKTRANLIST>\n${linhas.join("\n")}\n</BANKTRANLIST><LEDGERBAL><BALAMT>1520.33\n<DTASOF>20261031\n</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
}
const b64 = (s: string) => Buffer.from(s, "latin1").toString("base64");

describe("extrato OFX pelo motor próprio", () => {
  it("lê lançamentos, período e saldo", () => {
    const e = lerOfx(ofx());
    expect(e).toMatchObject({ inicio: "2026-08-05", fim: "2026-10-22", meses: 3, saldoFinalCentavos: 152_033 });
    expect(e.transacoes).toHaveLength(19);
  });
  it("acha renda recorrente, parcelas, aluguel e sinais de aperto sem guardar descrições", () => {
    const r = resumirExtratoOfx(b64(ofx()));
    expect(r).toMatchObject({
      rendaMediaCentavos: 450_000,
      estabilidadeRenda: "estável",
      mesesComRenda: 3,
      parcelasEmprestimosCentavos: 65_000,
      comprometimentoParcelasPct: 14,
      aluguelAtualMediaCentavos: 120_000,
      devolucoesCheque: 1,
      mesesComJurosChequeEspecial: 3,
      mesesAnalisados: 3,
      origem: "extrato_ofx",
    });
    const texto = JSON.stringify(r);
    for (const proibido of ["EMPRESA", "IMOBILIARIA EXEMPLO", "MERCADO", "MESMA TITULARIDADE"])
      expect(texto).not.toContain(proibido);
  });
  it("recusa arquivo que não é OFX", () => {
    expect(() => resumirExtratoOfx(b64("nome;valor\nfulano;10"))).toThrow("não é um extrato OFX");
  });
});
