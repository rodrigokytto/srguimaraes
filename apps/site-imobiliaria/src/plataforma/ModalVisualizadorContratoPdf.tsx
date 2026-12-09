import { Download, ExternalLink, FileText, ShieldCheck, X } from "lucide-react";
import type { ContratoAssinadoKytto } from "../lib/contratosArmazenamentoKytto";

interface ModalVisualizadorContratoPdfProps {
  contrato: ContratoAssinadoKytto;
  aberto: boolean;
  onFechar: () => void;
}

export default function ModalVisualizadorContratoPdf({
  contrato,
  aberto,
  onFechar,
}: ModalVisualizadorContratoPdfProps) {
  if (!aberto) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(6px)",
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
          borderRadius: 16,
          width: "95vw",
          maxWidth: 1100,
          height: "90vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO DO VISUALIZADOR */}
        <div
          style={{
            padding: "16px 20px",
            background: "#0f172a",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FileText size={22} color="#38bdf8" />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{contrato.titulo}</h3>
                <span
                  style={{
                    background: "#166534",
                    color: "#dcfce7",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: 4,
                  }}
                >
                  {contrato.numeroContrato}
                </span>
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "monospace", marginTop: 2 }}>
                SHA-256: {contrato.hashSha256}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <a
              href={contrato.arquivoUrl}
              download={contrato.arquivoNome}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 6,
                background: "#0284c7",
                color: "#ffffff",
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <Download size={14} /> Baixar PDF Original
            </a>

            <a
              href={contrato.arquivoUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 6,
                background: "#334155",
                color: "#ffffff",
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <ExternalLink size={14} /> Abrir em Nova Aba
            </a>

            <button
              type="button"
              onClick={onFechar}
              style={{
                background: "transparent",
                border: "none",
                color: "#cbd5e1",
                cursor: "pointer",
                padding: 4,
              }}
              title="Fechar"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* CORPO COM VISUALIZADOR DE PDF E LATERAL DE METADADOS */}
        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
          {/* PAINEL LATERAL ESQUERDO: METADADOS E EVIDÊNCIAS */}
          <div
            style={{
              width: 320,
              background: "#f8fafc",
              borderRight: "1px solid #e2e8f0",
              padding: 16,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 16,
              fontSize: 12,
            }}
          >
            <div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: "#166534",
                  background: "#dcfce7",
                  padding: "2px 6px",
                  borderRadius: 4,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={12} /> CUSTÓDIA COFRE PERMANENTE
              </span>
              <h4 style={{ margin: "6px 0 2px", fontSize: 13, fontWeight: 800, color: "#0f172a" }}>
                Validade Jurídica Homologada
              </h4>
              <p style={{ margin: 0, fontSize: 11, color: "#64748b" }}>
                Conformidade com a MP nº 2.200-2/2001 (Art. 10, §2º) e Lei Federal nº 14.063/2020.
              </p>
            </div>

            <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>Dados do Instrumento:</div>
              <div style={{ color: "#475569" }}>
                Tipo: <strong>{contrato.tipoNome}</strong>
              </div>
              <div style={{ color: "#475569" }}>
                Vigência: <strong>{contrato.vigencia}</strong>
              </div>
              <div style={{ color: "#475569" }}>
                Data de Assinatura: <strong>{contrato.dataAssinatura}</strong>
              </div>
              <div style={{ color: "#475569" }}>
                Mensalidade: <strong>{contrato.valorMensalFormatado}</strong>
              </div>
              <div style={{ color: "#475569" }}>
                Vencimento: <strong>Todo dia {contrato.diaVencimento}</strong>
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>Signatários Certificados:</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {contrato.signatarios.map((s, i) => (
                  <div key={i} style={{ borderLeft: "2px solid #16a34a", paddingLeft: 8 }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{s.nome}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      {s.papel} · <span style={{ color: "#166534" }}>✓ Assinado</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontWeight: 800, color: "#0f172a", marginBottom: 4 }}>Partes Contratantes:</div>
              <div style={{ color: "#475569", marginBottom: 4 }}>
                <strong>Contratada:</strong> {contrato.empresaGestora}
              </div>
              <div style={{ color: "#475569" }}>
                <strong>Contratante:</strong> {contrato.clienteNome}
              </div>
            </div>
          </div>

          {/* VISUALIZADOR DE PDF EM IFRAME */}
          <div style={{ flex: 1, position: "relative", background: "#525659" }}>
            <iframe
              src={`${contrato.arquivoUrl}#toolbar=1&navpanes=0`}
              title={contrato.titulo}
              style={{
                width: "100%",
                height: "100%",
                border: "none",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
