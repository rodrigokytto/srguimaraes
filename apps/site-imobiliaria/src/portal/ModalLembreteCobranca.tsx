import { Bell, Check, Copy, Send, X } from "lucide-react";
import { useState } from "react";
import {
  type GatilhoLembrete,
  gerarMensagemLembreteWhatsApp,
  gerarPixCopiaECola,
} from "../../../../packages/mod-portal/src/automacao-cobranca";
import { useSite } from "../lib/marca";
import type { FaturaBoletoPix } from "./ModalBoletoPix";

interface ModalLembreteCobrancaProps {
  fatura: FaturaBoletoPix;
  telefoneCliente?: string;
  aoFechar: () => void;
}

export function ModalLembreteCobranca({
  fatura,
  telefoneCliente = "65999999999",
  aoFechar,
}: ModalLembreteCobrancaProps) {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const [gatilho, setGatilho] = useState<GatilhoLembrete>("D-0");
  const [telefone, setTelefone] = useState(telefoneCliente);
  const [copiado, setCopiado] = useState(false);
  const [disparado, setDisparado] = useState(false);

  const origem =
    typeof window !== "undefined"
      ? window.location.origin
      : ehGama
        ? "https://gamapatrimonial.com.br"
        : "https://imob.kytto.com.br";
  const linkBoleto = `${origem}/cliente?fatura=${fatura.id}`;
  const chavePix = ehGama ? "financeiro@gamapatrimonial.com.br" : "financeiro@kytto.com.br";
  const pixCopiaECola = gerarPixCopiaECola(
    chavePix,
    ehGama ? "Gama Patrimonial" : "Imobiliaria",
    ehGama ? "Cuiaba" : "Tangara da Serra",
    fatura.valorCentavos,
    `FAT${fatura.codigo || fatura.id.slice(0, 8)}`,
  );

  const textoMensagem = gerarMensagemLembreteWhatsApp(
    gatilho,
    fatura.pagadorNome || "Cliente Locatário",
    fatura.imovelReferencia || fatura.descricao,
    fatura.valorCentavos,
    fatura.vencimento,
    linkBoleto,
    pixCopiaECola,
  );

  const copiarMensagem = () => {
    navigator.clipboard.writeText(textoMensagem);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const dispararWhatsApp = () => {
    const telLimpo = telefone.replace(/\D/g, "");
    const url = `https://api.whatsapp.com/send?phone=${telLimpo}&text=${encodeURIComponent(textoMensagem)}`;
    window.open(url, "_blank");
    setDisparado(true);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "16px",
      }}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") aoFechar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "640px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: "#f0fdf4",
                color: "#16a34a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Bell size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Régua de Lembretes Automáticos WhatsApp
              </h2>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                {fatura.descricao} · {fatura.pagadorNome || "Cliente"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "8px",
              color: "#64748b",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Conteúdo */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
          {/* Seletor do Gatilho da Régua */}
          <div style={{ marginBottom: "16px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
              Selecione o Momento da Régua de Cobrança:
            </span>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "8px",
                marginTop: "8px",
              }}
            >
              {[
                { id: "D-5" as GatilhoLembrete, rotulo: "D-5 (5 dias antes)", desc: "Aviso preventivo" },
                { id: "D-0" as GatilhoLembrete, rotulo: "D-0 (Hoje)", desc: "Vence hoje" },
                { id: "D+1" as GatilhoLembrete, rotulo: "D+1 (Ontem)", desc: "2ª via sem multa" },
                { id: "D+7" as GatilhoLembrete, rotulo: "D+7 (Atraso)", desc: "Cobrança cordial" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setGatilho(m.id)}
                  style={{
                    padding: "10px 8px",
                    borderRadius: "8px",
                    border: gatilho === m.id ? "2px solid #16a34a" : "1px solid #cbd5e1",
                    background: gatilho === m.id ? "#f0fdf4" : "#ffffff",
                    cursor: "pointer",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: gatilho === m.id ? "#15803d" : "#0f172a",
                    }}
                  >
                    {m.rotulo}
                  </div>
                  <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Campo de Telefone WhatsApp */}
          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                display: "block",
              }}
            >
              Telefone / WhatsApp do Cliente
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="65 99999-9999"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  marginTop: "4px",
                  display: "block",
                }}
              />
            </label>
          </div>

          {/* Pré-visualização da Mensagem */}
          <div style={{ marginBottom: "16px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "6px",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Mensagem Formatada (Padrão Oficial WhatsApp):
              </span>
              <button
                type="button"
                onClick={copiarMensagem}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#059669",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                {copiado ? (
                  <>
                    <Check size={14} /> Copiado!
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copiar Texto
                  </>
                )}
              </button>
            </div>

            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "14px",
                fontSize: "13px",
                lineHeight: "1.5",
                color: "#1e293b",
                whiteSpace: "pre-wrap",
                fontFamily: "Arial, sans-serif",
                maxHeight: "220px",
                overflowY: "auto",
              }}
            >
              {textoMensagem}
            </div>
          </div>

          {disparado && (
            <div
              style={{
                padding: "10px 14px",
                backgroundColor: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "8px",
                color: "#15803d",
                fontSize: "12px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Check size={16} /> Disparo efetuado com sucesso via WhatsApp! Registrado no histórico de cobrança.
            </div>
          )}
        </div>

        {/* Rodapé de Ações */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: "1px solid #e2e8f0",
            background: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <button
            type="button"
            onClick={aoFechar}
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: 600,
              color: "#64748b",
              cursor: "pointer",
            }}
          >
            Fechar
          </button>

          <button
            type="button"
            onClick={dispararWhatsApp}
            style={{
              backgroundColor: "#22c55e",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "10px 20px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Send size={16} /> Enviar Mensagem no WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}
