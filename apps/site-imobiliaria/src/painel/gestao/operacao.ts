import type { Pedido } from "../../lib/api";

export const ETAPAS = [
  { chave: "novo", nome: "Novos pedidos", dica: "Faça o primeiro atendimento" },
  { chave: "em_atendimento", nome: "Em atendimento", dica: "Entenda o que o cliente procura" },
  { chave: "visita_agendada", nome: "Visita agendada", dica: "Confirme os detalhes da visita" },
  { chave: "proposta", nome: "Em proposta", dica: "Acompanhe a negociação" },
  { chave: "ganho", nome: "Negócio fechado", dica: "Conclua a documentação" },
  { chave: "perdido", nome: "Encerrados", dica: "Consulte o histórico" },
] as const;
export const TIPOS_PEDIDO: Record<string, string> = {
  visita: "Visita",
  proposta: "Proposta",
  interesse: "Dúvida",
  encomenda: "Encomenda",
  anunciar: "Anunciar imóvel",
  contato: "Contato",
  simulacao: "Financiamento",
};
export const PERIODOS = { manha: "Manhã", tarde: "Tarde", noite: "Fim de tarde" };

function normalizarBusca(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}
export function buscarPedidos(pedidos: Pedido[], termo: string) {
  const texto = normalizarBusca(termo);
  const digitos = termo.replace(/\D/g, "");
  return pedidos.filter(
    (p) =>
      normalizarBusca([p.nome, p.email, p.protocolo, p.imovelCodigo, p.telefone].join(" ")).includes(texto) ||
      (digitos.length >= 4 && p.telefone.replace(/\D/g, "").includes(digitos)),
  );
}
export const ORIGENS = { site: "Site", portal: "Portais", whatsapp: "WhatsApp", painel: "Equipe" } as const;
export const GRUPOS_FUNIL = {
  pedidos: "Pedidos recebidos",
  visitas: "Visitas e etapas seguintes",
  propostas: "Propostas e fechamentos",
  ganhos: "Negócios fechados",
} as const;

/** Mesmos grupos cumulativos do indicador funilSite; o status atual continua visível no quadro. */
export function filtrarOperacao(pedidos: Pedido[], parametros: URLSearchParams, agora = Date.now()) {
  const origem = parametros.get("origem");
  const grupo = parametros.get("grupo");
  const dias = Number(parametros.get("dias"));
  const inicio = Number.isInteger(dias) && dias >= 1 && dias <= 180 ? agora - dias * 86_400_000 : null;
  const status = parametros.get("status");
  const tipo = parametros.get("tipo");
  const imovel = parametros.get("imovel");
  return buscarPedidos(pedidos, parametros.get("q") ?? "").filter((p) => {
    if (origem && Object.hasOwn(ORIGENS, origem) && p.origem !== origem) return false;
    if (inicio !== null && new Date(p.criadoEm).getTime() < inicio) return false;
    if (status && ETAPAS.some((e) => e.chave === status) && p.status !== status) return false;
    if (tipo && Object.hasOwn(TIPOS_PEDIDO, tipo) && p.tipo !== tipo) return false;
    if (imovel && p.imovelId !== imovel) return false;
    if (grupo && Object.hasOwn(GRUPOS_FUNIL, grupo)) {
      if (p.tipo === "anunciar") return false;
      if (grupo === "visitas" && !["visita_agendada", "proposta", "ganho"].includes(p.status)) return false;
      if (grupo === "propostas" && p.tipo !== "proposta" && p.status !== "proposta" && p.status !== "ganho")
        return false;
      if (grupo === "ganhos" && p.status !== "ganho") return false;
    }
    return true;
  });
}
/** Data civil no fuso da operação; não converte a data de visita para UTC. */
export function hojeLocal(agora = new Date()) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(agora);
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value;
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}
export function visitaAtiva(p: Pedido) {
  return !!p.visita && p.status !== "ganho" && p.status !== "perdido";
}
export function agruparClientes(pedidos: Pedido[]) {
  const grupos = new Map<
    string,
    { chave: string; nome: string; telefone: string; email: string | null; pedidos: Pedido[] }
  >();
  for (const p of [...pedidos].sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime())) {
    // Agrupamento operacional por telefone; a unificação cadastral definitiva é do módulo pessoas.
    const chave = p.telefone.replace(/\D/g, "") || p.id;
    const grupo = grupos.get(chave);
    if (grupo) grupo.pedidos.push(p);
    else grupos.set(chave, { chave, nome: p.nome, telefone: p.telefone, email: p.email, pedidos: [p] });
  }
  return [...grupos.values()];
}
