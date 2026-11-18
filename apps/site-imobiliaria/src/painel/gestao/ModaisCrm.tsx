import { AlertCircle, ArrowRight, CheckCircle2, Clock, DollarSign, History, Home, User, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { Pedido } from "../../lib/api";
import { extrairMetadadosCrm, MOTIVOS_PERDA, obterLabelMotivoPerda } from "../../lib/crmMetadados";
import { dataCurta, reais } from "../../lib/formato";

interface ModalFechamentoProps {
  pedido: Pedido;
  aoFechar: () => void;
  aoConfirmar: (dados: { imovelCodigo: string; valorFechamento: number }) => Promise<void>;
}

export function ModalFechamentoNegocio({ pedido, aoFechar, aoConfirmar }: ModalFechamentoProps) {
  const [imovelCodigo, setImovelCodigo] = useState(pedido.imovelCodigo || "");
  const [valorStr, setValorStr] = useState(pedido.proposta?.valor ? String(pedido.proposta.valor) : "");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    const codigoLimpo = imovelCodigo.trim().toUpperCase();
    const valorNum = Number(valorStr.replace(/\D/g, "")) / (valorStr.includes(",") ? 100 : 1);
    const valorFinal = Number.isNaN(valorNum) || valorNum <= 0 ? Number(valorStr) : valorNum;

    if (!codigoLimpo) {
      setErro("Informe o código ou referência do imóvel transacionado.");
      return;
    }
    if (!valorFinal || valorFinal <= 0 || Number.isNaN(valorFinal)) {
      setErro("Informe o valor final da transação do negócio (R$).");
      return;
    }

    try {
      setSalvando(true);
      await aoConfirmar({ imovelCodigo: codigoLimpo, valorFechamento: valorFinal });
      aoFechar();
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao confirmar fechamento.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "480px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #065f46 0%, #047857 100%)",
            padding: "20px 24px",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <CheckCircle2 size={24} color="#a7f3d0" />
            <div>
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700 }}>Marcar Negócio Fechado</h3>
              <p style={{ margin: 0, fontSize: "0.80rem", color: "#d1fae5" }}>
                Regra de passagem: valide o imóvel e valor da transação
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            disabled={salvando}
            style={{
              background: "rgba(255,255,255,0.2)",
              border: 0,
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "#ffffff",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "24px" }}>
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: "8px",
              padding: "12px 14px",
              marginBottom: "18px",
              fontSize: "0.85rem",
              color: "#065f46",
            }}
          >
            <strong>Cliente: {pedido.nome}</strong> · Protocolo: {pedido.protocolo}
          </div>

          {erro && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "8px",
                padding: "10px 14px",
                marginBottom: "16px",
                fontSize: "0.85rem",
                color: "#991b1b",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertCircle size={16} />
              <span>{erro}</span>
            </div>
          )}

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                fontSize: "0.85rem",
                color: "#1e293b",
                marginBottom: "6px",
              }}
            >
              Código / Referência do Imóvel <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <div style={{ position: "relative" }}>
              <Home size={16} color="#64748b" style={{ position: "absolute", left: "12px", top: "12px" }} />
              <input
                type="text"
                placeholder="Ex: CN-102, AP-402, CASA-CENTRO"
                value={imovelCodigo}
                onChange={(e) => setImovelCodigo(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px 10px 36px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.90rem",
                  boxSizing: "border-box",
                }}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                fontSize: "0.85rem",
                color: "#1e293b",
                marginBottom: "6px",
              }}
            >
              Valor Final Fechado (R$) <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <div style={{ position: "relative" }}>
              <DollarSign size={16} color="#64748b" style={{ position: "absolute", left: "12px", top: "12px" }} />
              <input
                type="text"
                placeholder="Ex: 350000"
                value={valorStr}
                onChange={(e) => setValorStr(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px 10px 36px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.90rem",
                  boxSizing: "border-box",
                }}
                required
              />
            </div>
            <span style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px", display: "block" }}>
              Informe o valor total de venda ou valor da locação mensal acordado.
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
            <button
              type="button"
              onClick={aoFechar}
              disabled={salvando}
              style={{
                padding: "9px 18px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#475569",
                fontWeight: 600,
                fontSize: "0.88rem",
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              style={{
                padding: "9px 20px",
                borderRadius: "8px",
                border: "none",
                background: "#059669",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.88rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              {salvando ? "Confirmando..." : "Confirmar Fechamento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ModalMotivoPerdaProps {
  pedido: Pedido;
  aoFechar: () => void;
  aoConfirmar: (dados: { motivoPerda: string; detalhePerda: string }) => Promise<void>;
}

export function ModalMotivoPerda({ pedido, aoFechar, aoConfirmar }: ModalMotivoPerdaProps) {
  const [motivo, setMotivo] = useState("");
  const [detalhe, setDetalhe] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    if (!motivo) {
      setErro("Selecione o motivo principal do encerramento.");
      return;
    }
    if (motivo === "outro" && !detalhe.trim()) {
      setErro("Para a opção 'Outro', detalhe o motivo do encerramento.");
      return;
    }

    try {
      setSalvando(true);
      await aoConfirmar({ motivoPerda: motivo, detalhePerda: detalhe.trim() });
      aoFechar();
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao registrar perda.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "480px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #475569 0%, #334155 100%)",
            padding: "20px 24px",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700 }}>Encerrar Atendimento (Perda)</h3>
            <p style={{ margin: 0, fontSize: "0.80rem", color: "#cbd5e1" }}>
              Registre o motivo para qualificar as métricas de perda do CRM
            </p>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            disabled={salvando}
            style={{
              background: "rgba(255,255,255,0.2)",
              border: 0,
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "#ffffff",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "24px" }}>
          <div
            style={{
              background: "#f1f5f9",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "12px 14px",
              marginBottom: "18px",
              fontSize: "0.85rem",
              color: "#334155",
            }}
          >
            <strong>Cliente: {pedido.nome}</strong> · Protocolo: {pedido.protocolo}
          </div>

          {erro && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "8px",
                padding: "10px 14px",
                marginBottom: "16px",
                fontSize: "0.85rem",
                color: "#991b1b",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertCircle size={16} />
              <span>{erro}</span>
            </div>
          )}

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                fontSize: "0.85rem",
                color: "#1e293b",
                marginBottom: "6px",
              }}
            >
              Motivo Principal da Perda <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <select
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.90rem",
                boxSizing: "border-box",
                background: "#ffffff",
              }}
              required
            >
              <option value="">Selecione o motivo...</option>
              {MOTIVOS_PERDA.map((m) => (
                <option key={m.chave} value={m.chave}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                fontSize: "0.85rem",
                color: "#1e293b",
                marginBottom: "6px",
              }}
            >
              Observações / Detalhamento (opcional)
            </label>
            <textarea
              rows={3}
              placeholder="Ex: Cliente preferiu aguardar o 2º semestre ou comprou com familiar..."
              value={detalhe}
              onChange={(e) => setDetalhe(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.88rem",
                boxSizing: "border-box",
                resize: "vertical",
              }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
            <button
              type="button"
              onClick={aoFechar}
              disabled={salvando}
              style={{
                padding: "9px 18px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#475569",
                fontWeight: 600,
                fontSize: "0.88rem",
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              style={{
                padding: "9px 20px",
                borderRadius: "8px",
                border: "none",
                background: "#475569",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.88rem",
                cursor: "pointer",
              }}
            >
              {salvando ? "Encerrando..." : "Confirmar Encerramento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ModalHistoricoProps {
  pedido: Pedido;
  aoFechar: () => void;
}

export function ModalHistoricoMovimentacoes({ pedido, aoFechar }: ModalHistoricoProps) {
  const metadados = extrairMetadadosCrm(pedido.observacoesInternas);
  const historico = metadados.historico;

  const NOMES_ETAPAS: Record<string, string> = {
    novo: "Novos pedidos",
    em_atendimento: "Em atendimento",
    visita_agendada: "Visita agendada",
    proposta: "Em proposta",
    ganho: "Negócio fechado",
    perdido: "Encerrados",
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "540px",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
            padding: "18px 24px",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <History size={20} color="#38bdf8" />
            <div>
              <h3 style={{ margin: 0, fontSize: "1.10rem", fontWeight: 700 }}>Histórico de Movimentações</h3>
              <p style={{ margin: 0, fontSize: "0.78rem", color: "#94a3b8" }}>
                Quem moveu o cartão e quando · {pedido.protocolo}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "rgba(255,255,255,0.2)",
              border: 0,
              borderRadius: "50%",
              width: "30px",
              height: "30px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "#ffffff",
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: "20px 24px", overflowY: "auto", flex: 1 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: "14px",
              borderBottom: "1px solid #e2e8f0",
              marginBottom: "16px",
              fontSize: "0.85rem",
            }}
          >
            <div>
              <span style={{ color: "#64748b" }}>Cliente:</span> <strong>{pedido.nome}</strong>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Criado em:</span> {dataCurta(pedido.criadoEm)}
            </div>
          </div>

          {historico.length === 0 ? (
            <div style={{ textAlign: "center", padding: "30px 10px", color: "#64748b" }}>
              <Clock size={36} color="#94a3b8" style={{ marginBottom: "10px" }} />
              <p style={{ margin: 0, fontWeight: 600 }}>Nenhuma movimentação registrada anteriormente.</p>
              <p style={{ margin: "4px 0 0", fontSize: "0.80rem" }}>
                O histórico registrará automaticamente quem moveu o cartão e quando a partir das próximas transições.
              </p>
            </div>
          ) : (
            <div style={{ position: "relative", paddingLeft: "24px" }}>
              <div
                style={{
                  position: "absolute",
                  left: "9px",
                  top: "8px",
                  bottom: "8px",
                  width: "2px",
                  background: "#e2e8f0",
                }}
              />
              {historico.map((item, idx) => (
                <div key={item.id || idx} style={{ position: "relative", marginBottom: "20px" }}>
                  <div
                    style={{
                      position: "absolute",
                      left: "-24px",
                      top: "2px",
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      background: item.para === "ganho" ? "#10b981" : item.para === "perdido" ? "#64748b" : "#3b82f6",
                      border: "3px solid #ffffff",
                      boxShadow: "0 0 0 1px #cbd5e1",
                    }}
                  />
                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "12px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "#1e293b",
                        marginBottom: "4px",
                      }}
                    >
                      <span>{NOMES_ETAPAS[item.de] || item.de}</span>
                      <ArrowRight size={13} color="#64748b" />
                      <span
                        style={{
                          color: item.para === "ganho" ? "#059669" : item.para === "perdido" ? "#dc2626" : "#2563eb",
                        }}
                      >
                        {NOMES_ETAPAS[item.para] || item.para}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        fontSize: "0.78rem",
                        color: "#64748b",
                      }}
                    >
                      <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <User size={12} /> {item.usuarioNome || item.usuario || "Equipe"}
                      </span>
                      <span>·</span>
                      <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <Clock size={12} /> {new Date(item.data).toLocaleString("pt-BR")}
                      </span>
                    </div>

                    {item.motivoPerda && (
                      <div
                        style={{
                          marginTop: "8px",
                          background: "#fef2f2",
                          border: "1px solid #fecaca",
                          borderRadius: "6px",
                          padding: "6px 10px",
                          fontSize: "0.78rem",
                          color: "#991b1b",
                        }}
                      >
                        <strong>Motivo da perda:</strong> {obterLabelMotivoPerda(item.motivoPerda)}
                        {item.detalhePerda ? ` — ${item.detalhePerda}` : ""}
                      </div>
                    )}

                    {item.valorFechamento && (
                      <div
                        style={{
                          marginTop: "8px",
                          background: "#ecfdf5",
                          border: "1px solid #a7f3d0",
                          borderRadius: "6px",
                          padding: "6px 10px",
                          fontSize: "0.78rem",
                          color: "#065f46",
                        }}
                      >
                        <strong>Fechamento:</strong> Imóvel {item.imovelCodigo || "Vinculado"} · Valor:{" "}
                        {reais(item.valorFechamento)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "flex-end",
            background: "#f8fafc",
          }}
        >
          <button
            type="button"
            onClick={aoFechar}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#334155",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
