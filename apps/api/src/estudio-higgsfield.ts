export interface ProvedorCinema {
  gerar(
    bytes: Buffer,
    mime: string,
    prompt: string,
    duracao: number,
    formato?: string,
    imagemFinal?: { bytes: Buffer; mime: string },
  ): Promise<string>;
  consultar(id: string): Promise<{ estado: string; video?: Buffer; imagem?: Buffer }>;
  cancelar(id: string): Promise<void>;
}
/** REST para o produto. O MCP OAuth do agente é uma conexão separada. */
export function higgsfieldApi(chave: string, buscar: typeof fetch = fetch): ProvedorCinema {
  const base = "https://api.higgsfield.ai";
  async function api(path: string, body?: unknown, method = body ? "POST" : "GET") {
    const r = await buscar(`${base}${path}`, {
      method,
      headers: { authorization: `Key ${chave}`, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(45000),
      redirect: "error",
    });
    if (!r.ok)
      throw Error(
        r.status === 401 || r.status === 403
          ? "Credencial Higgsfield recusada."
          : r.status === 429
            ? "Limite do Higgsfield atingido. Aguarde antes de consultar novamente."
            : "Higgsfield indisponível. Consulte o histórico antes de tentar gerar novamente.",
      );
    return (await r.json()) as Record<string, unknown>;
  }
  function urlMidia(valor: unknown) {
    if (typeof valor !== "string") throw Error("Mídia Higgsfield inválida.");
    const u = new URL(valor);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      !["higgsfield.ai", "higgs.ai", "amazonaws.com", "cloudfront.net", "googleapis.com"].some(
        (d) => u.hostname === d || u.hostname.endsWith(`.${d}`),
      )
    )
      throw Error("Origem de mídia Higgsfield não homologada.");
    return u.href;
  }
  return {
    async gerar(bytes, mime, prompt, duracao) {
      const envio = await api("/files/generate-upload-url", { content_type: mime });
      const r = await buscar(urlMidia(envio.upload_url), {
        method: "PUT",
        headers: envio.upload_headers as Record<string, string>,
        body: bytes as Buffer<ArrayBuffer>,
        signal: AbortSignal.timeout(60000),
        redirect: "error",
      });
      if (!r.ok) throw Error("Higgsfield não recebeu a referência.");
      const resultado = await api("/kling-video/v4.0/image-to-video", {
        image_url: urlMidia(envio.public_url),
        prompt,
        duration: Math.min(30, Math.max(3, Math.round(duracao))),
        resolution: "1080p",
      });
      if (typeof resultado.request_id !== "string" || !/^[a-zA-Z0-9_-]{1,160}$/.test(resultado.request_id))
        throw Error("Geração enviada sem identificador reconhecido. Confira o painel Higgsfield.");
      return resultado.request_id;
    },
    async consultar(id) {
      const r = await api(`/requests/${encodeURIComponent(id)}/status`);
      const estado = String(r.status);
      if (estado !== "completed") return { estado };
      const v = await buscar(urlMidia((r.video as { url?: string })?.url), {
        signal: AbortSignal.timeout(120000),
        redirect: "error",
      });
      if (!v.ok || Number(v.headers.get("content-length")) > 100 * 1024 * 1024)
        throw Error("Vídeo do provedor indisponível ou acima de 100 MB.");
      const partes: Uint8Array[] = [];
      let tamanho = 0;
      for await (const parte of v.body!) {
        tamanho += parte.length;
        if (tamanho > 100 * 1024 * 1024) throw Error("Vídeo acima de 100 MB.");
        partes.push(parte);
      }
      return { estado, video: Buffer.concat(partes) };
    },
    async cancelar(id) {
      await api(`/requests/${encodeURIComponent(id)}/cancel`, {}, "POST");
    },
  };
}
