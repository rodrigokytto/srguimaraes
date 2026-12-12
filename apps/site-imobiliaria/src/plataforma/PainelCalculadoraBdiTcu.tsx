import { ArrowRight, Calculator, CheckCircle2, Copy, Printer, RotateCcw, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";

/**
 * Faixas de referência de BDI recomendadas pelo Acórdão 2622/2013 - Plenário do TCU
 * para Construção de Edifícios.
 */
export const FAIXAS_TCU_EDIFICIOS = {
  ac: { nome: "Administração Central (AC)", min: 3.0, med: 4.0, max: 5.5, guimaraes: 4.0 },
  s: { nome: "Seguros (S)", min: 0.8, med: 0.8, max: 1.0, guimaraes: 0.8 },
  r: { nome: "Riscos (R)", min: 0.97, med: 1.27, max: 1.27, guimaraes: 1.0 },
  g: { nome: "Garantias (G)", min: 0.8, med: 0.8, max: 1.0, guimaraes: 0.8 },
  df: { nome: "Despesas Financeiras (DF)", min: 0.59, med: 1.23, max: 1.39, guimaraes: 0.85 },
  l: { nome: "Lucro Bruto Operacional (L)", min: 6.16, med: 7.4, max: 8.96, guimaraes: 7.4 },
};

/** Quartis oficiais do TCU para BDI Total em Construção de Edifícios */
export const BDI_TCU_QUARTIS = {
  primeiroQuartil: 20.34,
  medio: 22.19,
  terceiroQuartil: 25.0,
};

export function PainelCalculadoraBdiTcu() {
  // Parâmetros do BDI
  const [ac, setAc] = useState<number>(4.0); // Administração Central %
  const [s, setS] = useState<number>(0.8); // Seguros %
  const [r, setR] = useState<number>(1.0); // Riscos %
  const [g, setG] = useState<number>(0.8); // Garantias %
  const [df, setDf] = useState<number>(0.85); // Despesas Financeiras %
  const [l, setL] = useState<number>(7.4); // Lucro Bruto %

  // Tributos
  const [regimeDesonerado, setRegimeDesonerado] = useState<boolean>(true); // Lei 12.844/2013 CPRB 4.5%
  const [pis, setPis] = useState<number>(0.65); // PIS %
  const [cofins, setCofins] = useState<number>(3.0); // COFINS %
  const [iss, setIss] = useState<number>(2.5); // ISSQN Cuiabá com deduções de materiais %
  const [cprb, setCprb] = useState<number>(4.5); // CPRB %

  // Simulação Financeira
  const [custoDireto, setCustoDireto] = useState<number>(2500000); // R$ 2,5M
  const [nomeObra, setNomeObra] = useState<string>("Residencial Guimarães Prime · Torre Alpha");
  const [copiado, setCopiado] = useState<boolean>(false);

  // Alíquota Total de Tributos (T)
  const tributosTotal = useMemo(() => {
    return pis + cofins + iss + (regimeDesonerado ? cprb : 0);
  }, [pis, cofins, iss, regimeDesonerado, cprb]);

  // Cálculo Canônico da Fórmula do TCU:
  // BDI = [((1 + AC + S + R + G) * (1 + DF) * (1 + L)) / (1 - T)] - 1
  const calculoBdi = useMemo(() => {
    const acDecimal = ac / 100;
    const sDecimal = s / 100;
    const rDecimal = r / 100;
    const gDecimal = g / 100;
    const dfDecimal = df / 100;
    const lDecimal = l / 100;
    const tDecimal = tributosTotal / 100;

    const numerador = (1 + acDecimal + sDecimal + rDecimal + gDecimal) * (1 + dfDecimal) * (1 + lDecimal);
    const denominador = 1 - tDecimal;

    if (denominador <= 0) return { bdiPct: 0, valido: false };

    const bdiDecimal = numerador / denominador - 1;
    const bdiPct = bdiDecimal * 100;

    return {
      bdiPct,
      valido: true,
      numerador,
      denominador,
    };
  }, [ac, s, r, g, df, l, tributosTotal]);

  // Comparativo com o TCU
  const statusTcu = useMemo(() => {
    const b = calculoBdi.bdiPct;
    if (b < BDI_TCU_QUARTIS.primeiroQuartil) {
      return {
        classificacao: "Abaixo do 1º Quartil TCU",
        cor: "#ca8a04",
        bg: "#fef9c3",
        texto: "BDI agressivo e competitivo, com margens mais enxutas que a média nacional.",
      };
    }
    if (b <= BDI_TCU_QUARTIS.terceiroQuartil) {
      return {
        classificacao: "Dentro da Faixa Recomendada TCU (Quartis 1 a 3)",
        cor: "#15803d",
        bg: "#dcfce7",
        texto: "BDI em perfeita conformidade com o Acórdão 2622/2013-TCU para Construção de Edifícios.",
      };
    }
    return {
      classificacao: "Acima do 3º Quartil TCU",
      cor: "#dc2626",
      bg: "#fee2e2",
      texto: "Requer justificativa técnica detalhada em planilhas orçamentárias de obras públicas ou financiadas.",
    };
  }, [calculoBdi.bdiPct]);

  // Valores em Reais
  const valorBdiReais = useMemo(() => {
    return custoDireto * (calculoBdi.bdiPct / 100);
  }, [custoDireto, calculoBdi.bdiPct]);

  const precoFinalVenda = useMemo(() => {
    return custoDireto + valorBdiReais;
  }, [custoDireto, valorBdiReais]);

  const valorLucroEstimado = useMemo(() => {
    return precoFinalVenda * (l / 100);
  }, [precoFinalVenda, l]);

  const valorTributosEstimado = useMemo(() => {
    return precoFinalVenda * (tributosTotal / 100);
  }, [precoFinalVenda, tributosTotal]);

  // Restaurar Padrão Guimarães Construtora
  const restaurarPadraoGuimaraes = () => {
    setAc(4.0);
    setS(0.8);
    setR(1.0);
    setG(0.8);
    setDf(0.85);
    setL(7.4);
    setPis(0.65);
    setCofins(3.0);
    setIss(2.5);
    setCprb(4.5);
    setRegimeDesonerado(true);
  };

  const copiarMemoriaCalculo = () => {
    const texto = `MEMÓRIA DE CÁLCULO DE BDI — GUIMARÃES CONSTRUTORA
Obra: ${nomeObra}
Norma de Referência: Acórdão 2622/2013 - Plenário TCU (Construção de Edifícios)

FÓRMULA CANÔNICA DO TCU:
BDI = [((1 + AC + S + R + G) * (1 + DF) * (1 + L)) / (1 - T)] - 1

PARÂMETROS APLICADOS:
• Administração Central (AC): ${ac.toFixed(2)}%
• Seguros (S): ${s.toFixed(2)}%
• Riscos (R): ${r.toFixed(2)}%
• Garantias (G): ${g.toFixed(2)}%
• Despesas Financeiras (DF): ${df.toFixed(2)}%
• Lucro Bruto Operacional (L): ${l.toFixed(2)}%

TRIBUTOS INCIDENTES (T): ${tributosTotal.toFixed(2)}%
• PIS: ${pis.toFixed(2)}%
• COFINS: ${cofins.toFixed(2)}%
• ISSQN (Cuiabá-MT c/ deduções): ${iss.toFixed(2)}%
• CPRB (Desoneração Lei 12.844/13): ${regimeDesonerado ? `${cprb.toFixed(2)}% (Ativo)` : "0.00% (Regime Normal)"}

RESULTADO OFICIAL:
• TAXA DE BDI RESULTANTE: ${calculoBdi.bdiPct.toFixed(2)}%
• Conformidade TCU: ${statusTcu.classificacao}
• Custo Direto da Obra: ${reais(custoDireto)}
• Valor do BDI: ${reais(valorBdiReais)}
• Preço Global de Venda da Obra: ${reais(precoFinalVenda)}

Guimarães Construtora & Engenharia — "Solidez que constrói. Confiança que realiza."`;

    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  };

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "20px 16px", color: "#1e293b" }}>
      <BarraNavegacaoRapidaModulos360 tituloModulo="Engenharia de Custos & Calculadora de BDI Canônico TCU" />

      {/* Cabeçalho Executivo */}
      <div
        style={{
          background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
          borderRadius: "16px",
          padding: "24px 28px",
          color: "#ffffff",
          marginBottom: "24px",
          boxShadow: "0 10px 25px -5px rgba(11, 25, 44, 0.3)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "20px",
          border: "1px solid rgba(224, 83, 26, 0.3)",
        }}
      >
        <div style={{ maxWidth: "750px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
            <span
              style={{
                background: "#E0531A",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                letterSpacing: "0.5px",
                textTransform: "uppercase",
              }}
            >
              Acórdão 2622/2013 - Plenário TCU
            </span>
            <span style={{ color: "#94a3b8", fontSize: "13px" }}>
              Construção de Edifícios · ABNT NBR 12721 · SEFAZ-MT
            </span>
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: "0 0 8px 0", letterSpacing: "-0.5px" }}>
            Calculadora de BDI & Regime Desonerado (CPRB)
          </h1>
          <p style={{ margin: 0, fontSize: "14px", color: "#cbd5e1", lineHeight: 1.5 }}>
            Cálculo analítico da taxa de Bonificação e Despesas Indiretas (BDI) da Guimarães Construtora com auditoria
            tributária para o estado de Mato Grosso e parametrização de quartis oficiais.
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={restaurarPadraoGuimaraes}
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <RotateCcw size={16} /> Restaurar Padrão
          </button>
          <button
            type="button"
            onClick={copiarMemoriaCalculo}
            style={{
              background: "#E0531A",
              border: "none",
              color: "#ffffff",
              padding: "10px 18px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 12px rgba(224, 83, 26, 0.4)",
            }}
          >
            {copiado ? <CheckCircle2 size={16} /> : <Copy size={16} />}
            {copiado ? "Copiado com Sucesso!" : "Copiar Memória de Cálculo"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              background: "#334155",
              border: "1px solid #475569",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Printer size={16} /> Imprimir A4
          </button>
        </div>
      </div>

      {/* Grid de Resumo de Indicadores Principais */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        {/* Card BDI Resultante */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            padding: "20px",
            border: "2px solid #E0531A",
            boxShadow: "0 4px 15px rgba(224, 83, 26, 0.08)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              background: "#E0531A",
              color: "#fff",
              padding: "4px 12px",
              fontSize: "11px",
              fontWeight: 700,
              borderBottomLeftRadius: "10px",
            }}
          >
            TAXA OFICIAL
          </div>
          <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600, marginBottom: "4px" }}>
            Taxa de BDI Calculada
          </div>
          <div style={{ fontSize: "36px", fontWeight: 900, color: "#E0531A", letterSpacing: "-1px" }}>
            {calculoBdi.bdiPct.toFixed(2)}%
          </div>
          <div
            style={{
              marginTop: "8px",
              padding: "6px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 700,
              background: statusTcu.bg,
              color: statusTcu.cor,
              display: "inline-block",
            }}
          >
            {statusTcu.classificacao}
          </div>
        </div>

        {/* Card Custo Direto */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            padding: "20px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600, marginBottom: "4px" }}>
            Custo Direto Base (CD)
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a" }}>{reais(custoDireto)}</div>
          <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "6px" }}>
            Materiais + Mão de Obra + Equipamentos
          </div>
        </div>

        {/* Card Valor do BDI em R$ */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            padding: "20px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600, marginBottom: "4px" }}>
            Valor Total do BDI (R$)
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#059669" }}>{reais(valorBdiReais)}</div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>
            Lucro Líquido Estimado: <strong>{reais(valorLucroEstimado)}</strong>
          </div>
        </div>

        {/* Card Preço Final de Venda */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            padding: "20px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600, marginBottom: "4px" }}>
            Preço Global de Venda (PV)
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#1e3a8a" }}>{reais(precoFinalVenda)}</div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>
            Tributos em R$: <strong>{reais(valorTributosEstimado)}</strong> ({tributosTotal.toFixed(2)}%)
          </div>
        </div>
      </div>

      {/* Conteúdo Principal: Painel de Edição de Parâmetros e Detalhamento da Fórmula */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "24px" }}>
        {/* Coluna Esquerda: Parâmetros Editáveis do BDI */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            padding: "24px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              paddingBottom: "12px",
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: 800,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Calculator size={18} color="#E0531A" />
              Parâmetros Analíticos de BDI
            </h3>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Faixas de Referência TCU</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Administração Central */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 600 }}>Administração Central (AC)</span>
                <span style={{ fontWeight: 800, color: "#E0531A" }}>{ac.toFixed(2)}%</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="8.0"
                step="0.1"
                value={ac}
                onChange={(e) => setAc(Number.parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#E0531A" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                <span>Mín TCU: 3.00%</span>
                <span>Médio: 4.00%</span>
                <span>Máx TCU: 5.50%</span>
              </div>
            </div>

            {/* Seguros */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 600 }}>Seguros da Obra (S)</span>
                <span style={{ fontWeight: 800, color: "#E0531A" }}>{s.toFixed(2)}%</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.05"
                value={s}
                onChange={(e) => setS(Number.parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#E0531A" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                <span>Mín TCU: 0.80%</span>
                <span>Médio: 0.80%</span>
                <span>Máx TCU: 1.00%</span>
              </div>
            </div>

            {/* Riscos */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 600 }}>Riscos & Contingências (R)</span>
                <span style={{ fontWeight: 800, color: "#E0531A" }}>{r.toFixed(2)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.05"
                value={r}
                onChange={(e) => setR(Number.parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#E0531A" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                <span>Mín TCU: 0.97%</span>
                <span>Médio: 1.27%</span>
                <span>Máx TCU: 1.27%</span>
              </div>
            </div>

            {/* Garantias */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 600 }}>Garantias Contratuais (G)</span>
                <span style={{ fontWeight: 800, color: "#E0531A" }}>{g.toFixed(2)}%</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.0"
                step="0.05"
                value={g}
                onChange={(e) => setG(Number.parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#E0531A" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                <span>Mín TCU: 0.80%</span>
                <span>Médio: 0.80%</span>
                <span>Máx TCU: 1.00%</span>
              </div>
            </div>

            {/* Despesas Financeiras */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 600 }}>Despesas Financeiras (DF)</span>
                <span style={{ fontWeight: 800, color: "#E0531A" }}>{df.toFixed(2)}%</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.05"
                value={df}
                onChange={(e) => setDf(Number.parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#E0531A" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                <span>Mín TCU: 0.59%</span>
                <span>Médio: 1.23%</span>
                <span>Máx TCU: 1.39%</span>
              </div>
            </div>

            {/* Lucro Bruto Operacional */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 600 }}>Lucro Bruto Operacional (L)</span>
                <span style={{ fontWeight: 800, color: "#059669" }}>{l.toFixed(2)}%</span>
              </div>
              <input
                type="range"
                min="4.0"
                max="12.0"
                step="0.1"
                value={l}
                onChange={(e) => setL(Number.parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#059669" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                <span>Mín TCU: 6.16%</span>
                <span>Médio: 7.40%</span>
                <span>Máx TCU: 8.96%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Coluna Direita: Regime Tributário, SEFAZ-MT e Fórmula Matemática */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Módulo Tributário MT */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                paddingBottom: "12px",
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: 800,
                  color: "#0f172a",
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <ShieldCheck size={18} color="#059669" />
                Matriz Tributária (T) · Mato Grosso
              </h3>
              <span
                style={{
                  background: regimeDesonerado ? "#ecfdf5" : "#f1f5f9",
                  color: regimeDesonerado ? "#047857" : "#475569",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                {regimeDesonerado ? "DESONERADO (CPRB)" : "REGIME NORMAL"}
              </span>
            </div>

            {/* Alternância de Regime Desonerado */}
            <div
              style={{
                background: "#f8fafc",
                borderRadius: "10px",
                padding: "14px",
                marginBottom: "16px",
                border: "1px solid #e2e8f0",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "13px",
                  color: "#0f172a",
                }}
              >
                <input
                  type="checkbox"
                  checked={regimeDesonerado}
                  onChange={(e) => setRegimeDesonerado(e.target.checked)}
                  style={{ width: "18px", height: "18px", accentColor: "#059669" }}
                />
                Aplicar Desoneração da Folha (Lei 12.844/2013 - CPRB 4,50%)
              </label>
              <p style={{ margin: "6px 0 0 28px", fontSize: "12px", color: "#64748b" }}>
                Substitui os 20% de INSS patronal sobre a mão de obra pela alíquota de 4,50% incidente sobre a receita
                bruta faturada da construtora.
              </p>
            </div>

            {/* Grade de Alíquotas */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", display: "block" }}>PIS (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={pis}
                  onChange={(e) => setPis(Number.parseFloat(e.target.value) || 0)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", display: "block" }}>
                  COFINS (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={cofins}
                  onChange={(e) => setCofins(Number.parseFloat(e.target.value) || 0)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", display: "block" }}>
                  ISSQN Cuiabá/MT (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={iss}
                  onChange={(e) => setIss(Number.parseFloat(e.target.value) || 0)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                />
                <small style={{ fontSize: "10px", color: "#94a3b8" }}>Base líquida após dedução de materiais</small>
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", display: "block" }}>
                  CPRB Desoneração (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  disabled={!regimeDesonerado}
                  value={regimeDesonerado ? cprb : 0}
                  onChange={(e) => setCprb(Number.parseFloat(e.target.value) || 0)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                    background: regimeDesonerado ? "#fff" : "#f1f5f9",
                  }}
                />
                <small style={{ fontSize: "10px", color: "#94a3b8" }}>Lei 12.844/13 (Art. 7º)</small>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f1f5f9",
                padding: "10px 14px",
                borderRadius: "8px",
              }}
            >
              <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                Carga Tributária Total sobre Faturamento (T):
              </strong>
              <strong style={{ fontSize: "16px", color: "#0f172a" }}>{tributosTotal.toFixed(2)}%</strong>
            </div>
          </div>

          {/* Demonstração da Fórmula Canônica TCU */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "20px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <h4 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 10px 0", color: "#0f172a" }}>
              Memória Matemática do Acórdão 2622/2013 - TCU
            </h4>
            <div
              style={{
                background: "#f8fafc",
                padding: "12px",
                borderRadius: "8px",
                fontFamily: "monospace",
                fontSize: "13px",
                color: "#1e293b",
                lineHeight: 1.6,
                border: "1px solid #e2e8f0",
              }}
            >
              BDI = [ ((1 + AC + S + R + G) × (1 + DF) × (1 + L)) / (1 - T) ] - 1
              <br />
              BDI = [ ((1 + {(ac / 100).toFixed(4)} + {(s / 100).toFixed(4)} + {(r / 100).toFixed(4)} +{" "}
              {(g / 100).toFixed(4)}) × (1 + {(df / 100).toFixed(4)}) × (1 + {(l / 100).toFixed(4)})) / (1 -{" "}
              {(tributosTotal / 100).toFixed(4)}) ] - 1
              <br />
              BDI = [ {(calculoBdi.numerador ?? 0).toFixed(5)} / {(calculoBdi.denominador ?? 0).toFixed(5)} ] - 1 ={" "}
              <strong style={{ color: "#E0531A" }}>{calculoBdi.bdiPct.toFixed(2)}%</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Seção de Simulação Orçamentária da Obra */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "14px",
          padding: "24px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          marginBottom: "30px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
              Simulação de Aplicação do BDI no Orçamento Executivo
            </h3>
            <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
              Insira o nome do empreendimento e o custo direto apurado com as 24 CPUs e a base SINAPI-MT
            </p>
          </div>
          <Link
            to="/plataforma/propostas-orcamentos-erp"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              color: "#E0531A",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Abrir Módulo de Orçamentos & CPUs <ArrowRight size={16} />
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "16px", marginBottom: "20px" }}>
          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", display: "block", marginBottom: "4px" }}
            >
              Nome da Obra / Empreendimento
            </label>
            <input
              type="text"
              value={nomeObra}
              onChange={(e) => setNomeObra(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                fontWeight: 600,
              }}
            />
          </div>
          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", display: "block", marginBottom: "4px" }}
            >
              Custo Direto Base (R$)
            </label>
            <input
              type="number"
              step="10000"
              value={custoDireto}
              onChange={(e) => setCustoDireto(Number.parseFloat(e.target.value) || 0)}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                fontWeight: 700,
                color: "#0f172a",
              }}
            />
          </div>
        </div>

        {/* Tabela de Decomposição do Preço Global de Venda */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                <th style={{ textAlign: "left", padding: "12px 14px", fontWeight: 700, color: "#475569" }}>
                  Componente Orçamentário
                </th>
                <th style={{ textAlign: "center", padding: "12px 14px", fontWeight: 700, color: "#475569" }}>
                  Taxa / Alíquota
                </th>
                <th style={{ textAlign: "right", padding: "12px 14px", fontWeight: 700, color: "#475569" }}>
                  Valor em Reais (R$)
                </th>
                <th style={{ textAlign: "right", padding: "12px 14px", fontWeight: 700, color: "#475569" }}>
                  % sobre PV
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 14px", fontWeight: 600 }}>
                  Custo Direto (Materiais, Mão de Obra e Insumos)
                </td>
                <td style={{ textAlign: "center", padding: "12px 14px" }}>—</td>
                <td style={{ textAlign: "right", padding: "12px 14px", fontWeight: 700 }}>{reais(custoDireto)}</td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>
                  {((custoDireto / precoFinalVenda) * 100).toFixed(2)}%
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 14px" }}>Administração Central (AC)</td>
                <td style={{ textAlign: "center", padding: "12px 14px" }}>{ac.toFixed(2)}%</td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>{reais(custoDireto * (ac / 100))}</td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>
                  {(((custoDireto * (ac / 100)) / precoFinalVenda) * 100).toFixed(2)}%
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 14px" }}>Seguros, Riscos & Garantias (S + R + G)</td>
                <td style={{ textAlign: "center", padding: "12px 14px" }}>{(s + r + g).toFixed(2)}%</td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>{reais(custoDireto * ((s + r + g) / 100))}</td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>
                  {(((custoDireto * ((s + r + g) / 100)) / precoFinalVenda) * 100).toFixed(2)}%
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 14px" }}>Despesas Financeiras (DF)</td>
                <td style={{ textAlign: "center", padding: "12px 14px" }}>{df.toFixed(2)}%</td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>{reais(custoDireto * (df / 100))}</td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>
                  {(((custoDireto * (df / 100)) / precoFinalVenda) * 100).toFixed(2)}%
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid #f1f5f9", background: "#f0fdf4" }}>
                <td style={{ padding: "12px 14px", fontWeight: 700, color: "#166534" }}>
                  Lucro Bruto Operacional Previsto (L)
                </td>
                <td style={{ textAlign: "center", padding: "12px 14px", fontWeight: 700, color: "#166534" }}>
                  {l.toFixed(2)}%
                </td>
                <td style={{ textAlign: "right", padding: "12px 14px", fontWeight: 800, color: "#166534" }}>
                  {reais(valorLucroEstimado)}
                </td>
                <td style={{ textAlign: "right", padding: "12px 14px", fontWeight: 700, color: "#166534" }}>
                  {l.toFixed(2)}%
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid #f1f5f9", background: "#f8fafc" }}>
                <td style={{ padding: "12px 14px", fontWeight: 600, color: "#334155" }}>
                  Tributos Incidentes (PIS + COFINS + ISSQN + CPRB)
                </td>
                <td style={{ textAlign: "center", padding: "12px 14px", fontWeight: 600 }}>
                  {tributosTotal.toFixed(2)}%
                </td>
                <td style={{ textAlign: "right", padding: "12px 14px", fontWeight: 700 }}>
                  {reais(valorTributosEstimado)}
                </td>
                <td style={{ textAlign: "right", padding: "12px 14px" }}>{tributosTotal.toFixed(2)}%</td>
              </tr>
              <tr style={{ background: "#0b192c", color: "#ffffff", fontWeight: 800 }}>
                <td style={{ padding: "14px", fontSize: "14px" }}>PREÇO TOTAL DE VENDA DA OBRA (PV)</td>
                <td style={{ textAlign: "center", padding: "14px", color: "#E0531A" }}>
                  BDI {calculoBdi.bdiPct.toFixed(2)}%
                </td>
                <td style={{ textAlign: "right", padding: "14px", fontSize: "16px", color: "#E0531A" }}>
                  {reais(precoFinalVenda)}
                </td>
                <td style={{ textAlign: "right", padding: "14px" }}>100.00%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default PainelCalculadoraBdiTcu;
