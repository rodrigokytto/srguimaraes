/**
 * Método do caminho crítico (CPM) em TypeScript puro, com dependências término-início (FS).
 * A ideia vem do `networkx` (ordenação topológica + passagens de ida e volta), sem copiar código.
 * Unidade: dias corridos. Uma tarefa com duração d e início cedo IC ocupa os dias IC … IC+d-1.
 */

export interface TarefaCpm {
  id: string;
  nome?: string;
  duracao: number;
  predecessoras: string[];
}

export interface ResultadoTarefaCpm {
  id: string;
  /** Início cedo (dia, a partir de 0). */
  ic: number;
  /** Término cedo (dia seguinte ao último dia de trabalho). */
  tc: number;
  /** Início tarde. */
  it: number;
  /** Término tarde. */
  tt: number;
  folgaTotal: number;
  folgaLivre: number;
  critica: boolean;
}

export interface ResultadoCpm {
  duracao: number;
  tarefas: Map<string, ResultadoTarefaCpm>;
  /** Ordem topológica (predecessoras antes). */
  ordem: string[];
  /** Tarefas críticas em ordem de início. */
  caminhoCritico: string[];
}

export class ErroCronograma extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroCronograma";
  }
}

/** Procura um ciclo para mostrar à pessoa qual dependência fecha o círculo. */
function acharCiclo(tarefas: TarefaCpm[], restantes: Set<string>): string[] {
  const porId = new Map(tarefas.map((t) => [t.id, t]));
  const estado = new Map<string, 1 | 2>();
  const pilha: string[] = [];
  const visitar = (id: string): string[] | null => {
    estado.set(id, 1);
    pilha.push(id);
    for (const p of porId.get(id)?.predecessoras ?? []) {
      if (!restantes.has(p)) continue;
      if (estado.get(p) === 1) return [...pilha.slice(pilha.indexOf(p)), p];
      if (!estado.has(p)) {
        const c = visitar(p);
        if (c) return c;
      }
    }
    pilha.pop();
    estado.set(id, 2);
    return null;
  };
  for (const id of restantes) {
    if (estado.has(id)) continue;
    const c = visitar(id);
    if (c) return c.reverse();
  }
  return [...restantes];
}

export function calcularCpm(tarefas: TarefaCpm[]): ResultadoCpm {
  const porId = new Map<string, TarefaCpm>();
  for (const t of tarefas) {
    if (porId.has(t.id)) throw new ErroCronograma(`Tarefa repetida: ${t.nome ?? t.id}.`);
    if (!Number.isInteger(t.duracao) || t.duracao < 0)
      throw new ErroCronograma(`Duração inválida em ${t.nome ?? t.id}: use dias inteiros, zero ou mais.`);
    porId.set(t.id, t);
  }
  const nome = (id: string) => porId.get(id)?.nome ?? id;
  const sucessoras = new Map<string, string[]>(tarefas.map((t) => [t.id, []]));
  const grau = new Map<string, number>();
  for (const t of tarefas) {
    const unicas = new Set(t.predecessoras);
    if (unicas.size !== t.predecessoras.length) throw new ErroCronograma(`Predecessora repetida em ${nome(t.id)}.`);
    for (const p of unicas) {
      if (p === t.id) throw new ErroCronograma(`${nome(t.id)} não pode depender de si mesma.`);
      if (!porId.has(p)) throw new ErroCronograma(`Predecessora inexistente em ${nome(t.id)}.`);
      sucessoras.get(p)?.push(t.id);
    }
    grau.set(t.id, unicas.size);
  }
  // Kahn: a ordem respeita a sequência de cadastro quando não há dependência entre as tarefas.
  const fila = tarefas.filter((t) => grau.get(t.id) === 0).map((t) => t.id);
  const ordem: string[] = [];
  while (fila.length) {
    const id = fila.shift() as string;
    ordem.push(id);
    for (const s of sucessoras.get(id) ?? []) {
      const g = (grau.get(s) ?? 0) - 1;
      grau.set(s, g);
      if (g === 0) fila.push(s);
    }
  }
  if (ordem.length !== tarefas.length) {
    const restantes = new Set(tarefas.map((t) => t.id).filter((id) => !ordem.includes(id)));
    const ciclo = acharCiclo(tarefas, restantes);
    throw new ErroCronograma(`Dependência circular: ${ciclo.map(nome).join(" → ")}.`);
  }

  const ic = new Map<string, number>();
  const tc = new Map<string, number>();
  for (const id of ordem) {
    const t = porId.get(id) as TarefaCpm;
    const inicio = Math.max(0, ...t.predecessoras.map((p) => tc.get(p) ?? 0));
    ic.set(id, inicio);
    tc.set(id, inicio + t.duracao);
  }
  const duracao = Math.max(0, ...tc.values());
  const it = new Map<string, number>();
  const tt = new Map<string, number>();
  for (const id of [...ordem].reverse()) {
    const t = porId.get(id) as TarefaCpm;
    const suc = sucessoras.get(id) ?? [];
    const fim = suc.length ? Math.min(...suc.map((s) => it.get(s) ?? duracao)) : duracao;
    tt.set(id, fim);
    it.set(id, fim - t.duracao);
  }
  const resultado = new Map<string, ResultadoTarefaCpm>();
  for (const id of ordem) {
    const suc = sucessoras.get(id) ?? [];
    const cedo = ic.get(id) ?? 0;
    const fimCedo = tc.get(id) ?? 0;
    const folgaTotal = (it.get(id) ?? 0) - cedo;
    const folgaLivre = (suc.length ? Math.min(...suc.map((s) => ic.get(s) ?? 0)) : duracao) - fimCedo;
    resultado.set(id, {
      id,
      ic: cedo,
      tc: fimCedo,
      it: it.get(id) ?? 0,
      tt: tt.get(id) ?? 0,
      folgaTotal,
      folgaLivre,
      critica: folgaTotal === 0,
    });
  }
  const caminhoCritico = ordem
    .filter((id) => resultado.get(id)?.critica)
    .sort((a, b) => (resultado.get(a)?.ic ?? 0) - (resultado.get(b)?.ic ?? 0));
  return { duracao, tarefas: resultado, ordem, caminhoCritico };
}
