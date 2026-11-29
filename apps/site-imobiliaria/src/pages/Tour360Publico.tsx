/**
 * Tour 360° público do imóvel (`/tour/:codigo?site=`): cômodos navegáveis e planta. Cada abertura soma uma
 * visualização no funil do imóvel (sem dado pessoal).
 */
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { type DadosTour, VisualizadorTour } from "../components/tour360/VisualizadorTour";
import { SITE } from "../lib/api";

export default function Tour360Publico() {
  const { codigo = "" } = useParams();
  const [busca] = useSearchParams();
  const site = busca.get("site") ?? SITE;
  const [tour, setTour] = useState<(DadosTour & { titulo: string }) | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const base = `/api/publico/tour360/${encodeURIComponent(codigo)}`;
  const q = `?site=${encodeURIComponent(site)}`;

  useEffect(() => {
    fetch(`${base}${q}`)
      .then(async (r) => {
        const j = (await r.json().catch(() => ({}))) as { tour?: DadosTour & { titulo: string }; erro?: string };
        if (r.ok && j.tour) {
          setTour(j.tour);
          fetch(`${base}/visualizacao${q}`, { method: "POST" }).catch(() => undefined);
        } else setErro(j.erro ?? "Tour não encontrado.");
      })
      .catch(() => setErro("Sem conexão com o servidor."));
  }, [base, q]);

  return (
    <main style={{ maxWidth: 1100, margin: "24px auto", padding: 16, fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 22 }}>Tour 360° {tour ? `· ${codigo} · ${tour.titulo}` : ""}</h1>
      {erro && <p role="alert">{erro}</p>}
      {tour && (
        <VisualizadorTour
          tour={tour}
          urlArquivo={(id) => `${base}/arquivos/${encodeURIComponent(id)}${q}`}
          altura={520}
        />
      )}
    </main>
  );
}
