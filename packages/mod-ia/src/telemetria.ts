/**
 * Rastros das execuções de IA no padrão OpenTelemetry GenAI (semantic conventions gen_ai.*).
 *
 * Cada pedido ao cérebro vira um span de tarefa (invoke_agent) com filhos para cada tentativa
 * de modelo (chat) e para a moderação. Quem chama pode passar um contexto de rastro para aninhar
 * coordenador → subagentes → modelos e ferramentas (execute_tool). Os spans ficam num buffer
 * circular em memória; entrada e saída são guardadas já mascaradas.
 */
import { randomBytes } from "node:crypto";
import { trechoSeguro } from "./mascara.ts";

export type TipoSpan = "agente" | "tarefa" | "modelo" | "moderacao" | "ferramenta";
export type ValorAtributo = string | number | boolean;

export interface Span {
  tenantId: string;
  traceId: string;
  spanId: string;
  paiId?: string;
  nome: string;
  tipo: TipoSpan;
  /** Milissegundos desde a época. */
  inicio: number;
  fim?: number;
  status: "ok" | "erro" | "em_andamento";
  erro?: string;
  atributos: Record<string, ValorAtributo>;
  entrada?: string;
  saida?: string;
}

export interface ContextoRastro {
  traceId: string;
  spanPaiId?: string;
}

export interface ResumoExecucao {
  traceId: string;
  nome: string;
  tipo: TipoSpan;
  inicio: number;
  ms: number | null;
  status: Span["status"];
  spans: number;
  tokensEntrada: number;
  tokensSaida: number;
  custoCentavos: number;
  teste: boolean;
}

export interface NoRastro extends Span {
  ms: number | null;
  filhos: NoRastro[];
}

const hex = (bytes: number) => randomBytes(bytes).toString("hex");
export const novoTraceId = () => hex(16);
export const novoSpanId = () => hex(8);

const num = (v: ValorAtributo | undefined) => (typeof v === "number" ? v : 0);

export class Rastreador {
  private readonly spans: Span[] = [];
  private readonly capacidade: number;
  private readonly agora: () => number;

  constructor(opcoes: { capacidade?: number; agora?: () => number } = {}) {
    this.capacidade = opcoes.capacidade ?? 5000;
    this.agora = opcoes.agora ?? (() => Date.now());
  }

  private guardar(span: Span) {
    this.spans.push(span);
    if (this.spans.length > this.capacidade) this.spans.splice(0, this.spans.length - this.capacidade);
  }

  /** Abre um span; devolve funções para anotar e encerrar. */
  iniciar(dados: {
    tenantId: string;
    nome: string;
    tipo: TipoSpan;
    contexto?: ContextoRastro;
    atributos?: Record<string, ValorAtributo>;
    entrada?: string;
  }) {
    const span: Span = {
      tenantId: dados.tenantId,
      traceId: dados.contexto?.traceId ?? novoTraceId(),
      spanId: novoSpanId(),
      ...(dados.contexto?.spanPaiId ? { paiId: dados.contexto.spanPaiId } : {}),
      nome: dados.nome,
      tipo: dados.tipo,
      inicio: this.agora(),
      status: "em_andamento",
      atributos: { ...(dados.atributos ?? {}) },
      ...(dados.entrada !== undefined ? { entrada: trechoSeguro(dados.entrada, 2000) } : {}),
    };
    this.guardar(span);
    return {
      span,
      contexto: { traceId: span.traceId, spanPaiId: span.spanId } satisfies ContextoRastro,
      anotar: (atributos: Record<string, ValorAtributo>) => Object.assign(span.atributos, atributos),
      encerrar: (fim: { erro?: string; saida?: string; atributos?: Record<string, ValorAtributo> } = {}) => {
        span.fim = this.agora();
        span.status = fim.erro ? "erro" : "ok";
        if (fim.erro) span.erro = trechoSeguro(fim.erro, 500);
        if (fim.saida !== undefined) span.saida = trechoSeguro(fim.saida, 2000);
        if (fim.atributos) Object.assign(span.atributos, fim.atributos);
      },
    };
  }

  /** Span já concluído, enviado por quem executa ferramentas ou subagentes fora do cérebro. */
  registrar(span: Omit<Span, "spanId" | "status"> & { spanId?: string; status?: "ok" | "erro" }): Span {
    const completo: Span = {
      ...span,
      spanId: span.spanId ?? novoSpanId(),
      status: span.status ?? (span.erro ? "erro" : "ok"),
      ...(span.entrada !== undefined ? { entrada: trechoSeguro(span.entrada, 2000) } : {}),
      ...(span.saida !== undefined ? { saida: trechoSeguro(span.saida, 2000) } : {}),
      ...(span.erro !== undefined ? { erro: trechoSeguro(span.erro, 500) } : {}),
    };
    this.guardar(completo);
    return completo;
  }

  /** Execuções mais recentes primeiro: um item por traceId com a soma de tokens e custo. */
  execucoes(tenantId: string, limite = 100): ResumoExecucao[] {
    const porTrace = new Map<string, Span[]>();
    for (const s of this.spans) {
      if (s.tenantId !== tenantId) continue;
      const lista = porTrace.get(s.traceId) ?? [];
      lista.push(s);
      porTrace.set(s.traceId, lista);
    }
    const itens: ResumoExecucao[] = [];
    for (const [traceId, lista] of porTrace) {
      const ids = new Set(lista.map((s) => s.spanId));
      const raiz = lista.find((s) => !s.paiId || !ids.has(s.paiId)) ?? lista[0]!;
      const fim = Math.max(...lista.map((s) => s.fim ?? s.inicio));
      const inicio = Math.min(...lista.map((s) => s.inicio));
      const modelos = lista.filter((s) => s.tipo === "modelo");
      itens.push({
        traceId,
        nome: raiz.nome,
        tipo: raiz.tipo,
        inicio,
        ms: lista.some((s) => s.status === "em_andamento") ? null : fim - inicio,
        status: lista.some((s) => s.status === "em_andamento")
          ? "em_andamento"
          : raiz.status === "erro"
            ? "erro"
            : "ok",
        spans: lista.length,
        tokensEntrada: modelos.reduce((t, s) => t + num(s.atributos["gen_ai.usage.input_tokens"]), 0),
        tokensSaida: modelos.reduce((t, s) => t + num(s.atributos["gen_ai.usage.output_tokens"]), 0),
        custoCentavos: modelos.reduce((t, s) => t + num(s.atributos["plataforma.custo_centavos"]), 0),
        teste: lista.some((s) => s.atributos["plataforma.teste"] === true),
      });
    }
    return itens.sort((a, b) => b.inicio - a.inicio).slice(0, limite);
  }

  /** Árvore do rastro (raízes são spans cujo pai não está no buffer). */
  arvore(tenantId: string, traceId: string): NoRastro[] {
    const lista = this.spans.filter((s) => s.tenantId === tenantId && s.traceId === traceId);
    const nos = new Map<string, NoRastro>(
      lista.map((s) => [s.spanId, { ...s, ms: s.fim !== undefined ? s.fim - s.inicio : null, filhos: [] }]),
    );
    const raizes: NoRastro[] = [];
    for (const no of nos.values()) {
      const pai = no.paiId ? nos.get(no.paiId) : undefined;
      if (pai) pai.filhos.push(no);
      else raizes.push(no);
    }
    const ordenar = (l: NoRastro[]) => {
      l.sort((a, b) => a.inicio - b.inicio);
      for (const n of l) ordenar(n.filhos);
    };
    ordenar(raizes);
    return raizes;
  }
}
