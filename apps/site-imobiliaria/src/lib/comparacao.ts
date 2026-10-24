/** Contas explicáveis do acervo, sem presumir custos ausentes nem misturar terreno e construção. */
interface Comparavel {
  tipo: string;
  finalidades: readonly string[];
  precoVenda?: number | null;
  precoAluguel?: number | null;
  areaConstruida?: number | null;
  areaTerreno?: number | null;
  valorCondominio?: number | null;
  iptuAnual?: number | null;
}
const valorValido = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= 0;
export function resumoComparacao(i: Comparavel) {
  const rural = ["terreno", "chacara", "sitio", "fazenda"].includes(i.tipo);
  const area = rural ? i.areaTerreno : i.areaConstruida;
  const pendencias: string[] = [];
  if (!valorValido(i.valorCondominio)) pendencias.push("condomínio mensal");
  if (!valorValido(i.iptuAnual)) pendencias.push("IPTU anual");
  if (!valorValido(area) || area <= 0) pendencias.push(rural ? "área do terreno" : "área construída");
  const manutencao =
    valorValido(i.valorCondominio) && valorValido(i.iptuAnual) ? i.valorCondominio + i.iptuAnual / 12 : null;
  return {
    baseArea: rural ? "terreno" : "construída",
    precoM2:
      i.finalidades.includes("venda") && valorValido(i.precoVenda) && i.precoVenda > 0 && valorValido(area) && area > 0
        ? i.precoVenda / area
        : null,
    custoLocacao:
      i.finalidades.includes("aluguel") && valorValido(i.precoAluguel) && i.precoAluguel > 0 && manutencao !== null
        ? i.precoAluguel + manutencao
        : null,
    manutencao,
    pendencias,
  };
}
