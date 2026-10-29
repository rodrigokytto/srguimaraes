export async function converterSketchup(arquivo: File): Promise<File> {
  const worker = new Worker(new URL("./estudio-skp.worker.ts", import.meta.url), { type: "module" });
  try {
    const bytes = await arquivo.arrayBuffer();
    return await new Promise<File>((ok, erro) => {
      const tempo = setTimeout(() => {
        worker.terminate();
        erro(Error("Leitura 3D excedeu 90 segundos. Exporte o modelo em partes ou use GLB."));
      }, 90000);
      worker.onerror = () => {
        clearTimeout(tempo);
        erro(Error("Não foi possível converter este SketchUp. O original foi preservado."));
      };
      worker.onmessage = (e: MessageEvent<{ erro?: string; glb?: ArrayBuffer }>) => {
        clearTimeout(tempo);
        if (e.data.erro || !e.data.glb) erro(Error(e.data.erro ?? "Modelo vazio."));
        else
          ok(
            new File([e.data.glb], `${arquivo.name.replace(/\.skp(?:\s+\d+)?$/i, "")} · modelo 3D.glb`, {
              type: "model/gltf-binary",
            }),
          );
      };
      worker.postMessage(bytes, [bytes]);
    });
  } finally {
    worker.terminate();
  }
}
