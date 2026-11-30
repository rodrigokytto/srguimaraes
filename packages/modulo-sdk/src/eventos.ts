function randomUUID(): string {
  // Identificador de evento só com gerador criptográfico: Math.random é previsível e permitiria colisão forjada.
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  if (!c?.getRandomValues) throw new Error("Gerador criptográfico indisponível para criar o id do evento.");
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function isDeepStrictEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Proveniência mínima de um evento externo ou de uma projeção interna.
 * Dados pessoais, tokens e payloads brutos não devem ser colocados aqui.
 */
export interface ProvenienciaEvento {
  sistema: string;
  registroId: string;
  versao?: string;
}

/** Evento de domínio trocado entre módulos. Módulos nunca leem tabelas uns dos outros. */
export interface EventoDominio<T = unknown> {
  id: string;
  eventId: string;
  tipo: string;
  eventType: string;
  versao: number;
  tenantId: string;
  aggregateId?: string;
  correlationId?: string;
  causationId?: string;
  proveniencia?: ProvenienciaEvento;
  dados: T;
  ocorridoEm: string;
}

export interface OpcoesEvento {
  id?: string;
  versao?: number;
  aggregateId?: string;
  correlationId?: string;
  causationId?: string;
  proveniencia?: ProvenienciaEvento;
  ocorridoEm?: string;
}

export type TratadorEvento<T = unknown> = (evento: EventoDominio<T>) => Promise<void> | void;

export interface BarramentoEventos {
  publicar<T>(tipo: string, tenantId: string, dados: T, opcoes?: OpcoesEvento): Promise<EventoDominio<T>>;
  assinar<T>(tipo: string, tratador: TratadorEvento<T>, consumidorId?: string): void;
}

export function novoEvento<T>(tipo: string, tenantId: string, dados: T, opcoes: OpcoesEvento = {}): EventoDominio<T> {
  const eventId = opcoes.id ?? randomUUID();
  return {
    id: eventId,
    eventId,
    tipo,
    eventType: tipo,
    versao: opcoes.versao ?? 1,
    tenantId,
    ...(opcoes.aggregateId ? { aggregateId: opcoes.aggregateId } : {}),
    ...(opcoes.correlationId ? { correlationId: opcoes.correlationId } : {}),
    ...(opcoes.causationId ? { causationId: opcoes.causationId } : {}),
    ...(opcoes.proveniencia ? { proveniencia: opcoes.proveniencia } : {}),
    dados,
    ocorridoEm: opcoes.ocorridoEm ?? new Date().toISOString(),
  };
}

/** Registro durável do evento antes e depois da entrega aos consumidores. */
export interface RegistroOutbox<T = unknown> {
  evento: EventoDominio<T>;
  estado: "pendente" | "processando" | "entregue" | "falhou";
  tentativas: number;
  erro: string | null;
  criadoEm: string;
  atualizadoEm: string;
  /** Identifica o dono da reserva; impede um executor antigo de sobrescrever o resultado do novo. */
  reservaId?: string;
  consumidores?: string[];
  consumidoresConfirmados?: string[];
}

export interface TransacaoDiarioEventos {
  obter<V>(tipo: string, id: string): Promise<V | null>;
  listar<V>(tipo: string, empresaId?: string): Promise<V[]>;
  salvar<V>(tipo: string, id: string, empresaId: string | null, valor: V): Promise<void>;
}

export interface DiarioEventos {
  transacao<T>(tenantId: string, executar: (tx: TransacaoDiarioEventos) => Promise<T>): Promise<T>;
}

/** Barramento em memória — para testes e desenvolvimento local. */
export class BarramentoMemoria implements BarramentoEventos {
  private readonly tratadores = new Map<string, TratadorEvento[]>();
  readonly historico: EventoDominio[] = [];

  async publicar<T>(tipo: string, tenantId: string, dados: T, opcoes?: OpcoesEvento): Promise<EventoDominio<T>> {
    const evento = novoEvento(tipo, tenantId, dados, opcoes);
    const anterior = this.historico.find((item) => item.id === evento.id);
    if (anterior) {
      if (
        anterior.tipo !== evento.tipo ||
        anterior.tenantId !== evento.tenantId ||
        JSON.stringify(anterior.dados) !== JSON.stringify(evento.dados)
      )
        throw new Error("Id de evento já usado com outro conteúdo.");
      return anterior as EventoDominio<T>;
    }
    this.historico.push(evento);
    await this.entregar(evento);
    return evento;
  }

  assinar<T>(tipo: string, tratador: TratadorEvento<T>): void {
    const lista = this.tratadores.get(tipo) ?? [];
    lista.push(tratador as TratadorEvento);
    this.tratadores.set(tipo, lista);
  }

  async entregar(evento: EventoDominio): Promise<void> {
    for (const tratador of this.tratadores.get(evento.tipo) ?? []) await tratador(evento);
  }
}

/**
 * Barramento durável sobre qualquer repositório de registros.
 * A gravação no outbox acontece antes do consumidor; uma falha pode ser reprocessada sem
 * duplicar o evento lógico. A transação do repositório já fornece serialização por tenant.
 */
export class BarramentoOutbox implements BarramentoEventos {
  private readonly dispatcher = new BarramentoMemoria();
  private readonly diario: DiarioEventos;
  private readonly agora: () => Date;
  private readonly consumidores = new Map<string, Map<string, TratadorEvento>>();
  private disponivel(registro: RegistroOutbox): boolean {
    return (
      registro.estado === "pendente" ||
      registro.estado === "falhou" ||
      (registro.estado === "processando" && this.agora().getTime() - Date.parse(registro.atualizadoEm) >= 5 * 60_000)
    );
  }
  // Campos explícitos: o Node roda o código-fonte só removendo tipos (sem propriedades no construtor).
  constructor(diario: DiarioEventos, agora: () => Date = () => new Date()) {
    this.diario = diario;
    this.agora = agora;
  }

  get historico(): EventoDominio[] {
    return this.dispatcher.historico;
  }

  assinar<T>(tipo: string, tratador: TratadorEvento<T>, consumidorId?: string): void {
    const lista = this.consumidores.get(tipo) ?? new Map<string, TratadorEvento>();
    const id = consumidorId ?? `legado:${tipo}:${lista.size}`;
    if (lista.has(id)) throw new Error("Consumidor de evento duplicado.");
    lista.set(id, tratador as TratadorEvento);
    this.consumidores.set(tipo, lista);
  }

  private async entregarConfirmando(evento: EventoDominio, reservaId: string) {
    const registro = await this.diario.transacao(evento.tenantId, async (tx) => {
      const atual = await tx.obter<RegistroOutbox>("outbox", evento.id);
      if (!atual || atual.reservaId !== reservaId) throw new Error("Reserva de evento expirada.");
      atual.consumidores ??= [...(this.consumidores.get(evento.tipo)?.keys() ?? [])];
      atual.consumidoresConfirmados ??= [];
      await tx.salvar("outbox", evento.id, null, atual);
      return atual;
    });
    for (const id of registro.consumidores!) {
      if (registro.consumidoresConfirmados!.includes(id)) continue;
      const tratar = this.consumidores.get(evento.tipo)?.get(id);
      if (!tratar) throw new Error(`Consumidor indisponível: ${id}`);
      await tratar(evento);
      await this.atualizar(evento.tenantId, evento.id, reservaId, (r) => ({
        ...r,
        consumidoresConfirmados: [...new Set([...(r.consumidoresConfirmados ?? []), id])],
      }));
    }
  }

  async publicar<T>(tipo: string, tenantId: string, dados: T, opcoes?: OpcoesEvento): Promise<EventoDominio<T>> {
    const eventoNovo = novoEvento(tipo, tenantId, dados, opcoes);
    const em = this.agora().toISOString();
    const reservaId = randomUUID();
    const reservado = await this.diario.transacao(tenantId, async (tx) => {
      const anterior = await tx.obter<RegistroOutbox<T>>("outbox", eventoNovo.id);
      if (anterior) {
        if (!isDeepStrictEqual(anterior.evento.dados, eventoNovo.dados) || anterior.evento.tipo !== eventoNovo.tipo)
          throw new Error("Id de evento já usado com outro conteúdo.");
        if (!this.disponivel(anterior)) return { evento: anterior.evento, entregar: false };
        await tx.salvar("outbox", anterior.evento.id, null, {
          ...anterior,
          estado: "processando",
          reservaId,
          tentativas: anterior.tentativas + 1,
          atualizadoEm: em,
        } satisfies RegistroOutbox<T>);
        return { evento: anterior.evento, entregar: true };
      }
      await tx.salvar("outbox", eventoNovo.id, null, {
        evento: eventoNovo,
        consumidores: [...(this.consumidores.get(tipo)?.keys() ?? [])],
        consumidoresConfirmados: [],
        estado: "processando",
        reservaId,
        tentativas: 0,
        erro: null,
        criadoEm: em,
        atualizadoEm: em,
      } satisfies RegistroOutbox<T>);
      return { evento: eventoNovo, entregar: true };
    });
    const evento = reservado.evento;
    if (!reservado.entregar) return evento;
    try {
      await this.entregarConfirmando(evento, reservaId);
    } catch (erro) {
      await this.atualizar(tenantId, evento.id, reservaId, (registro) => ({
        ...registro,
        estado: "falhou",
        erro: erro instanceof Error ? erro.message.slice(0, 500) : "Falha desconhecida no consumidor.",
        atualizadoEm: this.agora().toISOString(),
      }));
      throw erro;
    }
    await this.atualizar(tenantId, evento.id, reservaId, (registro) => ({
      ...registro,
      estado: "entregue",
      erro: null,
      atualizadoEm: this.agora().toISOString(),
    }));
    return evento;
  }

  /** `filtro` restringe a seleção (ex.: só os eventos de uma empresa do tenant). */
  async pendentes(
    tenantId: string,
    limite = 100,
    tipos?: readonly string[],
    filtro?: (registro: RegistroOutbox) => boolean,
  ): Promise<RegistroOutbox[]> {
    const quantidade = Math.max(1, Math.min(500, Math.floor(limite)));
    return this.diario.transacao(tenantId, async (tx) =>
      (await tx.listar<RegistroOutbox>("outbox"))
        .filter((r) => this.disponivel(r) && (!tipos || tipos.includes(r.evento.tipo)) && (!filtro || filtro(r)))
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
        .slice(0, quantidade),
    );
  }

  async reprocessar(
    tenantId: string,
    limite = 50,
    tipos?: readonly string[],
    filtro?: (registro: RegistroOutbox) => boolean,
  ): Promise<{ selecionados: number; entregues: number; falhas: number }> {
    const itens = await this.pendentes(tenantId, limite, tipos, filtro);
    let entregues = 0;
    let falhas = 0;
    for (const item of itens) {
      const reservado = await this.diario.transacao(tenantId, async (tx) => {
        const atual = await tx.obter<RegistroOutbox>("outbox", item.evento.id);
        if (!atual || !this.disponivel(atual)) return null;
        const processamento: RegistroOutbox = {
          ...atual,
          estado: "processando",
          reservaId: randomUUID(),
          tentativas: atual.tentativas + 1,
          atualizadoEm: this.agora().toISOString(),
        };
        await tx.salvar("outbox", atual.evento.id, null, processamento);
        return processamento;
      });
      if (!reservado) continue;
      try {
        await this.entregarConfirmando(reservado.evento, reservado.reservaId!);
        await this.atualizar(tenantId, reservado.evento.id, reservado.reservaId!, (registro) => ({
          ...registro,
          estado: "entregue",
          erro: null,
          atualizadoEm: this.agora().toISOString(),
        }));
        entregues++;
      } catch (erro) {
        await this.atualizar(tenantId, reservado.evento.id, reservado.reservaId!, (registro) => ({
          ...registro,
          estado: "falhou",
          erro: erro instanceof Error ? erro.message.slice(0, 500) : "Falha desconhecida no consumidor.",
          atualizadoEm: this.agora().toISOString(),
        }));
        falhas++;
      }
    }
    return { selecionados: itens.length, entregues, falhas };
  }

  private async atualizar(
    tenantId: string,
    id: string,
    reservaId: string,
    transformar: (registro: RegistroOutbox) => RegistroOutbox,
  ): Promise<void> {
    await this.diario.transacao(tenantId, async (tx) => {
      const atual = await tx.obter<RegistroOutbox>("outbox", id);
      if (atual?.reservaId === reservaId) await tx.salvar("outbox", id, null, transformar(atual));
    });
  }
}
