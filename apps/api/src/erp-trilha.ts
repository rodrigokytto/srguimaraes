/**
 * Trilha de auditoria do ERP encadeada por SHA-256, gravada por empresa.
 *
 * Cada registro guarda o hash do anterior; o hash dele cobre todos os campos e o hash anterior. Alterar, apagar ou
 * reordenar qualquer registro quebra a cadeia, e a rota de verificação aponta o primeiro registro inválido.
 * Substitui a lista na memória que gerava "hash" com texto aleatório e operador/IP informados pelo próprio cliente.
 * O resumo não pode levar CPF, telefone, e-mail ou receita: quem registra passa só identificadores e valores.
 */
import { createHash } from "node:crypto";
import type { TransacaoRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarRotaErp, type DepsBaseErp, ErroOperacaoErp, PERMISSOES_TRILHA } from "./erp-operacao-base.ts";

export const HASH_INICIAL = "0".repeat(64);
const TIPO_REGISTRO = "erp_trilha";
const TIPO_CABECA = "erp_trilha_cabeca";

export interface EntradaTrilha {
  modulo: string;
  acao: string;
  entidade: string;
  entidadeId?: string | null;
  resumo?: Record<string, string | number | boolean | null>;
  baseLegal?: string | null;
}

export interface RegistroTrilha {
  seq: number;
  empresaId: string;
  em: string;
  autor: string;
  modulo: string;
  acao: string;
  entidade: string;
  entidadeId: string | null;
  resumo: Record<string, string | number | boolean | null>;
  baseLegal: string | null;
  hashAnterior: string;
  hash: string;
}

/** JSON com chaves em ordem: o mesmo registro sempre gera o mesmo hash. */
function canonico(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonico).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .filter((k) => o[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonico(o[k])}`)
    .join(",")}}`;
}

export function calcularHashTrilha(r: Omit<RegistroTrilha, "hash">): string {
  return createHash("sha256").update(canonico(r)).digest("hex");
}

const idRegistro = (empresa: string, seq: number) => `${empresa}:${String(seq).padStart(12, "0")}`;

/** Termos de saúde ocular (módulo, ação ou entidade). "RECEITA" sozinho não entra: no ERP é faturamento. */
function tocaSaudeOcular(...campos: (string | null | undefined)[]): boolean {
  return campos.some((campo) =>
    /OTICA|OFTALM|OPTOMETR/.test(
      String(campo ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase(),
    ),
  );
}

export class ServicoTrilhaErp {
  private d: DepsBaseErp;
  private agora: () => Date;
  constructor(d: DepsBaseErp) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }

  /** Grava dentro da transação de quem faz a operação: a operação e o registro de auditoria entram juntos. */
  async registrarNaTransacao(tx: TransacaoRegistros, empresa: string, autor: string, e: EntradaTrilha) {
    // Saúde ocular tem trilha própria no schema otica: nem o backend grava isso na trilha geral.
    if (tocaSaudeOcular(e.modulo, e.acao, e.entidade))
      throw new ErroOperacaoErp("Acessos da Ótica ficam na trilha própria do módulo.", 422);
    const cabeca = (await tx.obter<{ seq: number; hash: string }>(TIPO_CABECA, empresa)) ?? {
      seq: 0,
      hash: HASH_INICIAL,
    };
    const seq = cabeca.seq + 1;
    const id = idRegistro(empresa, seq);
    if (await tx.obter(TIPO_REGISTRO, id)) throw new ErroOperacaoErp("Trilha de auditoria fora de sequência.", 409);
    const base: Omit<RegistroTrilha, "hash"> = {
      seq,
      empresaId: empresa,
      em: this.agora().toISOString(),
      autor,
      modulo: e.modulo,
      acao: e.acao,
      entidade: e.entidade,
      entidadeId: e.entidadeId ?? null,
      resumo: e.resumo ?? {},
      baseLegal: e.baseLegal ?? null,
      hashAnterior: cabeca.hash,
    };
    const registro: RegistroTrilha = { ...base, hash: calcularHashTrilha(base) };
    await tx.salvar(TIPO_REGISTRO, id, empresa, registro);
    await tx.salvar(TIPO_CABECA, empresa, empresa, { seq, hash: registro.hash });
    return registro;
  }

  async registrar(tenant: string, empresa: string, autor: string, e: EntradaTrilha) {
    return this.d.repositorio.transacao(tenant, (tx) => this.registrarNaTransacao(tx, empresa, autor, e));
  }

  async listar(tenant: string, empresa: string, limite = 200) {
    const todos = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<RegistroTrilha>(TIPO_REGISTRO, empresa));
    return todos.sort((a, b) => b.seq - a.seq).slice(0, limite);
  }

  /** Recalcula a cadeia inteira da empresa. */
  async verificar(tenant: string, empresa: string) {
    const { registros, cabeca } = await this.d.repositorio.transacao(tenant, async (tx) => ({
      registros: await tx.listar<RegistroTrilha>(TIPO_REGISTRO, empresa),
      cabeca: await tx.obter<{ seq: number; hash: string }>(TIPO_CABECA, empresa),
    }));
    registros.sort((a, b) => a.seq - b.seq);
    let anterior = HASH_INICIAL;
    for (let i = 0; i < registros.length; i++) {
      const r = registros[i] as RegistroTrilha;
      const falha = (motivo: string) => ({
        integra: false,
        total: registros.length,
        primeiroErro: { seq: r.seq, motivo },
      });
      if (r.seq !== i + 1) return falha("Registro ausente ou fora de ordem.");
      if (r.empresaId !== empresa) return falha("Registro de outra empresa.");
      if (r.hashAnterior !== anterior) return falha("Hash anterior não confere.");
      const { hash, ...base } = r;
      if (calcularHashTrilha(base) !== hash) return falha("Conteúdo alterado depois de gravado.");
      anterior = hash;
    }
    if ((cabeca?.seq ?? 0) !== registros.length || (cabeca?.hash ?? HASH_INICIAL) !== anterior)
      return {
        integra: false,
        total: registros.length,
        primeiroErro: { seq: registros.length + 1, motivo: "Último registro apagado." },
      };
    return { integra: true, total: registros.length, ultimoHash: anterior, primeiroErro: null };
  }
}

const entradaManual = z.object({
  modulo: z.string().trim().min(2).max(60),
  acao: z.string().trim().min(2).max(80),
  entidadeAfetada: z.string().trim().min(2).max(160),
  baseLegalLgpd: z.string().trim().max(240).optional(),
});

/** Formato que a tela do cofre/auditoria já lê (`logs`). */
const paraLog = (r: RegistroTrilha) => ({
  id: `${r.seq}`,
  seq: r.seq,
  timestamp: r.em,
  operador: r.autor,
  modulo: r.modulo,
  acao: r.acao,
  entidadeAfetada: r.entidadeId ? `${r.entidade} ${r.entidadeId}` : r.entidade,
  baseLegalLgpd: r.baseLegal ?? "",
  resumo: r.resumo,
  hashAnterior: r.hashAnterior,
  hashSha256: r.hash,
});

export async function registrarTrilhaErp(app: FastifyInstance, deps: DepsBaseErp) {
  const servico = new ServicoTrilhaErp(deps);
  const rota = criarRotaErp(deps, PERMISSOES_TRILHA);
  const listar = rota(false, async (c, req) => {
    const limite = Math.min(Math.max(Number((req.query as { limite?: string }).limite) || 200, 1), 1000);
    const registros = await servico.listar(c.tenant, c.empresa, limite);
    return { ok: true, totalLogs: registros.length, logs: registros.map(paraLog) };
  });
  app.get("/api/admin/erp/trilha", listar);
  // Caminho antigo da tela do cofre A1: agora lê a trilha gravada.
  app.get("/api/erp/gestao/auditoria-trilha", listar);
  app.get(
    "/api/admin/erp/trilha/verificar",
    rota(false, async (c) => ({ ok: true, ...(await servico.verificar(c.tenant, c.empresa)) })),
  );
  const registrarManual = rota(true, async (c, req, reply) => {
    const d = entradaManual.parse(req.body ?? {});
    // Acesso à receita oftalmológica tem trilha própria no schema otica: nunca entra na trilha geral.
    // Vale para módulo, ação e entidade. "RECEITA" sozinho não entra: no ERP é faturamento.
    if (tocaSaudeOcular(d.modulo, d.acao, d.entidadeAfetada))
      return reply.code(422).send({ ok: false, erro: "Acessos da Ótica ficam na trilha própria do módulo." });
    // Operador e IP vêm da sessão, não do corpo: antes o cliente podia escrever quem fez.
    const r = await servico.registrar(c.tenant, c.empresa, c.autor, {
      modulo: d.modulo,
      acao: d.acao,
      entidade: d.entidadeAfetada,
      baseLegal: d.baseLegalLgpd ?? null,
    });
    return reply.code(201).send({ ok: true, logRegistrado: paraLog(r) });
  });
  app.post("/api/admin/erp/trilha", registrarManual);
  app.post("/api/erp/gestao/auditoria-trilha/registrar", registrarManual);
  return servico;
}
