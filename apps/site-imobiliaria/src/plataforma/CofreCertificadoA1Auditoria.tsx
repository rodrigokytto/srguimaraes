import { Bell, CheckCircle2, FileCheck, Key, Lock, PlusCircle, RefreshCw } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import CertificadoIcp from "./CertificadoIcp";

interface CertificadoA1 {
  temCertificadoInstalado: boolean;
  razaoSocial: string | null;
  cnpj: string | null;
  autoridadeCertificadora: string | null;
  dataEmissao: string | null;
  dataValidade: string | null;
  diasRestantesValidade: number | null;
  status: string;
  servicosHabilitados?: string[];
}

interface AlertaCertificadoRegistrado {
  id: string;
  titulo: string;
  resumo: string;
  severidade: string;
  statusEntrega: string;
  detalheEntrega: string;
  criadoEm: string;
}

interface LogAuditoria {
  id: string;
  timestamp: string;
  operador: string;
  ipOrigem: string;
  modulo: "IA_CEREBRO" | "CRM_LEADS" | "VISTORIAS" | "CONTRATOS" | "FISCAL" | "LGPD";
  acao: string;
  entidadeAfetada: string;
  baseLegalLgpd: string;
  hashSha256: string;
}

const SERVICOS_FISCAIS_PADRAO = [
  "Assinatura PAdES ICP-Brasil em Contratos e Laudos (/plataforma/documentos)",
  "Emissão NF-e / NFC-e Modelo 55 e 65 (Webservice SEFAZ-MT)",
  "Emissão NFS-e Padrão ABRASF (Prefeitura de Tangará da Serra/MT)",
  "Monitoramento Automático de Vencimento via Alertas da Equipe (WAHA/SMTP)",
];

function cabecalhosAutenticados(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function CofreCertificadoA1Auditoria() {
  const [aba, setAba] = useState<"cofre_a1" | "trilha_auditoria">("cofre_a1");

  // Cofre A1
  const [certificado, setCertificado] = useState<CertificadoA1 | null>(null);
  const [regraAlerta, setRegraAlerta] = useState<{ ativo: boolean; diasAntecedencia: number } | null>(null);
  const [alertasCertificado, setAlertasCertificado] = useState<AlertaCertificadoRegistrado[]>([]);
  const [testandoSefaz, setTestandoSefaz] = useState(false);
  const [resultadoTesteSefaz, setResultadoTesteSefaz] = useState<any>(null);

  // Trilha Auditoria
  const [logs, setLogs] = useState<LogAuditoria[]>([]);
  const [filtroModulo, setFiltroModulo] = useState<string>("TODOS");
  const [novoModulo, setNovoModulo] = useState<LogAuditoria["modulo"]>("FISCAL");
  const [novaAcao, setNovaAcao] = useState("VERIFICACAO_INTEGRIDADE_COFRE_A1");
  const [novaEntidade, setNovaEntidade] = useState("Cofre ICP-Brasil A1 / SEFAZ-MT");
  const [novaBaseLegal, setNovaBaseLegal] = useState(
    "Art. 7º, II da Lei 13.709/2018 - Cumprimento de obrigação legal ou regulatória",
  );
  const [registrandoLog, setRegistrandoLog] = useState(false);

  const carregarDados = useCallback(async () => {
    try {
      const headers = cabecalhosAutenticados();
      const [resCofre, resLogs] = await Promise.all([
        fetch("/api/erp/fiscal/cofre-a1", { headers }),
        fetch("/api/erp/gestao/auditoria-trilha", { headers }),
      ]);
      const [dCofre, dLogs] = await Promise.all([resCofre.json(), resLogs.json()]);
      if (dCofre.ok) {
        setCertificado(dCofre.certificado);
        if (dCofre.regraAlertaEquipe) setRegraAlerta(dCofre.regraAlertaEquipe);
        if (Array.isArray(dCofre.alertasCertificado)) setAlertasCertificado(dCofre.alertasCertificado);
      }
      if (dLogs.ok && Array.isArray(dLogs.logs)) setLogs(dLogs.logs);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const testarComunicacaoSefaz = async () => {
    setTestandoSefaz(true);
    setResultadoTesteSefaz(null);
    try {
      const res = await fetch("/api/erp/fiscal/cofre-a1/testar", {
        method: "POST",
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      setResultadoTesteSefaz({ ...data, httpStatus: res.status });
      await carregarDados();
    } catch (err) {
      console.error(err);
    } finally {
      setTestandoSefaz(false);
    }
  };

  const registrarEventoAuditoria = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistrandoLog(true);
    try {
      const res = await fetch("/api/erp/gestao/auditoria-trilha/registrar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          modulo: novoModulo,
          acao: novaAcao,
          entidadeAfetada: novaEntidade,
          baseLegalLgpd: novaBaseLegal,
        }),
      });
      const data = await res.json();
      if (data.ok && data.logRegistrado) {
        setLogs((prev) => [data.logRegistrado, ...prev]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRegistrandoLog(false);
    }
  };

  const servicos = certificado?.servicosHabilitados?.length ? certificado.servicosHabilitados : SERVICOS_FISCAIS_PADRAO;

  const logsFiltrados = filtroModulo === "TODOS" ? logs : logs.filter((l) => l.modulo === filtroModulo);

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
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
          <Key style={{ color: "#2563eb" }} />
          Cofre de Certificado Digital A1 & Trilha de Auditoria ERP
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          Armazenamento seguro criptografado AES-256-GCM para assinatura ICP-Brasil, emissão fiscal (NF-e, NFS-e,
          NFC-e), monitoramento de vencimento nos alertas da equipe e trilha imutável de governança corporativa.
        </p>
      </div>

      {/* Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAba("cofre_a1")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "cofre_a1" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "cofre_a1" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Lock size={16} /> Cofre de Certificado A1 (.PFX / .P12)
        </button>
        <button
          type="button"
          onClick={() => setAba("trilha_auditoria")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "trilha_auditoria" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "trilha_auditoria" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <FileCheck size={16} /> Trilha de Auditoria & Governança ERP ({logs.length})
        </button>
      </div>

      {/* ABA 1: Cofre de Certificado A1 */}
      {aba === "cofre_a1" && certificado && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
            <div>
              <div
                style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "16px",
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: "bold",
                        background: certificado.temCertificadoInstalado ? "#dcfce7" : "#fef3c7",
                        color: certificado.temCertificadoInstalado ? "#166534" : "#92400e",
                        padding: "2px 8px",
                        borderRadius: "4px",
                      }}
                    >
                      {certificado.temCertificadoInstalado
                        ? `Certificado Ativo no Cofre (${certificado.status.toUpperCase()}) ✓`
                        : "Nenhum Certificado A1 Instalado no Cofre"}
                    </span>
                    <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "6px 0 2px 0", color: "#0f172a" }}>
                      {certificado.razaoSocial || "Certificado A1 pendente de envio no cofre fiscal"}
                    </h3>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      CNPJ: {certificado.cnpj || "Não informado"} • Autoridade:{" "}
                      {certificado.autoridadeCertificadora || "ICP-Brasil"}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        fontSize: "18px",
                        fontWeight: "bold",
                        color:
                          certificado.diasRestantesValidade === null
                            ? "#64748b"
                            : certificado.diasRestantesValidade < 0
                              ? "#dc2626"
                              : certificado.diasRestantesValidade <= 30
                                ? "#d97706"
                                : "#16a34a",
                      }}
                    >
                      {certificado.diasRestantesValidade !== null ? `${certificado.diasRestantesValidade} dias` : "—"}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Validade Real no Cofre</div>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "10px",
                    background: "#f8fafc",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                >
                  <div>
                    <span style={{ color: "#64748b" }}>Início de Validade:</span>
                    <strong style={{ display: "block", color: "#0f172a" }}>
                      {certificado.dataEmissao
                        ? new Date(certificado.dataEmissao).toLocaleDateString("pt-BR")
                        : "Não registrado"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Vencimento Real:</span>
                    <strong style={{ display: "block", color: "#0f172a" }}>
                      {certificado.dataValidade
                        ? new Date(certificado.dataValidade).toLocaleDateString("pt-BR")
                        : "Não registrado"}
                    </strong>
                  </div>
                </div>

                {/* Status da Regra de Alertas da Equipe */}
                {regraAlerta && (
                  <div
                    style={{
                      marginTop: "14px",
                      background: "#eff6ff",
                      border: "1px solid #bfdbfe",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      fontSize: "12px",
                      color: "#1e3a8a",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <Bell size={14} />
                      <strong>Alerta à equipe (WAHA/SMTP):</strong>{" "}
                      {regraAlerta.ativo
                        ? `Ativo (avisa com ${regraAlerta.diasAntecedencia} dias de antecedência)`
                        : "Desativado nas regras"}
                    </span>
                    <a
                      href="/plataforma/integracoes"
                      style={{ color: "#2563eb", fontWeight: "bold", textDecoration: "none", fontSize: "11px" }}
                    >
                      Configurar em Integrações →
                    </a>
                  </div>
                )}

                <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "16px 0 8px 0" }}>
                  Módulos Habilitados pelo Cofre Fiscal:
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {servicos.map((s) => (
                    <div
                      key={s}
                      style={{
                        background: "#f1f5f9",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        color: "#1e293b",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <CheckCircle2 size={14} style={{ color: "#16a34a" }} /> {s}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Teste de Comunicação com SEFAZ-MT e Alertas Disparados */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
              <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
                Verificação do Cofre Fiscal & Avaliação de Alertas da Equipe
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px 0" }}>
                Lê a validade real do certificado A1 armazenado no cofre (`certificado_icp`) e avalia o disparo de
                alertas operacionais para os destinatários cadastrados da equipe.
              </p>

              <button
                type="button"
                onClick={testarComunicacaoSefaz}
                disabled={testandoSefaz}
                style={{
                  width: "100%",
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "12px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <RefreshCw size={16} />{" "}
                {testandoSefaz
                  ? "Validando Cofre A1 e Alertas..."
                  : "Validar Validade Real do Certificado A1 & Alertas"}
              </button>

              {resultadoTesteSefaz && (
                <div
                  style={{
                    marginTop: "16px",
                    background: resultadoTesteSefaz.utilizavel ? "#ecfdf5" : "#fffbeb",
                    border: resultadoTesteSefaz.utilizavel ? "1px solid #a7f3d0" : "1px solid #fde68a",
                    padding: "14px",
                    borderRadius: "8px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: resultadoTesteSefaz.utilizavel ? "#065f46" : "#92400e",
                    }}
                  >
                    {resultadoTesteSefaz.comunicacaoSefazMt}
                  </span>
                  <p style={{ fontSize: "11px", color: "#334155", margin: "6px 0 0 0" }}>
                    Situação apurada no cofre: <strong>{resultadoTesteSefaz.situacaoCertificado}</strong>
                    {resultadoTesteSefaz.diasParaVencer !== null
                      ? ` (${resultadoTesteSefaz.diasParaVencer} dia(s) para vencer)`
                      : " (Envie um arquivo .pfx/.p12 abaixo para habilitar a assinatura ICP-Brasil)."}
                  </p>
                </div>
              )}

              {alertasCertificado.length > 0 && (
                <div style={{ marginTop: "16px" }}>
                  <h4 style={{ fontSize: "12px", fontWeight: "bold", color: "#0f172a", margin: "0 0 8px 0" }}>
                    Últimos Alertas de Certificado A1 Registrados para a Equipe:
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {alertasCertificado.slice(0, 3).map((al) => (
                      <div
                        key={al.id}
                        style={{
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          borderRadius: "6px",
                          padding: "8px 10px",
                          fontSize: "11px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                          <span>{al.titulo}</span>
                          <span style={{ color: al.statusEntrega === "entregue" ? "#166534" : "#b45309" }}>
                            {al.statusEntrega.toUpperCase()}
                          </span>
                        </div>
                        <div style={{ color: "#475569", marginTop: "2px" }}>{al.resumo}</div>
                        <div style={{ color: "#64748b", fontSize: "10px", marginTop: "2px" }}>{al.detalheEntrega}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Componente Oficial de Envio/Substituição/Remoção do Certificado ICP-Brasil A1 */}
          <CertificadoIcp podeAdministrar={true} />
        </div>
      )}

      {/* ABA 2: Trilha de Auditoria ERP */}
      {aba === "trilha_auditoria" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "20px" }}>
          {/* Formulário de Registro na Trilha de Auditoria */}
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
              <PlusCircle size={16} style={{ color: "#2563eb" }} /> Registrar Evento Auditado (SHA-256)
            </h3>
            <form onSubmit={registrarEventoAuditoria} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Módulo Corporativo:
                </label>
                <select
                  value={novoModulo}
                  onChange={(e) => setNovoModulo(e.target.value as LogAuditoria["modulo"])}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                >
                  <option value="FISCAL">FISCAL (Cofre A1 / NF-e / NFS-e)</option>
                  <option value="CONTRATOS">CONTRATOS (Minutas & Assinaturas)</option>
                  <option value="LGPD">LGPD (Direitos do Titular & DPO)</option>
                  <option value="IA_CEREBRO">IA_CEREBRO (Inferência & Homônimos)</option>
                  <option value="CRM_LEADS">CRM_LEADS (Funil & Portais)</option>
                  <option value="VISTORIAS">VISTORIAS (Laudos & Imagens)</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Código da Ação Auditada:
                </label>
                <input
                  type="text"
                  required
                  value={novaAcao}
                  onChange={(e) => setNovaAcao(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Entidade / Documento Alvo:
                </label>
                <input
                  type="text"
                  required
                  value={novaEntidade}
                  onChange={(e) => setNovaEntidade(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Base Legal LGPD / Normativa:
                </label>
                <input
                  type="text"
                  required
                  value={novaBaseLegal}
                  onChange={(e) => setNovaBaseLegal(e.target.value)}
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
                disabled={registrandoLog}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                  marginTop: "4px",
                }}
              >
                {registrandoLog ? "Assinando Hash SHA-256..." : "Gravar Evento na Trilha Imutável"}
              </button>
            </form>
          </div>

          {/* Lista e Filtro de Eventos da Trilha */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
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
                <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, color: "#0f172a" }}>
                  Trilha de Auditoria de Operações e Governança
                </h3>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  Padrão de rastreabilidade imutável com hashes criptográficos SHA-256.
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <select
                  value={filtroModulo}
                  onChange={(e) => setFiltroModulo(e.target.value)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                >
                  <option value="TODOS">Todos os Módulos ({logs.length})</option>
                  <option value="FISCAL">FISCAL</option>
                  <option value="CONTRATOS">CONTRATOS</option>
                  <option value="LGPD">LGPD</option>
                  <option value="IA_CEREBRO">IA_CEREBRO</option>
                  <option value="CRM_LEADS">CRM_LEADS</option>
                  <option value="VISTORIAS">VISTORIAS</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {logsFiltrados.map((l) => (
                <div
                  key={l.id}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        fontWeight: "bold",
                        background: "#dbeafe",
                        color: "#1e40af",
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      {l.modulo} • {l.acao}
                    </span>
                    <span style={{ color: "#64748b" }}>{l.timestamp}</span>
                  </div>
                  <div style={{ color: "#0f172a", fontWeight: "600", margin: "6px 0 2px 0" }}>
                    Alvo: {l.entidadeAfetada}
                  </div>
                  <div style={{ color: "#475569" }}>
                    Operador: {l.operador} • IP: {l.ipOrigem}
                  </div>
                  <div style={{ color: "#047857", fontWeight: "600", marginTop: "2px" }}>
                    Base Legal: {l.baseLegalLgpd}
                  </div>
                  <div style={{ color: "#94a3b8", fontFamily: "monospace", marginTop: "4px", fontSize: "10px" }}>
                    Hash de Integridade: {l.hashSha256}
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

export default CofreCertificadoA1Auditoria;
