/**
 * Rede de agentes do grupo.
 *
 * Um coordenador recebe cada pedido, escolhe o especialista e acompanha o resultado.
 * - Topologia hierárquica: toda passagem de trabalho volta ao coordenador (padrão, mais auditável).
 * - Topologia malha: especialistas ligados entre si passam trabalho direto (mais rápido).
 * O roteador aprende: entre os agentes capazes de uma intenção, prefere o que mais acerta.
 * Cada passo vira um evento de rastro, que alimenta a tela "Rede neural" e a auditoria.
 * (Conceitos inspirados no Ruflo, MIT — coordenador, malha e roteamento que aprende.)
 */

export type Topologia = "hierarquica" | "malha";

export interface Agente {
  id: string;
  nome: string;
  /** Intenções que o agente sabe atender (ex.: "simular_financiamento"). */
  capacidades: string[];
}

export type TipoEvento = "recebido" | "encaminhado" | "executado" | "delegado" | "concluido" | "falhou" | "aprovacao";

export interface EventoRastro {
  pedidoId: string;
  tipo: TipoEvento;
  de: string;
  para: string;
  intencao: string;
  em: number;
  detalhe?: string;
}

export interface ResultadoAgente {
  ok: boolean;
  saida?: unknown;
  /** O agente precisa que outra intenção seja atendida antes de concluir (ex.: atendimento pede simulação). */
  precisaDe?: { intencao: string; entrada: unknown };
  /** O resultado só vale depois de aprovação humana. */
  exigeAprovacao?: boolean;
  erro?: string;
}

export type Executor = (agente: Agente, intencao: string, entrada: unknown) => Promise<ResultadoAgente>;

export const COORDENADOR = "coordenador";

export class RedeAgentes {
  private readonly agentes: Agente[];
  private readonly conexoes = new Set<string>();
  private readonly placar = new Map<string, { sucessos: number; tentativas: number }>();
  private readonly ouvintes: Array<(e: EventoRastro) => void> = [];
  private seq = 0;
  topologia: Topologia;
  private readonly agora: () => number;

  constructor(agentes: Agente[], opcoes: { topologia?: Topologia; conexoesMalha?: Array<[string, string]>; agora?: () => number } = {}) {
    const ids = new Set<string>();
    for (const a of agentes) {
      if (a.id === COORDENADOR) throw new Error(`"${COORDENADOR}" é reservado.`);
      if (ids.has(a.id)) throw new Error(`Agente duplicado: ${a.id}`);
      ids.add(a.id);
    }
    this.agentes = agentes;
    this.topologia = opcoes.topologia ?? "hierarquica";
    this.agora = opcoes.agora ?? (() => Date.now());
    for (const [a, b] of opcoes.conexoesMalha ?? []) {
      if (!ids.has(a) || !ids.has(b)) throw new Error(`Conexão com agente desconhecido: ${a}–${b}`);
      this.conexoes.add(`${a}|${b}`);
      this.conexoes.add(`${b}|${a}`);
    }
  }

  ouvir(fn: (e: EventoRastro) => void): () => void {
    this.ouvintes.push(fn);
    return () => {
      const i = this.ouvintes.indexOf(fn);
      if (i >= 0) this.ouvintes.splice(i, 1);
    };
  }

  private emitir(e: Omit<EventoRastro, "em">): void {
    const evento = { ...e, em: this.agora() };
    for (const fn of this.ouvintes) fn(evento);
  }

  /** Chance estimada de acerto (Laplace): começa em 50% e se ajusta com o uso. */
  taxaAcerto(intencao: string, agenteId: string): number {
    const p = this.placar.get(`${intencao}|${agenteId}`) ?? { sucessos: 0, tentativas: 0 };
    return (p.sucessos + 1) / (p.tentativas + 2);
  }

  registrarResultado(intencao: string, agenteId: string, sucesso: boolean): void {
    const chave = `${intencao}|${agenteId}`;
    const p = this.placar.get(chave) ?? { sucessos: 0, tentativas: 0 };
    this.placar.set(chave, { sucessos: p.sucessos + (sucesso ? 1 : 0), tentativas: p.tentativas + 1 });
  }

  /** Entre os agentes capazes da intenção, escolhe o de maior taxa de acerto (empate: ordem de cadastro). */
  escolher(intencao: string): Agente {
    const capazes = this.agentes.filter((a) => a.capacidades.includes(intencao));
    if (capazes.length === 0) throw new Error(`Nenhum agente atende a intenção "${intencao}".`);
    return capazes.reduce((melhor, a) => (this.taxaAcerto(intencao, a.id) > this.taxaAcerto(intencao, melhor.id) ? a : melhor));
  }

  conectados(a: string, b: string): boolean {
    return this.conexoes.has(`${a}|${b}`);
  }

  async executar(intencao: string, entrada: unknown, executor: Executor, limitePassos = 6): Promise<{ pedidoId: string; resultado: ResultadoAgente; caminho: string[] }> {
    const pedidoId = `ped_${++this.seq}`;
    const caminho: string[] = [COORDENADOR];
    this.emitir({ pedidoId, tipo: "recebido", de: "entrada", para: COORDENADOR, intencao });

    const rodar = async (origem: string, intencaoAtual: string, entradaAtual: unknown, passo: number): Promise<ResultadoAgente> => {
      if (passo > limitePassos) return { ok: false, erro: "limite de passos atingido" };
      const agente = this.escolher(intencaoAtual);
      const direto = origem !== COORDENADOR && this.topologia === "malha" && this.conectados(origem, agente.id);
      if (origem !== COORDENADOR && !direto) {
        // Hierárquica (ou agentes sem ligação): o trabalho volta ao coordenador antes de seguir.
        this.emitir({ pedidoId, tipo: "delegado", de: origem, para: COORDENADOR, intencao: intencaoAtual });
        caminho.push(COORDENADOR);
      }
      const de = direto ? origem : COORDENADOR;
      this.emitir({ pedidoId, tipo: direto ? "delegado" : "encaminhado", de, para: agente.id, intencao: intencaoAtual });
      caminho.push(agente.id);

      let r: ResultadoAgente;
      try {
        r = await executor(agente, intencaoAtual, entradaAtual);
      } catch (e) {
        r = { ok: false, erro: e instanceof Error ? e.message : String(e) };
      }

      if (r.ok && r.precisaDe) {
        const sub = await rodar(agente.id, r.precisaDe.intencao, r.precisaDe.entrada, passo + 1);
        if (!sub.ok) {
          this.registrarResultado(intencaoAtual, agente.id, false);
          return { ok: false, erro: `dependência "${r.precisaDe.intencao}" falhou: ${sub.erro ?? ""}` };
        }
        r = { ...r, precisaDe: undefined, saida: { propria: r.saida, dependencia: sub.saida }, exigeAprovacao: r.exigeAprovacao || sub.exigeAprovacao };
      }

      this.registrarResultado(intencaoAtual, agente.id, r.ok);
      this.emitir({ pedidoId, tipo: r.ok ? "executado" : "falhou", de: agente.id, para: agente.id, intencao: intencaoAtual, detalhe: r.erro });
      return r;
    };

    const resultado = await rodar(COORDENADOR, intencao, entrada, 1);
    if (resultado.ok && resultado.exigeAprovacao) {
      this.emitir({ pedidoId, tipo: "aprovacao", de: COORDENADOR, para: "aprovacao_humana", intencao });
    }
    this.emitir({ pedidoId, tipo: resultado.ok ? "concluido" : "falhou", de: COORDENADOR, para: "saida", intencao, detalhe: resultado.erro });
    return { pedidoId, resultado, caminho };
  }
}
