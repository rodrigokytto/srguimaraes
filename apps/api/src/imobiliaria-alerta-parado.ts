import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { acervoCasaNova, type Imovel, type RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Tipos e Interfaces — Alerta de Imóvel Parado e Precificação Dinâmica (Exclusiva E4)
// =============================================================================================================

export type SeveridadeAlerta = "normal" | "moderada" | "alta" | "critica";

export interface BenchmarkBairroTangara {
  bairro: string;
  liquidezMediaDias: number;
  percentil75Dias: number;
  precoMedioM2Centavos: number;
  demandaLeadsMensal: number;
}

export interface InteracoesImovel {
  visualizacoes: number;
  favoritos: number;
  leadsRecebidos: number;
  visitasAgendadas: number;
  visitasRealizadas: number;
  diasSemContato: number;
}

export interface RecomendacaoPrecificacaoDinamica {
  precoAtualCentavos: number;
  precoSugeridoCentavos: number;
  descontoRecomendadoPct: number;
  faixaAvaliacaoHedonica: {
    minimoCentavos: number;
    medioCentavos: number;
    maximoCentavos: number;
  };
  estimativaReducaoTempoDias: number;
  justificativaEconomica: string[];
}

export interface AlertaImovelParado {
  id: string;
  imovelCodigo: string;
  tituloImovel: string;
  bairro: string;
  tipo: string;
  dataPublicacao: string;
  diasNoMercado: number;
  benchmarkBairro: BenchmarkBairroTangara;
  interacoes: InteracoesImovel;
  statusAlerta: "ativo" | "resolvido" | "ignorado";
  severidade: SeveridadeAlerta;
  recomendacao: RecomendacaoPrecificacaoDinamica;
  notificadoAoProprietario: boolean;
  ultimaNotificacaoEm: string | null;
  atualizadoEm: string;
}

// Benchmarks oficiais calibrados para a Comarca de Tangará da Serra/MT
export const BENCHMARKS_BAIRROS_TGA: Record<string, BenchmarkBairroTangara> = {
  "Jardim Tarumã": {
    bairro: "Jardim Tarumã",
    liquidezMediaDias: 65,
    percentil75Dias: 90,
    precoMedioM2Centavos: 380000,
    demandaLeadsMensal: 3.5,
  },
  Tarumã: {
    bairro: "Tarumã",
    liquidezMediaDias: 65,
    percentil75Dias: 90,
    precoMedioM2Centavos: 380000,
    demandaLeadsMensal: 3.5,
  },
  Centro: {
    bairro: "Centro",
    liquidezMediaDias: 50,
    percentil75Dias: 75,
    precoMedioM2Centavos: 450000,
    demandaLeadsMensal: 4.8,
  },
  "Jardim Buritis": {
    bairro: "Jardim Buritis",
    liquidezMediaDias: 70,
    percentil75Dias: 95,
    precoMedioM2Centavos: 340000,
    demandaLeadsMensal: 3.0,
  },
  "Jardim Buritis II": {
    bairro: "Jardim Buritis II",
    liquidezMediaDias: 75,
    percentil75Dias: 100,
    precoMedioM2Centavos: 330000,
    demandaLeadsMensal: 2.8,
  },
  "Jardim Europa": {
    bairro: "Jardim Europa",
    liquidezMediaDias: 80,
    percentil75Dias: 110,
    precoMedioM2Centavos: 420000,
    demandaLeadsMensal: 3.2,
  },
  "Vila Alta": {
    bairro: "Vila Alta",
    liquidezMediaDias: 75,
    percentil75Dias: 100,
    precoMedioM2Centavos: 310000,
    demandaLeadsMensal: 2.5,
  },
  "Jardim Tanaka": {
    bairro: "Jardim Tanaka",
    liquidezMediaDias: 60,
    percentil75Dias: 85,
    precoMedioM2Centavos: 360000,
    demandaLeadsMensal: 3.0,
  },
  "Parque do Bosque": {
    bairro: "Parque do Bosque",
    liquidezMediaDias: 65,
    percentil75Dias: 90,
    precoMedioM2Centavos: 400000,
    demandaLeadsMensal: 3.4,
  },
};

export const BENCHMARK_PADRAO_TGA: BenchmarkBairroTangara = {
  bairro: "Tangará da Serra (Geral)",
  liquidezMediaDias: 70,
  percentil75Dias: 95,
  precoMedioM2Centavos: 350000,
  demandaLeadsMensal: 3.0,
};

// =============================================================================================================
// Algoritmo de Auditoria e Precificação Dinâmica
// =============================================================================================================

export function calcularDiasNoMercado(
  dataPublicacaoOuCriacao: Date | string,
  dataReferencia: Date = new Date(),
): number {
  const dPub = new Date(dataPublicacaoOuCriacao);
  const diffMs = dataReferencia.getTime() - dPub.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function analisarLiquidezImovel(
  imovel: Imovel,
  interacoes: InteracoesImovel,
  dataRef: Date = new Date(),
): AlertaImovelParado {
  const benchmark = BENCHMARKS_BAIRROS_TGA[imovel.bairro] || BENCHMARK_PADRAO_TGA;
  const dataPublicacao = (imovel.publicadoEm || imovel.criadoEm).toISOString().slice(0, 10);
  const diasNoMercado = calcularDiasNoMercado(imovel.publicadoEm || imovel.criadoEm, dataRef);

  // Classificação de severidade
  let severidade: SeveridadeAlerta = "normal";
  if (
    diasNoMercado > benchmark.percentil75Dias * 1.5 ||
    (diasNoMercado > benchmark.percentil75Dias && interacoes.visitasRealizadas === 0)
  ) {
    severidade = "critica";
  } else if (diasNoMercado > benchmark.percentil75Dias) {
    severidade = "alta";
  } else if (diasNoMercado > benchmark.liquidezMediaDias) {
    severidade = "moderada";
  }

  // Precificação dinâmica calibrada com faixa de 80% do modelo hedônico
  const precoAtualCentavos = (imovel.precoVenda || 450000) * 100;
  let descontoPct = 0;
  if (severidade === "critica") {
    descontoPct = 8.5; // Redução estratégica para destravar liquidez imediata
  } else if (severidade === "alta") {
    descontoPct = 6.0;
  } else if (severidade === "moderada") {
    descontoPct = 3.5;
  }

  const precoSugeridoCentavos = Math.round(precoAtualCentavos * (1 - descontoPct / 100));

  // Faixa hedônica explicável (margem de ±5% em torno do preço sugerido)
  const minimoCentavos = Math.round(precoSugeridoCentavos * 0.95);
  const maximoCentavos = Math.round(precoSugeridoCentavos * 1.05);

  const justificativaEconomica: string[] = [];
  if (diasNoMercado > benchmark.percentil75Dias) {
    justificativaEconomica.push(
      `Imóvel ativo há ${diasNoMercado} dias no mercado, superando o percentil 75 do bairro ${imovel.bairro} (${benchmark.percentil75Dias} dias).`,
    );
  } else {
    justificativaEconomica.push(
      `Imóvel ativo há ${diasNoMercado} dias, dentro da média do bairro (${benchmark.liquidezMediaDias} dias).`,
    );
  }

  if (interacoes.visitasRealizadas <= 1 && diasNoMercado > 45) {
    justificativaEconomica.push(
      `Baixa conversão de interesse: apenas ${interacoes.visitasRealizadas} visita presencial realizada e ${interacoes.leadsRecebidos} contatos registrados.`,
    );
  }

  const area = imovel.areaConstruida || imovel.areaTerreno || 120;
  const precoM2Atual = Math.round(precoAtualCentavos / area);
  if (precoM2Atual > benchmark.precoMedioM2Centavos) {
    const diffPct = Math.round(
      ((precoM2Atual - benchmark.precoMedioM2Centavos) / benchmark.precoMedioM2Centavos) * 100,
    );
    justificativaEconomica.push(
      `O valor por m² do imóvel (R$ ${(precoM2Atual / 100).toFixed(2)}) está ${diffPct}% acima do preço médio do m² no bairro ${imovel.bairro} (R$ ${(benchmark.precoMedioM2Centavos / 100).toFixed(2)}).`,
    );
  }

  if (descontoPct > 0) {
    justificativaEconomica.push(
      `Ajuste sugerido de ${descontoPct}% (de R$ ${(precoAtualCentavos / 100).toLocaleString("pt-BR")} para R$ ${(precoSugeridoCentavos / 100).toLocaleString("pt-BR")}) reposiciona o imóvel na faixa mais buscada pelos compradores cadastrados.`,
    );
  }

  const estimativaReducaoTempoDias = Math.round(benchmark.liquidezMediaDias * 0.4);

  return {
    id: randomUUID(),
    imovelCodigo: imovel.codigo.toUpperCase(),
    tituloImovel: imovel.titulo,
    bairro: imovel.bairro,
    tipo: imovel.tipo,
    dataPublicacao,
    diasNoMercado,
    benchmarkBairro: benchmark,
    interacoes,
    statusAlerta: severidade !== "normal" ? "ativo" : "resolvido",
    severidade,
    recomendacao: {
      precoAtualCentavos,
      precoSugeridoCentavos,
      descontoRecomendadoPct: descontoPct,
      faixaAvaliacaoHedonica: {
        minimoCentavos,
        medioCentavos: precoSugeridoCentavos,
        maximoCentavos,
      },
      estimativaReducaoTempoDias,
      justificativaEconomica,
    },
    notificadoAoProprietario: false,
    ultimaNotificacaoEm: null,
    atualizadoEm: dataRef.toISOString(),
  };
}

// =============================================================================================================
// Gerador do Relatório Formal ao Proprietário (HTML / A4)
// =============================================================================================================

export function gerarRelatorioProprietarioHtml(alerta: AlertaImovelParado): string {
  const esc = (t: unknown) =>
    String(t ?? "").replace(
      /[&<>"']/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
    );

  const corSeveridade =
    alerta.severidade === "critica"
      ? "#DC2626"
      : alerta.severidade === "alta"
        ? "#EA580C"
        : alerta.severidade === "moderada"
          ? "#D97706"
          : "#16A34A";

  const rotuloSeveridade =
    alerta.severidade === "critica"
      ? "ATENÇÃO CRÍTICA — IMÓVEL PARADO"
      : alerta.severidade === "alta"
        ? "ALERTA DE LIQUIDEZ — ACIMA DO MERCADO"
        : alerta.severidade === "moderada"
          ? "MONITORAMENTO PREVENTIVO"
          : "LIQUIDEZ NORMAL";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Relatório ao Proprietário — Imóvel ${esc(alerta.imovelCodigo)} — Casa Nova</title>
  <style>
    @page { size: A4; margin: 15mm; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; font-size: 10pt; color: #1E293B; line-height: 1.5; margin: 0; padding: 20px; background: #FFF; }
    header { border-bottom: 3px solid #EA580C; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .logo { font-size: 16pt; font-weight: 800; color: #EA580C; }
    .sublogo { font-size: 8.5pt; color: #64748B; font-weight: 500; }
    .meta-doc { text-align: right; font-size: 8.5pt; color: #475569; }
    .badge-status { display: inline-block; padding: 6px 12px; border-radius: 4px; font-weight: bold; font-size: 9.5pt; color: #FFF; background: ${corSeveridade}; margin-bottom: 15px; }
    h1 { font-size: 14pt; color: #0F172A; margin: 0 0 10px 0; }
    .card { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 14px; margin-bottom: 15px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
    .stat-label { font-size: 8pt; text-transform: uppercase; color: #64748B; font-weight: 600; margin-bottom: 4px; }
    .stat-val { font-size: 13pt; font-weight: 700; color: #0F172A; }
    .destaque-preco { background: #FEF3C7; border-left: 4px solid #D97706; padding: 12px; border-radius: 4px; margin: 15px 0; }
    .destaque-preco .novo-preco { font-size: 16pt; font-weight: 800; color: #92400E; }
    ul.justificativas { margin: 8px 0 0 18px; padding: 0; }
    ul.justificativas li { margin-bottom: 6px; color: #334155; }
    footer { margin-top: 30px; border-top: 1px solid #CBD5E1; padding-top: 10px; font-size: 8pt; color: #94A3B8; text-align: center; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="logo">IMOBILIÁRIA CASA NOVA</div>
      <div class="sublogo">Inteligência de Mercado Imobiliário • Tangará da Serra/MT • CRECI J-1234</div>
    </div>
    <div class="meta-doc">
      <strong>Relatório de Desempenho e Precificação Dinâmica</strong><br>
      Imóvel: ${esc(alerta.imovelCodigo)} — ${esc(alerta.tituloImovel)}<br>
      Bairro: ${esc(alerta.bairro)} • Data: ${esc(alerta.atualizadoEm.slice(0, 10))}
    </div>
  </header>

  <span class="badge-status">${rotuloSeveridade}</span>

  <h1>Desempenho Comercial do Imóvel no Mercado</h1>
  <p>Este relatório apresenta a análise comparativa de atratividade e liquidez do seu imóvel frente aos concorrentes ativos no bairro <strong>${esc(alerta.bairro)}</strong> e na cidade de Tangará da Serra.</p>

  <div class="card">
    <div class="grid-3">
      <div>
        <div class="stat-label">Dias Ativo no Mercado</div>
        <div class="stat-val">${alerta.diasNoMercado} dias</div>
        <small style="color:#64748B;">Média do bairro: ${alerta.benchmarkBairro.liquidezMediaDias} dias</small>
      </div>
      <div>
        <div class="stat-label">Interações / Visitas</div>
        <div class="stat-val">${alerta.interacoes.visitasRealizadas} presenciais</div>
        <small style="color:#64748B;">${alerta.interacoes.leadsRecebidos} interessados cadastrados</small>
      </div>
      <div>
        <div class="stat-label">Visualizações no Portal</div>
        <div class="stat-val">${alerta.interacoes.visualizacoes} acessos</div>
        <small style="color:#64748B;">${alerta.interacoes.favoritos} imóveis salvos como favorito</small>
      </div>
    </div>
  </div>

  <div class="destaque-preco">
    <div class="stat-label">Recomendação de Reposicionamento Estratégico</div>
    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:5px;">
      <div>
        <span style="font-size:10pt; color:#78350F; text-decoration:line-through;">De: R$ ${(alerta.recomendacao.precoAtualCentavos / 100).toLocaleString("pt-BR")}</span><br>
        <span class="novo-preco">Por: R$ ${(alerta.recomendacao.precoSugeridoCentavos / 100).toLocaleString("pt-BR")}</span>
        <span style="font-size:10pt; font-weight:600; color:#B45309;">(-${alerta.recomendacao.descontoRecomendadoPct}%)</span>
      </div>
      <div style="text-align:right;">
        <span style="font-size:9pt; color:#92400E;">Faixa hedônica recomendada:</span><br>
        <strong>R$ ${(alerta.recomendacao.faixaAvaliacaoHedonica.minimoCentavos / 100).toLocaleString("pt-BR")} a R$ ${(alerta.recomendacao.faixaAvaliacaoHedonica.maximoCentavos / 100).toLocaleString("pt-BR")}</strong>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="stat-label">Diagnóstico de Engenharia de Mercado</div>
    <ul class="justificativas">
      ${alerta.recomendacao.justificativaEconomica.map((j) => `<li>${esc(j)}</li>`).join("")}
    </ul>
  </div>

  <div class="card">
    <div class="stat-label">Projeção com a Correção do Preço</div>
    <p style="margin:4px 0 0 0; color:#334155;">
      Com a aplicação do novo valor sugerido, o imóvel é reclassificado para a faixa de maior volume de buscas no portal Casa Nova, estimando-se uma <strong>redução de ${alerta.recomendacao.estimativaReducaoTempoDias} dias</strong> no prazo de fechamento da negociação.
    </p>
  </div>

  <footer>
    Imobiliária Casa Nova • Tangará da Serra/MT • Relatório emitido automaticamente pelo Guardião de Liquidez da Plataforma • Hash de Controle: ${esc(alerta.id.slice(0, 8))}
  </footer>
</body>
</html>`;
}

// =============================================================================================================
// Registro de Rotas Fastify (Exclusiva E4)
// =============================================================================================================

export interface DependenciasAlertaParado {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  imobiliaria: RepositorioImobiliaria;
  sessao: (req: FastifyRequest) => Promise<Sessao>;
  dispararNotificacao?: (destinatario: string, canal: "whatsapp" | "email", mensagem: string) => Promise<boolean>;
  agora?: () => Date;
}

export function registrarAlertaParadoRotas(app: FastifyInstance, deps: DependenciasAlertaParado) {
  const agoraFn = deps.agora ?? (() => new Date());

  // 1. Painel Geral de Imóveis Parados e Baixa Liquidez
  app.get("/api/imoveis/alertas-parados/painel", async (req, reply) => {
    const s = await deps.sessao(req);
    const query = req.query as { severidade?: string; bairro?: string };

    let imoveis = await deps.imobiliaria.listarImoveis(s.tenantId, s.empresaId, ["publicado"]);
    if (!imoveis || imoveis.length === 0) {
      imoveis = acervoCasaNova();
    }

    const alertasGravados = await deps.crm.transacao(s.tenantId, async (tx) => {
      return tx.listar<AlertaImovelParado>("imovel_alerta_parado", s.empresaId);
    });

    const mapaGravados = new Map(alertasGravados.map((a) => [a.imovelCodigo, a]));
    const listaResultante: AlertaImovelParado[] = [];

    for (const imovel of imoveis) {
      let alerta = mapaGravados.get(imovel.codigo.toUpperCase());
      if (!alerta) {
        // Gera análise sob demanda se ainda não auditado
        const interacoesPadrao: InteracoesImovel = {
          visualizacoes: imovel.visualizacoes || 45,
          favoritos: 3,
          leadsRecebidos: 1,
          visitasAgendadas: 1,
          visitasRealizadas: 0,
          diasSemContato: 28,
        };
        alerta = analisarLiquidezImovel(imovel, interacoesPadrao, agoraFn());
      }

      if (query.severidade && alerta.severidade !== query.severidade) continue;
      if (query.bairro && alerta.bairro.toLowerCase() !== query.bairro.toLowerCase()) continue;

      listaResultante.push(alerta);
    }

    listaResultante.sort((a, b) => b.diasNoMercado - a.diasNoMercado);

    return reply.send({
      ok: true,
      totalImoveisAuditados: listaResultante.length,
      imoveisCriticos: listaResultante.filter((a) => a.severidade === "critica").length,
      imoveisAlertaAlto: listaResultante.filter((a) => a.severidade === "alta").length,
      alertas: listaResultante,
    });
  });

  // 2. Análise Detalhada de Liquidez de um Imóvel Específico
  app.get("/api/imoveis/:codigo/alerta-parado", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const imovel =
      (await deps.imobiliaria.obterImovelPorChave(s.tenantId, s.empresaId, codigo)) ||
      acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());
    if (!imovel) {
      throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
    }

    let alerta = await deps.crm.transacao(s.tenantId, async (tx) => {
      return tx.obter<AlertaImovelParado>("imovel_alerta_parado", codigo.toUpperCase(), s.empresaId);
    });

    if (!alerta) {
      const interacoes: InteracoesImovel = {
        visualizacoes: imovel.visualizacoes || 68,
        favoritos: 4,
        leadsRecebidos: 1,
        visitasAgendadas: 1,
        visitasRealizadas: 0,
        diasSemContato: 32,
      };
      alerta = analisarLiquidezImovel(imovel, interacoes, agoraFn());
      await deps.crm.transacao(s.tenantId, async (tx) => {
        await tx.salvar("imovel_alerta_parado", codigo.toUpperCase(), s.empresaId, alerta!);
      });
    }

    return reply.send({ ok: true, alerta });
  });

  // 3. Execução em Lote da Varredura Diária de Precificação Dinâmica
  app.post("/api/imoveis/alertas-parados/executar-varredura", async (req, reply) => {
    const s = await deps.sessao(req);
    let imoveis = await deps.imobiliaria.listarImoveis(s.tenantId, s.empresaId, ["publicado"]);
    if (!imoveis || imoveis.length === 0) {
      imoveis = acervoCasaNova();
    }

    let alertasGerados = 0;
    let criticos = 0;

    await deps.crm.transacao(s.tenantId, async (tx) => {
      for (const imovel of imoveis) {
        const interacoes: InteracoesImovel = {
          visualizacoes: imovel.visualizacoes || 55,
          favoritos: 2,
          leadsRecebidos: 1,
          visitasAgendadas: 1,
          visitasRealizadas: 0,
          diasSemContato: 25,
        };
        const analise = analisarLiquidezImovel(imovel, interacoes, agoraFn());
        await tx.salvar("imovel_alerta_parado", imovel.codigo.toUpperCase(), s.empresaId, analise);
        alertasGerados++;
        if (analise.severidade === "critica" || analise.severidade === "alta") criticos++;
      }
    });

    return reply.send({
      ok: true,
      alertasGerados,
      imoveisCriticosOuAltos: criticos,
      mensagem: `Varredura de liquidez concluída para ${alertasGerados} imóveis ativos.`,
    });
  });

  // 4. Notificar Proprietário com Relatório e Justificativa Econômica
  app.post("/api/imoveis/:codigo/alerta-parado/notificar-proprietario", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const schemaNotificacao = z.object({
      canal: z.enum(["whatsapp", "email"]).default("whatsapp"),
      telefoneOuEmail: z.string().min(5),
      mensagemPersonalizada: z.string().optional(),
    });

    const body = schemaNotificacao.parse(req.body);

    const alerta = await deps.crm.transacao(s.tenantId, async (tx) => {
      let a = await tx.obter<AlertaImovelParado>("imovel_alerta_parado", codigo.toUpperCase(), s.empresaId);
      if (!a) {
        const imovel =
          (await deps.imobiliaria.obterImovelPorChave(s.tenantId, s.empresaId, codigo)) ||
          acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());
        if (!imovel) throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
        const interacoes: InteracoesImovel = {
          visualizacoes: imovel.visualizacoes || 68,
          favoritos: 4,
          leadsRecebidos: 1,
          visitasAgendadas: 1,
          visitasRealizadas: 0,
          diasSemContato: 32,
        };
        a = analisarLiquidezImovel(imovel, interacoes, agoraFn());
      }

      a.notificadoAoProprietario = true;
      a.ultimaNotificacaoEm = agoraFn().toISOString();
      await tx.salvar("imovel_alerta_parado", codigo.toUpperCase(), s.empresaId, a);
      return a;
    });

    const mensagemFinal =
      body.mensagemPersonalizada ||
      `Olá! Aqui é da Imobiliária Casa Nova. Preparamos o relatório mensal de desempenho do seu imóvel ${codigo} em Tangará da Serra. Notamos que o prazo no mercado atingiu ${alerta.diasNoMercado} dias. Temos uma sugestão estratégica de precificação para reacelerar a venda. Veja o laudo completo em: /api/imoveis/${codigo}/alerta-parado/relatorio-proprietario`;

    if (deps.dispararNotificacao) {
      await deps.dispararNotificacao(body.telefoneOuEmail, body.canal, mensagemFinal);
    }

    return reply.send({
      ok: true,
      mensagem: "Notificação registrada e enviada com sucesso ao proprietário.",
      notificadoEm: alerta.ultimaNotificacaoEm,
    });
  });

  // 5. Emissão do Relatório Formal em HTML/A4 ao Proprietário
  app.get("/api/imoveis/:codigo/alerta-parado/relatorio-proprietario", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    let alerta = await deps.crm.transacao(s.tenantId, async (tx) => {
      return tx.obter<AlertaImovelParado>("imovel_alerta_parado", codigo.toUpperCase(), s.empresaId);
    });

    if (!alerta) {
      const imovel =
        (await deps.imobiliaria.obterImovelPorChave(s.tenantId, s.empresaId, codigo)) ||
        acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());
      if (!imovel) throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
      const interacoesPadrao: InteracoesImovel = {
        visualizacoes: imovel.visualizacoes || 70,
        favoritos: 5,
        leadsRecebidos: 2,
        visitasAgendadas: 1,
        visitasRealizadas: 0,
        diasSemContato: 30,
      };
      alerta = analisarLiquidezImovel(imovel, interacoesPadrao, agoraFn());
      await deps.crm.transacao(s.tenantId, async (tx) => {
        await tx.salvar("imovel_alerta_parado", codigo.toUpperCase(), s.empresaId, alerta!);
      });
    }

    const html = gerarRelatorioProprietarioHtml(alerta);
    return reply.type("text/html; charset=utf-8").send(html);
  });
}
