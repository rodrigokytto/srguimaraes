import type { PrioridadeOperacional } from "@plataforma/mod-automacao";
import { type AreaEspecialista, esquemasEspecialistas } from "./especialistas.ts";

const nomes = {
  mercado: "Mercado imobiliário",
  financeiro: "Financeiro e crédito",
  otica: "Estoque da ótica",
  obras: "Planejamento de obras",
};
export function priorizarEvidencias(area: AreaEspecialista, bruto: unknown): PrioridadeOperacional {
  const dados = esquemasEspecialistas[area].parse(bruto) as Record<string, number>;
  const r: PrioridadeOperacional = { area, titulo: nomes[area], estado: "acompanhar", ordem: 10, motivos: [] };
  const sinal = (quantidade: number, ordem: number, texto: string) => {
    if (!quantidade) return;
    r.ordem = Math.max(r.ordem, ordem);
    r.motivos.push(`${quantidade.toLocaleString("pt-BR")} ${texto}`);
  };
  const semDados = () => {
    r.estado = "ausente";
    r.ordem = 0;
    r.motivos.push("Não há registros suficientes nesta área. Confira o cadastro e as fontes antes de interpretar.");
  };
  if (area === "financeiro") {
    sinal(dados.cobrancasVencidas!, 100, "cobranças vencidas para conferência interna.");
    sinal(dados.documentosPendentes!, 70, "documentos pendentes na mesa de crédito.");
    sinal(dados.dossiesEmRevisao!, 60, "dossiês em revisão; decisão permanece com a equipe e a instituição.");
    if (!dados.cobrancasAbertas && !dados.dossies) semDados();
  } else if (area === "obras") {
    sinal(dados.paralisadas!, 95, "obras cadastradas como paralisadas; conferir responsáveis e causas.");
    sinal(dados.prazosVencidos!, 80, "obras com prazo previsto vencido; isso não comprova atraso físico.");
    if (!dados.obras) semDados();
  } else if (area === "otica") {
    sinal(dados.itensEmFalta!, 85, "itens em falta para revisar reposição.");
    sinal(dados.itensParaRepor!, 65, "itens com indicação de reposição.");
    sinal(dados.itensParados!, 50, "itens com estoque parado para análise.");
    if (!dados.itensEstoque) semDados();
  } else {
    sinal(dados.fontesComFalha!, 75, "fontes com falha na última coleta registrada.");
    sinal(dados.semComparaveis!, 40, "anúncios sem amostra suficiente para comparação.");
    sinal(dados.sinaisParaRevisao!, 35, "sinais do radar para revisão; não são recomendação de investimento.");
    if (!dados.anuncios && !dados.fontesComFalha) semDados();
  }
  if (r.ordem >= 90) r.estado = "urgente";
  else if (r.ordem >= 35) r.estado = "atencao";
  if (!r.motivos.length)
    r.motivos.push(
      "Os registros consultados não acionaram as regras de prioridade. Isso não substitui a análise da equipe.",
    );
  return r;
}
