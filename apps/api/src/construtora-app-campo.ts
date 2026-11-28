/**
 * App de campo da obra (item 7): FVS (fichas de verificação de serviço, PBQP-H) e não conformidades
 * preenchidas offline no aparelho e sincronizadas aqui.
 *
 * - Cada registro chega assinado (nome, data e SHA-256 do conteúdo canônico); o servidor recalcula o hash e
 *   recusa o que não confere. Grava por tenant, empresa construtora e obra, com quem sincronizou e de qual aparelho.
 * - Reenvio do mesmo registro (mesmo id e hash) não duplica; mesmo id com conteúdo diferente é recusado.
 * - Toda rota exige sessão (401) e permissão (403); obra de outra empresa é recusada.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { conferirRegistroCampo, type RegistroCampo, RegistroCampoSchema } from "@plataforma/mod-construtora";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export interface DepsAppCampo {
  repositorio: RepositorioRegistros;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  empresa: (s: Sessao) => Promise<{ id: string; nome: string } | null>;
  obras: { listar: (tenant: string, empresa: string) => Promise<{ id: string; codigo: string; nome: string }[]> };
  agora?: () => Date;
}

export type RegistroCampoGravado = RegistroCampo & {
  empresaId: string;
  sha256Servidor: string;
  statusFvs: string | null;
  dispositivoId: string;
  sincronizadoPor: string;
  recebidoEm: string;
};

const TIPO: Record<RegistroCampo["tipo"], string> = { fvs: "obra_fvs", nao_conformidade: "obra_nao_conformidade" };
const LER = [
  "*",
  "construtora.ler",
  "construtora.diario",
  "construtora.medir",
  "construtora.planejar",
  "construtora.aprovar_medicao",
];
const GRAVAR = ["*", "construtora.diario", "construtora.medir", "construtora.planejar"];

const pacote = z.object({
  dispositivoId: z.string().trim().min(4).max(80),
  registros: z.array(z.unknown()).min(1).max(200),
});

export async function registrarConstrutoraAppCampo(app: FastifyInstance, deps: DepsAppCampo) {
  const agora = deps.agora ?? (() => new Date());
  type Ctx = { tenant: string; empresa: string; autor: string };
  const contexto = async (req: FastifyRequest, reply: FastifyReply, gravar: boolean): Promise<Ctx | null> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ ok: false, erro: "Entre no painel da equipe para sincronizar." });
      return null;
    }
    if (!s.permissoes.some((p) => (gravar ? GRAVAR : LER).includes(p))) {
      reply.code(403).send({ ok: false, erro: "Sem permissão para o app de campo da obra." });
      return null;
    }
    const e = await deps.empresa(s);
    if (!e) {
      reply.code(404).send({ ok: false, erro: "Construtora não configurada para esta sessão." });
      return null;
    }
    return { tenant: s.tenantId, empresa: e.id, autor: s.usuarioId };
  };

  /** Obras da empresa, para o aparelho guardar e escolher offline. */
  app.get("/api/construtora/app-campo/obras", async (req, reply) => {
    const c = await contexto(req, reply, false);
    if (!c) return;
    const obras = await deps.obras.listar(c.tenant, c.empresa);
    return { ok: true, obras: obras.map((o) => ({ id: o.id, codigo: o.codigo, nome: o.nome })) };
  });

  app.post("/api/construtora/app-campo/sincronizar", { bodyLimit: 2 * 1024 * 1024 }, async (req, reply) => {
    const c = await contexto(req, reply, true);
    if (!c) return;
    const p = pacote.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ ok: false, erro: "Pacote de sincronização inválido." });
    const obras = new Set((await deps.obras.listar(c.tenant, c.empresa)).map((o) => o.id));
    const recebidoEm = agora().toISOString();
    const resultados: { id: string | null; tipo: string | null; situacao: string; motivo?: string }[] = [];
    await deps.repositorio.transacao(c.tenant, async (tx) => {
      for (const bruto of p.data.registros) {
        const r = RegistroCampoSchema.safeParse(bruto);
        if (!r.success) {
          resultados.push({ id: null, tipo: null, situacao: "rejeitado", motivo: "Registro inválido." });
          continue;
        }
        const reg = r.data;
        const base = { id: reg.conteudo.id, tipo: reg.tipo };
        if (!obras.has(reg.conteudo.obraId)) {
          resultados.push({ ...base, situacao: "rejeitado", motivo: "Obra não encontrada nesta empresa." });
          continue;
        }
        const conferido = conferirRegistroCampo(reg);
        if (!conferido.valido) {
          resultados.push({ ...base, situacao: "rejeitado", motivo: "Assinatura SHA-256 não confere com o conteúdo." });
          continue;
        }
        const chave = `${c.empresa}:${reg.conteudo.id}`;
        const existente = await tx.obterRegistro<RegistroCampoGravado>(TIPO[reg.tipo], chave);
        if (existente) {
          const mesmo = existente.empresaId === c.empresa && existente.valor.sha256Servidor === conferido.sha256;
          resultados.push(
            mesmo
              ? { ...base, situacao: "ja_sincronizado" }
              : { ...base, situacao: "rejeitado", motivo: "Já existe registro com este id e outro conteúdo." },
          );
          continue;
        }
        const gravado: RegistroCampoGravado = {
          ...reg,
          empresaId: c.empresa,
          sha256Servidor: conferido.sha256,
          statusFvs: conferido.statusFvs,
          dispositivoId: p.data.dispositivoId,
          sincronizadoPor: c.autor,
          recebidoEm,
        };
        await tx.salvar(TIPO[reg.tipo], chave, c.empresa, gravado);
        resultados.push({ ...base, situacao: "gravado" });
      }
    });
    return {
      ok: true,
      gravados: resultados.filter((r) => r.situacao === "gravado").length,
      jaSincronizados: resultados.filter((r) => r.situacao === "ja_sincronizado").length,
      rejeitados: resultados.filter((r) => r.situacao === "rejeitado").length,
      resultados,
    };
  });

  app.get("/api/construtora/obras/:obraId/fvs", async (req, reply) => {
    const c = await contexto(req, reply, false);
    if (!c) return;
    const obraId = String((req.params as { obraId: string }).obraId);
    if (!(await deps.obras.listar(c.tenant, c.empresa)).some((o) => o.id === obraId))
      return reply.code(404).send({ ok: false, erro: "Obra não encontrada." });
    const [fvs, ncs] = await deps.repositorio.transacao(c.tenant, async (tx) => [
      await tx.listar<RegistroCampoGravado>(TIPO.fvs, c.empresa),
      await tx.listar<RegistroCampoGravado>(TIPO.nao_conformidade, c.empresa),
    ]);
    const daObra = (l: RegistroCampoGravado[]) =>
      l.filter((r) => r.conteudo.obraId === obraId).sort((a, b) => b.recebidoEm.localeCompare(a.recebidoEm));
    return { ok: true, fvs: daObra(fvs), naoConformidades: daObra(ncs) };
  });
}
