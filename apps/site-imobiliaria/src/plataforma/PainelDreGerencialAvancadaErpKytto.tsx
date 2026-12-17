import { ArrowUpRight, BarChart3, Calendar, Download, Scale } from "lucide-react";
import type React from "react";
import { useId, useState } from "react";

interface PainelDreGerencialAvancadaProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

export const PainelDreGerencialAvancadaErpKytto: React.FC<PainelDreGerencialAvancadaProps> = ({
  empresaAtivaId: _empresaAtivaId = "emp-guimaraes",
  exibirToast,
}) => {
  const [competencia, setCompetencia] = useState("2026-11");
  const [regime, setRegime] = useState<"competencia" | "caixa">("competencia");
  const selectCompetenciaId = useId();
  const selectRegimeId = useId();

  // Dados da DRE Contábil e Gerencial Kytto / Stallone Nutre Sport
  const dadosDre = {
    receitaBruta: 385450.0,
    itensReceita: [
      { rotulo: "1.1 Venda de Materiais de Construção (Loja / Balcão)", valor: 195200.0, av: 50.6 },
      { rotulo: "1.2 Concreto Usinado CCO & Bombeamento (NBR 7212)", valor: 112500.0, av: 29.2 },
      { rotulo: "1.3 Empreitadas Civis & Serviços de Canteiro", valor: 54350.0, av: 14.1 },
      { rotulo: "1.4 Contratos de Locação & Equipamentos", valor: 23400.0, av: 6.1 },
    ],
    deducoes: 41280.0,
    itensDeducoes: [
      { rotulo: "2.1 Tributos sobre Vendas (ICMS-MT, PIS, COFINS, ISS)", valor: 32140.0, av: 8.3 },
      { rotulo: "2.2 Devoluções de Mercadorias e Avarias de Canteiro", valor: 4210.0, av: 1.1 },
      { rotulo: "2.3 Taxas de Intermediação MDR, TEF e Split Pix", valor: 4930.0, av: 1.3 },
    ],
    receitaLiquida: 344170.0, // 100% da Base Líquida
    custos: 182400.0,
    itensCustos: [
      { rotulo: "4.1 CMV - Cimento, Aço, Areia, Brita e Insumos da Usina", valor: 118600.0, av: 34.5 },
      { rotulo: "4.2 CSP - Medições de Empreiteiros e Mão de Obra Direta", valor: 63800.0, av: 18.5 },
    ],
    lucroBruto: 161770.0,
    margemBrutaPct: 47.0,
    despesasOperacionais: 68300.0,
    itensDespesas: [
      { rotulo: "6.1 Pessoal Administrativo, RH e Encargos", valor: 42100.0, av: 12.2 },
      { rotulo: "6.2 Ocupação, Silos, Frotas de Apoio e Logística", valor: 14800.0, av: 4.3 },
      { rotulo: "6.3 Comercial, Marketing Digital e CRM", valor: 6200.0, av: 1.8 },
      { rotulo: "6.4 Despesas Gerais, Softwares e Governança", valor: 5200.0, av: 1.5 },
    ],
    ebitda: 93470.0,
    margemEbitdaPct: 27.2,
    depreciacaoAmortizacao: 8450.0,
    resultadoOperacionalLajir: 85020.0,
    resultadoFinanceiro: -3120.0,
    receitasFinanceiras: 1840.0,
    despesasFinanceiras: 4960.0,
    lucroLiquido: 81900.0,
    margemLiquidaPct: 23.8,
    pontoEquilibrio: {
      valorReais: 163287.0,
      diaAtingimentoMes: 13,
      margemSegurancaPct: 52.6,
      status: "SUPERAVITÁRIO",
    },
  };

  const exportarCsvDre = () => {
    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      "GRUPO;CONTA CONTABIL;VALOR (R$);ANALISE VERTICAL (%)\r\n" +
      `RECEITA BRUTA;1. RECEITA OPERACIONAL BRUTA;${dadosDre.receitaBruta.toFixed(2)};112.0%\r\n` +
      dadosDre.itensReceita.map((i) => `RECEITA BRUTA;${i.rotulo};${i.valor.toFixed(2)};${i.av}%\r\n`).join("") +
      `DEDUCOES;2. DEDUCOES DA RECEITA BRUTA;-${dadosDre.deducoes.toFixed(2)};-${(
        (dadosDre.deducoes / dadosDre.receitaLiquida) * 100
      ).toFixed(1)}%\r\n` +
      `RECEITA LIQUIDA;3. RECEITA OPERACIONAL LIQUIDA;${dadosDre.receitaLiquida.toFixed(2)};100.0%\r\n` +
      `CUSTOS;4. CUSTOS DOS PRODUTOS E SERVICOS;-${dadosDre.custos.toFixed(2)};-${(
        (dadosDre.custos / dadosDre.receitaLiquida) * 100
      ).toFixed(1)}%\r\n` +
      `LUCRO BRUTO;5. LUCRO BRUTO OPERACIONAL;${dadosDre.lucroBruto.toFixed(2)};${dadosDre.margemBrutaPct}%\r\n` +
      `DESPESAS;6. DESPESAS OPERACIONAIS FIXAS;-${dadosDre.despesasOperacionais.toFixed(2)};-${(
        (dadosDre.despesasOperacionais / dadosDre.receitaLiquida) * 100
      ).toFixed(1)}%\r\n` +
      `EBITDA;7. EBITDA (LAJIDA);${dadosDre.ebitda.toFixed(2)};${dadosDre.margemEbitdaPct}%\r\n` +
      `DEPRECIACAO;8. DEPRECIACAO E AMORTIZACAO IN RFB 1700;-${dadosDre.depreciacaoAmortizacao.toFixed(2)};-${(
        (dadosDre.depreciacaoAmortizacao / dadosDre.receitaLiquida) * 100
      ).toFixed(1)}%\r\n` +
      `RESULTADO FINANCEIRO;9. RESULTADO FINANCEIRO LIQUIDO;${dadosDre.resultadoFinanceiro.toFixed(2)};-${(
        (Math.abs(dadosDre.resultadoFinanceiro) / dadosDre.receitaLiquida) * 100
      ).toFixed(1)}%\r\n` +
      `LUCRO LIQUIDO;10. LUCRO LIQUIDO DO EXERCICIO;${dadosDre.lucroLiquido.toFixed(2)};${dadosDre.margemLiquidaPct}%\r\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DRE-Gerencial-Kytto-CasaNossa-${competencia}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (exibirToast) {
      exibirToast("Planilha DRE exportada em CSV com sucesso!", "sucesso");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO DA DRE */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #1e3a8a 100%)",
          color: "#ffffff",
          borderRadius: 12,
          padding: "24px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 4px 12px rgba(9, 30, 58, 0.2)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <BarChart3 size={28} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              DRE Gerencial & Contábil Avançada (CPC / Lei 6.404/76)
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>
            Demonstração de Resultado do Exercício com EBITDA, Ponto de Equilíbrio (Break-Even), Margem de Contribuição
            e Análise Vertical/Horizontal.
          </p>
        </div>

        {/* CONTROLES DO TOPO */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.15)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Calendar size={16} color="#38bdf8" />
            <label htmlFor={selectCompetenciaId} style={{ fontSize: 12, color: "#cbd5e1", fontWeight: 600 }}>
              Competência:
            </label>
            <select
              id={selectCompetenciaId}
              value={competencia}
              onChange={(e) => setCompetencia(e.target.value)}
              style={{
                background: "transparent",
                border: "none",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="2026-11" style={{ color: "#000" }}>
                11/2026 (Novembro Atual)
              </option>
              <option value="2026-10" style={{ color: "#000" }}>
                10/2026 (Outubro Fechado)
              </option>
              <option value="2026-09" style={{ color: "#000" }}>
                09/2026 (Setembro Fechado)
              </option>
            </select>
          </div>

          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.15)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Scale size={16} color="#38bdf8" />
            <label htmlFor={selectRegimeId} style={{ fontSize: 12, color: "#cbd5e1", fontWeight: 600 }}>
              Regime:
            </label>
            <select
              id={selectRegimeId}
              value={regime}
              onChange={(e) => setRegime(e.target.value as "competencia" | "caixa")}
              style={{
                background: "transparent",
                border: "none",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="competencia" style={{ color: "#000" }}>
                Competência (Oficial)
              </option>
              <option value="caixa" style={{ color: "#000" }}>
                Caixa (Financeiro)
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={exportarCsvDre}
            style={{
              background: "#16a34a",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "9px 14px",
              fontWeight: 700,
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 6,
              cursor: "pointer",
            }}
          >
            <Download size={15} />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* CARDS PRINCIPAIS DE PERFORMANCE FINANCEIRA (KPIs) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Receita Líquida (ROL)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            R$ {dadosDre.receitaLiquida.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
            <ArrowUpRight size={14} /> +14.2% vs mês anterior
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>EBITDA (LAJIDA)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            R$ {dadosDre.ebitda.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#0284c7", marginTop: 4, fontWeight: 700 }}>
            Margem EBITDA: {dadosDre.margemEbitdaPct}%
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Lucro Líquido do Mês</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a", marginTop: 4 }}>
            R$ {dadosDre.lucroLiquido.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
            Margem Líquida: {dadosDre.margemLiquidaPct}%
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Ponto de Equilíbrio (Break-Even)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>
            R$ {dadosDre.pontoEquilibrio.valorReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#7c3aed", marginTop: 4, fontWeight: 700 }}>
            Atingido no {dadosDre.pontoEquilibrio.diaAtingimentoMes}º dia útil (Margem Seg:{" "}
            {dadosDre.pontoEquilibrio.margemSegurancaPct}%)
          </div>
        </div>
      </div>

      {/* TABELA ESTRUTURADA DA DRE MULTINÍVEL */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 10,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            padding: "14px 20px",
            background: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
            Estrutura Contábil e Gerencial de Resultados ({competencia})
          </h3>
          <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
            Conformidade CPC 26 / ITG 1000 / Lei Federal 6.404/76
          </span>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #cbd5e1" }}>
              <th style={{ padding: "10px 16px" }}>Grupo / Conta Contábil</th>
              <th style={{ padding: "10px 16px", textAlign: "right" }}>Valor (R$)</th>
              <th style={{ padding: "10px 16px", textAlign: "right" }}>Análise Vertical (AV %)</th>
            </tr>
          </thead>
          <tbody>
            {/* 1. RECEITA OPERACIONAL BRUTA */}
            <tr style={{ background: "#f8fafc", fontWeight: 800, borderTop: "2px solid #e2e8f0" }}>
              <td style={{ padding: "12px 16px", color: "#0f172a" }}>1. RECEITA OPERACIONAL BRUTA</td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#0f172a" }}>
                R$ {dadosDre.receitaBruta.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>112.0%</td>
            </tr>
            {dadosDre.itensReceita.map((item) => (
              <tr key={item.rotulo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "8px 16px 8px 32px", color: "#475569" }}>{item.rotulo}</td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#334155" }}>
                  R$ {item.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#94a3b8" }}>{item.av}%</td>
              </tr>
            ))}

            {/* 2. DEDUÇÕES DA RECEITA */}
            <tr style={{ background: "#fff5f5", fontWeight: 700 }}>
              <td style={{ padding: "10px 16px", color: "#991b1b" }}>2. (-) DEDUÇÕES DA RECEITA BRUTA</td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#991b1b" }}>
                - R$ {dadosDre.deducoes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#991b1b" }}>
                - {((dadosDre.deducoes / dadosDre.receitaLiquida) * 100).toFixed(1)}%
              </td>
            </tr>
            {dadosDre.itensDeducoes.map((item) => (
              <tr key={item.rotulo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "8px 16px 8px 32px", color: "#64748b" }}>{item.rotulo}</td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#dc2626" }}>
                  - R$ {item.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#94a3b8" }}>-{item.av}%</td>
              </tr>
            ))}

            {/* 3. RECEITA OPERACIONAL LÍQUIDA */}
            <tr style={{ background: "#f0f9ff", fontWeight: 800, borderTop: "2px solid #FED7AA" }}>
              <td style={{ padding: "12px 16px", color: "#0369a1" }}>3. (=) RECEITA OPERACIONAL LÍQUIDA (ROL)</td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#0369a1", fontSize: 15 }}>
                R$ {dadosDre.receitaLiquida.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#0369a1", fontWeight: 800 }}>100.0%</td>
            </tr>

            {/* 4. CUSTOS OPERACIONAIS */}
            <tr style={{ background: "#fff7ed", fontWeight: 700 }}>
              <td style={{ padding: "10px 16px", color: "#c2410c" }}>
                4. (-) CUSTOS DAS MERCADORIAS E SERVIÇOS (CMV / CSP)
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#c2410c" }}>
                - R$ {dadosDre.custos.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#c2410c" }}>
                - {((dadosDre.custos / dadosDre.receitaLiquida) * 100).toFixed(1)}%
              </td>
            </tr>
            {dadosDre.itensCustos.map((item) => (
              <tr key={item.rotulo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "8px 16px 8px 32px", color: "#64748b" }}>{item.rotulo}</td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#ea580c" }}>
                  - R$ {item.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#94a3b8" }}>-{item.av}%</td>
              </tr>
            ))}

            {/* 5. LUCRO BRUTO */}
            <tr style={{ background: "#f0fdf4", fontWeight: 800 }}>
              <td style={{ padding: "12px 16px", color: "#15803d" }}>
                5. (=) LUCRO BRUTO OPERACIONAL (Margem: {dadosDre.margemBrutaPct}%)
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#15803d", fontSize: 14 }}>
                R$ {dadosDre.lucroBruto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#15803d", fontWeight: 800 }}>
                {dadosDre.margemBrutaPct}%
              </td>
            </tr>

            {/* 6. DESPESAS OPERACIONAIS */}
            <tr style={{ background: "#fef2f2", fontWeight: 700 }}>
              <td style={{ padding: "10px 16px", color: "#991b1b" }}>6. (-) DESPESAS OPERACIONAIS (FIXAS)</td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#991b1b" }}>
                - R$ {dadosDre.despesasOperacionais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#991b1b" }}>
                - {((dadosDre.despesasOperacionais / dadosDre.receitaLiquida) * 100).toFixed(1)}%
              </td>
            </tr>
            {dadosDre.itensDespesas.map((item) => (
              <tr key={item.rotulo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "8px 16px 8px 32px", color: "#64748b" }}>{item.rotulo}</td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#dc2626" }}>
                  - R$ {item.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: "8px 16px", textAlign: "right", color: "#94a3b8" }}>-{item.av}%</td>
              </tr>
            ))}

            {/* 7. EBITDA */}
            <tr style={{ background: "#FFF7ED", fontWeight: 800, borderTop: "2px solid #7dd3fc" }}>
              <td style={{ padding: "12px 16px", color: "#0369a1" }}>
                7. (=) EBITDA / LAJIDA (Margem EBITDA: {dadosDre.margemEbitdaPct}%)
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#0369a1", fontSize: 16 }}>
                R$ {dadosDre.ebitda.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right", color: "#0369a1", fontWeight: 800 }}>
                {dadosDre.margemEbitdaPct}%
              </td>
            </tr>

            {/* 8. DEPRECIAÇÃO & AMORTIZAÇÃO */}
            <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
              <td style={{ padding: "10px 16px", color: "#475569" }}>
                8. (-) Depreciação e Amortização (Bens Ativos Imobilizados - IN RFB 1700)
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#64748b" }}>
                - R$ {dadosDre.depreciacaoAmortizacao.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#94a3b8" }}>
                - {((dadosDre.depreciacaoAmortizacao / dadosDre.receitaLiquida) * 100).toFixed(1)}%
              </td>
            </tr>

            {/* 9. RESULTADO FINANCEIRO */}
            <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
              <td style={{ padding: "10px 16px", color: "#475569" }}>
                9. (+/-) Resultado Financeiro Líquido (Receitas R$ {dadosDre.receitasFinanceiras.toFixed(2)} - Despesas
                R$ {dadosDre.despesasFinanceiras.toFixed(2)})
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#dc2626" }}>
                - R$ {Math.abs(dadosDre.resultadoFinanceiro).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "10px 16px", textAlign: "right", color: "#94a3b8" }}>
                - {((Math.abs(dadosDre.resultadoFinanceiro) / dadosDre.receitaLiquida) * 100).toFixed(1)}%
              </td>
            </tr>

            {/* 10. LUCRO LÍQUIDO */}
            <tr
              style={{
                background: "linear-gradient(90deg, #15803d 0%, #166534 100%)",
                color: "#ffffff",
                fontWeight: 900,
                borderTop: "3px solid #14532d",
              }}
            >
              <td style={{ padding: "14px 16px", fontSize: 15 }}>
                10. (=) LUCRO LÍQUIDO DO EXERCÍCIO (Margem Líquida: {dadosDre.margemLiquidaPct}%)
              </td>
              <td style={{ padding: "14px 16px", textAlign: "right", fontSize: 18 }}>
                R$ {dadosDre.lucroLiquido.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ padding: "14px 16px", textAlign: "right", fontSize: 15 }}>{dadosDre.margemLiquidaPct}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PainelDreGerencialAvancadaErpKytto;
