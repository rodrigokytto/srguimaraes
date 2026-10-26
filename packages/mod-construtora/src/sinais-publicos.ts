/** Contrato público do serviço de mercado; nenhum contato ou cadastro individual. */
interface Fonte<T> {
  dados: T | null;
  coletadoEm: string | null;
  tentativaEm: string;
  estado: "sucesso" | "falha";
  parcial: boolean;
  historico: { em: string; estado: "sucesso" | "falha"; quantidade: number; parcial: boolean }[];
}
export interface SinaisPublicos {
  fontes: {
    ibge: Fonte<{ codigoIbge: string; cidade: string; habitantes: number; referencia: string; url: string }[]>;
    sinapi: Fonte<{
      uf: string;
      valorM2: number;
      referencia: string;
      fonte: string;
      url: string;
      consultadoEm: string;
      variacao12mPct: number | null;
    }>;
    pncp: Fonte<
      {
        id: string;
        cidade: string;
        codigoIbge: string;
        objeto: string;
        orgao: string;
        modalidade: string;
        valorEstimado: number | null;
        publicadoEm: string;
        encerraEm: string;
        url: string;
      }[]
    >;
  };
}
export function projetarSinais(
  s: SinaisPublicos | null | undefined,
  pertence: (cidade: string) => boolean,
  agora: Date,
) {
  const fontes = (["ibge", "sinapi", "pncp"] as const).map((id) => {
    const f = s?.fontes[id];
    const limite = id === "pncp" ? 86400000 : 30 * 86400000;
    return {
      id,
      estado: f?.tentativaEm ? f.estado : "pendente",
      coletadoEm: f?.coletadoEm ?? null,
      tentativaEm: f?.tentativaEm ?? null,
      parcial: f?.parcial ?? false,
      desatualizada: !f?.coletadoEm || agora.getTime() - Date.parse(f.coletadoEm) > limite,
      historico: f?.historico ?? [],
    };
  });
  const populacao = (s?.fontes.ibge.dados ?? []).filter((p) => pertence(p.cidade));
  const editais = (s?.fontes.pncp.dados ?? []).filter((e) => pertence(e.cidade));
  return {
    fontes,
    populacao,
    editais: editais.filter((e) => Date.parse(e.encerraEm) > agora.getTime()),
    prazosEncerrados: editais.filter((e) => Date.parse(e.encerraEm) <= agora.getTime()).length,
    custo: s?.fontes.sinapi.dados ?? null,
  };
}
