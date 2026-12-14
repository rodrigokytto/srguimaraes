/**
 * Identidade do artefato publicado.
 *
 * - Cloud Run injeta K_REVISION (revisão) e, quando configurado, RELEASE_SHA (commit).
 * - Render injeta RENDER_GIT_COMMIT (commit), RENDER_SERVICE_ID e RENDER=true.
 * - Sem nenhuma das duas plataformas, cai em "local"/"nao-informado".
 */
type Ambiente = Record<string, string | undefined>;

const primeiroValor = (...valores: (string | undefined)[]): string | null => {
  for (const valor of valores) {
    const limpo = valor?.trim();
    if (limpo) return limpo;
  }
  return null;
};

export function commitDoArtefato(ambiente: Ambiente = process.env): string {
  return (
    primeiroValor(ambiente.RELEASE_SHA, ambiente.RENDER_GIT_COMMIT, ambiente.GIT_COMMIT, ambiente.SOURCE_VERSION) ??
    "nao-informado"
  );
}

export function revisaoDoArtefato(ambiente: Ambiente = process.env): string {
  return primeiroValor(ambiente.K_REVISION) ?? (ambiente.RENDER === "true" ? "produção" : "local");
}

export function identidadeDoArtefato(ambiente: Ambiente = process.env): string {
  return `${revisaoDoArtefato(ambiente)}:${commitDoArtefato(ambiente)}`;
}
