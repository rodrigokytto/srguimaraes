import { FileText, Scale, Search, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

interface ImovelSemelhante {
  codigo: string;
  titulo: string;
  bairro: string;
  valor: number;
  quartos: number;
  suites: number;
  vagas: number;
  descricaoCompleta: string;
  scoreSimilaridadePct: number;
  justificativaSemantica: string;
}

interface GuardrailCheck {
  regra: string;
  status: string;
  mensagem: string;
}

function cabecalhosAutenticados(): Record<string, string> {
  const token = lerTokenPainel();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function BuscaSemelhancaEmbeddings() {
  const [aba, setAba] = useState<"busca_embeddings" | "guardrails_contratos">("busca_embeddings");

  // Busca Embeddings
  const [termoBusca, setTermoBusca] = useState("Casa aconchegante com piscina aquecida para família grande e cachorro");
  const [modoFallbackAtivo, setModoFallbackAtivo] = useState(true);
  const [imoveis, setImoveis] = useState<ImovelSemelhante[]>([]);
  const [carregandoBusca, setCarregandoBusca] = useState(false);
  const [mensagemBusca, setMensagemBusca] = useState("");

  // Guardrails Contratos
  const [tipoContrato, setTipoContrato] = useState("Compra e Venda");
  const [estadoCivil, setEstadoCivil] = useState("Casado(a)");
  const [temOutorgaConjugal, setTemOutorgaConjugal] = useState(true);
  const [valorImovel, setValorImovel] = useState(850000);
  const [multaRescisoriaPct, setMultaRescisoriaPct] = useState(10);
  const [resultadoGuardrails, setResultadoGuardrails] = useState<GuardrailCheck[]>([]);
  const [aptoAssinatura, setAptoAssinatura] = useState<boolean | null>(null);
  const [minutaAuditada, setMinutaAuditada] = useState("");

  const executarBusca = useCallback(async (termo: string, fallback: boolean) => {
    setCarregandoBusca(true);
    setMensagemBusca("");
    try {
      const res = await fetch("/api/imoveis/busca-semelhanca-embeddings", {
        method: "POST",
        headers: cabecalhosAutenticados(),
        body: JSON.stringify({
          termoOuFiltro: termo,
          filtroZerouResultados: fallback,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setImoveis(data.imoveis);
        setMensagemBusca(data.mensagem);
      } else {
        setImoveis([]);
        setMensagemBusca(data.mensagem || "Índice vetorial pgvector ainda não populado (HTTP 501).");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregandoBusca(false);
    }
  }, []);

  useEffect(() => {
    executarBusca(termoBusca, modoFallbackAtivo);
  }, [executarBusca, termoBusca, modoFallbackAtivo]);

  const auditarGuardrails = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/contratos/minutas/auditar-guardrails", {
        method: "POST",
        headers: cabecalhosAutenticados(),
        body: JSON.stringify({
          tipoContrato,
          estadoCivil,
          valorImovel,
          temOutorgaConjugal,
          multaRescisoriaPct,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setAptoAssinatura(data.aptoParaAssinatura);
        setResultadoGuardrails(data.guardrails);
        setMinutaAuditada(data.minutaTexto || "");
      }
    } catch (err) {
      console.error(err);
    }
  };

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
          <Sparkles style={{ color: "#2563eb" }} />
          Busca por Semelhança (Embeddings) & Guardrails Contratuais com IA
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          Recuperação vetorial automática quando filtros tradicionais retornam pouco, e motor de conformidade contratual
          com travas jurídicas.
        </p>
      </div>

      {/* Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAba("busca_embeddings")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "busca_embeddings" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "busca_embeddings" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Search size={16} /> Busca Semântica por Embeddings
        </button>
        <button
          type="button"
          onClick={() => setAba("guardrails_contratos")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "guardrails_contratos" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "guardrails_contratos" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Scale size={16} /> Minutas com IA e Guardrails Legais
        </button>
      </div>

      {/* ABA 1: Busca Semântica por Embeddings */}
      {aba === "busca_embeddings" && (
        <div>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              padding: "20px",
              borderRadius: "10px",
              marginBottom: "20px",
            }}
          >
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <input
                type="text"
                value={termoBusca}
                onChange={(e) => setTermoBusca(e.target.value)}
                placeholder="Descreva o imóvel dos seus sonhos com suas próprias palavras..."
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                }}
              />
              <button
                type="button"
                onClick={() => executarBusca(termoBusca, modoFallbackAtivo)}
                disabled={carregandoBusca}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  fontWeight: "bold",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Search size={16} /> {carregandoBusca ? "Calculando Vetores..." : "Buscar por Embeddings"}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginTop: "12px",
                fontSize: "12px",
                color: "#475569",
              }}
            >
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={modoFallbackAtivo}
                  onChange={(e) => setModoFallbackAtivo(e.target.checked)}
                />
                <strong>Simular Fallback de Filtro Vazio:</strong> Disparar IA vetorial quando os filtros estritos não
                encontram resultados exatos.
              </label>
            </div>
          </div>

          {mensagemBusca && (
            <div
              style={{
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                color: "#1e40af",
                padding: "12px 16px",
                borderRadius: "8px",
                marginBottom: "20px",
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Sparkles size={18} />
              <span>{mensagemBusca}</span>
            </div>
          )}

          {/* Grid de Imóveis Compatíveis com Similaridade Cosseno */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: "16px" }}>
            {imoveis.map((im) => (
              <div
                key={im.codigo}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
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
                    {im.codigo} • {im.bairro}
                  </span>
                  <div
                    style={{
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      color: "#065f46",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      fontSize: "11px",
                      fontWeight: "bold",
                    }}
                  >
                    ★ {im.scoreSimilaridadePct}% Compatível
                  </div>
                </div>

                <h3 style={{ fontSize: "15px", fontWeight: "bold", color: "#0f172a", margin: "4px 0" }}>{im.titulo}</h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0" }}>{im.descricaoCompleta}</p>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                    marginBottom: "12px",
                  }}
                >
                  <strong style={{ color: "#2563eb" }}>Por que este imóvel foi recomendado?</strong>
                  <p style={{ margin: "2px 0 0 0", color: "#334155" }}>{im.justificativaSemantica}</p>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderTop: "1px solid #f1f5f9",
                    paddingTop: "10px",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>Valor de Avaliação:</span>
                    <div style={{ fontSize: "16px", fontWeight: "bold", color: "#166534" }}>
                      R$ {im.valor.toLocaleString("pt-BR")},00
                    </div>
                  </div>
                  <div style={{ fontSize: "11px", color: "#475569", fontWeight: 600 }}>
                    {im.quartos} quartos • {im.suites} suíte(s) • {im.vagas} vaga(s)
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 2: Guardrails de Contratos Imobiliários com IA */}
      {aba === "guardrails_contratos" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1.1fr", gap: "20px" }}>
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "16px", color: "#0f172a" }}>
              Auditor de Guardrails Contratuais com IA
            </h3>

            <form onSubmit={auditarGuardrails} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>Tipo de Minuta:</label>
                <select
                  value={tipoContrato}
                  onChange={(e) => setTipoContrato(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                >
                  <option value="Compra e Venda">Promessa de Compra e Venda de Imóvel</option>
                  <option value="Locacao Residencial">Contrato de Locação Residencial (Lei 8.245/91)</option>
                  <option value="Cessao Direitos">Cessão de Direitos e Posse Imobiliária</option>
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                    Estado Civil do Vendedor:
                  </label>
                  <select
                    value={estadoCivil}
                    onChange={(e) => setEstadoCivil(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  >
                    <option value="Casado(a)">Casado(a) - Comunhão Parcial/Universal</option>
                    <option value="Solteiro(a)">Solteiro(a) / Divorciado(a)</option>
                    <option value="Uniao Estavel">União Estável Reconhecida</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                    Valor do Imóvel (R$):
                  </label>
                  <input
                    type="number"
                    value={valorImovel}
                    onChange={(e) => setValorImovel(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
              </div>

              <div>
                <label
                  style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}
                >
                  <input
                    type="checkbox"
                    checked={temOutorgaConjugal}
                    onChange={(e) => setTemOutorgaConjugal(e.target.checked)}
                  />
                  <span>
                    <strong>Outorga Conjugal Inclusa:</strong> O cônjuge assina como anuente (Art. 1.647 do Código
                    Civil).
                  </span>
                </label>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                  Multa Rescisória Contratual (%):
                </label>
                <input
                  type="number"
                  value={multaRescisoriaPct}
                  onChange={(e) => setMultaRescisoriaPct(Number(e.target.value))}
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
                Auditar com Guardrails de IA Forense
              </button>
            </form>
          </div>

          {/* Resultado dos Guardrails e Minuta Gerada */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Status das Travas Legais (Guardrails) & Minuta Auditada
            </h3>

            {resultadoGuardrails.length > 0 ? (
              <div>
                <div
                  style={{
                    padding: "10px",
                    borderRadius: "6px",
                    marginBottom: "14px",
                    background: aptoAssinatura ? "#ecfdf5" : "#fef2f2",
                    border: aptoAssinatura ? "1px solid #a7f3d0" : "1px solid #fecaca",
                    color: aptoAssinatura ? "#065f46" : "#991b1b",
                    fontWeight: "bold",
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {aptoAssinatura ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
                  <span>
                    {aptoAssinatura
                      ? "MINUTA APROVADA PARA ASSINATURA ELETRÔNICA"
                      : "BLOQUEIO DE GUARDRAIL: PENDÊNCIAS JURÍDICAS"}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {resultadoGuardrails.map((g) => (
                    <div
                      key={g.regra}
                      style={{
                        background: "#f8fafc",
                        padding: "10px",
                        borderRadius: "6px",
                        border: "1px solid #e2e8f0",
                        fontSize: "11px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                        <span>{g.regra}</span>
                        <span style={{ color: g.status === "Aprovado" ? "#166534" : "#dc2626" }}>{g.status}</span>
                      </div>
                      <p style={{ margin: "4px 0 0 0", color: "#475569" }}>{g.mensagem}</p>
                    </div>
                  ))}
                </div>

                {minutaAuditada && (
                  <div
                    style={{
                      marginTop: "14px",
                      background: "#0f172a",
                      color: "#e2e8f0",
                      padding: "12px",
                      borderRadius: "8px",
                      fontSize: "11px",
                      fontFamily: "monospace",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        color: "#38bdf8",
                        fontWeight: "bold",
                        marginBottom: "6px",
                      }}
                    >
                      <FileText size={14} /> Prévia da Minuta Auditada:
                    </div>
                    {minutaAuditada}
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: "12px", color: "#64748b" }}>
                Preencha os dados e clique em "Auditar" para verificar a conformidade com o Código Civil e Provimentos
                do CNJ.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default BuscaSemelhancaEmbeddings;
