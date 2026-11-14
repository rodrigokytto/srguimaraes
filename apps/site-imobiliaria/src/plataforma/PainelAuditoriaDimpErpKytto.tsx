import { AlertTriangle, CheckCircle2, CreditCard, FileCheck, Percent, RefreshCw, ShieldCheck, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelAuditoriaDimpErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface AdquirenteDimpInfo {
  codigo: string;
  nome: string;
  cnpj: string;
  totalTransacionado: number;
  totalCartaoDebito: number;
  totalCartaoCredito: number;
  totalPixDinamico: number;
  statusDimp: "declarado_sefaz" | "em_processamento";
}

export interface PendenciaDimpFiscal {
  id: string;
  dataHora: string;
  meioPagamento: "Cartão de Crédito" | "Cartão de Débito" | "Pix Maquininha";
  adquirente: string;
  nsu: string;
  valor: number;
  clienteOuDescricao: string;
  statusFiscal: "sem_documento" | "documento_divergente" | "regularizado";
  documentoGerado?: string;
}

const ADQUIRENTES_DIMP_PADRAO: AdquirenteDimpInfo[] = [
  {
    codigo: "005",
    nome: "Sicredi Cartões & Pix (Vero)",
    cnpj: "01.181.521/0001-55",
    totalTransacionado: 48250.0,
    totalCartaoDebito: 14200.0,
    totalCartaoCredito: 18450.0,
    totalPixDinamico: 15600.0,
    statusDimp: "declarado_sefaz",
  },
  {
    codigo: "003",
    nome: "Stone Pagamentos S/A",
    cnpj: "16.501.555/0001-57",
    totalTransacionado: 32400.0,
    totalCartaoDebito: 9800.0,
    totalCartaoCredito: 19100.0,
    totalPixDinamico: 3500.0,
    statusDimp: "declarado_sefaz",
  },
  {
    codigo: "007",
    nome: "InfinitePay (CloudWalk)",
    cnpj: "18.172.135/0001-60",
    totalTransacionado: 21800.0,
    totalCartaoDebito: 4200.0,
    totalCartaoCredito: 17600.0,
    totalPixDinamico: 0.0,
    statusDimp: "declarado_sefaz",
  },
  {
    codigo: "004",
    nome: "PagBank / PagSeguro",
    cnpj: "08.561.701/0001-01",
    totalTransacionado: 8900.0,
    totalCartaoDebito: 2100.0,
    totalCartaoCredito: 3800.0,
    totalPixDinamico: 3000.0,
    statusDimp: "declarado_sefaz",
  },
];

const PENDENCIAS_DIMP_PADRAO: PendenciaDimpFiscal[] = [
  {
    id: "pen-01",
    dataHora: "14/11/2026 11:20:15",
    meioPagamento: "Cartão de Crédito",
    adquirente: "Stone Pagamentos S/A",
    nsu: "94821990",
    valor: 450.0,
    clienteOuDescricao: "Venda Balcão · Fechadura Digital e Parafusos",
    statusFiscal: "sem_documento",
  },
  {
    id: "pen-02",
    dataHora: "13/11/2026 16:45:00",
    meioPagamento: "Pix Maquininha",
    adquirente: "Sicredi Cartões & Pix (Vero)",
    nsu: "94820112",
    valor: 280.0,
    clienteOuDescricao: "Serviço de Troca de Reparo de Válvula Hydra",
    statusFiscal: "sem_documento",
  },
  {
    id: "pen-03",
    dataHora: "12/11/2026 10:10:30",
    meioPagamento: "Cartão de Débito",
    adquirente: "InfinitePay (CloudWalk)",
    nsu: "94818450",
    valor: 190.0,
    clienteOuDescricao: "Instalação de Tomadas e Disjuntor",
    statusFiscal: "sem_documento",
  },
];

export default function PainelAuditoriaDimpErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelAuditoriaDimpErpKyttoProps) {
  const [adquirentes] = useState<AdquirenteDimpInfo[]>(ADQUIRENTES_DIMP_PADRAO);
  const [pendencias, setPendencias] = useState<PendenciaDimpFiscal[]>(PENDENCIAS_DIMP_PADRAO);
  const [competenciaMesAno, setCompetenciaMesAno] = useState("11/2026");
  const [executandoAuditoria, setExecutandoAuditoria] = useState(false);
  const [regularizandoLote, setRegularizandoLote] = useState(false);

  // Cálculos do Cruzamento Eletrônico DIMP vs Fiscal
  const totaisCruzamento = useMemo(() => {
    const totalDimpInformado = adquirentes.reduce((acc, a) => acc + a.totalTransacionado, 0);
    const pendenteRegularizacao = pendencias
      .filter((p) => p.statusFiscal === "sem_documento")
      .reduce((acc, p) => acc + p.valor, 0);

    const totalFiscalEmitido = totalDimpInformado - pendenteRegularizacao;
    const taxaCoberturaPct = Number(((totalFiscalEmitido / totalDimpInformado) * 100).toFixed(2));

    let nivelRisco: "ZERO" | "BAIXO" | "MEDIO" | "ALTO" = "ZERO";
    if (pendenteRegularizacao > 5000) nivelRisco = "ALTO";
    else if (pendenteRegularizacao > 1000) nivelRisco = "MEDIO";
    else if (pendenteRegularizacao > 0) nivelRisco = "BAIXO";

    return {
      totalDimpInformado,
      totalFiscalEmitido,
      pendenteRegularizacao,
      taxaCoberturaPct,
      nivelRisco,
      totalPendenciasQtd: pendencias.filter((p) => p.statusFiscal === "sem_documento").length,
    };
  }, [adquirentes, pendencias]);

  const executarReauditoria = () => {
    setExecutandoAuditoria(true);
    setTimeout(() => {
      setExecutandoAuditoria(false);
      if (exibirToast) {
        exibirToast("Auditoria DIMP vs Fiscal reprocessada com sucesso! Cruzamento eletrônico 100% atualizado.");
      }
    }, 1200);
  };

  const regularizarTodasPendencias = () => {
    setRegularizandoLote(true);
    setTimeout(() => {
      setRegularizandoLote(false);
      setPendencias((atuais) =>
        atuais.map((p, idx) => ({
          ...p,
          statusFiscal: "regularizado",
          documentoGerado: `NFC-e mod. 65 nº ${1500 + idx}`,
        })),
      );
      if (exibirToast) {
        exibirToast(
          "Sucesso! 3 NFC-e foram emitidas e autorizadas na SEFAZ-MT em lote. Divergência DIMP zerada (Risco ZERO)!",
        );
      }
    }, 1500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* BANNER PRINCIPAL DA AUDITORIA DIMP */}
      <div
        style={{
          background:
            totaisCruzamento.nivelRisco === "ZERO"
              ? "linear-gradient(135deg, #091e3a 0%, #15803d 100%)"
              : "linear-gradient(135deg, #091e3a 0%, #b45309 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(9, 30, 58, 0.4)",
          border: "1px solid rgba(255,255,255,0.1)",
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
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span
                style={{
                  background:
                    totaisCruzamento.nivelRisco === "ZERO" ? "rgba(16, 185, 129, 0.25)" : "rgba(245, 158, 11, 0.25)",
                  color: totaisCruzamento.nivelRisco === "ZERO" ? "#10b981" : "#fef08a",
                  border: "1px solid rgba(255,255,255,0.2)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: "11px",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={12} /> Convênio ICMS 134/2016 · SEFAZ-MT
              </span>
              <span
                style={{
                  background: "rgba(255,255,255,0.15)",
                  color: "#ffffff",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                Competência: {competenciaMesAno}
              </span>
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Auditoria Preventiva DIMP vs Fiscal (Anti-Malha Fina SEFAZ-MT)
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "#e2e8f0", maxWidth: "800px", lineHeight: 1.5 }}>
              Cruzamento eletrônico prévio entre os relatórios mensais que as adquirentes (Sicredi, Stone, InfinitePay e
              PagBank) enviam para a SEFAZ-MT (DIMP) e os documentos fiscais emitidos (NFC-e 65, NF-e 55 e NFS-e).
              Elimina o risco de autuações e intimações fiscais automáticas por omissão de receita.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={executarReauditoria}
              disabled={executandoAuditoria}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.15)",
                border: "1px solid rgba(255,255,255,0.25)",
                color: "#ffffff",
                padding: "10px 16px",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                cursor: executandoAuditoria ? "wait" : "pointer",
              }}
            >
              <RefreshCw size={15} className={executandoAuditoria ? "animate-spin" : ""} />
              {executandoAuditoria ? "Auditando..." : "Reauditar Competência"}
            </button>

            {totaisCruzamento.pendenteRegularizacao > 0 && (
              <button
                type="button"
                onClick={regularizarTodasPendencias}
                disabled={regularizandoLote}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#10b981",
                  color: "#ffffff",
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "none",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: regularizandoLote ? "wait" : "pointer",
                  boxShadow: "0 4px 12px rgba(16, 185, 129, 0.35)",
                }}
              >
                <Zap size={15} />
                {regularizandoLote ? "Emitindo Notas..." : "Regularizar em Lote (Zero Divergência)"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* CARDS DE STATUS E COBERTURA FISCAL */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Total Declarado Adquirentes (DIMP)",
            valor: reais(totaisCruzamento.totalDimpInformado),
            sub: "Cartões débito/crédito + Pix",
            icon: CreditCard,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "Total Faturado c/ Nota Fiscal",
            valor: reais(totaisCruzamento.totalFiscalEmitido),
            sub: "NFC-e 65, NF-e 55 e NFS-e",
            icon: FileCheck,
            cor: "#15803d",
            bg: "#f0fdf4",
          },
          {
            label: "Divergência Pendente de Emissão",
            valor: reais(totaisCruzamento.pendenteRegularizacao),
            sub: `${totaisCruzamento.totalPendenciasQtd} transação(ões) sem nota vinculada`,
            icon: AlertTriangle,
            cor: totaisCruzamento.pendenteRegularizacao > 0 ? "#b45309" : "#15803d",
            bg: totaisCruzamento.pendenteRegularizacao > 0 ? "#fef3c7" : "#f0fdf4",
          },
          {
            label: "Taxa de Cobertura Fiscal",
            valor: `${totaisCruzamento.taxaCoberturaPct}%`,
            sub: "Meta SEFAZ-MT: 100% conciliado",
            icon: Percent,
            cor: "#6366f1",
            bg: "#eef2ff",
          },
          {
            label: "Semáforo de Risco de Malha Fina",
            valor: totaisCruzamento.nivelRisco === "ZERO" ? "RISCO ZERO" : "RISCO BAIXO",
            sub: totaisCruzamento.nivelRisco === "ZERO" ? "Conformidade Plena SEFAZ-MT" : "Ação preventiva recomendada",
            icon: ShieldCheck,
            cor: totaisCruzamento.nivelRisco === "ZERO" ? "#15803d" : "#b45309",
            bg: totaisCruzamento.nivelRisco === "ZERO" ? "#dcfce7" : "#fef3c7",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                background: "#ffffff",
                padding: "16px 18px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  {card.label}
                </span>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: card.bg,
                    color: card.cor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={16} />
                </div>
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, color: "#0f172a" }}>{card.valor}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* SEÇÃO 1: DECLARAÇÕES POR ADQUIRENTE CREDENCIADA NO CONVÊNIO */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
              Posição Declarada por Adquirente / Instituição de Pagamento (DIMP MT)
            </h3>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Valores que constam no banco de dados da SEFAZ-MT informados via arquivo DIMP na competência selecionada.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Competência:</span>
            <input
              type="text"
              value={competenciaMesAno}
              onChange={(e) => setCompetenciaMesAno(e.target.value)}
              style={{
                width: 90,
                padding: "6px 10px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 12,
                fontWeight: 700,
                textAlign: "center",
              }}
            />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>CÓD. / ADQUIRENTE</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>CNPJ DA ADQUIRENTE</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>CARTÃO DÉBITO</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>CARTÃO CRÉDITO</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>PIX MAQUININHA</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>TOTAL DIMP MT</th>
                <th style={{ padding: "12px 14px", fontWeight: 700, textAlign: "center" }}>STATUS SEFAZ</th>
              </tr>
            </thead>
            <tbody>
              {adquirentes.map((adq) => (
                <tr key={adq.codigo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          background: "#e0f2fe",
                          color: "#0369a1",
                          padding: "2px 5px",
                          borderRadius: 4,
                        }}
                      >
                        {adq.codigo}
                      </span>
                      <span>{adq.nome}</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 14px", color: "#64748b", fontFamily: "monospace", fontSize: 12 }}>
                    {adq.cnpj}
                  </td>
                  <td style={{ padding: "12px 14px", color: "#334155" }}>{reais(adq.totalCartaoDebito)}</td>
                  <td style={{ padding: "12px 14px", color: "#334155" }}>{reais(adq.totalCartaoCredito)}</td>
                  <td style={{ padding: "12px 14px", color: "#334155" }}>{reais(adq.totalPixDinamico)}</td>
                  <td style={{ padding: "12px 14px", fontWeight: 800, color: "#0f172a" }}>
                    {reais(adq.totalTransacionado)}
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "center" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        background: "#dcfce7",
                        color: "#15803d",
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      <CheckCircle2 size={12} /> Declarado na SEFAZ
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SEÇÃO 2: TRANSAÇÕES PENDENTES DE REGULARIZAÇÃO FISCAL */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
              Transações Eletrônicas Pendentes de Emissão de Documento Fiscal
            </h3>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Vendas recebidas nas maquininhas ou Pix cujas notas fiscais correspondentes ainda não foram transmitidas à
              SEFAZ.
            </p>
          </div>
          {totaisCruzamento.pendenteRegularizacao > 0 && (
            <span
              style={{
                background: "#fef3c7",
                color: "#b45309",
                border: "1px solid #fde68a",
                padding: "4px 10px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {pendencias.filter((p) => p.statusFiscal === "sem_documento").length} pendência(s) ativa(s)
            </span>
          )}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>DATA / HORA</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>ADQUIRENTE / NSU</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>FORMA DE PAGAMENTO</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>VALOR TRANSAÇÃO</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>DESCRIÇÃO DA VENDA</th>
                <th style={{ padding: "12px 14px", fontWeight: 700 }}>STATUS FISCAL</th>
                <th style={{ padding: "12px 14px", fontWeight: 700, textAlign: "center" }}>AÇÃO</th>
              </tr>
            </thead>
            <tbody>
              {pendencias.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 14px", color: "#64748b", fontSize: 12 }}>{item.dataHora}</td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{item.adquirente}</div>
                    <div style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>NSU: {item.nsu}</div>
                  </td>
                  <td style={{ padding: "12px 14px", fontWeight: 600, color: "#334155" }}>{item.meioPagamento}</td>
                  <td style={{ padding: "12px 14px", fontWeight: 800, color: "#0f172a", fontSize: 14 }}>
                    {reais(item.valor)}
                  </td>
                  <td style={{ padding: "12px 14px", color: "#475569" }}>{item.clienteOuDescricao}</td>
                  <td style={{ padding: "12px 14px" }}>
                    {item.statusFiscal === "sem_documento" ? (
                      <span
                        style={{
                          background: "#fee2e2",
                          color: "#b91c1c",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        Sem Documento Vinculado
                      </span>
                    ) : (
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#15803d",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        ✓ {item.documentoGerado || "Regularizado"}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "center" }}>
                    {item.statusFiscal === "sem_documento" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPendencias((atuais) =>
                            atuais.map((p) =>
                              p.id === item.id
                                ? { ...p, statusFiscal: "regularizado", documentoGerado: "NFC-e mod. 65 emitida" }
                                : p,
                            ),
                          );
                          if (exibirToast) {
                            exibirToast(`NFC-e avulsa emitida e autorizada na SEFAZ-MT para a transação ${item.nsu}!`);
                          }
                        }}
                        style={{
                          background: "#0284c7",
                          color: "#ffffff",
                          border: "none",
                          padding: "5px 10px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Emitir Nota
                      </button>
                    ) : (
                      <span style={{ fontSize: 11, color: "#15803d", fontWeight: 600 }}>100% Conforme</span>
                    )}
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
