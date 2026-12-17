import { Building2, Calculator, DollarSign, FileSpreadsheet, FileText, Scale } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../../lib/formato";
import type { RetencaoFiscalItem } from "./types";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

const RETENCOES_INICIAIS: RetencaoFiscalItem[] = [
  {
    id: "ret-01",
    tituloId: "DESP-2026-881",
    descricao: "Medição de Alvenaria e Estruturas Metálicas (Torre Jardins)",
    contraparte: "M. A. Estruturas & Pré-Moldados Tangará Ltda",
    cnpjContraparte: "28.910.450/0001-33",
    valorBruto: 32500.0,
    aliquotaIss: 3.0,
    valorIss: 975.0,
    aliquotaIrrf: 1.5,
    valorIrrf: 487.5,
    aliquotaCsrf: 4.65,
    valorCsrf: 1511.25,
    aliquotaInss: 11.0,
    valorInss: 3575.0,
    cnoObra: "90.124.551/0001-09",
    totalRetencoes: 6548.75,
    valorLiquido: 25951.25,
    statusGuia: "gerada",
    vencimentoGuia: "20/12/2026",
    tipoGuia: "DCTFWEB",
  },
  {
    id: "ret-02",
    tituloId: "DESP-2026-894",
    descricao: "Instalação Elétrica NR-10 e Transformador 150kVA",
    contraparte: "Tangará Engenharia Elétrica & Subestações ME",
    cnpjContraparte: "19.882.310/0001-88",
    valorBruto: 14800.0,
    aliquotaIss: 2.0,
    valorIss: 296.0,
    aliquotaIrrf: 1.5,
    valorIrrf: 222.0,
    aliquotaCsrf: 4.65,
    valorCsrf: 688.2,
    aliquotaInss: 11.0,
    valorInss: 1628.0,
    cnoObra: "90.124.551/0001-09",
    totalRetencoes: 2834.2,
    valorLiquido: 11965.8,
    statusGuia: "pendente",
    vencimentoGuia: "20/12/2026",
    tipoGuia: "DAM_TANGARA",
  },
  {
    id: "ret-03",
    tituloId: "DESP-2026-902",
    descricao: "Serviços Contábeis, Apuração Fiscal e BPO Financeiro",
    contraparte: "Audithus Contabilidade & Auditoria SS",
    cnpjContraparte: "04.551.290/0001-12",
    valorBruto: 4500.0,
    aliquotaIss: 0.0,
    valorIss: 0.0,
    aliquotaIrrf: 1.5,
    valorIrrf: 67.5,
    aliquotaCsrf: 4.65,
    valorCsrf: 209.25,
    aliquotaInss: 0.0,
    valorInss: 0.0,
    totalRetencoes: 276.75,
    valorLiquido: 4223.25,
    statusGuia: "recolhida",
    vencimentoGuia: "20/11/2026",
    tipoGuia: "DARF",
  },
  {
    id: "ret-04",
    tituloId: "DESP-2026-915",
    descricao: "Pintura Externa e Textura Fachada Matriz",
    contraparte: "Marcos Rogério Pinturas & Drywall ME",
    cnpjContraparte: "32.441.902/0001-77",
    valorBruto: 8600.0,
    aliquotaIss: 2.0,
    valorIss: 172.0,
    aliquotaIrrf: 1.5,
    valorIrrf: 129.0,
    aliquotaCsrf: 0.0,
    valorCsrf: 0.0, // Simples Nacional do prestador dispensa CSRF
    aliquotaInss: 11.0,
    valorInss: 946.0,
    totalRetencoes: 1247.0,
    valorLiquido: 7353.0,
    statusGuia: "gerada",
    vencimentoGuia: "20/12/2026",
    tipoGuia: "DCTFWEB",
  },
];

export default function FiscalRetencoesPanel({ toast }: Props) {
  const [retencoes, setRetencoes] = useState<RetencaoFiscalItem[]>(RETENCOES_INICIAIS);
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [busca, _setBusca] = useState("");
  const [modalSimulador, setModalSimulador] = useState(false);

  // Simulador rápido
  const [simValorBruto, setSimValorBruto] = useState("10000");
  const [simTipoServico, setSimTipoServico] = useState<"construcao" | "profissional" | "manutencao">("construcao");
  const [simSimplesNacional, setSimSimplesNacional] = useState(false);

  const totais = useMemo(() => {
    return retencoes.reduce(
      (acc, r) => ({
        bruto: acc.bruto + r.valorBruto,
        iss: acc.iss + r.valorIss,
        irrf: acc.irrf + r.valorIrrf,
        csrf: acc.csrf + r.valorCsrf,
        inss: acc.inss + r.valorInss,
        totalRetencoes: acc.totalRetencoes + r.totalRetencoes,
        liquido: acc.liquido + r.valorLiquido,
      }),
      { bruto: 0, iss: 0, irrf: 0, csrf: 0, inss: 0, totalRetencoes: 0, liquido: 0 },
    );
  }, [retencoes]);

  // Cálculo da simulação
  const calculoSimulacao = useMemo(() => {
    const bruto = parseFloat(simValorBruto.replace(",", ".")) || 0;
    const aliqIss = simTipoServico === "construcao" ? 3.0 : 2.0;
    const vIss = (bruto * aliqIss) / 100;
    const aliqIrrf = 1.5;
    const vIrrf = (bruto * aliqIrrf) / 100;
    const aliqCsrf = simSimplesNacional ? 0 : 4.65;
    const vCsrf = (bruto * aliqCsrf) / 100;
    const aliqInss = simTipoServico === "construcao" ? 11.0 : 0.0;
    const vInss = (bruto * aliqInss) / 100;
    const totalRet = vIss + vIrrf + vCsrf + vInss;
    const liquido = bruto - totalRet;
    return { bruto, aliqIss, vIss, aliqIrrf, vIrrf, aliqCsrf, vCsrf, aliqInss, vInss, totalRet, liquido };
  }, [simValorBruto, simTipoServico, simSimplesNacional]);

  const handleExportarRelatorioFiscal = () => {
    const cabecalho = [
      "ID",
      "Título ERP",
      "Prestador",
      "CNPJ Prestador",
      "Valor Bruto",
      "ISS Tangará",
      "IRRF",
      "PCC (4,65%)",
      "INSS CNO",
      "Total Retenções",
      "Valor Líquido a Pagar",
      "Guia Tributária",
      "Vencimento Guia",
      "Status",
    ];

    const linhas = retencoes.map((r) =>
      [
        `"${r.id}"`,
        `"${r.tituloId}"`,
        `"${r.contraparte}"`,
        `"${r.cnpjContraparte}"`,
        r.valorBruto.toFixed(2).replace(".", ","),
        r.valorIss.toFixed(2).replace(".", ","),
        r.valorIrrf.toFixed(2).replace(".", ","),
        r.valorCsrf.toFixed(2).replace(".", ","),
        r.valorInss.toFixed(2).replace(".", ","),
        r.totalRetencoes.toFixed(2).replace(".", ","),
        r.valorLiquido.toFixed(2).replace(".", ","),
        `"${r.tipoGuia}"`,
        `"${r.vencimentoGuia}"`,
        `"${r.statusGuia.toUpperCase()}"`,
      ].join(";"),
    );

    const csvContent = `\uFEFF${cabecalho.join(";")}\n${linhas.join("\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio_retencoes_tributarias_guimaraes_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast?.("Relatório de Retenções Tributárias (ISS, IRRF, PCC, INSS) exportado com sucesso em Excel!");
  };

  const handleAplicarSimulacao = () => {
    const novo: RetencaoFiscalItem = {
      id: `ret-${Date.now()}`,
      tituloId: `DESP-${Date.now().toString().slice(-4)}`,
      descricao: `Serviço simulado (${simTipoServico.toUpperCase()})`,
      contraparte: "Novo Fornecedor de Serviços Auditado",
      cnpjContraparte: "00.000.000/0001-00",
      valorBruto: calculoSimulacao.bruto,
      aliquotaIss: calculoSimulacao.aliqIss,
      valorIss: calculoSimulacao.vIss,
      aliquotaIrrf: calculoSimulacao.aliqIrrf,
      valorIrrf: calculoSimulacao.vIrrf,
      aliquotaCsrf: calculoSimulacao.aliqCsrf,
      valorCsrf: calculoSimulacao.vCsrf,
      aliquotaInss: calculoSimulacao.aliqInss,
      valorInss: calculoSimulacao.vInss,
      totalRetencoes: calculoSimulacao.totalRet,
      valorLiquido: calculoSimulacao.liquido,
      statusGuia: "pendente",
      vencimentoGuia: "20/12/2026",
      tipoGuia: "DCTFWEB",
    };

    setRetencoes((prev) => [novo, ...prev]);
    setModalSimulador(false);
    toast?.("Lançamento com retenção tributária incluído no Contas a Pagar!");
  };

  const itensFiltrados = retencoes.filter((r) => {
    if (filtroStatus !== "todos" && r.statusGuia !== filtroStatus) return false;
    if (busca) {
      const b = busca.toLowerCase();
      return (
        r.descricao.toLowerCase().includes(b) ||
        r.contraparte.toLowerCase().includes(b) ||
        r.cnpjContraparte.includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* BANNER PRINCIPAL FISCAL */}
      <div
        style={{
          background: "linear-gradient(135deg, #4c1d95 0%, #5b21b6 50%, #7c3aed 100%)",
          color: "#ffffff",
          padding: "26px 30px",
          borderRadius: 16,
          boxShadow: "0 8px 24px rgba(76, 29, 149, 0.35)",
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
                background: "#a855f7",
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
              <Scale size={13} /> MATRIZ TRIBUTÁRIA SEFAZ-MT & RETENÇÕES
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
              ISS Tangará da Serra · IRRF · PCC (4,65%) · INSS CNO
            </span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 900, margin: "0 0 8px", color: "#ffffff" }}>
            Gestão Fiscal & Retenções Tributárias na Fonte
          </h2>
          <p style={{ fontSize: 14, color: "#e9d5ff", lineHeight: 1.6, margin: 0 }}>
            Cálculo e escrituração automática de retenções municipais e federais em contas a pagar e receber. Geração
            direta de guias DARF, DAM Tangará da Serra e integração com EFD-Reinf (R-2010 e R-4020).
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={() => setModalSimulador(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#ffffff",
              color: "#5b21b6",
              border: "none",
              padding: "11px 18px",
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            }}
          >
            <Calculator size={16} />
            Simulador de Retenções
          </button>

          <button
            type="button"
            onClick={handleExportarRelatorioFiscal}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(255,255,255,0.18)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.3)",
              padding: "11px 18px",
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <FileSpreadsheet size={16} />
            Exportar Relatório Fiscal
          </button>
        </div>
      </div>

      {/* 4 CARDS DE INDICADORES FISCAIS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>VALOR BRUTO AUDITADO</span>
            <FileText size={18} color="#475569" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", marginTop: 6 }}>{reais(totais.bruto)}</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Base de cálculo de serviços do mês</div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>TOTAL RETIDO NA FONTE</span>
            <Scale size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#7c3aed", marginTop: 6 }}>
            {reais(totais.totalRetencoes)}
          </div>
          <div style={{ fontSize: 12, color: "#7c3aed", marginTop: 4, fontWeight: 600 }}>
            {((totais.totalRetencoes / totais.bruto) * 100).toFixed(1)}% de retenção média
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>VALOR LÍQUIDO PAGO</span>
            <DollarSign size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#059669", marginTop: 6 }}>{reais(totais.liquido)}</div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 600 }}>
            Desembolso aos fornecedores
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>INSS / CNO OBRA CENTRAL</span>
            <Building2 size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7", marginTop: 6 }}>{reais(totais.inss)}</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>CNO 90.124.551/0001-09 (11%)</div>
        </div>
      </div>

      {/* DISCRIMINAÇÃO DOS TRIBUTOS RETIDOS */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "18px 24px" }}>
        <h4 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 800, color: "#334155" }}>
          Abertura Analítica das Retenções por Esfera Tributária
        </h4>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
          <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>ISSQN TANGARÁ DA SERRA (2% A 5%)</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>{reais(totais.iss)}</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Guia DAM Municipal</div>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>IRRF PESSOA JURÍDICA (1,5%)</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>{reais(totais.irrf)}</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>DARF Código 1708</div>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>CSRF / PCC (4,65% - LEI 10.833)</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>{reais(totais.csrf)}</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>PIS 0,65% + COF 3% + CSLL 1%</div>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>INSS PREVIDENCIÁRIO (11%)</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>{reais(totais.inss)}</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>EFD-Reinf R-2010 / DCTFWeb</div>
          </div>
        </div>
      </div>

      {/* TABELA DE TÍTULOS COM RETENÇÃO FISCAL */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Títulos Auditados com Retenção na Fonte ({itensFiltrados.length})
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              Lançamentos de prestação de serviços com destaque das retenções e emissão de guias de recolhimento.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div style={{ display: "flex", background: "#f1f5f9", borderRadius: 8, padding: 3 }}>
              {[
                { id: "todos", label: "Todas as Guias" },
                { id: "pendente", label: "Pendentes" },
                { id: "gerada", label: "Geradas" },
                { id: "recolhida", label: "Recolhidas" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroStatus(f.id)}
                  style={{
                    border: "none",
                    background: filtroStatus === f.id ? "#ffffff" : "transparent",
                    color: filtroStatus === f.id ? "#0f172a" : "#64748b",
                    fontWeight: filtroStatus === f.id ? 700 : 500,
                    padding: "6px 12px",
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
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
                <th style={{ padding: "12px 16px" }}>TÍTULO / PRESTADOR</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>VALOR BRUTO</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>ISSQN MT</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>IRRF</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>CSRF (4,65%)</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>INSS CNO</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>TOTAL RETIDO</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>LÍQUIDO A PAGAR</th>
                <th style={{ padding: "12px 16px", textAlign: "center" }}>GUIA / STATUS</th>
              </tr>
            </thead>
            <tbody>
              {itensFiltrados.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "14px 16px" }}>
                    <strong style={{ color: "#0f172a" }}>{item.descricao}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      {item.contraparte} · CNPJ {item.cnpjContraparte}
                    </div>
                    {item.cnoObra && (
                      <span
                        style={{
                          fontSize: 10,
                          background: "#dbeafe",
                          color: "#1e40af",
                          padding: "1px 6px",
                          borderRadius: 4,
                          fontWeight: 700,
                        }}
                      >
                        CNO: {item.cnoObra}
                      </span>
                    )}
                  </td>

                  <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                    {reais(item.valorBruto)}
                  </td>

                  <td
                    style={{
                      padding: "14px 16px",
                      textAlign: "right",
                      color: item.valorIss > 0 ? "#7c3aed" : "#94a3b8",
                    }}
                  >
                    {item.valorIss > 0 ? `${reais(item.valorIss)} (${item.aliquotaIss}%)` : "—"}
                  </td>

                  <td
                    style={{
                      padding: "14px 16px",
                      textAlign: "right",
                      color: item.valorIrrf > 0 ? "#7c3aed" : "#94a3b8",
                    }}
                  >
                    {item.valorIrrf > 0 ? `${reais(item.valorIrrf)} (1,5%)` : "—"}
                  </td>

                  <td
                    style={{
                      padding: "14px 16px",
                      textAlign: "right",
                      color: item.valorCsrf > 0 ? "#7c3aed" : "#94a3b8",
                    }}
                  >
                    {item.valorCsrf > 0 ? reais(item.valorCsrf) : "—"}
                  </td>

                  <td
                    style={{
                      padding: "14px 16px",
                      textAlign: "right",
                      color: item.valorInss > 0 ? "#0284c7" : "#94a3b8",
                      fontWeight: item.valorInss > 0 ? 700 : 400,
                    }}
                  >
                    {item.valorInss > 0 ? `${reais(item.valorInss)} (11%)` : "—"}
                  </td>

                  <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 800, color: "#dc2626" }}>
                    -{reais(item.totalRetencoes)}
                  </td>

                  <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 900, color: "#059669" }}>
                    {reais(item.valorLiquido)}
                  </td>

                  <td style={{ padding: "14px 16px", textAlign: "center" }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 8,
                        background:
                          item.statusGuia === "recolhida"
                            ? "#dcfce7"
                            : item.statusGuia === "gerada"
                              ? "#FFF7ED"
                              : "#fef3c7",
                        color:
                          item.statusGuia === "recolhida"
                            ? "#15803d"
                            : item.statusGuia === "gerada"
                              ? "#0369a1"
                              : "#b45309",
                      }}
                    >
                      {item.tipoGuia} · {item.statusGuia.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL SIMULADOR DE RETENÇÕES */}
      {modalSimulador && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 600,
              width: "100%",
              overflow: "hidden",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                background: "#5b21b6",
                color: "#ffffff",
                padding: "18px 24px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Simulador de Retenções Tributárias na Fonte</h3>
              <button
                type="button"
                onClick={() => setModalSimulador(false)}
                style={{ background: "transparent", border: "none", color: "#ffffff", fontSize: 20, cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor Bruto da Nota de Serviço (R$)
                </label>
                <input
                  type="text"
                  value={simValorBruto}
                  onChange={(e) => setSimValorBruto(e.target.value)}
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Tipo de Atividade / Serviço
                </label>
                <select
                  value={simTipoServico}
                  onChange={(e) => setSimTipoServico(e.target.value as "construcao" | "profissional" | "manutencao")}
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value="construcao">
                    Construção Civil / Empreitada (ISS 3% + INSS 11% + IRRF 1,5% + PCC 4,65%)
                  </option>
                  <option value="profissional">
                    Serviços Profissionais / Advocacia / Engenharia (ISS 2% + IRRF 1,5% + PCC 4,65%)
                  </option>
                  <option value="manutencao">Manutenção e Reparos Gerais (ISS 2% + IRRF 1,5%)</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={simSimplesNacional}
                    onChange={(e) => setSimSimplesNacional(e.target.checked)}
                  />
                  Prestador optante pelo Simples Nacional (Dispensa retenção de CSRF/PCC 4,65%)
                </label>
              </div>

              {/* RESULTADO DA SIMULAÇÃO */}
              <div style={{ background: "#f8fafc", padding: 16, borderRadius: 12, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: "#5b21b6", marginBottom: 8 }}>
                  APURAÇÃO TRIBUTÁRIA ESTIMADA:
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                  <div>
                    ISS Tangará ({calculoSimulacao.aliqIss}%): <strong>{reais(calculoSimulacao.vIss)}</strong>
                  </div>
                  <div>
                    IRRF (1,5%): <strong>{reais(calculoSimulacao.vIrrf)}</strong>
                  </div>
                  <div>
                    CSRF / PCC ({calculoSimulacao.aliqCsrf}%): <strong>{reais(calculoSimulacao.vCsrf)}</strong>
                  </div>
                  <div>
                    INSS CNO ({calculoSimulacao.aliqInss}%): <strong>{reais(calculoSimulacao.vInss)}</strong>
                  </div>
                </div>

                <div
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    marginTop: 12,
                    paddingTop: 10,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <span style={{ fontSize: 12, color: "#64748b" }}>Total Retenções: </span>
                    <strong style={{ color: "#dc2626" }}>-{reais(calculoSimulacao.totalRet)}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: 12, color: "#64748b" }}>Líquido a Pagar: </span>
                    <strong style={{ color: "#059669", fontSize: 16 }}>{reais(calculoSimulacao.liquido)}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalSimulador(false)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    padding: "10px 16px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={handleAplicarSimulacao}
                  style={{
                    background: "#5b21b6",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 18px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Lançar no Contas a Pagar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
