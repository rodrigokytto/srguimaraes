import { CheckCircle2, FileCheck, Key, Lock, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";
import { CentralAlertasAtivosWahaPanel } from "./CentralAlertasAtivosWahaPanel";

interface CertificadoA1 {
  temCertificadoInstalado: boolean;
  razaoSocial: string;
  cnpj: string;
  autoridadeCertificadora: string;
  dataEmissao: string;
  dataValidade: string;
  diasRestantesValidade: number;
  status: string;
  servicosHabilitados: string[];
}

interface LogAuditoria {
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

export function CofreCertificadoA1Auditoria() {
  const [aba, setAba] = useState<"cofre_a1" | "trilha_auditoria">("cofre_a1");

  // Cofre A1
  const [certificado, setCertificado] = useState<CertificadoA1 | null>(null);
  const [_senhaCertificado, _setSenhaCertificado] = useState("");
  const [testandoSefaz, setTestandoSefaz] = useState(false);
  const [resultadoTesteSefaz, setResultadoTesteSefaz] = useState<any>(null);

  // Trilha Auditoria
  const [logs, setLogs] = useState<LogAuditoria[]>([]);

  const carregarDados = useCallback(async () => {
    try {
      const [resCofre, resLogs] = await Promise.all([
        fetch("/api/erp/fiscal/cofre-a1", {
          headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
        }),
        fetch("/api/erp/gestao/auditoria-trilha", {
          headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
        }),
      ]);
      const [dCofre, dLogs] = await Promise.all([resCofre.json(), resLogs.json()]);
      if (dCofre.ok) setCertificado(dCofre.certificado);
      if (dLogs.ok) setLogs(dLogs.logs);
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
        headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoTesteSefaz(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTestandoSefaz(false);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      <BarraNavegacaoRapidaModulos360 tituloModulo="Cofre Certificado Digital A1 & Trilha ERP" />
      <CentralAlertasAtivosWahaPanel
        categoriaFoco="CERTIFICADO_A1_VENCIMENTO"
        tituloCustom="Sentinela WhatsApp (Casito/WAHA) — Vencimento do Certificado Digital A1 & SEFAZ-MT"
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
          <Key style={{ color: "#2563eb" }} />
          Cofre de Certificado Digital A1 & Trilha de Auditoria ERP
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          Armazenamento seguro criptografado AES-256 no Google Secret Manager para emissão fiscal (NF-e, NFS-e, NFC-e) e
          trilha imutável de governança corporativa.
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
          <FileCheck size={16} /> Trilha de Auditoria & Governança ERP
        </button>
      </div>

      {/* ABA 1: Cofre de Certificado A1 */}
      {aba === "cofre_a1" && certificado && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
          <div>
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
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
                      background: "#dcfce7",
                      color: "#166534",
                      padding: "2px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    Certificado Ativo no Cofre ✓
                  </span>
                  <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "6px 0 2px 0", color: "#0f172a" }}>
                    {certificado.razaoSocial}
                  </h3>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>
                    CNPJ: {certificado.cnpj} • Autoridade: {certificado.autoridadeCertificadora}
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "18px", fontWeight: "bold", color: "#16a34a" }}>
                    {certificado.diasRestantesValidade} dias
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Restantes de Validade</div>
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
                  <span style={{ color: "#64748b" }}>Emissão:</span>
                  <strong style={{ display: "block" }}>{certificado.dataEmissao}</strong>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Vencimento:</span>
                  <strong style={{ display: "block", color: "#0f172a" }}>{certificado.dataValidade}</strong>
                </div>
              </div>

              <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "16px 0 8px 0" }}>
                Módulos Habilitados para Assinatura Fiscal:
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {certificado.servicosHabilitados.map((s) => (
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

          {/* Teste de Comunicação com SEFAZ-MT */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Teste de Conexão com SEFAZ-MT & Assinatura Digital
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px 0" }}>
              Dispara requisição de status de serviço em ambiente de homologação/produção da Secretaria de Fazenda de
              Mato Grosso.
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
              {testandoSefaz ? "Testando Conexão SEFAZ..." : "Testar Assinatura Digital SEFAZ-MT"}
            </button>

            {resultadoTesteSefaz && (
              <div
                style={{
                  marginTop: "16px",
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  padding: "14px",
                  borderRadius: "8px",
                }}
              >
                <span style={{ fontSize: "11px", fontWeight: "bold", color: "#065f46" }}>
                  {resultadoTesteSefaz.comunicacaoSefazMt}
                </span>
                <div style={{ fontSize: "12px", color: "#166534", marginTop: "4px" }}>
                  Latência: {resultadoTesteSefaz.latenciaSefazMs} ms • Chave RSA-2048 ativa
                </div>
                <p style={{ fontSize: "11px", color: "#334155", margin: "6px 0 0 0" }}>
                  {resultadoTesteSefaz.assinaturaDigitalXml}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2: Trilha de Auditoria ERP */}
      {aba === "trilha_auditoria" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, color: "#0f172a" }}>
                Trilha de Auditoria de Operações e Governança
              </h3>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                Padrão de rastreabilidade imutável com hashes criptográficos SHA-256.
              </div>
            </div>
            <span
              style={{
                fontSize: "12px",
                fontWeight: "bold",
                background: "#e0f2fe",
                color: "#0369a1",
                padding: "4px 10px",
                borderRadius: "6px",
              }}
            >
              Total de Eventos: {logs.length}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {logs.map((l) => (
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
                <div style={{ color: "#94a3b8", fontFamily: "monospace", marginTop: "4px", fontSize: "10px" }}>
                  Hash de Integridade: {l.hashSha256}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default CofreCertificadoA1Auditoria;
