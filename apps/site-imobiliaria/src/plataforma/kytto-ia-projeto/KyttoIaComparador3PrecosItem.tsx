import { Check, CheckCircle2, Clock, Store, Truck } from "lucide-react";
import { formatarMoedaCentavos } from "../../lib/formatadores";
import type { OpcaoPrecoItem } from "./tiposKyttoIaPerguntas";

interface Props {
  opcoes: OpcaoPrecoItem[];
  opcaoSelecionadaId: string;
  quantidadeFinal: number;
  unidade: string;
  _tipoItem?: "MATERIAL" | "SERVICO" | "EQUIPAMENTO";
  cidadeDestino: string;
  ufDestino: string;
  onSelecionarOpcao: (opcaoId: string) => void;
  carregandoAjuste?: boolean;
}

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaComparador3PrecosItem({
  opcoes,
  opcaoSelecionadaId,
  quantidadeFinal,
  unidade,
  _tipoItem,
  cidadeDestino,
  ufDestino,
  onSelecionarOpcao,
  carregandoAjuste,
}: Props) {
  // Ordena ou garante as 3 faixas de cotação: Econômico, Padrão, Premium
  const ordenadas = [...opcoes].sort((a, b) => {
    const ordem = { economico: 1, padrao: 2, premium: 3, comercial: 4 };
    return (ordem[a.padrao as keyof typeof ordem] || 2) - (ordem[b.padrao as keyof typeof ordem] || 2);
  });

  return (
    <div
      style={{
        marginTop: 10,
        background: "#F8FAFC",
        borderRadius: 8,
        border: "1px solid #E2E8F0",
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 6,
          borderBottom: "1px solid #E2E8F0",
          paddingBottom: 6,
        }}
      >
        <span
          style={{
            fontSize: "0.76rem",
            fontWeight: 800,
            letterSpacing: 0.8,
            color: "#0F2036",
            textTransform: "uppercase",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Store size={14} color="#B85828" />
          Cotação Básica: 3 Opções de Preço & Marcas (Frete p/ {cidadeDestino}/{ufDestino})
        </span>
        <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
          Pesquisa automática em 34 integrações da rede e fornecedores regionais MT
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 10,
        }}
      >
        {ordenadas.map((op) => {
          const selecionada = op.id === opcaoSelecionadaId;
          const subtotalMateriais = quantidadeFinal * op.precoUnitarioCentavos;
          const subtotalFrete = quantidadeFinal * (op.freteUnitarioCentavos || 0);
          const totalGeralOpcao = subtotalMateriais + subtotalFrete;

          const rotuloFaixa =
            op.padrao === "economico"
              ? "1. Econômico / Custo-Benefício"
              : op.padrao === "padrao"
                ? "2. Padrão Construtora"
                : op.padrao === "premium"
                  ? "3. Premium / Luxo Topo de Linha"
                  : "Corporativo";

          const badgeBg = op.padrao === "premium" ? "#EDE9FE" : op.padrao === "padrao" ? "#E0F2FE" : "#F1F5F9";
          const badgeColor = op.padrao === "premium" ? "#6D28D9" : op.padrao === "padrao" ? "#0369A1" : "#475569";

          return (
            <div
              key={op.id}
              onClick={() => onSelecionarOpcao(op.id)}
              style={{
                borderRadius: 8,
                border: selecionada ? "2px solid #B85828" : "1px solid #CBD5E1",
                background: selecionada ? "#FFFBEB" : "#FFFFFF",
                padding: "10px 12px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 8,
                cursor: "pointer",
                boxShadow: selecionada ? "0 2px 8px rgba(184, 88, 40, 0.15)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <div>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}
                >
                  <span
                    style={{
                      fontSize: "0.68rem",
                      fontWeight: 800,
                      padding: "2px 6px",
                      borderRadius: 4,
                      background: badgeBg,
                      color: badgeColor,
                      textTransform: "uppercase",
                    }}
                  >
                    {rotuloFaixa}
                  </span>
                  {selecionada && (
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 3,
                        fontSize: "0.7rem",
                        fontWeight: 800,
                        color: "#B85828",
                      }}
                    >
                      <CheckCircle2 size={12} /> Ativa
                    </span>
                  )}
                </div>

                <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "#0F2036" }}>
                  {op.marca} · {op.modelo}
                </div>

                <div style={{ fontSize: "0.75rem", color: "#64748B", marginTop: 2 }}>
                  <strong>Fornecedor:</strong> {op.fornecedorNome} ({op.localidadeFornecedor})
                </div>

                {/* Preços e Frete */}
                <div
                  style={{
                    marginTop: 6,
                    padding: "6px 8px",
                    background: selecionada ? "#FEF3C7" : "#F8FAFC",
                    borderRadius: 6,
                    display: "flex",
                    flexDirection: "column",
                    gap: 3,
                    fontSize: "0.76rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#475569" }}>Insumo Unitário:</span>
                    <strong style={{ color: "#0F2036" }}>
                      {reais(op.precoUnitarioCentavos)}/{unidade}
                    </strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#475569" }}>Frete ({op.tipoFrete}):</span>
                    <span style={{ color: "#0F2036", fontWeight: 600 }}>
                      {(op.freteUnitarioCentavos || 0) > 0
                        ? `${reais(op.freteUnitarioCentavos || 0)}/${unidade}`
                        : "Frete Grátis (CIF)"}
                    </span>
                  </div>
                  <div
                    style={{
                      borderTop: "1px dashed #CBD5E1",
                      paddingTop: 3,
                      display: "flex",
                      justifyContent: "space-between",
                      fontWeight: 800,
                      fontSize: "0.82rem",
                    }}
                  >
                    <span style={{ color: "#0F2036" }}>Total com Frete:</span>
                    <span style={{ color: "#B85828" }}>{reais(totalGeralOpcao)}</span>
                  </div>
                </div>

                {/* Prazo e Transporte */}
                <div
                  style={{
                    marginTop: 4,
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.7rem",
                    color: "#64748B",
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                    <Clock size={11} /> Prazo: {op.prazoEntregaDias}d úteis
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                    <Truck size={11} /> {op.transportadoraOuModal}
                  </span>
                </div>
              </div>

              {/* Botão de Selecionar Opção */}
              <button
                type="button"
                disabled={carregandoAjuste}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelecionarOpcao(op.id);
                }}
                style={{
                  width: "100%",
                  padding: "5px 8px",
                  borderRadius: 6,
                  border: "none",
                  background: selecionada ? "#B85828" : "#0F2036",
                  color: "#ffffff",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                }}
              >
                {selecionada ? (
                  <>
                    <Check size={12} /> Opção Ativa no Orçamento
                  </>
                ) : (
                  <>Selecionar esta Cotação</>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
