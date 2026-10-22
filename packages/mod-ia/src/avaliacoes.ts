/**
 * Avaliações: conjuntos de teste, experimentos (versão de instrução × modelo), avaliadores
 * automáticos, nota humana e arena com voto cego e ranking Elo (ideia do FastChat/Chatbot Arena).
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { AlvoModelo, CerebroIA, ResultadoAlvo } from "./cerebro.ts";
import { auditar, idOrdenado } from "./governanca.ts";
import type { InstrucoesVersionadas } from "./instrucoes.ts";
import { mascarar } from "./mascara.ts";

// ---------------------------------------------------------------- avaliadores

export type Avaliador =
  | { tipo: "exata"; esperado: string }
  | { tipo: "contem"; termos: string[] }
  | { tipo: "json_esquema"; esquema: Record<string, unknown> }
  | { tipo: "llm_juiz"; criterio: string };

export interface NotaAvaliador {
  tipo: Avaliador["tipo"];
  nota: number;
  motivo: string;
}

/** Juiz por adaptador: em produção chama um modelo; nos testes, uma função. Nota entre 0 e 1. */
export type JuizLLM = (entrada: {
  pergunta: string;
  resposta: string;
  criterio: string;
  tenantId?: string;
  tarefa?: string;
}) => Promise<{
  nota: number;
  justificativa: string;
}>;

const normalizar = (t: string) => t.trim().replace(/\s+/g, " ").toLowerCase();

/** Validação de um subconjunto do JSON Schema: type, required, properties, enum, items, minLength. */
export function validarEsquema(valor: unknown, esquema: Record<string, unknown>, caminho = "$"): string[] {
  const erros: string[] = [];
  const tipo = esquema.type as string | undefined;
  const tipoReal = Array.isArray(valor) ? "array" : valor === null ? "null" : typeof valor;
  if (tipo) {
    const ok = tipo === "integer" ? Number.isInteger(valor) : tipo === tipoReal;
    if (!ok) return [`${caminho}: esperado ${tipo}, veio ${tipoReal}`];
  }
  if (Array.isArray(esquema.enum) && !esquema.enum.includes(valor as never))
    erros.push(`${caminho}: valor fora da lista permitida`);
  if (typeof esquema.minLength === "number" && typeof valor === "string" && valor.length < esquema.minLength)
    erros.push(`${caminho}: texto curto demais`);
  if (tipoReal === "object" && valor) {
    const obj = valor as Record<string, unknown>;
    for (const r of (esquema.required as string[] | undefined) ?? [])
      if (!(r in obj)) erros.push(`${caminho}.${r}: obrigatório`);
    const props = (esquema.properties as Record<string, Record<string, unknown>> | undefined) ?? {};
    for (const [k, sub] of Object.entries(props))
      if (k in obj) erros.push(...validarEsquema(obj[k], sub, `${caminho}.${k}`));
  }
  if (tipoReal === "array" && esquema.items)
    for (const [i, v] of (valor as unknown[]).entries())
      erros.push(...validarEsquema(v, esquema.items as Record<string, unknown>, `${caminho}[${i}]`));
  return erros;
}

/** Tira a cerca ```json que os modelos costumam pôr em volta do JSON. */
export function extrairJson(texto: string): unknown {
  const m = /```(?:json)?\s*([\s\S]*?)```/.exec(texto);
  return JSON.parse((m ? m[1]! : texto).trim());
}

export async function avaliar(
  avaliador: Avaliador,
  pergunta: string,
  resposta: string,
  juiz?: JuizLLM,
  contexto: { tenantId?: string; tarefa?: string } = {},
): Promise<NotaAvaliador> {
  switch (avaliador.tipo) {
    case "exata": {
      const ok = normalizar(resposta) === normalizar(avaliador.esperado);
      return { tipo: "exata", nota: ok ? 1 : 0, motivo: ok ? "igual ao esperado" : "diferente do esperado" };
    }
    case "contem": {
      const faltando = avaliador.termos.filter((t) => !normalizar(resposta).includes(normalizar(t)));
      const nota = avaliador.termos.length ? (avaliador.termos.length - faltando.length) / avaliador.termos.length : 1;
      return {
        tipo: "contem",
        nota,
        motivo: faltando.length ? `faltou: ${faltando.join(", ")}` : "contém todos os termos",
      };
    }
    case "json_esquema": {
      let valor: unknown;
      try {
        valor = extrairJson(resposta);
      } catch {
        return { tipo: "json_esquema", nota: 0, motivo: "não é JSON válido" };
      }
      const erros = validarEsquema(valor, avaliador.esquema);
      return {
        tipo: "json_esquema",
        nota: erros.length ? 0 : 1,
        motivo: erros.length ? erros.slice(0, 3).join("; ") : "JSON válido pelo esquema",
      };
    }
    case "llm_juiz": {
      if (!juiz) return { tipo: "llm_juiz", nota: 0, motivo: "juiz não configurado" };
      const r = await juiz({ pergunta, resposta, criterio: avaliador.criterio, ...contexto });
      const nota = Math.min(1, Math.max(0, r.nota));
      return { tipo: "llm_juiz", nota, motivo: r.justificativa.slice(0, 300) };
    }
  }
}

/** Lê "NOTA: 0,8" (ou 8/10) da resposta do modelo juiz. */
export function lerNotaJuiz(texto: string): { nota: number; justificativa: string } {
  const m = /NOTA\s*[:=]\s*(\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?/i.exec(texto);
  if (!m) return { nota: 0, justificativa: "juiz não devolveu nota" };
  const valor = Number(m[1]!.replace(",", "."));
  const escala = m[2] ? Number(m[2]) : valor > 1 ? 10 : 1;
  return { nota: valor / escala, justificativa: texto.replace(m[0], "").trim() || "sem justificativa" };
}

export const INSTRUCAO_JUIZ =
  "Você avalia respostas de um assistente de uma empresa brasileira. Dê uma nota de 0 a 1 para o quanto a resposta atende ao critério. Responda na primeira linha 'NOTA: <número>' e depois uma justificativa curta em português.";

// ---------------------------------------------------------------- Elo

export const ELO_INICIAL = 1000;
export const ELO_K = 32;

export type Voto = "a" | "b" | "empate";

export function esperadoElo(ra: number, rb: number) {
  return 1 / (1 + 10 ** ((rb - ra) / 400));
}

/** Ranking Elo refeito em ordem cronológica a partir dos votos (determinístico). */
export function rankingElo(votos: Array<{ a: string; b: string; voto: Voto }>, k = ELO_K) {
  const notas = new Map<string, { elo: number; partidas: number; vitorias: number; empates: number }>();
  const de = (m: string) => {
    if (!notas.has(m)) notas.set(m, { elo: ELO_INICIAL, partidas: 0, vitorias: 0, empates: 0 });
    return notas.get(m)!;
  };
  for (const v of votos) {
    const a = de(v.a);
    const b = de(v.b);
    const ea = esperadoElo(a.elo, b.elo);
    const sa = v.voto === "a" ? 1 : v.voto === "b" ? 0 : 0.5;
    a.elo += k * (sa - ea);
    b.elo += k * (1 - sa - (1 - ea));
    a.partidas++;
    b.partidas++;
    if (v.voto === "a") a.vitorias++;
    else if (v.voto === "b") b.vitorias++;
    else {
      a.empates++;
      b.empates++;
    }
  }
  return [...notas.entries()]
    .map(([modelo, n]) => ({ modelo, ...n, elo: Math.round(n.elo * 100) / 100 }))
    .sort((x, y) => y.elo - x.elo);
}

// ---------------------------------------------------------------- persistência

export interface CasoTeste {
  id: string;
  entrada: string;
  avaliadores: Avaliador[];
  origem: "manual" | "playground";
}

export interface ConjuntoTeste {
  id: string;
  nome: string;
  tarefa: string;
  casos: CasoTeste[];
  criadoPor: string;
  criadoEm: string;
  exemplo?: boolean;
}

export interface ResultadoCaso {
  casoId: string;
  saidaMascarada: string;
  notas: NotaAvaliador[];
  notaMedia: number;
  notaHumana?: { nota: number; por: string; em: string; comentario?: string };
  tokens: number;
  custoCentavos: number;
  ms: number;
  bloqueado: boolean;
  erro?: string;
}

export interface Experimento {
  id: string;
  conjuntoId: string;
  tarefa: string;
  versaoInstrucaoId?: string;
  versaoNumero?: number;
  alvo: AlvoModelo;
  estado: "pendente" | "executando" | "concluido" | "falhou";
  pedidoPor: string;
  criadoEm: string;
  concluidoEm?: string;
  resultados: ResultadoCaso[];
  notaMedia?: number;
  custoCentavos?: number;
  erro?: string;
  exemplo?: boolean;
}

export interface Duelo {
  id: string;
  tarefa: string;
  entradaMascarada: string;
  /** Quem é A e quem é B fica escondido até o voto. */
  a: { alvo: AlvoModelo; saidaMascarada: string };
  b: { alvo: AlvoModelo; saidaMascarada: string };
  voto?: Voto;
  votadoPor?: string;
  criadoEm: string;
  votadoEm?: string;
  exemplo?: boolean;
}

const MAX_CASOS = 50;
const nomeAlvo = (a: AlvoModelo) => `${a.provedorId}/${a.modeloId}`;

export class Avaliacoes {
  private readonly repo: RepositorioRegistros;
  private readonly cerebro: CerebroIA;
  private readonly instrucoes: InstrucoesVersionadas;
  private readonly juiz?: JuizLLM;
  private readonly agora: () => number;
  private readonly sortear: () => number;

  constructor(deps: {
    repo: RepositorioRegistros;
    cerebro: CerebroIA;
    instrucoes: InstrucoesVersionadas;
    juiz?: JuizLLM;
    agora?: () => number;
    sortear?: () => number;
  }) {
    this.repo = deps.repo;
    this.cerebro = deps.cerebro;
    this.instrucoes = deps.instrucoes;
    this.juiz = deps.juiz;
    this.agora = deps.agora ?? Date.now;
    this.sortear = deps.sortear ?? Math.random;
  }

  private em() {
    return new Date(this.agora()).toISOString();
  }

  async conjuntos(tenantId: string) {
    return this.repo.transacao(tenantId, (tx) => tx.listar<ConjuntoTeste>("conjunto"));
  }

  async criarConjunto(tenantId: string, nome: string, tarefa: string, por: string, exemplo = false) {
    if (nome.trim().length < 3) throw new Error("Dê um nome ao conjunto.");
    const c: ConjuntoTeste = {
      id: randomUUID(),
      nome: nome.trim(),
      tarefa,
      casos: [],
      criadoPor: por,
      criadoEm: this.em(),
      ...(exemplo ? { exemplo: true } : {}),
    };
    await this.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("conjunto", c.id, null, c);
      await auditar(tx, por, "ia.avaliacao.conjunto.criado", c.id);
    });
    return c;
  }

  /** Caso novo; a entrada é gravada mascarada (sem CPF, telefone ou e-mail no conjunto de teste). */
  async adicionarCaso(
    tenantId: string,
    conjuntoId: string,
    caso: { entrada: string; avaliadores: Avaliador[]; origem?: CasoTeste["origem"] },
    por: string,
  ) {
    if (!caso.avaliadores.length) throw new Error("Escolha pelo menos um avaliador.");
    return this.repo.transacao(tenantId, async (tx) => {
      const c = await tx.obter<ConjuntoTeste>("conjunto", conjuntoId);
      if (!c) throw new Error("Conjunto não encontrado.");
      if (c.casos.length >= MAX_CASOS) throw new Error(`Um conjunto tem no máximo ${MAX_CASOS} casos.`);
      const novo: CasoTeste = {
        id: randomUUID(),
        entrada: mascarar(caso.entrada.trim()),
        avaliadores: caso.avaliadores,
        origem: caso.origem ?? "manual",
      };
      await tx.salvar("conjunto", c.id, null, { ...c, casos: [...c.casos, novo] });
      await auditar(tx, por, "ia.avaliacao.caso.criado", novo.id);
      return novo;
    });
  }

  async experimentos(tenantId: string) {
    return (await this.repo.transacao(tenantId, (tx) => tx.listar<Experimento>("experimento"))).sort((a, b) =>
      b.criadoEm.localeCompare(a.criadoEm),
    );
  }

  /** Cria o experimento pendente (a fila do mod-automacao ou o botão "Executar agora" processam). */
  async criarExperimento(
    tenantId: string,
    entrada: { conjuntoId: string; alvo: AlvoModelo; versaoInstrucaoId?: string },
    por: string,
  ) {
    const conjunto = await this.repo.transacao(tenantId, (tx) =>
      tx.obter<ConjuntoTeste>("conjunto", entrada.conjuntoId),
    );
    if (!conjunto) throw new Error("Conjunto não encontrado.");
    if (!conjunto.casos.length) throw new Error("O conjunto ainda não tem casos.");
    const versao = entrada.versaoInstrucaoId
      ? await this.instrucoes.obter(tenantId, entrada.versaoInstrucaoId)
      : undefined;
    if (versao && versao.tarefa !== conjunto.tarefa) throw new Error("A versão é de outra tarefa.");
    const e: Experimento = {
      id: idOrdenado(this.agora()),
      conjuntoId: conjunto.id,
      tarefa: conjunto.tarefa,
      ...(versao ? { versaoInstrucaoId: versao.id, versaoNumero: versao.numero } : {}),
      alvo: entrada.alvo,
      estado: "pendente",
      pedidoPor: por,
      criadoEm: this.em(),
      resultados: [],
    };
    await this.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("experimento", e.id, null, e);
      await auditar(tx, por, "ia.avaliacao.experimento.criado", e.id);
    });
    return e;
  }

  /** Executa um experimento pendente: cada caso no modelo escolhido, sem reserva e sem aprendizados. */
  async executarExperimento(tenantId: string, id: string): Promise<Experimento> {
    const e = await this.repo.transacao(tenantId, async (tx) => {
      const atual = await tx.obter<Experimento>("experimento", id);
      if (!atual) throw new Error("Experimento não encontrado.");
      if (atual.estado !== "pendente") throw new Error("Experimento já executado ou em execução.");
      const marcado = { ...atual, estado: "executando" as const };
      await tx.salvar("experimento", id, null, marcado);
      return marcado;
    });
    try {
      const conjunto = await this.repo.transacao(tenantId, (tx) => tx.obter<ConjuntoTeste>("conjunto", e.conjuntoId));
      if (!conjunto) throw new Error("Conjunto não encontrado.");
      const versao = e.versaoInstrucaoId ? await this.instrucoes.obter(tenantId, e.versaoInstrucaoId) : undefined;
      const resultados: ResultadoCaso[] = [];
      for (const caso of conjunto.casos) {
        const r: ResultadoAlvo = await this.cerebro.executarAlvo({
          tenantId,
          tarefa: e.tarefa,
          prompt: caso.entrada,
          alvo: e.alvo,
          origem: "avaliacao",
          ...(versao
            ? {
                instrucoes: versao.corpo,
                temperatura: versao.temperatura,
                maxTokens: versao.maxTokens,
                versaoInstrucaoId: versao.id,
              }
            : {}),
        });
        const notas = r.erro
          ? caso.avaliadores.map((a) => ({ tipo: a.tipo, nota: 0, motivo: "chamada falhou" }))
          : await Promise.all(
              caso.avaliadores.map((a) => avaliar(a, caso.entrada, r.texto, this.juiz, { tenantId, tarefa: e.tarefa })),
            );
        resultados.push({
          casoId: caso.id,
          saidaMascarada: mascarar(r.texto).slice(0, 4000),
          notas,
          notaMedia: notas.reduce((t, n) => t + n.nota, 0) / notas.length,
          tokens: r.tokensEntrada + r.tokensSaida,
          custoCentavos: r.custoExatoCentavos,
          ms: r.ms,
          bloqueado: r.bloqueado,
          ...(r.erro ? { erro: mascarar(r.erro).slice(0, 300) } : {}),
        });
      }
      const final: Experimento = {
        ...e,
        estado: "concluido",
        concluidoEm: this.em(),
        resultados,
        notaMedia: resultados.reduce((t, r) => t + r.notaMedia, 0) / resultados.length,
        custoCentavos: resultados.reduce((t, r) => t + r.custoCentavos, 0),
      };
      await this.repo.transacao(tenantId, (tx) => tx.salvar("experimento", id, null, final));
      return final;
    } catch (erro) {
      const falhou: Experimento = { ...e, estado: "falhou", erro: mascarar((erro as Error).message).slice(0, 300) };
      await this.repo.transacao(tenantId, (tx) => tx.salvar("experimento", id, null, falhou));
      return falhou;
    }
  }

  /** Processa até `limite` experimentos pendentes (usado pela fila do mod-automacao). */
  async processarPendentes(tenantId: string, limite = 2) {
    const pendentes = (await this.experimentos(tenantId))
      .filter((e) => e.estado === "pendente")
      .reverse()
      .slice(0, limite);
    const feitos: Array<{ id: string; estado: Experimento["estado"]; notaMedia?: number }> = [];
    for (const p of pendentes) {
      const r = await this.executarExperimento(tenantId, p.id);
      feitos.push({ id: r.id, estado: r.estado, ...(r.notaMedia !== undefined ? { notaMedia: r.notaMedia } : {}) });
    }
    return { processados: feitos.length, experimentos: feitos };
  }

  async notaHumana(
    tenantId: string,
    experimentoId: string,
    casoId: string,
    nota: number,
    por: string,
    comentario?: string,
  ) {
    if (nota < 0 || nota > 1) throw new Error("A nota vai de 0 a 1.");
    return this.repo.transacao(tenantId, async (tx) => {
      const e = await tx.obter<Experimento>("experimento", experimentoId);
      if (!e) throw new Error("Experimento não encontrado.");
      const resultados = e.resultados.map((r) =>
        r.casoId === casoId
          ? {
              ...r,
              notaHumana: { nota, por, em: this.em(), ...(comentario ? { comentario: mascarar(comentario) } : {}) },
            }
          : r,
      );
      if (!resultados.some((r) => r.casoId === casoId)) throw new Error("Caso não encontrado no experimento.");
      const novo = { ...e, resultados };
      await tx.salvar("experimento", e.id, null, novo);
      await auditar(tx, por, "ia.avaliacao.nota_humana", `${experimentoId}/${casoId}`);
      return novo;
    });
  }

  // ------------------------------------------------------------ arena

  /** Gera duas respostas para o mesmo pedido e sorteia quem aparece como A e B. */
  async criarDuelo(tenantId: string, entrada: { tarefa: string; prompt: string; alvos: [AlvoModelo, AlvoModelo] }) {
    if (nomeAlvo(entrada.alvos[0]) === nomeAlvo(entrada.alvos[1])) throw new Error("Escolha dois modelos diferentes.");
    const [x, y] = this.sortear() < 0.5 ? entrada.alvos : [entrada.alvos[1], entrada.alvos[0]];
    const [rx, ry] = [
      await this.cerebro.executarAlvo({
        tenantId,
        tarefa: entrada.tarefa,
        prompt: entrada.prompt,
        alvo: x,
        origem: "avaliacao",
      }),
      await this.cerebro.executarAlvo({
        tenantId,
        tarefa: entrada.tarefa,
        prompt: entrada.prompt,
        alvo: y,
        origem: "avaliacao",
      }),
    ];
    const d: Duelo = {
      id: idOrdenado(this.agora()),
      tarefa: entrada.tarefa,
      entradaMascarada: mascarar(entrada.prompt),
      a: { alvo: x, saidaMascarada: mascarar(rx.erro ? `(falhou: ${rx.erro})` : rx.texto) },
      b: { alvo: y, saidaMascarada: mascarar(ry.erro ? `(falhou: ${ry.erro})` : ry.texto) },
      criadoEm: this.em(),
    };
    await this.repo.transacao(tenantId, (tx) => tx.salvar("duelo", d.id, null, d));
    return this.cego(d);
  }

  /** Visão do duelo antes do voto: sem o nome dos modelos. */
  cego(d: Duelo) {
    return {
      id: d.id,
      tarefa: d.tarefa,
      entrada: d.entradaMascarada,
      respostaA: d.a.saidaMascarada,
      respostaB: d.b.saidaMascarada,
      ...(d.voto ? { voto: d.voto, modeloA: nomeAlvo(d.a.alvo), modeloB: nomeAlvo(d.b.alvo) } : {}),
    };
  }

  async votar(tenantId: string, dueloId: string, voto: Voto, por: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const d = await tx.obter<Duelo>("duelo", dueloId);
      if (!d) throw new Error("Duelo não encontrado.");
      if (d.voto) throw new Error("Este duelo já foi votado.");
      const novo = { ...d, voto, votadoPor: por, votadoEm: this.em() };
      await tx.salvar("duelo", d.id, null, novo);
      await auditar(tx, por, "ia.arena.voto", d.id);
      return this.cego(novo);
    });
  }

  async ranking(tenantId: string, tarefa?: string) {
    const duelos = (await this.repo.transacao(tenantId, (tx) => tx.listar<Duelo>("duelo")))
      .filter((d) => d.voto && (!tarefa || d.tarefa === tarefa))
      .sort((a, b) => (a.votadoEm ?? "").localeCompare(b.votadoEm ?? ""));
    return {
      votos: duelos.length,
      ranking: rankingElo(duelos.map((d) => ({ a: nomeAlvo(d.a.alvo), b: nomeAlvo(d.b.alvo), voto: d.voto! }))),
      pendentes: (await this.repo.transacao(tenantId, (tx) => tx.listar<Duelo>("duelo")))
        .filter((d) => !d.voto)
        .map((d) => this.cego(d)),
    };
  }
}
