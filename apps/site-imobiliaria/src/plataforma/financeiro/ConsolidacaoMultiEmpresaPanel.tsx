import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  DollarSign,
  FileSpreadsheet,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../../lib/formato";
import type { EmpresaGrupo } from "./types";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

const EMPRESAS_GRUPO: EmpresaGrupo[] = [
  {
    id: "emp-01",
    codigo: "001",
    nome: "Gama Negócios Imobiliários (Matriz)",
    razaoSocial: "Gama Negócios Imobiliários Ltda",
    cnpj: "34.821.904/0001-44",
    inscricaoEstadual: "13.489.120-1",
    inscricaoMunicipal: "88.910",
    municipio: "Tangará da Serra",
    uf: "MT",
    tipo: "matriz",
    cor: "#059669",
    saldoTotal: 425310.44,
    receitaMes: 184500.0,
    despesaMes: 89400.0,
    ebitda: 95100.0,
  },
  {
    id: "emp-02",
    codigo: "002",
    nome: "Gama Soluções Financeiras & Consórcios (BACEN)",
    razaoSocial: "Gama Soluções Financeiras & Consórcios Ltda",
    cnpj: "34.821.904/0002-25",
    inscricaoEstadual: "13.512.980-4",
    inscricaoMunicipal: "91.220",
    municipio: "Tangará da Serra",
    uf: "MT",
    tipo: "filial",
    cor: "#0284c7",
    saldoTotal: 680450.0,
    receitaMes: 340000.0,
    despesaMes: 245000.0,
    ebitda: 95000.0,
  },
  {
    id: "emp-03",
    codigo: "003",
    nome: "Gama Participações & Holding",
    razaoSocial: "Gama Participações & Holding Patrimonial S/A",
    cnpj: "34.821.904/0003-06",
    inscricaoEstadual: "ISENTO",
    inscricaoMunicipal: "94.331",
    municipio: "Tangará da Serra",
    uf: "MT",
    tipo: "controlada",
    cor: "#d97706",
    saldoTotal: 98400.2,
    receitaMes: 76200.0,
    despesaMes: 41800.0,
    ebitda: 34400.0,
  },
  {
    id: "emp-04",
    codigo: "004",
    nome: "Gama Administração de Bens Próprios & Locações",
    razaoSocial: "Gama Gestão e Administração de Bens Próprios SPE",
    cnpj: "34.821.904/0004-90",
    inscricaoEstadual: "13.601.442-9",
    inscricaoMunicipal: "98.104",
    municipio: "Tangará da Serra",
    uf: "MT",
    tipo: "filial",
    cor: "#7c3aed",
    saldoTotal: 142100.8,
    receitaMes: 112800.0,
    despesaMes: 84300.0,
    ebitda: 28500.0,
  },
];

interface TransacaoIntercompany {
  id: string;
  data: string;
  empresaOrigem: string;
  empresaDestino: string;
  natureza: string;
  descricao: string;
  valor: number;
  status: "eliminado_consolidado";
}

const TRANSACOES_INTERCOMPANY: TransacaoIntercompany[] = [
  {
    id: "inter-01",
    data: "05/11/2026",
    empresaOrigem: "Gama Soluções Financeiras & Consórcios (BACEN)",
    empresaDestino: "Gama Negócios Imobiliários (Matriz)",
    natureza: "Aluguel da Sala Comercial e Canteiro Matriz",
    descricao: "Locação interna do espaço corporativo na Av. Brasil, Tangará da Serra.",
    valor: 5500.0,
    status: "eliminado_consolidado",
  },
  {
    id: "inter-02",
    data: "08/11/2026",
    empresaOrigem: "Gama Soluções Financeiras & Consórcios (BACEN)",
    empresaDestino: "Gama Participações & Holding",
    natureza: "Subcontratação Técnica de Pintura e NR-10",
    descricao: "Medição de serviços elétricos prestados na Obra Residencial Jardim Europa.",
    valor: 12800.0,
    status: "eliminado_consolidado",
  },
  {
    id: "inter-03",
    data: "12/11/2026",
    empresaOrigem: "Gama Soluções Financeiras & Consórcios (BACEN)",
    empresaDestino: "Gama Administração de Bens Próprios & Locações",
    natureza: "Fornecimento de Tintas e Argamassa a Custo",
    descricao: "Transferência de materiais do estoque central para canteiro de obras.",
    valor: 8900.0,
    status: "eliminado_consolidado",
  },
];

export default function ConsolidacaoMultiEmpresaPanel({ toast }: Props) {
  const [empresaSelecionadaId, setEmpresaSelecionadaId] = useState<string>("consolidado");
  const [ocultarIntercompany, setOcultarIntercompany] = useState(true);

  // Totais
  const totalReceitasSomadas = useMemo(() => EMPRESAS_GRUPO.reduce((acc, e) => acc + e.receitaMes, 0), []);
  const totalDespesasSomadas = useMemo(() => EMPRESAS_GRUPO.reduce((acc, e) => acc + e.despesaMes, 0), []);
  const totalIntercompany = useMemo(() => TRANSACOES_INTERCOMPANY.reduce((acc, t) => acc + t.valor, 0), []);

  const receitaConsolidada = totalReceitasSomadas - (ocultarIntercompany ? totalIntercompany : 0);
  const despesaConsolidada = totalDespesasSomadas - (ocultarIntercompany ? totalIntercompany : 0);
  const ebitdaConsolidado = receitaConsolidada - despesaConsolidada;
  const saldoTotalBancario = useMemo(() => EMPRESAS_GRUPO.reduce((acc, e) => acc + e.saldoTotal, 0), []);

  const handleExportarBalanceteConsolidado = () => {
    const cabecalho = [
      "Código",
      "Empresa",
      "CNPJ",
      "Município / UF",
      "Saldo em Contas",
      "Receitas do Mês",
      "Despesas do Mês",
      "EBITDA",
    ];
    const linhas = EMPRESAS_GRUPO.map((e) =>
      [
        `"${e.codigo}"`,
        `"${e.nome}"`,
        `"${e.cnpj}"`,
        `"${e.municipio}/${e.uf}"`,
        e.saldoTotal.toFixed(2).replace(".", ","),
        e.receitaMes.toFixed(2).replace(".", ","),
        e.despesaMes.toFixed(2).replace(".", ","),
        e.ebitda.toFixed(2).replace(".", ","),
      ].join(";"),
    );

    const resumo = [
      "",
      `"TOTAL SOMADO";"";"";"";"${saldoTotalBancario.toFixed(2).replace(".", ",")}";"${totalReceitasSomadas.toFixed(2).replace(".", ",")}";"${totalDespesasSomadas.toFixed(2).replace(".", ",")}";"${(totalReceitasSomadas - totalDespesasSomadas).toFixed(2).replace(".", ",")}"`,
      `"(-) ELIMINAÇÕES INTERCOMPANY";"";"";"";"0,00";"-${totalIntercompany.toFixed(2).replace(".", ",")}";"-${totalIntercompany.toFixed(2).replace(".", ",")}";"0,00"`,
      `"= CONSOLIDADO LÍQUIDO DO GRUPO";"";"";"";"${saldoTotalBancario.toFixed(2).replace(".", ",")}";"${receitaConsolidada.toFixed(2).replace(".", ",")}";"${despesaConsolidada.toFixed(2).replace(".", ",")}";"${ebitdaConsolidado.toFixed(2).replace(".", ",")}"`,
    ].join("\n");

    const csvContent = `\uFEFF${cabecalho.join(";")}\n${linhas.join("\n")}\n${resumo}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `balancete_consolidado_grupo_casanova_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast?.("Balancete Consolidado Multi-Empresa exportado com sucesso em Excel (.csv formatado)!");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* BANNER INSTITUCIONAL MULTI-EMPRESA */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0369a1 100%)",
          color: "#ffffff",
          padding: "26px 30px",
          borderRadius: 16,
          boxShadow: "0 8px 24px rgba(15, 23, 42, 0.4)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 20,
        }}
      >
        <div style={{ maxWidth: 780 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "4px 10px",
                borderRadius: 20,
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Building2 size={13} /> CONSOLIDAÇÃO MULTI-EMPRESA & RLS
            </span>
            <span
              style={{
                background: "rgba(255,255,255,0.15)",
                fontSize: 11,
                fontWeight: 600,
                padding: "4px 10px",
                borderRadius: 20,
              }}
            >
              4 Unidades de Negócio · Tangará da Serra - MT
            </span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 900, margin: "0 0 8px", color: "#ffffff" }}>
            Consolidação Financeira & Contábil do Grupo Gama Patrimonial
          </h2>
          <p style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.6, margin: 0 }}>
            Visão unificada das 4 empresas do grupo com expurgo contábil automático de transações intercompany
            (eliminação de receitas e despesas entre filiais), DRE consolidada e balancete contábil integrado.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={handleExportarBalanceteConsolidado}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#ffffff",
              color: "#0f172a",
              border: "none",
              padding: "11px 18px",
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            }}
          >
            <FileSpreadsheet size={16} color="#059669" />
            Exportar Balancete Consolidado
          </button>
        </div>
      </div>

      {/* SELETOR DE ESCOPO: GRUPO OU EMPRESA ESPECÍFICA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          padding: "14px 20px",
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#475569", marginRight: 6 }}>Selecione o Escopo:</span>
          <button
            type="button"
            onClick={() => setEmpresaSelecionadaId("consolidado")}
            style={{
              background: empresaSelecionadaId === "consolidado" ? "#0f172a" : "#f1f5f9",
              color: empresaSelecionadaId === "consolidado" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: 20,
              padding: "8px 16px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Building2 size={14} /> 🏢 Visão Consolidada do Grupo (Todas)
          </button>

          {EMPRESAS_GRUPO.map((emp) => (
            <button
              key={emp.id}
              type="button"
              onClick={() => setEmpresaSelecionadaId(emp.id)}
              style={{
                background: empresaSelecionadaId === emp.id ? emp.cor : "#f1f5f9",
                color: empresaSelecionadaId === emp.id ? "#ffffff" : "#475569",
                border: "none",
                borderRadius: 20,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: empresaSelecionadaId === emp.id ? 700 : 500,
                cursor: "pointer",
              }}
            >
              {emp.nome}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={ocultarIntercompany}
              onChange={(e) => {
                setOcultarIntercompany(e.target.checked);
                toast?.(
                  e.target.checked
                    ? "Eliminações intercompany ativadas no consolidado."
                    : "Exibindo valores brutos sem eliminações intercompany.",
                );
              }}
            />
            Expurgar Operações Intercompany
          </label>
        </div>
      </div>

      {/* 4 CARDS DE CONSOLIDAÇÃO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "#64748b", fontWeight: 700 }}>DISPONIBILIDADE CONSOLIDADA</span>
            <DollarSign size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", marginTop: 8 }}>
            {reais(saldoTotalBancario)}
          </div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 600 }}>
            Soma dos saldos de todas as 4 empresas
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "#64748b", fontWeight: 700 }}>RECEITA LÍQUIDA CONSOLIDADA</span>
            <ArrowUpRight size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7", marginTop: 8 }}>
            {reais(receitaConsolidada)}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
            Bruto: {reais(totalReceitasSomadas)} {ocultarIntercompany && `(-${reais(totalIntercompany)} intercompany)`}
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "#64748b", fontWeight: 700 }}>DESPESAS OPERACIONAIS</span>
            <ArrowDownLeft size={18} color="#dc2626" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#dc2626", marginTop: 8 }}>
            {reais(despesaConsolidada)}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Custos diretos, fornecedores e obras</div>
        </div>

        <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "#64748b", fontWeight: 700 }}>EBITDA DO GRUPO</span>
            <TrendingUp size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#059669", marginTop: 8 }}>
            {reais(ebitdaConsolidado)}
          </div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 700 }}>
            Margem EBITDA: {((ebitdaConsolidado / receitaConsolidada) * 100).toFixed(1)}% do faturamento
          </div>
        </div>
      </div>

      {/* GRADE DAS EMPRESAS DO GRUPO COM CONTRIBUIÇÃO AO EBITDA */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Desempenho por Unidade de Negócio & Empresa Controlada
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              Dados societários, saldo financeiro em caixa e resultado operacional por CNPJ.
            </p>
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "#059669",
              background: "#ecfdf5",
              padding: "4px 10px",
              borderRadius: 12,
            }}
          >
            <ShieldCheck size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
            Isolamento RLS por Tenant Ativo
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "#f8fafc",
                  textAlign: "left",
                  color: "#64748b",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <th style={{ padding: "12px 18px" }}>EMPRESA DO GRUPO</th>
                <th style={{ padding: "12px 18px" }}>CNPJ & INSCRIÇÕES</th>
                <th style={{ padding: "12px 18px", textAlign: "right" }}>SALDO BANCÁRIO</th>
                <th style={{ padding: "12px 18px", textAlign: "right" }}>RECEITAS (MÊS)</th>
                <th style={{ padding: "12px 18px", textAlign: "right" }}>DESPESAS (MÊS)</th>
                <th style={{ padding: "12px 18px", textAlign: "right" }}>EBITDA</th>
                <th style={{ padding: "12px 18px", textAlign: "center" }}>CONTRIBUIÇÃO</th>
              </tr>
            </thead>
            <tbody>
              {EMPRESAS_GRUPO.map((emp) => {
                const pct = ((emp.ebitda / ebitdaConsolidado) * 100).toFixed(1);
                return (
                  <tr
                    key={emp.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: empresaSelecionadaId === emp.id ? "#f0fdf4" : "transparent",
                    }}
                  >
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: emp.cor }} />
                        <div>
                          <strong style={{ color: "#0f172a", fontSize: 14 }}>{emp.nome}</strong>
                          <div style={{ fontSize: 12, color: "#64748b" }}>{emp.razaoSocial}</div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: "14px 18px", color: "#475569" }}>
                      <div>
                        CNPJ: <strong>{emp.cnpj}</strong>
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        IE: {emp.inscricaoEstadual} · IM: {emp.inscricaoMunicipal}
                      </div>
                    </td>

                    <td style={{ padding: "14px 18px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                      {reais(emp.saldoTotal)}
                    </td>

                    <td style={{ padding: "14px 18px", textAlign: "right", fontWeight: 700, color: "#0284c7" }}>
                      {reais(emp.receitaMes)}
                    </td>

                    <td style={{ padding: "14px 18px", textAlign: "right", fontWeight: 700, color: "#dc2626" }}>
                      {reais(emp.despesaMes)}
                    </td>

                    <td style={{ padding: "14px 18px", textAlign: "right", fontWeight: 800, color: "#059669" }}>
                      {reais(emp.ebitda)}
                    </td>

                    <td style={{ padding: "14px 18px", textAlign: "center" }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: 10,
                          background: "#e2e8f0",
                          color: "#334155",
                        }}
                      >
                        {pct}% do Grupo
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* TABELA DE ELIMINAÇÕES INTERCOMPANY */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Operações Intercompany Identificadas & Eliminadas ({TRANSACOES_INTERCOMPANY.length})
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              Lançamentos entre empresas do mesmo grupo contábil expurgados para evitar duplicidade de receita na DRE
              consolidada.
            </p>
          </div>
          <span style={{ fontSize: 13, fontWeight: 800, color: "#dc2626" }}>
            Total Expurgo: -{reais(totalIntercompany)}
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "#f8fafc",
                  textAlign: "left",
                  color: "#64748b",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <th style={{ padding: "10px 16px" }}>Data</th>
                <th style={{ padding: "10px 16px" }}>Empresa Pagadora (Origem)</th>
                <th style={{ padding: "10px 16px" }}>Empresa Recebedora (Destino)</th>
                <th style={{ padding: "10px 16px" }}>Natureza da Operação Interna</th>
                <th style={{ padding: "10px 16px", textAlign: "right" }}>Valor Expurgo</th>
                <th style={{ padding: "10px 16px", textAlign: "center" }}>Status Contábil</th>
              </tr>
            </thead>
            <tbody>
              {TRANSACOES_INTERCOMPANY.map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", color: "#64748b" }}>{t.data}</td>
                  <td style={{ padding: "12px 16px", fontWeight: 600, color: "#0f172a" }}>{t.empresaOrigem}</td>
                  <td style={{ padding: "12px 16px", fontWeight: 600, color: "#059669" }}>{t.empresaDestino}</td>
                  <td style={{ padding: "12px 16px", color: "#475569" }}>
                    <strong>{t.natureza}:</strong> {t.descricao}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#dc2626" }}>
                    -{reais(t.valor)}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "center" }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        background: "#fee2e2",
                        color: "#b91c1c",
                        padding: "3px 8px",
                        borderRadius: 8,
                      }}
                    >
                      EXPURGADO NO DRE
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
