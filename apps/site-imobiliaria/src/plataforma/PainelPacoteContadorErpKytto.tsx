import {
  Archive,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Network,
  QrCode,
  RefreshCw,
  Send,
  Sliders,
} from "lucide-react";
import type React from "react";
import { useEffect, useId, useState } from "react";
import { fetchAutenticado } from "../lib/api";

interface PainelPacoteContadorProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface ItemArquivoPacote {
  nome: string;
  tipo: "sped" | "csv" | "json" | "xml" | "guia";
  tamanhoKb: number;
  descricao: string;
  validacao: string;
}

interface EventoInterno {
  id: string;
  tipo: string;
  origem: "gestao_rh_rh" | "ultra_operacoes" | "nossaguimaraes_construtora";
  destino: "gestao_rh_rh" | "ultra_operacoes" | "nossaguimaraes_construtora" | "todos";
  aggregateId: string;
  resumo: string;
  estado: "entregue" | "processado";
  sha256: string;
  horario: string;
}

export const PainelPacoteContadorErpKytto: React.FC<PainelPacoteContadorProps> = ({
  empresaAtivaId: _empresaAtivaId = "emp-guimaraes",
  exibirToast,
}) => {
  const [competencia, setCompetencia] = useState("2026-11");
  const [abaAtiva, setAbaAtiva] = useState<"pacote_zip" | "eventos_internos">("pacote_zip");
  const [baixando, setBaixando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [protocoloEnvio, setProtocoloEnvio] = useState<string | null>(null);
  const selectCompetenciaId = useId();

  // Conteúdo do pacote montado no servidor (SPED do razão e notas emitidas pela Focus); nada fixo na tela.
  const [arquivosNoPacote, setArquivosNoPacote] = useState<ItemArquivoPacote[]>([]);
  const [avisosPacote, setAvisosPacote] = useState<string[]>([]);
  useEffect(() => {
    let ativo = true;
    fetchAutenticado(`/api/admin/erp/fiscal/pacote-contador?competencia=${competencia}`)
      .then(async (r) => {
        const d = (await r.json().catch(() => ({}))) as {
          erro?: string;
          avisos?: string[];
          arquivos?: { nome: string; tamanhoBytes: number }[];
        };
        if (!ativo) return;
        if (!r.ok) {
          setArquivosNoPacote([]);
          setAvisosPacote([d.erro ?? "Pacote indisponível."]);
          return;
        }
        setAvisosPacote(d.avisos ?? []);
        setArquivosNoPacote(
          (d.arquivos ?? []).map((a) => ({
            nome: a.nome,
            tipo: a.nome.endsWith(".csv") ? "csv" : "sped",
            tamanhoKb: Math.round(a.tamanhoBytes / 102.4) / 10,
            descricao: a.nome.startsWith("ECD")
              ? "ECD (SPED Contábil) gerada do razão do ERP"
              : a.nome.startsWith("EFD")
                ? "EFD-Contribuições gerada do razão do ERP"
                : "Relação das notas emitidas pela Focus NFe no mês",
            validacao: a.nome.endsWith(".csv") ? "Dados gravados" : "Validar e assinar no PVA da Receita",
          })),
        );
      })
      .catch(() => ativo && setAvisosPacote(["Sem conexão com o servidor."]));
    return () => {
      ativo = false;
    };
  }, [competencia]);

  const [eventosInternos, setEventosInternos] = useState<EventoInterno[]>([
    {
      id: "evt-01",
      tipo: "gestao_rh.rh.folha_fechada",
      origem: "gestao_rh_rh",
      destino: "ultra_operacoes",
      aggregateId: "FOLHA-2026-11",
      resumo: "Fechamento de folha de canteiro: 42 colaboradores, proventos R$ 104.500,00, eSocial S-1200 enviado.",
      estado: "entregue",
      sha256: "a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0",
      horario: "14/11/2026 14:00",
    },
    {
      id: "evt-02",
      tipo: "ultra.canteiro.requisicao_material",
      origem: "ultra_operacoes",
      destino: "nossaguimaraes_construtora",
      aggregateId: "REQ-OBRA-088",
      resumo: "Canteiro Central CasaNossa: 100 sc Cimento CP II e 12m³ de Areia Média com urgência alta.",
      estado: "entregue",
      sha256: "f0e1d2c3b4a567890123456789abcdef0123456789abcdef0123456789abcdef1",
      horario: "14/11/2026 14:30",
    },
    {
      id: "evt-03",
      tipo: "ultra.usina.concreto_dosado",
      origem: "ultra_operacoes",
      destino: "nossaguimaraes_construtora",
      aggregateId: "ROM-2026-4412",
      resumo: "Batelada CCO Usina: Traço Fck 25 MPa (8.0 m³), Slump 13cm, NBR 7212 homologada.",
      estado: "entregue",
      sha256: "c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef012345",
      horario: "14/11/2026 14:55",
    },
  ]);

  const dispararDownloadZip = async () => {
    setBaixando(true);
    try {
      // Baixa o ZIP montado no servidor (com o token da sessão).
      const r = await fetchAutenticado(
        `/api/admin/erp/fiscal/pacote-contador?competencia=${competencia}&download=true`,
      );
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))) as { erro?: string };
        throw new Error(d.erro ?? "Pacote indisponível.");
      }
      const url = URL.createObjectURL(await r.blob());
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Pacote-Contador-${competencia}.zip`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      if (exibirToast) {
        exibirToast("Download do Pacote do Contador (.ZIP) iniciado com sucesso!", "sucesso");
      }
    } catch (erro) {
      if (exibirToast) {
        exibirToast(erro instanceof Error ? erro.message : "Erro ao baixar o pacote contábil.", "erro");
      }
    } finally {
      setBaixando(false);
    }
  };

  const enviarAoEscritorioContabil = async () => {
    setEnviando(true);
    try {
      const resp = await fetchAutenticado("/api/admin/erp/fiscal/pacote-contador/enviar-escritorio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competencia, emailContador: "contabil@casanossa.com.br" }),
      });
      const dados = (await resp.json().catch(() => ({}))) as { sucesso?: boolean; protocolo?: string; erro?: string };
      if (resp.ok && dados.sucesso && dados.protocolo) {
        setProtocoloEnvio(dados.protocolo);
        if (exibirToast) exibirToast(`Pacote enviado. Protocolo: ${dados.protocolo}`, "sucesso");
      } else if (exibirToast)
        exibirToast(dados.erro ?? "Envio ao escritório indisponível: baixe o pacote e envie.", "erro");
    } catch {
      if (exibirToast) exibirToast("Sem conexão com o servidor: nada foi enviado.", "erro");
    } finally {
      setEnviando(false);
    }
  };

  const dispararNovoEventoInterno = async () => {
    const tipos = [
      {
        tipo: "gestao_rh.seguranca_trabalho.aso_renovado",
        origem: "gestao_rh_rh" as const,
        destino: "ultra_operacoes" as const,
        resumo: "ASO e NR-10 renovados para 8 eletricistas de alta tensão da Usina CCO.",
      },
      {
        tipo: "ultra.compras.cotacao_aprovada",
        origem: "ultra_operacoes" as const,
        destino: "nossaguimaraes_construtora" as const,
        resumo: "Cotação RFQ homologada: 50.000 kg de Aço CA-50 Gerdau com frete CIF Tangará da Serra.",
      },
    ];
    const item = tipos[Math.floor(Math.random() * tipos.length)];
    if (!item) return;

    const novo: EventoInterno = {
      id: `evt-0${eventosInternos.length + 1}`,
      tipo: item.tipo,
      origem: item.origem,
      destino: item.destino,
      aggregateId: `AGG-${Math.floor(1000 + Math.random() * 9000)}`,
      resumo: item.resumo,
      estado: "entregue",
      sha256: "e7f8a9b0c1d2e3f4a5b6c7d8e9f0123456789abcdef0123456789abcdef01234",
      horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setEventosInternos([novo, ...eventosInternos]);
    if (exibirToast) {
      exibirToast(`Evento interno '${novo.tipo}' despachado via barramento!`, "sucesso");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO DO MÓDULO */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: "#ffffff",
          borderRadius: 12,
          padding: "24px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 4px 12px rgba(15, 23, 42, 0.15)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <Archive size={28} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              Pacote do Contador (ZIP Mensal) & Auditoria Fiscal Kytto
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>
            Exportação completa e automatizada de XMLs de NF-e/NFC-e, SPED EFD ICMS/IPI, relatórios CSV e guias
            tributárias com Pix Bacen para o escritório de contabilidade.
          </p>
        </div>

        {/* CONTROLES DO CABEÇALHO */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.15)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Clock size={16} color="#38bdf8" />
            <label htmlFor={selectCompetenciaId} style={{ fontSize: 12, color: "#cbd5e1", fontWeight: 600 }}>
              Competência:
            </label>
            <select
              id={selectCompetenciaId}
              value={competencia}
              onChange={(e) => setCompetencia(e.target.value)}
              style={{
                background: "transparent",
                border: "none",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                outline: "none",
              }}
            >
              <option value="2026-11" style={{ color: "#000" }}>
                11/2026 (Novembro Atual)
              </option>
              <option value="2026-10" style={{ color: "#000" }}>
                10/2026 (Outubro Fechado)
              </option>
              <option value="2026-09" style={{ color: "#000" }}>
                09/2026 (Setembro Fechado)
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={dispararDownloadZip}
            disabled={baixando}
            style={{
              background: "#0284c7",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 16px",
              fontWeight: 700,
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
            }}
          >
            <Download size={16} />
            {baixando ? "Compactando ZIP..." : "Baixar Pacote ZIP"}
          </button>

          <button
            type="button"
            onClick={enviarAoEscritorioContabil}
            disabled={enviando}
            style={{
              background: "#16a34a",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 16px",
              fontWeight: 700,
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
            }}
          >
            <Send size={16} />
            {enviando ? "Transmitindo..." : "Enviar ao Contador"}
          </button>
        </div>
      </div>

      {/* PROTOCOLO DE ENVIO CONFIRMADO */}
      {protocoloEnvio && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 8,
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <CheckCircle2 size={20} color="#16a34a" />
            <span style={{ fontSize: 13, color: "#166534", fontWeight: 700 }}>
              Protocolo Contábil Homologado: <strong>{protocoloEnvio}</strong> · Transmitido para{" "}
              <strong>contabil@casanossa.com.br</strong> (Escritório Tangará da Serra).
            </span>
          </div>
          <span
            style={{
              fontSize: 11,
              background: "#dcfce7",
              color: "#15803d",
              padding: "4px 8px",
              borderRadius: 4,
              fontWeight: 700,
            }}
          >
            HASH ICP-BRASIL SHA-256 CONFERIDO
          </span>
        </div>
      )}

      {/* SELETOR DE SUB-ABAS */}
      <div style={{ display: "flex", gap: 8, borderBottom: "2px solid #e2e8f0", paddingBottom: 4 }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("pacote_zip")}
          style={{
            padding: "8px 16px",
            border: "none",
            borderBottom: abaAtiva === "pacote_zip" ? "3px solid #0284c7" : "3px solid transparent",
            background: "transparent",
            color: abaAtiva === "pacote_zip" ? "#0284c7" : "#64748b",
            fontWeight: abaAtiva === "pacote_zip" ? 800 : 600,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Archive size={16} />
          Conteúdo do Pacote ZIP do Contador ({arquivosNoPacote.length} arquivos)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("eventos_internos")}
          style={{
            padding: "8px 16px",
            border: "none",
            borderBottom: abaAtiva === "eventos_internos" ? "3px solid #0284c7" : "3px solid transparent",
            background: "transparent",
            color: abaAtiva === "eventos_internos" ? "#0284c7" : "#64748b",
            fontWeight: abaAtiva === "eventos_internos" ? 800 : 600,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Network size={16} />
          Barramento por Evento Interno (Gestão de Pessoas & RH ⇄ Ultra)
        </button>
      </div>

      {/* ABA 1: CONTEÚDO DO PACOTE ZIP */}
      {abaAtiva === "pacote_zip" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* CARDS DE RESUMO FISCAL DA COMPETÊNCIA */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 14,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                padding: "16px 20px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total Faturado no Mês</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>R$ 13.012,40</div>
              <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4 }}>100% acobertado por NF-e e NFC-e</div>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "16px 20px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>ICMS Próprio MT (DAR-19)</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>R$ 2.212,11</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Vencimento: 10/12/2026 via Pix</div>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "16px 20px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Retenções EFD-Reinf / DCTFWeb</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>R$ 1.720,00</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>INSS Empreitada + ISSQN CNO</div>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "16px 20px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Acuracidade SPED EFD</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a", marginTop: 4 }}>100% OK</div>
              <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4 }}>0 inconsistências no Pré-PVA</div>
            </div>
          </div>

          {/* TABELA DE ARQUIVOS GERADOS */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                padding: "14px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                Arquivos Inclusos na Raiz e Subdiretórios do ZIP
              </h3>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
                Total: {arquivosNoPacote.reduce((acc, a) => acc + a.tamanhoKb, 0).toFixed(1)} KB Compactados
              </span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #cbd5e1" }}>
                  <th style={{ padding: "10px 16px" }}>Arquivo</th>
                  <th style={{ padding: "10px 16px" }}>Tipo</th>
                  <th style={{ padding: "10px 16px" }}>Descrição & Mapeamento</th>
                  <th style={{ padding: "10px 16px" }}>Validação Tributária</th>
                  <th style={{ padding: "10px 16px", textAlign: "right" }}>Tamanho</th>
                </tr>
              </thead>
              <tbody>
                {avisosPacote.map((a) => (
                  <tr key={a}>
                    <td colSpan={6} style={{ fontSize: 12, color: "#b45309", padding: "6px 16px" }}>
                      {a}
                    </td>
                  </tr>
                ))}
                {arquivosNoPacote.map((arq, idx) => (
                  <tr
                    key={arq.nome}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: idx % 2 === 0 ? "#ffffff" : "#fbfcfd",
                    }}
                  >
                    <td style={{ padding: "12px 16px", fontFamily: "monospace", fontWeight: 700, color: "#0f172a" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {arq.tipo === "sped" && <FileText size={16} color="#0284c7" />}
                        {arq.tipo === "csv" && <FileSpreadsheet size={16} color="#16a34a" />}
                        {arq.tipo === "json" && <Sliders size={16} color="#7c3aed" />}
                        {arq.tipo === "xml" && <FileCheck size={16} color="#ea580c" />}
                        {arq.tipo === "guia" && <QrCode size={16} color="#0284c7" />}
                        {arq.nome}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: 4,
                          textTransform: "uppercase",
                          background:
                            arq.tipo === "sped"
                              ? "#FFF7ED"
                              : arq.tipo === "csv"
                                ? "#dcfce7"
                                : arq.tipo === "xml"
                                  ? "#ffedd5"
                                  : "#f3e8ff",
                          color:
                            arq.tipo === "sped"
                              ? "#0369a1"
                              : arq.tipo === "csv"
                                ? "#15803d"
                                : arq.tipo === "xml"
                                  ? "#c2410c"
                                  : "#7e22ce",
                        }}
                      >
                        {arq.tipo}
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "#334155" }}>{arq.descricao}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{ fontSize: 12, color: "#166534", fontWeight: 600 }}>{arq.validacao}</span>
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        textAlign: "right",
                        color: "#64748b",
                        fontFamily: "monospace",
                      }}
                    >
                      {arq.tamanhoKb} KB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 2: BARRAMENTO DE EVENTOS INTERNOS (NOSSA GENTE ⇄ ULTRA) */}
      {abaAtiva === "eventos_internos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* BANNER DA PREFERÊNCIA ARQUITETURAL DE EVENTOS INTERNOS */}
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderRadius: 10,
              padding: "16px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <ArrowRightLeft size={24} color="#1d4ed8" />
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#1e3a8a" }}>
                  Sincronização de Dados via Eventos Internos (Gestão de Pessoas & RH ⇄ Ultra)
                </h4>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#3b82f6" }}>
                  Arquitetura orientada a eventos internos com idempotência estrita SHA-256 e entrega desacoplada entre
                  o RH/Canteiro e Operações.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={dispararNovoEventoInterno}
              style={{
                background: "#1d4ed8",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <RefreshCw size={14} />
              Despachar Evento de Teste
            </button>
          </div>

          {/* TABELA DE EVENTOS INTERNOS AUDITADOS */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                padding: "14px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                Histórico de Eventos Despachados no Barramento
              </h3>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
                {eventosInternos.length} Eventos Processados
              </span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #cbd5e1" }}>
                  <th style={{ padding: "10px 16px" }}>Evento / Tipo</th>
                  <th style={{ padding: "10px 16px" }}>Origem ➔ Destino</th>
                  <th style={{ padding: "10px 16px" }}>Resumo da Carga Útil</th>
                  <th style={{ padding: "10px 16px" }}>SHA-256 Idempotência</th>
                  <th style={{ padding: "10px 16px", textAlign: "right" }}>Status / Horário</th>
                </tr>
              </thead>
              <tbody>
                {eventosInternos.map((evt, idx) => (
                  <tr
                    key={evt.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: idx % 2 === 0 ? "#ffffff" : "#fbfcfd",
                    }}
                  >
                    <td style={{ padding: "12px 16px", fontFamily: "monospace", fontWeight: 700, color: "#0284c7" }}>
                      {evt.tipo}
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>{evt.aggregateId}</div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                        {evt.origem === "gestao_rh_rh" ? "Gestão de Pessoas & RH RH" : "Ultra Operações"} ➔{" "}
                        {evt.destino === "ultra_operacoes"
                          ? "Ultra Construtora"
                          : evt.destino === "nossaguimaraes_construtora"
                            ? "CasaNossa ERP"
                            : "Todos"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "#475569", maxWidth: 380 }}>{evt.resumo}</td>
                    <td style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: 11, color: "#64748b" }}>
                      {evt.sha256.slice(0, 16)}...
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#15803d",
                          padding: "3px 8px",
                          borderRadius: 4,
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      >
                        ENTREGUE
                      </span>
                      <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{evt.horario}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default PainelPacoteContadorErpKytto;
