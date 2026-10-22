import { z } from "zod";

const dinheiro = z.number().int().min(0).max(1_000_000_000_000);
export const entradaEmprestimo = z
  .object({
    modalidade: z.enum(["emprestimo_pessoal", "capital_giro", "consignado"]),
    solicitadoCentavos: dinheiro.positive(),
    custosFinanciadosCentavos: dinheiro.default(0),
    taxaMensal: z.number().min(0).max(20),
    prazoMeses: z.number().int().min(1).max(600),
    rendaCentavos: dinheiro.positive(),
    compromissosCentavos: dinheiro,
    limiteComprometimento: z.number().min(1).max(100),
  })
  .strict();
export const premissasEmprestimo = entradaEmprestimo.pick({
  taxaMensal: true,
  prazoMeses: true,
  custosFinanciadosCentavos: true,
});
const teto = (n: number) => Math.ceil(n - 1e-7);
/** Comparação matemática de parcelas mensais regulares; não é oferta bancária nem CET. */
export function analisarEmprestimo(entrada: z.input<typeof entradaEmprestimo>) {
  const e = entradaEmprestimo.parse(entrada);
  const principalCentavos = e.solicitadoCentavos + e.custosFinanciadosCentavos;
  const calcular = (renda: number, taxa: number) => {
    const i = taxa / 100;
    const fator = i === 0 ? 1 / e.prazoMeses : i / -Math.expm1(-e.prazoMeses * Math.log1p(i));
    const parcelaCentavos = teto(principalCentavos * fator);
    const orcamentoCentavos = Math.floor((renda * e.limiteComprometimento) / 100) - e.compromissosCentavos;
    return {
      parcelaCentavos,
      folgaCentavos: orcamentoCentavos - parcelaCentavos,
      rendaNecessariaCentavos: teto(((parcelaCentavos + e.compromissosCentavos) * 100) / e.limiteComprometimento),
      principalMaximoCentavos: Math.max(0, Math.floor(Math.max(0, orcamentoCentavos) / fator)),
    };
  };
  const atual = calcular(e.rendaCentavos, e.taxaMensal);
  return {
    versaoMotor: "emprestimos-explicaveis-1",
    modalidade: e.modalidade,
    principalCentavos,
    ...atual,
    totalParcelasCentavos: atual.parcelaCentavos * e.prazoMeses,
    custoAcimaDoLiquidoCentavos: atual.parcelaCentavos * e.prazoMeses - e.solicitadoCentavos,
    taxaAnualEquivalente: Math.expm1(12 * Math.log1p(e.taxaMensal / 100)) * 100,
    concessaoAutomatica: false as const,
    cenarios: [
      { nome: "Premissa atual", ...atual },
      { nome: "Renda 20% menor", ...calcular(Math.floor(e.rendaCentavos * 0.8), e.taxaMensal) },
      { nome: "Taxa mensal +1 ponto", ...calcular(e.rendaCentavos, e.taxaMensal + 1) },
    ],
    avisos: [
      "Estimativa Price com parcelas mensais regulares e primeira parcela após um mês. Não é CET nem oferta bancária.",
      "Informe todos os custos financiados, inclusive IOF, tarifas e seguros aplicáveis. Não são calculados automaticamente.",
      "Custos pagos à vista, carência e datas irregulares não estão incluídos. Confira o fluxo e o CET oficial da instituição.",
      ...(e.modalidade === "consignado"
        ? [
            "Exige margem consignável confirmada pela instituição e autorização do titular. A premissa interna não substitui a margem oficial.",
          ]
        : []),
      ...(e.modalidade === "capital_giro"
        ? ["A renda informada representa a capacidade mensal disponível da empresa, não o faturamento bruto."]
        : []),
      "A análise prepara a revisão humana; não concede, recusa, contrata ou libera crédito.",
    ],
  };
}
export type AnaliseEmprestimo = ReturnType<typeof analisarEmprestimo>;
