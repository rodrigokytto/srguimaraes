import { analisarOportunidade } from "./analise.ts";
import type { Criterio, Oportunidade } from "./tipos.ts";

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export type FiltroCriterio = Pick<
  Criterio,
  "ufs" | "cidades" | "tipos" | "modalidades" | "precoMin" | "precoMax" | "descontoMin"
>;

/** A oportunidade atende ao critério? Lista vazia = sem restrição naquele campo. */
export function atendeCriterio(o: Oportunidade, c: FiltroCriterio): boolean {
  const contem = (lista: string[], valor: string | null) =>
    lista.length === 0 || (valor !== null && lista.some((x) => normalizar(x) === normalizar(valor)));
  const contemParcial = (lista: string[], valor: string) =>
    lista.length === 0 || lista.some((x) => normalizar(valor).includes(normalizar(x)));
  if (!contem(c.ufs, o.uf)) return false;
  if (!contem(c.cidades, o.cidade)) return false;
  if (!contem(c.tipos, o.tipo)) return false;
  if (!contemParcial(c.modalidades, o.modalidade)) return false;
  if (c.precoMin !== null && (o.preco ?? 0) < c.precoMin) return false;
  if (c.precoMax !== null && (o.preco === null || o.preco > c.precoMax)) return false;
  if (c.descontoMin !== null) {
    const d = analisarOportunidade(o).descontoPct;
    if (d === null || d < c.descontoMin) return false;
  }
  return true;
}

/** Alerta: item na lista, ainda sem análise, que entrou depois da última visita ao critério. */
export function alertasDoCriterio(oportunidades: Oportunidade[], c: Criterio): Oportunidade[] {
  return oportunidades.filter(
    (o) =>
      o.situacaoLista === "na_lista" &&
      o.analise.status === "nova" &&
      o.primeiraVezEm > c.vistoEm &&
      atendeCriterio(o, c),
  );
}
