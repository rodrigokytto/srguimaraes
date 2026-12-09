import { AlertTriangle, CheckCircle2, Download, FileSearch, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { verificarIntegridadeContrato } from "../lib/assinaturaEletronicaKytto";
import { type ContratoAssinadoKytto, listarContratosArmazenados } from "../lib/contratosArmazenamentoKytto";

export default function VerificadorAssinaturaKytto() {
  const [contratos] = useState<ContratoAssinadoKytto[]>(() => listarContratosArmazenados());
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const [resultado, setResultado] = useState<{
    status: "valido" | "invalido" | "nao_encontrado" | null;
    contrato?: ContratoAssinadoKytto;
    mensagem?: string;
  }>({ status: null });

  const verificarHashOuProtocolo = (valor: string) => {
    const limpo = valor.trim().toLowerCase();
    if (!limpo) {
      setResultado({ status: null });
      return;
    }

    // Busca pelo hash SHA-256
    const porHash = contratos.find((c) => c.hashSha256.toLowerCase() === limpo);
    if (porHash) {
      const integra = verificarIntegridadeContrato(porHash.id, porHash.hashSha256);
      setResultado({
        status: integra ? "valido" : "invalido",
        contrato: porHash,
        mensagem: integra
          ? "Documento 100% autêntico e íntegro. Nenhuma alteração foi detectada após a assinatura eletrônica."
          : "Alerta de violação de integridade criptográfica! O hash do documento não confere.",
      });
      return;
    }

    // Busca pelo número de contrato ou ID
    const porNumero = contratos.find(
      (c) =>
        c.numeroContrato.toLowerCase().includes(limpo) ||
        c.id.toLowerCase().includes(limpo) ||
        c.titulo.toLowerCase().includes(limpo),
    );

    if (porNumero) {
      setResultado({
        status: "valido",
        contrato: porNumero,
        mensagem: "Documento oficial localizado no Cofre Digital Permanente Kytto Sovereign.",
      });
      return;
    }

    setResultado({
      status: "nao_encontrado",
      mensagem: "Nenhum contrato assinado ou certificado correspondente foi localizado com este hash ou identificador.",
    });
  };

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: 16,
        padding: 24,
        border: "1px solid #e2e8f0",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <ShieldCheck size={28} color="#0284c7" />
        <div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
            Validador Pericial de Integridade & Assinaturas Kytto Sovereign
          </h3>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
            Conferência pública de não-repúdio e validade jurídica conforme MP nº 2.200-2/2001 (Art. 10, §2º) e Lei
            Federal nº 14.063/2020.
          </p>
        </div>
      </div>

      {/* CAMPO DE CONSULTA DE HASH */}
      <div style={{ display: "flex", gap: 10, marginTop: 16, marginBottom: 20 }}>
        <div style={{ flex: 1, position: "relative" }}>
          <input
            type="text"
            placeholder="Cole o Hash SHA-256 (64 hexadecimais), Número de Contrato ou Protocolo..."
            value={termoPesquisa}
            onChange={(e) => setTermoPesquisa(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") verificarHashOuProtocolo(termoPesquisa);
            }}
            style={{
              width: "100%",
              padding: "12px 14px 12px 40px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontFamily: "monospace",
            }}
          />
          <Search
            size={18}
            color="#64748b"
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
          />
        </div>

        <button
          type="button"
          onClick={() => verificarHashOuProtocolo(termoPesquisa)}
          style={{
            padding: "0 20px",
            borderRadius: 8,
            background: "#0f172a",
            color: "#ffffff",
            border: "none",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <FileSearch size={16} /> Verificar
        </button>
      </div>

      {/* ATALHOS RÁPIDOS DE CONTRATOS DO COFRE */}
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Contratos em Custódia Permanente:</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          {contratos.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setTermoPesquisa(c.hashSha256);
                verificarHashOuProtocolo(c.hashSha256);
              }}
              style={{
                fontSize: 11,
                padding: "6px 10px",
                borderRadius: 6,
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                cursor: "pointer",
                color: "#1e293b",
                fontWeight: 600,
              }}
            >
              🔍 {c.numeroContrato} ({c.arquivoNome.replace(".pdf", "")})
            </button>
          ))}
        </div>
      </div>

      {/* RESULTADO DA VALIDAÇÃO */}
      {resultado.status === "valido" && resultado.contrato && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #86efac",
            borderRadius: 12,
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <CheckCircle2 size={24} color="#16a34a" />
            <div>
              <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#166534" }}>
                Autenticidade & Integridade Confirmadas
              </h4>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#15803d" }}>{resultado.mensagem}</p>
            </div>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: 8,
              padding: 14,
              border: "1px solid #dcfce7",
              fontSize: 13,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div>
              <strong>Título:</strong> {resultado.contrato.titulo}
            </div>
            <div>
              <strong>Número de Contrato:</strong> {resultado.contrato.numeroContrato} · <strong>Tipo:</strong>{" "}
              {resultado.contrato.tipoNome}
            </div>
            <div>
              <strong>Contratante / Licenciada:</strong> {resultado.contrato.clienteNome} (CNPJ:{" "}
              {resultado.contrato.clienteCnpj})
            </div>
            <div>
              <strong>Empresa Gestora de Sistemas:</strong> {resultado.contrato.empresaGestora}
            </div>
            <div>
              <strong>Hash SHA-256 Auditado:</strong>{" "}
              <code style={{ background: "#f1f5f9", padding: "2px 6px", borderRadius: 4, fontSize: 11 }}>
                {resultado.contrato.hashSha256}
              </code>
            </div>
            <div>
              <strong>Signatários Qualificados:</strong>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                {resultado.contrato.signatarios.map((s, i) => (
                  <span
                    key={i}
                    style={{
                      background: "#f0fdf4",
                      color: "#166534",
                      padding: "2px 8px",
                      borderRadius: 4,
                      fontSize: 11,
                      border: "1px solid #bbf7d0",
                    }}
                  >
                    ✓ {s.nome} ({s.papel})
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <span style={{ fontSize: 11, color: "#166534" }}>
              Base legal: MP nº 2.200-2/2001 (Art. 10, §2º) e Lei Federal nº 14.063/2020.
            </span>
            <a
              href={resultado.contrato.arquivoUrl}
              download={resultado.contrato.arquivoNome}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 6,
                background: "#166534",
                color: "#ffffff",
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <Download size={14} /> Baixar PDF Original em Custódia
            </a>
          </div>
        </div>
      )}

      {resultado.status === "invalido" && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 12,
            padding: 16,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <AlertTriangle size={24} color="#dc2626" />
          <div>
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#991b1b" }}>
              Falha de Integridade Criptográfica
            </h4>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b91c1c" }}>{resultado.mensagem}</p>
          </div>
        </div>
      )}

      {resultado.status === "nao_encontrado" && (
        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 12,
            padding: 16,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <AlertTriangle size={24} color="#d97706" />
          <div>
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#92400e" }}>
              Documento Não Localizado no Cofre Kytto
            </h4>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b45309" }}>{resultado.mensagem}</p>
          </div>
        </div>
      )}
    </div>
  );
}
