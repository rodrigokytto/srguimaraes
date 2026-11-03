import { useEffect, useState } from "react";
import { ajustarFoto, type MargensFoto } from "../lib/ajustar-foto";
export default function FotoDocumento({
  original,
  ocupado,
  aoLer,
}: {
  original: File;
  ocupado: boolean;
  aoLer: (leitura: File) => Promise<void>;
}) {
  const [abrir, setAbrir] = useState(false),
    [giro, setGiro] = useState(0),
    [margens, setMargens] = useState<MargensFoto>({ superior: 0, inferior: 0, esquerda: 0, direita: 0 }),
    [previa, setPrevia] = useState<File | null>(null),
    [url, setUrl] = useState(""),
    [gerando, setGerando] = useState(false),
    [erro, setErro] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(previa ?? original);
    setUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [previa, original]);
  async function preparar() {
    setGerando(true);
    setErro("");
    try {
      setPrevia(await ajustarFoto(original, giro, margens));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha no ajuste.");
    } finally {
      setGerando(false);
    }
  }
  return (
    <section className="foto-documento">
      <button type="button" disabled={ocupado} onClick={() => setAbrir(!abrir)}>
        {abrir ? "Fechar ajustes da foto" : "Conferir e ajustar foto para leitura"}
      </button>
      <p>Original preservado: {original.name}</p>
      {abrir && (
        <>
          <p>
            A cópia ajustada serve para repetir a leitura. O original é preservado para arquivamento privado. Não use
            recortes que escondam informações relevantes.
          </p>
          <figure>
            <img
              src={url}
              alt="Prévia local do documento selecionado"
              style={{ maxWidth: "100%", maxHeight: 360, objectFit: "contain" }}
            />
            <figcaption>{previa ? "Cópia de leitura ajustada" : "Original preservado"}</figcaption>
          </figure>
          <button
            type="button"
            disabled={ocupado || gerando}
            onClick={() => {
              setGiro((g) => (g + 90) % 360);
              setPrevia(null);
            }}
          >
            Girar 90 graus
          </button>
          <p>Rotação selecionada: {giro}°. Gere a prévia para conferir.</p>
          {(Object.keys(margens) as (keyof MargensFoto)[]).map((k) => (
            <label key={k}>
              Margem {k}: {margens[k]}%
              <input
                aria-label={`Margem ${k} (%)`}
                type="range"
                min="0"
                max="30"
                value={margens[k]}
                disabled={ocupado || gerando}
                onChange={(e) => {
                  setMargens({ ...margens, [k]: Number(e.target.value) });
                  setPrevia(null);
                }}
              />
            </label>
          ))}
          <div className="pwa-acoes">
            <button type="button" disabled={ocupado || gerando} onClick={() => void preparar()}>
              {gerando ? "Preparando…" : "Gerar prévia dos ajustes"}
            </button>
            <button type="button" disabled={ocupado || gerando || !previa} onClick={() => previa && void aoLer(previa)}>
              Usar ajustes e repetir leitura
            </button>
          </div>
          {erro && <p role="alert">{erro}</p>}
        </>
      )}
    </section>
  );
}
