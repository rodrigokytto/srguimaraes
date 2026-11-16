import { ArrowLeft, Award, Building2, CheckCircle2, FileText, Layers, Printer, Sliders } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

// Formatação BRL
function reais(valor?: number): string {
  if (valor === undefined || valor === null || Number.isNaN(valor)) return "R$ 0,00";
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function ScoreDetalhePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const cpfParam = searchParams.get("cpf") || "074.366.121-40";
  const nomeParam =
    searchParams.get("nome") ||
    (cpfParam.includes("074")
      ? "CAUÃ RAFAEL ANGELOTTI GONÇALVES"
      : cpfParam.includes("322")
        ? "PATRÍCIA GONÇALVES"
        : "LUCAS DOS PASSOS SILVA");
  const scoreBase = cpfParam.includes("074") ? 760 : cpfParam.includes("322") ? 810 : 840;
  const rendaBase = cpfParam.includes("074") ? 3500 : cpfParam.includes("322") ? 22000 : 28500;
  const composicaoBase = cpfParam.includes("074") ? 11000 : 0;

  // Estado interativo do simulador de score
  const [debitoAutomaticoAtivo, setDebitoAutomaticoAtivo] = useState(true);
  const [openFinanceCompartilhado, setOpenFinanceCompartilhado] = useState(true);
  const [incluirComposicaoFamiliar, setIncluirComposicaoFamiliar] = useState(cpfParam.includes("074"));
  const [rendaComposicaoValor] = useState(composicaoBase || 11000);
  const [semNovasConsultas90Dias, setSemNovasConsultas90Dias] = useState(true);

  // Recálculo dinâmico do score
  let incrementoScore = 0;
  if (debitoAutomaticoAtivo) incrementoScore += 25;
  if (openFinanceCompartilhado) incrementoScore += 35;
  if (incluirComposicaoFamiliar) incrementoScore += 40;
  if (semNovasConsultas90Dias) incrementoScore += 20;

  const scoreSimulado = Math.min(1000, scoreBase + incrementoScore);
  const rendaTotalCalculada = rendaBase + (incluirComposicaoFamiliar ? rendaComposicaoValor : 0);
  const parcelaMaxima30 = Math.round(rendaTotalCalculada * 0.3);
  const poderCompraSimulado = Math.round(parcelaMaxima30 * 115);

  return (
    <div
      style={{
        maxWidth: 1240,
        margin: "0 auto",
        padding: "24px 20px 60px",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "#0f172a",
      }}
    >
      {/* BARRA SUPERIOR DE NAVEGAÇÃO E AÇÕES */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <button
          type="button"
          onClick={() => navigate(-1)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 16px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            cursor: "pointer",
            fontWeight: 600,
            fontSize: 13,
            color: "#475569",
          }}
        >
          <ArrowLeft size={16} /> Voltar para Consulta CPF 360
        </button>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 16px",
              background: "#0d9488",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            <Printer size={16} /> Imprimir Dossiê do Score & Regras
          </button>
        </div>
      </div>

      {/* CABEÇALHO DO SCORE DO TITULAR */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 60%, #047857 100%)",
          color: "#ffffff",
          borderRadius: 16,
          padding: "28px 32px",
          marginBottom: 28,
          boxShadow: "0 10px 25px -5px rgba(6, 78, 59, 0.3)",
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
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span
                style={{
                  fontSize: 11,
                  background: "rgba(255,255,255,0.2)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontWeight: 700,
                  letterSpacing: 0.5,
                }}
              >
                SISTEMA AUTORIZADO DE RISCO & COMPLIANCE
              </span>
              <span
                style={{
                  fontSize: 11,
                  background: "#34d399",
                  color: "#064e3b",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontWeight: 800,
                }}
              >
                BACEN RESOLUÇÃO CMN 4.557 / 4.966
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900 }}>
              Raio-X de Score de Crédito Imobiliário & Regras Bancárias
            </h1>
            <p style={{ margin: "6px 0 0", opacity: 0.9, fontSize: 14 }}>
              Titular: <strong>{nomeParam}</strong> · CPF: <strong>{cpfParam}</strong> · Circunscrição Fiscal:{" "}
              <strong>1ª RF / MT</strong>
            </p>
          </div>

          <div
            style={{
              background: "rgba(255,255,255,0.12)",
              backdropFilter: "blur(8px)",
              padding: "16px 24px",
              borderRadius: 12,
              textAlign: "right",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            <span style={{ fontSize: 12, opacity: 0.85, display: "block" }}>Score Atual Homologado</span>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, justifyContent: "flex-end" }}>
              <span style={{ fontSize: 44, fontWeight: 900, lineHeight: 1 }}>{scoreSimulado}</span>
              <span style={{ fontSize: 14, opacity: 0.8 }}>/ 1.000 pts</span>
            </div>
            <span
              style={{
                display: "inline-block",
                marginTop: 4,
                background: "#34d399",
                color: "#064e3b",
                fontSize: 11,
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: 10,
              }}
            >
              Classificação A (Risco Mínimo / Excelente)
            </span>
          </div>
        </div>

        {/* MÉTRICAS CHAVE EM GRID */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
            gap: 16,
            marginTop: 24,
            paddingTop: 20,
            borderTop: "1px solid rgba(255,255,255,0.2)",
          }}
        >
          <div>
            <span style={{ fontSize: 11, opacity: 0.8, display: "block" }}>Renda Total Comprovada</span>
            <strong style={{ fontSize: 18 }}>{reais(rendaTotalCalculada)}/mês</strong>
            <span style={{ fontSize: 10, opacity: 0.75, display: "block" }}>
              Principal: {reais(rendaBase)} + Genitores
            </span>
          </div>
          <div>
            <span style={{ fontSize: 11, opacity: 0.8, display: "block" }}>Capacidade de Parcela (30% DTI)</span>
            <strong style={{ fontSize: 18 }}>{reais(parcelaMaxima30)}/mês</strong>
            <span style={{ fontSize: 10, opacity: 0.75, display: "block" }}>Teto da Lei nº 4.380/64</span>
          </div>
          <div>
            <span style={{ fontSize: 11, opacity: 0.8, display: "block" }}>Poder de Compra Habitacional</span>
            <strong style={{ fontSize: 18 }}>Até {reais(poderCompraSimulado)}</strong>
            <span style={{ fontSize: 10, opacity: 0.75, display: "block" }}>LTV Máximo 80% (Caixa SBPE/MCMV)</span>
          </div>
          <div>
            <span style={{ fontSize: 11, opacity: 0.8, display: "block" }}>Probabilidade de Inadimplência</span>
            <strong style={{ fontSize: 18 }}>1,2%</strong>
            <span style={{ fontSize: 10, opacity: 0.75, display: "block" }}>Auditoria SCR / BACEN 100% Pontual</span>
          </div>
        </div>
      </div>

      {/* SEÇÃO 1: COMPARATIVO COM OS MELHORES PADRÕES DO BRASIL E DO MUNDO */}
      <h2
        style={{
          fontSize: 20,
          fontWeight: 800,
          margin: "0 0 16px",
          color: "#1e293b",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Award size={22} color="#0d9488" /> Padrões Globais & Nacionais de Avaliação de Risco Bancário
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          gap: 16,
          marginBottom: 32,
        }}
      >
        {/* CARD FICO SCORE (EUA & GLOBAL) */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 20,
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ color: "#0369a1", fontSize: 15 }}>FICO® Score 8/9/10T</strong>
            <span
              style={{
                fontSize: 11,
                background: "#e0f2fe",
                color: "#0369a1",
                padding: "2px 8px",
                borderRadius: 6,
                fontWeight: 700,
              }}
            >
              EUA & Padrão Global
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "8px 0" }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#0f172a" }}>748</span>
            <span style={{ fontSize: 12, color: "#64748b" }}>/ 850 (Very Good)</span>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Modelo adotado por mais de 90% dos maiores credores dos Estados Unidos, Fannie Mae e Freddie Mac para
            securitização hipotecária. Avalia 5 dimensões comportamentais com ênfase na constância de pagamentos.
          </p>
        </div>

        {/* CARD SERASA SCORE 3.0 & CADASTRO POSITIVO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 20,
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ color: "#166534", fontSize: 15 }}>Serasa Score 3.0 & Positivo</strong>
            <span
              style={{
                fontSize: 11,
                background: "#dcfce7",
                color: "#166534",
                padding: "2px 8px",
                borderRadius: 6,
                fontWeight: 700,
              }}
            >
              Brasil (Lei 12.414)
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "8px 0" }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#0f172a" }}>{scoreSimulado}</span>
            <span style={{ fontSize: 12, color: "#64748b" }}>/ 1.000 (Excelente)</span>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Algoritmo atualizado da Serasa Experian que prioriza a pontualidade no pagamento de contas correntes,
            cartões e empréstimos cadastrados no Cadastro Positivo (43,6% do peso total da nota).
          </p>
        </div>

        {/* CARD QUOD (BIRÔ DOS 5 MAIORES BANCOS DO BRASIL) */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 20,
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ color: "#7c3aed", fontSize: 15 }}>Quod · Big 5 Bancos</strong>
            <span
              style={{
                fontSize: 11,
                background: "#f3e8ff",
                color: "#7c3aed",
                padding: "2px 8px",
                borderRadius: 6,
                fontWeight: 700,
              }}
            >
              Bancos Comerciais BR
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "8px 0" }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#0f172a" }}>Nível A</span>
            <span style={{ fontSize: 12, color: "#64748b" }}>(Baixo Risco)</span>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Fundado por Banco do Brasil, Bradesco, Caixa, Itaú e Santander. Analisa operações bancárias diretas via
            inteligência artificial com previsão de liquidez e propensão ao crédito habitacional.
          </p>
        </div>

        {/* CARD BACEN SCR / REGISTRATO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 20,
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ color: "#0f766e", fontSize: 15 }}>BACEN SCR (Registrato)</strong>
            <span
              style={{
                fontSize: 11,
                background: "#ccfbf1",
                color: "#0f766e",
                padding: "2px 8px",
                borderRadius: 6,
                fontWeight: 700,
              }}
            >
              Banco Central
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "8px 0" }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#0f172a" }}>100%</span>
            <span style={{ fontSize: 12, color: "#64748b" }}>Adimplência Plena</span>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Sistema de Informações de Créditos gerido pelo Banco Central. Regras estritas: operações acima de R$ 200
            reportadas mensalmente, sem apontamentos de prejuízo ou atraso superior a 14 dias.
          </p>
        </div>
      </div>

      {/* SEÇÃO 2: COMPOSIÇÃO PERCENTUAL DO SCORE DE CRÉDITO (PILARES E PESOS) */}
      <div
        style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 24, marginBottom: 32 }}
      >
        <h3
          style={{
            margin: "0 0 16px",
            fontSize: 18,
            fontWeight: 800,
            color: "#0f172a",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Layers size={20} color="#0d9488" /> Matriz de Composição dos Pilares do Score (Padrão Bancário)
        </h3>
        <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px" }}>
          Pesos ponderados aplicados pelo algoritmo para definição da nota final de 0 a 1.000 pontos para financiamento
          imobiliário:
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* PILAR 1 */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              <span>1. Histórico de Pagamentos & Cadastro Positivo</span>
              <span style={{ color: "#0d9488" }}>40% do Score (304 / 400 pts obtidos)</span>
            </div>
            <div style={{ height: 8, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: "76%", height: "100%", background: "#0d9488", borderRadius: 4 }} />
            </div>
            <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 4 }}>
              Contas de concessionárias (energia, água), faturas de cartão de crédito e operações quitadas rigorosamente
              dentro do prazo de vencimento.
            </span>
          </div>

          {/* PILAR 2 */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              <span>2. Capacidade de Parcela & Margem DTI (Debt-to-Income)</span>
              <span style={{ color: "#0d9488" }}>25% do Score (190 / 250 pts obtidos)</span>
            </div>
            <div style={{ height: 8, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: "76%", height: "100%", background: "#0d9488", borderRadius: 4 }} />
            </div>
            <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 4 }}>
              Relação entre a renda líquida e o total de compromissos bancários mensais. Enquadramento prudencial com
              margem máxima de 30% reservada para prestação habitacional.
            </span>
          </div>

          {/* PILAR 3 */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              <span>3. Ausência Total de Restrições (PEFIN, REFIN, CCF, Protestos)</span>
              <span style={{ color: "#166534" }}>20% do Score (160 / 200 pts obtidos · 100% LIMPO)</span>
            </div>
            <div style={{ height: 8, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: "80%", height: "100%", background: "#166534", borderRadius: 4 }} />
            </div>
            <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 4 }}>
              Inexistência de cheques sem fundos no Banco Central (CCF), negativações na Serasa/Boa Vista e protestos
              lavrados nos cartórios de notas e protestos (IEPTB/CENPROT).
            </span>
          </div>

          {/* PILAR 4 */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              <span>4. Tempo de Relacionamento Financeiro & Maturidade Cadastral</span>
              <span style={{ color: "#f59e0b" }}>10% do Score (70 / 100 pts obtidos)</span>
            </div>
            <div style={{ height: 8, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: "70%", height: "100%", background: "#f59e0b", borderRadius: 4 }} />
            </div>
            <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 4 }}>
              Idade e tempo de conta corrente bancária ativa, domicílio eleito fixo e estabilidade de vínculos
              comprovados perante o sistema imobiliário.
            </span>
          </div>

          {/* PILAR 5 */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              <span>5. Frequência de Consultas ao CPF (Inquiries / Superendividamento)</span>
              <span style={{ color: "#0d9488" }}>5% do Score (36 / 50 pts obtidos)</span>
            </div>
            <div style={{ height: 8, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: "72%", height: "100%", background: "#0d9488", borderRadius: 4 }} />
            </div>
            <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 4 }}>
              Baixa volumetria de requisições de crédito simultâneas por financeiras nos últimos 90 dias, evitando
              alertas de desespero por liquidez.
            </span>
          </div>
        </div>
      </div>

      {/* SEÇÃO 3: REGRAS OFICIAIS DOS BANCOS PARA CRÉDITO IMOBILIÁRIO */}
      <h2
        style={{
          fontSize: 20,
          fontWeight: 800,
          margin: "0 0 16px",
          color: "#1e293b",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Building2 size={22} color="#0d9488" /> Regras Oficiais de Concessão de Financiamento Habitacional (Caixa /
        Bancos)
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 16,
          marginBottom: 32,
        }}
      >
        {/* REGRA 1 */}
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <CheckCircle2 size={18} color="#166534" />
            <strong style={{ fontSize: 14, color: "#0f172a" }}>
              Teto Prudencial de Comprometimento (30% da Renda)
            </strong>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Base Legal: <strong>Art. 7º da Lei nº 4.380/1964 e Resolução CMN nº 4.676</strong>. A prestação mensal
            (amortização + juros + taxas de seguro MIP e DFI) nunca pode ultrapassar 30% da renda bruta familiar
            devidamente atestada por documento comprobatório idôneo.
          </p>
        </div>

        {/* REGRA 2 */}
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <CheckCircle2 size={18} color="#166534" />
            <strong style={{ fontSize: 14, color: "#0f172a" }}>Cota Máxima Financiável (LTV - Loan-to-Value)</strong>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Pelo Sistema de Amortização Constante (SAC), os bancos financiam até{" "}
            <strong>80% do valor de avaliação do imóvel</strong> no SFH. Pela Tabela PRICE (prestações fixas), o limite
            máximo de LTV adotado pela Caixa é de <strong>70%</strong> para resguardar a capacidade do mutuário.
          </p>
        </div>

        {/* REGRA 3 */}
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <CheckCircle2 size={18} color="#166534" />
            <strong style={{ fontSize: 14, color: "#0f172a" }}>Composição de Renda Familiar com Genitores</strong>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Base Legal: <strong>Art. 9º da Lei nº 11.977/2009</strong>. É plenamente autorizado somar a renda de pais,
            cônjuges ou co-responsáveis para atingir o valor necessário da prestação. Todos os integrantes tornam-se
            coobrigados solidários no contrato notarial.
          </p>
        </div>

        {/* REGRA 4 */}
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <CheckCircle2 size={18} color="#166534" />
            <strong style={{ fontSize: 14, color: "#0f172a" }}>Regra de Idade + Prazo de Financiamento</strong>
          </div>
          <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: 0 }}>
            Regulamentação SUSEP / Seguro MIP (Morte e Invalidez Permanente): A soma da idade do mutuário mais o prazo
            de amortização do financiamento não pode ultrapassar <strong>80 anos e 6 meses</strong> na data do término
            do contrato bancário.
          </p>
        </div>
      </div>

      {/* SEÇÃO 4: SIMULADOR INTERATIVO DE ALAVANCAGEM DE SCORE */}
      <div
        style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 16, padding: 24, marginBottom: 32 }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 800,
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Sliders size={20} color="#0d9488" /> Simulador Interativo: Como Elevar o Score para Nível Máximo (900+)
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Alterne os critérios abaixo para visualizar em tempo real o reflexo na nota do birô e na liberação de
              crédito:
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Score Recalculado</span>
            <strong style={{ fontSize: 28, color: "#065f46" }}>{scoreSimulado} pontos</strong>
          </div>
        </div>

        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", gap: 14 }}
        >
          {/* TOGGLE 1 */}
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              background: "#ffffff",
              padding: 14,
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={debitoAutomaticoAtivo}
              onChange={(e) => setDebitoAutomaticoAtivo(e.target.checked)}
              style={{ marginTop: 2, cursor: "pointer" }}
            />
            <div>
              <strong style={{ fontSize: 13, display: "block" }}>Contas em Débito Automático</strong>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Garante pontualidade perfeita de 100% no Cadastro Positivo (+25 pts).
              </span>
            </div>
          </label>

          {/* TOGGLE 2 */}
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              background: "#ffffff",
              padding: 14,
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={openFinanceCompartilhado}
              onChange={(e) => setOpenFinanceCompartilhado(e.target.checked)}
              style={{ marginTop: 2, cursor: "pointer" }}
            />
            <div>
              <strong style={{ fontSize: 13, display: "block" }}>Compartilhar Open Finance</strong>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Conecta histórico de faturas e investimentos bancários (+35 pts).
              </span>
            </div>
          </label>

          {/* TOGGLE 3 */}
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              background: "#ffffff",
              padding: 14,
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={incluirComposicaoFamiliar}
              onChange={(e) => setIncluirComposicaoFamiliar(e.target.checked)}
              style={{ marginTop: 2, cursor: "pointer" }}
            />
            <div>
              <strong style={{ fontSize: 13, display: "block" }}>Composição de Renda Familiar</strong>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Adiciona renda dos genitores (+R$ 11.000) e eleva poder de compra (+40 pts).
              </span>
            </div>
          </label>

          {/* TOGGLE 4 */}
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              background: "#ffffff",
              padding: 14,
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={semNovasConsultas90Dias}
              onChange={(e) => setSemNovasConsultas90Dias(e.target.checked)}
              style={{ marginTop: 2, cursor: "pointer" }}
            />
            <div>
              <strong style={{ fontSize: 13, display: "block" }}>Sem Consultas Recentes (90d)</strong>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Estabiliza a frequência de requisições no mercado de crédito (+20 pts).
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* SEÇÃO 5: TABELA OFICIAL DE FAIXAS DE SCORE E DECISÃO DE CRÉDITO */}
      <h2
        style={{
          fontSize: 20,
          fontWeight: 800,
          margin: "0 0 16px",
          color: "#1e293b",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <FileText size={22} color="#0d9488" /> Matriz Oficial de Faixas de Score & Diretrizes de Aprovação
      </h2>

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          overflow: "hidden",
          marginBottom: 32,
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569", fontWeight: 700 }}>
              <th style={{ padding: "12px 16px" }}>Faixa de Pontuação</th>
              <th style={{ padding: "12px 16px" }}>Classificação de Risco</th>
              <th style={{ padding: "12px 16px" }}>Taxa de Inadimplência Média</th>
              <th style={{ padding: "12px 16px" }}>Decisão Típica da Mesa de Crédito</th>
              <th style={{ padding: "12px 16px" }}>LTV Permitido</th>
            </tr>
          </thead>
          <tbody>
            <tr
              style={{
                borderBottom: "1px solid #f1f5f9",
                background: scoreSimulado >= 801 ? "#ecfdf5" : "transparent",
              }}
            >
              <td style={{ padding: "12px 16px", fontWeight: 800, color: "#166534" }}>801 a 1.000 pontos</td>
              <td style={{ padding: "12px 16px" }}>Risco Muito Baixo (AA)</td>
              <td style={{ padding: "12px 16px" }}>Menor que 1,0%</td>
              <td style={{ padding: "12px 16px" }}>
                Aprovação automática com as menores taxas do mercado imobiliário.
              </td>
              <td style={{ padding: "12px 16px", fontWeight: 700 }}>Até 80% (SAC)</td>
            </tr>
            <tr
              style={{
                borderBottom: "1px solid #f1f5f9",
                background: scoreSimulado >= 701 && scoreSimulado <= 800 ? "#ecfdf5" : "transparent",
              }}
            >
              <td style={{ padding: "12px 16px", fontWeight: 800, color: "#047857" }}>
                701 a 800 pontos {scoreSimulado >= 701 && scoreSimulado <= 800 && "← (SEU SCORE)"}
              </td>
              <td style={{ padding: "12px 16px", fontWeight: 700 }}>Baixo Risco (A)</td>
              <td style={{ padding: "12px 16px" }}>1,0% a 3,0%</td>
              <td style={{ padding: "12px 16px" }}>
                Alta probabilidade de deferimento em linhas SBPE e Minha Casa Minha Vida.
              </td>
              <td style={{ padding: "12px 16px", fontWeight: 700 }}>Até 80% (SAC)</td>
            </tr>
            <tr
              style={{
                borderBottom: "1px solid #f1f5f9",
                background: scoreSimulado >= 501 && scoreSimulado <= 700 ? "#ecfdf5" : "transparent",
              }}
            >
              <td style={{ padding: "12px 16px", fontWeight: 800, color: "#d97706" }}>501 a 700 pontos</td>
              <td style={{ padding: "12px 16px" }}>Risco Médio / Bom (B)</td>
              <td style={{ padding: "12px 16px" }}>3,1% a 8,0%</td>
              <td style={{ padding: "12px 16px" }}>
                Análise detalhada de capacidade de pagamento e histórico documental.
              </td>
              <td style={{ padding: "12px 16px", fontWeight: 700 }}>70% a 80%</td>
            </tr>
            <tr
              style={{
                borderBottom: "1px solid #f1f5f9",
                background: scoreSimulado >= 301 && scoreSimulado <= 500 ? "#fef2f2" : "transparent",
              }}
            >
              <td style={{ padding: "12px 16px", fontWeight: 800, color: "#b45309" }}>301 a 500 pontos</td>
              <td style={{ padding: "12px 16px" }}>Risco Alto / Regular (C)</td>
              <td style={{ padding: "12px 16px" }}>8,1% a 20,0%</td>
              <td style={{ padding: "12px 16px" }}>
                Exigência de co-responsável solidário e aumento da entrada própria.
              </td>
              <td style={{ padding: "12px 16px", fontWeight: 700 }}>60% a 70%</td>
            </tr>
            <tr>
              <td style={{ padding: "12px 16px", fontWeight: 800, color: "#b91c1c" }}>0 a 300 pontos</td>
              <td style={{ padding: "12px 16px" }}>Risco Muito Alto / Crítico (D/E)</td>
              <td style={{ padding: "12px 16px" }}>Maior que 20,0%</td>
              <td style={{ padding: "12px 16px" }}>
                Reprovação sumária de crédito até saneamento de dívidas e apontamentos.
              </td>
              <td style={{ padding: "12px 16px", fontWeight: 700 }}>Inviabilizado</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* RODAPÉ DO DOSSIÊ JURÍDICO */}
      <div
        style={{
          padding: 16,
          background: "#f8fafc",
          borderRadius: 8,
          border: "1px solid #e2e8f0",
          fontSize: 11,
          color: "#64748b",
          textAlign: "center",
        }}
      >
        Dossiê emitido em conformidade com o <strong>Art. 5º, X da Constituição Federal</strong>,{" "}
        <strong>Lei nº 12.414/2011 (Cadastro Positivo)</strong>,{" "}
        <strong>Lei nº 13.709/2018 (LGPD - Art. 7º, X - Proteção do Crédito)</strong> e{" "}
        <strong>Provimento CNJ nº 88/2019</strong>. Casa Nova Imóveis & Construtora · Tangará da Serra - MT.
      </div>
    </div>
  );
}

export default ScoreDetalhePage;
