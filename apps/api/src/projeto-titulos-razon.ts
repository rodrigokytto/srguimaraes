/**
 * Integração dos Contas a Pagar / Receber dos projetos (Obras & Cronograma, painel do canteiro) com o
 * razão único do ERP (`/plataforma/erp?area=gestao&tab=contas_pagar_receber`).
 *
 * Sincronização por evento interno: o painel do projeto envia, a cada criação, edição, baixa ou estorno de
 * título, o lote de títulos alterados; aqui eles são gravados como lançamentos automáticos do razão
 * (`ServicoRazao.lancar`, chave idempotente `projeto:<obra>:titulo:<id>`) no centro de custo do projeto.
 * A resposta devolve o estado atual do razão para o projeto (push + pull em uma chamada), de modo que:
 * - título baixado no painel aparece pago no ERP;
 * - título baixado/estornado no ERP volta ao painel com o mesmo status;
 * - título lançado direto no ERP com o centro de custo do projeto é importado pelo painel.
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarRotaFinanceiro, type DepsRazao, idLancamentoAutomatico, type ServicoRazao } from "./erp-razao.ts";

export const PREFIXO_CENTRO_PROJETO = "cc-projeto-";
export const ORIGEM_PROJETO = "projeto-obra";

/** Centro de custo de um projeto do painel (id local da obra, sanitizado). */
export function centroCustoDoProjeto(obraId: string): string {
  const limpo = obraId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60);
  return `${PREFIXO_CENTRO_PROJETO}${limpo || "sem-id"}`;
}

export function chaveTituloProjeto(obraId: string, tituloId: string): string {
  return `projeto:${centroCustoDoProjeto(obraId)}:titulo:${tituloId.slice(0, 90)}`;
}

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");

export const tituloProjetoSync = z.object({
  id: z.string().trim().min(1).max(80),
  tipo: z.enum(["pagar", "receber"]),
  descricao: z.string().trim().min(2).max(300),
  categoria: z.string().trim().min(2).max(120).optional(),
  valor: z.number().positive().max(1_000_000_000),
  vencimento: dia,
  pago: z.boolean(),
  dataPagamento: dia.optional(),
  meioPagamento: z.string().trim().max(30).optional(),
  contraparteNome: z.string().trim().max(160).optional(),
  documentoRef: z.string().trim().max(80).optional(),
  autenticacaoBancaria: z.string().trim().max(120).optional(),
});

const corpoSync = z.object({
  obraNome: z.string().trim().max(160).optional(),
  obraCodigo: z.string().trim().max(40).optional(),
  titulos: z.array(tituloProjetoSync).max(500).default([]),
  /** Ids de títulos excluídos no projeto: o lançamento pendente correspondente é cancelado no razão. */
  cancelados: z.array(z.string().trim().min(1).max(80)).max(200).default([]),
});

export type TituloProjetoSync = z.infer<typeof tituloProjetoSync>;

export interface DepsTitulosProjeto extends Pick<DepsRazao, "sessao" | "resolverSite"> {
  razao: ServicoRazao;
  agora?: () => Date;
}

const MEIOS = ["pix", "ted", "boleto", "cartao", "debito", "deposito", "dinheiro", "transferencia"];

function meio(p?: string): string | undefined {
  if (!p) return undefined;
  const m = p
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  return MEIOS.find((x) => m.includes(x)) ?? undefined;
}

export async function registrarTitulosProjetoRazao(app: FastifyInstance, deps: DepsTitulosProjeto) {
  const rota = criarRotaFinanceiro(deps);
  const agora = deps.agora ?? (() => new Date());
  const hoje = () => new Date(agora().getTime() - 4 * 3600_000).toISOString().slice(0, 10);
  const obraId = (req: { params: unknown }) => String((req.params as { obraId: string }).obraId).slice(0, 80);
  const P = "/api/construtora/projetos/:obraId/titulos-razon";

  const listaRazao = async (tenant: string, empresa: string, obra: string) => {
    const centro = centroCustoDoProjeto(obra);
    const prefixo = `projeto:${centro}:titulo:`;
    const lancs = await deps.razao.lancamentosDoCentro(tenant, empresa, centro);
    return {
      centroCustoId: centro,
      lancamentos: lancs.map((l) => ({
        id: l.id,
        chave: l.chave,
        tituloId: l.chave?.startsWith(prefixo) ? l.chave.slice(prefixo.length) : null,
        tipo: l.tipo === "despesa" ? ("pagar" as const) : ("receber" as const),
        categoria: l.categoria,
        descricao: l.descricao,
        valor: l.valorCentro,
        vencimento: l.vencimento,
        status: l.status,
        dataPagamento: l.dataPagamento,
        meioPagamento: l.meioPagamento,
        contraparteNome: l.contraparteNome,
        documentoRef: l.documentoRef,
        autenticacaoBancaria: l.autenticacaoBancaria,
        origem: l.origem,
        atualizadoEm: l.atualizadoEm,
      })),
    };
  };

  app.get(
    P,
    rota(false, async (c, req) => {
      const obra = obraId(req);
      return { ok: true, obraId: obra, ...(await listaRazao(c.tenant, c.empresa, obra)) };
    }),
  );

  app.post(
    `${P}/sincronizar`,
    rota(true, async (c, req) => {
      const obra = obraId(req);
      const d = corpoSync.parse(req.body ?? {});
      const centro = centroCustoDoProjeto(obra);
      await deps.razao.salvarCentro(c.tenant, c.empresa, {
        id: centro,
        codigo: (d.obraCodigo || obra).slice(0, 20),
        nome: `Projeto ${d.obraCodigo ? `${d.obraCodigo} · ` : ""}${d.obraNome ?? obra}`.slice(0, 120),
        descricao: "Centro de custo do projeto (Contas a Pagar/Receber do painel Obras & Cronograma).",
      });
      const sincronizados: { tituloId: string; lancamentoId: string; status: string }[] = [];
      const erros: { tituloId: string; mensagem: string }[] = [];
      for (const t of d.titulos) {
        const pago = t.pago;
        const dataPag = pago ? (t.dataPagamento ?? hoje()) : undefined;
        try {
          const l = await deps.razao.lancar(c.tenant, c.empresa, {
            chave: chaveTituloProjeto(obra, t.id),
            tipo: t.tipo === "pagar" ? "despesa" : "receita",
            categoria: t.categoria ?? (t.tipo === "pagar" ? "Materiais e insumos" : "Receita de obra"),
            descricao: `${d.obraCodigo ? `${d.obraCodigo} · ` : ""}${t.descricao}`.slice(0, 300),
            valor: Math.round(t.valor * 100) / 100,
            vencimento: t.vencimento,
            status: pago ? "pago" : "pendente",
            pagoEm: dataPag ? `${dataPag}T12:00:00.000Z` : undefined,
            meioPagamento: pago ? meio(t.meioPagamento) : undefined,
            contraparteNome: t.contraparteNome || undefined,
            documentoRef: t.documentoRef || undefined,
            origem: ORIGEM_PROJETO,
            origemId: obra,
            centroCustoId: centro,
          });
          sincronizados.push({ tituloId: t.id, lancamentoId: l.id, status: l.status });
        } catch (e) {
          erros.push({ tituloId: t.id, mensagem: e instanceof Error ? e.message : "Falha ao lançar no razão." });
        }
      }
      for (const id of d.cancelados) {
        try {
          const lancId = idLancamentoAutomatico(chaveTituloProjeto(obra, id));
          await deps.razao.mudarStatus(c.tenant, c.empresa, c.autor, lancId, {
            status: "cancelado",
            observacao: "Título excluído no painel do projeto.",
          });
        } catch (e) {
          if (e instanceof Error && e.message.includes("não encontrado")) continue;
          erros.push({ tituloId: id, mensagem: e instanceof Error ? e.message : "Falha ao cancelar no razão." });
        }
      }
      return { ok: erros.length === 0, sincronizados, erros, ...(await listaRazao(c.tenant, c.empresa, obra)) };
    }),
  );

  app.post(
    `${P}/:tituloId/baixar`,
    rota(true, async (c, req) => {
      const obra = obraId(req);
      const tituloId = String((req.params as { tituloId: string }).tituloId).slice(0, 80);
      const b = z
        .object({ dataPagamento: dia.optional(), meioPagamento: z.string().max(30).optional() })
        .parse(req.body ?? {});
      const l = await deps.razao.mudarStatus(
        c.tenant,
        c.empresa,
        c.autor,
        idLancamentoAutomatico(chaveTituloProjeto(obra, tituloId)),
        {
          status: "pago",
          dataPagamento: b.dataPagamento ?? hoje(),
          meioPagamento: meio(b.meioPagamento) as never,
        },
      );
      return { ok: true, lancamentoId: l.id, status: l.status };
    }),
  );
}
