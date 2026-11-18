import { BookOpen, Cpu, Lock, Search, Server, Shield, ShieldCheck, Zap } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";
import { CentralAlertasAtivosWahaPanel } from "./CentralAlertasAtivosWahaPanel";

interface ModeloAberto {
  id: string;
  nome: string;
  familia: string;
  parametros: string;
  hardwareGcp: string;
  latenciaMediaMs: number;
  tokensPorSegundo: number;
  custoPorToken: number;
  status: string;
  casosDeUso: string[];
}

interface DocumentoBase {
  id: string;
  titulo: string;
  codigoOficial: string;
  versao: string;
  dataAprovacao: string;
  aprovador?: string;
  totalPaginas: number;
  categoria: string;
  trechosIndexados: {
    pagina: number;
    artigoOuSecao: string;
    conteudo: string;
  }[];
}

interface PedidoLgpd {
  id: string;
  protocolo: string;
  titularNome: string;
  titularCpf: string;
  titularEmail: string;
  tipoDireito: string;
  artigoLgpd: string;
  dataSolicitacao: string;
  status: string;
  parecerDpo: string;
  hashCertificado: string;
}

interface TrilhaItem {
  id: string;
  timestamp: string;
  operador: string;
  ipOrigem: string;
  modulo: string;
  acao: string;
  entidadeAfetada: string;
  baseLegalLgpd: string;
  hashSha256: string;
}

export function GovernancaIaConhecimentoLgpd() {
  const [abaAtiva, setAbaAtiva] = useState<"governanca_ia" | "conhecimento_citacoes" | "compliance_lgpd">(
    "governanca_ia",
  );

  // Governança IA
  const [modelos, setModelos] = useState<ModeloAberto[]>([]);
  const [modeloSelecionado, setModeloSelecionado] = useState<string>("llama-3.3-70b-casanova");
  const [promptTeste, setPromptTeste] = useState(
    "Redija cláusula de outorga conjugal nos termos do Art. 1.647 do Código Civil",
  );
  const [respostaInferência, setRespostaInferencia] = useState("");
  const [carregandoInferencia, setCarregandoInferencia] = useState(false);

  // Conhecimento
  const [documentos, setDocumentos] = useState<DocumentoBase[]>([]);
  const [perguntaConhecimento, setPerguntaConhecimento] = useState(
    "Qual o recuo obrigatório para obras residenciais no Tarumã?",
  );
  const [citacaoResposta, setCitacaoResposta] = useState<any>(null);
  const [carregandoCitacao, setCarregandoCitacao] = useState(false);

  // LGPD
  const [pedidosLgpd, setPedidosLgpd] = useState<PedidoLgpd[]>([]);
  const [trilhaAuditoria, setTrilhaAuditoria] = useState<TrilhaItem[]>([]);
  const [titularNome, setTitularNome] = useState("");
  const [titularCpf, setTitularCpf] = useState("");
  const [titularEmail, setTitularEmail] = useState("");
  const [tipoDireito, setTipoDireito] = useState("AcessoDados");
  const [feedbackLgpd, setFeedbackLgpd] = useState("");

  const carregarDados = useCallback(async () => {
    try {
      const [resMod, resDoc, resLgpd, resTrilha] = await Promise.all([
        fetch("/api/ia/governanca/modelos-abertos", {
          headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
        }),
        fetch("/api/ia/conhecimento/base-documentos", {
          headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
        }),
        fetch("/api/compliance/lgpd/pedidos", {
          headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
        }),
        fetch("/api/compliance/lgpd/trilha-auditoria", {
          headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
        }),
      ]);

      const [dMod, dDoc, dLgpd, dTrilha] = await Promise.all([
        resMod.json(),
        resDoc.json(),
        resLgpd.json(),
        resTrilha.json(),
      ]);

      if (dMod.ok) setModelos(dMod.modelos);
      if (dDoc.ok) setDocumentos(dDoc.documentosAprovados);
      if (dLgpd.ok) setPedidosLgpd(dLgpd.pedidos);
      if (dTrilha.ok) setTrilhaAuditoria(dTrilha.trilha);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const testarInferencia = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregandoInferencia(true);
    setRespostaInferencia("");
    try {
      const res = await fetch("/api/ia/governanca/inferencia", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ modeloId: modeloSelecionado, prompt: promptTeste }),
      });
      const data = await res.json();
      if (data.ok) {
        setRespostaInferencia(
          `${data.resposta}\n\n[Métricas GCP]: Latência ${data.latenciaMs}ms | Custo: ${data.custoApiExterna}`,
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregandoInferencia(false);
    }
  };

  const consultarConhecimento = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregandoCitacao(true);
    setCitacaoResposta(null);
    try {
      const res = await fetch("/api/ia/conhecimento/consultar-com-citacao", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ pergunta: perguntaConhecimento }),
      });
      const data = await res.json();
      if (data.ok) {
        setCitacaoResposta(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregandoCitacao(false);
    }
  };

  const criarPedidoLgpd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/compliance/lgpd/pedidos/novo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          titularNome,
          titularCpf,
          titularEmail,
          tipoDireito,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setFeedbackLgpd(data.mensagem);
        setPedidosLgpd((prev) => [data.pedido, ...prev]);
        setTitularNome("");
        setTitularCpf("");
        setTitularEmail("");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      <BarraNavegacaoRapidaModulos360 tituloModulo="Governança de IA, RAG Canônico & LGPD" />
      <CentralAlertasAtivosWahaPanel
        categoriaFoco="PEDIDO_TITULAR_LGPD"
        tituloCustom="Sentinela WhatsApp (Casito/WAHA) — Notificação Instantânea de Pedidos LGPD ao DPO & Gestores"
      />
      {/* Cabeçalho */}
      <div style={{ marginBottom: "20px" }}>
        <h1
          style={{
            fontSize: "24px",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            margin: 0,
            color: "#0f172a",
          }}
        >
          <Cpu style={{ color: "#2563eb" }} />
          Governança de IA, Conhecimento Canônico & Compliance LGPD
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          Modelos abertos servidos em cluster GCP (Custo zero por token), base documental com citação formal de
          versão/página e gestão dos direitos do titular.
        </p>
      </div>

      {/* Navegação por Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("governanca_ia")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "governanca_ia" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "governanca_ia" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Server size={16} /> Modelos Abertos GCP (Zero Custo)
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("conhecimento_citacoes")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "conhecimento_citacoes" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "conhecimento_citacoes" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <BookOpen size={16} /> Base Canônica & Páginas Citadas
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("compliance_lgpd")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "compliance_lgpd" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "compliance_lgpd" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Shield size={16} /> Compliance LGPD & Trilha Forense
        </button>
      </div>

      {/* ABA 1: Governança de IA & Modelos Abertos */}
      {abaAtiva === "governanca_ia" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "20px" }}>
          <div>
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                padding: "14px",
                borderRadius: "8px",
                marginBottom: "16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <span style={{ fontSize: "12px", fontWeight: "bold", color: "#065f46" }}>
                  Soberania de Dados & Custo Zero por Chamada:
                </span>
                <div style={{ fontSize: "12px", color: "#047857" }}>
                  Cluster vLLM próprio hospedado no Google Cloud Platform (us-central1) com dados protegidos em VPC
                  privada.
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "14px", fontWeight: "bold", color: "#065f46" }}>$0.00 / token</span>
                <div style={{ fontSize: "10px", color: "#047857" }}>Economia: ~$1.420/mês</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {modelos.map((m) => (
                <div
                  key={m.id}
                  style={{
                    background: "#ffffff",
                    border: modeloSelecionado === m.id ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "16px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "8px",
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "bold",
                          background: "#dbeafe",
                          color: "#1e40af",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {m.familia} • {m.parametros}
                      </span>
                      <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "4px 0 0 0", color: "#0f172a" }}>
                        {m.nome}
                      </h3>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>Hardware: {m.hardwareGcp}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModeloSelecionado(m.id)}
                      style={{
                        padding: "6px 12px",
                        background: modeloSelecionado === m.id ? "#2563eb" : "#f1f5f9",
                        color: modeloSelecionado === m.id ? "#ffffff" : "#475569",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      {modeloSelecionado === m.id ? "Selecionado ✓" : "Selecionar"}
                    </button>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gap: "8px",
                      background: "#f8fafc",
                      padding: "8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      marginTop: "10px",
                    }}
                  >
                    <div>
                      <span style={{ color: "#64748b" }}>Latência Média:</span>
                      <strong style={{ display: "block", color: "#0f172a" }}>{m.latenciaMediaMs} ms</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Vazão:</span>
                      <strong style={{ display: "block", color: "#0f172a" }}>{m.tokensPorSegundo} tokens/s</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Custo p/ Chamada:</span>
                      <strong style={{ display: "block", color: "#166534" }}>R$ 0,00 (GCP Próprio)</strong>
                    </div>
                  </div>

                  <div style={{ marginTop: "10px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {m.casosDeUso.map((c) => (
                      <span
                        key={c}
                        style={{
                          fontSize: "10px",
                          background: "#f1f5f9",
                          color: "#475569",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Teste de Inferência Soberana */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Zap size={16} style={{ color: "#eab308" }} /> Terminal de Inferência Soberana
            </h3>

            <form onSubmit={testarInferencia} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Prompt de Instrução / Análise:
                </label>
                <textarea
                  value={promptTeste}
                  onChange={(e) => setPromptTeste(e.target.value)}
                  rows={4}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={carregandoInferencia}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {carregandoInferencia ? "Processando no Cluster GCP..." : "Executar Inferência Sem Custo"}
              </button>
            </form>

            {respostaInferência && (
              <div
                style={{
                  marginTop: "16px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  lineHeight: "1.5",
                  color: "#1e293b",
                  whiteSpace: "pre-wrap",
                }}
              >
                {respostaInferência}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2: Base Canônica com Versão e Página Citada */}
      {abaAtiva === "conhecimento_citacoes" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "12px", color: "#0f172a" }}>
              Documentos Oficiais Homologados no RAG
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
              {documentos.map((d) => (
                <div
                  key={d.id}
                  style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "bold",
                          background: "#e0f2fe",
                          color: "#0369a1",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {d.categoria} • {d.versao}
                      </span>
                      <h3 style={{ fontSize: "14px", fontWeight: "bold", margin: "4px 0 2px 0", color: "#0f172a" }}>
                        {d.titulo}
                      </h3>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        Código: {d.codigoOficial} • Aprovado por: {d.aprovador} ({d.dataAprovacao}) • {d.totalPaginas}{" "}
                        páginas
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: "10px", borderTop: "1px solid #f1f5f9", paddingTop: "8px" }}>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>
                      Trechos com Indexação por Página:
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "6px" }}>
                      {d.trechosIndexados.map((t) => (
                        <div
                          key={t.pagina}
                          style={{
                            background: "#f8fafc",
                            padding: "8px",
                            borderRadius: "6px",
                            border: "1px solid #e2e8f0",
                            fontSize: "11px",
                          }}
                        >
                          <span style={{ fontWeight: "bold", color: "#2563eb" }}>Página {t.pagina}:</span>{" "}
                          {t.artigoOuSecao}
                          <p style={{ margin: "4px 0 0 0", color: "#334155", fontStyle: "italic" }}>
                            "{t.conteudo.substring(0, 140)}..."
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Consulta RAG com Citação Formal */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Search size={16} style={{ color: "#2563eb" }} /> Consulta com Citação Formal
            </h3>

            <form onSubmit={consultarConhecimento} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Digite sua dúvida normativa / técnica:
                </label>
                <input
                  type="text"
                  value={perguntaConhecimento}
                  onChange={(e) => setPerguntaConhecimento(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={carregandoCitacao}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {carregandoCitacao ? "Consultando Base Homologada..." : "Consultar com Citação de Página"}
              </button>
            </form>

            {citacaoResposta && (
              <div
                style={{
                  marginTop: "16px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  padding: "14px",
                  borderRadius: "8px",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "bold",
                    background: "#dcfce7",
                    color: "#166534",
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  Citação Validada ✓
                </span>

                <div
                  style={{
                    marginTop: "10px",
                    fontSize: "12px",
                    lineHeight: "1.6",
                    color: "#1e293b",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {citacaoResposta.respostaIa}
                </div>

                <div
                  style={{
                    marginTop: "12px",
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                  }}
                >
                  <strong>Fonte Auditada:</strong> {citacaoResposta.citacaoFormal.documento} (
                  {citacaoResposta.citacaoFormal.versao})
                  <br />
                  <strong>Localização:</strong> Página {citacaoResposta.citacaoFormal.paginaCitada} •{" "}
                  {citacaoResposta.citacaoFormal.secao}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 3: Compliance LGPD & Trilha Forense */}
      {abaAtiva === "compliance_lgpd" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {/* Portal de Atendimento ao Titular (Art. 18 LGPD) */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ShieldCheck size={18} style={{ color: "#16a34a" }} /> Portal do Titular de Dados (Art. 18 LGPD)
            </h3>

            {feedbackLgpd && (
              <div
                style={{
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#065f46",
                  padding: "10px",
                  borderRadius: "6px",
                  marginBottom: "12px",
                  fontSize: "12px",
                }}
              >
                {feedbackLgpd}
              </div>
            )}

            <form onSubmit={criarPedidoLgpd} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>Nome do Titular:</label>
                <input
                  type="text"
                  required
                  value={titularNome}
                  onChange={(e) => setTitularNome(e.target.value)}
                  placeholder="Ex: Lucas dos Passos Silva"
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>CPF:</label>
                  <input
                    type="text"
                    required
                    value={titularCpf}
                    onChange={(e) => setTitularCpf(e.target.value)}
                    placeholder="000.000.000-00"
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>E-mail:</label>
                  <input
                    type="email"
                    required
                    value={titularEmail}
                    onChange={(e) => setTitularEmail(e.target.value)}
                    placeholder="titular@email.com"
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>Direito Requisitado:</label>
                <select
                  value={tipoDireito}
                  onChange={(e) => setTipoDireito(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                >
                  <option value="AcessoDados">Art. 18, II - Acesso a todos os dados tratados</option>
                  <option value="ConfirmacaoTratamento">Art. 18, I - Confirmação da existência de tratamento</option>
                  <option value="CorrecaoDados">Art. 18, III - Correção de dados incompletos ou inexatos</option>
                  <option value="AnonimizacaoBloqueio">Art. 18, IV - Anonimização ou bloqueio</option>
                  <option value="Portabilidade">Art. 18, V - Portabilidade para outro fornecedor</option>
                  <option value="Eliminacao">Art. 18, VI - Eliminação de dados pessoais</option>
                  <option value="RevogacaoConsentimento">Art. 18, IX - Revogação de consentimento</option>
                </select>
              </div>

              <button
                type="submit"
                style={{
                  background: "#16a34a",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                  marginTop: "6px",
                }}
              >
                Registrar Solicitação com Hash Criptográfico
              </button>
            </form>

            <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "16px 0 8px 0" }}>
              Pedidos do Titular em Trâmite:
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {pedidosLgpd.map((p) => (
                <div
                  key={p.id}
                  style={{
                    background: "#f8fafc",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                    <span>{p.protocolo}</span>
                    <span style={{ color: p.status === "atendido" ? "#166534" : "#ea580c" }}>{p.status}</span>
                  </div>
                  <div style={{ color: "#334155", marginTop: "2px" }}>
                    {p.titularNome} ({p.titularCpf}) • {p.tipoDireito}
                  </div>
                  <div style={{ fontSize: "10px", color: "#64748b", marginTop: "4px" }}>
                    Certificado: {p.hashCertificado}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Trilha de Auditoria Forense */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Lock size={16} style={{ color: "#2563eb" }} /> Trilha de Auditoria Forense Imutável (SHA-256)
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px 0" }}>
              Registro de log com carimbo de tempo, IP do operador e base legal LGPD para auditoria da ANPD e judicial.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {trilhaAuditoria.map((t) => (
                <div
                  key={t.id}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: "bold",
                        background: "#e0f2fe",
                        color: "#0369a1",
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      {t.modulo} • {t.acao}
                    </span>
                    <span style={{ color: "#64748b" }}>{t.timestamp}</span>
                  </div>
                  <div style={{ color: "#1e293b", margin: "4px 0" }}>
                    <strong>Alvo:</strong> {t.entidadeAfetada}
                  </div>
                  <div style={{ color: "#64748b" }}>
                    <strong>Operador:</strong> {t.operador} • <strong>IP:</strong> {t.ipOrigem}
                  </div>
                  <div style={{ color: "#047857", fontWeight: "600", marginTop: "2px" }}>
                    <strong>Base Legal:</strong> {t.baseLegalLgpd}
                  </div>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "4px", fontFamily: "monospace" }}>
                    Hash: {t.hashSha256}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GovernancaIaConhecimentoLgpd;
