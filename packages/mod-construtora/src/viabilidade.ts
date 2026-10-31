import { z } from "zod";

const dinheiro = z.number().int().nonnegative().max(1000000000000);
export const entradaViabilidade = z
  .object({
    terrenoCentavos: dinheiro,
    obraCentavos: dinheiro,
    outrosCentavos: dinheiro,
    unidades: z.number().int().min(1).max(10000),
    precoUnidadeCentavos: dinheiro.refine((n) => n > 0),
    mesesObra: z.number().int().min(1).max(120),
    inicioRecebimentos: z.number().int().min(0).max(120),
    mesesRecebimentos: z.number().int().min(1).max(120),
    despesasVendaPercentual: z.number().min(0).max(50),
    taxaDescontoAnual: z.number().min(0).max(100),
  })
  .strict();
/** Cenários aritméticos de premissas explícitas. Não prevê venda, preço, prazo ou aprovação de crédito. */
export function simularViabilidade(entrada: z.input<typeof entradaViabilidade>) {
  const e = entradaViabilidade.parse(entrada),
    bruta = e.unidades * e.precoUnidadeCentavos;
  if (!Number.isSafeInteger(bruta) || bruta > 100000000000000) throw Error("Valores excedem o limite da simulação.");
  const distribuir = (total: number, partes: number, i: number) =>
    Math.floor(total / partes) + (i === partes - 1 ? total % partes : 0);
  const cenarios = [
    { nome: "Preços -10% e obra +10%", preco: 0.9, custo: 1.1 },
    { nome: "Base", preco: 1, custo: 1 },
    { nome: "Preços +10% e obra -5%", preco: 1.1, custo: 0.95 },
  ].map((c) => {
    const receita = Math.round(bruta * c.preco),
      obra = Math.round(e.obraCentavos * c.custo),
      despesas = Math.round((receita * e.despesasVendaPercentual) / 100);
    const custo = e.terrenoCentavos + obra + e.outrosCentavos + despesas,
      ultimo = Math.max(e.mesesObra, e.inicioRecebimentos + e.mesesRecebimentos - 1);
    let acumulado = 0,
      minimo = 0,
      vpl = 0,
      payback: number | null = null;
    const fluxo = Array.from({ length: ultimo + 1 }, (_, mes) => {
      const indice = mes - e.inicioRecebimentos,
        recebido = indice >= 0 && indice < e.mesesRecebimentos ? distribuir(receita, e.mesesRecebimentos, indice) : 0;
      const desembolso =
        (mes === 0 ? e.terrenoCentavos + e.outrosCentavos : 0) +
        (mes >= 1 && mes <= e.mesesObra ? distribuir(obra, e.mesesObra, mes - 1) : 0) +
        (indice >= 0 && indice < e.mesesRecebimentos ? distribuir(despesas, e.mesesRecebimentos, indice) : 0);
      const liquido = recebido - desembolso;
      acumulado += liquido;
      minimo = Math.min(minimo, acumulado);
      vpl += liquido / (1 + e.taxaDescontoAnual / 100) ** (mes / 12);
      return {
        mes,
        recebimentosCentavos: recebido,
        desembolsosCentavos: desembolso,
        liquidoCentavos: liquido,
        acumuladoCentavos: acumulado,
      };
    });
    // Retorno de caixa somente após todos os saldos negativos, evitando falso payback no mês inicial.
    let ultimoNegativo = -1;
    for (const m of fluxo) if (m.acumuladoCentavos < 0) ultimoNegativo = m.mes;
    if (ultimoNegativo >= 0 && ultimoNegativo < ultimo)
      payback = fluxo.find((m) => m.mes > ultimoNegativo && m.acumuladoCentavos >= 0)?.mes ?? null;
    return {
      nome: c.nome,
      receitaCentavos: receita,
      custoCentavos: custo,
      resultadoCentavos: receita - custo,
      margemPercentual: receita ? ((receita - custo) / receita) * 100 : null,
      vplCentavos: Math.round(vpl),
      capitalNecessarioCentavos: -minimo,
      retornoCaixaMes: payback,
      fluxo,
    };
  });
  return {
    metodo: "fluxo-mensal-premissas-v1",
    premissas: e,
    cenarios,
    aviso:
      "Recebimentos e obra distribuídos uniformemente nos meses informados. Inclua em outros custos tudo o que não estiver discriminado. Os cenários são hipóteses, não previsão de mercado nem avaliação do terreno.",
  };
}
