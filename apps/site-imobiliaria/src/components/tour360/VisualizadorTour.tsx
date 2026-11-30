/**
 * Visualizador do tour 360° (Pannellum) com a planta ao lado: o cômodo atual fica destacado na planta e um toque
 * no ponto da planta leva ao cômodo.
 */
import { useEffect, useRef, useState } from "react";
import {
  type ComodoTour,
  carregarPannellum,
  configuracaoTour,
  type PontoTour,
  type VisualizadorPannellum,
} from "./pannellum";

export interface DadosTour {
  comodos: ComodoTour[];
  pontos: PontoTour[];
  comodoInicial: string | null;
  planta: { id: string } | null;
}

export function VisualizadorTour({
  tour,
  urlArquivo,
  aoCriar,
  altura = 420,
}: {
  tour: DadosTour;
  urlArquivo: (id: string) => string;
  aoCriar?: (v: VisualizadorPannellum | null) => void;
  altura?: number;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const visualizador = useRef<VisualizadorPannellum | null>(null);
  const [atual, setAtual] = useState<string | null>(tour.comodoInicial);
  const [erro, setErro] = useState<string | null>(null);
  const chave = JSON.stringify([tour.comodos, tour.pontos, tour.comodoInicial]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: recria o visualizador só quando o roteiro muda (chave).
  useEffect(() => {
    let vivo = true;
    carregarPannellum()
      .then((p) => {
        if (!vivo || !caixa.current) return;
        const v = p.viewer(caixa.current, configuracaoTour(tour.comodos, tour.pontos, tour.comodoInicial, urlArquivo));
        v.on("scenechange", (id) => setAtual(id));
        setAtual(v.getScene());
        visualizador.current = v;
        aoCriar?.(v);
      })
      .catch((e: Error) => setErro(e.message));
    return () => {
      vivo = false;
      visualizador.current?.destroy();
      visualizador.current = null;
      aoCriar?.(null);
    };
  }, [chave]);

  const naPlanta = tour.comodos.filter((c) => c.fotoId && c.x !== null && c.y !== null);
  return (
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
      <div>
        {erro && <p role="alert">{erro}</p>}
        <div ref={caixa} style={{ width: "100%", height: altura, background: "#0f172a", borderRadius: 8 }} />
        <small>
          Visualizador <a href="/licencas/pannellum-MIT.txt">Pannellum (MIT)</a>
        </small>
      </div>
      {tour.planta && (
        <div style={{ position: "relative", alignSelf: "start" }}>
          <img src={urlArquivo(tour.planta.id)} alt="Planta do imóvel" style={{ width: "100%", borderRadius: 8 }} />
          {naPlanta.map((c) => (
            <button
              key={c.id}
              type="button"
              title={c.nome}
              aria-label={`Ir para ${c.nome}`}
              onClick={() => visualizador.current?.loadScene(c.id)}
              style={{
                position: "absolute",
                left: `${(c.x ?? 0) * 100}%`,
                top: `${(c.y ?? 0) * 100}%`,
                transform: "translate(-50%, -50%)",
                width: 22,
                height: 22,
                borderRadius: 999,
                border: "2px solid #fff",
                background: c.id === atual ? "#dc2626" : "#0f766e",
                cursor: "pointer",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
