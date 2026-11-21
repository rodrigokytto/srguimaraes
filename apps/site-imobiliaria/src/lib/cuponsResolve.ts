import type { ResultadoSimulacaoCupomLoja } from "../../../api/src/erp-loja-operacao-modelo.ts";
export type CupomPromocional = NonNullable<ResultadoSimulacaoCupomLoja["cupom"]>;
export type ResultadoValidacaoCupom = ResultadoSimulacaoCupomLoja;
export interface ContextoSimulacaoCupom {
  valorPedidoCentavos: number;
  freteCentavos: number;
  bairro?: string;
  categorias?: string[];
}
/** Consulta comercial sem consumo de usos, identidade presumida ou fallback promocional fictício. */
export async function simularCupomResolve(
  site: string,
  codigo: string,
  contexto: ContextoSimulacaoCupom,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<ResultadoValidacaoCupom> {
  const resposta = await fetcher(`/api/loja-resolve/cupons/simular?site=${encodeURIComponent(site)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ codigo, ...contexto }),
    signal,
    cache: "no-store",
  });
  const corpo = (await resposta.json().catch(() => ({}))) as Partial<ResultadoValidacaoCupom> & { erro?: string };
  if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível consultar o cupom. Tente novamente.");
  if (
    typeof corpo.valido !== "boolean" ||
    corpo.simulacao !== true ||
    !Number.isSafeInteger(corpo.valorDescontoCentavos) ||
    !Number.isSafeInteger(corpo.descontoFreteCentavos) ||
    !Number.isSafeInteger(corpo.valorFinalCentavos) ||
    (corpo.valido && !corpo.cupom)
  ) {
    throw new Error("Resposta inválida na consulta de cupom.");
  }
  return corpo as ResultadoValidacaoCupom;
}
