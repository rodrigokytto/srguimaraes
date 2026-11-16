import { Printer, ShieldCheck, X } from "lucide-react";

export interface DadosContratoAssinado {
  id: string;
  referencia: string;
  titulo: string;
  inicio: string;
  fim?: string;
  texto: string;
  partes: {
    papel: string;
    nome: string;
    cpfCnpj: string;
    statusAssinatura: "assinado" | "pendente";
    dataHoraAssinatura?: string;
    ip?: string;
    geolocalizacao?: string;
  }[];
  hashDocumentoSha256: string;
  carimboTempoIcpBrasil: string;
}

interface Props {
  contrato: DadosContratoAssinado;
  aoFechar: () => void;
}

export default function ModalContratoAssinadoDigital({ contrato, aoFechar }: Props) {
  return (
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
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          width: "100%",
          maxWidth: 820,
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            padding: "16px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
            borderRadius: "12px 12px 0 0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#059669",
                color: "#ffffff",
                padding: "4px 8px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              ICP-BRASIL · LEI 14.063/2020
            </span>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              Instrumento Contratual Assinado Digitalmente
            </h3>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 700,
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <Printer size={15} /> Imprimir Cópia
            </button>
            <button
              type="button"
              onClick={aoFechar}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* CORPO */}
        <div style={{ padding: "24px", fontSize: 13, color: "#1e293b", lineHeight: 1.6 }}>
          <div style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: 14, marginBottom: 18 }}>
            <div style={{ fontSize: 12, color: "#059669", fontWeight: 800, textTransform: "uppercase" }}>
              {contrato.referencia}
            </div>
            <h2 style={{ margin: "4px 0", fontSize: 18, fontWeight: 900, color: "#0f172a" }}>{contrato.titulo}</h2>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              Vigência: de <strong>{contrato.inicio}</strong>{" "}
              {contrato.fim ? `até ${contrato.fim}` : "(Prazo Indeterminado)"}
            </div>
          </div>

          {/* CLÁUSULAS E TEXTO DO CONTRATO */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: "16px 20px",
              fontFamily: "serif",
              fontSize: 14,
              maxHeight: 280,
              overflowY: "auto",
              marginBottom: 20,
              whiteSpace: "pre-line",
            }}
          >
            {contrato.texto}
          </div>

          {/* HISTÓRICO DE SIGNATÁRIOS */}
          <div>
            <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
              Registro de Signatários & Assinaturas Eletrônicas Qualificadas
            </h4>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
              {contrato.partes.map((p) => (
                <div
                  key={p.cpfCnpj || p.nome}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 12,
                    background: p.statusAssinatura === "assinado" ? "#f0fdf4" : "#f8fafc",
                  }}
                >
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                      {p.papel}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        background: p.statusAssinatura === "assinado" ? "#dcfce7" : "#fef3c7",
                        color: p.statusAssinatura === "assinado" ? "#15803d" : "#92400e",
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      {p.statusAssinatura === "assinado" ? "✓ ASSINADO" : "PENDENTE"}
                    </span>
                  </div>

                  <strong style={{ fontSize: 13, color: "#0f172a" }}>{p.nome}</strong>
                  <div style={{ fontSize: 11, color: "#64748b" }}>CPF/CNPJ: {p.cpfCnpj}</div>

                  {p.statusAssinatura === "assinado" && (
                    <div
                      style={{
                        marginTop: 6,
                        paddingTop: 6,
                        borderTop: "1px dashed #cbd5e1",
                        fontSize: 10,
                        color: "#475569",
                      }}
                    >
                      <div>Data/Hora: {p.dataHoraAssinatura}</div>
                      <div>
                        IP: {p.ip} · Local: {p.geolocalizacao}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* CARIMBO DO TEMPO E INTEGRIDADE SHA-256 */}
          <div
            style={{
              marginTop: 20,
              background: "#f1f5f9",
              borderRadius: 8,
              padding: 14,
              border: "1px solid #cbd5e1",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <ShieldCheck size={32} color="#059669" />
            <div>
              <div style={{ fontWeight: 800, fontSize: 12, color: "#0f172a" }}>Integridade Criptográfica Garantida</div>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Carimbo do Tempo ICP-Brasil: <strong>{contrato.carimboTempoIcpBrasil}</strong>
              </div>
              <div style={{ fontSize: 10, fontFamily: "monospace", color: "#64748b", marginTop: 2 }}>
                SHA-256: {contrato.hashDocumentoSha256}
              </div>
            </div>
          </div>
        </div>

        {/* RODAPÉ */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "flex-end",
            background: "#f8fafc",
            borderRadius: "0 0 12px 12px",
          }}
        >
          <button
            type="button"
            onClick={aoFechar}
            style={{
              padding: "8px 20px",
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 700,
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
