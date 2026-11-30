/**
 * Base comum das rotas de operação do ERP (PDV, estoque, compras, folha, trilha, eventos e perguntas ao razão).
 *
 * - Toda rota exige sessão da equipe (401), permissão da área (403) e empresa resolvida pelo site da sessão (404).
 * - Os dados ficam no repositório de registros do schema `dados`, sempre com tenant e empresa.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export interface DepsBaseErp {
  repositorio: RepositorioRegistros;
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  agora?: () => Date;
}

export class ErroOperacaoErp extends Error {
  status: number;
  constructor(m: string, status = 400) {
    super(m);
    this.status = status;
  }
}

export interface CtxErp {
  tenant: string;
  empresa: string;
  autor: string;
  permissoes: string[];
}

export interface PermissoesArea {
  ler: string[];
  gravar: string[];
  rotulo: string;
}

/** Permissões do ERP operacional: quem opera o financeiro também opera caixa, estoque e compras. */
export const PERMISSOES_OPERACAO: PermissoesArea = {
  ler: [
    "*",
    "portal.financeiro",
    "financeiro.ler",
    "financeiro.operar",
    "financeiro.admin",
    "acesso.gerenciar",
    "erp.ler",
  ],
  gravar: ["*", "portal.financeiro", "financeiro.operar", "financeiro.admin", "acesso.gerenciar", "erp.operar"],
  rotulo: "a operação do ERP",
};

/** Folha tem salário e documento do trabalhador: só administração financeira ou de acesso. */
export const PERMISSOES_FOLHA: PermissoesArea = {
  ler: ["*", "financeiro.admin", "acesso.gerenciar", "rh.folha"],
  gravar: ["*", "financeiro.admin", "acesso.gerenciar", "rh.folha"],
  rotulo: "a folha",
};

/** Trilha de auditoria: leitura por auditor ou administração; ninguém apaga ou edita. */
export const PERMISSOES_TRILHA: PermissoesArea = {
  ler: ["*", "financeiro.admin", "acesso.gerenciar", "auditoria.ler"],
  gravar: ["*", "financeiro.admin", "acesso.gerenciar"],
  rotulo: "a trilha de auditoria",
};

export const centavos = z.number().int().min(0).max(100_000_000_000);
export const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");
export const competencia = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Competência no formato AAAA-MM.");

/** Monta o embrulho de rota com sessão, permissão e empresa, e traduz os erros de validação. */
export function criarRotaErp(deps: DepsBaseErp, area: PermissoesArea) {
  const contexto = async (req: FastifyRequest, reply: FastifyReply, gravar: boolean): Promise<CtxErp | null> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ ok: false, erro: "Entre no painel da equipe." });
      return null;
    }
    const lista = gravar ? area.gravar : area.ler;
    if (!s.permissoes.some((p) => lista.includes(p))) {
      reply.code(403).send({ ok: false, erro: `Sem permissão para ${gravar ? "gravar em" : "ver"} ${area.rotulo}.` });
      return null;
    }
    const e = await deps.resolverSite(s.site);
    if (!e) {
      reply.code(404).send({ ok: false, erro: "Empresa não encontrada." });
      return null;
    }
    return { tenant: e.tenantId, empresa: e.empresaId, autor: s.usuarioId, permissoes: s.permissoes };
  };
  return (gravar: boolean, fn: (c: CtxErp, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      const c = await contexto(req, reply, gravar);
      if (!c) return;
      try {
        return await fn(c, req, reply);
      } catch (e) {
        if (e instanceof ErroOperacaoErp) return reply.code(e.status).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError) {
          return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
        }
        throw e;
      }
    };
}

/** Número sequencial por empresa e série, dentro da transação (o repositório serializa por tenant). */
export async function proximoNumero(
  tx: {
    obter<T>(t: string, id: string): Promise<T | null>;
    salvar<T>(t: string, id: string, e: string | null, v: T): Promise<void>;
  },
  empresa: string,
  serie: string,
): Promise<number> {
  const id = `${empresa}:${serie}`;
  const atual = (await tx.obter<{ valor: number }>("erp_sequencia", id))?.valor ?? 0;
  await tx.salvar("erp_sequencia", id, empresa, { valor: atual + 1 });
  return atual + 1;
}
