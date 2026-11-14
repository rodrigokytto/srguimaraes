import { useState } from "react";
import { enderecoVideo, type MidiaVideo } from "../lib/videos";

export function VideosImovel({ videos }: { videos: MidiaVideo[] }) {
  const [aberto, setAberto] = useState<string | null>(null);
  if (!videos.length) return null;
  return (
    <section className="videos-imovel" aria-labelledby="videos-titulo" id="videos-imovel">
      <div id="videos" style={{ position: "relative", top: "-20px" }} />
      <h2 id="videos-titulo">Conheça cada detalhe em vídeo</h2>
      <p className="nota">Explore os ambientes antes de agendar sua visita.</p>
      <div className="videos-grade">
        {videos.map((v, n) => {
          const midia = enderecoVideo(v.url);
          if (!midia) return null;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: vídeos legados podem repetir URL; o artigo não mantém estado individual.
            <article className="video-imovel" key={`${v.url}-${n}`}>
              <h3>{v.titulo}</h3>
              {v.descricao && <p>{v.descricao}</p>}
              {midia.tipo === "arquivo" ? (
                <>
                  <video
                    controls
                    playsInline
                    preload="none"
                    aria-label={v.titulo}
                    src={midia.url}
                    crossOrigin="anonymous"
                  >
                    <track
                      kind="captions"
                      src={midia.url.replace(/\.mp4$/i, ".vtt")}
                      srcLang="pt-BR"
                      label="Português"
                      default
                    />
                    Seu navegador não reproduz este arquivo. Use o link abaixo.
                  </video>
                  <a href={midia.url} target="_blank" rel="noreferrer">
                    Abrir vídeo completo
                  </a>
                </>
              ) : midia.tipo === "incorporado" ? (
                aberto === v.url ? (
                  <iframe
                    title={v.titulo}
                    src={midia.url}
                    loading="lazy"
                    allow="fullscreen; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <button type="button" className="botao botao-contorno" onClick={() => setAberto(v.url)}>
                    Assistir ao vídeo
                  </button>
                )
              ) : (
                <a href={midia.url} target="_blank" rel="noreferrer">
                  Assistir no site do vídeo
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
