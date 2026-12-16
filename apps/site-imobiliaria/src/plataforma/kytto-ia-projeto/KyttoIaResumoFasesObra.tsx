import { Layers } from "lucide-react";
import { formatarMoedaCentavos } from "../../lib/formatadores";
import type { ResumoFaseObra } from "./tiposKyttoIaPerguntas";

interface Props {
  fases: ResumoFaseObra[];
  totalObraCentavos: number;
  totalMateriaisCentavos: number;
  totalServicosCentavos: number;
  totalFretesCentavos: number;
  onSelecionarFaseFiltro?: (etapaChave: string) => void;
  faseFiltroAtiva?: string;
}

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaResumoFasesObra({
  fases,
  totalObraCentavos,
  totalMateriaisCentavos,
  totalServicosCentavos,
  totalFretesCentavos,
  onSelecionarFaseFiltro,
  faseFiltroAtiva,
}: Props) {
  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: 12,
        border: "1px solid #E2E8F0",
        padding: "20px 22px",
        boxShadow: "0 2px 10px rgba(15, 32, 54, 0.05)",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* Cabeçalho do Cálculo por Fase */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          borderBottom: "1px solid #F1F5F9",
          paddingBottom: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              background: "linear-gradient(135deg, #0F2036 0%, #166534 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              boxShadow: "0 2px 8px rgba(15, 32, 54, 0.2)",
            }}
          >
            <Layers size={22} color="#C5A059" />
          </div>
          <div>
            <span
              style={{
                fontSize: "0.74rem",
                fontWeight: 800,
                letterSpacing: 1.2,
                color: "#166534",
                textTransform: "uppercase",
              }}
            >
              CRONOGRAMA FÍSICO-FINANCEIRO & DECOMPOSIÇÃO CANÔNICA
            </span>
            <h3 style={{ margin: "2px 0 0 0", fontSize: "1.18rem", color: "#0F2036", fontWeight: 800 }}>
              Cálculo Estimado por Fase Construtiva (Materiais, Serviços & Frete)
            </h3>
          </div>
        </div>

        {/* Resumo Consolidado Materiais vs Serviços */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              background: "#F8FAFC",
              border: "1px solid #E2E8F0",
              textAlign: "right",
            }}
          >
            <span style={{ fontSize: "0.7rem", color: "#64748B", display: "block" }}>Materiais</span>
            <strong style={{ fontSize: "0.95rem", color: "#0F2036" }}>{reais(totalMateriaisCentavos)}</strong>
          </div>
          <div
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              background: "#FFFBEB",
              border: "1px solid #FDE68A",
              textAlign: "right",
            }}
          >
            <span style={{ fontSize: "0.7rem", color: "#92400E", display: "block" }}>Serviços & MO</span>
            <strong style={{ fontSize: "0.95rem", color: "#B85828" }}>{reais(totalServicosCentavos)}</strong>
          </div>
          <div
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              background: "#F0FDF4",
              border: "1px solid #BBF7D0",
              textAlign: "right",
            }}
          >
            <span style={{ fontSize: "0.7rem", color: "#166534", display: "block" }}>Frete MT</span>
            <strong style={{ fontSize: "0.95rem", color: "#166534" }}>{reais(totalFretesCentavos)}</strong>
          </div>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569", lineHeight: 1.5 }}>
        Abaixo está a distribuição orçamentária detalhada nas 15 fases canônicas da obra. As escolhas feitas no
        assistente de perguntas da KyttoIA (como laje vs sem laje e marcas de tubulação) recalculam dinamicamente os
        valores de materiais e serviços de cada etapa.
      </p>

      {/* Tabela de Fases Construtivas */}
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.82rem",
            color: "#0F2036",
          }}
        >
          <thead>
            <tr style={{ background: "#F1F5F9", borderBottom: "2px solid #CBD5E1", textAlign: "left" }}>
              <th style={{ padding: "10px 12px", width: 50 }}>Fase</th>
              <th style={{ padding: "10px 12px" }}>Etapa Construtiva</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Materiais (R$)</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Serviços & MO (R$)</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Frete MT (R$)</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Total da Fase (R$)</th>
              <th style={{ padding: "10px 12px", width: 140, textAlign: "center" }}>% do Custo</th>
              <th style={{ padding: "10px 12px" }}>Marcas Homologadas</th>
            </tr>
          </thead>
          <tbody>
            {fases.map((f, idx) => {
              const ativa = faseFiltroAtiva === f.etapa;
              return (
                <tr
                  key={f.etapa}
                  onClick={() => onSelecionarFaseFiltro?.(f.etapa)}
                  style={{
                    borderBottom: "1px solid #E2E8F0",
                    background: ativa ? "#FEF3C7" : idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC",
                    cursor: onSelecionarFaseFiltro ? "pointer" : "default",
                    transition: "background 0.15s ease",
                  }}
                >
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#64748B" }}>#{f.numeroFase}</td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ fontWeight: 700, color: "#0F2036" }}>{f.etapaNome}</div>
                    <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
                      {f.quantidadeMateriais} materiais · {f.quantidadeServicos} serviços
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", color: "#0F2036" }}>
                    {reais(f.totalMateriaisCentavos)}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", color: "#B85828", fontWeight: 600 }}>
                    {reais(f.totalServicosCentavos)}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", color: "#166534" }}>
                    {reais(f.totalFretesCentavos)}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, color: "#0F2036" }}>
                    {reais(f.totalFaseCentavos)}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div
                        style={{
                          flex: 1,
                          height: 6,
                          background: "#E2E8F0",
                          borderRadius: 3,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.min(100, f.percentualObra)}%`,
                            height: "100%",
                            background: f.percentualObra > 15 ? "#B85828" : "#0F2036",
                          }}
                        />
                      </div>
                      <span style={{ fontSize: "0.74rem", fontWeight: 700, minWidth: 38, textAlign: "right" }}>
                        {f.percentualObra.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: "10px 12px", fontSize: "0.74rem", color: "#475569" }}>
                    {f.marcasPresentes.slice(0, 3).join(", ") || "-"}
                    {f.marcasPresentes.length > 3 && ` +${f.marcasPresentes.length - 3}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr
              style={{
                background: "#0F2036",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "0.88rem",
              }}
            >
              <td colSpan={2} style={{ padding: "12px", color: "#ffffff" }}>
                TOTAL GLOBAL DA OBRA (15 FASES CANÔNICAS)
              </td>
              <td style={{ padding: "12px", textAlign: "right", color: "#E2E8F0" }}>{reais(totalMateriaisCentavos)}</td>
              <td style={{ padding: "12px", textAlign: "right", color: "#C5A059" }}>{reais(totalServicosCentavos)}</td>
              <td style={{ padding: "12px", textAlign: "right", color: "#BBF7D0" }}>{reais(totalFretesCentavos)}</td>
              <td style={{ padding: "12px", textAlign: "right", color: "#ffffff", fontSize: "1rem" }}>
                {reais(totalObraCentavos)}
              </td>
              <td style={{ padding: "12px", textAlign: "center", color: "#C5A059" }}>100%</td>
              <td style={{ padding: "12px", fontSize: "0.75rem", color: "#CBD5E1" }}>Cotação Equalizada</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
