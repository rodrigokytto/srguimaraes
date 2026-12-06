/**
 * Financeiro da obra no razão do ERP (item 26) e apuração do RET por obra (item 27).
 *
 * - Pagar e receber da obra são lançamentos do razão do ERP com o centro de custo da obra
 *   (`cc-obra-<id>`), gravados pelo serviço declarado do razão (`lancar`): nada fica só na construtora.
 * - Curva S financeira: previsto do cronograma gravado (linha de base × orçamento aprovado, pelo serviço
 *   da construtora) contra o realizado, que é a soma das despesas pagas no centro de custo da obra.
 * - RET (Lei 10.931/2004): configuração do patrimônio de afetação e apurações por competência gravadas no
 *   schema da construtora; base = receitas recebidas no centro de custo da obra; provisão lançada no razão.
 * - Toda rota exige sessão da equipe (401) e permissão (403); a obra precisa ser da empresa da sessão (404).
 */

import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type ApuracaoRetObra,
  apurarRetObra,
  CODIGO_DARF_RET_PADRAO,
  centroCustoDaObra,
  curvaSFinanceira,
  type RegimeRet,
} from "@plataforma/mod-construtora";
import { validarCnpj } from "@plataforma/modulo-sdk";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { LancamentoAutomatico, LancamentoErp } from "./erp-razao.ts";

export interface ObraResumida {
  id: string;
  codigo: string;
  nome: string;
  status: string;
}

export interface IndicadoresObraFinanceiro {
  evm: { ontCentavos: number; percentualPrevisto: number; percentualRealizado: number; dataStatus: string };
  curva: { data: string; previstoCentavos: number }[];
  avisos: string[];
}

/** Serviços declarados usados aqui: construtora (obras e indicadores) e razão do ERP. */
export interface DepsObraFinanceiro {
  repositorio: RepositorioRegistros;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  /** Empresa construtora da sessão (a mesma em que as obras são gravadas). */
  empresa: (s: Sessao) => Promise<{ id: string; nome: string } | null>;
  obras: {
    listar: (tenant: string, empresa: string) => Promise<ObraResumida[]>;
    /** Lança erro quando a obra não é da empresa. */
    indicadores: (tenant: string, empresa: string, obraId: string) => Promise<IndicadoresObraFinanceiro>;
  };
  razao: {
    lancar: (tenant: string, empresa: string, l: LancamentoAutomatico) => Promise<LancamentoErp>;
    lancamentosDoCentro: (
      tenant: string,
      empresa: string,
      centroCustoId: string,
    ) => Promise<(LancamentoErp & { valorCentro: number })[]>;
    salvarCentro: (tenant: string, empresa: string, corpo: unknown) => Promise<unknown>;
    mudarStatus: (tenant: string, empresa: string, autor: string, id: string, corpo: unknown) => Promise<LancamentoErp>;
  };
  agora?: () => Date;
}

export interface PatrimonioAfetacao {
  obraId: string;
  cnpj: string;
  regime: RegimeRet;
  codigoReceita: string;
  termoOpcaoEm: string | null;
  atualizadoEm: string;
  autor: string;
}

export interface ApuracaoRetGravada extends ApuracaoRetObra {
  id: string;
  obraId: string;
  lancamentoRazaoId: string | null;
  apuradoEm: string;
  autor: string;
}

const TIPO_AFETACAO = "obra_patrimonio_afetacao";
const TIPO_RET = "obra_ret_apuracao";

const GRAVAR = ["*", "construtora.orcar", "portal.financeiro", "financeiro.operar", "financeiro.admin"];
const LER = [...GRAVAR, "construtora.ler", "financeiro.ler"];

class ErroObraFinanceiro extends Error {
  readonly status: number;

  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

const centavos = (reais: number) => Math.round(reais * 100);
const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");

const novoTitulo = z.object({
  tipo: z.enum(["pagar", "receber"]),
  descricao: z.string().trim().min(2).max(300),
  valorCentavos: z.number().int().positive().max(100_000_000_000),
  vencimento: dia,
  categoria: z.string().trim().min(2).max(120).optional(),
  contraparteNome: z.string().trim().max(160).optional(),
  documentoRef: z.string().trim().max(80).optional(),
  pago: z.boolean().default(false),
  dataPagamento: dia.optional(),
});

const afetacaoEntrada = z.object({
  cnpj: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^0-9A-Za-z]/g, "").toUpperCase())
    .refine((v) => validarCnpj(v), "CNPJ do patrimônio de afetação inválido."),
  regime: z.enum(["ret_geral_4pct", "ret_social_1pct"]),
  codigoReceita: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Código de receita com 4 dígitos.")
    .default(CODIGO_DARF_RET_PADRAO),
  termoOpcaoEm: dia.optional(),
});

export async function registrarConstrutoraObraFinanceiro(app: FastifyInstance, deps: DepsObraFinanceiro) {
  const agora = deps.agora ?? (() => new Date());
  const hoje = () => new Date(agora().getTime() - 4 * 3600_000).toISOString().slice(0, 10);
  type Ctx = { tenant: string; empresa: string; autor: string };

  const contexto = async (req: FastifyRequest, reply: FastifyReply, gravar: boolean): Promise<Ctx | null> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ ok: false, erro: "Entre no painel da equipe." });
      return null;
    }
    if (!s.permissoes.some((p) => (gravar ? GRAVAR : LER).includes(p))) {
      reply
        .code(403)
        .send({ ok: false, erro: gravar ? "Sem permissão para lançar no financeiro da obra." : "Sem permissão." });
      return null;
    }
    const e = await deps.empresa(s);
    if (!e) {
      reply.code(404).send({ ok: false, erro: "Construtora não configurada para esta sessão." });
      return null;
    }
    return { tenant: s.tenantId, empresa: e.id, autor: s.usuarioId };
  };
  const rota =
    (gravar: boolean, fn: (c: Ctx, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      const c = await contexto(req, reply, gravar);
      if (!c) return;
      try {
        return await fn(c, req, reply);
      } catch (e) {
        if (e instanceof ErroObraFinanceiro) return reply.code(e.status).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
        if (e && typeof e === "object" && "status" in e && typeof e.status === "number" && e instanceof Error)
          return reply.code(e.status).send({ ok: false, erro: e.message });
        throw e;
      }
    };
  const obraId = (req: FastifyRequest) => String((req.params as { obraId: string }).obraId);

  /** Confere que a obra é da empresa (serviço da construtora) e devolve os indicadores do cronograma. */
  const obraDaEmpresa = async (c: Ctx, id: string) => {
    const obra = (await deps.obras.listar(c.tenant, c.empresa)).find((o) => o.id === id);
    if (!obra) throw new ErroObraFinanceiro("Obra não encontrada.", 404);
    return obra;
  };
  const garantirCentro = async (c: Ctx, obra: ObraResumida) =>
    deps.razao.salvarCentro(c.tenant, c.empresa, {
      id: centroCustoDaObra(obra.id),
      codigo: obra.codigo.slice(0, 20),
      nome: `Obra ${obra.codigo} · ${obra.nome}`.slice(0, 120),
      descricao: "Centro de custo da obra (lançamentos do pagar e receber da construtora).",
    });

  const financeiroDaObra = async (c: Ctx, obra: ObraResumida) => {
    const centro = centroCustoDaObra(obra.id);
    const [lancs, ind] = await Promise.all([
      deps.razao.lancamentosDoCentro(c.tenant, c.empresa, centro),
      deps.obras.indicadores(c.tenant, c.empresa, obra.id),
    ]);
    const soma = (f: (l: (typeof lancs)[number]) => boolean) =>
      lancs.filter(f).reduce((s, l) => s + centavos(l.valorCentro), 0);
    const despesasPagas = lancs
      .filter((l) => l.tipo === "despesa" && l.status === "pago" && l.dataPagamento)
      .map((l) => ({ data: l.dataPagamento as string, valorCentavos: centavos(l.valorCentro) }));
    const pagoCentavos = soma((l) => l.tipo === "despesa" && l.status === "pago");
    const orcado = ind.evm.ontCentavos;
    const avisos = [...ind.avisos];
    if (!lancs.length) avisos.push("Nenhum lançamento no centro de custo da obra no razão do ERP.");
    return {
      obra,
      centroCustoId: centro,
      resumo: {
        orcadoCentavos: orcado,
        pagoCentavos,
        aPagarCentavos: soma((l) => l.tipo === "despesa" && l.status === "pendente"),
        recebidoCentavos: soma((l) => l.tipo === "receita" && l.status === "pago"),
        aReceberCentavos: soma((l) => l.tipo === "receita" && l.status === "pendente"),
        saldoOrcamentoCentavos: orcado - pagoCentavos,
        avancoFisicoPct: ind.evm.percentualRealizado,
        avancoPrevistoPct: ind.evm.percentualPrevisto,
        avancoFinanceiroPct: orcado > 0 ? Math.round((pagoCentavos / orcado) * 10_000) / 100 : null,
      },
      curvaS: curvaSFinanceira(ind.curva, despesasPagas, ind.evm.dataStatus),
      titulos: lancs.map((l) => ({
        id: l.id,
        tipo: l.tipo === "despesa" ? "pagar" : "receber",
        descricao: l.descricao,
        categoria: l.categoria,
        valorCentavos: centavos(l.valorCentro),
        vencimento: l.vencimento,
        status: l.status,
        dataPagamento: l.dataPagamento,
        contraparteNome: l.contraparteNome,
        documentoRef: l.documentoRef,
        origem: l.origem,
      })),
      avisos,
    };
  };

  // ---------- Item 26: pagar e receber da obra no razão ----------
  app.get(
    "/api/construtora/financeiro/centros-custo",
    rota(false, async (c) => {
      const obras = await deps.obras.listar(c.tenant, c.empresa);
      const centrosCusto = [];
      for (const obra of obras) {
        const f = await financeiroDaObra(c, obra);
        centrosCusto.push({ centroCustoId: f.centroCustoId, obraId: obra.id, nome: obra.nome, ...f.resumo });
      }
      return { ok: true, fonte: "razão do ERP (centro de custo por obra) e cronograma gravado", centrosCusto };
    }),
  );

  app.get(
    "/api/construtora/obras/:obraId/financeiro",
    rota(false, async (c, req) => ({ ok: true, ...(await financeiroDaObra(c, await obraDaEmpresa(c, obraId(req)))) })),
  );

  app.post(
    "/api/construtora/obras/:obraId/titulos",
    rota(true, async (c, req, reply) => {
      const obra = await obraDaEmpresa(c, obraId(req));
      const d = novoTitulo.parse(req.body);
      await garantirCentro(c, obra);
      const id = randomUUID();
      const pagoEm = d.pago ? (d.dataPagamento ?? hoje()) : undefined;
      const lancamento = await deps.razao.lancar(c.tenant, c.empresa, {
        chave: `construtora:obra:${obra.id}:titulo:${id}`,
        tipo: d.tipo === "pagar" ? "despesa" : "receita",
        categoria: d.categoria ?? (d.tipo === "pagar" ? "Materiais e insumos" : "Venda de mercadorias"),
        descricao: `${obra.codigo} · ${d.descricao}`.slice(0, 300),
        valor: d.valorCentavos / 100,
        vencimento: d.vencimento,
        status: d.pago ? "pago" : "pendente",
        pagoEm: pagoEm ? `${pagoEm}T12:00:00.000Z` : undefined,
        contraparteNome: d.contraparteNome || undefined,
        documentoRef: d.documentoRef || undefined,
        origem: "construtora",
        origemId: obra.id,
        centroCustoId: centroCustoDaObra(obra.id),
      });
      return reply.code(201).send({ ok: true, lancamento });
    }),
  );

  app.post(
    "/api/construtora/obras/:obraId/titulos/:id/baixar",
    rota(true, async (c, req) => {
      const obra = await obraDaEmpresa(c, obraId(req));
      const id = String((req.params as { id: string }).id);
      const doCentro = await deps.razao.lancamentosDoCentro(c.tenant, c.empresa, centroCustoDaObra(obra.id));
      if (!doCentro.some((l) => l.id === id)) throw new ErroObraFinanceiro("Título não encontrado nesta obra.", 404);
      const b = z.object({ dataPagamento: dia.optional() }).parse(req.body ?? {});
      const lancamento = await deps.razao.mudarStatus(c.tenant, c.empresa, c.autor, id, {
        status: "pago",
        dataPagamento: b.dataPagamento ?? hoje(),
      });
      return { ok: true, lancamento };
    }),
  );

  // ---------- Item 27: RET por obra (patrimônio de afetação) ----------
  app.get(
    "/api/construtora/obras/:obraId/ret",
    rota(false, async (c, req) => {
      const obra = await obraDaEmpresa(c, obraId(req));
      const [afetacao, apuracoes] = await deps.repositorio.transacao(c.tenant, async (tx) => [
        await tx.obter<PatrimonioAfetacao>(TIPO_AFETACAO, `${c.empresa}:${obra.id}`, c.empresa),
        (await tx.listar<ApuracaoRetGravada>(TIPO_RET, c.empresa)).filter((a) => a.obraId === obra.id),
      ]);
      return {
        ok: true,
        afetacao,
        apuracoes: apuracoes.sort((a, b) => b.competencia.localeCompare(a.competencia)),
      };
    }),
  );

  app.put(
    "/api/construtora/obras/:obraId/ret/afetacao",
    rota(true, async (c, req) => {
      const obra = await obraDaEmpresa(c, obraId(req));
      const d = afetacaoEntrada.parse(req.body);
      const afetacao: PatrimonioAfetacao = {
        obraId: obra.id,
        cnpj: d.cnpj,
        regime: d.regime,
        codigoReceita: d.codigoReceita,
        termoOpcaoEm: d.termoOpcaoEm ?? null,
        atualizadoEm: agora().toISOString(),
        autor: c.autor,
      };
      await deps.repositorio.transacao(c.tenant, (tx) =>
        tx.salvar(TIPO_AFETACAO, `${c.empresa}:${obra.id}`, c.empresa, afetacao),
      );
      return { ok: true, afetacao };
    }),
  );

  app.post(
    "/api/construtora/obras/:obraId/ret/apurar",
    rota(true, async (c, req) => {
      const obra = await obraDaEmpresa(c, obraId(req));
      const { competencia } = z
        .object({ competencia: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Competência no formato AAAA-MM.") })
        .parse(req.body);
      if (competencia >= hoje().slice(0, 7))
        throw new ErroObraFinanceiro("Apure só competências encerradas (meses anteriores ao atual).", 409);
      const chaveId = `${c.empresa}:${obra.id}:${competencia}`;
      const [afetacao, anterior] = await deps.repositorio.transacao(c.tenant, async (tx) => [
        await tx.obter<PatrimonioAfetacao>(TIPO_AFETACAO, `${c.empresa}:${obra.id}`, c.empresa),
        await tx.obter<ApuracaoRetGravada>(TIPO_RET, chaveId, c.empresa),
      ]);
      if (!afetacao)
        throw new ErroObraFinanceiro("Patrimônio de afetação não configurado nesta obra: informe CNPJ e regime.", 409);
      const lancs = await deps.razao.lancamentosDoCentro(c.tenant, c.empresa, centroCustoDaObra(obra.id));
      if (anterior?.lancamentoRazaoId) {
        const provisao = lancs.find((l) => l.id === anterior.lancamentoRazaoId);
        if (provisao?.status === "pago")
          throw new ErroObraFinanceiro("DARF desta competência já pago: a apuração não é refeita.", 409);
      }
      // Base: receitas recebidas no centro de custo da obra (regime de caixa, art. 4º da Lei 10.931/2004).
      const recebimentos = lancs
        .filter((l) => l.tipo === "receita" && l.status === "pago" && l.dataPagamento)
        .map((l) => ({ data: l.dataPagamento as string, valorCentavos: centavos(l.valorCentro) }));
      const apuracao = apurarRetObra({
        competencia,
        regime: afetacao.regime,
        cnpjPatrimonioAfetacao: afetacao.cnpj,
        codigoReceita: afetacao.codigoReceita,
        recebimentos,
      });
      let lancamentoRazaoId = anterior?.lancamentoRazaoId ?? null;
      if (apuracao.totalCentavos > 0 && !apuracao.darf.abaixoDoMinimo) {
        const l = await deps.razao.lancar(c.tenant, c.empresa, {
          chave: `construtora:ret:${obra.id}:${competencia}`,
          tipo: "despesa",
          categoria: "RET do patrimônio de afetação",
          descricao: `RET ${competencia} · ${obra.codigo} · DARF ${apuracao.darf.codigoReceita}`.slice(0, 300),
          valor: apuracao.totalCentavos / 100,
          vencimento: apuracao.darf.vencimento,
          competencia: `${competencia}-01`,
          status: "pendente",
          documentoRef: `DARF ${apuracao.darf.codigoReceita} ${competencia}`,
          origem: "construtora-ret",
          origemId: obra.id,
          centroCustoId: centroCustoDaObra(obra.id),
        });
        if (l.status === "cancelado")
          throw new ErroObraFinanceiro("A provisão desta competência foi cancelada no razão do ERP.", 409);
        lancamentoRazaoId = l.id;
      } else if (lancamentoRazaoId) {
        // Recálculo zerou (ou ficou abaixo do mínimo do DARF): a provisão pendente anterior é cancelada.
        await deps.razao.mudarStatus(c.tenant, c.empresa, c.autor, lancamentoRazaoId, {
          status: "cancelado",
          observacao: `Recálculo do RET ${competencia}: sem valor a recolher.`,
        });
        lancamentoRazaoId = null;
      }
      const gravada: ApuracaoRetGravada = {
        ...apuracao,
        id: chaveId,
        obraId: obra.id,
        lancamentoRazaoId,
        apuradoEm: agora().toISOString(),
        autor: c.autor,
      };
      await deps.repositorio.transacao(c.tenant, (tx) => tx.salvar(TIPO_RET, chaveId, c.empresa, gravada));
      return { ok: true, apuracao: gravada };
    }),
  );
}
