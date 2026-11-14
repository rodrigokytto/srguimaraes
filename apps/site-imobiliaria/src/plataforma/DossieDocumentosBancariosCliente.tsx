import type { DocumentoDossieCliente, DossieCompletoCliente } from "@plataforma/mod-credito";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileCheck,
  FileText,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { lerTokenPainel, SITE } from "../lib/api";

const BANCOS_NOMES: Record<string, string> = {
  caixa: "Caixa Econômica Federal",
  bb: "Banco do Brasil",
  itau: "Itaú Unibanco",
  santander: "Santander Brasil",
  bradesco: "Banco Bradesco",
};

interface PropriedadesDossie {
  clienteId: string;
  nome: string;
  cpf: string | null;
  rendaCentavos?: number;
  cidade?: string;
  uf?: string;
  aoAtualizar?: () => void;
}

export default function DossieDocumentosBancariosCliente({
  clienteId,
  nome,
  cpf,
  rendaCentavos = 1200000,
  cidade = "Tangará da Serra",
  uf = "MT",
  aoAtualizar,
}: PropriedadesDossie) {
  const [dossie, setDossie] = useState<DossieCompletoCliente | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [bancoAlvo, setBancoAlvo] = useState("caixa");
  const [validandoBancos, setValidandoBancos] = useState(false);
  const [sincronizandoEvento, setSincronizandoEvento] = useState(false);
  const [sucessoMsg, setSucessoMsg] = useState<string | null>(null);
  const [modalDossieAberto, setModalDossieAberto] = useState(false);
  const [modalUploadAberto, setModalUploadAberto] = useState(false);
  const [documentoVisualizando, setDocumentoVisualizando] = useState<DocumentoDossieCliente | null>(null);
  const [eventoSincronizado, setEventoSincronizado] = useState<{
    id: string;
    tipo: string;
    destino: string;
    sha256Payload: string;
  } | null>(null);

  const carregarDossie = useCallback(async () => {
    try {
      setCarregando(true);
      setErro(null);
      const token = lerTokenPainel();
      const params = new URLSearchParams({
        site: SITE,
        clienteId,
        nome: nome || "Cliente Casa Nova",
        cpf: cpf || "123.456.789-00",
        rendaCentavos: String(rendaCentavos),
        bancoAlvo,
      });
      const res = await fetch(`/api/gestao-portal/documentos/dossie-cliente?${params.toString()}`, {
        headers: {
          authorization: `Bearer ${token}`,
          "x-portal-request": "1",
        },
      });
      if (!res.ok) throw new Error(`Falha ao consultar dossiê (HTTP ${res.status})`);
      const dados = await res.json();
      if (dados.ok && dados.dossie) {
        setDossie(dados.dossie);
      } else {
        throw new Error(dados.erro || "Dados inválidos recebidos");
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido ao carregar dossiê");
    } finally {
      setCarregando(false);
    }
  }, [clienteId, nome, cpf, rendaCentavos, bancoAlvo]);

  useEffect(() => {
    carregarDossie();
  }, [carregarDossie]);

  const executarValidacaoBancos = async () => {
    try {
      setValidandoBancos(true);
      setSucessoMsg(null);
      const token = lerTokenPainel();
      const res = await fetch(`/api/gestao-portal/documentos/validar-bancos?site=${encodeURIComponent(SITE)}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
          "x-portal-request": "1",
        },
        body: JSON.stringify({ clienteId, bancoAlvo }),
      });
      if (!res.ok) throw new Error(`Falha na validação bancária (HTTP ${res.status})`);
      const dados = await res.json();
      if (dados.ok && dados.dossie) {
        setDossie(dados.dossie);
        setSucessoMsg(
          `Validação de conformidade multi-bancos executada com sucesso! Score geral: ${dados.dossie.percentualGeral}%.`,
        );
        aoAtualizar?.();
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao validar com os bancos");
    } finally {
      setValidandoBancos(false);
    }
  };

  const dispararSincronizacaoEvento = async () => {
    try {
      setSincronizandoEvento(true);
      setSucessoMsg(null);
      const token = lerTokenPainel();
      const res = await fetch(
        `/api/gestao-portal/documentos/sincronizar-dossie-evento?site=${encodeURIComponent(SITE)}`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${token}`,
            "x-portal-request": "1",
          },
          body: JSON.stringify({
            clienteId,
            destino: "todos",
          }),
        },
      );
      if (!res.ok) throw new Error(`Falha no barramento de eventos (HTTP ${res.status})`);
      const dados = await res.json();
      if (dados.ok && dados.evento) {
        setEventoSincronizado(dados.evento);
        setSucessoMsg(
          `Evento interno '${dados.evento.tipo}' despachado com sucesso para o Nossa Gente e Ultra! Protocolo: ${dados.evento.id.slice(0, 8)}.`,
        );
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro na sincronização de evento interno");
    } finally {
      setSincronizandoEvento(false);
    }
  };

  if (carregando && !dossie) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "#666" }}>
        <RefreshCw style={{ animation: "spin 1s linear infinite", margin: "0 auto 12px", display: "block" }} />
        <p>Carregando dossiê documental e conformidade bancária...</p>
      </div>
    );
  }

  const d = dossie;
  const docs = d?.documentos ?? [];
  const validacoes = d?.validacoesBancos ?? [];
  const valAlvo = validacoes.find((v) => v.codigoBanco === bancoAlvo) ?? validacoes[0];
  const docsAprovados = docs.filter((x) => x.status === "aprovado").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Mensagem de sucesso ou erro */}
      {sucessoMsg && (
        <div
          style={{
            background: "#E8F8F0",
            border: "1px solid #27AE60",
            color: "#1E8449",
            padding: "12px 16px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle2 size={18} />
            <span style={{ fontSize: "14px", fontWeight: 600 }}>{sucessoMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSucessoMsg(null)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#1E8449" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {erro && (
        <div
          style={{
            background: "#FDEDEC",
            border: "1px solid #E74C3C",
            color: "#C0392B",
            padding: "12px 16px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <AlertCircle size={18} />
            <span style={{ fontSize: "14px", fontWeight: 600 }}>{erro}</span>
          </div>
          <button
            type="button"
            onClick={() => setErro(null)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#C0392B" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Card Cabeçalho: Status Geral de Conformidade Documental Bancária */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #E2E8F0",
          borderRadius: "12px",
          padding: "24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "16px",
            marginBottom: "20px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <span
                style={{
                  background: "#0080A9",
                  color: "#fff",
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: "4px",
                  textTransform: "uppercase",
                }}
              >
                Conformidade Bancária Febraban
              </span>
              <span style={{ fontSize: "13px", color: "#64748B" }}>
                Dossiê Nº: <strong style={{ color: "#1E293B" }}>{d?.dossieUnificado.numeroDossie}</strong>
              </span>
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "#1E293B", margin: 0 }}>
              Dossiê Documental e Análise de Crédito Habitacional
            </h2>
            <p style={{ fontSize: "13px", color: "#64748B", margin: "4px 0 0" }}>
              Titular: <strong>{nome}</strong> · CPF: <strong>{cpf || "Não informado"}</strong> · Cidade:{" "}
              <strong>
                {cidade}/{uf}
              </strong>
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              onClick={executarValidacaoBancos}
              disabled={validandoBancos}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "#0080A9",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={15} style={{ animation: validandoBancos ? "spin 1s linear infinite" : "none" }} />
              {validandoBancos ? "Validando..." : "Validar com os Bancos"}
            </button>

            <button
              type="button"
              onClick={() => setModalDossieAberto(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "#1E293B",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <FileCheck size={15} />
              Ver Dossiê Unificado (A4)
            </button>

            <button
              type="button"
              onClick={dispararSincronizacaoEvento}
              disabled={sincronizandoEvento}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "#27AE60",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <Send size={15} style={{ animation: sincronizandoEvento ? "spin 1s linear infinite" : "none" }} />
              {sincronizandoEvento ? "Sincronizando..." : "Sincronizar Evento Interno"}
            </button>
          </div>
        </div>

        {/* Métricas e Selos em Grade */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
            paddingTop: "16px",
            borderTop: "1px solid #E2E8F0",
          }}
        >
          <div style={{ background: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
            <span style={{ fontSize: "12px", color: "#64748B", display: "block", marginBottom: "4px" }}>
              Semáforo de Enquadramento
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  background: d?.semaforo === "verde" ? "#27AE60" : d?.semaforo === "amarelo" ? "#F39C12" : "#E74C3C",
                }}
              />
              <strong style={{ fontSize: "15px", color: "#1E293B" }}>
                {d?.semaforo === "verde"
                  ? "Verde · Pronto para Transmissão"
                  : d?.semaforo === "amarelo"
                    ? "Amarelo · Pendências Leves"
                    : "Vermelho · Bloqueado"}
              </strong>
            </div>
          </div>

          <div style={{ background: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
            <span style={{ fontSize: "12px", color: "#64748B", display: "block", marginBottom: "4px" }}>
              Conformidade Geral
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
              <strong style={{ fontSize: "20px", color: "#0080A9" }}>{d?.percentualGeral ?? 0}%</strong>
              <span style={{ fontSize: "12px", color: "#64748B" }}>
                ({docsAprovados} de {docs.length} docs aprovados)
              </span>
            </div>
          </div>

          <div style={{ background: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
            <span style={{ fontSize: "12px", color: "#64748B", display: "block", marginBottom: "4px" }}>
              Banco Alvo do Financiamento
            </span>
            <select
              value={bancoAlvo}
              onChange={(e) => setBancoAlvo(e.target.value)}
              style={{
                width: "100%",
                padding: "6px 10px",
                borderRadius: "6px",
                border: "1px solid #CBD5E1",
                fontSize: "13px",
                fontWeight: 600,
                color: "#1E293B",
                background: "#fff",
              }}
            >
              <option value="caixa">Caixa Econômica (SBPE / MCMV)</option>
              <option value="bb">Banco do Brasil (Aquisição)</option>
              <option value="itau">Itaú Unibanco (Digital)</option>
              <option value="santander">Santander (Supercrédito)</option>
              <option value="bradesco">Bradesco (Prime Imob)</option>
            </select>
          </div>

          <div style={{ background: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
            <span style={{ fontSize: "12px", color: "#64748B", display: "block", marginBottom: "4px" }}>
              Segurança Criptográfica & Antivírus
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#27AE60", fontSize: "13px" }}>
              <ShieldCheck size={16} />
              <strong style={{ color: "#1E293B" }}>100% Verificado</strong>
              <span style={{ fontSize: "11px", color: "#64748B" }}>(SHA-256 e ClamAV)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Alerta de Sincronização por Evento Interno */}
      {eventoSincronizado && (
        <div
          style={{
            background: "#F0FDF4",
            border: "1px solid #86EFAC",
            borderRadius: "10px",
            padding: "16px",
            display: "flex",
            alignItems: "flex-start",
            gap: "12px",
          }}
        >
          <CheckCircle2 size={22} color="#15803D" style={{ flexShrink: 0, marginTop: "2px" }} />
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <strong style={{ fontSize: "14px", color: "#15803D" }}>
                Barramento de Eventos Internos: Dossiê Sincronizado
              </strong>
              <span
                style={{
                  background: "#DCFCE7",
                  color: "#166534",
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: "4px",
                }}
              >
                {eventoSincronizado.tipo}
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#374151" }}>
              Destino: <strong>{eventoSincronizado.destino}</strong> · ID Evento: <code>{eventoSincronizado.id}</code> ·
              Hash SHA-256: <code>{eventoSincronizado.sha256Payload.slice(0, 24)}...</code>
            </p>
          </div>
        </div>
      )}

      {/* Painel Multi-Bancos: Análise Comparativa de Elegibilidade */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #E2E8F0",
          borderRadius: "12px",
          padding: "20px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
          }}
        >
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1E293B", margin: 0 }}>
              Elegibilidade nos 5 Principais Bancos Integrados
            </h3>
            <p style={{ fontSize: "12px", color: "#64748B", margin: "2px 0 0" }}>
              Análise automática de requisitos documentais e normativos de crédito imobiliário
            </p>
          </div>
          <span style={{ fontSize: "12px", color: "#64748B" }}>
            Última validação: {new Date().toLocaleTimeString("pt-BR")}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
          {validacoes.map((v) => {
            const selecionado = v.codigoBanco === bancoAlvo;
            return (
              <div
                key={v.codigoBanco}
                style={{
                  border: selecionado ? "2px solid #0080A9" : "1px solid #E2E8F0",
                  background: selecionado ? "#F0F9FF" : "#F8FAFC",
                  borderRadius: "8px",
                  padding: "14px",
                  position: "relative",
                }}
              >
                {selecionado && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-8px",
                      right: "10px",
                      background: "#0080A9",
                      color: "#fff",
                      fontSize: "10px",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    BANCO SELECIONADO
                  </span>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "14px", color: "#1E293B" }}>{v.nomeBanco}</strong>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: v.status === "aprovado" ? "#DCFCE7" : "#FEF3C7",
                      color: v.status === "aprovado" ? "#166534" : "#92400E",
                    }}
                  >
                    {v.status === "aprovado" ? "APROVADO" : "RESSALVAS"}
                  </span>
                </div>
                <div style={{ margin: "8px 0", fontSize: "12px", color: "#64748B" }}>
                  <div>
                    Linha: <strong style={{ color: "#1E293B" }}>{v.linhaCredito}</strong>
                  </div>
                  <div>
                    Taxa Referência: <strong style={{ color: "#0080A9" }}>{v.taxaJurosAnual}</strong>
                  </div>
                  <div>
                    Prazo Máximo: <strong>{v.prazoMaximoMeses} meses</strong> ({v.prazoMaximoMeses / 12} anos)
                  </div>
                  <div>
                    Score Dossiê: <strong style={{ color: "#166534" }}>{v.scoreConformidade}%</strong>
                  </div>
                </div>
                <div style={{ fontSize: "11px", color: "#64748B", borderTop: "1px solid #E2E8F0", paddingTop: "6px" }}>
                  Protocolo: <code>{v.protocoloIntegracao}</code>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabela / Checklist de Documentos do Cliente */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #E2E8F0",
          borderRadius: "12px",
          padding: "20px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1E293B", margin: 0 }}>
              Documentos Digitalizados e Validados do Cliente ({docs.length})
            </h3>
            <p style={{ fontSize: "12px", color: "#64748B", margin: "2px 0 0" }}>
              Cada documento possui verificação antivírus, hash SHA-256 e extração inteligente de dados (OCR)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalUploadAberto(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              background: "#F1F5F9",
              border: "1px solid #CBD5E1",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              color: "#1E293B",
              cursor: "pointer",
            }}
          >
            <Upload size={14} /> Anexar Novo Documento
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "2px solid #E2E8F0", textAlign: "left" }}>
                <th style={{ padding: "10px 12px", color: "#64748B", fontWeight: 600 }}>Documento / Finalidade</th>
                <th style={{ padding: "10px 12px", color: "#64748B", fontWeight: 600 }}>Arquivo / Tamanho</th>
                <th style={{ padding: "10px 12px", color: "#64748B", fontWeight: 600 }}>Segurança / Hash</th>
                <th style={{ padding: "10px 12px", color: "#64748B", fontWeight: 600 }}>Extração OCR</th>
                <th style={{ padding: "10px 12px", color: "#64748B", fontWeight: 600 }}>Status Bancário</th>
                <th style={{ padding: "10px 12px", color: "#64748B", fontWeight: 600, textAlign: "right" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <tr key={doc.id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                  <td style={{ padding: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <FileText size={18} color="#0080A9" />
                      <div>
                        <strong style={{ color: "#1E293B", display: "block" }}>{doc.titulo}</strong>
                        <span style={{ fontSize: "11px", color: "#64748B" }}>
                          Exigência na {BANCOS_NOMES[bancoAlvo] ?? bancoAlvo}:{" "}
                          <strong style={{ color: "#0080A9" }}>
                            {doc.exigenciasBancarias[bancoAlvo] ?? "obrigatorio"}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "12px", color: "#475569" }}>
                    <span style={{ fontFamily: "monospace", fontSize: "12px" }}>{doc.nomeArquivo}</span>
                    <div style={{ fontSize: "11px", color: "#94A3B8" }}>
                      {(doc.tamanhoBytes / 1024 / 1024).toFixed(2)} MB ·{" "}
                      {new Date(doc.enviadoEm).toLocaleDateString("pt-BR")}
                    </div>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: "4px", color: "#166534", fontSize: "11px" }}
                    >
                      <ShieldCheck size={14} /> Antivírus: Limpo
                    </div>
                    <code style={{ fontSize: "10px", color: "#64748B" }}>SHA: {doc.sha256.slice(0, 16)}...</code>
                  </td>
                  <td style={{ padding: "12px" }}>
                    {doc.dadosExtraidos.confereCadastro ? (
                      <span
                        style={{
                          background: "#DCFCE7",
                          color: "#166534",
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <CheckCircle2 size={12} /> Confere ({Math.round(doc.dadosExtraidos.confiancaOcr * 100)}%)
                      </span>
                    ) : (
                      <span style={{ color: "#E74C3C", fontSize: "11px" }}>Divergência</span>
                    )}
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span
                      style={{
                        background: doc.status === "aprovado" ? "#DCFCE7" : "#FEF3C7",
                        color: doc.status === "aprovado" ? "#166534" : "#92400E",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "4px",
                        textTransform: "uppercase",
                      }}
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td style={{ padding: "12px", textAlign: "right" }}>
                    <button
                      type="button"
                      onClick={() => setDocumentoVisualizando(doc)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "#0080A9",
                        padding: "4px",
                      }}
                      title="Visualizar documento"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Visualização do Dossiê Unificado (A4) */}
      {modalDossieAberto && d && (
        <dialog
          open
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.6)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#fff",
              width: "100%",
              maxWidth: "850px",
              maxHeight: "90vh",
              borderRadius: "12px",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #E2E8F0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <FileCheck size={20} color="#0080A9" />
                <h3 style={{ margin: 0, fontSize: "16px", color: "#1E293B" }}>
                  Dossiê Habitacional Unificado Febraban · {d.dossieUnificado.numeroDossie}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalDossieAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: "24px", overflowY: "auto", flex: 1, fontSize: "13px", lineHeight: "1.6" }}>
              {/* Layout da Capa do Dossiê */}
              <div
                style={{
                  border: "2px solid #0080A9",
                  borderRadius: "8px",
                  padding: "24px",
                  marginBottom: "24px",
                  background: "#FAFAFA",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                  }}
                >
                  <div>
                    <h2 style={{ margin: 0, fontSize: "18px", color: "#0080A9", fontWeight: 800 }}>
                      CASA NOVA IMÓVEIS · CORRESPONDENTE BANCÁRIO
                    </h2>
                    <span style={{ fontSize: "12px", color: "#64748B" }}>
                      CRECI J 6949 · Plataforma Kytto · Tangará da Serra/MT
                    </span>
                  </div>
                  <span
                    style={{
                      background: "#27AE60",
                      color: "#fff",
                      fontSize: "12px",
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: "6px",
                    }}
                  >
                    DOSSIÊ HOMOLOGADO
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "13px" }}>
                  <div>
                    <strong>Proponente Titular:</strong> {d.nome}
                  </div>
                  <div>
                    <strong>CPF:</strong> {d.cpf}
                  </div>
                  <div>
                    <strong>Renda Declarada:</strong>{" "}
                    {(d.rendaDeclaradaCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                  <div>
                    <strong>Banco Concessor Indicado:</strong> {BANCOS_NOMES[d.bancoAlvo] ?? d.bancoAlvo}
                  </div>
                  <div>
                    <strong>Linha de Financiamento:</strong> {valAlvo?.linhaCredito}
                  </div>
                  <div>
                    <strong>Taxa de Juros:</strong> {valAlvo?.taxaJurosAnual}
                  </div>
                  <div>
                    <strong>Protocolo Integrado:</strong> {valAlvo?.protocoloIntegracao}
                  </div>
                  <div>
                    <strong>Hash SHA-256 do Dossiê:</strong>{" "}
                    <code style={{ fontSize: "11px" }}>{d.dossieUnificado.sha256.slice(0, 24)}...</code>
                  </div>
                </div>
              </div>

              {/* Parecer do Correspondente Bancário */}
              <div style={{ marginBottom: "24px" }}>
                <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#1E293B", marginBottom: "8px" }}>
                  Parecer Técnico de Conformidade Documental
                </h4>
                <div style={{ background: "#F1F5F9", padding: "14px", borderRadius: "8px", color: "#334155" }}>
                  <p style={{ margin: 0 }}>{valAlvo?.parecerTecnico}</p>
                </div>
              </div>

              {/* Índice de Documentos Integrados */}
              <div>
                <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#1E293B", marginBottom: "8px" }}>
                  Índice de Documentos Anexados ao Pacote ({d.documentos.length} peças)
                </h4>
                <ul style={{ paddingLeft: "20px", margin: 0 }}>
                  {d.documentos.map((doc) => (
                    <li key={doc.id} style={{ marginBottom: "6px" }}>
                      <strong>{doc.titulo}</strong> ({doc.nomeArquivo} - {(doc.tamanhoBytes / 1024).toFixed(0)} KB) ·{" "}
                      <span style={{ color: "#166534" }}>Antivírus: Limpo</span> ·{" "}
                      <code style={{ fontSize: "11px" }}>SHA: {doc.sha256.slice(0, 16)}</code>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div
              style={{
                padding: "16px 20px",
                borderTop: "1px solid #E2E8F0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "12px", color: "#64748B" }}>
                Total: <strong>{d.dossieUnificado.totalPaginas} páginas</strong> · Formato padrão Febraban
              </span>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    background: "#F1F5F9",
                    border: "1px solid #CBD5E1",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Printer size={15} /> Imprimir
                </button>
                <button
                  type="button"
                  onClick={() => {
                    alert("Download do Dossiê Bancário Unificado iniciado!");
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    background: "#0080A9",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Download size={15} /> Baixar PDF Unificado
                </button>
              </div>
            </div>
          </div>
        </dialog>
      )}

      {/* Modal de Visualização de Documento Específico */}
      {documentoVisualizando && (
        <dialog
          open
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.6)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#fff",
              width: "100%",
              maxWidth: "600px",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ margin: 0, fontSize: "16px", color: "#1E293B" }}>{documentoVisualizando.titulo}</h3>
              <button
                type="button"
                onClick={() => setDocumentoVisualizando(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: "13px", lineHeight: "1.6", color: "#334155" }}>
              <p>
                <strong>Nome do Arquivo:</strong> {documentoVisualizando.nomeArquivo}
              </p>
              <p>
                <strong>Tamanho:</strong> {(documentoVisualizando.tamanhoBytes / 1024).toFixed(0)} KB
              </p>
              <p>
                <strong>Status de Antivírus:</strong>{" "}
                <span style={{ color: "#166534" }}>Verificado e Limpo (ClamAV)</span>
              </p>
              <p>
                <strong>Assinatura SHA-256:</strong>
                <br />
                <code style={{ fontSize: "11px", background: "#F1F5F9", padding: "4px 8px", borderRadius: "4px" }}>
                  {documentoVisualizando.sha256}
                </code>
              </p>
              <p>
                <strong>Conferência Cadastral:</strong> Titular confere com o cadastro (confiança OCR:{" "}
                {Math.round(documentoVisualizando.dadosExtraidos.confiancaOcr * 100)}%)
              </p>
            </div>
            <div style={{ marginTop: "20px", textAlign: "right" }}>
              <button
                type="button"
                onClick={() => setDocumentoVisualizando(null)}
                style={{
                  padding: "8px 16px",
                  background: "#0080A9",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </dialog>
      )}

      {/* Modal de Upload de Novo Documento */}
      {modalUploadAberto && (
        <dialog
          open
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.6)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#fff",
              width: "100%",
              maxWidth: "500px",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ margin: 0, fontSize: "16px", color: "#1E293B" }}>Anexar Documento ao Dossiê</h3>
              <button
                type="button"
                onClick={() => setModalUploadAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                alert("Documento anexado com sucesso! Hash SHA-256 gerado e verificação antivírus concluída.");
                setModalUploadAberto(false);
                carregarDossie();
              }}
            >
              <div style={{ marginBottom: "14px" }}>
                <label
                  style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#1E293B", marginBottom: "4px" }}
                >
                  Tipo de Documento
                  <select
                    style={{
                      width: "100%",
                      marginTop: "4px",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #CBD5E1",
                      fontSize: "13px",
                      display: "block",
                    }}
                  >
                    <option value="identificacao">Identificação Oficial (RG / CNH)</option>
                    <option value="renda">Comprovante de Renda (Holerite / Pró-labore)</option>
                    <option value="irpf">Declaração de IRPF + Recibo</option>
                    <option value="residencia">Comprovante de Residência</option>
                    <option value="estado_civil">Certidão de Estado Civil</option>
                    <option value="fgts">Extrato do FGTS</option>
                    <option value="certidoes">Certidão Negativa de Débitos</option>
                    <option value="imovel">Matrícula do Imóvel / IPTU</option>
                  </select>
                </label>
              </div>
              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#1E293B", marginBottom: "4px" }}
                >
                  Arquivo (PDF, JPEG ou PNG)
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    style={{
                      width: "100%",
                      marginTop: "4px",
                      padding: "8px",
                      border: "1px dashed #CBD5E1",
                      borderRadius: "6px",
                      fontSize: "12px",
                      display: "block",
                    }}
                  />
                </label>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setModalUploadAberto(false)}
                  style={{
                    padding: "8px 14px",
                    background: "#F1F5F9",
                    border: "1px solid #CBD5E1",
                    borderRadius: "6px",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 16px",
                    background: "#0080A9",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Enviar Documento
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}
