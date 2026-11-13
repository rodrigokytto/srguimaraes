import type { Projeto } from "./estudio-modelo.ts";

export function cortesWhatsApp(p: Projeto) {
  if (p.duracao !== 23 || p.render?.estado !== "pronto") return;
  const principal = p.ativos.find((a) => a.id === p.render?.arquivo && a.mime === "video/mp4" && a.tipo === "video");
  const nomeLongo = principal?.nome.replace(/\b23s\b/i, "47s");
  if (!principal || nomeLongo === principal.nome) return;
  const longos = p.ativos.filter((a) => a.tipo === "video" && a.mime === "video/mp4" && a.nome === nomeLongo);
  const longo = longos[0];
  if (longos.length === 1 && longo) return [principal, longo] as const;
}

export function compartilhamentoGcs(privado: string, publico: string, buscar: typeof fetch = fetch) {
  const parse = (uri: string) => {
    const m = /^gs:\/\/([a-z0-9][a-z0-9._-]+)(?:\/([a-z0-9/_-]+))?$/.exec(uri);
    if (!m?.[1]) throw Error("Destino de mídia inválido.");
    return { bucket: m[1], prefixo: m[2]?.replace(/\/+$/, "") };
  };
  const origem = parse(privado);
  const destino = parse(publico);
  const caminho = (prefixo: string | undefined, chave: string) => [prefixo, chave].filter(Boolean).join("/");
  const nomePublico = (id: string, segundos: number) => caminho(destino.prefixo, `${id}/${segundos}s.mp4`);
  const urlPublica = (id: string, segundos: number) =>
    `https://storage.googleapis.com/${destino.bucket}/${nomePublico(id, segundos)}`;
  async function compartilhar(chaves: readonly { chave: string; id: string; tamanho: number; segundos: number }[]) {
    const identidade = await buscar(
      "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
      { headers: { "Metadata-Flavor": "Google" }, signal: AbortSignal.timeout(10000) },
    );
    if (!identidade.ok) throw Error("Armazenamento indisponível.");
    const token = (await identidade.json()) as { access_token: string };
    const links: { segundos: number; url: string }[] = [];
    for (const corte of chaves) {
      const fonte = encodeURIComponent(caminho(origem.prefixo, corte.chave));
      const nome = nomePublico(corte.id, corte.segundos);
      const alvo = encodeURIComponent(nome);
      const api = `https://storage.googleapis.com/storage/v1/b/${origem.bucket}/o/${fonte}/rewriteTo/b/${destino.bucket}/o/${alvo}`;
      let pagina = "";
      for (let vez = 0; vez < 10; vez++) {
        const query = new URLSearchParams({ ifGenerationMatch: "0" });
        if (pagina) query.set("rewriteToken", pagina);
        const resposta = await buscar(`${api}?${query}`, {
          method: "POST",
          headers: { authorization: `Bearer ${token.access_token}`, "content-type": "application/json" },
          body: JSON.stringify({
            contentType: "video/mp4",
            contentDisposition: "inline",
            cacheControl: "public,max-age=3600",
          }),
          signal: AbortSignal.timeout(20000),
        });
        if (resposta.status === 412) break;
        if (!resposta.ok) throw Error("Não foi possível disponibilizar o vídeo.");
        const copia = (await resposta.json()) as { done: boolean; rewriteToken?: string };
        if (copia.done) break;
        if (!copia.rewriteToken || vez === 9) throw Error("A cópia do vídeo não foi concluída.");
        pagina = copia.rewriteToken;
      }
      const url = urlPublica(corte.id, corte.segundos);
      const teste = await buscar(url, { method: "HEAD", signal: AbortSignal.timeout(10000) });
      if (
        !teste.ok ||
        teste.headers.get("content-type") !== "video/mp4" ||
        Number(teste.headers.get("content-length")) !== corte.tamanho
      )
        throw Error("Link público indisponível.");
      links.push({ segundos: corte.segundos, url });
    }
    return links;
  }
  return compartilhar;
}
