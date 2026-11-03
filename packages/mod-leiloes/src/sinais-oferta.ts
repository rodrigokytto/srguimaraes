import type { AnuncioMercado } from "./anuncio-mercado.ts";
export type PontoOferta = { em: string; preco: number } & Partial<
  Pick<AnuncioMercado, "operacao" | "tipo" | "area" | "baseArea">
>;
export function sinaisOferta(a: { preco: number; primeiraVezEm: string; historico: PontoOferta[] }, agora: Date) {
  const inicio = Date.parse(a.primeiraVezEm);
  const diasAcompanhados =
    Number.isFinite(inicio) && inicio <= +agora ? Math.floor((+agora - inicio) / 86400000) : null;
  const historico = a.historico
    .filter(
      (p) => Number.isFinite(Date.parse(p.em)) && Date.parse(p.em) <= +agora && Number.isFinite(p.preco) && p.preco > 0,
    )
    .slice()
    .sort((x, y) => Date.parse(x.em) - Date.parse(y.em));
  const atual = historico.at(-1),
    anterior = historico.at(-2);
  const compativel = !!(
    atual &&
    anterior &&
    atual.preco === a.preco &&
    Date.parse(atual.em) > Date.parse(anterior.em) &&
    atual.operacao &&
    atual.tipo &&
    atual.area &&
    atual.baseArea &&
    atual.operacao === anterior.operacao &&
    atual.tipo === anterior.tipo &&
    atual.area === anterior.area &&
    atual.baseArea === anterior.baseArea
  );
  const variacao = compativel ? Math.round((atual!.preco / anterior!.preco - 1) * 10000) / 100 : null;
  return {
    diasAcompanhados,
    primeiraObservacaoEm: diasAcompanhados === null ? null : a.primeiraVezEm,
    mudanca:
      variacao === null
        ? null
        : {
            anterior: anterior!.preco,
            atual: atual!.preco,
            anteriorEm: anterior!.em,
            atualEm: atual!.em,
            variacaoPct: variacao,
          },
    historico: [...new Map(historico.map((p) => [`${p.em}:${p.preco}`, { em: p.em, preco: p.preco }])).values()],
  };
}
