import { HardHat, Save, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import type { ServicoTecnicoObra } from "./tiposObrasSinapi";

interface Props {
  aberto: boolean;
  servico: ServicoTecnicoObra | null;
  etapasDisponiveis: string[];
  onFechar: () => void;
  onSalvar: (servicoAtualizado: ServicoTecnicoObra) => void;
}

export default function ModalEdicaoServicoTecnico({ aberto, servico, etapasDisponiveis, onFechar, onSalvar }: Props) {
  const [form, setForm] = useState<ServicoTecnicoObra | null>(servico);

  useEffect(() => {
    setForm(servico);
  }, [servico]);

  if (!aberto || !servico || !form) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const custoTot = Math.round(form.quantidade * form.custoUnitario * 100) / 100;
    const custoReal = Math.round((custoTot * form.realizadoPct) / 100);
    const atualizado: ServicoTecnicoObra = {
      ...form,
      custoTotal: custoTot,
      custoRealizado: custoReal,
      status: form.realizadoPct >= 100 ? "concluido" : form.realizadoPct > 0 ? "em_andamento" : "pendente",
    };
    onSalvar(atualizado);
    onFechar();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10001,
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          maxWidth: 680,
          width: "100%",
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)",
          overflow: "hidden",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            background: "#1e293b",
            color: "#ffffff",
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <HardHat size={20} color="#f59e0b" />
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Editar Serviço Analítico SINAPI</h3>
              <span style={{ fontSize: 11, color: "#94a3b8" }}>
                Código {form.codigoSinapi} • EAP {form.itemEap}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
        >
          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Descrição do Serviço
            </label>
            <input
              type="text"
              required
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Macro-Etapa Vinculada
              </label>
              <select
                value={form.etapaNome}
                onChange={(e) => setForm({ ...form, etapaNome: e.target.value })}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              >
                {etapasDisponiveis.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Código SINAPI / Referência
              </label>
              <input
                type="text"
                value={form.codigoSinapi}
                onChange={(e) => setForm({ ...form, codigoSinapi: e.target.value })}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Quantidade
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.quantidade}
                onChange={(e) => setForm({ ...form, quantidade: parseFloat(e.target.value) || 0 })}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Unidade
              </label>
              <input
                type="text"
                value={form.unidade}
                onChange={(e) => setForm({ ...form, unidade: e.target.value })}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Custo Unit. (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.custoUnitario}
                onChange={(e) => setForm({ ...form, custoUnitario: parseFloat(e.target.value) || 0 })}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Total (R$)
              </label>
              <div
                style={{
                  padding: "8px 10px",
                  borderRadius: 6,
                  background: "#f1f5f9",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#0f172a",
                }}
              >
                R${" "}
                {(form.quantidade * form.custoUnitario).toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Duração IA (dias úteis)
              </label>
              <input
                type="number"
                min="1"
                value={form.duracaoDias}
                onChange={(e) => setForm({ ...form, duracaoDias: parseInt(e.target.value, 10) || 1 })}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Realizado (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.realizadoPct}
                onChange={(e) =>
                  setForm({ ...form, realizadoPct: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)) })
                }
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Caminho Crítico (CPM)
              </label>
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={form.caminhoCritico}
                    onChange={(e) => setForm({ ...form, caminhoCritico: e.target.checked })}
                  />
                  <span>Pertence ao Caminho Crítico</span>
                </label>
              </div>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Equipe Recomendada (TCPO / SINAPI)
            </label>
            <input
              type="text"
              value={form.equipePadrao}
              onChange={(e) => setForm({ ...form, equipePadrao: e.target.value })}
              style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 18px",
                borderRadius: 6,
                border: "none",
                background: "#d97706",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <Save size={14} /> Salvar Serviço
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
