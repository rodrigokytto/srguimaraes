/**
 * Painel de gestão (BI) da empresa só com números gravados: razão (resumo, DRE, fluxo, aging, categorias),
 * cobranças do Asaas gravadas e pedidos da loja. Sem lançamento, os números são zero e as listas vêm vazias;
 * nenhum indicador é estimado, sorteado ou fixo.
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { ServicoCobrancaErp } from "./erp-cobranca-asaas.ts";
import type { ServicoPedidosLoja } from "./erp-loja-pedidos.ts";
import { criarRotaFinanceiro, type DepsRazao, ErroRazao, type ServicoRazao } from "./erp-razao.ts";

export interface DepsPainelErp {
  razao: ServicoRazao;
  cobranca?: ServicoCobrancaErp;
  pedidos?: ServicoPedidosLoja;
  sessao: DepsRazao["sessao"];
  resolverSite: DepsRazao["resolverSite"];
}

const reais = (v: number) => Math.round(v * 100) / 100;
const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000);
/** Mês de referência: texto único (não lista vinda de `?mesAno=a&mesAno=b`) e mês de 01 a 12. */
const mesAnoSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export async function montarPainelErp(d: DepsPainelErp, tenant: string, empresa: string, mesAnoEntrada: unknown) {
  const mes = mesAnoSchema.safeParse(mesAnoEntrada);
  if (!mes.success) throw new ErroRazao("Mês no formato AAAA-MM.");
  const mesAno = mes.data;
  const hoje = d.razao.hoje();
  const [resumo, dre, fluxo, lancs] = await Promise.all([
    d.razao.resumo(tenant, empresa),
    d.razao.dre(tenant, empresa, mesAno),
    d.razao.fluxo(tenant, empresa),
    d.razao.lancamentos(tenant, empresa),
  ]);
  // Aging dos títulos a receber pendentes (pela data de hoje).
  // Vencimento ilegível (NaN) não pode cair em "acima de 90": fica numa faixa própria, à vista.
  const faixas = { aVencer: 0, ate30: 0, de31a60: 0, de61a90: 0, acima90: 0, semVencimento: 0 };
  for (const l of lancs) {
    if (l.tipo !== "receita" || l.status !== "pendente") continue;
    const atraso = dias(l.vencimento, hoje);
    if (Number.isNaN(atraso)) faixas.semVencimento += l.valor;
    else if (atraso <= 0) faixas.aVencer += l.valor;
    else if (atraso <= 30) faixas.ate30 += l.valor;
    else if (atraso <= 60) faixas.de31a60 += l.valor;
    else if (atraso <= 90) faixas.de61a90 += l.valor;
    else faixas.acima90 += l.valor;
  }
  const aging = Object.fromEntries(Object.entries(faixas).map(([k, v]) => [k, reais(v)]));
  const despesasPorCategoria = dre.detalhes
    .filter((x) => x.grupoDre !== "receita_bruta" && x.grupoDre !== "outras_receitas")
    .slice(0, 5);

  let cobrancas: Record<string, number> | null = null;
  if (d.cobranca) {
    const l = await d.cobranca.listar(tenant, empresa);
    const pagasMes = l.filter((c) => c.status === "paga" && (c.pagoEm ?? "").startsWith(mesAno));
    cobrancas = {
      emAberto: l.filter((c) => c.status === "pendente").length,
      vencidas: l.filter((c) => c.status === "vencida").length,
      pagasNoMes: pagasMes.length,
      recebidoNoMes: reais(pagasMes.reduce((s, c) => s + (c.valorPago ?? 0), 0)),
      taxasNoMes: reais(pagasMes.reduce((s, c) => s + (c.taxa ?? 0), 0)),
    };
  }
  let loja: Record<string, number> | null = null;
  if (d.pedidos) {
    const l = (await d.pedidos.listar(tenant, empresa)).filter((p) => p.criadoEm.startsWith(mesAno));
    const pagos = l.filter((p) => p.status === "pago");
    loja = {
      pedidosNoMes: l.length,
      pedidosPagos: pagos.length,
      aguardandoPagamento: l.filter((p) => p.status === "aguardando_pagamento").length,
      faturamentoPago: reais(pagos.reduce((s, p) => s + p.total, 0)),
      ticketMedio: pagos.length ? reais(pagos.reduce((s, p) => s + p.total, 0) / pagos.length) : 0,
    };
  }
  return {
    mesAno,
    origem: "razão e módulos gravados da empresa",
    resumo,
    dre: {
      faturamentoBruto: dre.faturamentoBruto,
      receitaLiquida: dre.receitaLiquida,
      ebitda: dre.ebitda,
      margemEbitdaPct: dre.margemEbitdaPct,
      lucroLiquido: dre.lucroLiquido,
      margemLiquidaPct: dre.margemLiquidaPct,
    },
    fluxo,
    agingReceber: aging,
    despesasPorCategoria,
    cobrancas,
    loja,
  };
}

export function registrarPainelErp(app: FastifyInstance, deps: DepsPainelErp) {
  const rota = criarRotaFinanceiro(deps);
  app.get(
    "/api/admin/razao/painel",
    rota(false, (c, req) =>
      montarPainelErp(
        deps,
        c.tenant,
        c.empresa,
        (req.query as { mesAno?: unknown }).mesAno || deps.razao.hoje().slice(0, 7),
      ),
    ),
  );
}
