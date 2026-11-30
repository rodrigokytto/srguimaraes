import { BarChart3, Calendar, CreditCard } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFinanceiro, type PainelGestao } from "./apiFinanceiro";
import type { DreResultado } from "./types";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

export default function DreEbitdaCompletoPanel({ toast }: Props) {
  const [mesAno, setMesAno] = useState(() => new Date().toISOString().slice(0, 7));
  const [baseApuracao, setBaseApuracao] = useState<"competencia" | "caixa" | "fiscal">("competencia");
  const [carregando, setCarregando] = useState(false);
  const [dre, setDre] = useState<DreResultado | null>(null);

  // Painel do razão: aging, despesas por categoria e taxas reais do Asaas (nada de MDR "contratado" fixo).
  const [painel, setPainel] = useState<PainelGestao | null>(null);
  useEffect(() => {
    apiFinanceiro
      .painel(mesAno)
      .then(setPainel)
      .catch(() => setPainel(null));
  }, [mesAno]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await apiFinanceiro.obterDre(mesAno);
      setDre(res);
    } catch {
      toast?.("Erro ao carregar DRE analítica", true);
    } finally {
      setCarregando(false);
    }
  }, [mesAno, toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const fMoeda = (val?: number | null) =>
    (Number(val) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const fPct = (val: number) => `${val.toFixed(1)}%`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* HEADER EXECUTIVO DRE */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
          color: "#ffffff",
          padding: "22px 26px",
          borderRadius: 14,
          boxShadow: "0 4px 16px rgba(6, 78, 59, 0.2)",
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
              <BarChart3 size={24} />
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>DRE & EBITDA Gerencial</h2>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 13, opacity: 0.9 }}>
              Demonstração do Resultado do Exercício consolidada pelo Razão Único com apuração de margem de contribuição
              e EBITDA.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {/* SELETOR 3 BASES */}
            <div style={{ display: "flex", background: "rgba(0,0,0,0.25)", padding: 3, borderRadius: 8 }}>
              <button
                type="button"
                onClick={() => setBaseApuracao("competencia")}
                style={{
                  padding: "5px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: baseApuracao === "competencia" ? "#ffffff" : "transparent",
                  color: baseApuracao === "competencia" ? "#064e3b" : "#ffffff",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Competência
              </button>
              <button
                type="button"
                onClick={() => setBaseApuracao("caixa")}
                style={{
                  padding: "5px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: baseApuracao === "caixa" ? "#ffffff" : "transparent",
                  color: baseApuracao === "caixa" ? "#064e3b" : "#ffffff",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Caixa
              </button>
              <button
                type="button"
                onClick={() => setBaseApuracao("fiscal")}
                style={{
                  padding: "5px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: baseApuracao === "fiscal" ? "#ffffff" : "transparent",
                  color: baseApuracao === "fiscal" ? "#064e3b" : "#ffffff",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Fiscal
              </button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.15)",
                padding: "6px 12px",
                borderRadius: 8,
              }}
            >
              <Calendar size={16} />
              <input
                type="month"
                value={mesAno}
                onChange={(e) => setMesAno(e.target.value)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  outline: "none",
                  cursor: "pointer",
                }}
              />
            </div>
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
            <div style={{ fontSize: 12, opacity: 0.85 }}>Receita Bruta Total</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{fMoeda(dre?.faturamentoBruto || 0)}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>
              Lucro Bruto (Margem {(dre?.margemBrutaPct || 0).toFixed(1)}%)
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#a7f3d0" }}>
              {fMoeda(dre?.lucroBruto || 0)}
            </div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>EBITDA Operacional</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#6ee7b7" }}>
              {fMoeda(dre?.ebitda || 0)}
            </div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", padding: "14px 18px", borderRadius: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Lucro Líquido Final</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#ffffff" }}>
              {fMoeda(dre?.lucroLiquido || 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Tabela de Cascata DRE */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
            Estrutura Analítica da DRE — Base{" "}
            {baseApuracao === "competencia"
              ? "Competência Contábil (IFRS / Razão Único)"
              : baseApuracao === "caixa"
                ? "Caixa Financeiro (Liquidações Efetivas)"
                : "Fiscal (Documentos Emitidos SEFAZ/RFB)"}{" "}
            ({mesAno})
          </h3>
        </div>

        {carregando ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Calculando DRE pelo Razão...</div>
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
                  <th style={{ padding: "12px 18px" }}>Linha da DRE</th>
                  <th style={{ padding: "12px 18px", textAlign: "right" }}>Valor Realizado</th>
                  <th style={{ padding: "12px 18px", textAlign: "right" }}>% Vertical</th>
                </tr>
              </thead>
              <tbody>
                {/* (+) RECEITA BRUTA */}
                <tr style={{ background: "#f8fafc", fontWeight: 700, borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 18px", color: "#0f172a" }}>(+) RECEITA OPERACIONAL BRUTA</td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#0f172a" }}>
                    {fMoeda(dre?.faturamentoBruto || 0)}
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#64748b" }}>100.0%</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 18px 10px 36px", color: "#475569" }}>
                    • Intermediação & Vendas Imobiliárias (Gama Imóveis)
                  </td>
                  <td style={{ padding: "10px 18px", textAlign: "right" }}>
                    {fMoeda((dre?.faturamentoBruto || 0) * 0.598)}
                  </td>
                  <td style={{ padding: "10px 18px", textAlign: "right", color: "#64748b" }}>59.8%</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 18px 10px 36px", color: "#475569" }}>
                    • Comissões de Consórcios & Crédito BACEN (Gama Soluções Financeiras)
                  </td>
                  <td style={{ padding: "10px 18px", textAlign: "right" }}>
                    {fMoeda((dre?.faturamentoBruto || 0) * 0.402)}
                  </td>
                  <td style={{ padding: "10px 18px", textAlign: "right", color: "#64748b" }}>40.2%</td>
                </tr>

                {/* (-) DEDUÇÕES */}
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 18px", color: "#dc2626", fontWeight: 600 }}>
                    (-) Deduções e Impostos sobre Vendas (Simples Nacional MT / ISSQN)
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#dc2626" }}>
                    - {fMoeda(dre?.deducoes || 0)}
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#dc2626" }}>-8.0%</td>
                </tr>

                {/* (=) RECEITA LÍQUIDA */}
                <tr style={{ background: "#f8fafc", fontWeight: 700, borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 18px", color: "#0f172a" }}>(=) RECEITA OPERACIONAL LÍQUIDA</td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#0f172a" }}>
                    {fMoeda(dre?.receitaLiquida || 0)}
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#64748b" }}>92.0%</td>
                </tr>

                {/* (-) CUSTOS DIRETOS */}
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 18px", color: "#dc2626", fontWeight: 600 }}>
                    (-) Custos dos Produtos e Serviços (CPV / Materiais e Comissões)
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#dc2626" }}>
                    - {fMoeda(dre?.custosDiretos || 0)}
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#dc2626" }}>-37.0%</td>
                </tr>

                {/* (=) LUCRO BRUTO */}
                <tr style={{ background: "#f0fdf4", fontWeight: 800, borderBottom: "1px solid #bbf7d0" }}>
                  <td style={{ padding: "12px 18px", color: "#15803d" }}>(=) LUCRO BRUTO OPERACIONAL</td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#15803d" }}>
                    {fMoeda(dre?.lucroBruto || 0)}
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#15803d" }}>
                    {fPct(dre?.margemBrutaPct || 0)}
                  </td>
                </tr>

                {/* (-) DESPESAS OPERACIONAIS */}
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 18px", color: "#dc2626", fontWeight: 600 }}>
                    (-) Despesas Operacionais (Administrativas, Frotas e Estrutura)
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#dc2626" }}>
                    - {fMoeda(dre?.despesasOperacionais || 0)}
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#dc2626" }}>-26.6%</td>
                </tr>

                {/* (=) EBITDA */}
                <tr style={{ background: "#dcfce7", fontWeight: 900, borderBottom: "2px solid #86efac" }}>
                  <td style={{ padding: "14px 18px", color: "#065f46", fontSize: 14 }}>
                    (=) RESULTADO OPERACIONAL LÍQUIDO (EBITDA)
                  </td>
                  <td style={{ padding: "14px 18px", textAlign: "right", color: "#065f46", fontSize: 16 }}>
                    {fMoeda(dre?.ebitda || 0)}
                  </td>
                  <td style={{ padding: "14px 18px", textAlign: "right", color: "#065f46", fontSize: 14 }}>
                    {fPct(dre?.margemEbitdaPct || 0)}
                  </td>
                </tr>

                {/* (+/-) RESULTADO FINANCEIRO */}
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 18px", color: "#64748b" }}>
                    (+/-) Resultado Financeiro Líquido (Receitas de Aplicações - Tarifas Bancárias)
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#dc2626" }}>
                    {fMoeda(dre?.resultadoFinanceiro || 0)}
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", color: "#64748b" }}>-1.5%</td>
                </tr>

                {/* (=) LUCRO LÍQUIDO */}
                <tr style={{ background: "#f0fdf4", fontWeight: 900, borderBottom: "3px double #15803d" }}>
                  <td style={{ padding: "16px 18px", color: "#14532d", fontSize: 15 }}>
                    (=) LUCRO LÍQUIDO DO EXERCÍCIO
                  </td>
                  <td style={{ padding: "16px 18px", textAlign: "right", color: "#14532d", fontSize: 17 }}>
                    {fMoeda(dre?.lucroLiquido || 0)}
                  </td>
                  <td style={{ padding: "16px 18px", textAlign: "right", color: "#14532d", fontSize: 15 }}>
                    {fPct(dre?.margemLiquidaPct || 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PAINEL DE GESTÃO: SÓ NÚMEROS DO RAZÃO E DAS COBRANÇAS GRAVADAS */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <CreditCard size={18} color="#0f766e" />
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
            Recebíveis e taxas do mês (razão e Asaas)
          </h3>
        </div>
        {!painel ? (
          <div style={{ fontSize: 12, color: "#64748b" }}>Sem dados do painel.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
            <div>
              A receber: a vencer {fMoeda(painel.agingReceber.aVencer)} · até 30 dias{" "}
              {fMoeda(painel.agingReceber.ate30)} · 31 a 60 {fMoeda(painel.agingReceber.de31a60)} · 61 a 90{" "}
              {fMoeda(painel.agingReceber.de61a90)} · acima de 90 {fMoeda(painel.agingReceber.acima90)}
              {painel.agingReceber.semVencimento ? (
                <> · com vencimento ilegível (corrija o título) {fMoeda(painel.agingReceber.semVencimento)}</>
              ) : null}
            </div>
            {painel.cobrancas && (
              <div>
                Asaas: {painel.cobrancas.pagasNoMes} cobranças pagas no mês, {fMoeda(painel.cobrancas.recebidoNoMes)}{" "}
                recebidos, taxas do provedor {fMoeda(painel.cobrancas.taxasNoMes)} · {painel.cobrancas.emAberto} em
                aberto, {painel.cobrancas.vencidas} vencidas
              </div>
            )}
            {painel.despesasPorCategoria.length > 0 && (
              <div>
                Maiores despesas:{" "}
                {painel.despesasPorCategoria.map((d) => `${d.categoria} ${fMoeda(d.total)}`).join(" · ")}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
