import { createFile, MP4BoxBuffer } from "mp4box";

self.onmessage = (e: MessageEvent<ArrayBuffer>) => {
  try {
    if (e.data.byteLength > 500 * 1024 * 1024) throw Error("Arquivo acima de 500 MB.");
    const arquivo = createFile(false);
    let pronto = false;
    arquivo.onError = () => {
      pronto = true;
      self.postMessage({ erro: "Não foi possível ler o MP4. Confira o arquivo original." });
    };
    arquivo.onReady = (info) => {
      pronto = true;
      const v = info.videoTracks[0];
      if (!v?.video || !v.duration || !v.timescale) {
        self.postMessage({ erro: "MP4 sem trilha de vídeo válida." });
        return;
      }
      const duracao = v.duration / v.timescale;
      self.postMessage({
        largura: v.video.width,
        altura: v.video.height,
        duracao,
        fps: v.nb_samples / duracao,
        codec: v.codec,
      });
    };
    arquivo.appendBuffer(MP4BoxBuffer.fromArrayBuffer(e.data, 0));
    arquivo.flush();
    if (!pronto) self.postMessage({ erro: "O MP4 está incompleto ou não contém metadados legíveis." });
  } catch {
    self.postMessage({ erro: "Não foi possível analisar este vídeo." });
  }
};
