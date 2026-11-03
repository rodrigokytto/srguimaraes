import { z } from "zod";
import { entradaSimulacao, simularFinanciamento } from "./financiamento.ts";

export const entradaPreAnalise = entradaSimulacao.omit({ valorImovel: true }).extend({
  rendaMensal: z.number().positive().max(1_000_000_000),
  compromissosMensais: z.number().nonnegative().max(1_000_000_000),
  capacidadeCivilDeclarada: z.boolean(),
});
export type EntradaPreAnalise = z.input<typeof entradaPreAnalise>;
/** Triagem interna determinística. Não consulta CPF, bureau, FGTS ou decisão de instituição. */
export function preAnalisarCompra(
  valorImovel: number,
  dados: EntradaPreAnalise,
  politica: { entradaMinimaPct: number; prazoMaximoMeses: number },
) {
  const e = entradaPreAnalise.parse(dados);
  const simulacao = simularFinanciamento({ ...e, valorImovel });
  const parcelaDisponivel = Math.max(0, e.rendaMensal * 0.3 - e.compromissosMensais);
  const criterios = [
    {
      chave: "capacidade_civil",
      descricao: "Capacidade civil declarada para contratar, sujeita à comprovação",
      atendido: e.capacidadeCivilDeclarada,
    },
    {
      chave: "entrada",
      descricao: `Entrada mínima interna de ${politica.entradaMinimaPct}% para esta triagem`,
      atendido: Math.round(e.entrada * 100) >= Math.round(valorImovel * politica.entradaMinimaPct),
    },
    {
      chave: "prazo",
      descricao: `Prazo máximo interno de ${politica.prazoMaximoMeses} meses`,
      atendido: e.prazoMeses <= politica.prazoMaximoMeses,
    },
    {
      chave: "capacidade",
      descricao: "Primeira parcela e compromissos informados dentro de 30% da renda",
      atendido: Math.round(simulacao.primeiraParcela * 100) <= Math.round(parcelaDisponivel * 100),
    },
  ];
  return {
    situacao: criterios.every((c) => c.atendido)
      ? ("enquadramento_preliminar" as const)
      : ("ajustes_necessarios" as const),
    aprovacaoBancaria: false as const,
    criterios,
    parcelaDisponivel: Math.round(parcelaDisponivel * 100) / 100,
    rendaNecessaria: Math.ceil(((simulacao.primeiraParcela + e.compromissosMensais) / 0.3) * 100) / 100,
    simulacao,
    premissas: {
      ...politica,
      limiteComprometimentoPct: 30,
      taxaAnualInformada: e.taxaAnual,
      sistema: e.sistema ?? "sac",
    },
    pendencias: [
      "Conferir identidade, capacidade civil e documentação dos proponentes.",
      "Comprovar renda, compromissos, origem da entrada e eventual uso de FGTS.",
      "Analisar restrições, documentação e avaliação do imóvel pela instituição.",
      "Confirmar taxa, CET, seguros, tarifas, indexador e política de cada banco.",
    ],
    aviso:
      "Enquadramento preliminar por dados declarados e premissas internas. Não é aprovação, reserva ou oferta bancária. A estimativa não inclui seguros, tarifas ou correção do saldo.",
  };
}
