import { CheckCircle2, FileSignature, HardHat, Network, Plus } from "lucide-react";
import type React from "react";
import { useState } from "react";

interface PainelContratosMedicoesProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface MedicaoItem {
  id: string;
  numero: number;
  competencia: string;
  valorBruto: number;
  retencaoCaucao: number;
  valorLiquido: number;
  status: "pago" | "homologada" | "em_aprovacao";
  dataHomologacao: string;
}

interface ContratoObra {
  id: string;
  numeroContrato: string;
  empreiteiro: string;
  cnpjCpf: string;
  cnoObra: string;
  objeto: string;
  valorTotalContrato: number;
  valorMedidoAcumulado: number;
  saldoContratual: number;
  percentualExecutadoPct: number;
  retencaoCaucaoGarantiaPct: number;
  totalCaucaoRetida: number;
  indiceReajuste: string;
  statusAceite: "assinado_eletronicamente" | "aguardando_assinatura";
  hashContratoSha256: string;
  medicoes: MedicaoItem[];
}

export const PainelContratosMedicoesObrasErpKytto: React.FC<PainelContratosMedicoesProps> = ({
  empresaAtivaId: _empresaAtivaId = "emp-guimaraes",
  exibirToast,
}) => {
  const [contratos, setContratos] = useState<ContratoObra[]>([
    {
      id: "cnt-obra-01",
      numeroContrato: "CNT-2026-088",
      empreiteiro: "Construtora & Estruturas Aliança Ltda",
      cnpjCpf: "23.456.789/0001-44",
      cnoObra: "51.079.580/001-92 (Canteiro Bloco C - Residencial Guimarães)",
      objeto: "Execução de Alvenaria Estrutural, Lajes e Concretagem Fck 25 MPa",
      valorTotalContrato: 480000.0,
      valorMedidoAcumulado: 288000.0,
      saldoContratual: 192000.0,
      percentualExecutadoPct: 60.0,
      retencaoCaucaoGarantiaPct: 5.0,
      totalCaucaoRetida: 14400.0,
      indiceReajuste: "INCC-DI (FGV)",
      statusAceite: "assinado_eletronicamente",
      hashContratoSha256: "9b8a7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b",
      medicoes: [
        {
          id: "med-01",
          numero: 1,
          competencia: "2026-09",
          valorBruto: 96000.0,
          retencaoCaucao: 4800.0,
          valorLiquido: 91200.0,
          status: "pago",
          dataHomologacao: "30/09/2026",
        },
        {
          id: "med-02",
          numero: 2,
          competencia: "2026-10",
          valorBruto: 96000.0,
          retencaoCaucao: 4800.0,
          valorLiquido: 91200.0,
          status: "pago",
          dataHomologacao: "31/10/2026",
        },
        {
          id: "med-03",
          numero: 3,
          competencia: "2026-11",
          valorBruto: 96000.0,
          retencaoCaucao: 4800.0,
          valorLiquido: 91200.0,
          status: "homologada",
          dataHomologacao: "14/11/2026",
        },
      ],
    },
    {
      id: "cnt-obra-02",
      numeroContrato: "CNT-2026-092",
      empreiteiro: "Engenharia Elétrica & Automação Tangará Ltda",
      cnpjCpf: "34.567.890/0001-55",
      cnoObra: "51.079.580/001-92 (Canteiro Bloco C - Subestação e NR-10)",
      objeto: "Instalação de Cabine Primária, Painéis de Distribuição e Aterramento SPDA",
      valorTotalContrato: 210000.0,
      valorMedidoAcumulado: 63000.0,
      saldoContratual: 147000.0,
      percentualExecutadoPct: 30.0,
      retencaoCaucaoGarantiaPct: 5.0,
      totalCaucaoRetida: 3150.0,
      indiceReajuste: "INCC-DI (FGV)",
      statusAceite: "assinado_eletronicamente",
      hashContratoSha256: "8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b",
      medicoes: [
        {
          id: "med-el-01",
          numero: 1,
          competencia: "2026-10",
          valorBruto: 63000.0,
          retencaoCaucao: 3150.0,
          valorLiquido: 59850.0,
          status: "pago",
          dataHomologacao: "31/10/2026",
        },
      ],
    },
  ]);

  const [contratoSelecionadoId, setContratoSelecionadoId] = useState<string>("cnt-obra-01");
  const [homologando, setHomologando] = useState(false);
  const [modalNovaMedicao, setModalNovaMedicao] = useState(false);
  const [valorNovaMedicao, setValorNovaMedicao] = useState("45000");

  const contratoAtivo = contratos.find((c) => c.id === contratoSelecionadoId) || contratos[0];

  const totalContratado = contratos.reduce((acc, c) => acc + c.valorTotalContrato, 0);
  const totalMedido = contratos.reduce((acc, c) => acc + c.valorMedidoAcumulado, 0);
  const totalCaucao = contratos.reduce((acc, c) => acc + c.totalCaucaoRetida, 0);

  const homologarNovaMedicao = async () => {
    if (!contratoAtivo) return;
    setHomologando(true);
    try {
      const valorBruto = Number.parseFloat(valorNovaMedicao) || 45000;
      const caucao = valorBruto * (contratoAtivo.retencaoCaucaoGarantiaPct / 100);
      const valorLiquido = valorBruto - caucao;

      const novaMedicao: MedicaoItem = {
        id: `med-${Date.now().toString(36)}`,
        numero: contratoAtivo.medicoes.length + 1,
        competencia: "2026-11",
        valorBruto,
        retencaoCaucao: caucao,
        valorLiquido,
        status: "homologada",
        dataHomologacao: new Date().toLocaleDateString("pt-BR"),
      };

      const contratosAtualizados = contratos.map((c) => {
        if (c.id === contratoAtivo.id) {
          const acumulado = c.valorMedidoAcumulado + valorBruto;
          return {
            ...c,
            valorMedidoAcumulado: acumulado,
            saldoContratual: c.valorTotalContrato - acumulado,
            totalCaucaoRetida: c.totalCaucaoRetida + caucao,
            percentualExecutadoPct: Math.min(100, Number(((acumulado / c.valorTotalContrato) * 100).toFixed(1))),
            medicoes: [novaMedicao, ...c.medicoes],
          };
        }
        return c;
      });

      setContratos(contratosAtualizados);
      setModalNovaMedicao(false);

      if (exibirToast) {
        exibirToast(
          `Medição nº ${novaMedicao.numero} homologada! Eventos internos despachados para Ultra e Gestão de Pessoas & RH.`,
          "sucesso",
        );
      }
    } finally {
      setHomologando(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER DO MÓDULO */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)",
          color: "#ffffff",
          borderRadius: 12,
          padding: "24px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 4px 12px rgba(30, 27, 75, 0.2)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <HardHat size={28} color="#a5b4fc" />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              Contratos de Empreitada, Medições de Canteiro & Aceite Digital
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#c7d2fe" }}>
            Gestão de contratos de canteiro, avanço físico (% medido), retenção de caução técnica (5%) garantidora de
            obra, reajustes INCC-DI e sincronização por eventos internos entre Gestão de Pessoas & RH e Ultra.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalNovaMedicao(true)}
          style={{
            background: "#4f46e5",
            color: "#ffffff",
            border: "none",
            borderRadius: 8,
            padding: "10px 18px",
            fontWeight: 700,
            fontSize: 13,
            display: "flex",
            alignItems: "center",
            gap: 8,
            cursor: "pointer",
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
          }}
        >
          <Plus size={16} />
          Registrar Nova Medição de Obra
        </button>
      </div>

      {/* CARDS DE RESUMO OPERACIONAL */}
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total Contratado em Canteiro</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            R$ {totalContratado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{contratos.length} Contratos Homologados</div>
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total Medido & Apropriado</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            R$ {totalMedido.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#0284c7", marginTop: 4, fontWeight: 700 }}>
            {((totalMedido / totalContratado) * 100).toFixed(1)}% do cronograma físico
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Caução de Garantia Retida (5%)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a", marginTop: 4 }}>
            R$ {totalCaucao.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
            Conta garantia pós-habite-se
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Saldo Contratual a Medir</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>
            R$ {(totalContratado - totalMedido).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: 11, color: "#7c3aed", marginTop: 4, fontWeight: 700 }}>
            Reajuste anual por INCC-DI (FGV)
          </div>
        </div>
      </div>

      {/* SELEÇÃO DE CONTRATOS & DETALHES DE MEDIÇÕES */}
      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 16 }}>
        {/* LISTA LATERAL DE CONTRATOS */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h3 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Contratos de Obra</h3>
          {contratos.map((c) => {
            const selecionado = c.id === contratoSelecionadoId;
            return (
              <button
                type="button"
                key={c.id}
                onClick={() => setContratoSelecionadoId(c.id)}
                style={{
                  background: selecionado ? "#f5f3ff" : "#ffffff",
                  border: selecionado ? "2px solid #6366f1" : "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: "14px 16px",
                  cursor: "pointer",
                  transition: "all 0.15s",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  textAlign: "left",
                  width: "100%",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#4f46e5" }}>{c.numeroContrato}</span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: 4,
                      background: "#dcfce7",
                      color: "#15803d",
                    }}
                  >
                    ASSINADO
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>{c.empreiteiro}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{c.cnoObra}</div>

                {/* BARRA DE PROGRESSO DO CONTRATO */}
                <div style={{ marginTop: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700 }}>
                    <span style={{ color: "#475569" }}>Progresso Físico</span>
                    <span style={{ color: "#4f46e5" }}>{c.percentualExecutadoPct}%</span>
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: 6,
                      background: "#e2e8f0",
                      borderRadius: 3,
                      marginTop: 4,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${c.percentualExecutadoPct}%`,
                        height: "100%",
                        background: "#4f46e5",
                        borderRadius: 3,
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11,
                    color: "#64748b",
                    marginTop: 8,
                  }}
                >
                  <span>Total: R$ {c.valorTotalContrato.toLocaleString("pt-BR")}</span>
                  <span>Medido: R$ {c.valorMedidoAcumulado.toLocaleString("pt-BR")}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* DETALHES DO CONTRATO SELECIONADO & QUADRO DE MEDIÇÕES */}
        {contratoAtivo && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* CARD DE DETALHES JURÍDICOS DO CONTRATO */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                padding: "20px 24px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                    {contratoAtivo.objeto}
                  </h3>
                  <div style={{ fontSize: 13, color: "#475569" }}>
                    Contratada: <strong>{contratoAtivo.empreiteiro}</strong> (CNPJ: {contratoAtivo.cnpjCpf})
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>CNO: {contratoAtivo.cnoObra}</div>
                </div>

                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: 8,
                    padding: "8px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <FileSignature size={18} color="#16a34a" />
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#166534" }}>
                      Assinatura Avançada (Lei 14.063/2020)
                    </div>
                    <div style={{ fontSize: 10, color: "#15803d", fontFamily: "monospace" }}>
                      SHA-256: {contratoAtivo.hashContratoSha256.slice(0, 20)}...
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 12,
                  marginTop: 16,
                  background: "#f8fafc",
                  padding: "12px 16px",
                  borderRadius: 8,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Retenção Técnica Caução:</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                    {contratoAtivo.retencaoCaucaoGarantiaPct}% sobre medições (R${" "}
                    {contratoAtivo.totalCaucaoRetida.toLocaleString("pt-BR")})
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Índice de Reajuste:</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0284c7" }}>{contratoAtivo.indiceReajuste}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Sincronização Integrada:</div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#16a34a",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Network size={14} /> Barramento Gestão de Pessoas & RH ⇄ Ultra
                  </div>
                </div>
              </div>
            </div>

            {/* TABELA DE MEDIÇÕES DO CONTRATO */}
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
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                  Histórico de Medições de Canteiro ({contratoAtivo.medicoes.length} Medições)
                </h4>
                <span style={{ fontSize: 12, color: "#64748b" }}>Valores liberados após caução técnica</span>
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #cbd5e1" }}>
                    <th style={{ padding: "10px 16px" }}>Nº / Comp.</th>
                    <th style={{ padding: "10px 16px" }}>Valor Bruto Medido</th>
                    <th style={{ padding: "10px 16px" }}>Caução Retida (5%)</th>
                    <th style={{ padding: "10px 16px" }}>Valor Líquido Liberado</th>
                    <th style={{ padding: "10px 16px" }}>Data Homologação</th>
                    <th style={{ padding: "10px 16px", textAlign: "right" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {contratoAtivo.medicoes.map((m) => (
                    <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td
                        style={{
                          padding: "12px 16px",
                          fontFamily: "monospace",
                          fontWeight: 700,
                          color: "#4f46e5",
                        }}
                      >
                        Medição #{m.numero} ({m.competencia})
                      </td>
                      <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>
                        R$ {m.valorBruto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: "12px 16px", color: "#c2410c", fontWeight: 600 }}>
                        - R$ {m.retencaoCaucao.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: "12px 16px", color: "#16a34a", fontWeight: 800 }}>
                        R$ {m.valorLiquido.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: "12px 16px", color: "#64748b" }}>{m.dataHomologacao}</td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <span
                          style={{
                            background: m.status === "pago" ? "#dcfce7" : "#e0e7ff",
                            color: m.status === "pago" ? "#15803d" : "#4338ca",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontWeight: 700,
                            fontSize: 11,
                            textTransform: "uppercase",
                          }}
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE NOVA MEDIÇÃO */}
      {modalNovaMedicao && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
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
              borderRadius: 12,
              padding: "24px 28px",
              maxWidth: 480,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              Homologar Nova Medição de Canteiro
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              Contrato: <strong>{contratoAtivo?.numeroContrato}</strong> · {contratoAtivo?.empreiteiro}
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Valor Bruto da Medição (R$):
              </label>
              <input
                type="number"
                value={valorNovaMedicao}
                onChange={(e) => setValorNovaMedicao(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  fontWeight: 700,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 8,
                padding: "12px",
                marginBottom: 20,
                fontSize: 12,
                color: "#166534",
              }}
            >
              <div>
                <strong>Caução de Garantia (5%):</strong> R${" "}
                {((Number.parseFloat(valorNovaMedicao) || 0) * 0.05).toFixed(2)} retido em conta garantia.
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>Líquido a Pagar ao Empreiteiro:</strong> R${" "}
                {((Number.parseFloat(valorNovaMedicao) || 0) * 0.95).toFixed(2)} via Pix Bacen.
              </div>
              <div style={{ marginTop: 6, fontSize: 11, color: "#15803d" }}>
                ℹ Ao homologar, eventos de canteiro serão despachados para Ultra Operações e Gestão de Pessoas & RH RH.
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalNovaMedicao(false)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={homologarNovaMedicao}
                disabled={homologando}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "none",
                  background: "#4f46e5",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <CheckCircle2 size={16} />
                {homologando ? "Homologando..." : "Confirmar e Despachar Eventos"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PainelContratosMedicoesObrasErpKytto;
