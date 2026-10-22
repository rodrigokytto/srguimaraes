import { z } from "zod";

const fonte = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.25464/dados/ultimos/1?formato=json";
/** Série específica de crédito pessoal não consignado; não substitui cotação ou CET de uma instituição. */
export async function consultarReferenciaPessoal(requisitar: typeof fetch = fetch, agora = new Date()) {
  const r = await requisitar(fonte, {
    headers: { accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error("Referência oficial indisponível.");
  const texto = await r.text();
  if (texto.length > 10000) throw new Error("Resposta da referência fora do limite.");
  const [d] = z
    .array(z.object({ data: z.string().regex(/^01\/\d{2}\/\d{4}$/), valor: z.string().regex(/^\d+(?:\.\d+)?$/) }))
    .length(1)
    .parse(JSON.parse(texto));
  const [dia, mes, ano] = d!.data.split("/").map(Number);
  const data = new Date(Date.UTC(ano!, mes! - 1, dia!));
  const hoje = Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate());
  const idade = (hoje - data.getTime()) / 86400000;
  const taxaMensal = Number(d!.valor);
  if (data.getUTCMonth() !== mes! - 1 || idade < 0 || idade > 90 || !Number.isFinite(taxaMensal) || taxaMensal > 100)
    throw new Error("Período ou valor da referência inválido ou defasado.");
  return {
    serie: 25464,
    modalidade: "emprestimo_pessoal_nao_consignado",
    taxaMensal,
    unidade: "percentual_ao_mes",
    periodo: `${ano}-${String(mes).padStart(2, "0")}`,
    consultadaEm: agora.toISOString(),
    fonte,
    descricao:
      "Média ponderada das novas operações de crédito pessoal não consignado, pessoa física. Não é taxa individual, oferta ou CET.",
  };
}
export type ReferenciaCreditoPessoal = Awaited<ReturnType<typeof consultarReferenciaPessoal>>;
