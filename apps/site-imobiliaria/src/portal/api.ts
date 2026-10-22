import { lerTokenPainel, SITE } from "../lib/api";

export type { CobrancaExterna, ConexaoBancaria, PainelCliente, ResumoPortal } from "@plataforma/api/catalogo";

export async function requisicao<T>(
  caminho: string,
  dados?: unknown,
  equipe = false,
  signal?: AbortSignal,
): Promise<T> {
  const resposta = await fetch(
    `${equipe ? "/api/gestao-portal" : "/api/cliente"}${caminho}${equipe ? `?site=${encodeURIComponent(SITE)}` : ""}`,
    {
      method: dados === undefined ? "GET" : "POST",
      credentials: "same-origin",
      signal,
      headers: {
        ...(dados === undefined ? {} : { "content-type": "application/json", "x-portal-request": "1" }),
        ...(equipe ? { authorization: `Bearer ${lerTokenPainel() ?? ""}` } : {}),
      },
      body: dados === undefined ? undefined : JSON.stringify(dados),
    },
  );
  const corpo = await resposta.json().catch(() => ({ erro: "Resposta indisponível. Tente novamente." }));
  if (!resposta.ok)
    throw Object.assign(new Error(corpo.erro ?? "Não foi possível concluir."), { status: resposta.status });
  return corpo as T;
}
export const moeda = (v: number) => (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dia = (v: string) => new Date(`${v.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");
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
export const centavos = (v: FormDataEntryValue | null) => Math.round(Number(v) * 100);
