import { initTRPC, TRPCError } from "@trpc/server";
import type { BarramentoEventos } from "./eventos.ts";
import type { RegistroServicos } from "./servicos.ts";

/**
 * Contexto de cada requisição. O banco é opaco aqui (cada módulo tipa o seu),
 * o tenant vem da autenticação e todas as consultas rodam com RLS por tenant.
 */
export interface ContextoPlataforma {
  tenantId: string | null;
  usuarioId: string | null;
  permissoes: ReadonlySet<string>;
  db: unknown;
  eventos: BarramentoEventos;
  servicos: RegistroServicos;
}

/** A agenda da equipe é restrita à administração e ao perfil de proprietário do negócio. */
export function podeVerAgendaEquipe(permissoes: ReadonlySet<string>) {
  return permissoes.has("*") || permissoes.has("acesso.gerenciar") || permissoes.has("agenda.equipe.ler");
}

/** Texto mostrado ao público quando o servidor falha: o erro original (consulta SQL, parâmetros) fica só no log. */
export const MENSAGEM_ERRO_INTERNO = "Não conseguimos carregar agora. Tente de novo em instantes.";

const t = initTRPC.context<ContextoPlataforma>().create({
  errorFormatter({ shape, error }) {
    if (error.code !== "INTERNAL_SERVER_ERROR") return shape;
    const { stack: _stack, ...dados } = shape.data;
    return { ...shape, message: MENSAGEM_ERRO_INTERNO, data: dados };
  },
});

export const router = t.router;
export const unirRouters = t.mergeRouters;
export const procedimentoPublico = t.procedure;

/** Exige tenant identificado. */
export const procedimentoTenant = t.procedure.use(({ ctx, next }) => {
  if (!ctx.tenantId) {
    if (!ctx.usuarioId) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Sua sessão expirou ou não foi identificada. Entre novamente.",
      });
    }
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Tenant da organização não identificado." });
  }
  return next({ ctx: { ...ctx, tenantId: ctx.tenantId } });
});

/** Exige tenant e a permissão informada (ex.: "crm.oportunidade.criar"). */
export function procedimentoComPermissao(permissao: string) {
  return procedimentoTenant.use(({ ctx, next }) => {
    if (!ctx.permissoes.has(permissao) && !ctx.permissoes.has("*")) {
      throw new TRPCError({ code: "FORBIDDEN", message: `Permissão necessária: ${permissao}` });
    }
    return next();
  });
}

export type RouterModulo = ReturnType<typeof router>;

/** Chama procedimentos direto no servidor (testes, agentes, tarefas agendadas). */
export const criarChamador = t.createCallerFactory;
