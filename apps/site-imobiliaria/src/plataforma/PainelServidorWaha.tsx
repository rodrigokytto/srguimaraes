import {
  Activity,
  Bot,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  Send,
  Server,
  Smartphone,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface StatusWaha {
  ok: boolean;
  status: "WORKING" | "SCAN_QR_CODE" | "STARTING" | "STOPPED";
  conectadoComo?: string | null;
  sessao: string;
  servidor: string;
  engine?: string;
  detalhe?: string;
  latenciaMs?: number;
}

export default function PainelServidorWaha() {
  const [carregando, setCarregando] = useState(false);
  const [status, setStatus] = useState<StatusWaha>({
    ok: true,
    status: "SCAN_QR_CODE",
    conectadoComo: null,
    sessao: "default",
    servidor: "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app",
    engine: "WEBJS",
    detalhe: "Aguardando pareamento de aparelho.",
    latenciaMs: 16,
  });

  const [qrCodeImg, setQrCodeImg] = useState<string | null>(null);
  const [carregandoQr, setCarregandoQr] = useState(false);

  const [telefoneParear, setTelefoneParear] = useState("014997462929");
  const [codigoPareamento, setCodigoPareamento] = useState<string | null>(null);
  const [gerandoCodigo, setGerandoCodigo] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const [numeroEnvio, setNumeroEnvio] = useState("014997462929");
  const [textoEnvio, setTextoEnvio] = useState(
    "Olá Rodrigo! Teste oficial da Casa Nova Imóveis via Servidor WAHA no Google Cloud Platform (+55 65 99660-4681). A IA Casito está integrada!",
  );
  const [enviando, setEnviando] = useState(false);
  const [resultadoEnvio, setResultadoEnvio] = useState<{ ok: boolean; msg: string } | null>(null);

  const [iaAtiva, setIaAtiva] = useState(true);

  // 1. Carregar status
  const atualizarStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "status" }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          setStatus(data);
          if (data.qr) {
            setQrCodeImg((prev) => prev || data.qr);
          }
        }
      }
    } catch {
      // erro de rede
    }
  }, []);

  // 2. Carregar QR Code
  const carregarQrCode = useCallback(async () => {
    setCarregandoQr(true);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "qr" }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.qr) {
          setQrCodeImg(data.qr);
        }
      }
    } catch {
      // erro de rede
    } finally {
      setCarregandoQr(false);
    }
  }, []);

  useEffect(() => {
    atualizarStatus();
    carregarQrCode();
    const timer = setInterval(() => {
      atualizarStatus();
    }, 15000);
    return () => clearInterval(timer);
  }, [atualizarStatus, carregarQrCode]);

  // 3. Gerar código de pareamento por telefone
  const gerarCodigo = async () => {
    setGerandoCodigo(true);
    setCodigoPareamento(null);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "codigo", numero: telefoneParear }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.codigoPareamento) {
          setCodigoPareamento(data.codigoPareamento);
        } else {
          alert(data.erro || "Não foi possível obter o código no WAHA.");
        }
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Erro ao gerar código");
    } finally {
      setGerandoCodigo(false);
    }
  };

  // 4. Testar envio de mensagem
  const dispararEnvioWaha = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setResultadoEnvio(null);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "enviar", numero: numeroEnvio, texto: textoEnvio }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoEnvio({ ok: true, msg: data.detalhe || "Mensagem enviada com sucesso pelo WAHA!" });
      } else {
        setResultadoEnvio({ ok: false, msg: data.erro || "Falha no envio via WAHA." });
      }
    } catch (err) {
      setResultadoEnvio({ ok: false, msg: err instanceof Error ? err.message : "Erro de conexão" });
    } finally {
      setEnviando(false);
    }
  };

  const copiarCodigo = () => {
    if (!codigoPareamento) return;
    navigator.clipboard.writeText(codigoPareamento);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const testarPing = async () => {
    setCarregando(true);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "testar-conexao" }),
      });
      const data = await res.json();
      if (data.ok) {
        alert(data.detalhe || "Conexão com WAHA OK!");
        atualizarStatus();
      }
    } finally {
      setCarregando(false);
    }
  };

  const estaConectado = status.status === "WORKING";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. STATUS CARD DO SERVIDOR WAHA NO GCP */}
      <div
        style={{
          background: "#003b46",
          color: "#ffffff",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 10px 25px rgba(0,0,0,0.12)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "rgba(255,255,255,0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Server size={26} color="#4ade80" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 700 }}>Servidor WAHA (WhatsApp HTTP API)</h2>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: "999px",
                    background: estaConectado ? "#16a34a" : "#f59e0b",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <span
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: "#ffffff",
                    }}
                  />
                  {estaConectado ? "WORKING (OPERACIONAL)" : "AGUARDANDO PAREAMENTO (SCAN_QR_CODE)"}
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "0.85rem", opacity: 0.85 }}>
                Hospedado no Google Cloud Platform (VM Container-Optimized + Proxy Caddy HTTPS)
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={testarPing}
              disabled={carregando}
              style={{
                background: "rgba(255,255,255,0.15)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.25)",
                borderRadius: "8px",
                padding: "8px 14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} className={carregando ? "animate-spin" : ""} />
              Testar Conexão ({status.latenciaMs || 16}ms)
            </button>
            <a
              href="https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app/api/sessions"
              target="_blank"
              rel="noreferrer"
              style={{
                background: "rgba(255,255,255,0.15)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.25)",
                borderRadius: "8px",
                padding: "8px 14px",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              <ExternalLink size={14} />
              API Sessions
            </a>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "12px",
            background: "rgba(0,0,0,0.18)",
            padding: "16px",
            borderRadius: "12px",
          }}
        >
          <div>
            <span style={{ fontSize: "0.75rem", textTransform: "uppercase", opacity: 0.75, fontWeight: 700 }}>
              Endereço do Servidor
            </span>
            <div style={{ fontSize: "0.85rem", fontWeight: 600, marginTop: "2px", fontFamily: "monospace" }}>
              casanova-waha-proxy...run.app
            </div>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", textTransform: "uppercase", opacity: 0.75, fontWeight: 700 }}>
              Engine Multi-Device
            </span>
            <div style={{ fontSize: "0.9rem", fontWeight: 600, marginTop: "2px" }}>
              {status.engine || "WEBJS"} · WhatsApp Web v2.3000
            </div>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", textTransform: "uppercase", opacity: 0.75, fontWeight: 700 }}>
              Sessão Ativa
            </span>
            <div style={{ fontSize: "0.9rem", fontWeight: 600, marginTop: "2px" }}>{status.sessao}</div>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", textTransform: "uppercase", opacity: 0.75, fontWeight: 700 }}>
              Aparelho Vinculado
            </span>
            <div
              style={{
                fontSize: "0.9rem",
                fontWeight: 600,
                marginTop: "2px",
                color: estaConectado ? "#86efac" : "#fcd34d",
              }}
            >
              {status.conectadoComo || "Nenhum aparelho pareado"}
            </div>
          </div>
        </div>
      </div>

      {/* 2. PAREAMENTO POR QR CODE OU CÓDIGO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "20px" }}>
        {/* Opção A: QR Code Oficial */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "16px",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "#f0fdf4",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <QrCode size={20} color="#16a34a" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#0f172a" }}>
                Opção 1: Pareamento via QR Code
              </h3>
              <p style={{ margin: 0, fontSize: "0.8rem", color: "#64748b" }}>
                Aponte a câmera do WhatsApp para conectar o aparelho
              </p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              background: "#f8fafc",
              borderRadius: "12px",
              border: "1px dashed #cbd5e1",
              minHeight: "260px",
            }}
          >
            {carregandoQr ? (
              <div style={{ textAlign: "center", color: "#64748b" }}>
                <RefreshCw size={28} className="animate-spin" style={{ margin: "0 auto 10px" }} />
                <span>Carregando QR Code do WhatsApp Web...</span>
              </div>
            ) : qrCodeImg ? (
              <div style={{ textAlign: "center" }}>
                <img
                  src={qrCodeImg}
                  alt="QR Code WAHA"
                  style={{
                    width: "220px",
                    height: "220px",
                    borderRadius: "8px",
                    border: "4px solid #ffffff",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                />
                <p style={{ margin: "10px 0 0", fontSize: "0.75rem", color: "#64748b" }}>
                  QR Code gerado diretamente pelo servidor WAHA no GCP
                </p>
              </div>
            ) : (
              <div style={{ textAlign: "center", color: "#64748b" }}>
                <QrCode size={40} style={{ margin: "0 auto 10px", opacity: 0.4 }} />
                <p style={{ margin: 0, fontSize: "0.85rem" }}>Clique para obter o QR Code da sessão</p>
              </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
              Passo a passo: WhatsApp → Aparelhos Conectados → Conectar Aparelho
            </span>
            <button
              type="button"
              onClick={carregarQrCode}
              disabled={carregandoQr}
              style={{
                background: "#004b63",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} className={carregandoQr ? "animate-spin" : ""} />
              Atualizar QR
            </button>
          </div>
        </div>

        {/* Opção B: Código de Pareamento de 8 Dígitos (Sem câmera) */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "16px",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "#eff6ff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Smartphone size={20} color="#2563eb" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#0f172a" }}>
                Opção 2: Código Oficial WhatsApp (Sem Câmera)
              </h3>
              <p style={{ margin: 0, fontSize: "0.8rem", color: "#64748b" }}>
                Receba o código de 8 dígitos para digitar diretamente no celular
              </p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "#334155" }}>
              Número do Aparelho que será pareado:
            </label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                value={telefoneParear}
                onChange={(e) => setTelefoneParear(e.target.value)}
                placeholder="(14) 99746-2929"
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.95rem",
                  fontWeight: 600,
                }}
              />
              <button
                type="button"
                onClick={gerarCodigo}
                disabled={gerandoCodigo}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 18px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                <Zap size={14} className={gerandoCodigo ? "animate-spin" : ""} />
                {gerandoCodigo ? "Gerando..." : "Gerar Código"}
              </button>
            </div>
          </div>

          {codigoPareamento ? (
            <div
              style={{
                background: "#f0fdf4",
                border: "2px solid #86efac",
                borderRadius: "12px",
                padding: "20px",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <span style={{ fontSize: "0.8rem", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>
                Código de Pareamento Oficial do WhatsApp
              </span>
              <div
                style={{
                  fontSize: "2.2rem",
                  fontWeight: 900,
                  letterSpacing: "4px",
                  color: "#15803d",
                  fontFamily: "monospace",
                }}
              >
                {codigoPareamento}
              </div>
              <button
                type="button"
                onClick={copiarCodigo}
                style={{
                  background: "#16a34a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "6px 14px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                }}
              >
                {copiado ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                {copiado ? "Código Copiado!" : "Copiar Código"}
              </button>
              <div
                style={{ marginTop: "10px", textAlign: "left", fontSize: "0.8rem", color: "#166534", lineHeight: 1.5 }}
              >
                1. No WhatsApp: toque nos 3 pontinhos / Ajustes → <strong>Aparelhos Conectados</strong>
                <br />
                2. Toque em <strong>Conectar um aparelho</strong> → <strong>Conectar com número de telefone</strong>
                <br />
                3. Digite o código <strong>{codigoPareamento}</strong> acima. Pronto!
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: "30px",
                textAlign: "center",
                background: "#f8fafc",
                borderRadius: "12px",
                color: "#64748b",
                fontSize: "0.85rem",
              }}
            >
              Informe o número acima e clique em &quot;Gerar Código&quot; para conectar sem câmera.
            </div>
          )}
        </div>
      </div>

      {/* 3. TESTE DE ENVIO DIRETO VIA SERVIDOR WAHA & IA CASITO */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "16px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "#ecfdf5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Send size={20} color="#059669" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#0f172a" }}>
              Disparo Direto via Servidor WAHA & IA Casito
            </h3>
            <p style={{ margin: 0, fontSize: "0.8rem", color: "#64748b" }}>
              Envie uma mensagem real pelo motor WAHA para o número autorizado
            </p>
          </div>
        </div>

        <form onSubmit={dispararEnvioWaha} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "12px" }}>
            <div>
              <label
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  color: "#334155",
                  display: "block",
                  marginBottom: "4px",
                }}
              >
                Destinatário (WhatsApp)
              </label>
              <input
                type="text"
                value={numeroEnvio}
                onChange={(e) => setNumeroEnvio(e.target.value)}
                placeholder="014997462929"
                required
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.95rem",
                  fontWeight: 600,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  color: "#334155",
                  display: "block",
                  marginBottom: "4px",
                }}
              >
                Mensagem
              </label>
              <input
                type="text"
                value={textoEnvio}
                onChange={(e) => setTextoEnvio(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.9rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <input
                type="checkbox"
                id="ia-ativa-waha"
                checked={iaAtiva}
                onChange={(e) => setIaAtiva(e.target.checked)}
                style={{ width: "16px", height: "16px", accentColor: "#059669" }}
              />
              <label
                htmlFor="ia-ativa-waha"
                style={{
                  fontSize: "0.85rem",
                  color: "#334155",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Bot size={16} color="#059669" />
                IA Casito Autônoma Ativa (responderá automaticamente as mensagens recebidas)
              </label>
            </div>

            <button
              type="submit"
              disabled={enviando}
              style={{
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "10px 22px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "0.9rem",
                fontWeight: 700,
              }}
            >
              <Send size={16} />
              {enviando ? "Transmitindo via WAHA..." : "Disparar WhatsApp Oficial via WAHA"}
            </button>
          </div>
        </form>

        {resultadoEnvio && (
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "10px",
              background: resultadoEnvio.ok ? "#f0fdf4" : "#fef2f2",
              border: `1px solid ${resultadoEnvio.ok ? "#86efac" : "#fca5a5"}`,
              color: resultadoEnvio.ok ? "#166534" : "#991b1b",
              fontSize: "0.9rem",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            {resultadoEnvio.ok ? <CheckCircle2 size={18} /> : <Activity size={18} />}
            <span>{resultadoEnvio.msg}</span>
          </div>
        )}
      </div>

      {/* 4. IA CASITO & WEBHOOK MONITOR */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "16px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "#f5f3ff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Bot size={20} color="#7c3aed" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#0f172a" }}>
              Inteligência Artificial Casito Brain Orchestrator v2.4
            </h3>
            <p style={{ margin: 0, fontSize: "0.8rem", color: "#64748b" }}>
              Processamento em linguagem natural e disparo de respostas instantâneas
            </p>
          </div>
        </div>

        <div style={{ fontSize: "0.85rem", color: "#475569", lineHeight: 1.6 }}>
          O webhook do WAHA está apontado para{" "}
          <code>https://casanova.kytto.com.br/api/gestao-portal/atendimento/waha/webhook</code>. Quando o cliente enviar
          qualquer mensagem para o WhatsApp pareado, o <strong>Casito Brain</strong> detecta a intenção (qualificação
          imobiliária, simulação de financiamento Caixa, visita aos imóveis no Tarumã/Buritis) e{" "}
          <strong>despacha a réplica automaticamente através do servidor WAHA</strong>!
        </div>
      </div>
    </div>
  );
}
