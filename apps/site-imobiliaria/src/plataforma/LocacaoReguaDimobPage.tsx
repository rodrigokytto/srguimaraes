import { CalendarClock, CheckCircle2, DollarSign, Download, Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

interface ContratoRegua {
  id: string;
  contratoCodigo: string;
  imovelCodigo: string;
  locatarioNome: string;
  locatarioCpf: string;
  locatarioTelefone: string;
  locadorNome: string;
  locadorCpf: string;
  locadorChavePix: string;
  valorAluguel: number;
  taxaAdmPct: number;
  valorTaxaAdm: number;
  valorRepasseLiquido: number;
  diaVencimento: number;
  diasAtrasoOuAntecedencia: number;
  estagioRegua: string;
  statusCobranca: string;
  statusRepasseProprietario: string;
  comprovanteRepassePixNsu?: string;
}

export function LocacaoReguaDimobPage() {
  const [contratos, setContratos] = useState<ContratoRegua[]>([]);
  const [_carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState("");
  const [processandoAcao, setProcessandoAcao] = useState(false);

  const carregarContratos = useCallback(async () => {
    try {
      const res = await fetch("/api/locacao/regua-dimob/contratos", {
        headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
      });
      const data = await res.json();
      if (data.ok && data.contratos) {
        setContratos(data.contratos);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarContratos();
  }, [carregarContratos]);

  const dispararAcaoRegua = async (contratoId: string, acao: string) => {
    setProcessandoAcao(true);
    try {
      const res = await fetch("/api/locacao/regua-dimob/disparar-acao", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ contratoId, acao }),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem(data.mensagem);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProcessandoAcao(false);
    }
  };

  const repassarProprietario = async (contratoId: string) => {
    setProcessandoAcao(true);
    try {
      const res = await fetch("/api/locacao/regua-dimob/repassar-proprietario", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ contratoId }),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem(data.mensagem);
        setContratos((prev) => prev.map((c) => (c.id === contratoId ? data.contrato : c)));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProcessandoAcao(false);
    }
  };

  // Planilha de conferência da DIMOB (CSV) com o login no cabeçalho, não na URL.
  const baixarDimobTxt = async () => {
    const res = await fetch("/api/locacao/regua-dimob/dimob-txt", {
      headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    });
    if (!res.ok) {
      const dados = await res.json().catch(() => ({}));
      setMensagem((dados as { erro?: string }).erro ?? "Não foi possível gerar a planilha da DIMOB.");
      return;
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `DIMOB_conferencia_${new Date().getFullYear() - 1}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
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
            <CalendarClock style={{ color: "#2563eb" }} />
            Administração de Locação (Régua D-5 a D+30 e conferência da DIMOB)
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Contratos reais da carteira de Tangará da Serra, cobrança automatizada via WhatsApp e exportação oficial
            para a Receita Federal.
          </p>
        </div>
        <button
          type="button"
          onClick={baixarDimobTxt}
          style={{
            background: "#047857",
            color: "#ffffff",
            padding: "10px 16px",
            borderRadius: "8px",
            border: "none",
            fontWeight: "600",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <Download size={16} /> Planilha de conferência da DIMOB (.CSV)
        </button>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagem}</span>
        </div>
      )}

      {/* Régua Visual Explicativa */}
      <div
        style={{
          background: "#f8fafc",
          padding: "16px",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
          marginBottom: "24px",
        }}
      >
        <h3 style={{ fontSize: "14px", fontWeight: "600", color: "#334155", margin: "0 0 12px 0" }}>
          Fluxo da Régua Automatizada de Cobrança e Repasse
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(6, 1fr)",
            gap: "8px",
            fontSize: "11px",
            textAlign: "center",
          }}
        >
          <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: "8px", borderRadius: "6px" }}>
            <div style={{ fontWeight: "bold", color: "#1d4ed8" }}>D-5 Preventivo</div>
            <div style={{ color: "#64748b", marginTop: "2px" }}>Aviso WhatsApp com Pix copia-e-cola</div>
          </div>
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "8px", borderRadius: "6px" }}>
            <div style={{ fontWeight: "bold", color: "#15803d" }}>D-0 Vencimento</div>
            <div style={{ color: "#64748b", marginTop: "2px" }}>Boleto Febraban + QR Code</div>
          </div>
          <div style={{ background: "#fefce8", border: "1px solid #fef08a", padding: "8px", borderRadius: "6px" }}>
            <div style={{ fontWeight: "bold", color: "#a16207" }}>D+2 Lembrete</div>
            <div style={{ color: "#64748b", marginTop: "2px" }}>Tolerância amigável</div>
          </div>
          <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", padding: "8px", borderRadius: "6px" }}>
            <div style={{ fontWeight: "bold", color: "#c2410c" }}>D+5 Mora</div>
            <div style={{ color: "#64748b", marginTop: "2px" }}>Multa 2% + 1% juros pro-rata</div>
          </div>
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "8px", borderRadius: "6px" }}>
            <div style={{ fontWeight: "bold", color: "#b91c1c" }}>D+15 Notificação</div>
            <div style={{ color: "#64748b", marginTop: "2px" }}>Aviso extrajudicial cobrança</div>
          </div>
          <div style={{ background: "#faf5ff", border: "1px solid #e9d5ff", padding: "8px", borderRadius: "6px" }}>
            <div style={{ fontWeight: "bold", color: "#7e22ce" }}>D+30 CredPago</div>
            <div style={{ color: "#64748b", marginTop: "2px" }}>Acionamento de garantia / sinistro</div>
          </div>
        </div>
      </div>

      {/* Tabela de Contratos na Régua */}
      <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "16px", color: "#1e293b" }}>
          Contratos de Locação Ativos na Carteira
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {contratos.map((c) => (
            <div
              key={c.id}
              style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px", background: "#f8fafc" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "10px",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "bold",
                        background: "#e0f2fe",
                        color: "#0369a1",
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      {c.contratoCodigo}
                    </span>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>Imóvel: {c.imovelCodigo}</span>
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a", marginTop: "4px" }}>
                    Locatário: {c.locatarioNome} ({c.locatarioCpf})
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>
                    Proprietário: {c.locadorNome} • Vencimento: todo dia {c.diaVencimento}
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "16px", fontWeight: "bold", color: "#0f172a" }}>
                    R$ {c.valorAluguel.toLocaleString("pt-BR")},00
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "bold",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      background: c.estagioRegua.includes("Aviso")
                        ? "#eff6ff"
                        : c.estagioRegua.includes("Multa")
                          ? "#fef2f2"
                          : "#f0fdf4",
                      color: c.estagioRegua.includes("Aviso")
                        ? "#1d4ed8"
                        : c.estagioRegua.includes("Multa")
                          ? "#b91c1c"
                          : "#15803d",
                    }}
                  >
                    {c.estagioRegua}
                  </span>
                </div>
              </div>

              {/* Informações Financeiras e Repasse */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "8px",
                  background: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                  marginBottom: "12px",
                }}
              >
                <div>
                  Taxa Adm Casa Nova ({c.taxaAdmPct}%): <strong>R$ {c.valorTaxaAdm.toLocaleString("pt-BR")},00</strong>
                </div>
                <div>
                  Repasse Líquido ao Dono:{" "}
                  <strong style={{ color: "#16a34a" }}>R$ {c.valorRepasseLiquido.toLocaleString("pt-BR")},00</strong>
                </div>
                <div>
                  Status Repasse:{" "}
                  <strong style={{ color: c.statusRepasseProprietario === "repassado_pix" ? "#16a34a" : "#ea580c" }}>
                    {c.statusRepasseProprietario === "repassado_pix" ? "Repassado via Pix ✓" : "Pendente de Repasse"}
                  </strong>
                </div>
              </div>

              {/* Botões de Ação na Régua */}
              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => dispararAcaoRegua(c.id, "Aviso WhatsApp Vencimento")}
                  disabled={processandoAcao}
                  style={{
                    padding: "6px 12px",
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    border: "1px solid #bfdbfe",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    cursor: "pointer",
                  }}
                >
                  <Send size={13} /> Enviar Aviso no WhatsApp
                </button>

                {c.statusRepasseProprietario !== "repassado_pix" && (
                  <button
                    type="button"
                    onClick={() => repassarProprietario(c.id)}
                    disabled={processandoAcao}
                    style={{
                      padding: "6px 12px",
                      background: "#16a34a",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "600",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      cursor: "pointer",
                    }}
                  >
                    <DollarSign size={13} /> Repassar Pix ao Proprietário
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export default LocacaoReguaDimobPage;
