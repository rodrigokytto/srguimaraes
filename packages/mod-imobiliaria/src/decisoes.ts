import type { Lead } from "./tipos.ts";

const HORA = 3_600_000;
export interface PrioridadePedido {
  pedidoId: string;
  protocolo: string;
  regra: string;
  urgencia: "alta" | "normal";
  motivo: string;
  evidencia: string;
  responsavelId: string | null;
  acao: string;
}

/** Regras operacionais explícitas. Não estima propensão nem comprova contato. */
export function priorizarPedidos(leads: Lead[], escopo: { tenantId: string; empresaId: string; agora: Date }) {
  const relogio = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Cuiaba",
    dateStyle: "short",
    timeStyle: "short",
  });
  const dia = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short" });
  const candidatos: { item: PrioridadePedido; ordem: number; instante: number }[] = [];
  for (const l of leads) {
    if (
      l.tenantId !== escopo.tenantId ||
      l.empresaId !== escopo.empresaId ||
      l.status === "ganho" ||
      l.status === "perdido"
    )
      continue;
    const idade = (data: Date) => {
      const horas = (escopo.agora.getTime() - data.getTime()) / HORA;
      return Number.isFinite(horas) && horas >= 0 ? Math.floor(horas) : null;
    };
    const criacao = idade(l.criadoEm);
    const atualizacao = idade(l.atualizadoEm);
    let regra: string;
    let motivo: string;
    let evidencia: string;
    let acao: string;
    let ordem: number;
    let alta = false;
    const tarefa = l.proximaAcao && !l.proximaAcao.concluidaEm ? l.proximaAcao : null;
    const prazo = tarefa ? new Date(tarefa.prazo) : null;
    if (tarefa && prazo && Number.isFinite(prazo.getTime()) && prazo <= escopo.agora) {
      regra = "acao_vencida";
      motivo = "Próxima ação com prazo vencido";
      evidencia = `Prazo definido pela equipe: ${relogio.format(prazo)} (Cuiabá). A conclusão ainda não foi registrada.`;
      acao = "Revisar próxima ação";
      ordem = -1;
      alta = true;
    } else if (l.status === "novo") {
      alta = criacao !== null && criacao >= 2;
      regra = alta ? "primeira_resposta_atrasada" : "primeira_resposta";
      motivo = alta ? "Pedido novo além do prazo de primeira resposta" : "Primeiro atendimento pendente";
      evidencia =
        criacao === null
          ? "Data de criação inconsistente; confira o cadastro."
          : `Pedido novo há ${criacao} horas; referência operacional: 2 horas corridas.`;
      acao = "Atender pedido";
      ordem = alta ? 0 : 3;
    } else if (tarefa && prazo && Number.isFinite(prazo.getTime()) && dia.format(prazo) === dia.format(escopo.agora)) {
      regra = "acao_hoje";
      motivo = "Próxima ação vence hoje";
      evidencia = `Prazo definido pela equipe: ${relogio.format(prazo)} (Cuiabá).`;
      acao = "Ver próxima ação";
      ordem = 2;
    } else if (l.status === "proposta" && atualizacao !== null && atualizacao >= 48) {
      regra = "proposta_parada";
      motivo = "Proposta sem atualização no registro";
      evidencia = `Registro sem atualização há ${atualizacao} horas; referência operacional: 48 horas corridas.`;
      acao = "Revisar proposta";
      ordem = 1;
      alta = true;
    } else if (l.tipo === "visita" && l.visita && l.status === "em_atendimento") {
      regra = "confirmar_visita";
      motivo = "Preferência de visita ainda sem confirmação no pedido";
      evidencia = `Cliente indicou ${l.visita.data} (${l.visita.periodo}); o pedido está em atendimento.`;
      acao = "Confirmar visita";
      ordem = 2;
    } else if (atualizacao !== null && atualizacao >= 48) {
      regra = "revisar_acompanhamento";
      motivo = "Conferir andamento do registro";
      evidencia = `Sem atualização há ${atualizacao} horas. Isso não comprova ausência de conversa com o cliente.`;
      acao = "Revisar atendimento";
      ordem = 4;
    } else if (!l.responsavelId) {
      regra = "atribuir_responsavel";
      motivo = "Pedido aberto sem responsável cadastrado";
      evidencia = "O campo responsável deste pedido está vazio.";
      acao = "Definir responsável";
      ordem = 5;
    } else continue;
    candidatos.push({
      item: {
        pedidoId: l.id,
        protocolo: l.protocolo,
        regra,
        urgencia: alta ? "alta" : "normal",
        motivo,
        evidencia,
        responsavelId: l.responsavelId,
        acao,
      },
      ordem,
      instante: Number.isFinite(l.criadoEm.getTime()) ? l.criadoEm.getTime() : escopo.agora.getTime(),
    });
  }
  candidatos.sort(
    (a, b) => a.ordem - b.ordem || a.instante - b.instante || a.item.pedidoId.localeCompare(b.item.pedidoId),
  );
  return { calculadoEm: escopo.agora, total: candidatos.length, itens: candidatos.slice(0, 50).map((x) => x.item) };
}
