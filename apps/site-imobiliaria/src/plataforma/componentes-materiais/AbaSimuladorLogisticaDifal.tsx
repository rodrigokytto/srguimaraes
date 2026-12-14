import { calcularLogisticaEDifal } from "@plataforma/mod-construtora/simulador-logistica-difal";
import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { formatarMoedaCentavos as reais } from "../../lib/formatadores";

export default function AbaSimuladorLogisticaDifal() {
  const [ufOrigem, setUfOrigem] = useState("SP");
  const [ufDestino, setUfDestino] = useState("MT");
  const [cidadeDestino, setCidadeDestino] = useState("Tangará da Serra");
  const [valorMercadoriaReais, setValorMercadoriaReais] = useState<number>(85000); // Ex: carga de aço ou porcelanato
  const [pesoTotalKg, setPesoTotalKg] = useState<number>(28000); // Carreta de 28 toneladas
  const [tipoCarga, setTipoCarga] = useState<"lotacao_carreta" | "fracionada">("lotacao_carreta");
  const [precoDistribuidorLocalReais, setPrecoDistribuidorLocalReais] = useState<number>(112000);

  const resultado = useMemo(() => {
    if (!valorMercadoriaReais || valorMercadoriaReais <= 0) return null;
    return calcularLogisticaEDifal({
      ufOrigemFabrica: ufOrigem,
      ufDestinoObra: ufDestino,
      cidadeDestinoObra: cidadeDestino,
      pesoTotalKg,
      valorMercadoriaCentavos: Math.round(valorMercadoriaReais * 100),
      tipoCarga,
      precoCotadoDistribuidorLocalCentavos: precoDistribuidorLocalReais
        ? Math.round(precoDistribuidorLocalReais * 100)
        : undefined,
    });
  }, [ufOrigem, ufDestino, cidadeDestino, valorMercadoriaReais, pesoTotalKg, tipoCarga, precoDistribuidorLocalReais]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 16 }}>
      {/* Banner Superior */}
      <div
        style={{
          background: "linear-gradient(135deg, #0F2036 0%, #1e293b 100%)",
          color: "white",
          borderRadius: 12,
          padding: 20,
          border: "1px solid #334155",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span
              style={{
                background: "#f97316",
                color: "white",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 4,
              }}
            >
              SIMULADOR LOGÍSTICO & TRIBUTÁRIO INTERESTADUAL
            </span>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>Resolução do Senado 22/1989 & SEFAZ-MT</span>
          </div>
          <h3 style={{ margin: "0 0 6px 0", fontSize: 20, fontWeight: 700 }}>
            Simulador de Frete Rodoviário, DIFAL & Decisão de Compras
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 780, lineHeight: 1.5 }}>
            Calcule exatamente o custo total de desembarque (Landed Cost) no canteiro de obras da Guimarães Construtora
            em Tangará da Serra / MT: Preço de Fábrica + Frete Rodoviário em Carreta Fechada + Seguro RCTR-C + DIFAL
            Interestadual vs Distribuidor Atacadista Local.
          </p>
        </div>
      </div>

      {/* Formulário de Entradas */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          padding: 24,
          border: "1px solid #e2e8f0",
          boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
        }}
      >
        <h4 style={{ margin: "0 0 16px 0", fontSize: 16, fontWeight: 700, color: "#0F2036" }}>
          Parâmetros da Operação de Aquisição
        </h4>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              UF Origem da Fábrica
            </label>
            <select
              value={ufOrigem}
              onChange={(e) => setUfOrigem(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <option value="SP">SP - São Paulo (7% interestadual)</option>
              <option value="SC">SC - Santa Catarina (7% / 4% import)</option>
              <option value="MG">MG - Minas Gerais (7% interestadual)</option>
              <option value="PR">PR - Paraná (7% interestadual)</option>
              <option value="RJ">RJ - Rio de Janeiro (7% interestadual)</option>
              <option value="RS">RS - Rio Grande do Sul (7% interestadual)</option>
              <option value="GO">GO - Goiás (12% interestadual)</option>
              <option value="MT">MT - Mato Grosso (Operação Interna)</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              UF Destino da Obra
            </label>
            <select
              value={ufDestino}
              onChange={(e) => setUfDestino(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <option value="MT">MT - Mato Grosso (ICMS 17%)</option>
              <option value="GO">GO - Goiás (ICMS 19%)</option>
              <option value="DF">DF - Distrito Federal (ICMS 20%)</option>
              <option value="MS">MS - Mato Grosso do Sul (ICMS 17%)</option>
              <option value="BA">BA - Bahia (ICMS 20.5%)</option>
              <option value="SP">SP - São Paulo (ICMS 18%)</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Cidade do Canteiro
            </label>
            <input
              type="text"
              value={cidadeDestino}
              onChange={(e) => setCidadeDestino(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Valor de Fábrica (R$)
            </label>
            <input
              type="number"
              min="100"
              value={valorMercadoriaReais}
              onChange={(e) => setValorMercadoriaReais(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Peso da Carga (kg)
            </label>
            <input
              type="number"
              min="10"
              value={pesoTotalKg}
              onChange={(e) => setPesoTotalKg(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Modalidade Logística
            </label>
            <select
              value={tipoCarga}
              onChange={(e) => setTipoCarga(e.target.value as "lotacao_carreta" | "fracionada")}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <option value="lotacao_carreta">Lotação (Carreta Fechada 27-32 ton)</option>
              <option value="fracionada">Fracionada (Volume Menor / Rodoviário)</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Preço Distribuidor Local (R$)
            </label>
            <input
              type="number"
              min="0"
              value={precoDistribuidorLocalReais}
              onChange={(e) => setPrecoDistribuidorLocalReais(Number(e.target.value))}
              placeholder="Ex: Cotação Todimo / Aço MT"
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            />
          </div>
        </div>

        {/* Resultados do Simulador */}
        {resultado && (
          <div
            style={{
              background: "#f8fafc",
              borderRadius: 10,
              padding: 20,
              border: "1px solid #e2e8f0",
            }}
          >
            {/* Decisão / Recomendação Técnica do Algoritmo */}
            <div
              style={{
                padding: 14,
                borderRadius: 8,
                marginBottom: 20,
                display: "flex",
                alignItems: "center",
                gap: 12,
                background:
                  resultado.recomendacaoDecisao === "COMPRAR_DIRETO_FABRICA"
                    ? "rgba(34, 197, 94, 0.1)"
                    : resultado.recomendacaoDecisao === "COMPRAR_DISTRIBUIDOR_LOCAL"
                      ? "rgba(239, 68, 68, 0.1)"
                      : "#f1f5f9",
                border:
                  resultado.recomendacaoDecisao === "COMPRAR_DIRETO_FABRICA"
                    ? "1.5px solid #22c55e"
                    : resultado.recomendacaoDecisao === "COMPRAR_DISTRIBUIDOR_LOCAL"
                      ? "1.5px solid #ef4444"
                      : "1px solid #cbd5e1",
              }}
            >
              {resultado.recomendacaoDecisao === "COMPRAR_DIRETO_FABRICA" ? (
                <CheckCircle2 size={24} color="#15803d" />
              ) : resultado.recomendacaoDecisao === "COMPRAR_DISTRIBUIDOR_LOCAL" ? (
                <AlertTriangle size={24} color="#b91c1c" />
              ) : (
                <HelpCircle size={24} color="#64748b" />
              )}
              <div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    color:
                      resultado.recomendacaoDecisao === "COMPRAR_DIRETO_FABRICA"
                        ? "#15803d"
                        : resultado.recomendacaoDecisao === "COMPRAR_DISTRIBUIDOR_LOCAL"
                          ? "#b91c1c"
                          : "#334155",
                  }}
                >
                  Recomendação do Comprador Inteligente Guimarães: {resultado.recomendacaoDecisao.replace(/_/g, " ")}
                </div>
                <div style={{ fontSize: 13, color: "#334155", marginTop: 2 }}>{resultado.justificativaTecnica}</div>
              </div>
            </div>

            {/* Cards de Métricas */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: 14,
                marginBottom: 16,
              }}
            >
              <div style={{ background: "white", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Rota & Distância Rodoviária
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#0F2036", marginTop: 4 }}>
                  {resultado.distanciaEstimadaKm.toLocaleString("pt-BR")} km
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  {resultado.ufOrigem} &rarr; {cidadeDestino} / {resultado.ufDestino} (Prazo:{" "}
                  {resultado.prazoEstimadoDiasUteis} dias úteis)
                </div>
              </div>

              <div style={{ background: "white", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  DIFAL SEFAZ-{resultado.ufDestino} ({resultado.difalPct}%)
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#c2410c", marginTop: 4 }}>
                  {reais(resultado.difalValorCentavos)}
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  Aliq. {resultado.aliquotaInternaDestinoPct}% interna - {resultado.aliquotaInterestadualPct}%
                  interestadual
                </div>
              </div>

              <div style={{ background: "white", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Frete Rodoviário + Seguro
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
                  {reais(resultado.custoFreteCentavos + resultado.custoSeguroCargaCentavos)}
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  Frete: {reais(resultado.custoFreteCentavos)} | Seguro: {reais(resultado.custoSeguroCargaCentavos)}
                </div>
              </div>

              <div
                style={{
                  background: "linear-gradient(135deg, #0F2036 0%, #1e293b 100%)",
                  color: "white",
                  padding: 14,
                  borderRadius: 8,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "rgba(255,255,255,0.8)",
                  }}
                >
                  Custo Total CIF Fábrica
                </div>
                <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>
                  {reais(resultado.custoTotalFabricaCentavos)}
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.8)" }}>Mercadoria + DIFAL + Frete + Seguro</div>
              </div>
            </div>

            {/* Comparação Final */}
            {resultado.precoDistribuidorLocalCentavos && (
              <div
                style={{
                  marginTop: 14,
                  padding: 14,
                  background: "white",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Distribuidor Local Cotado
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0F2036" }}>
                    {reais(resultado.precoDistribuidorLocalCentavos)}
                  </div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Entrega no canteiro em 24h</div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Economia Financeira Líquida
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 900,
                      color: (resultado.economiaCentavos ?? 0) > 0 ? "#15803d" : "#b91c1c",
                    }}
                  >
                    {(resultado.economiaCentavos ?? 0) > 0 ? "+" : ""}
                    {reais(resultado.economiaCentavos ?? 0)} ({resultado.economiaPct}%)
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
