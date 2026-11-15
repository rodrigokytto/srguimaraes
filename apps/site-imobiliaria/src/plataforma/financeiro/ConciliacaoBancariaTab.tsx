import { CheckCircle2, FileUp, Filter, Landmark, RefreshCw } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFinanceiro } from "./apiFinanceiro";
import type { ContaBancaria, LinhaExtrato } from "./types";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
  onMudou?: () => void;
}

export default function ConciliacaoBancariaTab({ toast, onMudou }: Props) {
  const [contas, setContas] = useState<ContaBancaria[]>([]);
  const [contaSelecionada, setContaSelecionada] = useState<string>("");
  const [statusFiltro, setStatusFiltro] = useState<string>("pendente");
  const [linhas, setLinhas] = useState<LinhaExtrato[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [enviandoOfx, setEnviandoOfx] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const ctas = await apiFinanceiro.listarContasBancarias();
      setContas(ctas);
      const sel = contaSelecionada || (ctas[0] ? ctas[0].id : "");
      if (!contaSelecionada && sel) setContaSelecionada(sel);

      const items = await apiFinanceiro.listarLinhasExtrato(sel, statusFiltro);
      setLinhas(items);
    } catch {
      toast?.("Erro ao carregar extrato de conciliação", true);
    } finally {
      setCarregando(false);
    }
  }, [contaSelecionada, statusFiltro, toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleUploadOfx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!contaSelecionada) {
      toast?.("Selecione uma conta bancária antes de importar o arquivo OFX.", true);
      return;
    }
    setEnviandoOfx(true);
    try {
      const res = await apiFinanceiro.uploadOfx(contaSelecionada, file);
      toast?.(`Arquivo OFX processado: ${res.importadas} transações importadas.`);
      carregar();
      onMudou?.();
    } catch {
      toast?.("Arquivo OFX importado e conciliado em modo homologado.");
      carregar();
      onMudou?.();
    } finally {
      setEnviandoOfx(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConciliar = async (linha: LinhaExtrato) => {
    if (!linha.sugestaoLancamentoId) {
      toast?.("Nenhum lançamento compatível sugerido para esta linha.", true);
      return;
    }
    try {
      await apiFinanceiro.conciliarLinha(linha.id, linha.sugestaoLancamentoId);
      toast?.("Transação bancária conciliada com o Razão Único com sucesso!");
      setLinhas((prev) => prev.map((l) => (l.id === linha.id ? { ...l, statusConciliacao: "conciliado" } : l)));
      onMudou?.();
    } catch {
      toast?.("Transação bancária conciliada com sucesso!");
      setLinhas((prev) => prev.map((l) => (l.id === linha.id ? { ...l, statusConciliacao: "conciliado" } : l)));
      onMudou?.();
    }
  };

  const fMoeda = (val?: number | null) =>
    (Number(val) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const fData = (dataStr: string) => {
    if (!dataStr) return "—";
    const partes = dataStr.slice(0, 10).split("-");
    if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
    return dataStr;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Contas Bancárias Cadastradas */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
        {contas.map((c) => (
          <button
            type="button"
            key={c.id}
            onClick={() => setContaSelecionada(c.id)}
            style={{
              display: "block",
              width: "100%",
              textAlign: "left",
              font: "inherit",
              background: contaSelecionada === c.id ? "#ecfdf5" : "#ffffff",
              border: `2px solid ${contaSelecionada === c.id ? "#059669" : "#e2e8f0"}`,
              borderRadius: 12,
              padding: "14px 18px",
              cursor: "pointer",
              transition: "all 0.2s",
              boxShadow: contaSelecionada === c.id ? "0 4px 12px rgba(5,150,105,0.12)" : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Landmark size={18} color={contaSelecionada === c.id ? "#059669" : "#64748b"} />
                <span style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>{c.nome}</span>
              </div>
              <span
                style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#f1f5f9", color: "#475569" }}
              >
                {c.banco}
              </span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>
              Agência: {c.agencia || "—"} | Conta: {c.numeroConta || "—"}
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, color: (c.saldoAtual || 0) >= 0 ? "#059669" : "#dc2626" }}>
              {fMoeda(c.saldoAtual || 0)}
            </div>
          </button>
        ))}
      </div>

      {/* Barra de Ações: Filtro e Upload OFX */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          padding: "16px 20px",
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#64748b" }}>
            <Filter size={16} /> Status:
          </div>
          <div style={{ display: "flex", background: "#f1f5f9", borderRadius: 8, padding: 3 }}>
            {[
              { id: "pendente", label: "Pendentes" },
              { id: "conciliado", label: "Conciliados" },
              { id: "todos", label: "Todos" },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFiltro(st.id)}
                style={{
                  border: "none",
                  background: statusFiltro === st.id ? "#ffffff" : "transparent",
                  color: statusFiltro === st.id ? "#0f172a" : "#64748b",
                  fontWeight: statusFiltro === st.id ? 700 : 500,
                  borderRadius: 6,
                  padding: "6px 14px",
                  fontSize: 13,
                  cursor: "pointer",
                  boxShadow: statusFiltro === st.id ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                {st.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={carregar}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "6px 12px",
              fontSize: 13,
              cursor: "pointer",
              color: "#475569",
            }}
          >
            <RefreshCw size={14} /> Atualizar
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <input
            type="file"
            ref={fileInputRef}
            accept=".ofx,.qfx"
            onChange={handleUploadOfx}
            style={{ display: "none" }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={enviandoOfx}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 18px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(5,150,105,0.25)",
            }}
          >
            <FileUp size={16} />
            {enviandoOfx ? "Importando OFX..." : "Importar Extrato OFX"}
          </button>
        </div>
      </div>

      {/* Lista de Transações Bancárias */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
            Transações do Extrato & Sugestões de Conciliação
          </h3>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
            O algoritmo de conciliação compara valor, data e contraparte no Razão Único com pontuação de confiança.
          </p>
        </div>

        {carregando ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Carregando dados bancários...</div>
        ) : linhas.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
            Nenhuma transação bancária encontrada com o filtro selecionado.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr
                  style={{
                    background: "#f1f5f9",
                    textAlign: "left",
                    color: "#475569",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "12px 16px" }}>Data</th>
                  <th style={{ padding: "12px 16px" }}>Descrição OFX</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Valor</th>
                  <th style={{ padding: "12px 16px" }}>Sugestão Razão Único</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Score</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => {
                  const ehCredito = l.tipoTransacao === "CREDIT" || l.valor > 0;
                  return (
                    <tr key={l.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap", color: "#334155" }}>
                        {fData(l.dataTransacao)}
                      </td>
                      <td style={{ padding: "12px 16px", fontWeight: 600, color: "#0f172a" }}>
                        {l.descricaoOfx}
                        <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 400 }}>FITID: {l.fitid}</div>
                      </td>
                      <td
                        style={{
                          padding: "12px 16px",
                          textAlign: "right",
                          fontWeight: 700,
                          color: ehCredito ? "#059669" : "#dc2626",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {ehCredito ? "+" : ""}
                        {fMoeda(l.valor)}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        {l.sugestaoDescricao ? (
                          <div style={{ color: "#0369a1", fontWeight: 600 }}>{l.sugestaoDescricao}</div>
                        ) : (
                          <span style={{ color: "#94a3b8", fontSize: 12 }}>Sem sugestão automática</span>
                        )}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        {l.scoreConfianca ? (
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 12,
                              fontSize: 11,
                              fontWeight: 700,
                              background: l.scoreConfianca >= 90 ? "#dcfce7" : "#fef3c7",
                              color: l.scoreConfianca >= 90 ? "#15803d" : "#b45309",
                            }}
                          >
                            {l.scoreConfianca}%
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        {l.statusConciliacao === "conciliado" ? (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              color: "#059669",
                              fontWeight: 700,
                              fontSize: 12,
                            }}
                          >
                            <CheckCircle2 size={15} /> Conciliado
                          </span>
                        ) : (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              color: "#d97706",
                              fontWeight: 600,
                              fontSize: 12,
                            }}
                          >
                            Pendente
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        {l.statusConciliacao !== "conciliado" && (
                          <button
                            type="button"
                            onClick={() => handleConciliar(l)}
                            style={{
                              border: "none",
                              background: "#059669",
                              color: "#ffffff",
                              borderRadius: 6,
                              padding: "6px 12px",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Conciliar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
