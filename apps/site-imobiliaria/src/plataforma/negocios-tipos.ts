import type { api } from "../lib/api";
export type PainelNegocios = Awaited<ReturnType<typeof api.crm.negocios.painel.query>>;
export type Negocio = PainelNegocios["oportunidades"][number];
export type AcaoNegocio = (f: () => Promise<unknown>, mensagem: string) => Promise<boolean>;
export const ETAPAS_NEGOCIO = {
  sinal: "Sinal para análise",
  qualificada: "Qualificada",
  proposta: "Proposta",
  contratada: "Contrato confirmado",
  recebida: "Receita recebida",
  perdida: "Perdida",
  melhoria_concluida: "Melhoria conferida",
};
export const dinheiroNegocio = (centavos: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);
