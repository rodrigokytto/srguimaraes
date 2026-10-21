import { randomUUID } from "node:crypto";

/** Evento de domínio trocado entre módulos. Módulos nunca leem tabelas uns dos outros. */
export interface EventoDominio<T = unknown> {
  id: string;
  tipo: string;
  tenantId: string;
  dados: T;
  ocorridoEm: string;
}

export type TratadorEvento<T = unknown> = (evento: EventoDominio<T>) => Promise<void> | void;

/** Contrato do barramento. Em produção a implementação usa NATS JetStream; aqui fica a versão em memória. */
export interface BarramentoEventos {
  publicar<T>(tipo: string, tenantId: string, dados: T): Promise<EventoDominio<T>>;
  assinar<T>(tipo: string, tratador: TratadorEvento<T>): void;
}

export function novoEvento<T>(tipo: string, tenantId: string, dados: T): EventoDominio<T> {
  return { id: randomUUID(), tipo, tenantId, dados, ocorridoEm: new Date().toISOString() };
}

/** Barramento em memória — para testes e desenvolvimento local. */
export class BarramentoMemoria implements BarramentoEventos {
  private readonly tratadores = new Map<string, TratadorEvento[]>();
  readonly historico: EventoDominio[] = [];

  async publicar<T>(tipo: string, tenantId: string, dados: T): Promise<EventoDominio<T>> {
    const evento = novoEvento(tipo, tenantId, dados);
    this.historico.push(evento);
    for (const tratador of this.tratadores.get(tipo) ?? []) {
      await tratador(evento);
    }
    return evento;
  }

  assinar<T>(tipo: string, tratador: TratadorEvento<T>): void {
    const lista = this.tratadores.get(tipo) ?? [];
    lista.push(tratador as TratadorEvento);
    this.tratadores.set(tipo, lista);
  }
}
