import type { DossieCredito } from "@plataforma/api/catalogo";

type Instituicao = DossieCredito["instituicoes"][number];

function baseComparavel(i: Instituicao, hoje: string) {
  if (
    i.situacao !== "aprovada" ||
    !i.validade ||
    i.validade < hoje ||
    i.indexador !== "prefixado" ||
    (i.amortizacao !== "sac" && i.amortizacao !== "price") ||
    !i.valorAprovadoCentavos ||
    !i.parcelaCentavos ||
    !i.prazoMeses ||
    i.cetAnual === undefined
  )
    return null;
  return `${i.valorAprovadoCentavos}:${i.prazoMeses}:${i.amortizacao}:${i.entradaExigidaCentavos ?? "nao-informada"}`;
}

export function compararPropostas(instituicoes: Instituicao[], hoje: string) {
  const encerrada = instituicoes.some((i) => i.situacao === "contratada" || i.situacao === "liberada");
  const grupos = new Map<string, { menor: number; quantidade: number }>();
  const linhas = instituicoes.map((instituicao) => {
    const chave = encerrada ? null : baseComparavel(instituicao, hoje);
    if (chave && instituicao.cetAnual !== undefined) {
      const grupo = grupos.get(chave);
      grupos.set(chave, {
        menor: Math.min(grupo?.menor ?? instituicao.cetAnual, instituicao.cetAnual),
        quantidade: (grupo?.quantidade ?? 0) + 1,
      });
    }
    return { instituicao, chave };
  });
  return linhas.map(({ instituicao, chave }) => {
    const grupo = chave ? grupos.get(chave) : undefined;
    return {
      instituicao,
      vencida: instituicao.situacao === "aprovada" && !!instituicao.validade && instituicao.validade < hoje,
      menorCet: !!grupo && grupo.quantidade > 1 && instituicao.cetAnual === grupo.menor,
    };
  });
}
