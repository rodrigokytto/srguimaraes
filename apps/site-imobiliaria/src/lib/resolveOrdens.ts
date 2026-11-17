/** Ordens de serviço da loja Resolve: pedido público, acompanhamento e painel da equipe (rotas do servidor). */
import { fetchAutenticado, SITE } from "./api";

export interface OrdemPublica {
  protocolo: string;
  servico: string;
  bairro: string;
  status: "recebida" | "agendada" | "a_caminho" | "em_execucao" | "concluida" | "cancelada";
  statusRotulo: string;
  preferencia: { data: string; periodo: string };
  agenda: { data: string; faixa: string } | null;
  tecnico: { nome: string; veiculo: string | null } | null;
  valorCentavos: number | null;
  valorTabelaCentavos: number | null;
  pagamento: { url: string; forma: string; paga: boolean } | null;
  linhaDoTempo: { em: string; status: string; rotulo: string; nota: string | null }[];
  criadaEm: string;
}
export interface OrdemEquipe {
  protocolo: string;
  criadaEm: string;
  status: OrdemPublica["status"];
  cliente: { nome: string; telefone: string; bairro: string; cep: string | null };
  servico: { codigo: string; descricao: string; valorTabelaCentavos: number | null };
  preferencia: { data: string; periodo: string };
  observacao: string | null;
  protocoloAtendimento: string | null;
  agenda: { data: string; faixa: string } | null;
  tecnico: { nome: string; veiculo: string | null } | null;
  valorCentavos: number | null;
  cobranca: { url: string; forma: string; paga: boolean } | null;
  historico: { em: string; status: string; notaPublica: string | null; notaInterna: string | null; por: string }[];
}

async function lerJson<T>(r: Response): Promise<T> {
  const j = (await r.json().catch(() => ({}))) as T & { erro?: string };
  if (!r.ok) throw new Error(j.erro ?? `Falha (${r.status}).`);
  return j;
}

export async function criarOrdemResolve(dados: {
  nome: string;
  telefone: string;
  bairro: string;
  cep?: string;
  servicoCodigo: string;
  servicoDescricao: string;
  valorTabelaCentavos: number | null;
  dataPreferida: string;
  periodoPreferido: "manha" | "tarde" | "noite" | "qualquer";
  observacao?: string;
  protocoloAtendimento?: string;
  consentimento: true;
}) {
  const r = await fetch("/api/publico/resolve/ordens", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ site: SITE, ...dados }),
  });
  return lerJson<OrdemPublica>(r);
}

export async function acompanharOrdemResolve(protocolo: string, final: string) {
  const r = await fetch("/api/publico/resolve/acompanhar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ site: SITE, protocolo, final }),
  });
  return lerJson<OrdemPublica>(r);
}

const equipe = (caminho: string, corpo?: unknown) =>
  fetchAutenticado(
    `/api/gestao-portal/resolve/ordens${caminho}${caminho.includes("?") ? "&" : "?"}site=${encodeURIComponent(SITE)}`,
    {
      method: corpo === undefined ? "GET" : "POST",
      headers: corpo === undefined ? {} : { "content-type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    },
  ).then((r) => lerJson<unknown>(r));

export const ordensEquipe = {
  listar: (status?: string) => equipe(status ? `?status=${status}` : "") as Promise<OrdemEquipe[]>,
  agendar: (
    p: string,
    d: {
      data: string;
      faixa: string;
      tecnicoNome: string;
      veiculo?: string;
      valorCentavos: number;
      notaPublica?: string;
    },
  ) => equipe(`/${p}/agendar`, d) as Promise<OrdemEquipe>,
  avancar: (p: string, d: { para: string; notaPublica?: string; notaInterna?: string }) =>
    equipe(`/${p}/avancar`, d) as Promise<OrdemEquipe>,
  cobranca: (p: string, d: { url: string; forma: string }) => equipe(`/${p}/cobranca`, d) as Promise<OrdemEquipe>,
  paga: (p: string) => equipe(`/${p}/paga`, {}) as Promise<OrdemEquipe>,
};

/** Período a partir do horário escolhido no site (ex.: "08:00 às 10:00" → manhã). */
export function periodoDoSlot(slot: string): "manha" | "tarde" | "noite" | "qualquer" {
  const h = Number(slot.slice(0, 2));
  if (!Number.isFinite(h)) return "qualquer";
  return h < 12 ? "manha" : h < 18 ? "tarde" : "noite";
}

/** Link do Google Agenda com a agenda confirmada, ou com a preferência marcada "horário a confirmar". */
export function linkGoogleAgenda(o: {
  protocolo: string;
  servico: string;
  bairro: string;
  data: string;
  faixa: string | null;
}) {
  const [ini, fim] = (o.faixa ?? "08:00-12:00").split("-");
  const fmt = (d: string, h: string) => `${d.replace(/-/g, "")}T${h.replace(":", "")}00`;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `Resolve: ${o.servico}${o.faixa ? "" : " (horário a confirmar)"}`,
    dates: `${fmt(o.data, ini ?? "08:00")}/${fmt(o.data, fim ?? "12:00")}`,
    details: `Protocolo ${o.protocolo}. Acompanhe pelo site da Resolve.`,
    location: `${o.bairro}, Tangará da Serra - MT`,
    ctz: "America/Cuiaba",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export const reaisDeCentavos = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
