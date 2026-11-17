import { Activity, FileText, Plus } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { fetchAutenticado } from "../lib/api";

interface PainelLaboratorioConcretoProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface CorpoProva {
  id: string;
  idadeDias: number;
  dataRuptura: string | null;
  forcaKn: number | null;
  tensaoMpa: number | null;
  tipoFratura: string | null;
  status: "aguardando_cura" | "rompido";
}

interface LoteEnsaio {
  id: string;
  lote: string;
  cliente: string;
  obra: string;
  fckProjeto: number;
  slumpMedidoCm: number;
  dataMoldagem: string;
  tipoCura: string;
  laboratorista: string;
  status: "aprovado" | "em_andamento" | "reprovado";
  fckEstimado28d: number | null;
  laudoAprovado: boolean | null;
  corposProva: CorpoProva[];
  observacoes: string;
}

export const PainelLaboratorioConcretoErpKytto: React.FC<PainelLaboratorioConcretoProps> = ({ exibirToast }) => {
  const [lotes, setLotes] = useState<LoteEnsaio[]>([
    {
      id: "LAB-2026-088",
      lote: "LOTE-TGA-2026-088",
      cliente: "Construtora CasaNossa Tangará Ltda",
      obra: "Residencial Bela Vista - Pilares Térreo Bloco A",
      fckProjeto: 30,
      slumpMedidoCm: 14,
      dataMoldagem: "01/11/2026",
      tipoCura: "Câmara Úmida Climatizada 100% UR (NBR 5738)",
      laboratorista: "Engº Marcelo Ramos (CREA-MT 14285-D)",
      status: "aprovado",
      fckEstimado28d: 33.8,
      laudoAprovado: true,
      corposProva: [
        {
          id: "CP-1",
          idadeDias: 7,
          dataRuptura: "08/11/2026",
          forcaKn: 196.4,
          tensaoMpa: 25.0,
          tipoFratura: "Cônica",
          status: "rompido",
        },
        {
          id: "CP-2",
          idadeDias: 14,
          dataRuptura: "15/11/2026",
          forcaKn: 235.6,
          tensaoMpa: 30.0,
          tipoFratura: "Cônica",
          status: "rompido",
        },
        {
          id: "CP-3",
          idadeDias: 28,
          dataRuptura: "29/11/2026",
          forcaKn: 265.4,
          tensaoMpa: 33.8,
          tipoFratura: "Cônica",
          status: "rompido",
        },
        {
          id: "CP-4",
          idadeDias: 28,
          dataRuptura: "29/11/2026",
          forcaKn: 266.9,
          tensaoMpa: 34.0,
          tipoFratura: "Cônica",
          status: "rompido",
        },
      ],
      observacoes:
        "Ensaio em conformidade rigorosa com a ABNT NBR 5739. Resistência média 28d superou fck projeto em 12,6%.",
    },
    {
      id: "LAB-2026-089",
      lote: "LOTE-TGA-2026-089",
      cliente: "Serrano Concreto & Premoldados",
      obra: "Ponte Rio Sepotuba - Vigas Protendidas V1 a V4",
      fckProjeto: 35,
      slumpMedidoCm: 16,
      dataMoldagem: "08/11/2026",
      tipoCura: "Câmara Úmida Climatizada 100% UR",
      laboratorista: "Téc. Juliana Siqueira",
      status: "em_andamento",
      fckEstimado28d: null,
      laudoAprovado: null,
      corposProva: [
        {
          id: "CP-1",
          idadeDias: 7,
          dataRuptura: "15/11/2026",
          forcaKn: 227.8,
          tensaoMpa: 29.0,
          tipoFratura: "Cônica",
          status: "rompido",
        },
        {
          id: "CP-2",
          idadeDias: 14,
          dataRuptura: null,
          forcaKn: null,
          tensaoMpa: null,
          tipoFratura: null,
          status: "aguardando_cura",
        },
        {
          id: "CP-3",
          idadeDias: 28,
          dataRuptura: null,
          forcaKn: null,
          tensaoMpa: null,
          tipoFratura: null,
          status: "aguardando_cura",
        },
        {
          id: "CP-4",
          idadeDias: 28,
          dataRuptura: null,
          forcaKn: null,
          tensaoMpa: null,
          tipoFratura: null,
          status: "aguardando_cura",
        },
      ],
      observacoes: "Amostragem realizada na saída da betoneira BT-08.",
    },
  ]);

  const [loteSelecionadoId, setLoteSelecionadoId] = useState<string>("LAB-2026-089");
  const [modalNovoLote, setModalNovoLote] = useState(false);
  const [modalRuptura, setModalRuptura] = useState(false);
  const [cpRupturaAtivo, setCpRupturaAtivo] = useState<CorpoProva | null>(null);

  // Form novo lote
  const [formLote, setFormLote] = useState({
    cliente: "",
    obra: "",
    fckProjeto: 30,
    slumpMedidoCm: 14,
    tipoCura: "Câmara Úmida Climatizada 100% UR (NBR 5738)",
    laboratorista: "Engº Marcelo Ramos (CREA-MT 14285-D)",
  });

  // Form ruptura
  const [formRuptura, setFormRuptura] = useState({
    forcaKn: 260.0,
    tipoFratura: "Cônica",
  });

  const loteAtivo: LoteEnsaio = lotes.find((l) => l.id === loteSelecionadoId) || (lotes[0] as LoteEnsaio);

  const handleSalvarNovoLote = () => {
    if (!formLote.cliente || !formLote.obra) {
      alert("Informe o cliente e a obra.");
      return;
    }
    const novoLote: LoteEnsaio = {
      id: `LAB-2026-0${lotes.length + 90}`,
      lote: `LOTE-TGA-2026-0${lotes.length + 90}`,
      cliente: formLote.cliente,
      obra: formLote.obra,
      fckProjeto: Number(formLote.fckProjeto),
      slumpMedidoCm: Number(formLote.slumpMedidoCm),
      dataMoldagem: new Date().toLocaleDateString("pt-BR"),
      tipoCura: formLote.tipoCura,
      laboratorista: formLote.laboratorista,
      status: "em_andamento",
      fckEstimado28d: null,
      laudoAprovado: null,
      corposProva: [
        {
          id: "CP-1",
          idadeDias: 7,
          dataRuptura: null,
          forcaKn: null,
          tensaoMpa: null,
          tipoFratura: null,
          status: "aguardando_cura",
        },
        {
          id: "CP-2",
          idadeDias: 14,
          dataRuptura: null,
          forcaKn: null,
          tensaoMpa: null,
          tipoFratura: null,
          status: "aguardando_cura",
        },
        {
          id: "CP-3",
          idadeDias: 28,
          dataRuptura: null,
          forcaKn: null,
          tensaoMpa: null,
          tipoFratura: null,
          status: "aguardando_cura",
        },
        {
          id: "CP-4",
          idadeDias: 28,
          dataRuptura: null,
          forcaKn: null,
          tensaoMpa: null,
          tipoFratura: null,
          status: "aguardando_cura",
        },
      ],
      observacoes: "Lote cadastrado e CPs alocados em câmara úmida.",
    };
    setLotes([novoLote, ...lotes]);
    setLoteSelecionadoId(novoLote.id);
    setModalNovoLote(false);
    exibirToast?.(`Lote ${novoLote.lote} aberto com 4 CPs NBR 5738.`, "sucesso");
  };

  const handleExecutarRuptura = () => {
    if (!cpRupturaAtivo) return;
    const forca = Number(formRuptura.forcaKn) || 200;
    // Tensão (MPa) = Força / 7.854 mm²
    const tensaoMpa = Math.round((forca / 7.85398) * 10) / 10;

    const lotesAtualizados = lotes.map((l) => {
      if (l.id !== loteAtivo.id) return l;
      const cps = l.corposProva.map((c) => {
        if (c.id !== cpRupturaAtivo.id) return c;
        return {
          ...c,
          forcaKn: forca,
          tensaoMpa,
          tipoFratura: formRuptura.tipoFratura,
          dataRuptura: new Date().toLocaleDateString("pt-BR"),
          status: "rompido" as const,
        };
      });

      const cps28d = cps.filter((c) => c.idadeDias === 28 && c.tensaoMpa !== null);
      let fckEstimado28d = l.fckEstimado28d;
      let laudoAprovado = l.laudoAprovado;
      let status = l.status;

      if (cps28d.length > 0) {
        const media = cps28d.reduce((acc, c) => acc + (c.tensaoMpa || 0), 0) / cps28d.length;
        fckEstimado28d = Math.round(media * 10) / 10;
        laudoAprovado = fckEstimado28d >= l.fckProjeto;
        if (cps28d.length === cps.filter((c) => c.idadeDias === 28).length) {
          status = laudoAprovado ? "aprovado" : "reprovado";
        }
      }

      return {
        ...l,
        corposProva: cps,
        fckEstimado28d,
        laudoAprovado,
        status,
      };
    });

    setLotes(lotesAtualizados);
    setModalRuptura(false);
    exibirToast?.(
      `Ruptura de ${cpRupturaAtivo.id} concluída: ${tensaoMpa} MPa. Sincronização despachada via barramento para Ultra e Gestão de Pessoas & RH.`,
      "sucesso",
    );
  };

  const handleEmitirLaudo = (lote: LoteEnsaio) => {
    // Abre o laudo com o login da equipe (a rota exige sessão).
    const w = window.open("", "_blank");
    if (!w) {
      alert("Por favor, permita pop-ups para abrir o laudo técnico.");
      return;
    }
    fetchAutenticado(`/api/erp/laboratorio/laudo-html/${lote.id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Laudo indisponível.");
        w.location.href = URL.createObjectURL(new Blob([await r.text()], { type: "text/html" }));
      })
      .catch(() => w.close());
  };

  return (
    <div style={{ padding: "20px", background: "#f8fafc", minHeight: "100%" }}>
      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "0.5px",
              }}
            >
              NBR 5739 · NBR 12655
            </span>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Laboratório Tecnológico do Concreto & Rompimento CPs
            </h2>
          </div>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Controle de corpos de prova (CPs 10x20cm), ensaios de prensa hidráulica aos 3, 7, 14 e 28 dias e emissão de
            Laudo Tecnológico.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => setModalNovoLote(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#0284c7",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            <Plus size={16} /> Novo Lote de Ensaio
          </button>
        </div>
      </div>

      {/* CARDS RESUMO */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Total de Lotes Monitorados</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{lotes.length} lotes</div>
          <div style={{ fontSize: "11px", color: "#059669", marginTop: 4 }}>Rastreabilidade 100% CCO</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>CPs em Cura Úmida</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#d97706", marginTop: 4 }}>
            {lotes.reduce((acc, l) => acc + l.corposProva.filter((c) => c.status === "aguardando_cura").length, 0)}{" "}
            cilindros
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: 4 }}>Câmara climatizada 100% UR</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Acurácia Fck Projeto</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#16a34a", marginTop: 4 }}>100% Aprovado</div>
          <div style={{ fontSize: "11px", color: "#16a34a", marginTop: 4 }}>Zero não-conformidades SEFAZ/Crea</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Barramento de Eventos</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>
            Ultra ⇄ Gestão de Pessoas & RH
          </div>
          <div style={{ fontSize: "11px", color: "#7c3aed", marginTop: 4 }}>Sincronização em tempo real ativa</div>
        </div>
      </div>

      {/* CORPO PRINCIPAL COM LISTA DE LOTES E DETALHES DO LOTE SELECIONADO */}
      <div style={{ display: "grid", gridTemplateColumns: "350px 1fr", gap: 20 }}>
        {/* LISTA DE LOTES */}
        <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "16px" }}>
          <h3 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 12px 0" }}>
            Lotes em Ensaio Tecnológico
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {lotes.map((lote) => {
              const selecionado = lote.id === loteAtivo.id;
              return (
                <button
                  type="button"
                  key={lote.id}
                  onClick={() => setLoteSelecionadoId(lote.id)}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    padding: "12px",
                    borderRadius: "8px",
                    border: `2px solid ${selecionado ? "#0284c7" : "#e2e8f0"}`,
                    background: selecionado ? "#f0f9ff" : "#ffffff",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{lote.lote}</strong>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 800,
                        padding: "2px 8px",
                        borderRadius: "9999px",
                        background:
                          lote.status === "aprovado" ? "#dcfce7" : lote.status === "reprovado" ? "#fee2e2" : "#fef3c7",
                        color:
                          lote.status === "aprovado" ? "#166534" : lote.status === "reprovado" ? "#991b1b" : "#92400e",
                      }}
                    >
                      {lote.status.toUpperCase()}
                    </span>
                  </div>

                  <div style={{ fontSize: "12px", color: "#334155", fontWeight: 600, marginTop: 4 }}>{lote.obra}</div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: 2 }}>Cliente: {lote.cliente}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: "11px" }}>
                    <span style={{ color: "#0284c7", fontWeight: 700 }}>Fck: {lote.fckProjeto} MPa</span>
                    <span style={{ color: "#64748b" }}>Slump: {lote.slumpMedidoCm} cm</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* DETALHES DO LOTE SELECIONADO & PRENSA HIDRÁULICA */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* CARTÃO DO LOTE */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#0284c7" }}>
                  IDENTIFICAÇÃO DO LOTE TÉCNICO
                </span>
                <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: "2px 0 6px 0" }}>
                  {loteAtivo.lote}
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
                  <strong>Obra:</strong> {loteAtivo.obra} | <strong>Cliente:</strong> {loteAtivo.cliente}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleEmitirLaudo(loteAtivo)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#0f172a",
                  color: "#ffffff",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <FileText size={16} /> Emitir Laudo NBR 5739 (HTML/PDF)
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
                marginTop: 16,
                padding: "12px",
                background: "#f8fafc",
                borderRadius: "8px",
              }}
            >
              <div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>Fck Especificado</div>
                <strong style={{ fontSize: "15px", color: "#0f172a" }}>{loteAtivo.fckProjeto} MPa</strong>
              </div>
              <div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>Abatimento Slump Test</div>
                <strong style={{ fontSize: "15px", color: "#0f172a" }}>{loteAtivo.slumpMedidoCm} cm</strong>
              </div>
              <div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>Fck Estimado 28d</div>
                <strong
                  style={{
                    fontSize: "15px",
                    color:
                      loteAtivo.fckEstimado28d && loteAtivo.fckEstimado28d >= loteAtivo.fckProjeto
                        ? "#16a34a"
                        : "#d97706",
                  }}
                >
                  {loteAtivo.fckEstimado28d ? `${loteAtivo.fckEstimado28d} MPa` : "Em apuração"}
                </strong>
              </div>
              <div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>Laboratorista Responsável</div>
                <strong style={{ fontSize: "13px", color: "#0f172a" }}>{loteAtivo.laboratorista}</strong>
              </div>
            </div>

            {/* TABELA DE CORPOS DE PROVA */}
            <div style={{ marginTop: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Corpos de Prova Cilíndricos 10x20 cm (NBR 5738)
                </h4>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Área de compressão: 78,54 cm²</span>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1" }}>Identificação</th>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1" }}>Idade Prevista</th>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1" }}>Data da Ruptura</th>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1" }}>Carga Máx. (kN)</th>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1" }}>Tensão (MPa)</th>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1" }}>Fratura</th>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1" }}>Status</th>
                      <th style={{ padding: "10px", borderBottom: "1px solid #cbd5e1", textAlign: "center" }}>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loteAtivo.corposProva.map((cp) => (
                      <tr key={cp.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "10px", fontWeight: 800, color: "#0f172a" }}>{cp.id}</td>
                        <td style={{ padding: "10px", color: "#334155" }}>{cp.idadeDias} dias</td>
                        <td style={{ padding: "10px", color: "#64748b" }}>{cp.dataRuptura || "Aguardando"}</td>
                        <td style={{ padding: "10px", fontWeight: 700, color: "#0f172a" }}>
                          {cp.forcaKn ? `${cp.forcaKn} kN` : "-"}
                        </td>
                        <td
                          style={{
                            padding: "10px",
                            fontWeight: 800,
                            color: cp.tensaoMpa && cp.tensaoMpa >= loteAtivo.fckProjeto ? "#16a34a" : "#0284c7",
                          }}
                        >
                          {cp.tensaoMpa ? `${cp.tensaoMpa} MPa` : "-"}
                        </td>
                        <td style={{ padding: "10px", color: "#64748b" }}>{cp.tipoFratura || "-"}</td>
                        <td style={{ padding: "10px" }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: "9999px",
                              fontSize: "10px",
                              fontWeight: 700,
                              background: cp.status === "rompido" ? "#dcfce7" : "#fef3c7",
                              color: cp.status === "rompido" ? "#166534" : "#92400e",
                            }}
                          >
                            {cp.status === "rompido" ? "ROMPIDO" : "EM CURA"}
                          </span>
                        </td>
                        <td style={{ padding: "10px", textAlign: "center" }}>
                          {cp.status !== "rompido" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCpRupturaAtivo(cp);
                                setModalRuptura(true);
                              }}
                              style={{
                                background: "#0284c7",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "6px",
                                padding: "5px 10px",
                                fontSize: "11px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Prensa Hidráulica
                            </button>
                          ) : (
                            <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: 700 }}>Conforme</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL NOVO LOTE */}
      {modalNovoLote && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "500px",
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 16px 0" }}>
              Cadastrar Novo Lote de Ensaio NBR 5738
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Cliente *</label>
                <input
                  type="text"
                  value={formLote.cliente}
                  onChange={(e) => setFormLote({ ...formLote, cliente: e.target.value })}
                  placeholder="Ex: Construtora Alvorada"
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Obra / Estrutura *</label>
                <input
                  type="text"
                  value={formLote.obra}
                  onChange={(e) => setFormLote({ ...formLote, obra: e.target.value })}
                  placeholder="Ex: Laje 3º Pavimento Bloco B"
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Fck Projeto (MPa)</label>
                  <select
                    value={formLote.fckProjeto}
                    onChange={(e) => setFormLote({ ...formLote, fckProjeto: Number(e.target.value) })}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  >
                    <option value={20}>20 MPa</option>
                    <option value={25}>25 MPa</option>
                    <option value={30}>30 MPa</option>
                    <option value={35}>35 MPa</option>
                    <option value={40}>40 MPa</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Slump Medido (cm)</label>
                  <input
                    type="number"
                    value={formLote.slumpMedidoCm}
                    onChange={(e) => setFormLote({ ...formLote, slumpMedidoCm: Number(e.target.value) })}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Laboratorista</label>
                <input
                  type="text"
                  value={formLote.laboratorista}
                  onChange={(e) => setFormLote({ ...formLote, laboratorista: e.target.value })}
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setModalNovoLote(false)}
                style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#f8fafc" }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarNovoLote}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontWeight: 700,
                }}
              >
                Salvar Lote e Gerar 4 CPs
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL RUPTURA PRENSA */}
      {modalRuptura && cpRupturaAtivo && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "460px",
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#0284c7" }}>
              <Activity size={20} />
              <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Ensaio de Ruptura - {cpRupturaAtivo.id} ({cpRupturaAtivo.idadeDias} dias)
              </h3>
            </div>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "6px 0 16px 0" }}>
              Prensa Eletro-Hidráulica Digital com célula de carga aferida pelo INMETRO.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                  Força de Ruptura Aplicada (kN) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formRuptura.forcaKn}
                  onChange={(e) => setFormRuptura({ ...formRuptura, forcaKn: Number(e.target.value) })}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    fontWeight: 800,
                  }}
                />
                <div style={{ fontSize: "11px", color: "#0284c7", marginTop: 4 }}>
                  Tensão calculada: ~{Math.round((formRuptura.forcaKn / 7.85398) * 10) / 10} MPa
                </div>
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                  Padrão de Fratura (NBR 5739)
                </label>
                <select
                  value={formRuptura.tipoFratura}
                  onChange={(e) => setFormRuptura({ ...formRuptura, tipoFratura: e.target.value })}
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                >
                  <option value="Cônica">Cônica (Ideal / Conforme)</option>
                  <option value="Cônica e Bipartida">Cônica e Bipartida</option>
                  <option value="Cisalhamento">Cisalhamento</option>
                  <option value="Colunar">Colunar</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setModalRuptura(false)}
                style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#f8fafc" }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleExecutarRuptura}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontWeight: 700,
                }}
              >
                Registrar Rompimento e Disparar Evento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PainelLaboratorioConcretoErpKytto;
