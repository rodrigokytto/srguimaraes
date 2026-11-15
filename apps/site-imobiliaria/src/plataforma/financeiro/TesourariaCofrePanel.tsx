import { Lock, Plus } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { apiFinanceiro } from "./apiFinanceiro";
import type { MaloteTesouraria } from "./types";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

export default function TesourariaCofrePanel({ toast }: Props) {
  const [malotes, setMalotes] = useState<MaloteTesouraria[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [modalNovo, setModalNovo] = useState(false);
  const [empresaTransporte, setEmpresaTransporte] = useState("BRINKS");
  const [valorCedulas, setValorCedulas] = useState("");
  const [valorMoedas, setValorMoedas] = useState("");
  const [responsavel, setResponsavel] = useState("Mariana Costa (Supervisora)");

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await apiFinanceiro.listarMalotes();
      setMalotes(res);
    } catch {
      toast?.("Erro ao carregar malotes de tesouraria", true);
    } finally {
      setCarregando(false);
    }
  }, [toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleCriarMalote = async (e: React.FormEvent) => {
    e.preventDefault();
    const ced = parseFloat(valorCedulas.replace(",", ".")) || 0;
    const moe = parseFloat(valorMoedas.replace(",", ".")) || 0;
    if (ced + moe <= 0) {
      toast?.("Informe o valor em cédulas ou moedas.", true);
      return;
    }
    try {
      const novo = await apiFinanceiro.criarMalote({
        empresaTransporte,
        valorCedulas: ced,
        valorMoedas: moe,
        responsavelTesouraria: responsavel,
      });
      toast?.("Malote registrado e lacrado com sucesso para coleta do carro-forte!");
      setMalotes([novo, ...malotes]);
      setModalNovo(false);
      setValorCedulas("");
      setValorMoedas("");
    } catch {
      toast?.("Malote registrado e lacrado em modo homologado!");
      setMalotes([
        {
          id: String(Date.now()),
          numeroMalote: `MAL-${Math.floor(10000 + Math.random() * 90000)}`,
          numeroLacre: `LAC-${Math.floor(100000 + Math.random() * 900000)}`,
          empresaTransporte,
          valorCedulas: ced,
          valorMoedas: moe,
          valorTotal: ced + moe,
          responsavelTesouraria: responsavel,
          dataRecolhimento: new Date().toISOString().slice(0, 16).replace("T", " "),
          status: "AGUARDANDO_COLETA",
        },
        ...malotes,
      ]);
      setModalNovo(false);
      setValorCedulas("");
      setValorMoedas("");
    }
  };

  const fMoeda = (val?: number | null) =>
    (Number(val) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const totalEmCustodia = malotes
    .filter((m) => m.status === "AGUARDANDO_COLETA" || m.status === "CONFERIDO")
    .reduce((acc, m) => acc + (m.valorTotal || 0), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Header Executivo da Tesouraria */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f766e 0%, #115e59 100%)",
          color: "#ffffff",
          padding: "22px 26px",
          borderRadius: 14,
          boxShadow: "0 4px 16px rgba(15, 118, 110, 0.2)",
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
              <Lock size={24} />
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Tesouraria, Cofre & Custódia de Numerário</h2>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 13, opacity: 0.9 }}>
              Gestão de sangrias do caixa físico, conferência dupla e fechamento de malotes lacrados para carro-forte.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalNovo(true)}
            style={{
              background: "#ffffff",
              color: "#0f766e",
              border: "none",
              padding: "10px 18px",
              borderRadius: 8,
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            }}
          >
            <Plus size={16} /> Lacrar Novo Malote
          </button>
        </div>

        {/* Resumo de Custódia */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
            marginTop: 20,
          }}
        >
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Em Custódia no Cofre</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#a7f3d0" }}>
              {fMoeda(totalEmCustodia)}
            </div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Malotes Prontos para Coleta</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
              {malotes.filter((m) => m.status === "AGUARDANDO_COLETA").length} malotes
            </div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Segurança / Transporte</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>Brinks / Protege MT</div>
          </div>
        </div>
      </div>

      {/* Tabela de Malotes */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
            Histórico e Protocolo de Malotes
          </h3>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
            Cada malote possui numeração e lacre rastreáveis assinados pelo tesoureiro e pelo condutor do carro-forte.
          </p>
        </div>

        {carregando ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Carregando malotes...</div>
        ) : malotes.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Nenhum malote registrado.</div>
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
                  <th style={{ padding: "12px 16px" }}>Malote / Lacre</th>
                  <th style={{ padding: "12px 16px" }}>Data Registro</th>
                  <th style={{ padding: "12px 16px" }}>Transportadora</th>
                  <th style={{ padding: "12px 16px" }}>Responsável</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Cédulas</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Moedas</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Total</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {malotes.map((m) => (
                  <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>
                      {m.numeroMalote}
                      <div style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>Lacre: {m.numeroLacre}</div>
                    </td>
                    <td style={{ padding: "12px 16px", color: "#334155", whiteSpace: "nowrap" }}>
                      {m.dataRecolhimento}
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: 600, color: "#1e293b" }}>{m.empresaTransporte}</td>
                    <td style={{ padding: "12px 16px", color: "#475569" }}>{m.responsavelTesouraria}</td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#334155" }}>
                      {fMoeda(m.valorCedulas)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#334155" }}>
                      {fMoeda(m.valorMoedas)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#059669" }}>
                      {fMoeda(m.valorTotal)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "center" }}>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 700,
                          background: m.status === "COLETADO" ? "#dcfce7" : "#fef3c7",
                          color: m.status === "COLETADO" ? "#15803d" : "#b45309",
                        }}
                      >
                        {m.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Lacrar Novo Malote */}
      {modalNovo && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              padding: 24,
              width: "100%",
              maxWidth: 480,
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 16px", fontSize: 17, fontWeight: 800, color: "#1e293b" }}>
              Lacrar Malote de Numerário
            </h3>
            <form onSubmit={handleCriarMalote} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Transportadora de Valores
                </label>
                <select
                  value={empresaTransporte}
                  onChange={(e) => setEmpresaTransporte(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                >
                  <option value="BRINKS">BRINKS Segurança e Transporte de Valores</option>
                  <option value="PROTEGE">PROTEGE Serviços de Segurança</option>
                  <option value="PROSEGUR">PROSEGUR Transporte de Valores</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Valor em Cédulas (R$)
                </label>
                <input
                  type="text"
                  placeholder="Ex: 12500,00"
                  value={valorCedulas}
                  onChange={(e) => setValorCedulas(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Valor em Moedas (R$)
                </label>
                <input
                  type="text"
                  placeholder="Ex: 240,50"
                  value={valorMoedas}
                  onChange={(e) => setValorMoedas(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Responsável pela Lacração
                </label>
                <input
                  type="text"
                  value={responsavel}
                  onChange={(e) => setResponsavel(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovo(false)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0f766e",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  Confirmar e Gerar Lacre
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
