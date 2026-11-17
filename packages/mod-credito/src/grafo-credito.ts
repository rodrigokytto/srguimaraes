/**
 * Completa o grafo de relacionamento do Cliente 360 com o que a mesa de crédito sabe (função pura):
 * - pessoas relacionadas por fato registrado: quem está no mesmo dossiê (cônjuge, coobrigado, fiador, titular);
 * - assuntos da ficha de crédito 360 já consultados, com situação e fonte.
 * A estrutura do grafo é a do Cliente 360 (tipada aqui por forma, sem depender do módulo de pessoas).
 */
import type { BlocoFicha } from "./ficha-credito-360.ts";

export interface NoGrafoBase {
  id: string;
  tipo: string;
  rotulo: string;
  detalhe: string | null;
  tom: "ok" | "atencao" | "ruim" | "neutro";
}
export interface LigacaoGrafoBase {
  id: string;
  de: string;
  para: string;
  rotulo: string;
  categoria: string;
  fonte: string;
  em: string | null;
  baseLegal: string;
}
export interface GrafoBase {
  titularId: string;
  nos: NoGrafoBase[];
  ligacoes: LigacaoGrafoBase[];
  contagem: Record<string, number>;
  completo: boolean;
  geradoEm: string;
  avisos: string[];
}
export interface DossieDoGrafo {
  id: string;
  numero: string;
  operacao: string;
  etapa: string;
  participantes: { pessoaId: string; papel: string }[];
  criadoEm: string;
}

const PAPEL: Record<string, string> = {
  titular: "titular",
  conjuge: "cônjuge",
  coobrigado: "coobrigado",
  fiador: "fiador",
};
const TOM_BLOCO: Record<BlocoFicha["situacao"], NoGrafoBase["tom"]> = {
  atualizado: "ok",
  desatualizado: "atencao",
  nao_consultado: "neutro",
  sem_consentimento: "atencao",
  fonte_desligada: "neutro",
  erro: "ruim",
  fora_da_politica: "neutro",
};

export function completarGrafoCredito(
  base: GrafoBase,
  e: { dossies: DossieDoGrafo[]; blocos: BlocoFicha[]; nomes: Map<string, string | null> },
): GrafoBase {
  const nos = new Map(base.nos.map((n) => [n.id, n]));
  const ligacoes = [...base.ligacoes];
  const contagem: Record<string, number> = {
    ...base.contagem,
    pessoa: base.contagem.pessoa ?? 0,
    credito: base.contagem.credito ?? 0,
  };
  const T = `p:${base.titularId}`;
  const ligar = (l: Omit<LigacaoGrafoBase, "id">) => {
    ligacoes.push({ ...l, id: `${l.de}>${l.para}>${l.categoria}>${ligacoes.length}` });
    contagem[l.categoria] = (contagem[l.categoria] ?? 0) + 1;
  };

  for (const d of e.dossies) {
    const eu = d.participantes.find((p) => p.pessoaId === base.titularId);
    if (!eu) continue;
    for (const outro of d.participantes.filter((p) => p.pessoaId !== base.titularId)) {
      const id = `p:${outro.pessoaId}`;
      if (!nos.has(id))
        nos.set(id, {
          id,
          tipo: "pessoa_relacionada",
          rotulo: e.nomes.get(outro.pessoaId) ?? "Pessoa do dossiê",
          detalhe: PAPEL[outro.papel] ?? outro.papel,
          tom: "neutro",
        });
      ligar({
        de: T,
        para: id,
        rotulo: `${PAPEL[outro.papel] ?? outro.papel} no dossiê ${d.numero}`,
        categoria: "pessoa",
        fonte: `Mesa de crédito · dossiê ${d.numero}`,
        em: d.criadoEm,
        baseLegal: "Participante do mesmo contrato ou garantia, informado no dossiê com consentimento.",
      });
    }
  }

  for (const b of e.blocos.filter((x) => x.situacao !== "fora_da_politica")) {
    const id = `cr:${b.chave}`;
    nos.set(id, {
      id,
      tipo: "credito",
      rotulo: b.titulo,
      detalhe:
        b.situacao === "atualizado"
          ? "atualizado"
          : b.situacao === "desatualizado"
            ? "desatualizado"
            : b.situacao === "nao_consultado"
              ? "não consultado"
              : b.situacao === "sem_consentimento"
                ? "sem consentimento"
                : b.situacao === "fonte_desligada"
                  ? "fonte não contratada"
                  : "falhou",
      tom: TOM_BLOCO[b.situacao],
    });
    ligar({
      de: T,
      para: id,
      rotulo: b.situacao === "atualizado" || b.situacao === "desatualizado" ? "consultado" : "pendente",
      categoria: "credito",
      fonte: b.fonte ?? "—",
      em: b.em,
      baseLegal: b.baseLegal,
    });
  }
  return { ...base, nos: [...nos.values()], ligacoes, contagem };
}
