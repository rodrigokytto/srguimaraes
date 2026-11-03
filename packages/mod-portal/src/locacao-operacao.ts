import { z } from "zod";
export const publicarLocacaoEntrada = z
  .object({
    clienteId: z.string().uuid(),
    titulo: z.string().trim().min(2).max(200),
    texto: z.string().trim().min(10).max(100000),
    primeiraCompetencia: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
  })
  .strict();
export const competenciaLocacaoEntrada = z
  .object({
    contratoId: z.string().uuid(),
    competencia: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
  })
  .strict();
export const despesaLocacaoEntrada = competenciaLocacaoEntrada
  .extend({
    id: z.string().uuid(),
    descricao: z.string().trim().min(3).max(200),
    valorCentavos: z.number().int().positive().max(1_000_000_000_000),
    evidencia: z.string().trim().min(10).max(500),
  })
  .strict();
export const decisaoDespesaLocacao = z
  .object({
    id: z.string().uuid(),
    revisao: z.number().int().positive(),
    acao: z.enum(["aprovar", "rejeitar", "cancelar"]),
    motivo: z.string().trim().min(10).max(500),
  })
  .strict();
export const reaberturaLocacaoEntrada = competenciaLocacaoEntrada
  .extend({
    impressaoEsperada: z.string().regex(/^[a-f0-9]{64}$/),
    impressaoAnterior: z.string().regex(/^[a-f0-9]{64}$/),
    motivo: z.string().trim().min(10).max(500),
  })
  .strict();
export type DespesaLocacao = z.infer<typeof despesaLocacaoEntrada> & {
  autor: string;
  em: string;
  revisao: number;
  situacao: "pendente" | "aprovada" | "rejeitada" | "cancelada";
  decisao?: { ator: string; em: string; motivo: string };
};
export type ReaberturaLocacao = {
  impressaoNova: string;
  impressaoAnterior: string;
  revisaoAnterior: number;
  autor: string;
  motivo: string;
  em: string;
};

export const fechamentoLocacaoEntrada = competenciaLocacaoEntrada
  .extend({ impressaoEsperada: z.string().regex(/^[a-f0-9]{64}$/) })
  .strict();
