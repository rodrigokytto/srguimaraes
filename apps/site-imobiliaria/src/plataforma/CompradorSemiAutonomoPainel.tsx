import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import "./comprador-inteligente.css";

export interface ItemCotacaoInput {
  codigo?: string;
  termo: string;
  categoria: string;
  quantidade: number;
  unidade: string;
  precoReferenciaCentavos?: number;
  perdaTecnicaPct?: number;
  prioridade?: "baixa" | "normal" | "alta" | "critica_caminho_critico";
}

function normalizarUnidadeSuprimento(
  u: string,
): "un" | "kg" | "m" | "m2" | "m3" | "l" | "saco" | "barra" | "rolo" | "lata" {
  const s = u.toLowerCase().trim();
  if (s === "sc" || s === "saco") return "saco";
  if (s === "m3") return "m3";
  if (s === "m2") return "m2";
  if (s === "kg") return "kg";
  if (s === "barra") return "barra";
  if (s === "m") return "m";
  if (s === "l") return "l";
  if (s === "rolo") return "rolo";
  if (s === "lata") return "lata";
  return "un";
}

interface Props {
  obraIdPadrao?: string;
  obraNomePadrao?: string;
  ufDestinoPadrao?: string;
  cidadeDestinoPadrao?: string;
  itensIniciais?: ItemCotacaoInput[];
}

export default function CompradorSemiAutonomoPainel({
  obraIdPadrao = "obra-central",
  obraNomePadrao = "Residencial Guimarães & Castro",
  ufDestinoPadrao = "MT",
  cidadeDestinoPadrao = "Tangará da Serra",
  itensIniciais,
}: Props) {
  // Parâmetros de cotação
  const [obraId] = useState(obraIdPadrao);
  const [obraNome] = useState(obraNomePadrao);
  const [ufDestino, setUfDestino] = useState(ufDestinoPadrao);
  const [cidadeDestino, setCidadeDestino] = useState(cidadeDestinoPadrao);
  const [cepDestino, _setCepDestino] = useState("78300000");
  const [limiteAlcadaCentavos, setLimiteAlcadaCentavos] = useState(2500000); // R$ 25.000,00 padrão
  const [scoreMinimo, setScoreMinimo] = useState(80);
  const [criterio, setCriterio] = useState<"tco" | "prazo" | "reputacao">("tco");
  const [dataNecessidade, setDataNecessidade] = useState(() => {
    const d = new Date(Date.now() + 15 * 86400000);
    return d.toISOString().slice(0, 10);
  });

  // Lista de Itens a cotar
  const [itens, setItens] = useState<ItemCotacaoInput[]>(() =>
    itensIniciais && itensIniciais.length > 0 ? itensIniciais : [],
  );

  // Estado do processo de cotação
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<any | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Executa a mesa semi-autônoma
  async function executarMesa() {
    if (itens.length === 0) {
      setErro("Adicione os itens ou envie a BOM pela tela Importar Projeto.");
      return;
    }
    setOcupado(true);
    setErro(null);
    setMensagemSucesso(null);
    try {
      const res = await api.construtora.compras.cotacaoSemiAutonoma.mutate({
        obraId,
        obraNome,
        ufDestino,
        cidadeDestino,
        cepDestino,
        dataNecessidadeCanteiro: dataNecessidade,
        limiteAlcadaAutoAprovacaoCentavos: limiteAlcadaCentavos,
        scoreMinimoHomologado: scoreMinimo,
        priorizar: criterio,
        itens: itens.map((i) => ({
          codigo: i.codigo,
          termo: i.termo,
          categoria: i.categoria,
          quantidade: i.quantidade,
          unidade: normalizarUnidadeSuprimento(i.unidade),
          precoReferenciaCentavos: i.precoReferenciaCentavos,
          perdaTecnicaPct: i.perdaTecnicaPct,
          prioridade: i.prioridade || "normal",
        })),
      });
      setResultado(res);
      setMensagemSucesso(
        "Mesa de compras executada com sucesso! Propostas equalizadas e decisão de alçada registrada.",
      );
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  // Executa automaticamente na primeira carga
  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial única
  useEffect(() => {
    if (itens.length > 0) void executarMesa();
  }, []);

  // Adicionar item manualmente (sem dados de exemplo)
  const [novo, setNovo] = useState({ termo: "", categoria: "Suprimentos", quantidade: "", unidade: "un" });
  function adicionarItemRapido() {
    const q = Number(String(novo.quantidade).replace(",", "."));
    if (novo.termo.trim().length < 2 || !Number.isFinite(q) || q <= 0) {
      setErro("Informe descrição e quantidade do item.");
      return;
    }
    setErro(null);
    setItens((prev) => [
      ...prev,
      {
        termo: novo.termo.trim().toUpperCase(),
        categoria: novo.categoria.trim() || "Suprimentos",
        quantidade: q,
        unidade: novo.unidade,
        prioridade: "normal",
      },
    ]);
    setNovo({ termo: "", categoria: "Suprimentos", quantidade: "", unidade: "un" });
  }

  function removerItem(idx: number) {
    setItens((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Header Principal do Comprador Semi-Autônomo */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #1e293b 100%)",
          color: "white",
          borderRadius: 14,
          padding: "24px 28px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 20,
          boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)",
        }}
      >
        <div style={{ maxWidth: 640 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span
              style={{
                background: "rgba(34, 197, 94, 0.2)",
                color: "#4ade80",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Bot size={14} /> Mesa de Compras Semi-Autônoma com IA
            </span>
            <span
              style={{
                background: "rgba(59, 130, 246, 0.2)",
                color: "#60a5fa",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
              }}
            >
              Governança de Alçadas & TCO Brasil
            </span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px 0", color: "#f8fafc" }}>
            Comprador Semi-Autônomo · Cotação & Emissão de Pedidos
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>
            Equaliza simultaneamente 4 canais em âmbito nacional: <strong>Distribuidor Estadual</strong>,{" "}
            <strong>Indústria Direta</strong>, <strong>Atacadista B2B</strong> e <strong>Marketplace Homologado</strong>
            . Aplica regras fiscais de DIFAL, frete rodoviário dedicado e auto-aprovação de pedidos por alçadas de
            governança.
          </p>
        </div>

        {/* Botão de Disparo da Mesa */}
        <button
          type="button"
          disabled={ocupado || itens.length === 0}
          onClick={executarMesa}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "14px 24px",
            background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
            color: "white",
            border: "none",
            borderRadius: 10,
            fontSize: 14,
            fontWeight: 800,
            cursor: ocupado || itens.length === 0 ? "not-allowed" : "pointer",
            boxShadow: "0 6px 18px rgba(37, 99, 235, 0.4)",
            transition: "all 0.2s ease",
          }}
        >
          {ocupado ? <RefreshCw size={18} className="animar-giro" /> : <Sparkles size={18} />} Cotar e Rodar Governança
          com IA
        </button>
      </div>

      {/* Alertas */}
      {mensagemSucesso && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#166534",
            padding: "12px 16px",
            borderRadius: 8,
            fontSize: 13,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} /> {mensagemSucesso}
        </div>
      )}
      {erro && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: 8,
            fontSize: 13,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <AlertCircle size={16} /> {erro}
        </div>
      )}

      {/* Painel de Configurações de Alçadas & Destino da Obra */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          border: "1px solid var(--p-borda)",
          padding: 18,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
        }}
      >
        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            UF / Cidade Destino (Obra)
          </label>
          <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
            <input
              type="text"
              maxLength={2}
              value={ufDestino}
              onChange={(e) => setUfDestino(e.target.value.toUpperCase())}
              style={{
                width: 50,
                padding: "8px 10px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 700,
                textAlign: "center",
              }}
            />
            <input
              type="text"
              value={cidadeDestino}
              onChange={(e) => setCidadeDestino(e.target.value)}
              style={{
                flex: 1,
                padding: "8px 10px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 13,
              }}
            />
          </div>
        </div>

        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Teto de Auto-Aprovação (Alçada)
          </label>
          <select
            value={limiteAlcadaCentavos}
            onChange={(e) => setLimiteAlcadaCentavos(Number(e.target.value))}
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              marginTop: 4,
              fontWeight: 600,
            }}
          >
            <option value={500000}>R$ 5.000,00 (Alçada Pequena)</option>
            <option value={1000000}>R$ 10.000,00 (Alçada Padrão Engenharia)</option>
            <option value={2500000}>R$ 25.000,00 (Alçada Coordenador de Obras)</option>
            <option value={5000000}>R$ 50.000,00 (Alçada Gerente de Suprimentos)</option>
            <option value={10000000}>R$ 100.000,00 (Alçada Diretoria Técnica)</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Score Mínimo Fornecedor
          </label>
          <select
            value={scoreMinimo}
            onChange={(e) => setScoreMinimo(Number(e.target.value))}
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              marginTop: 4,
            }}
          >
            <option value={75}>Score ≥ 75 (Tolerância Moderada)</option>
            <option value={80}>Score ≥ 80 (Homologado Padrão Guimarães)</option>
            <option value={85}>Score ≥ 85 (Alta Rigidez Técnica)</option>
            <option value={90}>Score ≥ 90 (Exclusivo ISO 9001 / RA1000)</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Critério Principal da Mesa
          </label>
          <select
            value={criterio}
            onChange={(e) => setCriterio(e.target.value as any)}
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              marginTop: 4,
              fontWeight: 600,
            }}
          >
            <option value="tco">Menor TCO (Custo Total Entregue com Impostos)</option>
            <option value="prazo">Menor Prazo de Entrega (Urgência Canteiro)</option>
            <option value="reputacao">Maior Reputação & Score Fornecedor</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Data Necessidade Canteiro
          </label>
          <input
            type="date"
            value={dataNecessidade}
            onChange={(e) => setDataNecessidade(e.target.value)}
            style={{
              width: "100%",
              padding: "7px 10px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              marginTop: 4,
            }}
          />
        </div>
      </div>

      {/* Seção de Itens a Cotar */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          border: "1px solid var(--p-borda)",
          padding: 18,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
            Itens Submetidos à Mesa Semi-Autônoma ({itens.length})
          </h3>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <input
            className="kytto-input"
            style={{ flex: "2 1 240px" }}
            placeholder="Descrição do insumo"
            value={novo.termo}
            onChange={(e) => setNovo((n) => ({ ...n, termo: e.target.value }))}
          />
          <input
            className="kytto-input"
            style={{ width: 110 }}
            placeholder="Qtd"
            inputMode="decimal"
            value={novo.quantidade}
            onChange={(e) => setNovo((n) => ({ ...n, quantidade: e.target.value }))}
          />
          <select
            className="kytto-input"
            style={{ width: 100 }}
            value={novo.unidade}
            onChange={(e) => setNovo((n) => ({ ...n, unidade: e.target.value }))}
          >
            {["un", "kg", "m", "m2", "m3", "l", "saco", "barra", "rolo", "lata"].map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={adicionarItemRapido}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              color: "#1d4ed8",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Plus size={14} /> Adicionar
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                <th style={{ padding: "8px 12px" }}>Insumo</th>
                <th style={{ padding: "8px 12px", width: 140 }}>Categoria</th>
                <th style={{ padding: "8px 12px", width: 100, textAlign: "right" }}>Quantidade</th>
                <th style={{ padding: "8px 12px", width: 80 }}>Unid.</th>
                <th style={{ padding: "8px 12px", width: 120, textAlign: "right" }}>Preço SINAPI</th>
                <th style={{ padding: "8px 12px", width: 60, textAlign: "center" }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {itens.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: "16px 12px", color: "#64748b", textAlign: "center" }}>
                    Nenhum item na cotação. Envie a BOM pela tela "Importar Projeto & KyttoIA" ou adicione um insumo
                    acima.
                  </td>
                </tr>
              )}
              {itens.map((it, idx) => (
                <tr key={`${it.termo}-${idx}`} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "8px 12px", fontWeight: 600, color: "#0f172a" }}>{it.termo}</td>
                  <td style={{ padding: "8px 12px", fontSize: 12, color: "#64748b" }}>{it.categoria}</td>
                  <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700 }}>
                    {it.quantidade.toLocaleString("pt-BR")}
                  </td>
                  <td style={{ padding: "8px 12px", color: "#64748b" }}>{it.unidade}</td>
                  <td style={{ padding: "8px 12px", textAlign: "right", color: "#1d4ed8", fontWeight: 600 }}>
                    {it.precoReferenciaCentavos ? reais(it.precoReferenciaCentavos) : "Automático"}
                  </td>
                  <td style={{ padding: "8px 12px", textAlign: "center" }}>
                    <button
                      type="button"
                      onClick={() => removerItem(idx)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#94a3b8",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bloco de Decisão de Governança & Parecer da IA */}
      {resultado && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Card de Decisão Semi-Autônoma */}
          <div
            style={{
              background:
                resultado.decisaoSemiAutonoma.statusDecisao === "auto_aprovado_emitido" ? "#f0fdf4" : "#fffbeb",
              border: `2px solid ${resultado.decisaoSemiAutonoma.statusDecisao === "auto_aprovado_emitido" ? "#86efac" : "#fde68a"}`,
              borderRadius: 14,
              padding: 22,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {resultado.decisaoSemiAutonoma.statusDecisao === "auto_aprovado_emitido" ? (
                  <div
                    style={{
                      background: "#22c55e",
                      color: "white",
                      padding: 10,
                      borderRadius: 12,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CheckCircle2 size={28} />
                  </div>
                ) : (
                  <div
                    style={{
                      background: "#f59e0b",
                      color: "white",
                      padding: 10,
                      borderRadius: 12,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <AlertTriangle size={28} />
                  </div>
                )}
                <div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                      color:
                        resultado.decisaoSemiAutonoma.statusDecisao === "auto_aprovado_emitido" ? "#15803d" : "#b45309",
                    }}
                  >
                    Decisão da Governança de Compras
                  </span>
                  <h3
                    style={{
                      margin: "2px 0 0",
                      fontSize: 20,
                      fontWeight: 800,
                      color:
                        resultado.decisaoSemiAutonoma.statusDecisao === "auto_aprovado_emitido" ? "#14532d" : "#78350f",
                    }}
                  >
                    {resultado.decisaoSemiAutonoma.statusDecisao === "auto_aprovado_emitido"
                      ? "PEDIDO AUTO-APROVADO E EMITIDO COM SUCESSO"
                      : "RECOMENDADO PELA IA · AGUARDANDO APROVAÇÃO DO GESTOR"}
                  </h3>
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Valor Total do Lote (TCO)
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>
                  {reais(resultado.totalGeralCentavos)}
                </div>
              </div>
            </div>

            <p
              style={{
                marginTop: 14,
                marginBottom: 14,
                fontSize: 14,
                lineHeight: 1.6,
                color: resultado.decisaoSemiAutonoma.statusDecisao === "auto_aprovado_emitido" ? "#166534" : "#92400e",
              }}
            >
              {resultado.decisaoSemiAutonoma.motivoDecisao}
            </p>

            {/* Checklist de Governança */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 10,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={15} color={resultado.decisaoSemiAutonoma.dentroAlcada ? "#16a34a" : "#dc2626"} />
                <span>
                  Dentro da Alçada ({reais(limiteAlcadaCentavos)}):{" "}
                  <strong>{resultado.decisaoSemiAutonoma.dentroAlcada ? "SIM" : "NÃO"}</strong>
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2
                  size={15}
                  color={resultado.decisaoSemiAutonoma.fornecedorAptoScore ? "#16a34a" : "#dc2626"}
                />
                <span>
                  Score Fornecedor ≥ {scoreMinimo}:{" "}
                  <strong>{resultado.decisaoSemiAutonoma.fornecedorAptoScore ? "SIM" : "NÃO"}</strong>
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2
                  size={15}
                  color={resultado.decisaoSemiAutonoma.atendePrazoCanteiro ? "#16a34a" : "#dc2626"}
                />
                <span>
                  Atende Cronograma ({dataNecessidade}):{" "}
                  <strong>{resultado.decisaoSemiAutonoma.atendePrazoCanteiro ? "SIM" : "NÃO"}</strong>
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2
                  size={15}
                  color={resultado.decisaoSemiAutonoma.dentroToleranciaSinapi ? "#16a34a" : "#dc2626"}
                />
                <span>
                  Tolerância vs SINAPI (≤ 15%):{" "}
                  <strong>{resultado.decisaoSemiAutonoma.dentroToleranciaSinapi ? "SIM" : "NÃO"}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Mapa Comparativo Multi-Canal com TCO Equalizado */}
          <div
            style={{
              background: "white",
              borderRadius: 14,
              border: "1px solid var(--p-borda)",
              padding: 22,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                  Mapa Comparativo Multi-Canal Brasil (TCO Equalizado)
                </h3>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  Equalização tributária: Preço Produto + Frete Rodoviário + DIFAL Interestadual = Total Entregue na
                  Obra.
                </p>
              </div>
              <span
                style={{
                  background: "#eff6ff",
                  color: "#1d4ed8",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Economia Estimada: {reais(resultado.economiaTotalVsPiorCentavos)} vs pior cotação
              </span>
            </div>

            {resultado.itens.map((item: any, idxItem: number) => (
              <div
                key={`${item.termo}-${idxItem}`}
                style={{
                  background: "#f8fafc",
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  padding: 16,
                  marginBottom: 16,
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}
                >
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>
                      Item {idxItem + 1} de {resultado.itens.length} · {item.categoria}
                    </span>
                    <h4 style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>{item.termo}</h4>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: 12, color: "#64748b" }}>Referencial SINAPI ({ufDestino}): </span>
                    <strong style={{ color: "#1d4ed8" }}>
                      {reais(item.precoReferenciaSinapiCentavos)} / {item.unidade}
                    </strong>
                  </div>
                </div>

                {/* Grade de Propostas dos 4 Canais */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: 12,
                  }}
                >
                  {item.todasOpcoes.map((op: any, idxOp: number) => {
                    const ehVencedor = idxOp === 0;
                    return (
                      <div
                        key={`${op.nomeFornecedor}-${idxOp}`}
                        style={{
                          background: ehVencedor ? "#f0fdf4" : "white",
                          border: `1px solid ${ehVencedor ? "#86efac" : "#cbd5e1"}`,
                          borderRadius: 10,
                          padding: 14,
                          position: "relative",
                        }}
                      >
                        {ehVencedor && (
                          <span
                            style={{
                              position: "absolute",
                              top: -10,
                              right: 12,
                              background: "#16a34a",
                              color: "white",
                              fontSize: 10,
                              fontWeight: 800,
                              padding: "2px 8px",
                              borderRadius: 999,
                            }}
                          >
                            ELEITO COM MENOR TCO
                          </span>
                        )}
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                          {op.canal.replace("_", " ")}
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", margin: "2px 0 6px" }}>
                          {op.nomeFornecedor}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 10 }}>
                          {op.cidadeUfOrigem} · {op.tipoLogistica}
                        </div>

                        {/* Composição do Custo */}
                        <div
                          style={{
                            fontSize: 12,
                            display: "flex",
                            flexDirection: "column",
                            gap: 3,
                            borderTop: "1px solid #f1f5f9",
                            paddingTop: 8,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "#64748b" }}>Preço Produto:</span>
                            <span>{reais(op.precoUnitarioCentavos)}</span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "#64748b" }}>Frete Unitário:</span>
                            <span>
                              {op.freteUnitarioCentavos > 0 ? reais(op.freteUnitarioCentavos) : "Frete Grátis"}
                            </span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "#64748b" }}>DIFAL Interestadual:</span>
                            <span>{op.difalUnitarioCentavos > 0 ? reais(op.difalUnitarioCentavos) : "R$ 0,00"}</span>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontWeight: 800,
                              fontSize: 14,
                              color: ehVencedor ? "#15803d" : "#0f172a",
                              borderTop: "1px dashed #cbd5e1",
                              paddingTop: 6,
                              marginTop: 4,
                            }}
                          >
                            <span>TCO Unitário:</span>
                            <span>{reais(op.tcoUnitarioCentavos)}</span>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: 12,
                              fontWeight: 700,
                              color: "#334155",
                            }}
                          >
                            <span>
                              Total Lote ({item.quantidade} {item.unidade}):
                            </span>
                            <span>{reais(op.totalLoteCentavos)}</span>
                          </div>
                        </div>

                        {/* Prazo e Score */}
                        <div
                          style={{
                            marginTop: 10,
                            paddingTop: 8,
                            borderTop: "1px solid #f1f5f9",
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 11,
                            color: "#64748b",
                          }}
                        >
                          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <Clock size={12} /> Prazo: <strong>{op.prazoDias} dias úteis</strong>
                          </span>
                          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <ShieldCheck size={12} color="#16a34a" /> Score:{" "}
                            <strong>{op.scoreFornecedor.scoreGlobal}/100</strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Parecer Técnico Estruturado da IA */}
          <div
            style={{
              background: "white",
              borderRadius: 14,
              border: "1px solid var(--p-borda)",
              padding: 22,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <div
                style={{
                  background: "#eff6ff",
                  color: "#2563eb",
                  padding: 8,
                  borderRadius: 8,
                }}
              >
                <Bot size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Parecer Técnico & Diretrizes do Comprador Inteligente
              </h3>
            </div>

            <div
              style={{
                fontSize: 13,
                lineHeight: 1.7,
                color: "#334155",
                whiteSpace: "pre-line",
                background: "#f8fafc",
                padding: 18,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
              }}
            >
              {resultado.parecerTecnicoIa}
            </div>

            {/* Recomendações de Governança */}
            <div style={{ marginTop: 16 }}>
              <h4 style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 700, color: "#1e293b" }}>
                Recomendações de Governança para o Engenheiro Residente:
              </h4>
              <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: "#475569", lineHeight: 1.6 }}>
                {resultado.recomendacoesGovernanca.map((rec: string, rIdx: number) => (
                  <li key={rIdx}>{rec}</li>
                ))}
              </ul>
            </div>

            {/* Pedido de Compra Oficial Emitido */}
            {resultado.pedidoCriado && (
              <div
                style={{
                  marginTop: 20,
                  padding: 16,
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 10,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#15803d", textTransform: "uppercase" }}>
                    Registro Oficial no ERP
                  </span>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#14532d" }}>
                    Pedido de Compra #{resultado.pedidoCriado.id.slice(0, 8).toUpperCase()} ·{" "}
                    {resultado.pedidoCriado.status.toUpperCase()}
                  </div>
                  <div style={{ fontSize: 12, color: "#166534" }}>
                    Rastreamento: {resultado.pedidoCriado.rastreamentoLogistico?.codigoRastreio} ·{" "}
                    {resultado.pedidoCriado.rastreamentoLogistico?.previsaoEntregaFormatada}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      const txt = JSON.stringify(resultado.pedidoCriado, null, 2);
                      const blob = new Blob([txt], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `pedido-${resultado.pedidoCriado.id.slice(0, 8)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 14px",
                      background: "white",
                      border: "1px solid #86efac",
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#15803d",
                      cursor: "pointer",
                    }}
                  >
                    <Download size={14} /> Baixar Pedido JSON
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
