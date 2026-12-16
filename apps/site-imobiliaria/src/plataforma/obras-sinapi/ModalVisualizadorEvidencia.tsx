import {
  Calendar,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  FileCheck,
  FileText,
  MapPin,
  RotateCw,
  Share2,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useState } from "react";
import type { AnexoObra, ObraConstrucao } from "./tiposObrasSinapi";

interface Props {
  evidencia: AnexoObra;
  obra: ObraConstrucao;
  onFechar: () => void;
  onCompartilharWhatsapp?: (evidencia: AnexoObra) => void;
  onExibirToast?: (msg: string) => void;
}

export default function ModalVisualizadorEvidencia({
  evidencia,
  obra,
  onFechar,
  onCompartilharWhatsapp,
  onExibirToast,
}: Props) {
  const [zoom, setZoom] = useState(1);
  const [rotacao, setRotacao] = useState(0);
  const [copiado, setCopiado] = useState(false);

  const isFoto =
    evidencia.categoriaEvidencia === "foto_canteiro" ||
    evidencia.nome.match(/\.(jpg|jpeg|png|webp|gif)$/i) ||
    evidencia.previewUrl;

  const isLaudo =
    evidencia.categoriaEvidencia === "laudo_tecnico" ||
    evidencia.categoriaEvidencia === "ensaio_tecnologico" ||
    evidencia.categoriaEvidencia === "laudo_pericial" ||
    evidencia.nome.toLowerCase().includes("laudo") ||
    evidencia.nome.toLowerCase().includes("ensaio");

  const isComprovante =
    evidencia.categoriaEvidencia === "comprovante_baixa" ||
    evidencia.nome.toLowerCase().includes("comprovante") ||
    evidencia.nome.toLowerCase().includes("pix") ||
    evidencia.nome.toLowerCase().includes("ted");

  const getBadgeCategoria = () => {
    if (isFoto) {
      return {
        rotulo: "Foto de Vistoria / Canteiro",
        cor: "#0284c7",
        bg: "#f0f9ff",
        borda: "#bae6fd",
        icone: <Camera size={14} />,
      };
    }
    if (isLaudo) {
      return {
        rotulo: "Laudo Técnico / Ensaio FCK",
        cor: "#7c3aed",
        bg: "#f5f3ff",
        borda: "#ddd6fe",
        icone: <FileCheck size={14} />,
      };
    }
    if (isComprovante) {
      return {
        rotulo: "Comprovante Bancário de Baixa ERP",
        cor: "#16a34a",
        bg: "#f0fdf4",
        borda: "#bbf7d0",
        icone: <CheckCircle2 size={14} />,
      };
    }
    return {
      rotulo: "Documento Técnico EAP",
      cor: "#d97706",
      bg: "#fffbeb",
      borda: "#fde68a",
      icone: <FileText size={14} />,
    };
  };

  const badge = getBadgeCategoria();

  const handleDownload = () => {
    // Simula download criando elemento temporário
    const link = document.createElement("a");
    link.href = evidencia.previewUrl || "#";
    link.download = evidencia.nome;
    if (evidencia.previewUrl) {
      link.click();
    }
    onExibirToast?.(`Iniciando download de "${evidencia.nome}" (${evidencia.tamanhoKb} KB)`);
  };

  const handleCopiarDados = () => {
    const texto = `EVIDÊNCIA TÉCNICA · GUIMARÃES CONSTRUTORA\nObra: ${obra.nome}\nArquivo: ${evidencia.nome} (${evidencia.tamanhoKb} KB)\nCategoria: ${badge.rotulo}\nLocalização: ${evidencia.geolocalizacao || "Tangará da Serra - MT"}\nData: ${evidencia.dataUpload}\nDescrição: ${evidencia.descricao || "Vistoria e conformidade técnica atestada pela fiscalização."}`;
    navigator.clipboard?.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
    onExibirToast?.("Dados da evidência copiados para a área de transferência!");
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.85)",
        backdropFilter: "blur(6px)",
        zIndex: 999999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        overflowY: "auto",
      }}
      onClick={onFechar}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 16,
          maxWidth: 900,
          width: "100%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
          border: "1px solid #cbd5e1",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* BARRA SUPERIOR DO VISUALIZADOR */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 20px",
            background: "#0f172a",
            color: "#ffffff",
            borderBottom: "2px solid #ea580c",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: badge.bg,
                color: badge.cor,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: `1px solid ${badge.borda}`,
              }}
            >
              {badge.icone}
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <strong style={{ fontSize: 14, color: "#ffffff", letterSpacing: 0.3 }}>{evidencia.nome}</strong>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: 12,
                    background: badge.bg,
                    color: badge.cor,
                    border: `1px solid ${badge.borda}`,
                  }}
                >
                  {badge.rotulo}
                </span>
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                {obra.nome} · {evidencia.tamanhoKb} KB · Upload em {evidencia.dataUpload}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(z + 0.25, 2.5))}
              style={{
                padding: "6px 10px",
                background: "#1e293b",
                border: "1px solid #334155",
                borderRadius: 6,
                color: "#e2e8f0",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
              title="Aumentar Zoom"
            >
              <ZoomIn size={14} /> Zoom +
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(z - 0.25, 0.75))}
              style={{
                padding: "6px 10px",
                background: "#1e293b",
                border: "1px solid #334155",
                borderRadius: 6,
                color: "#e2e8f0",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
              title="Reduzir Zoom"
            >
              <ZoomOut size={14} /> Zoom -
            </button>
            <button
              type="button"
              onClick={() => setRotacao((r) => (r + 90) % 360)}
              style={{
                padding: "6px 10px",
                background: "#1e293b",
                border: "1px solid #334155",
                borderRadius: 6,
                color: "#e2e8f0",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
              title="Girar 90 graus"
            >
              <RotateCw size={14} /> Girar
            </button>
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "6px",
                background: "transparent",
                color: "#94a3b8",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                marginLeft: 4,
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ÁREA DE VISUALIZAÇÃO PRINCIPAL (FOTO OU DOCUMENTO) */}
        <div
          style={{
            flex: 1,
            background: "#0b0f19",
            minHeight: 340,
            maxHeight: 460,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            position: "relative",
            padding: 16,
          }}
        >
          {evidencia.previewUrl ? (
            <img
              src={evidencia.previewUrl}
              alt={evidencia.nome}
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                transform: `scale(${zoom}) rotate(${rotacao}deg)`,
                transition: "transform 0.2s ease-in-out",
                borderRadius: 8,
                boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
              }}
            />
          ) : isFoto ? (
            // Canvas blueprint simulado de alta fidelidade para fotos do canteiro
            <div
              style={{
                width: "100%",
                height: 320,
                borderRadius: 8,
                background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
                border: "1px solid #334155",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                padding: 24,
                textAlign: "center",
                transform: `scale(${zoom}) rotate(${rotacao}deg)`,
                transition: "transform 0.2s ease-in-out",
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: "rgba(234, 88, 12, 0.15)",
                  border: "2px solid #ea580c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <Camera size={36} color="#f97316" />
              </div>
              <strong style={{ fontSize: 16, color: "#f8fafc" }}>{evidencia.nome}</strong>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "#94a3b8", maxWidth: 540 }}>
                {evidencia.descricao ||
                  "Registro fotográfico homologado da vistoria técnica no canteiro central em Tangará da Serra/MT."}
              </p>
              <div
                style={{
                  marginTop: 14,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 12px",
                  borderRadius: 20,
                  background: "rgba(16, 185, 129, 0.1)",
                  border: "1px solid #10b981",
                  fontSize: 11,
                  color: "#34d399",
                  fontWeight: 700,
                }}
              >
                <MapPin size={13} /> {evidencia.geolocalizacao || "Tangará da Serra - MT · Canteiro Central"}
              </div>
            </div>
          ) : (
            // Visualizador estilizado para laudos e documentos técnicos
            <div
              style={{
                width: "85%",
                height: 320,
                borderRadius: 8,
                background: "#ffffff",
                boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
                display: "flex",
                flexDirection: "column",
                padding: 24,
                transform: `scale(${zoom}) rotate(${rotacao}deg)`,
                transition: "transform 0.2s ease-in-out",
                overflowY: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "2px solid #0f172a",
                  paddingBottom: 10,
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 6,
                      background: "#0f172a",
                      color: "#ea580c",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 900,
                      fontSize: 16,
                    }}
                  >
                    G
                  </div>
                  <div>
                    <strong style={{ fontSize: 13, color: "#0f172a", textTransform: "uppercase" }}>
                      Guimarães Construtora · Laudo Técnico
                    </strong>
                    <div style={{ fontSize: 10, color: "#64748b" }}>
                      Responsabilidade Técnica: Engª Juliana Mendes Prado · CREA-MT 098432/D
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    padding: "3px 8px",
                    borderRadius: 4,
                    background: "#f1f5f9",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#334155",
                  }}
                >
                  Ofício nº {evidencia.id.toUpperCase()}
                </span>
              </div>

              <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.6 }}>
                <p style={{ margin: "0 0 10px 0" }}>
                  <strong>Documento Analisado:</strong> {evidencia.nome}
                </p>
                <p style={{ margin: "0 0 10px 0" }}>
                  <strong>Obra / Empreendimento:</strong> {obra.nome} ({obra.localizacao || "Av. Tancredo Neves, 880"})
                </p>
                <p style={{ margin: "0 0 10px 0" }}>
                  <strong>Parecer Conclusivo da Fiscalização:</strong>{" "}
                  {evidencia.descricao ||
                    "Os ensaios e vistorias executadas no canteiro comprovaram atendimento integral aos critérios de estabilidade, resistência mecânica e segurança contra incêndio e pânico (AVCB/PPCI)."}
                </p>
              </div>

              <div
                style={{
                  marginTop: "auto",
                  paddingTop: 12,
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 10,
                  color: "#64748b",
                }}
              >
                <span>📍 Tangará da Serra/MT · {evidencia.dataUpload}</span>
                <span style={{ color: "#16a34a", fontWeight: 700 }}>✓ Assinatura Digital ICP-Brasil Homologada</span>
              </div>
            </div>
          )}
        </div>

        {/* PAINEL DE METADADOS E AÇÕES */}
        <div
          style={{
            padding: "16px 20px",
            background: "#f8fafc",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12, color: "#475569" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <Calendar size={14} color="#64748b" /> {evidencia.dataUpload}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <MapPin size={14} color="#ea580c" /> {evidencia.geolocalizacao || "Tangará da Serra - MT"}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <UserCheck size={14} color="#16a34a" /> Fiscalização Homologada
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={handleCopiarDados}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "8px 12px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <Copy size={14} /> {copiado ? "Copiado!" : "Copiar Ficha"}
            </button>

            {onCompartilharWhatsapp && (
              <button
                type="button"
                onClick={() => onCompartilharWhatsapp(evidencia)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "8px 12px",
                  background: "#16a34a",
                  border: "none",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#ffffff",
                  cursor: "pointer",
                }}
              >
                <Share2 size={14} /> WhatsApp
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "8px 14px",
                background: "#e0531a",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#ffffff",
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(224, 83, 26, 0.3)",
              }}
            >
              <Download size={14} /> Baixar Arquivo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
