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
  const [desenhando, setDesenhando] = useState(false);
  const [temTraco, setTemTraco] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const obterPosicao = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const iniciarTraco = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = obterPosicao(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setDesenhando(true);
    setTemTraco(true);
  };

  const desenhar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = obterPosicao(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const finalizarTraco = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
    `Prezado(a), segue o link para anuência e assinatura digital da Vistoria de Imóvel (${protocolo || "Laudo Oficial"}):\n${linkFinal}\n\nConforme previsto na Lei do Inquilinato (Lei 8.245/91) e Lei 14.063/2020.`,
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
        background: "rgba(15, 23, 42, 0.75)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 9999,
      }}
    >
      <div
        className="op-cartao"
        style={{
          width: "100%",
          maxWidth: "520px",
          background: "#ffffff",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ fontSize: "1.2rem", color: "#0f766e" }}>{titulo}</h2>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "0.85rem" }}>
              {subtitulo || `Assinatura eletrônica na tela do dispositivo (${papel}). Lei 14.063/2020.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.2rem",
              cursor: "pointer",
              color: "#94a3b8",
            }}
          >
            ✕
          </button>
        </div>

        <div className="op-canvas-container">
          <div style={{ fontSize: "0.8rem", color: "#475569", fontWeight: 500 }}>
            ✍️ Assine abaixo com o dedo ou caneta touch:
          </div>
          <canvas
            ref={canvasRef}
            width={460}
            height={180}
            className="op-canvas-assinatura"
            onPointerDown={iniciarTraco}
            onPointerMove={desenhar}
            onPointerUp={finalizarTraco}
            onPointerLeave={finalizarTraco}
          />
          <div style={{ display: "flex", justifyContent: "space-between", width: "100%", maxWidth: "460px" }}>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              {temTraco ? "✓ Traço capturado" : "Aguardando assinatura touch"}
            </span>
            <button
              type="button"
              className="op-botao sec"
              style={{ padding: "3px 8px", fontSize: "0.75rem" }}
              onClick={limpar}
            >
              Limpar tela
            </button>
          </div>
        </div>

        <div className="op-acoes" style={{ marginTop: "8px" }}>
          <button
            type="button"
            className="op-botao"
            disabled={!temTraco || salvando}
            onClick={() => void confirmar()}
            style={{ flex: 1 }}
          >
            {salvando ? "Registrando assinatura…" : "Confirmar Assinatura na Tela"}
          </button>
          <button type="button" className="op-botao sec" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
        </div>

        <div
          style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "12px",
            marginTop: "6px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#334155" }}>
            Ou envie o Link de Anuência para assinatura remota:
          </div>
          <div className="op-acoes">
            <a
              href={linkWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="op-botao"
              style={{
                background: "#25D366",
                borderColor: "#25D366",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.85rem",
              }}
            >
              💬 Enviar Anuência via WhatsApp
            </a>
            <button
              type="button"
              className="op-botao sec"
              onClick={() => void copiarLink()}
              style={{ fontSize: "0.85rem" }}
            >
              {copiado ? "✓ Link Copiado!" : "Copiar Link"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
