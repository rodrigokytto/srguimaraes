import { z } from "zod";
import { analisarEmprestimo } from "./emprestimos.ts";
import { analisarCredito } from "./inteligencia-credito.ts";

const dinheiro = z.number().int().nonnegative().max(1_000_000_000_000);
const operacao = z.object({
  produto: z.string(),
  valorBemCentavos: dinheiro.positive(),
  entradaCentavos: dinheiro,
  rendaCentavos: dinheiro.positive(),
  compromissosCentavos: dinheiro,
  limiteComprometimento: z.number().min(1).max(100),
});
const fonte = z.object({
  modalidade: z.string(),
  inicio: z.string().date(),
  fim: z.string().date(),
  consultadaEm: z.string().datetime(),
  fonte: z.string().url(),
  instituicoes: z
    .array(
      z.object({
        cnpjBase: z.string().min(1).max(32),
        instituicao: z.string().min(1).max(200),
        taxaMensal: z.number().finite().nonnegative(),
        taxaAnual: z.number().finite().nonnegative(),
      }),
    )
    .max(500),
});
export const entradaComparacaoInstituicoes = z
  .object({
    prazoMeses: z.number().int().min(1).max(600),
    sistema: z.enum(["sac", "price"]),
    instituicoes: z.array(z.string().min(1).max(32)).min(1).max(10),
  })
  .strict();
/** Referência histórica não é cotação ou concessão. Não há chamada de rede nem mudança do dossiê. */
export function compararInstituicoes(
  dados: z.input<typeof operacao>,
  referencia: z.input<typeof fonte>,
  opcoes: z.input<typeof entradaComparacaoInstituicoes>,
  agora = new Date(),
) {
  const d = operacao.parse(dados),
    r = fonte.parse(referencia),
    e = entradaComparacaoInstituicoes.parse(opcoes);
  const host = new URL(r.fonte).hostname;
  if (host !== "olinda.bcb.gov.br") throw Error("Fonte de referência não autorizada.");
  const hoje = agora.getTime(),
    fim = Date.parse(r.fim),
    consulta = Date.parse(r.consultadaEm);
  if (
    fim > hoje ||
    Date.parse(r.inicio) > fim ||
    hoje - fim > 90 * 86400000 ||
    consulta > hoje + 60000 ||
    hoje - consulta > 86400000
  )
    throw Error("Referência indisponível, futura ou defasada. Atualize a consulta.");
  const pessoal = d.produto === "emprestimo_pessoal";
  if (!(pessoal ? r.modalidade === "pessoal" : d.produto === "imobiliario" && r.modalidade.startsWith("imobiliario_")))
    throw Error("A modalidade pública não corresponde ao produto deste dossiê.");
  if (pessoal && (e.sistema !== "price" || d.entradaCentavos !== 0))
    throw Error("Empréstimo pessoal exige cenário Price e entrada zero.");
  if (
    new Set(e.instituicoes).size !== e.instituicoes.length ||
    new Set(r.instituicoes.map((i) => i.cnpjBase)).size !== r.instituicoes.length
  )
    throw Error("Instituição duplicada na comparação.");
  const cenarios = e.instituicoes
    .map((codigo) => {
      const i = r.instituicoes.find((i) => i.cnpjBase === codigo);
      if (!i) throw Error("Instituição não consta na referência vigente.");
      let primeiraParcelaCentavos: number,
        ultimaParcelaCentavos: number,
        totalEstimadoCentavos: number,
        folgaCentavos: number,
        rendaNecessariaCentavos: number;
      if (pessoal) {
        const a = analisarEmprestimo({
          modalidade: "emprestimo_pessoal",
          solicitadoCentavos: d.valorBemCentavos,
          rendaCentavos: d.rendaCentavos,
          compromissosCentavos: d.compromissosCentavos,
          limiteComprometimento: d.limiteComprometimento,
          taxaMensal: i.taxaMensal,
          prazoMeses: e.prazoMeses,
        });
        primeiraParcelaCentavos = a.parcelaCentavos;
        ultimaParcelaCentavos = a.parcelaCentavos;
        totalEstimadoCentavos = a.totalParcelasCentavos;
        folgaCentavos = a.folgaCentavos;
        rendaNecessariaCentavos = a.rendaNecessariaCentavos;
      } else {
        const { produto: _produto, ...financeiro } = d;
        const a = analisarCredito({ ...financeiro, taxaAnual: i.taxaAnual, prazoMeses: e.prazoMeses });
        const c = a.alternativas.find((c) => c.sistema === e.sistema)!;
        ({ primeiraParcelaCentavos, ultimaParcelaCentavos, folgaCentavos, rendaNecessariaCentavos } = c);
        totalEstimadoCentavos = c.totalParcelasCentavos;
      }
      return {
        instituicao: i.instituicao,
        cnpjBase: i.cnpjBase,
        taxaMensal: i.taxaMensal,
        taxaAnual: i.taxaAnual,
        sistema: e.sistema,
        prazoMeses: e.prazoMeses,
        primeiraParcelaCentavos,
        ultimaParcelaCentavos,
        totalEstimadoCentavos,
        folgaCentavos,
        rendaNecessariaCentavos,
        cabeNaPremissa: folgaCentavos >= 0,
        aprovacaoBancaria: false as const,
        cetAnual: null,
      };
    })
    .sort((a, b) => a.totalEstimadoCentavos - b.totalEstimadoCentavos || a.instituicao.localeCompare(b.instituicao));
  return {
    natureza: "simulacao_com_referencia_publica" as const,
    envioExterno: false as const,
    modalidade: r.modalidade,
    inicio: r.inicio,
    fim: r.fim,
    consultadaEm: r.consultadaEm,
    fonte: r.fonte,
    cenarios,
    diferencaEntreExtremosCentavos:
      Math.max(...cenarios.map((c) => c.totalEstimadoCentavos)) -
      Math.min(...cenarios.map((c) => c.totalEstimadoCentavos)),
    aviso:
      "Cenários internos com taxas históricas do Banco Central. Não são propostas, CET, elegibilidade ou aprovação bancária. Não incluem IOF, seguros, tarifas ou correção por TR/IPCA. A instituição confirma produto, prazo, custos e condições individuais.",
  };
}
export type ComparacaoInstituicoes = ReturnType<typeof compararInstituicoes>;
