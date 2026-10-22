/** Etapas da ordem de serviço e histórico: tipos básicos usados pelo domínio e pelo laboratório. */
export interface Historico {
  acao: string;
  autor: string;
  em: string;
  motivo?: string;
}
export const ETAPAS_OS = ["aberta", "enviada_laboratorio", "recebida", "conferida", "entregue"] as const;
export type EtapaOs = (typeof ETAPAS_OS)[number];
