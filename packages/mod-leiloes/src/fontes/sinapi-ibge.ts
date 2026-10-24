/**
 * IBGE/SIDRA, tabela 2296 (SINAPI): custo médio do m² da construção por UF, mensal. Dado aberto, sem chave.
 * Variável 48 = custo médio m² em moeda corrente; 1198 = variação em doze meses.
 */
export const URL_SINAPI_IBGE = (uf = 51) => `https://apisidra.ibge.gov.br/values/t/2296/n3/${uf}/v/48,1198/p/last%203`;

export interface CustoConstrucao {
  uf: string;
  valorM2: number;
  /** Mês de referência no formato MM/AAAA. */
  referencia: string;
  variacao12mPct: number | null;
  fonte: string;
  url: string;
  consultadoEm: string;
}

/** Lê a resposta do SIDRA (primeira linha é o cabeçalho) e devolve o mês mais recente com valor. */
export function lerSinapiIbge(bruto: unknown, agora: Date, uf = 51): CustoConstrucao {
  if (!Array.isArray(bruto) || bruto.length < 2) throw Error("Resposta do SIDRA vazia ou fora do contrato.");
  const linhas = (bruto as Record<string, string>[]).slice(1).filter((l) => l?.D1C === String(uf));
  const valor = (variavel: string) =>
    linhas
      .filter((l) => l.D2C === variavel && /^\d{6}$/.test(l.D3C ?? "") && /^-?\d+(\.\d+)?$/.test(l.V ?? ""))
      .sort((a, b) => a.D3C!.localeCompare(b.D3C!));
  const custo = valor("48").at(-1);
  if (!custo) throw Error("SIDRA sem custo médio do m² para a UF.");
  const v = Number(custo.V);
  if (!(v > 300 && v < 20_000)) throw Error("Custo do m² fora da faixa esperada.");
  const mes = custo.D3C!;
  const ano = Number(mes.slice(0, 4)),
    m = Number(mes.slice(4));
  if (ano * 12 + m > agora.getUTCFullYear() * 12 + agora.getUTCMonth() + 1) throw Error("Referência futura.");
  const doze = valor("1198").find((l) => l.D3C === mes);
  return {
    uf: custo.D1N ?? "UF",
    valorM2: v,
    referencia: `${mes.slice(4)}/${mes.slice(0, 4)}`,
    variacao12mPct: doze ? Number(doze.V) : null,
    fonte: "IBGE/SINAPI — tabela 2296, custo médio do m² (moeda corrente)",
    url: URL_SINAPI_IBGE(uf),
    consultadoEm: agora.toISOString(),
  };
}
