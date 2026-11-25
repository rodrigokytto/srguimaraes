import { AlertTriangle, CheckCircle2, Clock, MessageSquare, Sparkles, Wrench, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { BAIRROS_TANGARA, type BairroTga } from "../lib/cepsTangara";

interface ModalSolicitarQualquerServicoProps {
  aberto: boolean;
  onFechar: () => void;
  onContinuarPlataforma?: (dados: {
    descricao: string;
    urgencia: "normal" | "urgente" | "imediato_24h";
    clienteNome: string;
    clienteTelefone: string;
    bairro: string;
    valorEstimado?: number;
  }) => void;
}

export const ModalSolicitarQualquerServico: React.FC<ModalSolicitarQualquerServicoProps> = ({
  aberto,
  onFechar,
  onContinuarPlataforma,
}) => {
  const [descricao, setDescricao] = useState("");
  const [urgencia, setUrgencia] = useState<"normal" | "urgente" | "imediato_24h">("imediato_24h");
  const [clienteNome, setClienteNome] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");
  const [bairro, setBairro] = useState(
    BAIRROS_TANGARA[0]?.nome || "Centro Comercial (Av. Brasil / Av. Tancredo Neves)",
  );
  const [valorEstimado, setValorEstimado] = useState("");
  const [enviandoWhats, setEnviandoWhats] = useState(false);

  if (!aberto) return null;

  const abrirWhatsappRapido = () => {
    if (!descricao.trim()) {
      alert("Por favor, descreva brevemente o que você precisa consertar ou reformar.");
      return;
    }
    setEnviandoWhats(true);

    const urgenciaTexto =
      urgencia === "imediato_24h"
        ? "🚨 *EMERGENCIAL / PLANTÃO 24H* (Chegada em até 25 min - Exige 50% de sinal)"
        : urgencia === "urgente"
          ? "⚡ *URGENTE* (Atendimento no mesmo dia)"
          : "📅 *PROGRAMADO* (Visita técnica agendada)";

    const msg =
      `*SOLICITAÇÃO DE SERVIÇO SOB MEDIDA · CASA NOVA RESOLVE* 🛠️\n\n` +
      `Olá, Casito! Preciso solicitar um serviço em Tangará da Serra:\n\n` +
      `👤 *Cliente:* ${clienteNome.trim() || "Cliente Tangará"}\n` +
      `📱 *WhatsApp:* ${clienteTelefone.trim() || "Não informado"}\n` +
      `📍 *Bairro:* ${bairro}\n` +
      `⏰ *Prioridade:* ${urgenciaTexto}\n` +
      `🔧 *Descrição do que preciso:*\n"${descricao.trim()}"\n\n` +
      (valorEstimado ? `💰 *Orçamento Pretendido:* R$ ${valorEstimado}\n\n` : "") +
      `Gostaria de confirmar a disponibilidade e o orçamento rápido!`;

    const telLimpo = clienteTelefone.replace(/\D/g, "");
    if (telLimpo.length >= 10) {
      fetch("/api/erp/resolve/whatsapp/enviar-confirmacao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefone: telLimpo,
          clienteNome: clienteNome.trim() || "Cliente Resolve",
          numeroOs: `OS-2026-${Math.floor(100 + Math.random() * 899)}`,
          protocolo: `CN-1811-${Math.floor(1000 + Math.random() * 8999)}`,
          dataAgendada: new Date().toLocaleDateString("pt-BR"),
          slotHorario: urgencia === "imediato_24h" ? "Imediato (em até 1 hora)" : "Horário Comercial",
          tecnicoNome: "Lucas Silveira (Frota Oficial)",
          tecnicoVeiculo: "Fiorino Branca · Placa QBA-4410",
          endereco: `${bairro} — Tangará da Serra/MT`,
          valorTotal: valorEstimado ? Number(valorEstimado.replace(/\D/g, "")) || 142.5 : 142.5,
          servicos: [{ titulo: descricao.trim() }],
        }),
      }).catch(() => {});
    }

    const urlWhats = `https://api.whatsapp.com/send?phone=5565996604681&text=${encodeURIComponent(msg)}`;
    window.open(urlWhats, "_blank");
    setEnviandoWhats(false);
    onFechar();
  };

  const handleAvancarPlataforma = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      alert("Por favor, descreva o que você precisa.");
      return;
    }
    if (onContinuarPlataforma) {
      onContinuarPlataforma({
        descricao,
        urgencia,
        clienteNome,
        clienteTelefone,
        bairro,
        valorEstimado: valorEstimado ? Number(valorEstimado.replace(/\D/g, "")) : undefined,
      });
    }
    onFechar();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: backdrop modal
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop modal
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 99999,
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
          maxWidth: "640px",
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          padding: "24px",
          position: "relative",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "16px" }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <span
                style={{
                  background: "#eff6ff",
                  color: "#1d4ed8",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Sparkles size={12} />
                SOLICITAÇÃO SOB MEDIDA
              </span>
              <span
                style={{
                  background: "#fef3c7",
                  color: "#92400e",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                QUALQUER TIPO DE REPARO OU REFORMA
              </span>
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
              Pedir Qualquer Serviço & Agendamento Rápido
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0" }}>
              Não encontrou no catálogo? Descreva com suas próprias palavras e nossa equipe atende você na hora!
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "#f1f5f9",
              border: "none",
              borderRadius: "8px",
              padding: "8px",
              cursor: "pointer",
              color: "#475569",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleAvancarPlataforma}>
          {/* Nível de Urgência */}
          <div style={{ marginBottom: "16px" }}>
            <label
              style={{ display: "block", fontSize: "12px", fontWeight: 800, color: "#334155", marginBottom: "6px" }}
            >
              Nível de Urgência do Chamado:
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setUrgencia("imediato_24h")}
                style={{
                  padding: "10px",
                  borderRadius: "10px",
                  border: urgencia === "imediato_24h" ? "2px solid #ef4444" : "1px solid #cbd5e1",
                  background: urgencia === "imediato_24h" ? "#fef2f2" : "#ffffff",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#dc2626",
                    fontWeight: 800,
                    fontSize: "12px",
                  }}
                >
                  <AlertTriangle size={14} />
                  <span>Plantão 24h</span>
                </div>
                <div style={{ fontSize: "11px", color: "#475569", marginTop: "2px" }}>
                  Viatura em até 25 min · Exige 50% de sinal
                </div>
              </button>

              <button
                type="button"
                onClick={() => setUrgencia("urgente")}
                style={{
                  padding: "10px",
                  borderRadius: "10px",
                  border: urgencia === "urgente" ? "2px solid #f59e0b" : "1px solid #cbd5e1",
                  background: urgencia === "urgente" ? "#fffbeb" : "#ffffff",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#b45309",
                    fontWeight: 800,
                    fontSize: "12px",
                  }}
                >
                  <Clock size={14} />
                  <span>Urgente</span>
                </div>
                <div style={{ fontSize: "11px", color: "#475569", marginTop: "2px" }}>
                  Mesmo dia · Horário prioritário
                </div>
              </button>

              <button
                type="button"
                onClick={() => setUrgencia("normal")}
                style={{
                  padding: "10px",
                  borderRadius: "10px",
                  border: urgencia === "normal" ? "2px solid #10b981" : "1px solid #cbd5e1",
                  background: urgencia === "normal" ? "#f0fdf4" : "#ffffff",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#047857",
                    fontWeight: 800,
                    fontSize: "12px",
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>Programado</span>
                </div>
                <div style={{ fontSize: "11px", color: "#475569", marginTop: "2px" }}>Orçamento e data agendada</div>
              </button>
            </div>
            {urgencia === "imediato_24h" && (
              <div
                style={{
                  marginTop: "8px",
                  background: "#fee2e2",
                  border: "1px solid #fecaca",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  fontSize: "12px",
                  color: "#991b1b",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <AlertTriangle size={14} color="#dc2626" />
                <span>
                  <strong>Aviso de Chamado Emergencial:</strong> É obrigatório o adiantamento de{" "}
                  <strong>50% do valor (sinal)</strong> via Pix, TED ou Cartão para o deslocamento imediato da viatura.
                  A IA valida seu comprovante e dá baixa automática em segundos!
                </span>
              </div>
            )}
          </div>

          {/* O que você precisa consertar / reformar */}
          <div style={{ marginBottom: "16px" }}>
            <label
              style={{ display: "block", fontSize: "12px", fontWeight: 800, color: "#334155", marginBottom: "4px" }}
            >
              Descreva o que você precisa consertar, instalar ou reformar: *
            </label>
            <textarea
              required
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex: Bomba do poço parou de puxar água e cheira a queimado; ou: vazamento no cano principal atrás da pia da cozinha; ou: trocar todo o forro da garagem que caiu com a chuva..."
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                fontFamily: "inherit",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Campos de Contato e Bairro */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
            <div>
              <label
                style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}
              >
                Seu Nome:
              </label>
              <input
                type="text"
                value={clienteNome}
                onChange={(e) => setClienteNome(e.target.value)}
                placeholder="Ex: Carlos Roberto"
                style={{
                  width: "100%",
                  padding: "9px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}
              >
                Seu WhatsApp (com DDD):
              </label>
              <input
                type="tel"
                value={clienteTelefone}
                onChange={(e) => setClienteTelefone(e.target.value)}
                placeholder="(65) 90000-0001"
                style={{
                  width: "100%",
                  padding: "9px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
            <div>
              <label
                style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}
              >
                Bairro em Tangará da Serra:
              </label>
              <select
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  boxSizing: "border-box",
                  background: "#ffffff",
                }}
              >
                {BAIRROS_TANGARA.map((b: BairroTga) => (
                  <option key={b.nome} value={b.nome}>
                    {b.nome} ({b.taxaDeslocamento === 0 ? "Taxa Zero" : `Taxa R$ ${b.taxaDeslocamento}`})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}
              >
                Orçamento Pretendido / Estimado (R$):
              </label>
              <input
                type="text"
                value={valorEstimado}
                onChange={(e) => setValorEstimado(e.target.value)}
                placeholder="Ex: 350,00"
                style={{
                  width: "100%",
                  padding: "9px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Botões de Ação */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <button
              type="button"
              onClick={abrirWhatsappRapido}
              disabled={enviandoWhats}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "10px",
                border: "none",
                background: "#16a34a",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 900,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 4px 14px rgba(22, 163, 74, 0.35)",
              }}
            >
              <MessageSquare size={18} />
              <span>Agendar Rápido pelo WhatsApp com IA Casito →</span>
            </button>

            <button
              type="submit"
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "10px",
                border: "1px solid #0f172a",
                background: "#0f172a",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <Wrench size={16} />
              <span>Continuar Agendamento e Pagamento de 50% na Plataforma</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
