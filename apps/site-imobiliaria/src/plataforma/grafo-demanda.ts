import type { NoInterativo } from "./TelaGrafo";

type Grafo = { nos: NoInterativo[]; arestas: { de: string; para: string; tipo: string }[] };
type Territorial = { nos: NoInterativo[]; arestas: { origem: string; destino: string; relacao: string }[] };
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
/** Une somente municípios por rótulo normalizado. Identidades empresariais continuam separadas. */
export function cruzarGrafos(demanda: Grafo, territorio: Territorial | null, limite = 200) {
  const nos = new Map(demanda.nos.map((n) => [n.id, n]));
  const cidades = new Map(demanda.nos.filter((n) => n.tipo === "cidade").map((n) => [normalizar(n.rotulo), n.id]));
  const ids = new Map<string, string>();
  for (const n of territorio?.nos ?? []) {
    const id =
      n.tipo === "cidade"
        ? (cidades.get(normalizar(n.rotulo)) ?? `cidade:${normalizar(n.rotulo)}`)
        : `territorio:${n.id}`;
    ids.set(n.id, id);
    if (!nos.has(id))
      nos.set(id, {
        ...n,
        id,
        detalhe:
          n.detalhe ?? "Contexto territorial com referência própria. Não identifica comprador nem comprova demanda.",
      });
  }
  const arestas = [
    ...demanda.arestas,
    ...(territorio?.arestas ?? []).map((a) => ({ de: ids.get(a.origem)!, para: ids.get(a.destino)!, tipo: a.relacao })),
  ];
  const lista = [...nos.values()].slice(0, limite);
  const incluidos = new Set(lista.map((n) => n.id));
  return {
    nos: lista,
    arestas: arestas.filter((a) => incluidos.has(a.de) && incluidos.has(a.para)),
    omitidos: nos.size - lista.length,
  };
}
