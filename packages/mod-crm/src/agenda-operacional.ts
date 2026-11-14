import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

export const entradaCompromisso = z
  .object({
    id: z.string().uuid(),
    versao: z.number().int().nonnegative(),
    titulo: z.string().trim().min(3).max(180),
    tipo: z.enum(["visita", "atendimento", "tarefa", "reuniao", "financeiro"]),
    inicio: z.string().datetime(),
    fim: z.string().datetime(),
    responsavelId: z.string().uuid(),
    pessoaId: z.string().uuid().nullable(),
    imovelId: z.string().uuid().nullable().optional(),
    pedidoId: z.string().uuid().nullable().optional(),
    status: z.enum(["agendado", "confirmado", "em_andamento", "concluido", "cancelado"]),
    local: z.string().trim().max(300),
    observacoes: z.string().trim().max(6000),
    motivoCancelamento: z.string().trim().max(1000),
  })
  .refine((i) => Date.parse(i.fim) > Date.parse(i.inicio), "O fim deve ser posterior ao início.")
  .refine((i) => Date.parse(i.fim) - Date.parse(i.inicio) <= 7 * 86400000, "O compromisso deve ter até sete dias.")
  .refine((i) => i.status !== "cancelado" || i.motivoCancelamento.length >= 3, "Informe o motivo do cancelamento.");
export type EntradaCompromisso = z.infer<typeof entradaCompromisso>;
export type CompromissoOperacional = EntradaCompromisso & {
  empresaId: string;
  criadoEm: string;
  atualizadoEm: string;
  historico: {
    id: string;
    ator: string;
    em: string;
    versao: number;
    status: EntradaCompromisso["status"];
    campos: string[];
  }[];
};
export class AgendaOperacional {
  private repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  listar(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<CompromissoOperacional>("agenda_operacional", empresa));
  }
  async salvar(
    tenant: string,
    empresa: string,
    ator: string,
    entrada: EntradaCompromisso,
    podeGerenciarEquipe = false,
  ) {
    const i = entradaCompromisso.parse(entrada);
    return this.repo.transacao(tenant, async (tx) => {
      const existente = await tx.obterRegistro<CompromissoOperacional>("agenda_operacional", i.id);
      if (existente && existente.empresaId !== empresa)
        throw new TRPCError({ code: "NOT_FOUND", message: "Compromisso não encontrado." });
      const anterior = existente?.valor;
      if (!podeGerenciarEquipe && (i.responsavelId !== ator || (anterior && anterior.responsavelId !== ator)))
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Somente compromissos atribuídos a você podem ser alterados.",
        });
      if ((anterior?.versao ?? 0) !== i.versao)
        throw new TRPCError({ code: "CONFLICT", message: "A versão mudou. Atualize antes de salvar." });
      if (!["cancelado", "concluido"].includes(i.status)) {
        const itens = await tx.listar<CompromissoOperacional>("agenda_operacional", empresa);
        if (
          itens.some(
            (a) =>
              a.id !== i.id &&
              a.responsavelId === i.responsavelId &&
              !["cancelado", "concluido"].includes(a.status) &&
              Date.parse(a.inicio) < Date.parse(i.fim) &&
              Date.parse(a.fim) > Date.parse(i.inicio),
          )
        )
          throw new TRPCError({ code: "CONFLICT", message: "O responsável já tem compromisso neste horário." });
      }
      const em = this.agora().toISOString(),
        versao = i.versao + 1;
      const evento = {
        id: randomUUID(),
        ator,
        em,
        versao,
        status: i.status,
        campos: Object.keys(i).filter(
          (k) =>
            k !== "versao" &&
            (!anterior || i[k as keyof EntradaCompromisso] !== anterior[k as keyof EntradaCompromisso]),
        ),
      };
      const salvo: CompromissoOperacional = {
        ...i,
        empresaId: empresa,
        versao,
        criadoEm: anterior?.criadoEm ?? em,
        atualizadoEm: em,
        historico: [...(anterior?.historico ?? []), evento],
      };
      await tx.salvar("agenda_operacional", i.id, empresa, salvo);
      await tx.salvar("agenda_operacional_historico", evento.id, empresa, {
        ...evento,
        compromissoId: i.id,
        anterior: anterior ? { ...anterior, historico: undefined } : null,
        atual: { ...salvo, historico: undefined },
      });
      return salvo;
    });
  }
}
