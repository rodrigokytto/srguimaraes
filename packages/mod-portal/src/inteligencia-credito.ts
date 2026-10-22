import { z } from "zod";
import type { DossieCredito } from "./credito.ts";

const dinheiro = z.number().int().min(0).max(1_000_000_000_000);
export const premissasCredito = z
  .object({
    taxaAnual: z.number().min(0).max(40),
    prazoMeses: z.number().int().min(12).max(420),
    custosIniciaisCentavos: dinheiro.default(0),
    quedaRendaPercentual: z.number().min(0).max(80).default(20),
    aumentoTaxaPontos: z.number().min(0).max(30).default(2),
  })
  .strict();
export const entradaAnaliseCredito = premissasCredito
  .extend({
    valorBemCentavos: dinheiro.positive(),
    entradaCentavos: dinheiro,
    rendaCentavos: dinheiro.positive(),
    compromissosCentavos: dinheiro,
    limiteComprometimento: z.number().min(1).max(100),
  })
  .refine((e) => e.entradaCentavos < e.valorBemCentavos, "A entrada deve ser menor que o valor do bem.");
type Entrada = z.output<typeof entradaAnaliseCredito>;
const teto = (n: number) => Math.ceil(n - 1e-7);

/** Cálculo financeiro interno, não um modelo de probabilidade de concessão. Valores monetários em centavos. */
function alternativas(e: Entrada, renda: number, taxa: number) {
  const principal = e.valorBemCentavos - e.entradaCentavos;
  const mensal = Math.expm1(Math.log1p(taxa / 100) / 12);
  const n = e.prazoMeses;
  const orcamento = Math.max(0, Math.floor((renda * e.limiteComprometimento) / 100) - e.compromissosCentavos);
  return (["sac", "price"] as const).map((sistema) => {
    const fator =
      sistema === "sac" ? 1 / n + mensal : mensal === 0 ? 1 / n : mensal / -Math.expm1(-n * Math.log1p(mensal));
    const primeiraParcelaCentavos = teto(principal * fator);
    const ultimaParcelaCentavos = sistema === "sac" ? teto((principal / n) * (1 + mensal)) : primeiraParcelaCentavos;
    const totalJurosCentavos = Math.max(
      0,
      Math.round(sistema === "sac" ? (principal * mensal * (n + 1)) / 2 : principal * fator * n - principal),
    );
    const financiamentoMaximoCentavos = Math.max(0, Math.floor(orcamento / fator + 1e-7));
    const folgaCentavos =
      Math.floor((renda * e.limiteComprometimento) / 100) - e.compromissosCentavos - primeiraParcelaCentavos;
    return {
      sistema,
      primeiraParcelaCentavos,
      ultimaParcelaCentavos,
      totalJurosCentavos,
      totalParcelasCentavos: principal + totalJurosCentavos,
      folgaCentavos,
      cabeNaPremissa: folgaCentavos >= 0,
      comprometimentoPercentual: renda > 0 ? ((primeiraParcelaCentavos + e.compromissosCentavos) / renda) * 100 : null,
      rendaNecessariaCentavos: teto(
        ((primeiraParcelaCentavos + e.compromissosCentavos) * 100) / e.limiteComprometimento,
      ),
      financiamentoMaximoCentavos,
      entradaAdicionalCentavos: Math.max(0, principal - financiamentoMaximoCentavos),
    };
  });
}
export function analisarCredito(entrada: z.input<typeof entradaAnaliseCredito>) {
  const e = entradaAnaliseCredito.parse(entrada);
  const principal = e.valorBemCentavos - e.entradaCentavos;
  const cenarios = [
    { codigo: "base", nome: "Premissa atual", rendaCentavos: e.rendaCentavos, taxaAnual: e.taxaAnual },
    {
      codigo: "renda",
      nome: `Renda ${e.quedaRendaPercentual}% menor`,
      rendaCentavos: Math.floor(e.rendaCentavos * (1 - e.quedaRendaPercentual / 100)),
      taxaAnual: e.taxaAnual,
    },
    {
      codigo: "taxa",
      nome: `Taxa +${e.aumentoTaxaPontos} pontos ao ano`,
      rendaCentavos: e.rendaCentavos,
      taxaAnual: e.taxaAnual + e.aumentoTaxaPontos,
    },
  ].map((c) => ({ ...c, alternativas: alternativas(e, c.rendaCentavos, c.taxaAnual) }));
  return {
    versaoMotor: "credito-explicavel-1",
    premissas: e,
    principalCentavos: principal,
    percentualFinanciado: (principal / e.valorBemCentavos) * 100,
    desembolsoInicialCentavos: e.entradaCentavos + e.custosIniciaisCentavos,
    orcamentoParcelaCentavos: Math.max(
      0,
      Math.floor((e.rendaCentavos * e.limiteComprometimento) / 100) - e.compromissosCentavos,
    ),
    alternativas: cenarios[0]!.alternativas,
    cenarios,
    limites: [
      "Estimativa interna; não decide concessão nem representa proposta ou política de uma instituição.",
      "Sem seguros, correção monetária, tarifas recorrentes ou CET; custos iniciais informados são apresentados à parte.",
      "Renda necessária significa renda comprovável. Aumentar o prazo pode elevar o custo total e depende de elegibilidade externa.",
      "Primeira parcela arredondada para cima em centavos. Totais são estimativas com a taxa e o prazo informados, não fluxo de caixa contratual.",
    ],
  };
}
export type AnaliseCredito = ReturnType<typeof analisarCredito>;

/** Estado documental é evidência de workflow, não leitura ou autenticação do conteúdo dos arquivos. */
export function planoDossie(d: DossieCredito, hoje: string) {
  const encerrado =
    ["cancelada", "recusada_internamente"].includes(d.situacao) ||
    d.instituicoes?.some((i) => i.situacao === "liberada");
  const acoes: { codigo: string; titulo: string; motivo: string }[] = [];
  const rotulos: Record<string, string> = {
    identificacao: "identificação",
    renda: "renda",
    imovel: "documentação do bem",
    autorizacao: "autorização",
  };
  if (!encerrado) {
    if (d.prazo < hoje)
      acoes.push({
        codigo: "prazo",
        titulo: "Revisar o prazo vencido",
        motivo: `O prazo informado terminou em ${d.prazo}. Defina o próximo marco com o responsável.`,
      });
    for (const item of d.documentos) {
      if (item.situacao === "pendente")
        acoes.push({
          codigo: `documento_${item.tipo}`,
          titulo: `Conferir ${rotulos[item.tipo]}`,
          motivo:
            "Item pendente no dossiê. A análise usa o estado cadastrado; não leu nem validou o conteúdo do documento.",
        });
      if (item.situacao === "dispensado")
        acoes.push({
          codigo: `dispensa_${item.tipo}`,
          titulo: `Revisar a dispensa de ${rotulos[item.tipo]}`,
          motivo: "Dispensa não equivale a prova documental. Confira a justificativa e a exigência da instituição.",
        });
    }
    if (d.situacao === "revisao")
      acoes.push({
        codigo: "revisao",
        titulo: "Designar revisor independente",
        motivo: "A decisão exige outra pessoa; a análise não substitui o parecer ou a revisão.",
      });
    for (const i of d.instituicoes ?? [])
      if (i.situacao === "aprovada" && i.validade && i.validade < hoje)
        acoes.push({
          codigo: `validade_${i.instituicao}`,
          titulo: "Renovar condição vencida",
          motivo: `Retorno registrado de ${i.instituicao} perdeu a validade. Não usar essas condições como oferta vigente.`,
        });
    if (!acoes.length)
      acoes.push({
        codigo: "conferencia",
        titulo: "Conferir premissas e preparar o próximo marco",
        motivo:
          "Ausência de pendências cadastrais não comprova elegibilidade, integridade documental ou aprovação da instituição.",
      });
  }
  return {
    encerrado: !!encerrado,
    prontidaoDocumental: d.documentos.length
      ? Math.round((d.documentos.filter((x) => x.situacao === "conferido").length / d.documentos.length) * 100)
      : 0,
    acoes,
  };
}
export type PlanoDossie = ReturnType<typeof planoDossie>;
