import type { AgendamentoVisita, Lead } from "./tipos.ts";

export function responsavelVisita(lead: Lead) {
  return lead.visita?.agendamento?.responsavelId ?? lead.responsavelId;
}

export function protegerAgenda(lead: Lead, usuarioId: string | null, equipe: boolean): Lead {
  if (equipe) return lead;
  return {
    ...lead,
    visita: usuarioId && responsavelVisita(lead) === usuarioId ? lead.visita : null,
    proximaAcao: usuarioId && lead.responsavelId === usuarioId ? lead.proximaAcao : null,
  };
}

export function conflitoDeAgenda(pedidos: Lead[], alvo: Lead, agenda: AgendamentoVisita) {
  return pedidos.some(
    (p) =>
      p.id !== alvo.id &&
      p.tenantId === alvo.tenantId &&
      p.empresaId === alvo.empresaId &&
      !["ganho", "perdido"].includes(p.status) &&
      p.visita?.agendamento?.responsavelId === agenda.responsavelId &&
      Date.parse(p.visita.agendamento.inicio) < Date.parse(agenda.fim) &&
      Date.parse(p.visita.agendamento.fim) > Date.parse(agenda.inicio),
  );
}
export function visitaAgendada(agenda: AgendamentoVisita): NonNullable<Lead["visita"]> {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(agenda.inicio));
  const parte = (k: string) => partes.find((p) => p.type === k)?.value;
  const hora = Number(parte("hour"));
  return {
    data: `${parte("year")}-${parte("month")}-${parte("day")}`,
    periodo: hora < 12 ? "manha" : hora < 18 ? "tarde" : "noite",
    agendamento: agenda,
  };
}
