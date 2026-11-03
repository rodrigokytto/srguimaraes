import { calcularRepasse } from "@plataforma/mod-imobiliaria";
import { z } from "zod";

type TermosRepasse = {
  taxaAdmTipo: "fixa" | "percentual" | null;
  taxaAdmValor: number | null;
  taxaPrimeiraLocacaoCentavos: number | null;
  partes: { pessoaId: string; papel: string; percentualRepasse: number | null }[];
};

const valor = z.number().int().min(0).max(1_000_000_000_000);
export const entradaSimulacaoRepasse = z
  .object({
    recebidoCentavos: valor,
    despesasCentavos: valor,
    primeiraLocacao: z.boolean(),
  })
  .strict();

/** Hipóteses declaradas: não concilia recebimento, não fecha competência e não autoriza pagamento. */
export function simularRepasseLocacao(contrato: TermosRepasse, entrada: z.input<typeof entradaSimulacaoRepasse>) {
  const d = entradaSimulacaoRepasse.parse(entrada);
  if (!contrato.taxaAdmTipo || contrato.taxaAdmValor === null)
    throw Error("Confira a taxa de administração no contrato salvo.");
  if (d.primeiraLocacao && contrato.taxaPrimeiraLocacaoCentavos === null)
    throw Error("Informe a taxa da primeira locação no contrato salvo, mesmo quando for zero.");
  const administracao =
    contrato.taxaAdmTipo === "fixa"
      ? contrato.taxaAdmValor
      : Number((BigInt(d.recebidoCentavos) * BigInt(contrato.taxaAdmValor) + 5000n) / 10000n);
  const primeira = d.primeiraLocacao ? contrato.taxaPrimeiraLocacaoCentavos! : 0;
  const locadores = contrato.partes.filter((p) => p.papel === "locador");
  if (locadores.some((p) => p.percentualRepasse === null)) throw Error("Confira a participação de todos os locadores.");
  const rateio = calcularRepasse({
    recebimentosConfirmadosCentavos: d.recebidoCentavos,
    baseAdministracaoCentavos: 0,
    taxaAdministracaoPontosBase: 0,
    despesasAutorizadasCentavos: administracao + primeira + d.despesasCentavos,
    proprietarios: locadores
      .map((p) => ({ id: p.pessoaId, participacaoPontosBase: p.percentualRepasse! }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  });
  return {
    modo: "simulacao" as const,
    recebidoCentavos: d.recebidoCentavos,
    administracaoCentavos: administracao,
    primeiraLocacaoCentavos: primeira,
    despesasCentavos: d.despesasCentavos,
    liquidoCentavos: rateio.liquidoCentavos,
    proprietarios: rateio.proprietarios,
    aviso:
      "Valores informados, não conciliados. Taxas fixas integrais; tributos não calculados. Não fecha competência nem autoriza pagamento.",
  };
}
