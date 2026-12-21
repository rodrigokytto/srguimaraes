import type { PSM, Worker } from "tesseract.js";
/** OCR local com prazo e cancelamento; documentos não são enviados a CDN. */
export async function reconhecerImagemLocal(
  imagem: Blob | HTMLCanvasElement,
  progresso?: (valor: number) => void,
  signal?: AbortSignal,
  segmentacao?: PSM,
) {
  const { createWorker } = await import("tesseract.js"),
    raiz = new URL("/ocr/", window.location.origin).href;
  let worker: Worker | undefined,
    cancelado = false,
    rejeitar: (erro: Error) => void = () => {};
  const interrupcao = new Promise<never>((_, erro) => {
    rejeitar = erro;
  });
  const cancelar = () => {
    cancelado = true;
    void worker?.terminate();
    rejeitar(new Error("Leitura cancelada. Os dados digitados foram mantidos."));
  };
  const prazo = setTimeout(cancelar, 90000);
  signal?.addEventListener("abort", cancelar, { once: true });
  try {
    if (signal?.aborted) cancelar();
    const tarefa = (async () => {
      worker = await createWorker("por", 1, {
        workerPath: `${raiz}worker.min.js`,
        corePath: raiz,
        langPath: raiz,
        gzip: false,
        workerBlobURL: false,
        cacheMethod: "none",
        logger: (m) => {
          if (m.status === "recognizing text") progresso?.(Math.round(m.progress * 100));
        },
      });
      if (cancelado) {
        await worker.terminate();
        throw new Error("Leitura cancelada.");
      }
      if (segmentacao) await worker.setParameters({ tessedit_pageseg_mode: segmentacao });
      const r = await worker.recognize(imagem);
      return { texto: r.data.text, confianca: r.data.confidence };
    })();
    return await Promise.race([tarefa, interrupcao]);
  } finally {
    clearTimeout(prazo);
    signal?.removeEventListener("abort", cancelar);
    if (worker && !cancelado) await worker.terminate();
  }
}
export async function prepararImagemOcr(arquivo: File) {
  if (!["image/jpeg", "image/png"].includes(arquivo.type))
    throw new Error("Use foto JPEG/PNG ou PDF. Converta HEIC para JPEG se necessário.");
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (img.naturalWidth * img.naturalHeight > 50_000_000)
      throw new Error("Imagem muito grande. Reduza a resolução e tente novamente.");
    const escala = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * escala);
    canvas.height = Math.round(img.naturalHeight * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Este navegador não conseguiu preparar a foto.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
