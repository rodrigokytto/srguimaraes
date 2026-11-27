import { AlertTriangle, CheckCircle2, HandCoins, QrCode, UploadCloud, X } from "lucide-react";
import { useState } from "react";

interface Props {
  cobrancasPendentes: any[];
  aoAbrirBoleto: (cobranca: any) => void;
  aoAtualizar: () => void;
}

export default function PainelPendenciasEAcordoCliente({ cobrancasPendentes, aoAbrirBoleto, aoAtualizar }: Props) {
  const [modalUpload, setModalUpload] = useState<any | null>(null);
  const [modalPropostaAcordo, setModalPropostaAcordo] = useState<any | null>(null);
  const [arquivoUpload, setArquivoUpload] = useState<File | null>(null);
  const [enviandoUpload, setEnviandoUpload] = useState(false);
  const [msgSucesso, setMsgSucesso] = useState("");

  // Estados da proposta de acordo
  const [numParcelas, setNumParcelas] = useState(3);
  const [justificativa, setJustificativa] = useState("");
  const [enviandoAcordo, setEnviandoAcordo] = useState(false);

  const pendencias = cobrancasPendentes.filter((c) => c.situacao !== "paga" && !c.cancelada);
  const totalDevidoCentavos = pendencias.reduce((acc, c) => acc + (c.saldoCentavos || c.valorCentavos), 0);

  // Sem sucesso de mentira: se o servidor não registrou, o cliente vê o motivo e o caminho pelo WhatsApp.
  const mensagemErro = (d: { erro?: string } | null) =>
    d?.erro ?? "Não conseguimos registrar agora. Tente de novo ou envie pelo WhatsApp do financeiro.";

  const handleEnviarComprovante = async () => {
    if (!modalUpload || !arquivoUpload) return;
    setEnviandoUpload(true);
    try {
      const res = await fetch("/api/cliente/comprovante-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ cobrancaId: modalUpload.id, nomeArquivo: arquivoUpload.name.slice(0, 160) }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) {
        setMsgSucesso(mensagemErro(d));
        return;
      }
      setMsgSucesso(d?.mensagem ?? "Aviso registrado. O financeiro confere o pagamento no extrato do banco.");
      setModalUpload(null);
      setArquivoUpload(null);
      setTimeout(() => setMsgSucesso(""), 6000);
      aoAtualizar();
    } catch {
      setMsgSucesso(mensagemErro(null));
    } finally {
      setEnviandoUpload(false);
    }
  };

  const handleEnviarPropostaAcordo = async () => {
    if (!modalPropostaAcordo) return;
    setEnviandoAcordo(true);
    try {
      const res = await fetch("/api/cliente/proposta-acordo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          cobrancaId: modalPropostaAcordo.id,
          parcelasSugeridas: numParcelas,
          mensagem: justificativa.slice(0, 1000),
        }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) {
        setMsgSucesso(mensagemErro(d));
        return;
      }
      setMsgSucesso(d?.mensagem ?? "Proposta registrada. A equipe financeira vai analisar.");
      setModalPropostaAcordo(null);
      setTimeout(() => setMsgSucesso(""), 6000);
    } catch {
      setMsgSucesso(mensagemErro(null));
    } finally {
      setEnviandoAcordo(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* CARD DE STATUS DE PENDÊNCIAS */}
      <div
        style={{
          background: pendencias.length > 0 ? "#fef2f2" : "#ecfdf5",
          border: pendencias.length > 0 ? "1px solid #fecaca" : "1px solid #a7f3d0",
          borderRadius: 12,
          padding: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            {pendencias.length > 0 ? (
              <AlertTriangle size={20} color="#dc2626" />
            ) : (
              <CheckCircle2 size={20} color="#059669" />
            )}
            <h3
              style={{ margin: 0, fontSize: 18, fontWeight: 900, color: pendencias.length > 0 ? "#991b1b" : "#065f46" }}
            >
              {pendencias.length > 0
                ? `Você possui ${pendencias.length} pendência(s) financeira(s)`
                : "Parabéns! Nenhuma pendência em aberto"}
            </h3>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: pendencias.length > 0 ? "#7f1d1d" : "#047857" }}>
            {pendencias.length > 0
              ? "Regularize para evitar multas contratuais, juros por atraso ou restrições cadastrais."
              : "Suas obrigações locatícias e financeiras estão 100% em dia."}
          </p>
        </div>

        {pendencias.length > 0 && (
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: 11, color: "#991b1b", fontWeight: 700, textTransform: "uppercase" }}>
              Valor Total em Aberto:
            </span>
            <div style={{ fontSize: 24, fontWeight: 900, color: "#dc2626" }}>
              {(totalDevidoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
        )}
      </div>

      {msgSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            borderRadius: 8,
            padding: "12px 16px",
            color: "#065f46",
            fontSize: 13,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} /> {msgSucesso}
        </div>
      )}

      {/* LISTAGEM DE PENDÊNCIAS COM AÇÕES RÁPIDAS */}
      {pendencias.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {pendencias.map((cob) => {
            const valorReais = ((cob.saldoCentavos || cob.valorCentavos) / 100).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            });

            return (
              <div
                key={cob.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: 18,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span
                      style={{
                        background: cob.situacao === "vencida" ? "#fee2e2" : "#fef3c7",
                        color: cob.situacao === "vencida" ? "#991b1b" : "#92400e",
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        textTransform: "uppercase",
                      }}
                    >
                      {cob.situacao === "vencida" ? "Vencida" : "Em Aberto"}
                    </span>
                    <strong style={{ fontSize: 15, color: "#0f172a" }}>{cob.descricao}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    Vencimento original: <strong>{new Date(cob.vencimento).toLocaleDateString("pt-BR")}</strong>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Saldo Devedor:</span>
                    <strong style={{ fontSize: 18, color: "#dc2626", fontWeight: 900 }}>{valorReais}</strong>
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => aoAbrirBoleto(cob)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        background: "#059669",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: 6,
                        padding: "8px 14px",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      <QrCode size={14} /> Pagar com Pix
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalUpload(cob)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        background: "#ffffff",
                        color: "#0f172a",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        padding: "8px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <UploadCloud size={14} /> Já Paguei (Anexar)
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalPropostaAcordo(cob)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        background: "#0284c7",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: 6,
                        padding: "8px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <HandCoins size={14} /> Parcelar Débito
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            padding: 32,
            textAlign: "center",
          }}
        >
          <CheckCircle2 size={40} color="#059669" style={{ margin: "0 auto 10px" }} />
          <h4 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
            Tudo em dia com seus pagamentos!
          </h4>
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
            Não encontramos nenhum débito em aberto no momento. Obrigado pela sua pontualidade!
          </p>
        </div>
      )}

      {/* MODAL: UPLOAD DE COMPROVANTE */}
      {modalUpload && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 500,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <UploadCloud size={20} color="#059669" />
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                  Enviar Comprovante de Pagamento
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalUpload(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
              <div>
                <strong>Cobrança:</strong> {modalUpload.descricao}
              </div>
              <div>
                <strong>Valor:</strong>{" "}
                {((modalUpload.saldoCentavos || modalUpload.valorCentavos) / 100).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </div>
            </div>

            <div
              style={{
                border: "2px dashed #cbd5e1",
                borderRadius: 8,
                padding: 20,
                textAlign: "center",
                marginBottom: 16,
              }}
            >
              <input
                type="file"
                accept="image/*,application/pdf"
                id="file-comprovante"
                style={{ display: "none" }}
                onChange={(e) => setArquivoUpload(e.target.files?.[0] || null)}
              />
              <label htmlFor="file-comprovante" style={{ cursor: "pointer" }}>
                <UploadCloud size={32} color="#059669" style={{ margin: "0 auto 8px" }} />
                <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>
                  {arquivoUpload ? arquivoUpload.name : "Clique para selecionar o comprovante (PDF ou Foto)"}
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                  Formatos suportados: PDF, JPG, PNG até 10MB
                </div>
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalUpload(null)}
                style={{
                  padding: "8px 14px",
                  borderRadius: 6,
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
                type="button"
                onClick={handleEnviarComprovante}
                disabled={!arquivoUpload || enviandoUpload}
                style={{
                  padding: "8px 18px",
                  borderRadius: 6,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {enviandoUpload ? "Enviando..." : "Confirmar Envio"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROPOSTA DE PARCELAMENTO / ACORDO */}
      {modalPropostaAcordo && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 520,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <HandCoins size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                  Solicitar Parcelamento do Débito
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalPropostaAcordo(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
              <div>
                <strong>Cobrança:</strong> {modalPropostaAcordo.descricao}
              </div>
              <div>
                <strong>Valor em Aberto:</strong>{" "}
                {((modalPropostaAcordo.saldoCentavos || modalPropostaAcordo.valorCentavos) / 100).toLocaleString(
                  "pt-BR",
                  { style: "currency", currency: "BRL" },
                )}
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Em quantas parcelas você gostaria de parcelar?
              </label>
              <select
                value={numParcelas}
                onChange={(e) => setNumParcelas(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              >
                <option value={2}>
                  2x de{" "}
                  {((modalPropostaAcordo.saldoCentavos || modalPropostaAcordo.valorCentavos) / 2 / 100).toLocaleString(
                    "pt-BR",
                    { style: "currency", currency: "BRL" },
                  )}
                </option>
                <option value={3}>
                  3x de{" "}
                  {((modalPropostaAcordo.saldoCentavos || modalPropostaAcordo.valorCentavos) / 3 / 100).toLocaleString(
                    "pt-BR",
                    { style: "currency", currency: "BRL" },
                  )}
                </option>
                <option value={4}>
                  4x de{" "}
                  {((modalPropostaAcordo.saldoCentavos || modalPropostaAcordo.valorCentavos) / 4 / 100).toLocaleString(
                    "pt-BR",
                    { style: "currency", currency: "BRL" },
                  )}
                </option>
                <option value={6}>
                  6x de{" "}
                  {((modalPropostaAcordo.saldoCentavos || modalPropostaAcordo.valorCentavos) / 6 / 100).toLocaleString(
                    "pt-BR",
                    { style: "currency", currency: "BRL" },
                  )}
                </option>
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Observação / Justificativa para a Diretoria Financeira:
              </label>
              <textarea
                value={justificativa}
                onChange={(e) => setJustificativa(e.target.value)}
                placeholder="Ex: Tive um imprevisto e gostaria de parcelar a partir do próximo dia 10..."
                rows={3}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalPropostaAcordo(null)}
                style={{
                  padding: "8px 14px",
                  borderRadius: 6,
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
                type="button"
                onClick={handleEnviarPropostaAcordo}
                disabled={enviandoAcordo}
                style={{
                  padding: "8px 18px",
                  borderRadius: 6,
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {enviandoAcordo ? "Enviando..." : "Enviar Proposta de Acordo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
