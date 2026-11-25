/**
 * SCR (Sistema de Informações de Crédito do Banco Central) pelo Registrato.
 *
 * Só instituição financeira consulta o SCR direto (Resolução CMN 4.571/2017). A imobiliária recebe o relatório
 * "Empréstimos e Financiamentos (SCR)" que a própria pessoa emite de graça no Registrato (gov.br prata ou ouro)
 * e registra aqui os totais da data-base. O código de autenticidade permite conferir o relatório no serviço do
 * Banco Central "Verificar autenticidade dos relatórios do Registrato". Nada de instituição, contrato ou CPF.
 */
import { z } from "zod";

const centavos = z.number().int().min(0).max(1e13);

export const entradaScrRegistrato = z
  .object({
    id: z.string().uuid(),
    pessoaId: z.string().uuid(),
    /** Mês da data-base do relatório, AAAA-MM. */
    dataBase: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    aVencerCentavos: centavos,
    vencidoCentavos: centavos,
    prejuizoCentavos: centavos,
    limiteCentavos: centavos,
    instituicoes: z.number().int().min(0).max(200),
    codigoAutenticidade: z.string().trim().max(80).optional(),
    /** O analista conferiu o código no serviço do Banco Central. */
    autenticidadeConferida: z.boolean(),
  })
  .strict();
export type EntradaScrRegistrato = z.infer<typeof entradaScrRegistrato>;

export function resumoScrRegistrato(e: EntradaScrRegistrato): Record<string, string | number | boolean> {
  const r: Record<string, string | number | boolean> = {
    origem: "registrato_entregue_pela_pessoa",
    dataBase: e.dataBase,
    aVencerCentavos: e.aVencerCentavos,
    vencidoCentavos: e.vencidoCentavos,
    prejuizoCentavos: e.prejuizoCentavos,
    limiteCentavos: e.limiteCentavos,
    endividamentoCentavos: e.aVencerCentavos + e.vencidoCentavos + e.prejuizoCentavos,
    instituicoes: e.instituicoes,
    autenticidadeConferida: e.autenticidadeConferida,
  };
  if (e.codigoAutenticidade) r.codigoAutenticidade = e.codigoAutenticidade;
  return r;
}
