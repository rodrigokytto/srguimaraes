export interface ProjetoPublico {
  observadoEm?: string;
  id: string;
  fonte: "obrasgov" | "contratos" | "pca" | "transferegov";
  municipios: { codigoIbge: string; cidade: string }[];
  objeto: string;
  orgao: string;
  etapa: string;
  referencia: string | null;
  previsao: string | null;
  valor: number | null;
  naturezaValor: string;
  execucaoPct: number | null;
  execucaoEm: string | null;
  financeiro?: {
    estado: "disponivel" | "sem_registros" | "parcial" | "indisponivel";
    empenhado: number | null;
    liquidado: number | null;
    pago: number | null;
    url: string;
  };
  url: string;
  compraId: string | null;
  projetoObrasgovId: string | null;
}
/** Contrato público do serviço de mercado; nenhum contato ou cadastro individual. */
interface Fonte<T> {
  progresso?: {
    tipo: "projetos" | "paginas";
    iniciadoEm: string;
    concluidos: number;
    pendentes: number;
    paginas?: Record<string, number>;
  };
  dados: T | null;
  coletadoEm: string | null;
  tentativaEm: string;
  estado: "sucesso" | "falha";
  parcial: boolean;
  historico: { em: string; estado: "sucesso" | "falha"; quantidade: number; parcial: boolean }[];
}
export interface SinaisPublicos {
  fontes: {
    obrasgov?: Fonte<ProjetoPublico[]>;
    contratos?: Fonte<ProjetoPublico[]>;
    pca?: Fonte<ProjetoPublico[]>;
    transferegov?: Fonte<ProjetoPublico[]>;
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
  const fontes = (["ibge", "sinapi", "pncp", "obrasgov", "contratos", "pca", "transferegov"] as const).map((id) => {
    const f = s?.fontes[id];
    const limite = id === "pncp" ? 86400000 : 30 * 86400000;
    return {
      id,
      progresso: f?.progresso ?? null,
      podeContinuar:
        !!f?.parcial &&
        (id === "obrasgov"
          ? Array.isArray(f.dados) && (!f.progresso || f.progresso.pendentes > 0)
          : !!f.progresso?.paginas && f.progresso.pendentes > 0),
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
    projetos: (["obrasgov", "contratos", "pca", "transferegov"] as const)
      .flatMap((id) => s?.fontes[id]?.dados ?? [])
      .filter((p) => p.municipios.some((m) => pertence(m.cidade))),
    populacao,
    editais: editais.filter((e) => Date.parse(e.encerraEm) > agora.getTime()),
    prazosEncerrados: editais.filter((e) => Date.parse(e.encerraEm) <= agora.getTime()).length,
    custo: s?.fontes.sinapi.dados ?? null,
  };
}
