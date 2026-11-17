import type { BarramentoEventos } from "./plataforma-compat.ts";

export const EVENTOS_CONSULTA360 = [
  "consulta360.consulta.realizada",
  "consulta360.grafo.atualizado",
  "consulta360.alerta.risco",
  "consulta360.dossie.exportado",
] as const;

export type TipoEventoConsulta360 = (typeof EVENTOS_CONSULTA360)[number];

export interface EventoConsultaRealizada {
  protocolo: string;
  documento: string;
  tipoPessoa: "PF" | "PJ";
  nome: string;
  scoreKytto: number;
  rating: string;
  consultadoEm: string;
  tenantId: string;
}

export interface EventoAlertaRisco {
  protocolo: string;
  documento: string;
  nome: string;
  motivoAlerta: string;
  criticidade: "BAIXO" | "MEDIO" | "ALTO" | "CRITICO";
  tenantId: string;
}

/**
 * Publicador oficial de eventos do módulo Consulta360
 */
export class PublicadorEventosConsulta360 {
  private eventos?: BarramentoEventos;
  constructor(eventos?: BarramentoEventos) {
    this.eventos = eventos;
  }

  async publicarConsultaRealizada(evento: EventoConsultaRealizada, tenantId = "casanova"): Promise<void> {
    if (!this.eventos) return;
    await this.eventos.publicar("consulta360.consulta.realizada", tenantId, evento);
  }

  async publicarAlertaRisco(evento: EventoAlertaRisco, tenantId = "casanova"): Promise<void> {
    if (!this.eventos) return;
    await this.eventos.publicar("consulta360.alerta.risco", tenantId, evento);
  }
}
