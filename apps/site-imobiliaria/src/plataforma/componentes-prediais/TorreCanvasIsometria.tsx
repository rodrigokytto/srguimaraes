import { Building2, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ItemLajeVertical } from "./tipos-prediais";

interface PropsTorreCanvas {
  numPavimentos: number;
  numSubsolos: number;
  pavimentoSelecionado: number;
  onSelecionarPavimento?: (nivel: number) => void;
  lajes?: ItemLajeVertical[];
  modoVisualizacaoPadrao?: "solido" | "esqueleto" | "cronograma4d";
}

export function TorreCanvasIsometria({
  numPavimentos,
  numSubsolos,
  pavimentoSelecionado,
  onSelecionarPavimento: _onSelecionarPavimento,
  lajes = [],
  modoVisualizacaoPadrao = "cronograma4d",
}: PropsTorreCanvas) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [anguloRotacao, setAnguloRotacao] = useState<number>(38);
  const [modo, setModo] = useState<"solido" | "esqueleto" | "cronograma4d">(modoVisualizacaoPadrao);
  const [zoom, _setZoom] = useState<number>(1.0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Retina display resolution
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = canvas.clientWidth || 360;
    const displayHeight = canvas.clientHeight || 280;

    canvas.width = displayWidth * dpr;
    canvas.height = displayHeight * dpr;
    ctx.scale(dpr, dpr);

    const largura = displayWidth;
    const altura = displayHeight;

    ctx.clearRect(0, 0, largura, altura);

    const radRot = (anguloRotacao * Math.PI) / 180;
    const radInc = (25 * Math.PI) / 180;
    const cosRot = Math.cos(radRot);
    const sinRot = Math.sin(radRot);
    const sinInc = Math.sin(radInc);

    const centroX = largura / 2;
    const centroY = altura * 0.78;

    const proj = (x: number, y: number, z: number): [number, number] => {
      const rx = (x * cosRot - y * sinRot) * zoom;
      const ry = (x * sinRot + y * cosRot) * zoom;
      const px = centroX + rx;
      const py = centroY - ry * sinInc - z * 0.82 * zoom;
      return [px, py];
    };

    // Grade do Terreno / Fundação (Grid sutil)
    ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
    ctx.lineWidth = 1;
    for (let g = -120; g <= 120; g += 30) {
      const [x1, y1] = proj(g, -120, 0);
      const [x2, y2] = proj(g, 120, 0);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const [x3, y3] = proj(-120, g, 0);
      const [x4, y4] = proj(120, g, 0);
      ctx.beginPath();
      ctx.moveTo(x3, y3);
      ctx.lineTo(x4, y4);
      ctx.stroke();
    }

    // Linha do Nível Zero / Guia do Terreno Natural
    ctx.strokeStyle = "rgba(224, 83, 26, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    const [t1x, t1y] = proj(-110, 0, 0);
    const [t2x, t2y] = proj(110, 0, 0);
    ctx.beginPath();
    ctx.moveTo(t1x, t1y);
    ctx.lineTo(t2x, t2y);
    ctx.stroke();
    ctx.setLineDash([]);

    const w = 52;
    const d = 38;
    const totalAndares = numPavimentos + numSubsolos + 1;
    const hAndar = Math.max(7, Math.min(13, 210 / (totalAndares || 1)));

    // 1. Subsolos de Garagem (Z negativo)
    for (let s = numSubsolos; s >= 1; s--) {
      const zBase = -s * hAndar;
      const zTopo = -(s - 1) * hAndar;
      const isSel = pavimentoSelecionado === -s;

      let corFace = "rgba(30, 41, 59, 0.85)";
      let corBorda = isSel ? "#E0531A" : "rgba(100, 116, 139, 0.5)";

      if (isSel) {
        corFace = "rgba(224, 83, 26, 0.85)";
      } else if (modo === "cronograma4d") {
        corFace = "rgba(16, 185, 129, 0.65)"; // Concretado
        corBorda = "#059669";
      }

      ctx.fillStyle = corFace;
      ctx.strokeStyle = corBorda;
      ctx.lineWidth = isSel ? 2.5 : 1;

      // Faces dos subsolos
      const [p1x, p1y] = proj(-w, -d, zBase);
      const [p2x, p2y] = proj(w, -d, zBase);
      const [p3x, p3y] = proj(w, d, zBase);
      const [_p4x, _p4y] = proj(-w, d, zBase);

      const [t1px, t1py] = proj(-w, -d, zTopo);
      const [t2px, t2py] = proj(w, -d, zTopo);
      const [t3px, t3py] = proj(w, d, zTopo);
      const [_t4px, _t4py] = proj(-w, d, zTopo);

      // Face frontal
      ctx.beginPath();
      ctx.moveTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.lineTo(t3px, t3py);
      ctx.lineTo(t2px, t2py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Face lateral
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(t2px, t2py);
      ctx.lineTo(t1px, t1py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Núcleo Rígido / Shaft de Elevadores (Caixa central de concreto)
    const cw = 14;
    const cd = 12;
    const zTopoTotal = (numPavimentos + 1) * hAndar;

    if (modo === "esqueleto" || modo === "cronograma4d") {
      ctx.strokeStyle = "rgba(245, 158, 11, 0.35)";
      ctx.lineWidth = 1;
      const [c1x, c1y] = proj(-cw, -cd, 0);
      const [c2x, c2y] = proj(cw, -cd, 0);
      const [c3x, c3y] = proj(cw, cd, 0);
      const [c4x, c4y] = proj(-cw, cd, 0);

      const [ct1x, ct1y] = proj(-cw, -cd, zTopoTotal);
      const [ct2x, ct2y] = proj(cw, -cd, zTopoTotal);
      const [ct3x, ct3y] = proj(cw, cd, zTopoTotal);
      const [ct4x, ct4y] = proj(-cw, cd, zTopoTotal);

      ctx.beginPath();
      ctx.moveTo(c1x, c1y);
      ctx.lineTo(ct1x, ct1y);
      ctx.moveTo(c2x, c2y);
      ctx.lineTo(ct2x, ct2y);
      ctx.moveTo(c3x, c3y);
      ctx.lineTo(ct3x, ct3y);
      ctx.moveTo(c4x, c4y);
      ctx.lineTo(ct4x, ct4y);
      ctx.stroke();
    }

    // 3. Pavimentos Superiores (Térreo ao Barrilete)
    for (let p = 0; p <= numPavimentos; p++) {
      const zBase = p * hAndar;
      const zTopo = (p + 1) * hAndar - 1.2;
      const isSel = pavimentoSelecionado === p;

      // Status do cronograma
      const lajeInfo = lajes.find((l) => l.nivel === p);
      const statusLaje =
        lajeInfo?.status ??
        (p <= Math.floor(numPavimentos * 0.45)
          ? "concluido"
          : p === Math.floor(numPavimentos * 0.45) + 1
            ? "em_execucao"
            : "programado");

      let corFace = "rgba(15, 23, 42, 0.85)";
      let corLaje = "#334155";
      let corBorda = isSel ? "#fed7aa" : "rgba(100, 116, 139, 0.5)";

      if (isSel) {
        corFace = "rgba(224, 83, 26, 0.9)";
        corLaje = "#ea580c";
        corBorda = "#ffffff";
      } else if (modo === "cronograma4d") {
        if (statusLaje === "concluido") {
          corFace = "rgba(16, 185, 129, 0.6)";
          corLaje = "#059669";
          corBorda = "#10b981";
        } else if (statusLaje === "em_execucao") {
          corFace = "rgba(245, 158, 11, 0.75)";
          corLaje = "#d97706";
          corBorda = "#f59e0b";
        } else {
          corFace = "rgba(30, 41, 59, 0.45)";
          corLaje = "#1e293b";
          corBorda = "rgba(71, 85, 105, 0.4)";
        }
      } else if (modo === "esqueleto") {
        corFace = isSel ? "rgba(224, 83, 26, 0.4)" : "rgba(15, 23, 42, 0.15)";
        corBorda = isSel ? "#E0531A" : "rgba(148, 163, 184, 0.45)";
      }

      ctx.fillStyle = corFace;
      ctx.strokeStyle = corBorda;
      ctx.lineWidth = isSel ? 2.5 : 1;

      // Face Frontal do Andar
      const [f1x, f1y] = proj(w, -d, zBase);
      const [f2x, f2y] = proj(w, d, zBase);
      const [f3x, f3y] = proj(w, d, zTopo);
      const [f4x, f4y] = proj(w, -d, zTopo);

      ctx.beginPath();
      ctx.moveTo(f1x, f1y);
      ctx.lineTo(f2x, f2y);
      ctx.lineTo(f3x, f3y);
      ctx.lineTo(f4x, f4y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Esquadrias / Janelas simuladas se não for esqueleto
      if (modo !== "esqueleto" && !isSel) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
        for (let j = -d + 6; j < d - 6; j += 14) {
          const [j1x, j1y] = proj(w + 0.5, j, zBase + 2);
          const [j2x, j2y] = proj(w + 0.5, j + 8, zBase + 2);
          const [j3x, j3y] = proj(w + 0.5, j + 8, zTopo - 2);
          const [j4x, j4y] = proj(w + 0.5, j, zTopo - 2);
          ctx.beginPath();
          ctx.moveTo(j1x, j1y);
          ctx.lineTo(j2x, j2y);
          ctx.lineTo(j3x, j3y);
          ctx.lineTo(j4x, j4y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Face Lateral do Andar
      const [l1x, l1y] = proj(-w, -d, zBase);
      const [l2x, l2y] = proj(w, -d, zBase);
      const [l3x, l3y] = proj(w, -d, zTopo);
      const [l4x, l4y] = proj(-w, -d, zTopo);

      ctx.fillStyle = isSel ? "rgba(194, 65, 12, 0.85)" : corFace;
      ctx.beginPath();
      ctx.moveTo(l1x, l1y);
      ctx.lineTo(l2x, l2y);
      ctx.lineTo(l3x, l3y);
      ctx.lineTo(l4x, l4y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Laje Maciça de Topo do Pavimento
      const [t1x, t1y] = proj(-w, -d, zTopo);
      const [t2x, t2y] = proj(w, -d, zTopo);
      const [t3x, t3y] = proj(w, d, zTopo);
      const [t4x, t4y] = proj(-w, d, zTopo);

      ctx.fillStyle = corLaje;
      ctx.beginPath();
      ctx.moveTo(t1x, t1y);
      ctx.lineTo(t2x, t2y);
      ctx.lineTo(t3x, t3y);
      ctx.lineTo(t4x, t4y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Indicador luminoso de seleção no andar ativo
      if (isSel) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 9px sans-serif";
        ctx.fillText(`NÍVEL +${p}`, t3x + 6, t3y + 3);
      }
    }

    // 4. Grua Ascensional de Obra no Rooftop
    const zGruaBase = (numPavimentos + 1) * hAndar;
    const [grBaseX, grBaseY] = proj(-w - 10, 0, 0);
    const [grTopoX, grTopoY] = proj(-w - 10, 0, zGruaBase + 36);

    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(grBaseX, grBaseY);
    ctx.lineTo(grTopoX, grTopoY);
    ctx.stroke();

    // Braço da grua (lança e contra-lança)
    const [br1x, br1y] = proj(-w - 32, 0, zGruaBase + 36);
    const [br2x, br2y] = proj(w + 24, 0, zGruaBase + 36);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(br1x, br1y);
    ctx.lineTo(br2x, br2y);
    ctx.stroke();

    // Tirantes e Cabo com Gancho
    const [tirX, tirY] = proj(-w - 10, 0, zGruaBase + 44);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(245, 158, 11, 0.7)";
    ctx.beginPath();
    ctx.moveTo(br1x, br1y);
    ctx.lineTo(tirX, tirY);
    ctx.lineTo(br2x, br2y);
    ctx.stroke();

    // Cabo de aço vertical da grua pendurado
    const [caboX, caboY] = proj(w + 5, 0, zGruaBase + 36);
    const [ganchoX, ganchoY] = proj(w + 5, 0, zGruaBase + 12);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(caboX, caboY);
    ctx.lineTo(ganchoX, ganchoY);
    ctx.stroke();

    // Gancho
    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.arc(ganchoX, ganchoY, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }, [numPavimentos, numSubsolos, pavimentoSelecionado, anguloRotacao, modo, zoom, lajes]);

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #090e17 0%, #0f172a 100%)",
        borderRadius: "14px",
        padding: "16px",
        border: "1px solid rgba(224, 83, 26, 0.25)",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
      }}
    >
      {/* Barra de Ferramentas Superior do Canvas */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 800,
              color: "#f8fafc",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Building2 size={14} color="#E0531A" />
            BIM 4D Isométrico
          </span>
          <span
            style={{
              fontSize: "10px",
              background: "rgba(224, 83, 26, 0.2)",
              color: "#fb923c",
              border: "1px solid rgba(224, 83, 26, 0.35)",
              padding: "2px 7px",
              borderRadius: "4px",
              fontWeight: 700,
            }}
          >
            {anguloRotacao}° Órbita
          </span>
        </div>

        {/* Seletor de Modo */}
        <div
          style={{
            display: "inline-flex",
            background: "rgba(30, 41, 59, 0.8)",
            padding: "2px",
            borderRadius: "6px",
            gap: "2px",
          }}
        >
          <button
            type="button"
            onClick={() => setModo("cronograma4d")}
            title="Avanço 4D (Concluído/Execução/Programado)"
            style={{
              background: modo === "cronograma4d" ? "#E0531A" : "transparent",
              color: modo === "cronograma4d" ? "#ffffff" : "#94a3b8",
              border: "none",
              padding: "3px 8px",
              borderRadius: "4px",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            4D
          </button>
          <button
            type="button"
            onClick={() => setModo("solido")}
            title="Sólido Arquitetônico com Vidros"
            style={{
              background: modo === "solido" ? "#E0531A" : "transparent",
              color: modo === "solido" ? "#ffffff" : "#94a3b8",
              border: "none",
              padding: "3px 8px",
              borderRadius: "4px",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            BIM
          </button>
          <button
            type="button"
            onClick={() => setModo("esqueleto")}
            title="Esqueleto Estrutural & Pilares"
            style={{
              background: modo === "esqueleto" ? "#E0531A" : "transparent",
              color: modo === "esqueleto" ? "#ffffff" : "#94a3b8",
              border: "none",
              padding: "3px 8px",
              borderRadius: "4px",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Raio-X
          </button>
        </div>
      </div>

      {/* Canvas Element */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "260px",
          background: "radial-gradient(circle at 50% 40%, #1e293b 0%, #080d16 100%)",
          borderRadius: "10px",
          overflow: "hidden",
          border: "1px solid rgba(255, 255, 255, 0.05)",
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            cursor: "grab",
          }}
        />

        {/* Legenda Flutuante Minimalista */}
        <div
          style={{
            position: "absolute",
            bottom: "8px",
            left: "8px",
            display: "flex",
            gap: "8px",
            fontSize: "9px",
            color: "#cbd5e1",
            background: "rgba(15, 23, 42, 0.85)",
            padding: "4px 8px",
            borderRadius: "4px",
            backdropFilter: "blur(4px)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#10b981" }} /> Concretado
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#f59e0b" }} /> Em Execução
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#E0531A" }} /> Selecionado (
            {pavimentoSelecionado >= 0 ? `+${pavimentoSelecionado}` : pavimentoSelecionado})
          </span>
        </div>
      </div>

      {/* Controles de Rotação e Zoom */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
        <button
          type="button"
          onClick={() => setAnguloRotacao((prev) => (prev - 15 + 360) % 360)}
          style={{
            background: "rgba(255,255,255,0.08)",
            color: "#e2e8f0",
            border: "none",
            borderRadius: "6px",
            padding: "4px 8px",
            cursor: "pointer",
            fontSize: "11px",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <RotateCw size={12} /> -15°
        </button>

        <input
          type="range"
          min={0}
          max={90}
          value={anguloRotacao}
          onChange={(e) => setAnguloRotacao(Number(e.target.value))}
          style={{ flex: 1, accentColor: "#E0531A", cursor: "ew-resize" }}
        />

        <button
          type="button"
          onClick={() => setAnguloRotacao((prev) => (prev + 15) % 360)}
          style={{
            background: "rgba(255,255,255,0.08)",
            color: "#e2e8f0",
            border: "none",
            borderRadius: "6px",
            padding: "4px 8px",
            cursor: "pointer",
            fontSize: "11px",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          +15° <RotateCw size={12} />
        </button>
      </div>
    </div>
  );
}
export default TorreCanvasIsometria;
