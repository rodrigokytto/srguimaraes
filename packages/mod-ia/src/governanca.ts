/**
 * Governança do Cérebro: grava cada chamada (uso, custo, latência, reserva, moderação),
 * os agregados diários e os rastros no padrão OpenTelemetry GenAI (`gen_ai.*`).
 *
 * Tudo fica no schema "ia" (registro por tipo, RLS por tenant). Entrada e saída são gravadas
 * mascaradas; o texto original fica só no rastro, some depois de `conteudoDias` e só aparece
 * para quem tem `ia.ver_conteudo`.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import type { ContextoRastro, EventoChamada, OrigemChamada } from "./cerebro.ts";
import { mascarar } from "./mascara.ts";
import { percentil, situacaoLimite } from "./metricas.ts";

export const SEM_EMPRESA = "-";
const MAX_LATENCIAS_POR_DIA = 2000;

export interface Chamada {
  id: string;
  em: string;
  tarefa: string;
  origem: OrigemChamada;
  rota: EventoChamada["rota"];
  provedorId: string;
  modeloId: string;
  empresa: string;
  tokensEntrada: number;
  tokensSaida: number;
  custoCentavos: number;
  latenciaMs: number;
  sucesso: boolean;
  erro?: string;
  motivoReserva?: string;
  bloqueado: boolean;
  moderacao?: { entrada?: string; saida?: string; categorias: string[] };
  versaoInstrucaoId?: string;
  rastroId: string;
  spanId: string;
  exemplo?: boolean;
}

export interface AgregadoDia {
  id: string;
  dia: string;
  modeloId: string;
  provedorId: string;
  empresa: string;
  origem: OrigemChamada;
  chamadas: number;
  erros: number;
  reserva: number;
  bloqueadas: number;
  tokensEntrada: number;
  tokensSaida: number;
  custoCentavos: number;
  latencias: number[];
}

export type OperacaoGenAI = "invoke_agent" | "chat" | "execute_tool" | "workflow";

/** Span no padrão de atributos OpenTelemetry GenAI (semantic conventions gen_ai.*). */
export interface Span {
  id: string;
  rastroId: string;
  paiId?: string;
  nome: string;
  inicioEm: string;
  fimEm?: string;
  duracaoMs?: number;
  estado: "em_andamento" | "ok" | "erro";
  atributos: Record<string, string | number | boolean>;
  entradaMascarada?: string;
  saidaMascarada?: string;
  /** Texto original: só com ia.ver_conteudo, e some depois do prazo de retenção. */
  conteudo?: { entrada?: string; saida?: string };
  custoCentavos: number;
  erro?: string;
  expirado?: boolean;
  exemplo?: boolean;
}

export interface DecisaoModeracao {
  id: string;
  em: string;
  tarefa: string;
  origem: OrigemChamada;
  acaoEntrada?: string;
  acaoSaida?: string;
  categorias: string[];
  motivo?: string;
  bloqueado: boolean;
  textoMascarado: string;
  spanId: string;
  falsoPositivo?: { por: string; em: string; motivo: string };
  exemplo?: boolean;
}

export interface Retencao {
  conteudoDias: number;
  rastrosDias: number;
}
export const RETENCAO_PADRAO: Retencao = { conteudoDias: 7, rastrosDias: 90 };

export interface LimiteEmpresa {
  empresa: string;
  nome: string;
  limiteMensalCentavos: number;
  alteradoPor: string;
  alteradoEm: string;
  motivo: string;
}

export const idOrdenado = (t: number) => `${new Date(t).toISOString()}_${randomUUID().slice(0, 8)}`;
const dia = (t: number) => new Date(t).toISOString().slice(0, 10);
const mes = (t: number) => new Date(t).toISOString().slice(0, 7);

/** Esconde o texto original quando o leitor não tem ia.ver_conteudo. */
export function spanParaLeitura(s: Span, verConteudo: boolean): Span {
  if (verConteudo) return s;
  const { conteudo: _c, ...resto } = s;
  return resto;
}

export interface NoArvore extends Span {
  filhos: NoArvore[];
  tokensTotal: number;
  custoTotal: number;
}

/** Monta a árvore do rastro e soma tokens e custo de cada nó com os descendentes. */
export function montarArvore(spans: Span[]): NoArvore[] {
  const nos = new Map<string, NoArvore>(
    spans.map((s) => [
      s.id,
      {
        ...s,
        filhos: [],
        tokensTotal:
          Number(s.atributos["gen_ai.usage.input_tokens"] ?? 0) +
          Number(s.atributos["gen_ai.usage.output_tokens"] ?? 0),
        custoTotal: s.custoCentavos,
      },
    ]),
  );
  const raizes: NoArvore[] = [];
  for (const no of [...nos.values()].sort((a, b) => a.inicioEm.localeCompare(b.inicioEm))) {
    const pai = no.paiId ? nos.get(no.paiId) : undefined;
    if (pai) pai.filhos.push(no);
    else raizes.push(no);
  }
  const somar = (no: NoArvore): void => {
    for (const f of no.filhos) {
      somar(f);
      no.tokensTotal += f.tokensTotal;
      no.custoTotal += f.custoTotal;
    }
  };
  raizes.forEach(somar);
  return raizes;
}

export interface SpanAberto {
  rastroId: string;
  spanId: string;
  /** Contexto para ligar chamadas de modelo e subagentes a este span. */
  contexto: ContextoRastro;
  encerrar(fim?: {
    saida?: string;
    erro?: string;
    atributos?: Record<string, string | number | boolean>;
  }): Promise<Span>;
}

export class GovernancaIA {
  readonly repo: RepositorioRegistros;
  /** Relógio injetável: o painel usa o mesmo para as janelas de 24 h. */
  readonly agora: () => number;

  constructor(repo: RepositorioRegistros, agora: () => number = Date.now) {
    this.repo = repo;
    this.agora = agora;
  }

  get modo() {
    return this.repo.modo;
  }

  async retencao(tenantId: string): Promise<Retencao> {
    return this.repo.transacao(
      tenantId,
      async (tx) => (await tx.obter<Retencao>("config", "retencao")) ?? RETENCAO_PADRAO,
    );
  }

  async definirRetencao(tenantId: string, r: Retencao, por: string) {
    if (r.conteudoDias < 1 || r.conteudoDias > 90) throw new Error("Guarde o conteúdo entre 1 e 90 dias.");
    if (r.rastrosDias < r.conteudoDias || r.rastrosDias > 730)
      throw new Error("Guarde os rastros por mais tempo que o conteúdo e no máximo 730 dias.");
    return this.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("config", "retencao", null, r);
      await auditar(tx, por, "ia.retencao.alterada", "retencao", `${r.conteudoDias}/${r.rastrosDias} dias`);
      return r;
    });
  }

  /** Grava uma chamada do Cérebro: chamada, agregado do dia, span e decisão da moderação. */
  async registrar(e: EventoChamada & { exemplo?: boolean }): Promise<Chamada> {
    const spanId = randomUUID();
    const rastroId = e.rastro?.rastroId ?? randomUUID();
    const empresa = e.empresaId ?? SEM_EMPRESA;
    const latencia = Math.max(0, e.fimEm - e.inicioEm);
    const categorias = [
      ...new Set([...(e.moderacao?.entrada?.categorias ?? []), ...(e.moderacao?.saida?.categorias ?? [])]),
    ];
    const chamada: Chamada = {
      id: idOrdenado(e.inicioEm),
      em: new Date(e.inicioEm).toISOString(),
      tarefa: e.tarefa,
      origem: e.origem,
      rota: e.rota,
      provedorId: e.provedorId,
      modeloId: e.modeloId,
      empresa,
      tokensEntrada: e.tokensEntrada,
      tokensSaida: e.tokensSaida,
      custoCentavos: e.custoExatoCentavos,
      latenciaMs: latencia,
      sucesso: e.sucesso,
      ...(e.erro ? { erro: mascarar(e.erro).slice(0, 500) } : {}),
      ...(e.motivoReserva ? { motivoReserva: mascarar(e.motivoReserva).slice(0, 500) } : {}),
      bloqueado: e.bloqueado,
      ...(e.moderacao
        ? { moderacao: { entrada: e.moderacao.entrada?.acao, saida: e.moderacao.saida?.acao, categorias } }
        : {}),
      ...(e.versaoInstrucaoId ? { versaoInstrucaoId: e.versaoInstrucaoId } : {}),
      rastroId,
      spanId,
      ...(e.exemplo ? { exemplo: true } : {}),
    };
    const span: Span = {
      id: spanId,
      rastroId,
      ...(e.rastro?.paiId ? { paiId: e.rastro.paiId } : {}),
      nome: e.rota === "moderacao" ? `moderação ${e.tarefa}` : `chat ${e.modeloId}`,
      inicioEm: new Date(e.inicioEm).toISOString(),
      fimEm: new Date(e.fimEm).toISOString(),
      duracaoMs: latencia,
      estado: e.sucesso ? "ok" : "erro",
      atributos: {
        "gen_ai.operation.name": "chat",
        "gen_ai.provider.name": e.provedorId,
        "gen_ai.request.model": e.modeloId,
        "gen_ai.response.model": e.modeloId,
        "gen_ai.usage.input_tokens": e.tokensEntrada,
        "gen_ai.usage.output_tokens": e.tokensSaida,
        "plataforma.tarefa": e.tarefa,
        "plataforma.origem": e.origem,
        "plataforma.rota": e.rota,
        "plataforma.empresa": empresa,
        "plataforma.bloqueado": e.bloqueado,
        ...(e.versaoInstrucaoId ? { "plataforma.instrucao.versao": e.versaoInstrucaoId } : {}),
        ...(categorias.length ? { "plataforma.moderacao.categorias": categorias.join(",") } : {}),
      },
      entradaMascarada: mascarar(e.entrada).slice(0, 4000),
      ...(e.saida !== undefined ? { saidaMascarada: mascarar(e.saida).slice(0, 8000) } : {}),
      conteudo: {
        entrada: e.entrada.slice(0, 4000),
        ...(e.saida !== undefined ? { saida: e.saida.slice(0, 8000) } : {}),
      },
      custoCentavos: e.custoExatoCentavos,
      ...(e.erro ? { erro: mascarar(e.erro).slice(0, 500) } : {}),
      ...(e.exemplo ? { exemplo: true } : {}),
    };
    await this.repo.transacao(e.tenantId, async (tx) => {
      await tx.salvar("chamada", chamada.id, null, chamada);
      await tx.salvar("span", span.id, null, span);
      const idAg = `${dia(e.inicioEm)}|${e.modeloId || "moderacao"}|${empresa}|${e.origem}`;
      const ag = (await tx.obter<AgregadoDia>("agregado_dia", idAg)) ?? {
        id: idAg,
        dia: dia(e.inicioEm),
        modeloId: e.modeloId || "moderacao",
        provedorId: e.provedorId,
        empresa,
        origem: e.origem,
        chamadas: 0,
        erros: 0,
        reserva: 0,
        bloqueadas: 0,
        tokensEntrada: 0,
        tokensSaida: 0,
        custoCentavos: 0,
        latencias: [],
      };
      ag.chamadas++;
      if (!e.sucesso) ag.erros++;
      if (e.rota === "reserva") ag.reserva++;
      if (e.bloqueado) ag.bloqueadas++;
      ag.tokensEntrada += e.tokensEntrada;
      ag.tokensSaida += e.tokensSaida;
      ag.custoCentavos += e.custoExatoCentavos;
      if (e.rota !== "moderacao" && ag.latencias.length < MAX_LATENCIAS_POR_DIA) ag.latencias.push(latencia);
      await tx.salvar("agregado_dia", idAg, null, ag);
      if (e.moderacao && (e.moderacao.entrada || e.moderacao.saida)) {
        const m: DecisaoModeracao = {
          id: chamada.id,
          em: chamada.em,
          tarefa: e.tarefa,
          origem: e.origem,
          ...(e.moderacao.entrada ? { acaoEntrada: e.moderacao.entrada.acao } : {}),
          ...(e.moderacao.saida ? { acaoSaida: e.moderacao.saida.acao } : {}),
          categorias,
          ...(e.moderacao.saida?.motivo || e.moderacao.entrada?.motivo
            ? { motivo: e.moderacao.saida?.motivo ?? e.moderacao.entrada?.motivo }
            : {}),
          bloqueado: e.bloqueado,
          textoMascarado: mascarar(e.entrada).slice(0, 1000),
          spanId,
          ...(e.exemplo ? { exemplo: true } : {}),
        };
        await tx.salvar("moderacao", m.id, null, m);
      }
    });
    return chamada;
  }

  /** Abre um span de coordenador, subagente, ferramenta ou fluxo. */
  async iniciarSpan(
    tenantId: string,
    opcoes: {
      nome: string;
      operacao: OperacaoGenAI;
      agente?: string;
      ferramenta?: string;
      pai?: ContextoRastro;
      entrada?: string;
      exemplo?: boolean;
    },
  ): Promise<SpanAberto> {
    const inicio = this.agora();
    const rastroId = opcoes.pai?.rastroId ?? randomUUID();
    const span: Span = {
      id: randomUUID(),
      rastroId,
      ...(opcoes.pai?.paiId ? { paiId: opcoes.pai.paiId } : {}),
      nome: opcoes.nome,
      inicioEm: new Date(inicio).toISOString(),
      estado: "em_andamento",
      atributos: {
        "gen_ai.operation.name": opcoes.operacao,
        ...(opcoes.agente ? { "gen_ai.agent.name": opcoes.agente } : {}),
        ...(opcoes.ferramenta ? { "gen_ai.tool.name": opcoes.ferramenta } : {}),
      },
      ...(opcoes.entrada !== undefined
        ? {
            entradaMascarada: mascarar(opcoes.entrada).slice(0, 4000),
            conteudo: { entrada: opcoes.entrada.slice(0, 4000) },
          }
        : {}),
      custoCentavos: 0,
      ...(opcoes.exemplo ? { exemplo: true } : {}),
    };
    await this.repo.transacao(tenantId, (tx) => tx.salvar("span", span.id, null, span));
    return {
      rastroId,
      spanId: span.id,
      contexto: { rastroId, paiId: span.id },
      encerrar: async (fim = {}) => {
        const t = this.agora();
        const final: Span = {
          ...span,
          fimEm: new Date(t).toISOString(),
          duracaoMs: t - inicio,
          estado: fim.erro ? "erro" : "ok",
          atributos: { ...span.atributos, ...(fim.atributos ?? {}) },
          ...(fim.saida !== undefined
            ? {
                saidaMascarada: mascarar(fim.saida).slice(0, 8000),
                conteudo: { ...span.conteudo, saida: fim.saida.slice(0, 8000) },
              }
            : {}),
          ...(fim.erro ? { erro: mascarar(fim.erro).slice(0, 500) } : {}),
        };
        await this.repo.transacao(tenantId, (tx) => tx.salvar("span", final.id, null, final));
        return final;
      },
    };
  }

  /** Lista dos rastros (raízes) mais recentes, com totais. */
  async listarRastros(tenantId: string, limite = 50) {
    const { conteudoDias } = await this.retencao(tenantId);
    const spans = await this.repo.transacao(tenantId, (tx) => tx.listar<Span>("span"));
    const porRastro = new Map<string, Span[]>();
    for (const s of spans) if (!s.expirado) porRastro.set(s.rastroId, [...(porRastro.get(s.rastroId) ?? []), s]);
    return [...porRastro.entries()]
      .map(([rastroId, lista]) => {
        const [raiz] = montarArvore(lista);
        return {
          rastroId,
          nome: raiz?.nome ?? "rastro",
          inicioEm: raiz?.inicioEm ?? "",
          spans: lista.length,
          erros: lista.filter((s) => s.estado === "erro").length,
          tokens: raiz ? montarArvore(lista).reduce((t, r) => t + r.tokensTotal, 0) : 0,
          custoCentavos: lista.reduce((t, s) => t + s.custoCentavos, 0),
          duracaoMs: raiz?.duracaoMs ?? 0,
          conteudoDisponivel: !!raiz && this.agora() - new Date(raiz.inicioEm).getTime() < conteudoDias * 86_400_000,
          exemplo: lista.some((s) => s.exemplo),
        };
      })
      .sort((a, b) => b.inicioEm.localeCompare(a.inicioEm))
      .slice(0, limite);
  }

  async arvore(tenantId: string, rastroId: string, verConteudo: boolean): Promise<NoArvore[]> {
    const { conteudoDias } = await this.retencao(tenantId);
    const limiteConteudo = this.agora() - conteudoDias * 86_400_000;
    const spans = (await this.repo.transacao(tenantId, (tx) => tx.listar<Span>("span"))).filter(
      (s) => s.rastroId === rastroId && !s.expirado,
    );
    return montarArvore(
      spans.map((s) => {
        // Conteúdo vencido nunca é mostrado, mesmo antes da limpeza física.
        const vencido = new Date(s.inicioEm).getTime() < limiteConteudo;
        return spanParaLeitura(vencido ? spanParaLeitura(s, false) : s, verConteudo);
      }),
    );
  }

  /**
   * Retenção (LGPD): apaga o texto original dos spans mais velhos que `conteudoDias` e reduz
   * a um marcador os rastros mais velhos que `rastrosDias`. O registro genérico não apaga linhas.
   */
  async aplicarRetencao(tenantId: string) {
    const r = await this.retencao(tenantId);
    const agora = this.agora();
    return this.repo.transacao(tenantId, async (tx) => {
      let conteudos = 0;
      let rastros = 0;
      for (const s of await tx.listar<Span>("span")) {
        if (s.expirado) continue;
        const idade = agora - new Date(s.inicioEm).getTime();
        if (idade > r.rastrosDias * 86_400_000) {
          await tx.salvar("span", s.id, null, {
            id: s.id,
            rastroId: s.rastroId,
            nome: "expirado",
            inicioEm: s.inicioEm,
            estado: s.estado,
            atributos: {},
            custoCentavos: s.custoCentavos,
            expirado: true,
          } satisfies Span);
          rastros++;
        } else if (idade > r.conteudoDias * 86_400_000 && s.conteudo) {
          const { conteudo: _c, ...resto } = s;
          await tx.salvar("span", s.id, null, resto);
          conteudos++;
        }
      }
      return { conteudosApagados: conteudos, rastrosExpirados: rastros, retencao: r };
    });
  }

  async chamadas(tenantId: string, desde: number): Promise<Chamada[]> {
    const inicio = new Date(desde).toISOString();
    return (await this.repo.transacao(tenantId, (tx) => tx.listar<Chamada>("chamada"))).filter((c) => c.em >= inicio);
  }

  async limites(tenantId: string): Promise<LimiteEmpresa[]> {
    return this.repo.transacao(tenantId, (tx) => tx.listar<LimiteEmpresa>("limite_empresa"));
  }

  async definirLimite(tenantId: string, l: Omit<LimiteEmpresa, "alteradoEm">) {
    if (!l.motivo.trim()) throw new Error("Informe o motivo da alteração.");
    if (l.limiteMensalCentavos < 0) throw new Error("Limite inválido.");
    return this.repo.transacao(tenantId, async (tx) => {
      const antes = await tx.obter<LimiteEmpresa>("limite_empresa", l.empresa);
      const novo: LimiteEmpresa = { ...l, alteradoEm: new Date(this.agora()).toISOString() };
      await tx.salvar("limite_empresa", l.empresa, null, novo);
      await tx.salvar("rota_historico", idOrdenado(this.agora()), null, {
        em: novo.alteradoEm,
        tarefa: "*",
        autor: l.alteradoPor,
        motivo: l.motivo,
        mudanca: `Limite de ${l.nome}: ${antes ? antes.limiteMensalCentavos : "sem limite"} → ${l.limiteMensalCentavos} centavos/mês`,
      });
      await auditar(tx, l.alteradoPor, "ia.limite.alterado", l.empresa, l.motivo);
      return novo;
    });
  }

  /** Gasto do mês por empresa (todas as origens: playground e avaliação também custam). */
  async gastoDoMes(tenantId: string, empresa?: string): Promise<number> {
    const m = mes(this.agora());
    const ags = await this.repo.transacao(tenantId, (tx) => tx.listar<AgregadoDia>("agregado_dia"));
    return ags
      .filter((a) => a.dia.startsWith(m) && (empresa === undefined || a.empresa === empresa))
      .reduce((t, a) => t + a.custoCentavos, 0);
  }

  /** Motivo do bloqueio quando a empresa passou do limite do mês. */
  async motivoLimite(tenantId: string, empresaId?: string): Promise<string | null> {
    const empresa = empresaId ?? SEM_EMPRESA;
    const limite = await this.repo.transacao(tenantId, (tx) => tx.obter<LimiteEmpresa>("limite_empresa", empresa));
    if (!limite) return null;
    const s = situacaoLimite(await this.gastoDoMes(tenantId, empresa), limite.limiteMensalCentavos);
    return s.nivel === "estourado" ? `limite de gasto de ${limite.nome} atingido` : null;
  }

  /** Aba "Visão geral". */
  async visaoGeral(tenantId: string, dias = 30) {
    const agora = this.agora();
    const desde = dia(agora - (dias - 1) * 86_400_000);
    const [ags, limites] = await this.repo.transacao(
      tenantId,
      async (tx) =>
        [await tx.listar<AgregadoDia>("agregado_dia"), await tx.listar<LimiteEmpresa>("limite_empresa")] as const,
    );
    const periodo = ags.filter((a) => a.dia >= desde);
    const soma = (f: (a: AgregadoDia) => number) => periodo.reduce((t, a) => t + f(a), 0);
    const chamadas = soma((a) => a.chamadas);
    const latencias = periodo.flatMap((a) => a.latencias);
    const m = mes(agora);
    const empresas = new Set([
      ...ags.filter((a) => a.dia.startsWith(m)).map((a) => a.empresa),
      ...limites.map((l) => l.empresa),
    ]);
    const porEmpresa = [...empresas].map((empresa) => {
      const limite = limites.find((l) => l.empresa === empresa);
      const gasto = ags
        .filter((a) => a.dia.startsWith(m) && a.empresa === empresa)
        .reduce((t, a) => t + a.custoCentavos, 0);
      return {
        empresa,
        nome: limite?.nome ?? (empresa === SEM_EMPRESA ? "Grupo (sem empresa)" : `Empresa ${empresa.slice(0, 8)}`),
        ...situacaoLimite(gasto, limite?.limiteMensalCentavos),
      };
    });
    const serie = new Map<
      string,
      { dia: string; modeloId: string; chamadas: number; custoCentavos: number; tokens: number }
    >();
    for (const a of periodo) {
      const k = `${a.dia}|${a.modeloId}`;
      const s = serie.get(k) ?? { dia: a.dia, modeloId: a.modeloId, chamadas: 0, custoCentavos: 0, tokens: 0 };
      s.chamadas += a.chamadas;
      s.custoCentavos += a.custoCentavos;
      s.tokens += a.tokensEntrada + a.tokensSaida;
      serie.set(k, s);
    }
    return {
      dias,
      desde,
      chamadas,
      erros: soma((a) => a.erros),
      bloqueadas: soma((a) => a.bloqueadas),
      tokensEntrada: soma((a) => a.tokensEntrada),
      tokensSaida: soma((a) => a.tokensSaida),
      custoCentavos: soma((a) => a.custoCentavos),
      latenciaP50: percentil(latencias, 50),
      latenciaP95: percentil(latencias, 95),
      percentualReserva: chamadas ? soma((a) => a.reserva) / chamadas : 0,
      porOrigem: (["producao", "playground", "avaliacao", "bateria"] as const).map((origem) => ({
        origem,
        chamadas: periodo.filter((a) => a.origem === origem).reduce((t, a) => t + a.chamadas, 0),
        custoCentavos: periodo.filter((a) => a.origem === origem).reduce((t, a) => t + a.custoCentavos, 0),
      })),
      porEmpresa,
      alertas: porEmpresa.filter((e) => e.nivel === "alerta" || e.nivel === "estourado"),
      serie: [...serie.values()].sort((a, b) => a.dia.localeCompare(b.dia) || a.modeloId.localeCompare(b.modeloId)),
    };
  }

  async moderacoes(tenantId: string, limite = 100) {
    return (await this.repo.transacao(tenantId, (tx) => tx.listar<DecisaoModeracao>("moderacao")))
      .sort((a, b) => b.em.localeCompare(a.em))
      .slice(0, limite);
  }

  async marcarFalsoPositivo(tenantId: string, id: string, por: string, motivo: string) {
    if (motivo.trim().length < 3) throw new Error("Explique por que é falso positivo.");
    return this.repo.transacao(tenantId, async (tx) => {
      const m = await tx.obter<DecisaoModeracao>("moderacao", id);
      if (!m) throw new Error("Decisão de moderação não encontrada.");
      const barrou = [m.acaoEntrada, m.acaoSaida].some((a) => a === "bloquear" || a === "revisar");
      if (!barrou && !m.bloqueado) throw new Error("Só decisão que barrou ou mandou revisar pode ser falso positivo.");
      const novo = { ...m, falsoPositivo: { por, em: new Date(this.agora()).toISOString(), motivo: motivo.trim() } };
      await tx.salvar("moderacao", id, null, novo);
      await auditar(tx, por, "ia.moderacao.falso_positivo", id, motivo);
      return novo;
    });
  }

  async auditoria(tenantId: string, limite = 100) {
    return (await this.repo.transacao(tenantId, (tx) => tx.listar<Auditoria>("auditoria")))
      .sort((a, b) => b.em.localeCompare(a.em))
      .slice(0, limite);
  }
}

export interface Auditoria {
  em: string;
  ator: string;
  acao: string;
  alvo: string;
  motivo?: string;
}

export async function auditar(tx: TransacaoRegistros, ator: string, acao: string, alvo: string, motivo?: string) {
  const em = new Date().toISOString();
  await tx.salvar("auditoria", `${em}_${randomUUID().slice(0, 8)}`, null, {
    em,
    ator,
    acao,
    alvo,
    ...(motivo ? { motivo } : {}),
  } satisfies Auditoria);
}
