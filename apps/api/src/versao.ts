/**
 * Identidade do artefato publicado.
 *
 * - Render injeta RENDER_GIT_COMMIT (commit exato do deploy), RENDER_SERVICE_ID e RENDER=true.
 * - Cloud Run injeta K_REVISION (revisão) e, quando configurado, RELEASE_SHA (commit).
 * - A imagem Docker nasce com RELEASE_SHA=desconhecida; esse valor é tratado como ausente.
 * - Sem nenhuma das duas plataformas, cai em "local"/"nao-informado".
 */
type Ambiente = Record<string, string | undefined>;

const PLACEHOLDERS = new Set(["desconhecida", "desconhecido", "nao-informado", "não-informado", "unknown", "local"]);

const primeiroValor = (...valores: (string | undefined)[]): string | null => {
  for (const valor of valores) {
    const limpo = valor?.trim();
    if (limpo && !PLACEHOLDERS.has(limpo.toLowerCase())) return limpo;
  }
  return null;
};

export function commitDoArtefato(ambiente: Ambiente = process.env): string {
  return (
    primeiroValor(
      ambiente.RENDER_GIT_COMMIT,
      ambiente.RELEASE_SHA,
      ambiente.GIT_COMMIT,
      ambiente.SOURCE_VERSION,
      ambiente.COMMIT_SHA,
    ) ?? "nao-informado"
  );
}

export function revisaoDoArtefato(ambiente: Ambiente = process.env): string {
  return primeiroValor(ambiente.K_REVISION) ?? (ambiente.RENDER === "true" ? "produção" : "local");
}

export function identidadeDoArtefato(ambiente: Ambiente = process.env): string {
  return `${revisaoDoArtefato(ambiente)}:${commitDoArtefato(ambiente)}`;
}
