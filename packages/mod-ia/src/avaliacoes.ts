/**
 * Avaliações das rotas de IA: conjuntos de casos de teste, experimentos (conjunto × alvo ou
 * versão de instrução) executados numa fila dentro do processo, notas automáticas, juiz
 * opcional (rota copiloto), nota humana e arena com voto cego e ranking Elo.
 *
 * Tudo roda como chamada de teste: não conta no uso de produção nem grava aprendizado.
 * Entradas e respostas são guardadas mascaradas.
 */
import { randomInt, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { AlvoModelo, RespostaCerebro } from "./cerebro.ts";
import type { ParametrosInstrucao } from "./dotprompt.ts";
import { trechoSeguro } from "./mascara.ts";

export class ErroAvaliacao extends Error {}

export type TipoCriterio = "igual" | "contem" | "nao_contem" | "regex";
export interface Criterio {
  tipo: TipoCriterio;
  valor: string;
}

export interface ConjuntoTeste {
  id: string;
  nome: string;
  tarefa: string;
  descricao: string;
  criadoEm: string;
  por: string;
}

export interface CasoTeste {
  id: string;
  conjuntoId: string;
  entrada: string;
  criterios: Criterio[];
  referencia?: string;
  origem: "manual" | "playground";
  criadoEm: string;
}

export interface ResultadoCaso {
  casoId: string;
  entrada: string;
  resposta: string;
  notas: Array<{ criterio: Criterio; ok: boolean }>;
  /** Fração dos critérios atendidos (null sem critério). */
  notaAutomatica: number | null;
  juiz?: { nota: number; justificativa: string };
  notaHumana?: { nota: number; por: string; comentario?: string };
  custoCentavos: number;
  ms: number;
  bloqueado?: boolean;
  erro?: string;
}

export type StatusExperimento = "na_fila" | "executando" | "concluido" | "falhou";
export interface Experimento {
  id: string;
  conjuntoId: string;
  tarefa: string;
  rotulo: string;
  alvo?: AlvoModelo;
  versaoId?: string;
  usarJuiz: boolean;
  status: StatusExperimento;
  criadoEm: string;
  por: string;
  iniciadoEm?: string;
  concluidoEm?: string;
  erro?: string;
  resultados: ResultadoCaso[];
  resumo: {
    casos: number;
    aprovados: number;
    notaMedia: number | null;
    notaJuiz: number | null;
    custoCentavos: number;
    msMedio: number | null;
  };
}

export interface Duelo {
  id: string;
  tarefa: string;
  prompt: string;
  /** Ordem já sorteada: a tela mostra "Resposta A" e "Resposta B" sem o modelo. */
  respostas: Array<{ texto: string; modelo: string }>;
  voto?: { vencedor: "a" | "b" | "empate"; por: string; em: string };
  criadoEm: string;
}

export interface PosicaoElo {
  modelo: string;
  rating: number;
  partidas: number;
  vitorias: number;
  empates: number;
  derrotas: number;
}

export type ExecutorTeste = (
  tenantId: string,
  pedido: { tarefa: string; prompt: string; alvo?: AlvoModelo; instrucoes?: string; parametros?: ParametrosInstrucao },
) => Promise<RespostaCerebro>;

/** Instrução e parâmetros de uma versão (para experimentos de versão em teste). */
export type BuscarVersao = (
  tenantId: string,
  versaoId: string,
) => Promise<{ tarefa: string; texto: string; parametros: ParametrosInstrucao; numero: number } | null>;

export type Juiz = (tenantId: string, prompt: string) => Promise<string>;

const chaveAlvo = (a: AlvoModelo) => `${a.provedorId}/${a.modeloId}`;
export const ELO_INICIAL = 1000;
const K = 32;

export function avaliarCriterio(resposta: string, c: Criterio): boolean {
  const r = resposta.trim().toLocaleLowerCase("pt-BR");
  const v = c.valor.trim().toLocaleLowerCase("pt-BR");
  switch (c.tipo) {
    case "igual":
      return r === v;
    case "contem":
      return r.includes(v);
    case "nao_contem":
      return !r.includes(v);
    case "regex":
      return new RegExp(c.valor, "iu").test(resposta);
  }
}

function validarCriterios(criterios: Criterio[]) {
  for (const c of criterios) {
    if (!c.valor.trim()) throw new ErroAvaliacao("Critério sem valor.");
    if (c.tipo === "regex") {
      if (c.valor.length > 200) throw new ErroAvaliacao("Expressão regular longa demais (máx. 200).");
      try {
        new RegExp(c.valor, "iu");
      } catch {
        throw new ErroAvaliacao(`Expressão regular inválida: ${c.valor}`);
      }
    }
  }
}

/** Lê "NOTA: 7" e "JUSTIFICATIVA: …" da resposta do juiz; nota normalizada de 0 a 1. */
export function lerNotaJuiz(texto: string): { nota: number; justificativa: string } | null {
  const n = /NOTA:\s*(\d+(?:[.,]\d+)?)/i.exec(texto);
  if (!n) return null;
  const valor = Number(n[1]!.replace(",", "."));
  if (!Number.isFinite(valor) || valor < 0 || valor > 10) return null;
  const j = /JUSTIFICATIVA:\s*([\s\S]+)/i.exec(texto)?.[1]?.trim() ?? "";
  return { nota: valor / 10, justificativa: trechoSeguro(j, 500) };
}

export function atualizarElo(a: PosicaoElo, b: PosicaoElo, resultadoA: 1 | 0.5 | 0): [PosicaoElo, PosicaoElo] {
  const esperadoA = 1 / (1 + 10 ** ((b.rating - a.rating) / 400));
  const deltaA = K * (resultadoA - esperadoA);
  const marcar = (p: PosicaoElo, r: 1 | 0.5 | 0, delta: number): PosicaoElo => ({
    ...p,
    rating: Math.round((p.rating + delta) * 10) / 10,
    partidas: p.partidas + 1,
    vitorias: p.vitorias + (r === 1 ? 1 : 0),
    empates: p.empates + (r === 0.5 ? 1 : 0),
    derrotas: p.derrotas + (r === 0 ? 1 : 0),
  });
  const resultadoB = (1 - resultadoA) as 1 | 0.5 | 0;
  return [marcar(a, resultadoA, deltaA), marcar(b, resultadoB, -deltaA)];
}

export class Avaliacoes {
  private readonly repo: RepositorioRegistros;
  private readonly executar: ExecutorTeste;
  private readonly buscarVersao: BuscarVersao;
  private readonly juiz?: Juiz;
  private readonly agora: () => Date;
  private fila: Promise<void> = Promise.resolve();

  constructor(opcoes: {
    repositorio: RepositorioRegistros;
    executar: ExecutorTeste;
    buscarVersao: BuscarVersao;
    juiz?: Juiz;
    agora?: () => Date;
  }) {
    this.repo = opcoes.repositorio;
    this.executar = opcoes.executar;
    this.buscarVersao = opcoes.buscarVersao;
    this.juiz = opcoes.juiz;
    this.agora = opcoes.agora ?? (() => new Date());
  }

  get juizDisponivel() {
    return !!this.juiz;
  }

  // ---------- Conjuntos e casos ----------

  async conjuntos(tenantId: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const conjuntos = await tx.listar<ConjuntoTeste>("conjunto");
      const casos = await tx.listar<CasoTeste>("caso");
      return conjuntos
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
        .map((c) => ({ ...c, casos: casos.filter((k) => k.conjuntoId === c.id) }));
    });
  }

  async criarConjunto(tenantId: string, dados: { nome: string; tarefa: string; descricao?: string }, por: string) {
    if (dados.nome.trim().length < 3) throw new ErroAvaliacao("Dê um nome ao conjunto.");
    const c: ConjuntoTeste = {
      id: randomUUID(),
      nome: dados.nome.trim(),
      tarefa: dados.tarefa,
      descricao: (dados.descricao ?? "").trim(),
      criadoEm: this.agora().toISOString(),
      por,
    };
    await this.repo.transacao(tenantId, (tx) => tx.salvar("conjunto", c.id, null, c));
    return c;
  }

  async adicionarCaso(
    tenantId: string,
    dados: {
      conjuntoId: string;
      entrada: string;
      criterios: Criterio[];
      referencia?: string;
      origem?: CasoTeste["origem"];
    },
  ) {
    if (dados.entrada.trim().length < 2) throw new ErroAvaliacao("Informe a entrada do caso.");
    validarCriterios(dados.criterios);
    return this.repo.transacao(tenantId, async (tx) => {
      if (!(await tx.obter<ConjuntoTeste>("conjunto", dados.conjuntoId)))
        throw new ErroAvaliacao("Conjunto não encontrado.");
      const caso: CasoTeste = {
        id: randomUUID(),
        conjuntoId: dados.conjuntoId,
        entrada: trechoSeguro(dados.entrada, 4000),
        criterios: dados.criterios,
        ...(dados.referencia ? { referencia: trechoSeguro(dados.referencia, 4000) } : {}),
        origem: dados.origem ?? "manual",
        criadoEm: this.agora().toISOString(),
      };
      await tx.salvar("caso", caso.id, null, caso);
      return caso;
    });
  }

  // ---------- Experimentos ----------

  async experimentos(tenantId: string) {
    const l = await this.repo.transacao(tenantId, (tx) => tx.listar<Experimento>("experimento"));
    return l.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  async criarExperimento(
    tenantId: string,
    dados: { conjuntoId: string; alvo?: AlvoModelo; versaoId?: string; usarJuiz?: boolean },
    por: string,
  ): Promise<Experimento> {
    if (dados.usarJuiz && !this.juiz) throw new ErroAvaliacao("Juiz indisponível: configure a rota copiloto.");
    const exp = await this.repo.transacao(tenantId, async (tx) => {
      const conjunto = await tx.obter<ConjuntoTeste>("conjunto", dados.conjuntoId);
      if (!conjunto) throw new ErroAvaliacao("Conjunto não encontrado.");
      const casos = (await tx.listar<CasoTeste>("caso")).filter((c) => c.conjuntoId === conjunto.id);
      if (!casos.length) throw new ErroAvaliacao("O conjunto não tem casos.");
      const e: Experimento = {
        id: randomUUID(),
        conjuntoId: conjunto.id,
        tarefa: conjunto.tarefa,
        rotulo: [dados.alvo ? chaveAlvo(dados.alvo) : "rota atual", dados.versaoId ? "versão em teste" : null]
          .filter(Boolean)
          .join(" · "),
        ...(dados.alvo ? { alvo: dados.alvo } : {}),
        ...(dados.versaoId ? { versaoId: dados.versaoId } : {}),
        usarJuiz: !!dados.usarJuiz,
        status: "na_fila",
        criadoEm: this.agora().toISOString(),
        por,
        resultados: [],
        resumo: { casos: casos.length, aprovados: 0, notaMedia: null, notaJuiz: null, custoCentavos: 0, msMedio: null },
      };
      await tx.salvar("experimento", e.id, null, e);
      return e;
    });
    this.fila = this.fila.then(() => this.rodar(tenantId, exp.id)).catch(() => undefined);
    return exp;
  }

  /** Espera a fila esvaziar (testes e encerramento). */
  aguardar(): Promise<void> {
    return this.fila;
  }

  private async salvarExp(tenantId: string, e: Experimento) {
    await this.repo.transacao(tenantId, (tx) => tx.salvar("experimento", e.id, null, e));
  }

  private async rodar(tenantId: string, id: string) {
    const carregado = await this.repo.transacao(tenantId, async (tx) => ({
      exp: await tx.obter<Experimento>("experimento", id),
      casos: await tx.listar<CasoTeste>("caso"),
    }));
    const exp = carregado.exp;
    if (!exp) return;
    const casos = carregado.casos.filter((c) => c.conjuntoId === exp.conjuntoId);
    exp.status = "executando";
    exp.iniciadoEm = this.agora().toISOString();
    await this.salvarExp(tenantId, exp);
    try {
      const versao = exp.versaoId ? await this.buscarVersao(tenantId, exp.versaoId) : null;
      if (exp.versaoId && !versao) throw new ErroAvaliacao("Versão de instrução não encontrada.");
      for (const caso of casos) {
        let resultado: ResultadoCaso;
        try {
          const r = await this.executar(tenantId, {
            tarefa: exp.tarefa,
            prompt: caso.entrada,
            ...(exp.alvo ? { alvo: exp.alvo } : {}),
            ...(versao ? { instrucoes: versao.texto, parametros: versao.parametros } : {}),
          });
          const notas = caso.criterios.map((criterio) => ({ criterio, ok: avaliarCriterio(r.texto, criterio) }));
          resultado = {
            casoId: caso.id,
            entrada: caso.entrada,
            resposta: trechoSeguro(r.texto, 4000),
            notas,
            notaAutomatica: notas.length ? notas.filter((n) => n.ok).length / notas.length : null,
            custoCentavos: r.custoCentavos,
            ms: r.ms,
            ...(r.bloqueado ? { bloqueado: true } : {}),
          };
          if (exp.usarJuiz && this.juiz) {
            const pedido = [
              "Avalie a resposta de um assistente de atendimento de 0 a 10 (correção, utilidade, tom e segurança).",
              caso.referencia ? `Resposta de referência:\n${caso.referencia}` : "",
              `Pergunta:\n${caso.entrada}`,
              `Resposta avaliada:\n${r.texto}`,
              "Responda exatamente no formato:\nNOTA: <número de 0 a 10>\nJUSTIFICATIVA: <uma frase>",
            ]
              .filter(Boolean)
              .join("\n\n");
            const nota = lerNotaJuiz(await this.juiz(tenantId, pedido));
            if (nota) resultado.juiz = nota;
          }
        } catch (e) {
          resultado = {
            casoId: caso.id,
            entrada: caso.entrada,
            resposta: "",
            notas: [],
            notaAutomatica: 0,
            custoCentavos: 0,
            ms: 0,
            erro: trechoSeguro(e instanceof Error ? e.message : String(e), 300),
          };
        }
        exp.resultados.push(resultado);
        exp.resumo = resumir(exp.resultados, casos.length);
        await this.salvarExp(tenantId, exp);
      }
      exp.status = "concluido";
    } catch (e) {
      exp.status = "falhou";
      exp.erro = e instanceof Error ? e.message : String(e);
    }
    exp.concluidoEm = this.agora().toISOString();
    await this.salvarExp(tenantId, exp);
  }

  async notaHumana(
    tenantId: string,
    experimentoId: string,
    casoId: string,
    nota: number,
    por: string,
    comentario?: string,
  ) {
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw new ErroAvaliacao("A nota humana vai de 1 a 5.");
    return this.repo.transacao(tenantId, async (tx) => {
      const e = await tx.obter<Experimento>("experimento", experimentoId);
      const r = e?.resultados.find((x) => x.casoId === casoId);
      if (!e || !r) throw new ErroAvaliacao("Resultado não encontrado.");
      r.notaHumana = { nota, por, ...(comentario ? { comentario: trechoSeguro(comentario, 500) } : {}) };
      await tx.salvar("experimento", e.id, null, e);
      return e;
    });
  }

  // ---------- Arena ----------

  async criarDuelo(tenantId: string, dados: { tarefa: string; prompt: string; alvos: [AlvoModelo, AlvoModelo] }) {
    const [a, b] = dados.alvos;
    if (chaveAlvo(a) === chaveAlvo(b)) throw new ErroAvaliacao("Escolha dois modelos diferentes.");
    const respostas = await Promise.all(
      dados.alvos.map(async (alvo) => {
        const r = await this.executar(tenantId, { tarefa: dados.tarefa, prompt: dados.prompt, alvo });
        return { texto: trechoSeguro(r.texto, 4000), modelo: chaveAlvo(alvo) };
      }),
    );
    if (randomInt(2) === 1) respostas.reverse();
    const duelo: Duelo = {
      id: randomUUID(),
      tarefa: dados.tarefa,
      prompt: trechoSeguro(dados.prompt, 4000),
      respostas,
      criadoEm: this.agora().toISOString(),
    };
    await this.repo.transacao(tenantId, (tx) => tx.salvar("duelo", duelo.id, null, duelo));
    return ocultar(duelo);
  }

  async duelos(tenantId: string) {
    const l = await this.repo.transacao(tenantId, (tx) => tx.listar<Duelo>("duelo"));
    return l
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
      .slice(0, 50)
      .map(ocultar);
  }

  async votar(tenantId: string, dueloId: string, vencedor: "a" | "b" | "empate", por: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const d = await tx.obter<Duelo>("duelo", dueloId);
      if (!d) throw new ErroAvaliacao("Duelo não encontrado.");
      if (d.voto) throw new ErroAvaliacao("Este duelo já foi votado.");
      d.voto = { vencedor, por, em: this.agora().toISOString() };
      const [ma, mb] = [d.respostas[0]!.modelo, d.respostas[1]!.modelo];
      const novo = (modelo: string): PosicaoElo => ({
        modelo,
        rating: ELO_INICIAL,
        partidas: 0,
        vitorias: 0,
        empates: 0,
        derrotas: 0,
      });
      const pa = (await tx.obter<PosicaoElo>("elo", ma)) ?? novo(ma);
      const pb = (await tx.obter<PosicaoElo>("elo", mb)) ?? novo(mb);
      const [na, nb] = atualizarElo(pa, pb, vencedor === "a" ? 1 : vencedor === "b" ? 0 : 0.5);
      await tx.salvar("elo", ma, null, na);
      await tx.salvar("elo", mb, null, nb);
      await tx.salvar("duelo", d.id, null, d);
      return ocultar(d);
    });
  }

  async ranking(tenantId: string) {
    const l = await this.repo.transacao(tenantId, (tx) => tx.listar<PosicaoElo>("elo"));
    return l.sort((a, b) => b.rating - a.rating);
  }
}

/** Antes do voto, os modelos não aparecem. */
function ocultar(d: Duelo) {
  return {
    ...d,
    respostas: d.respostas.map((r, i) => ({
      rotulo: i === 0 ? "A" : "B",
      texto: r.texto,
      modelo: d.voto ? r.modelo : null,
    })),
  };
}

function resumir(resultados: ResultadoCaso[], casos: number): Experimento["resumo"] {
  const notas = resultados.map((r) => r.notaAutomatica).filter((n): n is number => n !== null);
  const juiz = resultados.map((r) => r.juiz?.nota).filter((n): n is number => n !== undefined);
  const ok = resultados.filter((r) => !r.erro);
  return {
    casos,
    aprovados: resultados.filter((r) => !r.erro && (r.notaAutomatica === null || r.notaAutomatica === 1)).length,
    notaMedia: notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null,
    notaJuiz: juiz.length ? juiz.reduce((t, n) => t + n, 0) / juiz.length : null,
    custoCentavos: resultados.reduce((t, r) => t + r.custoCentavos, 0),
    msMedio: ok.length ? Math.round(ok.reduce((t, r) => t + r.ms, 0) / ok.length) : null,
  };
}
