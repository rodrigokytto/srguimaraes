/** Regras de caminho com seleção do grupo do coletor; robots não concede acesso a áreas privadas. */
export function permiteRobo(arquivo: string, caminho: string) {
  const grupos: { agentes: string[]; regras: { permitir: boolean; padrao: string }[] }[] = [];
  let atual: { agentes: string[]; regras: { permitir: boolean; padrao: string }[] } | undefined;
  for (const linha of arquivo.replace(/\\r\\n/g, "\n").split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(linha);
    if (!m) continue;
    const nome = m[1]!.toLowerCase(),
      v = m[2]!.trim();
    if (nome === "user-agent") {
      if (!atual || atual.regras.length) {
        atual = { agentes: [], regras: [] };
        grupos.push(atual);
      }
      atual.agentes.push(v.toLowerCase());
    } else if (atual && v) atual.regras.push({ permitir: nome === "allow", padrao: v });
  }
  const especificos = grupos.filter((g) => g.agentes.some((a) => a !== "*" && "guimaraesradar".includes(a)));
  const selecionados = especificos.length ? especificos : grupos.filter((g) => g.agentes.includes("*"));
  const regras = selecionados
    .flatMap((g) => g.regras)
    .filter((r) => {
      const fim = r.padrao.endsWith("$");
      const padrao = (fim ? r.padrao.slice(0, -1) : r.padrao)
        .split("*")
        .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join(".*");
      return new RegExp(`^${padrao}${fim ? "$" : ""}`).test(caminho);
    })
    .sort(
      (a, b) =>
        b.padrao.replace(/[*$]/g, "").length - a.padrao.replace(/[*$]/g, "").length ||
        Number(b.permitir) - Number(a.permitir),
    );
  return regras[0]?.permitir ?? true;
}
