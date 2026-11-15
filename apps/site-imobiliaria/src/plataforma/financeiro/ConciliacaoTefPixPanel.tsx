import { Cpu, CreditCard, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFinanceiro } from "./apiFinanceiro";
import type { TerminalTef, TransacaoTef } from "./types";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

export default function ConciliacaoTefPixPanel({ toast }: Props) {
  const [transacoes, setTransacoes] = useState<TransacaoTef[]>([]);
  const [terminais, setTerminais] = useState<TerminalTef[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [filtroAdquirente, setFiltroAdquirente] = useState<string>("todas");

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [txs, terms] = await Promise.all([apiFinanceiro.listarTransacoesTef(), apiFinanceiro.listarTerminaisTef()]);
      setTransacoes(txs);
      setTerminais(terms);
    } catch {
      toast?.("Erro ao carregar ecossistema TEF & Adquirentes", true);
    } finally {
      setCarregando(false);
    }
  }, [toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const fMoeda = (val?: number | null) =>
    (Number(val) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const totalBruto = transacoes.reduce((acc, t) => acc + (t.valorBruto || 0), 0);
  const totalMdr = transacoes.reduce((acc, t) => acc + (t.valorMdr || 0), 0);
  const totalLiquido = transacoes.reduce((acc, t) => acc + (t.valorLiquido || 0), 0);
  const mdrMedioPct = totalBruto > 0 ? (totalMdr / totalBruto) * 100 : 0;

  const transacoesFiltradas = transacoes.filter((t) =>
    filtroAdquirente === "todas" ? true : t.adquirente.toLowerCase() === filtroAdquirente.toLowerCase(),
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* HEADER EXECUTIVO TEF */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)",
          color: "#ffffff",
          padding: "22px 26px",
          borderRadius: 14,
          boxShadow: "0 4px 16px rgba(30, 58, 138, 0.2)",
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
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <CreditCard size={24} />
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Conciliação TEF, MDR & Adquirentes</h2>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 13, opacity: 0.9 }}>
              Conferência automatizada de taxas MDR das maquininhas (Stone, InfinitePay, PagBank e Cielo) e repasses na
              conta corrente.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <span
              style={{
                background: "rgba(255,255,255,0.18)",
                padding: "6px 14px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <ShieldCheck size={14} /> Conciliação Ativa
            </span>
          </div>
        </div>

        {/* 4 Cards de Resumo */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 14,
            marginTop: 20,
          }}
        >
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Faturamento Bruto TEF</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{fMoeda(totalBruto)}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Taxas MDR Retidas</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#fca5a5" }}>- {fMoeda(totalMdr)}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Líquido Esperado no Banco</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#86efac" }}>{fMoeda(totalLiquido)}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>MDR Médio Contratual</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{mdrMedioPct.toFixed(2)}%</div>
          </div>
        </div>
      </div>

      {/* Terminais Cadastrados */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "18px 22px" }}>
        <h3
          style={{
            margin: "0 0 14px",
            fontSize: 15,
            fontWeight: 700,
            color: "#1e293b",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Cpu size={18} color="#059669" /> Terminais TEF & PinPads Homologados
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
          {terminais.map((term) => (
            <div
              key={term.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: "14px 16px",
                background: "#f8fafc",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>{term.nome}</span>
                <span
                  style={{
                    fontSize: 11,
                    padding: "2px 8px",
                    borderRadius: 12,
                    background: term.ativo ? "#dcfce7" : "#fee2e2",
                    color: term.ativo ? "#15803d" : "#991b1b",
                    fontWeight: 700,
                  }}
                >
                  {term.ativo ? "Online" : "Inativo"}
                </span>
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Modelo: {term.modelo} | Serial: {term.serialNumber || "—"}
              </div>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                Adquirente: <strong>{term.adquirente}</strong> · Conexão: {term.ipPorta || "Local"}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabela de Transações TEF */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            background: "#f8fafc",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Transações Capturadas no TEF</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              Auditoria de NSU, taxa cobrada vs. contrato e previsão de crédito em conta.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "#64748b" }}>Adquirente:</span>
            <select
              value={filtroAdquirente}
              onChange={(e) => setFiltroAdquirente(e.target.value)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                background: "#ffffff",
                outline: "none",
              }}
            >
              <option value="todas">Todas as Adquirentes</option>
              <option value="stone">Stone</option>
              <option value="infinitepay">InfinitePay</option>
              <option value="pagbank">PagBank</option>
              <option value="cielo">Cielo</option>
            </select>
          </div>
        </div>

        {carregando ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Carregando transações...</div>
        ) : transacoesFiltradas.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Nenhuma transação encontrada.</div>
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
                  <th style={{ padding: "12px 16px" }}>Data / Hora</th>
                  <th style={{ padding: "12px 16px" }}>Adquirente</th>
                  <th style={{ padding: "12px 16px" }}>Modalidade</th>
                  <th style={{ padding: "12px 16px" }}>NSU / Auth</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Bruto PDV</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Taxa MDR</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Líquido</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Previsão</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {transacoesFiltradas.map((t) => (
                  <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px", whiteSpace: "nowrap", color: "#334155" }}>{t.dataHora}</td>
                    <td
                      style={{ padding: "12px 16px", fontWeight: 700, color: "#1e293b", textTransform: "capitalize" }}
                    >
                      {t.adquirente}
                    </td>
                    <td style={{ padding: "12px 16px", color: "#475569" }}>
                      {t.bandeira} - {t.modalidade.replace("_", " ")} {t.parcelas > 1 ? `(${t.parcelas}x)` : ""}
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: 12, color: "#64748b" }}>
                      {t.nsu} / {t.autorizacao}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                      {fMoeda(t.valorBruto)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#dc2626" }}>
                      - {fMoeda(t.valorMdr)} ({t.taxaMdrPct.toFixed(2)}%)
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700, color: "#059669" }}>
                      {fMoeda(t.valorLiquido)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "center", fontSize: 12, color: "#475569" }}>
                      {t.previsaoRepasse}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "center" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 700,
                          background: t.status === "liquidada" ? "#dcfce7" : "#e0e7ff",
                          color: t.status === "liquidada" ? "#15803d" : "#3730a3",
                        }}
                      >
                        {t.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
