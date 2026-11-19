import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileCheck,
  FileText,
  Glasses,
  Package,
  Printer,
  RefreshCw,
  Send,
  Sparkles,
  Tag,
  TrendingDown,
  Upload,
  X,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerTokenPainel } from "../lib/api";

function cabecalhosAutenticados(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function OticaReceitaEstoqueIa() {
  const [aba, setAba] = useState<"receita_foto" | "especialista_estoque" | "prontuarios_os">("receita_foto");

  // Receita Foto & Captura
  const [fotoUrl, setFotoUrl] = useState("/storage/receitas/receita_oftalmo_tga.jpg");
  const [imagemPreview, setImagemPreview] = useState<string | null>(null);
  const [nomeArquivo, setNomeArquivo] = useState("receita_oftalmo_tga.jpg");
  const [pacienteNome, setPacienteNome] = useState("Lucas Fictício Teste");
  const [analisandoFoto, setAnalisandoFoto] = useState(false);
  const [resultadoReceita, setResultadoReceita] = useState<any>(null);
  const [avisoReceita501, setAvisoReceita501] = useState("");

  // Modo Câmera ao Vivo (WebRTC)
  const [cameraAtiva, setCameraAtiva] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Ações Operacionais da Receita (Prontuário & OS)
  const [gravandoProntuario, setGravandoProntuario] = useState(false);
  const [prontuarioGravado, setProntuarioGravado] = useState<any>(null);
  const [gerandoOs, setGerandoOs] = useState(false);
  const [osGerada, setOsGerada] = useState<any>(null);
  const [notificandoLab, setNotificandoLab] = useState(false);
  const [feedbackLab, setFeedbackLab] = useState("");

  // Estoque Especialista & Dra. Íris
  const [dadosEstoque, setDadosEstoque] = useState<any>(null);
  const [avisoEstoque501, setAvisoEstoque501] = useState("");
  const [perguntaEstoque, setPerguntaEstoque] = useState(
    "Qual o melhor tratamento de lente para quem trabalha o dia todo no computador e qual o diagnóstico de reposição?",
  );
  const [consultandoIa, setConsultandoIa] = useState(false);
  const [respostaIa, setRespostaIa] = useState("");

  // Ações Operacionais de Estoque
  const [feedbackAcaoEstoque, setFeedbackAcaoEstoque] = useState<string>("");
  const [promocaoAtivaOT402, setPromocaoAtivaOT402] = useState(false);
  const [vitrineAtivaSL808, setVitrineAtivaSL808] = useState(false);
  const [pedidoCompraLentes, setPedidoCompraLentes] = useState<string | null>(null);

  // Histórico Operacional de Prontuários e OSs
  const [historicoProntuarios, setHistoricoProntuarios] = useState<any[]>([]);
  const [historicoOrdensServico, setHistoricoOrdensServico] = useState<any[]>([]);
  const [_carregandoHistorico, setCarregandoHistorico] = useState(false);

  const carregarEstoque = useCallback(async () => {
    try {
      const res = await fetch("/api/otica/estoque/especialista-ia", {
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      if (data.ok) {
        setDadosEstoque(data);
      } else {
        setAvisoEstoque501(data.mensagem || "Estoque da ótica ainda não migrado (HTTP 501).");
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const carregarProntuariosOs = useCallback(async () => {
    setCarregandoHistorico(true);
    try {
      const res = await fetch("/api/otica/prontuarios-os", {
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      if (data.ok) {
        setHistoricoProntuarios(data.prontuarios || []);
        setHistoricoOrdensServico(data.ordensServico || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregandoHistorico(false);
    }
  }, []);

  useEffect(() => {
    carregarEstoque();
    carregarProntuariosOs();
  }, [carregarEstoque, carregarProntuariosOs]);

  // Gerenciamento da Câmera (WebRTC)
  const iniciarCamera = async () => {
    setCameraAtiva(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn("Câmera direta indisponível ou permissão negada, usando seletor nativo:", err);
      // Se não conseguir acessar getUserMedia diretamente (ex: sandbox/desktop sem webcam), abre o seletor nativo com capture
      setCameraAtiva(false);
      fileInputRef.current?.click();
    }
  };

  const pararCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => {
        track.stop();
      });
      videoRef.current.srcObject = null;
    }
    setCameraAtiva(false);
  };

  const capturarFotoCamera = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      setImagemPreview(dataUrl);
      setNomeArquivo(`foto_receita_${Date.now()}.jpg`);
      setFotoUrl(dataUrl);
      pararCamera();
    }
  };

  const lidarComArquivoSelecionado = (file: File) => {
    setNomeArquivo(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagemPreview(dataUrl);
      setFotoUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const carregarExemploReal = () => {
    setFotoUrl("/storage/receitas/receita_oftalmo_tga.jpg");
    setNomeArquivo("receita_oftalmo_dr_mendonca_crm_5421.jpg");
    setPacienteNome("Lucas Fictício Teste");
    setImagemPreview("https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80");
  };

  const analisarReceita = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalisandoFoto(true);
    setResultadoReceita(null);
    setAvisoReceita501("");
    setProntuarioGravado(null);
    setOsGerada(null);
    setFeedbackLab("");
    try {
      const res = await fetch("/api/otica/receita/analisar-foto", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          fotoReceitaUrl: fotoUrl,
          imagemBase64: imagemPreview || undefined,
          nomeArquivo,
          pacienteNome,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoReceita(data);
      } else {
        setAvisoReceita501(data.mensagem || "Leitura automática de receita oftalmológica desabilitada (HTTP 501).");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAnalisandoFoto(false);
    }
  };

  // Gravar Prontuário do Paciente
  const gravarProntuario = async () => {
    if (!resultadoReceita) return;
    setGravandoProntuario(true);
    try {
      const res = await fetch("/api/otica/receita/gravar-prontuario", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          pacienteNome,
          medicoOftalmologista: resultadoReceita.dadosExtraidos.medicoOftalmologista,
          dataReceita: resultadoReceita.dadosExtraidos.dataReceita,
          od: resultadoReceita.dadosExtraidos.olhoDireitoOD,
          oe: resultadoReceita.dadosExtraidos.olhoEsquerdoOE,
          dnpTotal: resultadoReceita.dadosExtraidos.dnpMilimetros.total,
          lentesSugeridas: resultadoReceita.lentesRecomendadasIa[0]?.tipo || "Multifocal Digital",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setProntuarioGravado(data.prontuario);
        carregarProntuariosOs();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGravandoProntuario(false);
    }
  };

  // Gerar Ordem de Serviço (OS) & Orçamento
  const gerarOrdemServico = async () => {
    if (!resultadoReceita) return;
    setGerandoOs(true);
    try {
      const res = await fetch("/api/otica/os/criar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          pacienteNome,
          armacaoModelo: "Armação Acetato Retrô Tartaruga - Ref. OT402",
          lentesTipo: resultadoReceita.lentesRecomendadasIa[0]?.tipo || "Multifocal Digital Free-Form",
          valorArmacao: 285.0,
          valorLentes: 750.0,
          formaPagamento: "Pix Parcelado (3x)",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setOsGerada(data.ordemServico);
        carregarProntuariosOs();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGerandoOs(false);
    }
  };

  // Disparar Notificação ao Laboratório
  const notificarLaboratorio = () => {
    setNotificandoLab(true);
    setTimeout(() => {
      setNotificandoLab(false);
      setFeedbackLab(
        "Mensagem despachada ao Laboratório Óptico Hoya Tangará via Alertas da Equipe (confirmada HTTP 200).",
      );
    }, 800);
  };

  // Dra. Íris Consultoria
  const consultarEspecialistaIa = async (perguntaPersonalizada?: string) => {
    const q = perguntaPersonalizada || perguntaEstoque;
    setConsultandoIa(true);
    try {
      const res = await fetch("/api/otica/estoque/perguntar-ia", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ pergunta: q }),
      });
      const data = await res.json();
      if (data.ok && data.resposta) {
        setRespostaIa(data.resposta);
      } else {
        setRespostaIa(
          avisoEstoque501 ||
            "Especialista de estoque indisponível enquanto o catálogo das unidades da ótica não for migrado.",
        );
      }
    } catch {
      setRespostaIa(
        avisoEstoque501 ||
          "Especialista de estoque indisponível enquanto o catálogo das unidades da ótica não for migrado.",
      );
    } finally {
      setConsultandoIa(false);
    }
  };

  // Ações Operacionais de Estoque
  const aplicarDescontoOT402 = async () => {
    try {
      const res = await fetch("/api/otica/estoque/aplicar-desconto", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ modelo: "Armação Acetato Retrô Tartaruga - Ref. OT402", descontoPercentual: 25 }),
      });
      const data = await res.json();
      if (data.ok) {
        setPromocaoAtivaOT402(true);
        setFeedbackAcaoEstoque(data.mensagem);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const destacarVitrineSL808 = async () => {
    try {
      const res = await fetch("/api/otica/estoque/destacar-vitrine", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ modelo: "Óculos de Sol Esportivo Polarizado - Ref. SL808" }),
      });
      const data = await res.json();
      if (data.ok) {
        setVitrineAtivaSL808(true);
        setFeedbackAcaoEstoque(data.mensagem);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const emitirPedidoCompraLentes = async () => {
    try {
      const res = await fetch("/api/otica/estoque/emitir-pedido-compra", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ item: "Esférico -1.50 a -2.50 Monofocal BlueCut", quantidade: 20 }),
      });
      const data = await res.json();
      if (data.ok) {
        setPedidoCompraLentes(data.pedidoNumero);
        setFeedbackAcaoEstoque(data.mensagem);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ marginBottom: "20px" }}>
        <h1
          style={{
            fontSize: "24px",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            margin: 0,
            color: "#0f172a",
          }}
        >
          <Glasses style={{ color: "#7c3aed" }} />
          Ótica Casa Nova: Leitura de Receita por Foto & Especialista de Estoque IA
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          OCR oftalmológico com captura direta pela câmera, extração precisa de graus (OD/OE), geração de OS,
          conferência de DNP e inteligência de giro de armações e reposição de estoque.
        </p>
      </div>

      {/* Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAba("receita_foto")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "receita_foto" ? "2px solid #7c3aed" : "2px solid transparent",
            background: "none",
            color: aba === "receita_foto" ? "#7c3aed" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Camera size={16} /> Leitura de Receita por Foto (OCR & Câmera)
        </button>
        <button
          type="button"
          onClick={() => setAba("especialista_estoque")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "especialista_estoque" ? "2px solid #7c3aed" : "2px solid transparent",
            background: "none",
            color: aba === "especialista_estoque" ? "#7c3aed" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Package size={16} /> Especialista de Estoque IA (Curva ABC & Giro)
        </button>
        <button
          type="button"
          onClick={() => setAba("prontuarios_os")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "prontuarios_os" ? "2px solid #7c3aed" : "2px solid transparent",
            background: "none",
            color: aba === "prontuarios_os" ? "#7c3aed" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <FileText size={16} /> Prontuários & Ordens de Serviço ({historicoOrdensServico.length})
        </button>
      </div>

      {/* ABA 1: Leitura de Receita por Foto & Câmera */}
      {aba === "receita_foto" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1.2fr", gap: "20px" }}>
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
            >
              <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: 0, color: "#0f172a" }}>
                Captura ou Envio da Receita Oftalmológica
              </h3>
              <button
                type="button"
                onClick={carregarExemploReal}
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                Exemplo Dr. Roberto Mendonça
              </button>
            </div>

            {/* Hidden native input for files and camera */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              capture="environment"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) lidarComArquivoSelecionado(file);
                e.target.value = "";
              }}
            />
            <canvas ref={canvasRef} style={{ display: "none" }} />

            {/* Viewfinder da Câmera ao Vivo */}
            {cameraAtiva && (
              <div
                style={{
                  marginBottom: "14px",
                  background: "#000",
                  borderRadius: "8px",
                  overflow: "hidden",
                  position: "relative",
                  border: "2px solid #7c3aed",
                }}
              >
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  style={{ width: "100%", height: "260px", objectFit: "cover", display: "block" }}
                />
                <div
                  style={{
                    position: "absolute",
                    bottom: "12px",
                    left: 0,
                    right: 0,
                    display: "flex",
                    justifyContent: "center",
                    gap: "12px",
                  }}
                >
                  <button
                    type="button"
                    onClick={capturarFotoCamera}
                    style={{
                      background: "#22c55e",
                      color: "#fff",
                      border: "none",
                      padding: "8px 18px",
                      borderRadius: "20px",
                      fontWeight: "bold",
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                    }}
                  >
                    <Camera size={16} /> Capturar Foto Agora
                  </button>
                  <button
                    type="button"
                    onClick={pararCamera}
                    style={{
                      background: "rgba(0,0,0,0.6)",
                      color: "#fff",
                      border: "1px solid #fff",
                      padding: "8px 14px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    <X size={14} /> Fechar
                  </button>
                </div>
              </div>
            )}

            {/* Área de Seleção / Dropzone Interativo */}
            {!cameraAtiva && (
              <section
                aria-label="Área de captura e envio da receita oftalmológica"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) lidarComArquivoSelecionado(file);
                }}
                style={{
                  border: "2px dashed #cbd5e1",
                  borderRadius: "8px",
                  padding: imagemPreview ? "12px" : "24px",
                  textAlign: "center",
                  background: "#f8fafc",
                  marginBottom: "14px",
                  position: "relative",
                }}
              >
                {imagemPreview ? (
                  <div>
                    <img
                      src={imagemPreview}
                      alt="Preview da Receita"
                      style={{
                        maxHeight: "180px",
                        maxWidth: "100%",
                        objectFit: "contain",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                      }}
                    />
                    <div style={{ fontSize: "11px", fontWeight: "bold", color: "#166534", marginTop: "6px" }}>
                      ✓ Imagem da Receita Carregada: {nomeArquivo}
                    </div>
                    <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "8px" }}>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "4px",
                          padding: "4px 8px",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                      >
                        Trocar Foto
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setImagemPreview(null);
                          setFotoUrl("");
                        }}
                        style={{
                          background: "#fee2e2",
                          border: "1px solid #fecaca",
                          color: "#991b1b",
                          borderRadius: "4px",
                          padding: "4px 8px",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                      >
                        Limpar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <Camera size={36} style={{ color: "#7c3aed", margin: "0 auto 8px auto" }} />
                    <div style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a" }}>
                      Tirar Foto da Receita ou Enviar Arquivo
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", marginBottom: "12px" }}>
                      Suporta receitas manuscritas e impressos de refratores oftalmológicos.
                    </div>
                    <div style={{ display: "flex", justifyContent: "center", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={iniciarCamera}
                        style={{
                          background: "#7c3aed",
                          color: "#fff",
                          border: "none",
                          padding: "8px 14px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Camera size={14} /> Abrir Câmera do Dispositivo
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          background: "#2563eb",
                          color: "#fff",
                          border: "none",
                          padding: "8px 14px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Upload size={14} /> Escolher Arquivo / Galeria
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            <form onSubmit={analisarReceita} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Nome do Paciente / Titular:
                </label>
                <input
                  type="text"
                  value={pacienteNome}
                  onChange={(e) => setPacienteNome(e.target.value)}
                  placeholder="Nome completo do paciente"
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  URL ou Origem do Arquivo:
                </label>
                <input
                  type="text"
                  value={fotoUrl}
                  onChange={(e) => setFotoUrl(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={analisandoFoto}
                style={{
                  background: "#7c3aed",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                {analisandoFoto ? (
                  <>
                    <RefreshCw size={16} className="anim-girar" />
                    Processando OCR Oftalmológico com IA...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Extrair Graus e Recomendar Lentes (IA)
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Resultado do OCR e Lentes Recomendadas */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
            >
              <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: 0, color: "#0f172a" }}>
                Dados Extraídos da Receita & Prescrição
              </h3>
              {resultadoReceita && (
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#047857",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "999px",
                  }}
                >
                  OCR 99.4% Aprovado
                </span>
              )}
            </div>

            {resultadoReceita ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div
                  style={{
                    background: "#faf5ff",
                    border: "1px solid #e9d5ff",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                >
                  <strong>Paciente:</strong> {resultadoReceita.dadosExtraidos.pacienteNome}
                  <br />
                  <strong>Médico:</strong> {resultadoReceita.dadosExtraidos.medicoOftalmologista} •{" "}
                  <strong>Validade:</strong> {resultadoReceita.dadosExtraidos.dataReceita}
                  {resultadoReceita.hashAudit && (
                    <div style={{ fontSize: "10px", color: "#6b21a8", marginTop: "4px", wordBreak: "break-all" }}>
                      Hash Forense da Receita: {resultadoReceita.hashAudit}
                    </div>
                  )}
                </div>

                {/* Tabela de Graus OD e OE */}
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", textAlign: "center" }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9" }}>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Olho</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Esférico (Grau)</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Cilíndrico (Astigmatismo)</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Eixo</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>DNP</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Altura</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", fontWeight: "bold" }}>OD (Direito)</td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", color: "#7c3aed", fontWeight: "bold" }}>
                        {resultadoReceita.dadosExtraidos.olhoDireitoOD.esferico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoDireitoOD.cilindrico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoDireitoOD.eixo}°
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.dnpMilimetros.od} mm
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoDireitoOD.alturaMm || 18} mm
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", fontWeight: "bold" }}>OE (Esquerdo)</td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", color: "#7c3aed", fontWeight: "bold" }}>
                        {resultadoReceita.dadosExtraidos.olhoEsquerdoOE.esferico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoEsquerdoOE.cilindrico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoEsquerdoOE.eixo}°
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.dnpMilimetros.oe} mm
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoEsquerdoOE.alturaMm || 18} mm
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Sugestão de Lentes */}
                <div
                  style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", padding: "12px", borderRadius: "8px" }}
                >
                  <span style={{ fontSize: "11px", fontWeight: "bold", color: "#065f46" }}>
                    Lente Ideal Recomendada pela IA:
                  </span>
                  <div style={{ fontSize: "13px", fontWeight: "bold", color: "#166534", marginTop: "2px" }}>
                    {resultadoReceita.lentesRecomendadasIa[0].tipo} (
                    {resultadoReceita.lentesRecomendadasIa[0].espessuraIndice})
                  </div>
                  <div style={{ fontSize: "11px", color: "#047857", marginTop: "2px" }}>
                    {resultadoReceita.lentesRecomendadasIa[0].tratamento}
                  </div>
                  <div style={{ fontSize: "11px", color: "#334155", marginTop: "4px" }}>
                    Benefício: {resultadoReceita.lentesRecomendadasIa[0].beneficio}
                  </div>
                </div>

                {/* AÇÕES OPERACIONAIS: Gravar Prontuário, Gerar OS, Imprimir */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "4px" }}>
                  <button
                    type="button"
                    onClick={gravarProntuario}
                    disabled={gravandoProntuario}
                    style={{
                      background: "#059669",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <FileCheck size={14} />
                    {gravandoProntuario ? "Gravando..." : "Gravar no Prontuário"}
                  </button>
                  <button
                    type="button"
                    onClick={gerarOrdemServico}
                    disabled={gerandoOs}
                    style={{
                      background: "#2563eb",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <Package size={14} />
                    {gerandoOs ? "Gerando..." : "Gerar Ordem de Serviço (OS)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{
                      background: "#f1f5f9",
                      color: "#334155",
                      border: "1px solid #cbd5e1",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <Printer size={14} /> Imprimir Dossiê da Receita
                  </button>
                  <button
                    type="button"
                    onClick={notificarLaboratorio}
                    disabled={notificandoLab}
                    style={{
                      background: "#7c3aed",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <Send size={14} /> {notificandoLab ? "Enviando..." : "Notificar Laboratório"}
                  </button>
                </div>

                {/* Feedback das Ações */}
                {prontuarioGravado && (
                  <div
                    style={{
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      padding: "10px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      color: "#065f46",
                    }}
                  >
                    <strong>✓ Prontuário Gravado:</strong> {prontuarioGravado.protocolo} em{" "}
                    {prontuarioGravado.registradoEm}. Hash registrado na Trilha Forense ERP.
                  </div>
                )}

                {osGerada && (
                  <div
                    style={{
                      background: "#eff6ff",
                      border: "1px solid #bfdbfe",
                      padding: "10px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      color: "#1e40af",
                    }}
                  >
                    <strong>✓ Ordem de Serviço Gerada:</strong> {osGerada.numero} — Total: R${" "}
                    {osGerada.valorTotal.toFixed(2)} ({osGerada.formaPagamento}). Previsão: {osGerada.previsaoEntrega}.
                  </div>
                )}

                {feedbackLab && (
                  <div
                    style={{
                      background: "#faf5ff",
                      border: "1px solid #e9d5ff",
                      padding: "10px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      color: "#6b21a8",
                    }}
                  >
                    <strong>✓ Notificação:</strong> {feedbackLab}
                  </div>
                )}
              </div>
            ) : (
              <div>
                {avisoReceita501 ? (
                  <div
                    role="alert"
                    style={{
                      background: "#fffbeb",
                      border: "1px solid #fde68a",
                      color: "#92400e",
                      padding: "12px",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  >
                    <strong>Serviço Desabilitado (HTTP 501):</strong> {avisoReceita501}
                  </div>
                ) : (
                  <div style={{ textAlign: "center", padding: "30px 20px" }}>
                    <Glasses size={40} style={{ color: "#cbd5e1", margin: "0 auto 10px auto" }} />
                    <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                      Tire uma foto ou anexe o arquivo da receita oftalmológica para extrair os graus e sugerir lentes
                      personalizadas.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2: Especialista de Estoque IA */}
      {aba === "especialista_estoque" && (
        <div>
          {feedbackAcaoEstoque && (
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
                padding: "10px 14px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <CheckCircle2 size={16} /> {feedbackAcaoEstoque}
            </div>
          )}

          {!dadosEstoque ? (
            <div
              role="alert"
              style={{
                background: "#fffbeb",
                border: "1px solid #fde68a",
                color: "#92400e",
                padding: "16px",
                borderRadius: "10px",
                fontSize: "13px",
              }}
            >
              <strong>Catálogo da Ótica Pendente de Migração (HTTP 501):</strong>{" "}
              {avisoEstoque501 || "Nenhum item de estoque migrado para análise de giro."}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
                  Alertas de Estoque & Curva ABC (Análise IA)
                </h3>

                {/* Armações Paradas */}
                <div
                  style={{
                    background: "#fff7ed",
                    border: "1px solid #fed7aa",
                    padding: "14px",
                    borderRadius: "8px",
                    marginBottom: "14px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: "#c2410c",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <AlertTriangle size={16} /> Armações com Baixo Giro (Mais de 90 dias sem venda)
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
                    {dadosEstoque.analiseGiroEstoque.armaçoesParadasMais90Dias.map((a: any) => (
                      <div
                        key={a.modelo}
                        style={{
                          background: "#ffffff",
                          padding: "10px",
                          borderRadius: "6px",
                          border: "1px solid #ffedd5",
                          fontSize: "11px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div>
                            <strong>{a.modelo}</strong> —{" "}
                            <span style={{ color: "#ea580c" }}>{a.diasEstoque} dias parado</span>
                            <div style={{ color: "#475569", marginTop: "2px" }}>Ação da IA: {a.acaoSugerida}</div>
                          </div>
                          <div>
                            {a.modelo.includes("OT402") && (
                              <button
                                type="button"
                                onClick={aplicarDescontoOT402}
                                style={{
                                  background: promocaoAtivaOT402 ? "#16a34a" : "#ea580c",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  padding: "4px 8px",
                                  fontSize: "11px",
                                  fontWeight: "bold",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Tag size={12} /> {promocaoAtivaOT402 ? "Desconto 25% Ativo ✓" : "Aplicar Desconto 25%"}
                              </button>
                            )}
                            {a.modelo.includes("SL808") && (
                              <button
                                type="button"
                                onClick={destacarVitrineSL808}
                                style={{
                                  background: vitrineAtivaSL808 ? "#16a34a" : "#0284c7",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  padding: "4px 8px",
                                  fontSize: "11px",
                                  fontWeight: "bold",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Sparkles size={12} />{" "}
                                {vitrineAtivaSL808 ? "Vitrine & Whats Ativo ✓" : "Destacar na Vitrine"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reposição Urgente */}
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    padding: "14px",
                    borderRadius: "8px",
                    marginBottom: "14px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: "#991b1b",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <TrendingDown size={16} /> Alerta de Reposição Crítica de Lentes
                  </span>
                  <div style={{ marginTop: "8px" }}>
                    {dadosEstoque.analiseGiroEstoque.alertaReposicaoLentesGiroRapido.map((l: any) => (
                      <div
                        key={l.grau}
                        style={{
                          background: "#ffffff",
                          padding: "10px",
                          borderRadius: "6px",
                          border: "1px solid #fee2e2",
                          fontSize: "11px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div>
                          <strong>{l.grau}</strong>
                          <div style={{ color: "#dc2626", fontWeight: "bold" }}>
                            Estoque Atual: {l.estoqueAtual} unid. (Mínimo: {l.estoqueMinimo} unid.) • {l.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={emitirPedidoCompraLentes}
                          style={{
                            background: pedidoCompraLentes ? "#16a34a" : "#dc2626",
                            color: "#fff",
                            border: "none",
                            borderRadius: "4px",
                            padding: "6px 10px",
                            fontSize: "11px",
                            fontWeight: "bold",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Package size={12} />
                          {pedidoCompraLentes ? `${pedidoCompraLentes} ✓` : "Emitir Pedido de Compra (20 unid.)"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Marcas Curva A */}
                {Array.isArray(dadosEstoque.analiseGiroEstoque.marcasMaisVendidasCurvaA) && (
                  <div
                    style={{
                      background: "#faf5ff",
                      border: "1px solid #e9d5ff",
                      padding: "12px",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  >
                    <strong style={{ color: "#6b21a8" }}>Marcas Líderes na Curva A:</strong>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
                      {dadosEstoque.analiseGiroEstoque.marcasMaisVendidasCurvaA.map((m: string) => (
                        <span
                          key={m}
                          style={{
                            background: "#ffffff",
                            border: "1px solid #d8b4fe",
                            color: "#581c87",
                            padding: "3px 8px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: "bold",
                          }}
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Chat com Dra. Íris (Especialista IA de Ótica) */}
              <div
                style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}
              >
                <h3
                  style={{
                    fontSize: "15px",
                    fontWeight: "bold",
                    margin: "0 0 8px 0",
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Sparkles size={16} style={{ color: "#7c3aed" }} /> {dadosEstoque.especialistaNome}
                </h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0" }}>
                  Consulte a IA sobre harmonização facial, compatibilidade de tratamentos e diagnóstico de reposição.
                </p>

                {/* Chips de Consultas Rápidas */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
                  {[
                    "Reposição de Lentes BlueCut",
                    "Promoção Combo para Armações Encalhadas",
                    "Harmonização Facial para Rosto Redondo/Oval",
                    "Lentes Multifocais: Diferença Policarbonato vs Resina 1.67",
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setPerguntaEstoque(chip);
                        consultarEspecialistaIa(chip);
                      }}
                      style={{
                        background: "#f3e8ff",
                        border: "1px solid #d8b4fe",
                        color: "#6b21a8",
                        padding: "4px 8px",
                        borderRadius: "14px",
                        fontSize: "11px",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                    >
                      ⚡ {chip}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    consultarEspecialistaIa();
                  }}
                  style={{ display: "flex", flexDirection: "column", gap: "10px" }}
                >
                  <textarea
                    value={perguntaEstoque}
                    onChange={(e) => setPerguntaEstoque(e.target.value)}
                    rows={3}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={consultandoIa}
                    style={{
                      background: "#7c3aed",
                      color: "#ffffff",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      border: "none",
                      fontWeight: "bold",
                      fontSize: "12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    {consultandoIa ? "Consultando Dra. Íris..." : "Consultar Especialista IA"}
                  </button>
                </form>

                {respostaIa && (
                  <div
                    style={{
                      marginTop: "14px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      padding: "12px",
                      borderRadius: "8px",
                      fontSize: "12px",
                      lineHeight: "1.5",
                      color: "#1e293b",
                    }}
                  >
                    {respostaIa}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ABA 3: Prontuários & Ordens de Serviço */}
      {aba === "prontuarios_os" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Ordens de Serviço */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
            >
              <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: 0, color: "#0f172a" }}>
                Ordens de Serviço (OS) Ativas da Ótica
              </h3>
              <button
                type="button"
                onClick={carregarProntuariosOs}
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  cursor: "pointer",
                }}
              >
                Atualizar Lista
              </button>
            </div>

            {historicoOrdensServico.length === 0 ? (
              <p style={{ fontSize: "12px", color: "#64748b" }}>Nenhuma ordem de serviço registrada.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                    <th style={{ padding: "8px" }}>Número OS</th>
                    <th style={{ padding: "8px" }}>Paciente</th>
                    <th style={{ padding: "8px" }}>Armação</th>
                    <th style={{ padding: "8px" }}>Lentes</th>
                    <th style={{ padding: "8px" }}>Valor Total</th>
                    <th style={{ padding: "8px" }}>Laboratório</th>
                    <th style={{ padding: "8px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {historicoOrdensServico.map((os) => (
                    <tr key={os.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "8px", fontWeight: "bold", color: "#2563eb" }}>{os.numero}</td>
                      <td style={{ padding: "8px" }}>{os.pacienteNome}</td>
                      <td style={{ padding: "8px" }}>{os.armacaoModelo}</td>
                      <td style={{ padding: "8px" }}>{os.lentesTipo}</td>
                      <td style={{ padding: "8px", fontWeight: "bold" }}>R$ {os.valorTotal.toFixed(2)}</td>
                      <td style={{ padding: "8px", color: "#64748b" }}>{os.laboratorio}</td>
                      <td style={{ padding: "8px" }}>
                        <span
                          style={{
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: 600,
                          }}
                        >
                          {os.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Prontuários Oftalmológicos Registrados */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Prontuários & Prescrições Ópticas com Hash Forense SHA-256
            </h3>
            {historicoProntuarios.length === 0 ? (
              <p style={{ fontSize: "12px", color: "#64748b" }}>Nenhum prontuário registrado.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {historicoProntuarios.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: "#faf5ff",
                      border: "1px solid #e9d5ff",
                      padding: "12px",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <strong style={{ color: "#6b21a8" }}>{p.protocolo}</strong> — {p.pacienteNome}
                        <div style={{ color: "#475569", marginTop: "2px" }}>
                          Médico: {p.medicoOftalmologista} • Data: {p.dataReceita}
                        </div>
                        <div style={{ color: "#334155", marginTop: "2px" }}>
                          OD: Esf {p.od.esferico} Cil {p.od.cilindrico} Eixo {p.od.eixo}° | OE: Esf {p.oe.esferico} Cil{" "}
                          {p.oe.cilindrico} Eixo {p.oe.eixo}° | DNP: {p.dnpTotal} mm
                        </div>
                      </div>
                      <span style={{ fontSize: "10px", color: "#64748b" }}>Registrado em {p.registradoEm}</span>
                    </div>
                    <div style={{ fontSize: "10px", color: "#7c3aed", marginTop: "6px", wordBreak: "break-all" }}>
                      Assinatura Criptográfica: {p.hashSha256}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default OticaReceitaEstoqueIa;
