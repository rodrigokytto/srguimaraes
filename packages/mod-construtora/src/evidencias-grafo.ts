export type EvidenciaLigacao = {
  estado: "conferida" | "observada" | "sugerida" | "nao_conferida";
  motivo: string;
  fonte: string | null;
  url: string | null;
  referencia: string | null;
  atualizadoEm: string | null;
  coletadoEm: string | null;
};

export const chaveLigacao = (a: { origem: string; destino: string; relacao: string }) =>
  JSON.stringify([a.origem, a.relacao, a.destino]);

/** Recebe apenas projeções autorizadas; não inventa data nem comprovação para relações antigas. */
export function evidenciarLigacoes<T extends { origem: string; destino: string; relacao: string }>(
  ligacoes: T[],
  evidencias: Map<string, EvidenciaLigacao>,
) {
  return ligacoes.map((ligacao) => ({
    ...ligacao,
    evidencia: evidencias.get(chaveLigacao(ligacao)) ?? {
      estado: "nao_conferida" as const,
      motivo: ligacao.relacao,
      fonte: null,
      url: null,
      referencia: null,
      atualizadoEm: null,
      coletadoEm: null,
    },
  }));
}
