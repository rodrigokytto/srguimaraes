import type { DefinicaoModulo, DependenciasModulo, FerramentaAgente } from "./modulo.ts";

/**
 * Ordena os módulos habilitados respeitando dependências (ordenação topológica)
 * e falha cedo se faltar dependência ou houver ciclo.
 */
export function ordenarModulos(disponiveis: DefinicaoModulo[], habilitados: string[]): DefinicaoModulo[] {
  const porNome = new Map(disponiveis.map((m) => [m.nome, m]));
  const ordem: DefinicaoModulo[] = [];
  const visitando = new Set<string>();
  const visitados = new Set<string>();

  const visitar = (nome: string, cadeia: string[]) => {
    if (visitados.has(nome)) return;
    if (visitando.has(nome)) {
      throw new Error(`Dependência circular entre módulos: ${[...cadeia, nome].join(" → ")}`);
    }
    const modulo = porNome.get(nome);
    if (!modulo) throw new Error(`Módulo desconhecido: ${nome}`);
    visitando.add(nome);
    for (const dep of modulo.dependeDe) {
      if (!habilitados.includes(dep)) {
        throw new Error(`O módulo "${nome}" depende de "${dep}", que não está habilitado.`);
      }
      visitar(dep, [...cadeia, nome]);
    }
    visitando.delete(nome);
    visitados.add(nome);
    ordem.push(modulo);
  };

  for (const nome of habilitados) visitar(nome, []);
  return ordem;
}

export interface PlataformaMontada {
  modulos: DefinicaoModulo[];
  ferramentas: FerramentaAgente[];
}

/** Inicializa os módulos na ordem certa, liga os eventos e junta as ferramentas dos agentes. */
export async function montarPlataforma(
  disponiveis: DefinicaoModulo[],
  habilitados: string[],
  deps: DependenciasModulo,
): Promise<PlataformaMontada> {
  const modulos = ordenarModulos(disponiveis, habilitados);
  const ferramentas: FerramentaAgente[] = [];
  const nomesFerramentas = new Set<string>();

  for (const modulo of modulos) {
    await modulo.iniciar?.(deps);
    for (const [tipo, tratador] of Object.entries(modulo.eventosConsumidos ?? {})) {
      deps.eventos.assinar(tipo, tratador, `${modulo.nome}:${tipo}`);
    }
    for (const ferramenta of modulo.ferramentas ?? []) {
      if (nomesFerramentas.has(ferramenta.nome)) {
        throw new Error(`Ferramenta duplicada: ${ferramenta.nome}`);
      }
      nomesFerramentas.add(ferramenta.nome);
      ferramentas.push(ferramenta);
    }
  }
  return { modulos, ferramentas };
}
