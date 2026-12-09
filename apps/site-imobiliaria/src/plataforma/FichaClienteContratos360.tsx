import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Download,
  Eye,
  FileCheck2,
  FileSearch,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { obterCertificadoAssinatura, verificarIntegridadeContrato } from "../lib/assinaturaEletronicaKytto";
import { type ContratoAssinadoKytto, listarContratosArmazenados } from "../lib/contratosArmazenamentoKytto";
import ModalAssinaturaEletronicaKytto from "./ModalAssinaturaEletronicaKytto";
import ModalVisualizadorContratoPdf from "./ModalVisualizadorContratoPdf";
import VerificadorAssinaturaKytto from "./VerificadorAssinaturaKytto";

interface FichaClienteContratos360Props {
  clienteId: string;
  nome?: string;
  cpf?: string | null;
  email?: string | null;
  telefone?: string | null;
}

export default function FichaClienteContratos360({
  clienteId: _clienteId,
  nome = "Guilherme Henrique Gama de Souza",
  cpf = "731.125.181-87",
  email = "contato@gamapatrimonial.com.br",
  telefone = "(65) 99988-1200",
}: FichaClienteContratos360Props) {
  const [contratos, setContratos] = useState<ContratoAssinadoKytto[]>(() => listarContratosArmazenados());
  const [contratoSelecionado, setContratoSelecionado] = useState<ContratoAssinadoKytto | null>(null);
  const [modalAssinaturaAberto, setModalAssinaturaAberto] = useState(false);
  const [copiadoHashId, setCopiadoHashId] = useState<string | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [modalValidadorAberto, setModalValidadorAberto] = useState(false);
  const [verificadosStatus, setVerificadosStatus] = useState<Record<string, boolean>>({});
  const [contratoVisualizarPdf, setContratoVisualizarPdf] = useState<ContratoAssinadoKytto | null>(null);

  const abrirModalAssinatura = (c: ContratoAssinadoKytto) => {
    setContratoSelecionado(c);
    setModalAssinaturaAberto(true);
  };

  const testarIntegridadeContrato = (c: ContratoAssinadoKytto) => {
    const ok = verificarIntegridadeContrato(c.id, c.hashSha256);
    setVerificadosStatus((prev) => ({ ...prev, [c.id]: ok }));
  };

  const contratosFiltrados = contratos.filter((c) => {
    if (filtroTipo === "todos") return true;
    if (filtroTipo === "saas") return c.tipo === "licenciamento_sovereign";
    if (filtroTipo === "rep") return c.id.includes("rep");
    if (filtroTipo === "master") return c.tipo === "prestacao_servicos_software_mensal";
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO DA SEÇÃO DE CONTRATOS NA FICHA DO CLIENTE */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          padding: 24,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  fontWeight: 800,
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 6,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={12} /> CONTRATOS FIXADOS & ASSINATURA ELETRÔNICA
              </span>
              <span
                style={{
                  background: "#e0f2fe",
                  color: "#0369a1",
                  fontWeight: 700,
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 6,
                }}
              >
                MP 2.200-2/2001 & LEI 14.063/2020
              </span>
              <span
                style={{
                  background: "#fef3c7",
                  color: "#92400e",
                  fontWeight: 700,
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 6,
                }}
              >
                CLIENTE MENSAL ATIVO KYTTO
              </span>
            </div>
            <h3 style={{ margin: "0 0 6px 0", fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Ficha de Contratos, Governança & Assinaturas Digitais · {nome}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              CPF: <strong>{cpf}</strong> · E-mail: <strong>{email}</strong> · Telefone: <strong>{telefone}</strong>
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setModalValidadorAberto(!modalValidadorAberto)}
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#0369a1",
                background: "#f0f9ff",
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid #bae6fd",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
              }}
            >
              <FileSearch size={16} /> {modalValidadorAberto ? "Ocultar Validador" : "Auditoria / Validador SHA-256"}
            </button>

            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#166534",
                background: "#f0fdf4",
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid #bbf7d0",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CheckCircle2 size={16} /> {contratos.length} Contratos Assinados em Cofre
            </span>
          </div>
        </div>

        {/* VALIDADOR DE HASH EMBUTIDO QUANDO ATIVADO */}
        {modalValidadorAberto && (
          <div style={{ marginTop: 20 }}>
            <VerificadorAssinaturaKytto />
          </div>
        )}

        {/* RESUMO DE GOVERNANÇA FINANCEIRA E SLA DO CLIENTE KYTTO */}
        <div
          style={{
            marginTop: 20,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
          }}
        >
          <div>
            <div
              style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}
            >
              <DollarSign size={13} color="#16a34a" /> FATURAMENTO RECORRENTE
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>
              R$ 2.490,00 <span style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>/ mês</span>
            </div>
            <div style={{ fontSize: 11, color: "#16a34a", marginTop: 2 }}>● Mensalidade Kytto em dia</div>
          </div>

          <div>
            <div
              style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}
            >
              <Calendar size={13} color="#0284c7" /> DIA DE VENCIMENTO
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>Todo dia 10</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Próximo: 10 de janeiro de 2027</div>
          </div>

          <div>
            <div
              style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}
            >
              <Sparkles size={13} color="#d97706" /> SLA DE DISPONIBILIDADE
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>99,5% Sovereign</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Com redundância geográfica e DPA LGPD</div>
          </div>

          <div>
            <div
              style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}
            >
              <Clock size={13} color="#8b5cf6" /> CANAL DE ATENDIMENTO
            </div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>contato@kytto.com.br</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Empresa Gestora Kytto (SP/MT)</div>
          </div>
        </div>

        {/* FILTROS DE CATEGORIA */}
        <div style={{ display: "flex", gap: 8, marginTop: 20, flexWrap: "wrap" }}>
          {[
            { id: "todos", rotulo: `Todos (${contratos.length})` },
            { id: "saas", rotulo: "Licenciamento SaaS ERP" },
            { id: "rep", rotulo: "Representação Comercial" },
            { id: "master", rotulo: "Master & Aditivos" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroTipo(f.id)}
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: "6px 12px",
                borderRadius: 6,
                border: filtroTipo === f.id ? "1px solid #0f172a" : "1px solid #cbd5e1",
                background: filtroTipo === f.id ? "#0f172a" : "#ffffff",
                color: filtroTipo === f.id ? "#ffffff" : "#475569",
                cursor: "pointer",
              }}
            >
              {f.rotulo}
            </button>
          ))}
        </div>

        {/* LISTAGEM DE CONTRATOS DA FICHA DO CLIENTE */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
          {contratosFiltrados.map((c) => {
            const cert = obterCertificadoAssinatura(c.id);
            const verificado = verificadosStatus[c.id];

            return (
              <div
                key={c.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 18,
                  background: "#ffffff",
                  transition: "all 0.15s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 280 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>{c.numeroContrato}</span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 6,
                          background: "#e0f2fe",
                          color: "#0369a1",
                        }}
                      >
                        {c.tipoNome}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 6,
                          background: "#dcfce7",
                          color: "#166534",
                        }}
                      >
                        ● {c.statusNome}
                      </span>
                      {cert && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#f0fdf4",
                            color: "#15803d",
                            border: "1px solid #86efac",
                          }}
                        >
                          ✓ ASSINATURA ELETRÔNICA HOMOLOGADA
                        </span>
                      )}
                      {verificado === true && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#ecfdf5",
                            color: "#059669",
                            border: "1px solid #a7f3d0",
                          }}
                        >
                          ✓ HASH SHA-256 ÍNTEGRO
                        </span>
                      )}
                    </div>

                    <h4 style={{ margin: "0 0 6px 0", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>{c.titulo}</h4>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12, color: "#475569" }}>
                      <div>
                        Assinado em: <strong>{c.dataAssinatura}</strong>
                      </div>
                      <div>
                        Vigência: <strong>{c.vigencia}</strong>
                      </div>
                      <div>
                        Valor: <strong>{c.valorMensalFormatado}</strong>
                      </div>
                      <div>
                        Vencimento: <strong>Todo dia {c.diaVencimento}</strong>
                      </div>
                      <div>
                        Arquivo: <strong>{c.arquivoNome}</strong> ({c.arquivoTamanho})
                      </div>
                    </div>

                    {/* HASH SHA-256 E BOTÃO DE VERIFICAÇÃO */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                      <div
                        style={{
                          padding: "6px 10px",
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          borderRadius: 6,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 11,
                          fontFamily: "monospace",
                          color: "#334155",
                          maxWidth: "100%",
                          wordBreak: "break-all",
                        }}
                      >
                        <ShieldCheck size={14} color="#059669" />
                        <span>SHA-256: {c.hashSha256}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(c.hashSha256);
                            setCopiadoHashId(c.id);
                            setTimeout(() => setCopiadoHashId(null), 2000);
                          }}
                          style={{
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                            padding: 2,
                            color: copiadoHashId === c.id ? "#059669" : "#64748b",
                          }}
                          title="Copiar Hash"
                        >
                          {copiadoHashId === c.id ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => testarIntegridadeContrato(c)}
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "6px 10px",
                          borderRadius: 6,
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          cursor: "pointer",
                          color: "#334155",
                        }}
                      >
                        Auditar Integridade
                      </button>
                    </div>

                    {/* SIGNATÁRIOS */}
                    <div style={{ marginTop: 10, fontSize: 12, color: "#334155" }}>
                      <strong>Signatários Certificados:</strong>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                        {c.signatarios.map((s, i) => (
                          <span
                            key={i}
                            style={{
                              background: "#f1f5f9",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              border: "1px solid #cbd5e1",
                            }}
                          >
                            ✓ {s.nome} ({s.papel})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* AÇÕES */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 200 }}>
                    <button
                      type="button"
                      onClick={() => setContratoVisualizarPdf(c)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "8px 14px",
                        borderRadius: 6,
                        background: "#0369a1",
                        color: "#ffffff",
                        border: "none",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Eye size={14} /> Visualizar Contrato na Tela
                    </button>

                    <a
                      href={c.arquivoUrl}
                      download={c.arquivoNome}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "8px 14px",
                        borderRadius: 6,
                        background: "#0f172a",
                        color: "#ffffff",
                        textDecoration: "none",
                        fontSize: 12,
                        fontWeight: 700,
                        textAlign: "center",
                      }}
                    >
                      <Download size={14} /> Baixar PDF Assinado
                    </a>

                    <button
                      type="button"
                      onClick={() => abrirModalAssinatura(c)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "8px 14px",
                        borderRadius: 6,
                        background: cert ? "#f0fdf4" : "#0284c7",
                        color: cert ? "#166534" : "#ffffff",
                        border: cert ? "1px solid #86efac" : "none",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {cert ? (
                        <>
                          <FileCheck2 size={14} /> Ver Certificado Digital
                        </>
                      ) : (
                        <>
                          <Lock size={14} /> Assinar Eletronicamente
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* TRILHA DE EVENTOS DE AUDITORIA E GOVERNANÇA JURÍDICA */}
        <div style={{ marginTop: 24, borderTop: "1px solid #e2e8f0", paddingTop: 18 }}>
          <h4 style={{ margin: "0 0 12px 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
            Trilha Cronológica de Governança Contratual & Auditoria
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 12, color: "#475569" }}>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ fontWeight: 800, color: "#16a34a", minWidth: 120 }}>30/11/2026 14:03</span>
              <div>
                <strong>Assinatura Eletrônica Avançada:</strong> Guilherme Henrique Gama de Souza e Patricia Ferrari
                Paulino Gonçalves assinaram o Contrato SaaS (CTR-KYTTO-SAAS-2026/002-GHG) e Representação Comercial
                (CTR-KYTTO-REP-2026/003-GHG).
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ fontWeight: 800, color: "#0284c7", minWidth: 120 }}>01/12/2026 10:15</span>
              <div>
                <strong>Celebração do Contrato Master Kytto Sovereign:</strong> Registro do instrumento bilateral com
                emissão de protocolo de custódia permanente e guarda em cofre imutável.
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ fontWeight: 800, color: "#6366f1", minWidth: 120 }}>01/12/2026 12:00</span>
              <div>
                <strong>Provisionamento de Infraestrutura e Licenciamento:</strong> Ativação de instâncias KyttoIA, site
                imobiliário de alta conversão e módulos ERP para o domínio <code>gamapatrimonial.com.br</code>.
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ fontWeight: 800, color: "#d97706", minWidth: 120 }}>10/12/2026 00:00</span>
              <div>
                <strong>Faturamento Recorrente Mensal:</strong> Recorrência contratual ativa (R$ 2.490,00) com
                conciliação automática bancária Kytto.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE ASSINATURA ELETRÔNICA */}
      {contratoSelecionado && (
        <ModalAssinaturaEletronicaKytto
          contrato={contratoSelecionado}
          aberto={modalAssinaturaAberto}
          onFechar={() => {
            setModalAssinaturaAberto(false);
            setContratoSelecionado(null);
          }}
          onAssinaturaConcluida={() => {
            setContratos(listarContratosArmazenados());
          }}
        />
      )}

      {/* MODAL DE VISUALIZAÇÃO DE CONTRATO EM PDF */}
      {contratoVisualizarPdf && (
        <ModalVisualizadorContratoPdf
          contrato={contratoVisualizarPdf}
          aberto={!!contratoVisualizarPdf}
          onFechar={() => setContratoVisualizarPdf(null)}
        />
      )}
    </div>
  );
}
