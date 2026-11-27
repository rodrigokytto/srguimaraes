import { useEffect, useRef, useState } from "react";

interface AssinaturaTouchModalProps {
  titulo: string;
  subtitulo?: string;
  papel: string;
  protocolo?: string;
  urlAnuencia?: string;
  onConfirmar: (dadosAssinatura: { imagemBase64: string }) => void | Promise<void>;
  onCancelar: () => void;
}

export function AssinaturaTouchModal({
  titulo,
  subtitulo,
  papel,
  protocolo,
  urlAnuencia,
  onConfirmar,
  onCancelar,
}: AssinaturaTouchModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [desenhando, setDesenhando] = useState(false);
  const [temTraco, setTemTraco] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  // Inicializa o contexto com alta densidade (Retina display)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Configura traço com suavização
    ctx.strokeStyle = "#121212";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const obterPosicao = (clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  // Pointer Events (Touch, Caneta Stylus, Mouse)
  const iniciarTracoPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignora se não suportado
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#121212";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pos = obterPosicao(e.clientX, e.clientY);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setDesenhando(true);
    setTemTraco(true);
  };

  const desenharPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = obterPosicao(e.clientX, e.clientY);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const finalizarTracoPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    e.preventDefault();
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignora
    }
    setDesenhando(false);
  };

  // Touch Events Fallback para WebViews restritas (ex: Safari iOS / Apps móveis)
  const iniciarTracoTouch = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length !== 1) return;
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#121212";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pos = obterPosicao(touch.clientX, touch.clientY);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setDesenhando(true);
    setTemTraco(true);
  };

  const desenharTouch = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!desenhando || e.touches.length !== 1) return;
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = obterPosicao(touch.clientX, touch.clientY);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const finalizarTracoTouch = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    e.preventDefault();
    setDesenhando(false);
  };

  const limpar = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setTemTraco(false);
  };

  const confirmar = async () => {
    if (!temTraco) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSalvando(true);
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
      await onConfirmar({ imagemBase64: base64 });
    } finally {
      setSalvando(false);
    }
  };

  const linkFinal = urlAnuencia || (typeof window !== "undefined" ? window.location.href : "");
  const textoWhatsApp = encodeURIComponent(
    `Prezado(a), segue o link para anuência e assinatura digital da Gama Patrimonial (${protocolo || "Instrumento Oficial"}):\n${linkFinal}\n\nConforme previsto na Lei 14.063/2020 e Lei 8.245/91.`,
  );
  const linkWhatsApp = `https://api.whatsapp.com/send?text=${textoWhatsApp}`;

  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(linkFinal);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {
      // fallback
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(18, 18, 18, 0.8)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "12px",
        zIndex: 99999,
      }}
    >
      <div
        className="op-cartao"
        ref={containerRef}
        style={{
          width: "100%",
          maxWidth: "500px",
          background: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          maxHeight: "94vh",
          overflowY: "auto",
          padding: "20px",
          border: "1px solid #C6A15B40",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            borderBottom: "1px solid #f1f5f9",
            paddingBottom: "12px",
            marginBottom: "14px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "1.2rem" }}>✍️</span>
              <h2 style={{ fontSize: "1.15rem", color: "#121212", margin: 0, fontWeight: 700 }}>{titulo}</h2>
            </div>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "0.82rem" }}>
              {subtitulo || `Assinatura manuscrita na tela (${papel}) · Lei 14.063/2020 · Gama Patrimonial`}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            style={{
              background: "#f1f5f9",
              border: "none",
              fontSize: "1.1rem",
              cursor: "pointer",
              color: "#64748b",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>

        <div
          className="op-canvas-container"
          style={{
            background: "#fafaf9",
            border: "1px dashed #C6A15B",
            borderRadius: "8px",
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              fontSize: "0.82rem",
              color: "#1c1917",
              fontWeight: 600,
              marginBottom: "6px",
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span>Trace sua assinatura com o dedo ou caneta stylus:</span>
            <span style={{ fontSize: "0.75rem", color: temTraco ? "#16a34a" : "#a8a29e", fontWeight: 700 }}>
              {temTraco ? "✓ Traço capturado" : "Aguardando escrita"}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={460}
            height={190}
            className="op-canvas-assinatura"
            style={{
              touchAction: "none",
              background: "#ffffff",
              border: "1px solid #e7e5e4",
              borderRadius: "6px",
              cursor: "crosshair",
              width: "100%",
              maxWidth: "460px",
              height: "190px",
              boxShadow: "inset 0 1px 3px rgba(0,0,0,0.06)",
            }}
            onPointerDown={iniciarTracoPointer}
            onPointerMove={desenharPointer}
            onPointerUp={finalizarTracoPointer}
            onPointerLeave={finalizarTracoPointer}
            onTouchStart={iniciarTracoTouch}
            onTouchMove={desenharTouch}
            onTouchEnd={finalizarTracoTouch}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              width: "100%",
              marginTop: "8px",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: "0.72rem", color: "#78716c" }}>
              Ambiente seguro Gama Patrimonial · PAdES / Lei 14.063
            </span>
            <button
              type="button"
              className="op-botao sec"
              style={{
                padding: "4px 10px",
                fontSize: "0.75rem",
                background: "#f5f5f4",
                border: "1px solid #d6d3d1",
                borderRadius: "4px",
                cursor: "pointer",
              }}
              onClick={limpar}
            >
              🔄 Limpar traço
            </button>
          </div>
        </div>

        <div className="op-acoes" style={{ marginTop: "14px", display: "flex", gap: "10px" }}>
          <button
            type="button"
            className="op-botao"
            disabled={!temTraco || salvando}
            onClick={() => void confirmar()}
            style={{
              flex: 1,
              background: temTraco ? "#121212" : "#a8a29e",
              color: "#C6A15B",
              border: "1px solid #C6A15B",
              fontWeight: 700,
              padding: "10px 16px",
              borderRadius: "6px",
              cursor: temTraco && !salvando ? "pointer" : "not-allowed",
              fontSize: "0.9rem",
              transition: "all 0.2s",
            }}
          >
            {salvando ? "Registrando assinatura criptográfica…" : "✓ Confirmar Assinatura Touch"}
          </button>
          <button
            type="button"
            className="op-botao sec"
            onClick={onCancelar}
            disabled={salvando}
            style={{
              padding: "10px 14px",
              borderRadius: "6px",
              border: "1px solid #d6d3d1",
              background: "#f5f5f4",
              color: "#444",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
        </div>

        <div
          style={{
            borderTop: "1px solid #e7e5e4",
            paddingTop: "12px",
            marginTop: "14px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "#44403c" }}>
            Ou envie o Link de Anuência para o signatário assinar remotamente no celular:
          </div>
          <div className="op-acoes" style={{ display: "flex", gap: "8px" }}>
            <a
              href={linkWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="op-botao"
              style={{
                flex: 1,
                background: "#25D366",
                color: "#ffffff",
                border: "none",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                fontSize: "0.82rem",
                fontWeight: 600,
                borderRadius: "6px",
                padding: "8px 12px",
              }}
            >
              💬 WhatsApp
            </a>
            <button
              type="button"
              className="op-botao sec"
              onClick={() => void copiarLink()}
              style={{
                flex: 1,
                fontSize: "0.82rem",
                padding: "8px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                background: copiado ? "#f0fdf4" : "#f8fafc",
                color: copiado ? "#166534" : "#334155",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {copiado ? "✓ Link Copiado!" : "📋 Copiar Link"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
