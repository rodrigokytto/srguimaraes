import { ehFonteDadosPublicaAberta, FONTES_PUBLICAS, FONTES_TERRITORIO } from "@plataforma/mod-integracoes";

/** Somente fontes fixas; identidade da instância nunca sai para IBGE ou BCB. */
export function requisitadorPublico(gatewayUrl?: string, requisitar: typeof fetch = fetch): typeof fetch {
  let origem: string | undefined;
  if (gatewayUrl) {
    const url = new URL(gatewayUrl);
    if (
      url.protocol !== "https:" ||
      !/^guimaraes-fontes-publicas-[a-z0-9.-]+\.run\.app$/.test(url.hostname) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
      throw new Error("Conector público inválido.");
    origem = url.origin;
  }
  return async (entrada, opcoes) => {
    const alvo = typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    const camada = Object.entries(FONTES_TERRITORIO).find(([, url]) => url === alvo)?.[0];
    const bcbAutorizado = alvo.startsWith("https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados");
    if (
      !camada &&
      !bcbAutorizado &&
      !Object.values(FONTES_PUBLICAS).some((f) => f.url === alvo) &&
      !ehFonteDadosPublicaAberta(alvo)
    )
      throw new Error("Fonte não autorizada.");
    if (!origem || (!camada && alvo !== FONTES_PUBLICAS.ibge.url)) return requisitar(entrada, opcoes);
    const caminho = camada ? `/ibge/territorio/${camada}` : "/ibge/municipios-mt";
    const identidade = await requisitar(
      `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(origem)}&format=full`,
      { headers: { "Metadata-Flavor": "Google" }, redirect: "error", signal: AbortSignal.timeout(3000) },
    );
    if (!identidade.ok) throw new Error("Identidade de serviço indisponível.");
    const token = (await identidade.text()).trim();
    if (!token || token.length > 16_000) throw new Error("Identidade de serviço indisponível.");
    return requisitar(`${origem}${caminho}`, {
      method: "GET",
      headers: { accept: "application/json", authorization: `Bearer ${token}` },
      redirect: "error",
      signal: opcoes?.signal ?? AbortSignal.timeout(30_000),
    });
  };
}
