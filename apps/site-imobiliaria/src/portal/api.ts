import { lerTokenPainel, mensagemErro, SITE } from "../lib/api";
import { formatarReais, lerReais } from "./moeda";

export type { CobrancaExterna, ConexaoBancaria, PainelCliente, ResumoPortal } from "@plataforma/api/catalogo";

const CHAVE_CLIENTE_TOKEN = "nossacasa_cliente_token";

export function lerTokenCliente(): string | null {
  try {
    return localStorage.getItem(CHAVE_CLIENTE_TOKEN) || sessionStorage.getItem(CHAVE_CLIENTE_TOKEN);
  } catch {
    return null;
  }
}

export function guardarTokenCliente(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(CHAVE_CLIENTE_TOKEN, token);
      sessionStorage.setItem(CHAVE_CLIENTE_TOKEN, token);
    } else {
      localStorage.removeItem(CHAVE_CLIENTE_TOKEN);
      sessionStorage.removeItem(CHAVE_CLIENTE_TOKEN);
    }
  } catch {}
}

export async function requisicao<T>(
  caminho: string,
  dados?: unknown,
  equipe = false,
  signal?: AbortSignal,
): Promise<T> {
  const resposta = await fetch(
    `${equipe ? "/api/gestao-portal" : "/api/cliente"}${caminho}${equipe ? `${caminho.includes("?") ? "&" : "?"}site=${encodeURIComponent(SITE)}` : ""}`,
    {
      method: dados === undefined ? "GET" : "POST",
      credentials: "same-origin",
      signal,
      headers: {
        "x-portal-request": "1",
        ...(dados === undefined ? {} : { "content-type": "application/json" }),
        ...(equipe
          ? { authorization: `Bearer ${lerTokenPainel() ?? ""}` }
          : lerTokenCliente()
            ? { authorization: `Bearer ${lerTokenCliente()}` }
            : {}),
      },
      body: dados === undefined ? undefined : JSON.stringify(dados),
    },
  );
  const corpo = await resposta.json().catch(() => ({ erro: "Resposta indisponível. Tente novamente." }));
  if (!resposta.ok)
    throw Object.assign(new Error(corpo.erro ?? "Não foi possível concluir."), { status: resposta.status });
  return corpo as T;
}
/**
 * `fetch` para rotas da equipe (`/api/gestao-portal/...`) com o token do painel, o site e o cabeçalho de origem.
 * Para telas que tratam a `Response` diretamente; o servidor recusa chamada sem login.
 */
export function fetchEquipe(caminho: string, init: RequestInit = {}) {
  const url = `${caminho}${caminho.includes("?") ? "&" : "?"}site=${encodeURIComponent(SITE)}`;
  return fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...((init.headers as Record<string, string> | undefined) ?? {}),
      "x-portal-request": "1",
      authorization: `Bearer ${lerTokenPainel() ?? ""}`,
    },
  });
}
export const moeda = formatarReais;
export function dia(v: unknown): string {
  if (typeof v !== "string" || !v.trim()) return "Data não informada";
  const data = v.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return "Data inválida";
  const instante = new Date(`${data}T12:00:00Z`);
  if (Number.isNaN(instante.getTime()) || instante.toISOString().slice(0, 10) !== data)
    return "Data inválida";
  return instante.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}
export const nomes: Record<string, string> = {
  receber: "Cobrança",
  repasse: "Repasse",
  aberta: "Em aberto",
  vencida: "Vencida",
  paga: "Liquidada",
  parcial: "Pagamento parcial",
  cancelada: "Cancelada",
  liquidacao: "Liquidação",
  estorno: "Estorno",
  aberto: "Aberto",
  respondido: "Respondido",
  encerrado: "Encerrado",
  locatario: "Locatário",
  proprietario: "Proprietário",
  comprador: "Comprador",
  cliente: "Cliente",
  solicitado: "Aguardando revisão",
  aprovado_internamente: "Aprovado internamente",
  rejeitado: "Rejeitado",
  executado_externamente: "Execução externa registrada",
  solicitada: "Solicitada",
  documentacao: "Em documentação",
  enviada: "Enviada à instituição",
  aprovada_banco: "Aprovação bancária registrada",
  recusada_banco: "Recusa bancária registrada",
  planejado: "Integração planejada",
  consulta_conciliacao: "Consulta e conciliação implementadas; sem emissão, ativação depende de homologação",
  cobrancas_emissao_consulta: "Emissão e consulta implementadas; ativação depende de homologação",
};
export const centavos = (v: FormDataEntryValue | null) => lerReais(typeof v === "string" ? v : "");

/** Respostas do portal já fornecem mensagens de domínio; falhas de rede mantêm o aviso genérico. */
export function mensagemErroPortal(erro: unknown) {
  return erro instanceof Error && "status" in erro && typeof erro.status === "number"
    ? erro.message
    : mensagemErro(erro);
}
