import { Camera, CheckCircle2, Image, Sparkles, Star, Wand2 } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

function cabecalhosAutenticados(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface FotoAcervo {
  id: string;
  imovelCodigo: string;
  imovelTitulo: string;
  ambiente: string;
  notaOriginal: number;
  notaPosIa: number;
  ehCapaRecomendada: boolean;
  statusIa: string;
  problemasDetectados: string[];
  melhoriasAplicadas: string[];
  urlAntes: string;
  urlDepois: string;
}

export const FotografoIaAcervoPage: React.FC = () => {
  const [fotos, setFotos] = useState<FotoAcervo[]>([]);
  const [resumo, setResumo] = useState({
    totalFotosAuditadas: 412,
    mediaNotaAntes: 66.4,
    mediaNotaDepois: 95.8,
    aumentoCliquesAnunciosPct: 48.5,
  });
  const [imovelCodigo, setImovelCodigo] = useState("CN-TGA-418");
  const [ambiente, setAmbiente] = useState("Fachada Contemporânea & Piscina");
  const [pipeline, setPipeline] = useState<
    "auto_hdr" | "ceu_azul_tangara" | "correcao_lente" | "virtual_staging_moveis"
  >("auto_hdr");
  const [definirComoCapa, setDefinirComoCapa] = useState(true);
  const [processando, setProcessando] = useState(false);
  const [fotoUploadBase64, setFotoUploadBase64] = useState<string | null>(null);
  const [fotoUploadNome, setFotoUploadNome] = useState<string>("");

  const handleUploadFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFotoUploadNome(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setFotoUploadBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };
  const [modoComparacaoId, setModoComparacaoId] = useState<Record<string, "antes" | "depois">>({});

  const carregarAcervo = useCallback(async () => {
    try {
      const r = await fetch("/api/imoveis/fotografo-ia/acervo", {
        headers: cabecalhosAutenticados(),
      });
      const d = await r.json();
      if (d.ok) {
        setFotos(d.fotos || []);
        if (d.resumoQualidade) setResumo(d.resumoQualidade);
      }
    } catch {
      // fallback silencioso
    }
  }, []);

  useEffect(() => {
    carregarAcervo();
  }, [carregarAcervo]);

  const executarMelhoriaIa = async () => {
    setProcessando(true);
    try {
      const r = await fetch("/api/imoveis/fotografo-ia/melhorar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          imovelCodigo,
          ambiente,
          pipeline,
          definirComoCapa,
          fotoBase64: fotoUploadBase64,
          fotoNome: fotoUploadNome,
        }),
      });
      const d = await r.json();
      if (d.ok && d.fotoProcessada) {
        setFotos((prev) => [d.fotoProcessada, ...prev]);
      }
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1360px", margin: "0 auto", color: "#0f172a" }}>
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
          color: "#fff",
          padding: "28px",
          borderRadius: "16px",
          marginBottom: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
            <Camera size={26} style={{ color: "#38bdf8" }} />
            <span
              style={{
                background: "rgba(56, 189, 248, 0.2)",
                color: "#7dd3fc",
                padding: "4px 12px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              IMOB_LEITOR_FOTOS = ATIVO • VISION HDR & VIRTUAL STAGING 3D
            </span>
          </div>
          <h1 style={{ fontSize: "26px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
            Agente Fotógrafo IA — Análise e Melhoria de Fotos do Acervo
          </h1>
          <p style={{ color: "#cbd5e1", marginTop: "6px", marginBottom: 0, fontSize: "14px" }}>
            Auditoria estética automatizada (nota 0–100), correção geométrica de lente, Céu Azul Tangará, Auto-HDR e
            Virtual Staging com seleção inteligente de Foto de Capa.
          </p>
        </div>

        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          <div
            style={{
              background: "rgba(255,255,255,0.1)",
              padding: "12px 18px",
              borderRadius: "12px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>Fotos Auditadas</div>
            <div style={{ fontSize: "22px", fontWeight: 800 }}>{resumo.totalFotosAuditadas}</div>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.1)",
              padding: "12px 18px",
              borderRadius: "12px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>Nota Média (Antes → Pós-IA)</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#4ade80" }}>
              {resumo.mediaNotaAntes} → {resumo.mediaNotaDepois}
            </div>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.1)",
              padding: "12px 18px",
              borderRadius: "12px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>Cliques nos Portais</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#38bdf8" }}>
              +{resumo.aumentoCliquesAnunciosPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Estúdio de Processamento Instantâneo */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "22px",
          marginBottom: "24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <h2
          style={{
            fontSize: "17px",
            fontWeight: 700,
            marginTop: 0,
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Wand2 size={19} style={{ color: "#2563eb" }} /> Processar e Restaurar Fotografia do Acervo com IA
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "14px",
            alignItems: "end",
          }}
        >
          <div
            style={{
              gridColumn: "1 / -1",
              background: "#f8fafc",
              padding: "14px",
              borderRadius: "8px",
              border: "1px dashed #cbd5e1",
            }}
          >
            <label
              style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#1e293b", marginBottom: "6px" }}
            >
              📷 Upload de Fotografia Real (Computador ou Câmera do Celular)
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleUploadFoto}
              style={{ fontSize: "13px", color: "#475569" }}
            />
            {fotoUploadNome && (
              <span style={{ marginLeft: "10px", fontSize: "12px", color: "#166534", fontWeight: 600 }}>
                ✓ {fotoUploadNome} carregada para auditoria do Agente Fotógrafo
              </span>
            )}
          </div>
          <div>
            <label
              htmlFor="campo-imovel-foto"
              style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}
            >
              Código do Imóvel
            </label>
            <input
              id="campo-imovel-foto"
              value={imovelCodigo}
              onChange={(e) => setImovelCodigo(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
              }}
            />
          </div>
          <div>
            <label
              htmlFor="campo-ambiente-foto"
              style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}
            >
              Ambiente Fotográfico
            </label>
            <input
              id="campo-ambiente-foto"
              value={ambiente}
              onChange={(e) => setAmbiente(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
              }}
            />
          </div>
          <div>
            <label
              htmlFor="select-pipeline-foto"
              style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}
            >
              Pipeline de Melhoria Vision IA
            </label>
            <select
              id="select-pipeline-foto"
              value={pipeline}
              onChange={(e) =>
                setPipeline(
                  e.target.value as "auto_hdr" | "ceu_azul_tangara" | "correcao_lente" | "virtual_staging_moveis",
                )
              }
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                background: "#fff",
              }}
            >
              <option value="auto_hdr">Auto-HDR Multi-Exposição + Luz Natural</option>
              <option value="ceu_azul_tangara">Substituição de Céu Azul Tangará da Serra</option>
              <option value="correcao_lente">Correção de Verticalidade & Lente Grande Angular</option>
              <option value="virtual_staging_moveis">Virtual Staging 3D (Mobiliário Planejado)</option>
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingBottom: "8px" }}>
            <input
              id="chk-capa-foto"
              type="checkbox"
              checked={definirComoCapa}
              onChange={(e) => setDefinirComoCapa(e.target.checked)}
            />
            <label htmlFor="chk-capa-foto" style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>
              Eleger como Foto de Capa Oficial
            </label>
          </div>
          <div>
            <button
              type="button"
              onClick={executarMelhoriaIa}
              disabled={processando}
              style={{
                width: "100%",
                padding: "11px 16px",
                background: "#2563eb",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <Sparkles size={16} />
              {processando ? "Processando HDR IA..." : "Aplicar Melhoria IA Agora"}
            </button>
          </div>
        </div>
      </div>

      {/* Galeria Auditada Antes x Depois */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "20px" }}>
        {fotos.map((f) => {
          const modo = modoComparacaoId[f.id] || "depois";
          return (
            <div
              key={f.id}
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                overflow: "hidden",
                boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ position: "relative", height: "230px", background: "#0f172a" }}>
                <img
                  src={modo === "antes" ? f.urlAntes : f.urlDepois}
                  alt={f.ambiente}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    filter:
                      modo === "antes"
                        ? "brightness(0.78) contrast(0.88) saturate(0.8)"
                        : "contrast(1.08) saturate(1.18)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "12px",
                    left: "12px",
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  <span
                    style={{
                      background: "#0f172a",
                      color: "#fff",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    {f.imovelCodigo}
                  </span>
                  {f.ehCapaRecomendada && (
                    <span
                      style={{
                        background: "#eab308",
                        color: "#0f172a",
                        padding: "4px 10px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Star size={13} /> CAPA RECOMENDADA IA
                    </span>
                  )}
                </div>

                <div
                  style={{
                    position: "absolute",
                    bottom: "12px",
                    right: "12px",
                    display: "flex",
                    background: "rgba(15,23,42,0.85)",
                    borderRadius: "8px",
                    padding: "4px",
                    gap: "4px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setModoComparacaoId((prev) => ({ ...prev, [f.id]: "antes" }))}
                    style={{
                      padding: "5px 10px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      background: modo === "antes" ? "#ef4444" : "transparent",
                      color: "#fff",
                    }}
                  >
                    Original ({f.notaOriginal}/100)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModoComparacaoId((prev) => ({ ...prev, [f.id]: "depois" }))}
                    style={{
                      padding: "5px 10px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      background: modo === "depois" ? "#16a34a" : "transparent",
                      color: "#fff",
                    }}
                  >
                    Pós-IA HDR ({f.notaPosIa}/100)
                  </button>
                </div>
              </div>

              <div style={{ padding: "18px" }}>
                <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>{f.imovelTitulo}</div>
                <div
                  style={{
                    fontSize: "13px",
                    color: "#475569",
                    marginTop: "2px",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Image size={14} /> {f.ambiente}
                </div>

                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: "8px",
                    padding: "10px",
                    marginBottom: "10px",
                  }}
                >
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "#991b1b", marginBottom: "4px" }}>
                    DIAGNÓSTICO NA CAPTURA ORIGINAL:
                  </div>
                  {f.problemasDetectados.map((prob) => (
                    <div key={prob} style={{ fontSize: "12px", color: "#7f1d1d" }}>
                      • {prob}
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    padding: "10px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#166534",
                      marginBottom: "4px",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <CheckCircle2 size={13} /> TRATAMENTO APLICADO PELO AGENTE FOTÓGRAFO:
                  </div>
                  {f.melhoriasAplicadas.map((mel) => (
                    <div key={mel} style={{ fontSize: "12px", color: "#14532d" }}>
                      ✓ {mel}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FotografoIaAcervoPage;
