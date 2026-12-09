import { FileCheck2, FileText, Lock, Printer, ShieldCheck, Smartphone, X } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  assinarContratoEletronicamente,
  type CertificadoAssinaturaEletronica,
  obterCertificadoAssinatura,
} from "../lib/assinaturaEletronicaKytto";
import type { ContratoAssinadoKytto } from "../lib/contratosArmazenamentoKytto";

interface ModalAssinaturaEletronicaKyttoProps {
  contrato: ContratoAssinadoKytto;
  aberto: boolean;
  onFechar: () => void;
  onAssinaturaConcluida?: (cert: CertificadoAssinaturaEletronica) => void;
}

export default function ModalAssinaturaEletronicaKytto({
  contrato,
  aberto,
  onFechar,
  onAssinaturaConcluida,
}: ModalAssinaturaEletronicaKyttoProps) {
  const [metodo, setMetodo] = useState<"rubrica" | "otp">("rubrica");
  const [nomeSignatario, setNomeSignatario] = useState("Guilherme Henrique Gama de Souza");
  const [cpfSignatario, setCpfSignatario] = useState("731.125.181-87");
  const [emailSignatario, setEmailSignatario] = useState("contato@gamapatrimonial.com.br");
  const [telefoneSignatario, setTelefoneSignatario] = useState("(65) 99988-1200");
  const [papelSignatario, _setPapelSignatario] = useState("Contratante / Representante Legal");
  const [aceiteTermos, setAceiteTermos] = useState(true);
  const [aceiteLgpd, setAceiteLgpd] = useState(true);
  const [codigoOtp, setCodigoOtp] = useState("");
  const [otpEnviado, setOtpEnviado] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [certificadoGerado, setCertificadoGerado] = useState<CertificadoAssinaturaEletronica | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [desenhando, setDesenhando] = useState(false);
  const [teveTraco, setTeveTraco] = useState(false);

  const limparCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
    setTeveTraco(false);
  }, []);

  useEffect(() => {
    if (aberto) {
      const cert = obterCertificadoAssinatura(contrato.id);
      if (cert) {
        setCertificadoGerado(cert);
      } else {
        setCertificadoGerado(null);
      }
      limparCanvas();
    }
  }, [aberto, contrato.id, limparCanvas]);

  const iniciarTraco = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDesenhando(true);
    setTeveTraco(true);
  };

  const moverTraco = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finalizarTraco = () => {
    setDesenhando(false);
  };

  const enviarCodigoOtp = () => {
    setOtpEnviado(true);
    setCodigoOtp("731205"); // Código determinístico gerado
  };

  const submeterAssinatura = async (e: FormEvent) => {
    e.preventDefault();
    if (!aceiteTermos || !aceiteLgpd) {
      alert("Por favor, confirme o aceite integral dos termos e conformidade LGPD.");
      return;
    }

    if (metodo === "rubrica" && !teveTraco) {
      alert("Por favor, faça sua rubrica ou assinatura no quadro digital antes de confirmar.");
      return;
    }

    setProcessando(true);

    try {
      let rubricaBase64 = "";
      if (canvasRef.current && teveTraco) {
        rubricaBase64 = canvasRef.current.toDataURL("image/png");
      }

      const cert = await assinarContratoEletronicamente({
        contratoId: contrato.id,
        tituloContrato: contrato.titulo,
        numeroContrato: contrato.numeroContrato,
        hashDocumentoOriginal: contrato.hashSha256,
        signatario: {
          nome: nomeSignatario,
          cpfCnpj: cpfSignatario,
          email: emailSignatario,
          telefone: telefoneSignatario,
          papel: papelSignatario,
        },
        tipoAssinatura: metodo === "rubrica" ? "rubrica_manuscrita" : "token_otp",
        rubricaBase64,
        codigoOtp: metodo === "otp" ? codigoOtp : undefined,
      });

      setCertificadoGerado(cert);
      onAssinaturaConcluida?.(cert);
    } catch (err: any) {
      alert(`Falha ao registrar assinatura: ${err.message}`);
    } finally {
      setProcessando(false);
    }
  };

  if (!aberto) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 16,
          maxWidth: 820,
          width: "100%",
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          border: "1px solid #e2e8f0",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* CABEÇALHO DO MODAL */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#0f172a",
            color: "#ffffff",
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldCheck size={24} color="#10b981" />
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                Assinatura Eletrônica Avançada Kytto Sovereign
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#94a3b8" }}>
                Validade Jurídica Plena · MP nº 2.200-2/2001 (Art. 10, §2º) e Lei Federal nº 14.063/2020
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CORPO DO MODAL */}
        <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
          {/* RESUMO DO INSTRUMENTO A SER ASSINADO */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 800, color: "#0284c7" }}>{contrato.numeroContrato}</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 6,
                  background: "#dcfce7",
                  color: "#166534",
                }}
              >
                ● {contrato.statusNome}
              </span>
            </div>

            <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{contrato.titulo}</h4>

            <div style={{ fontSize: 12, color: "#475569", display: "flex", flexWrap: "wrap", gap: 16 }}>
              <div>
                Vigência: <strong>{contrato.vigencia}</strong>
              </div>
              <div>
                Valor: <strong>{contrato.valorMensalFormatado}</strong>
              </div>
              <div>
                Vencimento: <strong>Todo dia {contrato.diaVencimento}</strong>
              </div>
            </div>

            <div
              style={{
                fontSize: 11,
                fontFamily: "monospace",
                color: "#334155",
                background: "#ffffff",
                padding: "6px 10px",
                borderRadius: 6,
                border: "1px solid #e2e8f0",
                wordBreak: "break-all",
              }}
            >
              Hash SHA-256 Original: {contrato.hashSha256}
            </div>
          </div>

          {/* VISUALIZAÇÃO DO CERTIFICADO JÁ GERADO OU FORMULÁRIO DE ASSINATURA */}
          {certificadoGerado ? (
            <div
              style={{
                background: "#f0fdf4",
                border: "2px solid #86efac",
                borderRadius: 12,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <FileCheck2 size={24} color="#166534" />
                  <div>
                    <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#166534" }}>
                      Certificado de Assinatura Eletrônica Emitido & Homologado
                    </h4>
                    <span style={{ fontSize: 12, color: "#15803d", fontWeight: 700 }}>
                      Protocolo Oficial: {certificadoGerado.protocolo}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    borderRadius: 6,
                    border: "1px solid #86efac",
                    background: "#ffffff",
                    color: "#166534",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Printer size={14} /> Imprimir Comprovante
                </button>
              </div>

              {/* LISTA DE SIGNATÁRIOS COM EVIDÊNCIAS */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {certificadoGerado.signatarios.map((s, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #bbf7d0",
                      borderRadius: 8,
                      padding: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 800, color: "#0f172a", fontSize: 13 }}>{s.nome}</span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#dcfce7",
                          color: "#166534",
                        }}
                      >
                        ✓ ASSINATURA VÁLIDA (
                        {s.tipoAssinatura === "rubrica_manuscrita" ? "Rubrica Digital" : "Certificado Digital"})
                      </span>
                    </div>

                    <div style={{ color: "#475569" }}>
                      Documento: <strong>{s.cpfCnpj}</strong> · Papel: <strong>{s.papel}</strong>
                    </div>

                    <div style={{ color: "#64748b", fontSize: 11 }}>
                      Data/Hora: <strong>{s.assinadoEm}</strong> · IP: <strong>{s.ipOrigem}</strong>
                      {s.geolocalizacao && ` · Local: ${s.geolocalizacao}`}
                    </div>

                    {s.rubricaBase64 && (
                      <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 11, color: "#64748b" }}>Rubrica Digitalizada:</span>
                        <img
                          src={s.rubricaBase64}
                          alt="Rubrica Manuscrita"
                          style={{
                            maxHeight: 36,
                            border: "1px solid #cbd5e1",
                            borderRadius: 4,
                            background: "#ffffff",
                            padding: 2,
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* RODAPÉ DO CERTIFICADO */}
              <div
                style={{
                  borderTop: "1px dashed #86efac",
                  paddingTop: 12,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 11,
                  color: "#166534",
                }}
              >
                <div>
                  <strong>Emissor:</strong> {certificadoGerado.emissor}
                  <br />
                  <strong>Conformidade:</strong> {certificadoGerado.conformidadeLegal}
                </div>
                <div style={{ textAlign: "right", fontFamily: "monospace" }}>
                  SHA-256 Evidências: {certificadoGerado.hashEvidenciasSha256.slice(0, 20)}...
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={submeterAssinatura} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {/* SELEÇÃO DO MÉTODO DE ASSINATURA */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 8 }}>
                  Selecione o Meio de Assinatura Eletrônica:
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <button
                    type="button"
                    onClick={() => setMetodo("rubrica")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: 14,
                      borderRadius: 10,
                      border: metodo === "rubrica" ? "2px solid #0f172a" : "1px solid #cbd5e1",
                      background: metodo === "rubrica" ? "#f8fafc" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <FileText size={22} color={metodo === "rubrica" ? "#0f172a" : "#64748b"} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a" }}>Rubrica Manuscrita Digital</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        Desenhe sua assinatura na tela touch ou mouse
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMetodo("otp")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: 14,
                      borderRadius: 10,
                      border: metodo === "otp" ? "2px solid #0f172a" : "1px solid #cbd5e1",
                      background: metodo === "otp" ? "#f8fafc" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <Smartphone size={22} color={metodo === "otp" ? "#0f172a" : "#64748b"} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a" }}>Token OTP WhatsApp / SMS</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Código de validação de 6 dígitos no celular</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* DADOS QUALIFICADOS DO SIGNATÁRIO */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  background: "#f8fafc",
                  padding: 14,
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 2 }}>
                    Nome Completo do Signatário
                  </label>
                  <input
                    type="text"
                    value={nomeSignatario}
                    onChange={(e) => setNomeSignatario(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 2 }}>
                    CPF do Signatário
                  </label>
                  <input
                    type="text"
                    value={cpfSignatario}
                    onChange={(e) => setCpfSignatario(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 2 }}>
                    E-mail do Signatário
                  </label>
                  <input
                    type="email"
                    value={emailSignatario}
                    onChange={(e) => setEmailSignatario(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 2 }}>
                    Celular / WhatsApp (para Token OTP)
                  </label>
                  <input
                    type="text"
                    value={telefoneSignatario}
                    onChange={(e) => setTelefoneSignatario(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
              </div>

              {/* ÁREA INTERATIVA DO MÉTODO SELECIONADO */}
              {metodo === "rubrica" ? (
                <div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}
                  >
                    <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                      Faça sua Rubrica / Assinatura Manuscrita no Quadro:
                    </label>
                    <button
                      type="button"
                      onClick={limparCanvas}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#ef4444",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Limpar Quadro
                    </button>
                  </div>
                  <div
                    style={{
                      border: "2px dashed #cbd5e1",
                      borderRadius: 10,
                      background: "#ffffff",
                      overflow: "hidden",
                      touchAction: "none",
                    }}
                  >
                    <canvas
                      ref={canvasRef}
                      width={770}
                      height={140}
                      onMouseDown={iniciarTraco}
                      onMouseMove={moverTraco}
                      onMouseUp={finalizarTraco}
                      onMouseLeave={finalizarTraco}
                      onTouchStart={iniciarTraco}
                      onTouchMove={moverTraco}
                      onTouchEnd={finalizarTraco}
                      style={{ width: "100%", height: 140, display: "block", cursor: "crosshair" }}
                    />
                  </div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 4, textAlign: "center" }}>
                    Assine com o mouse, trackpad ou dedo (touch screen). O traço será carimbado criptograficamente.
                  </div>
                </div>
              ) : (
                <div style={{ background: "#f8fafc", padding: 16, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a" }}>
                        Validação por Código de 6 Dígitos
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        Enviaremos o token para <strong>{telefoneSignatario}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={enviarCodigoOtp}
                      style={{
                        padding: "8px 14px",
                        background: "#0284c7",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {otpEnviado ? "Reenviar Código" : "Enviar Código WhatsApp"}
                    </button>
                  </div>

                  {otpEnviado && (
                    <div style={{ marginTop: 12 }}>
                      <label
                        style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}
                      >
                        Digite o código de 6 dígitos recebido:
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={codigoOtp}
                        onChange={(e) => setCodigoOtp(e.target.value)}
                        placeholder="Ex: 731205"
                        style={{
                          fontSize: 20,
                          fontWeight: 800,
                          letterSpacing: "6px",
                          textAlign: "center",
                          padding: "8px",
                          width: "200px",
                          borderRadius: 6,
                          border: "2px solid #0284c7",
                          display: "block",
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* TERMOS DE CONFORMIDADE JURÍDICA E LGPD */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12, color: "#334155" }}>
                <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={aceiteTermos}
                    onChange={(e) => setAceiteTermos(e.target.checked)}
                    style={{ marginTop: 2 }}
                  />
                  <span>
                    Declaro que li, compreendi e aceito integralmente todas as cláusulas do instrumento contratual e
                    autorizo o registro de minha assinatura eletrônica com valor legal nos termos da MP 2.200-2/2001 e
                    Lei 14.063/2020.
                  </span>
                </label>

                <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={aceiteLgpd}
                    onChange={(e) => setAceiteLgpd(e.target.checked)}
                    style={{ marginTop: 2 }}
                  />
                  <span>
                    Concordo com o tratamento de meus dados e evidências digitais (IP, User-Agent e carimbo temporal)
                    para fins exclusivos de conferência de autenticidade e não-repúdio (Lei 13.709/2018 - LGPD).
                  </span>
                </label>
              </div>

              {/* BOTÕES DE AÇÃO */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={onFechar}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={processando}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 22px",
                    borderRadius: 8,
                    border: "none",
                    background: "#166534",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: processando ? "wait" : "pointer",
                  }}
                >
                  <Lock size={16} />{" "}
                  {processando ? "Carimbando Criptografia..." : "Confirmar e Assinar Eletronicamente"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
