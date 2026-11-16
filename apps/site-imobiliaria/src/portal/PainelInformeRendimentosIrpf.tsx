import { Printer, ShieldCheck } from "lucide-react";
import { useState } from "react";

interface Props {
  clienteNome: string;
  clienteCpf: string;
  papel: string;
}

export default function PainelInformeRendimentosIrpf({ clienteNome, clienteCpf, papel }: Props) {
  const [anoBase, setAnoBase] = useState("2025");

  const meses = [
    { mes: "Janeiro", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Fevereiro", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Março", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Abril", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Maio", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Junho", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Julho", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Agosto", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Setembro", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Outubro", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Novembro", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
    { mes: "Dezembro", rendimentoBruto: 2450.0, taxaAdm: 245.0, rendimentoTributavel: 2205.0, irrf: 0.0 },
  ];

  const totalBruto = meses.reduce((acc, m) => acc + m.rendimentoBruto, 0);
  const totalTaxaAdm = meses.reduce((acc, m) => acc + m.taxaAdm, 0);
  const totalTributavel = meses.reduce((acc, m) => acc + m.rendimentoTributavel, 0);
  const totalIrrf = meses.reduce((acc, m) => acc + m.irrf, 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* HEADER */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 800,
              background: "#dcfce7",
              color: "#166534",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            <ShieldCheck size={14} /> Receita Federal do Brasil · DIMOB & DIRF
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
            Informe de Rendimentos Financeiros para o IRPF
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
            Comprovante oficial de aluguéis e encargos para a Declaração de Ajuste Anual do Imposto de Renda.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <select
            value={anoBase}
            onChange={(e) => setAnoBase(e.target.value)}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontWeight: 700,
              color: "#0f172a",
              background: "#ffffff",
            }}
          >
            <option value="2025">Ano-Calendário 2025 (Exercício 2026)</option>
            <option value="2024">Ano-Calendário 2024 (Exercício 2025)</option>
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 16px",
              borderRadius: 8,
              border: "none",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Printer size={15} /> Imprimir Informe
          </button>
        </div>
      </div>

      {/* DOCUMENTO PADRÃO RECEITA FEDERAL */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "2px solid #cbd5e1",
          padding: "32px 36px",
          maxWidth: 780,
          margin: "0 auto",
          width: "100%",
          boxSizing: "border-box",
          boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
          lineHeight: 1.6,
          color: "#0f172a",
          fontSize: 13,
        }}
      >
        <div style={{ textAlign: "center", borderBottom: "2px solid #0f172a", paddingBottom: 14, marginBottom: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
            MINISTÉRIO DA FAZENDA · SECRETARIA DA RECEITA FEDERAL DO BRASIL
          </div>
          <h3 style={{ margin: "4px 0", fontSize: 17, fontWeight: 900, textTransform: "uppercase" }}>
            COMPROVANTE DE RENDIMENTOS PAGOS E DE RETENÇÃO DO IMPOSTO DE RENDA NA FONTE
          </h3>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#059669" }}>
            ANO-CALENDÁRIO DE {anoBase} · EXERCÍCIO DE {Number(anoBase) + 1}
          </div>
        </div>

        {/* QUADRO 1: FONTE PAGADORA */}
        <div
          style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0", marginBottom: 14 }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: 4 }}>
            1. Fonte Pagadora / Pessoa Jurídica Administradora
          </div>
          <div>
            <strong>Razão Social:</strong> CASA NOVA NEGÓCIOS IMOBILIÁRIOS LTDA
          </div>
          <div>
            <strong>CNPJ:</strong> 14.285.912/0001-80 · Tangará da Serra - MT
          </div>
        </div>

        {/* QUADRO 2: PESSOA FÍSICA BENEFICIÁRIA */}
        <div
          style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0", marginBottom: 16 }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: 4 }}>
            2. Pessoa Física Beneficiária dos Rendimentos
          </div>
          <div>
            <strong>Nome:</strong> {clienteNome || "Carlos Eduardo Silveira"}
          </div>
          <div>
            <strong>CPF:</strong> {clienteCpf || "456.789.012-34"}
          </div>
        </div>

        {/* QUADRO 3: TABELA ANALÍTICA */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: 6 }}>
            3. Discriminação Mensal dos Rendimentos e Retenções (R$)
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#f1f5f9", borderTop: "1px solid #cbd5e1", borderBottom: "1px solid #cbd5e1" }}>
                <th style={{ padding: "8px 10px", textAlign: "left" }}>Mês</th>
                <th style={{ padding: "8px 10px", textAlign: "right" }}>Rendimento Bruto</th>
                <th style={{ padding: "8px 10px", textAlign: "right" }}>Taxa Adm (Dedução)</th>
                <th style={{ padding: "8px 10px", textAlign: "right" }}>Rend. Tributável</th>
                <th style={{ padding: "8px 10px", textAlign: "right" }}>IRRF Retido</th>
              </tr>
            </thead>
            <tbody>
              {meses.map((m) => (
                <tr key={m.mes} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "6px 10px", fontWeight: 600 }}>{m.mes}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right" }}>
                    {m.rendimentoBruto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </td>
                  <td style={{ padding: "6px 10px", textAlign: "right" }}>
                    {m.taxaAdm.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </td>
                  <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 700 }}>
                    {m.rendimentoTributavel.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </td>
                  <td style={{ padding: "6px 10px", textAlign: "right" }}>
                    {m.irrf.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
              <tr style={{ background: "#ecfdf5", borderTop: "2px solid #059669", fontWeight: 900 }}>
                <td style={{ padding: "8px 10px", color: "#065f46" }}>TOTAIS</td>
                <td style={{ padding: "8px 10px", textAlign: "right", color: "#065f46" }}>
                  {totalBruto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: "8px 10px", textAlign: "right", color: "#065f46" }}>
                  {totalTaxaAdm.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: "8px 10px", textAlign: "right", color: "#065f46" }}>
                  {totalTributavel.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: "8px 10px", textAlign: "right", color: "#065f46" }}>
                  {totalIrrf.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* INFORMAÇÕES COMPLEMENTARES */}
        <div
          style={{
            background: "#f8fafc",
            padding: 12,
            borderRadius: 6,
            border: "1px solid #e2e8f0",
            fontSize: 11,
            color: "#64748b",
          }}
        >
          <div>
            <strong>Informações Complementares:</strong>
          </div>
          <div>
            • Dados transmitidos à Receita Federal do Brasil por meio da Declaração de Informações sobre Atividades
            Imobiliárias (DIMOB).
          </div>
          <div>
            • As taxas de administração e comissões pagas à imobiliária são integralmente dedutíveis do rendimento
            tributável conforme art. 31 do Regulamento do Imposto de Renda.
          </div>
        </div>
      </div>
    </div>
  );
}
