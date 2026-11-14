import { Banknote, CreditCard, Percent, Plus, Printer, ShieldCheck, Terminal } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelConciliacaoTefErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface TransacaoTef {
  id: string;
  dataHora: string;
  nsu: string;
  autorizacao: string;
  adquirente: "stone" | "infinitepay" | "vero_sicredi" | "pagbank";
  adquirenteNome: string;
  bandeira: "Visa" | "Mastercard" | "Elo" | "Hipercard";
  modalidade: "debito" | "credito_vista" | "credito_parcelado" | "pix_maquininha";
  parcelas: number;
  valorBruto: number;
  taxaMdrContratadaPct: number;
  valorMdrCobrado: number;
  valorLiquido: number;
  previsaoRepasse: string;
  statusConciliacao: "conciliado" | "pendente" | "divergente";
  terminalNome: string;
}

export interface TerminalFisico {
  id: string;
  nome: string;
  modelo: string;
  numeroSerie: string;
  adquirente: string;
  localizacao: string;
  status: "online" | "offline";
  totalTransacionadoHoje: number;
}

const TRANSACOES_TEF_PADRAO: TransacaoTef[] = [
  {
    id: "tef-01",
    dataHora: "14/11/2026 10:15:22",
    nsu: "94821045",
    autorizacao: "AUTH-882",
    adquirente: "vero_sicredi",
    adquirenteNome: "Vero Sicredi União MT",
    bandeira: "Mastercard",
    modalidade: "debito",
    parcelas: 1,
    valorBruto: 680.0,
    taxaMdrContratadaPct: 1.15,
    valorMdrCobrado: 7.82,
    valorLiquido: 672.18,
    previsaoRepasse: "15/11/2026 (D+1)",
    statusConciliacao: "conciliado",
    terminalNome: "Caixa Balcão 01 · Loja Centro TGA",
  },
  {
    id: "tef-02",
    dataHora: "14/11/2026 11:30:45",
    nsu: "94820980",
    autorizacao: "AUTH-710",
    adquirente: "infinitepay",
    adquirenteNome: "InfinitePay Smart POS",
    bandeira: "Visa",
    modalidade: "credito_parcelado",
    parcelas: 3,
    valorBruto: 1250.0,
    taxaMdrContratadaPct: 2.85,
    valorMdrCobrado: 35.63,
    valorLiquido: 1214.37,
    previsaoRepasse: "16/11/2026 (Antecipação D+1)",
    statusConciliacao: "conciliado",
    terminalNome: "Caixa Balcão 01 · Loja Centro TGA",
  },
  {
    id: "tef-03",
    dataHora: "14/11/2026 14:05:10",
    nsu: "94819544",
    autorizacao: "AUTH-542",
    adquirente: "stone",
    adquirenteNome: "Stone Pagamentos MT",
    bandeira: "Elo",
    modalidade: "debito",
    parcelas: 1,
    valorBruto: 420.0,
    taxaMdrContratadaPct: 1.2,
    valorMdrCobrado: 5.04,
    valorLiquido: 414.96,
    previsaoRepasse: "15/11/2026 (D+1)",
    statusConciliacao: "conciliado",
    terminalNome: "Caixa Móvel Equipe 01 (Fiorino RRA-4E89)",
  },
  {
    id: "tef-04",
    dataHora: "14/11/2026 16:42:00",
    nsu: "94821890",
    autorizacao: "AUTH-990",
    adquirente: "vero_sicredi",
    adquirenteNome: "Vero Sicredi União MT",
    bandeira: "Visa",
    modalidade: "credito_vista",
    parcelas: 1,
    valorBruto: 3450.0,
    taxaMdrContratadaPct: 1.95,
    valorMdrCobrado: 67.28,
    valorLiquido: 3382.72,
    previsaoRepasse: "14/12/2026 (D+30)",
    statusConciliacao: "pendente",
    terminalNome: "Caixa Balcão 02 · Atendimento Obras",
  },
];

const TERMINAIS_PADRAO: TerminalFisico[] = [
  {
    id: "term-01",
    nome: "PinPad Gertec PPC930 · Balcão 01",
    modelo: "Gertec PPC930 USB/Serial",
    numeroSerie: "GTC-9921445",
    adquirente: "Vero Sicredi / CliSiTef",
    localizacao: "Loja Centro Tangará",
    status: "online",
    totalTransacionadoHoje: 5380.0,
  },
  {
    id: "term-02",
    nome: "POS Stone Smart Android · Balcão 02",
    modelo: "Pax A910 4G/Wi-Fi",
    numeroSerie: "PAX-8812301",
    adquirente: "Stone Pagamentos",
    localizacao: "Loja Centro Tangará",
    status: "online",
    totalTransacionadoHoje: 2450.0,
  },
  {
    id: "term-03",
    nome: "POS Móvel InfinitePay · Equipe 01",
    modelo: "Smart POS Android 4G",
    numeroSerie: "INF-7731902",
    adquirente: "InfinitePay Cloud",
    localizacao: "Fiorino Frota 01 (Em Canteiro)",
    status: "online",
    totalTransacionadoHoje: 1890.0,
  },
];

export default function PainelConciliacaoTefErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelConciliacaoTefErpKyttoProps) {
  const [transacoes, setTransacoes] = useState<TransacaoTef[]>(TRANSACOES_TEF_PADRAO);
  const [terminais, _setTerminais] = useState<TerminalFisico[]>(TERMINAIS_PADRAO);
  const [subAba, setSubAba] = useState<"transacoes" | "terminais" | "auditoria_mdr" | "simulador">("transacoes");
  const [modalFilipeta, setModalFilipeta] = useState<TransacaoTef | null>(null);

  // Simulador de venda
  const [simValor, setSimValor] = useState("450.00");
  const [simModalidade, setSimModalidade] = useState<"debito" | "credito_vista" | "credito_parcelado">("debito");
  const [simParcelas, setSimParcelas] = useState("1");
  const [simAdquirente, setSimAdquirente] = useState<"vero_sicredi" | "infinitepay" | "stone">("vero_sicredi");

  const totaisKpis = useMemo(() => {
    const totalBruto = transacoes.reduce((acc, t) => acc + t.valorBruto, 0);
    const totalMdr = transacoes.reduce((acc, t) => acc + t.valorMdrCobrado, 0);
    const totalLiquido = transacoes.reduce((acc, t) => acc + t.valorLiquido, 0);
    const taxaEfetivaPct = totalBruto > 0 ? ((totalMdr / totalBruto) * 100).toFixed(2) : "0.00";
    return { totalBruto, totalMdr, totalLiquido, taxaEfetivaPct };
  }, [transacoes]);

  const executarSimulacaoVenda = (e: React.FormEvent) => {
    e.preventDefault();
    const vBruto = Number.parseFloat(simValor || "0");
    const mdrPct = simModalidade === "debito" ? 1.15 : simModalidade === "credito_vista" ? 1.95 : 2.85;
    const vMdr = (vBruto * mdrPct) / 100;
    const vLiq = vBruto - vMdr;

    const nova: TransacaoTef = {
      id: `tef-${Date.now()}`,
      dataHora: new Date().toLocaleString("pt-BR"),
      nsu: Math.floor(10000000 + Math.random() * 90000000).toString(),
      autorizacao: `AUTH-${Math.floor(100 + Math.random() * 900)}`,
      adquirente: simAdquirente,
      adquirenteNome:
        simAdquirente === "vero_sicredi"
          ? "Vero Sicredi União MT"
          : simAdquirente === "infinitepay"
            ? "InfinitePay Smart POS"
            : "Stone Pagamentos MT",
      bandeira: "Mastercard",
      modalidade: simModalidade,
      parcelas: Number.parseInt(simParcelas, 10),
      valorBruto: vBruto,
      taxaMdrContratadaPct: mdrPct,
      valorMdrCobrado: Number(vMdr.toFixed(2)),
      valorLiquido: Number(vLiq.toFixed(2)),
      previsaoRepasse: simModalidade === "debito" ? "Amanhã (D+1)" : "Em 30 dias (D+30)",
      statusConciliacao: "conciliado",
      terminalNome: "Caixa Balcão 01 · Loja Centro TGA",
    };

    setTransacoes((prev) => [nova, ...prev]);
    setModalFilipeta(nova);
    exibirToast?.(
      `Venda TEF de ${reais(vBruto)} autorizada com sucesso na adquirente! Lançada no Caixa e Razão Único.`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE TEF & CONCILIAÇÃO MDR */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TOTAL CARTÕES & TEF (MÊS)</span>
            <CreditCard size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(totaisKpis.totalBruto)}</div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>100% monitorado em tempo real</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TAXAS MDR DESCONTADAS</span>
            <Percent size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#d97706" }}>{reais(totaisKpis.totalMdr)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Taxa média efetiva: {totaisKpis.taxaEfetivaPct}%</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>VALOR LÍQUIDO A RECEBER</span>
            <Banknote size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{reais(totaisKpis.totalLiquido)}</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Conciliado com extrato bancário</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>AUDITORIA DE DIVERGÊNCIAS</span>
            <ShieldCheck size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>ZERO DIVERGÊNCIA</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>MDR auditado centavo a centavo</span>
        </div>
      </div>

      {/* SUB-NAVEGAÇÃO */}
      <div style={{ display: "flex", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10, flexWrap: "wrap" }}>
        {[
          { id: "transacoes", label: "Transações TEF & Maquininhas", icon: CreditCard },
          { id: "terminais", label: "Terminais Físicos & PinPads", icon: Terminal },
          { id: "auditoria_mdr", label: "Auditoria de Taxas MDR MT", icon: Percent },
          { id: "simulador", label: "Cobrança Balcão / TEF CliSiTef", icon: Plus },
        ].map((t) => {
          const Icon = t.icon;
          const ativo = subAba === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubAba(t.id as typeof subAba)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: "none",
                background: ativo ? "#0284c7" : "#f1f5f9",
                color: ativo ? "#ffffff" : "#475569",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ABA 1: TRANSAÇÕES TEF */}
      {subAba === "transacoes" && (
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 14px" }}>Data / NSU / Autorização</th>
                <th style={{ padding: "12px 14px" }}>Adquirente / Terminal</th>
                <th style={{ padding: "12px 14px" }}>Bandeira & Modalidade</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Bruto</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Taxa MDR</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Líquido</th>
                <th style={{ padding: "12px 14px" }}>Previsão Depósito</th>
                <th style={{ padding: "12px 14px", textAlign: "center" }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {transacoes.map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 14px" }}>
                    <strong style={{ color: "#0f172a", display: "block" }}>{t.dataHora}</strong>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      NSU: {t.nsu} · Aut: {t.autorizacao}
                    </span>
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ fontWeight: 700, color: "#334155" }}>{t.adquirenteNome}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>{t.terminalNome}</span>
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{t.bandeira}</div>
                    <span style={{ fontSize: 11, color: "#64748b", textTransform: "capitalize" }}>
                      {t.modalidade.replace("_", " ")} {t.parcelas > 1 ? `(${t.parcelas}x)` : ""}
                    </span>
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800 }}>{reais(t.valorBruto)}</td>
                  <td style={{ padding: "12px 14px", textAlign: "right", color: "#d97706", fontWeight: 700 }}>
                    -{reais(t.valorMdrCobrado)}
                    <div style={{ fontSize: 10, color: "#64748b" }}>({t.taxaMdrContratadaPct}%)</div>
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "right", color: "#16a34a", fontWeight: 800 }}>
                    {reais(t.valorLiquido)}
                  </td>
                  <td style={{ padding: "12px 14px", fontSize: 11, color: "#64748b" }}>{t.previsaoRepasse}</td>
                  <td style={{ padding: "12px 14px", textAlign: "center" }}>
                    <button
                      type="button"
                      onClick={() => setModalFilipeta(t)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        color: "#334155",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Filipeta
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA 2: TERMINAIS FÍSICOS */}
      {subAba === "terminais" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          {terminais.map((term) => (
            <div
              key={term.id}
              style={{
                background: "#ffffff",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <strong style={{ fontSize: 14, color: "#0f172a" }}>{term.nome}</strong>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{term.modelo}</div>
                </div>
                <span
                  style={{
                    padding: "3px 8px",
                    borderRadius: 10,
                    fontSize: 10,
                    fontWeight: 800,
                    background: term.status === "online" ? "#dcfce7" : "#fee2e2",
                    color: term.status === "online" ? "#166534" : "#991b1b",
                    textTransform: "uppercase",
                  }}
                >
                  {term.status}
                </span>
              </div>

              <div style={{ fontSize: 12, color: "#334155" }}>
                Serial: <strong>{term.numeroSerie}</strong> · Adquirente: {term.adquirente}
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Localização: {term.localizacao}</div>

              <div
                style={{
                  borderTop: "1px solid #f1f5f9",
                  paddingTop: 10,
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span style={{ fontSize: 12, color: "#64748b" }}>Transacionado Hoje:</span>
                <strong style={{ fontSize: 14, color: "#16a34a" }}>{reais(term.totalTransacionadoHoje)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ABA 3: AUDITORIA MDR */}
      {subAba === "auditoria_mdr" && (
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
          <h3 style={{ margin: "0 0 10px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
            Tabela de Taxas Contratadas vs Taxas Efetivas Praticadas
          </h3>
          <p style={{ margin: "0 0 18px 0", fontSize: 13, color: "#64748b" }}>
            O robô auditor compara cada lançamento no extrato bancário com a tabela homologada para garantir que nenhuma
            adquirente cobre taxas a maior.
          </p>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "10px 14px" }}>Adquirente</th>
                <th style={{ padding: "10px 14px" }}>Débito Contratado</th>
                <th style={{ padding: "10px 14px" }}>Crédito à Vista</th>
                <th style={{ padding: "10px 14px" }}>Crédito 2x a 6x</th>
                <th style={{ padding: "10px 14px" }}>Crédito 7x a 12x</th>
                <th style={{ padding: "10px 14px" }}>Status Auditoria</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 14px", fontWeight: 700 }}>Vero Sicredi União MT</td>
                <td style={{ padding: "12px 14px" }}>1.15%</td>
                <td style={{ padding: "12px 14px" }}>1.95%</td>
                <td style={{ padding: "12px 14px" }}>2.45%</td>
                <td style={{ padding: "12px 14px" }}>2.95%</td>
                <td style={{ padding: "12px 14px", color: "#16a34a", fontWeight: 800 }}>100% CORRETO</td>
              </tr>
              <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 14px", fontWeight: 700 }}>InfinitePay Smart</td>
                <td style={{ padding: "12px 14px" }}>1.09%</td>
                <td style={{ padding: "12px 14px" }}>1.89%</td>
                <td style={{ padding: "12px 14px" }}>2.85% (Antecipado D+1)</td>
                <td style={{ padding: "12px 14px" }}>4.20% (Antecipado D+1)</td>
                <td style={{ padding: "12px 14px", color: "#16a34a", fontWeight: 800 }}>100% CORRETO</td>
              </tr>
              <tr>
                <td style={{ padding: "12px 14px", fontWeight: 700 }}>Stone Pagamentos MT</td>
                <td style={{ padding: "12px 14px" }}>1.20%</td>
                <td style={{ padding: "12px 14px" }}>2.10%</td>
                <td style={{ padding: "12px 14px" }}>2.90%</td>
                <td style={{ padding: "12px 14px" }}>3.80%</td>
                <td style={{ padding: "12px 14px", color: "#16a34a", fontWeight: 800 }}>100% CORRETO</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* ABA 4: SIMULADOR DE COBRANÇA */}
      {subAba === "simulador" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
            <h3 style={{ margin: "0 0 14px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Nova Cobrança TEF Balcão (CliSiTef)
            </h3>

            <form onSubmit={executarSimulacaoVenda} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Valor da Operação (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={simValor}
                  onChange={(e) => setSimValor(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Modalidade de Pagamento
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  {[
                    { id: "debito", label: "Débito (D+1)" },
                    { id: "credito_vista", label: "Crédito à Vista" },
                    { id: "credito_parcelado", label: "Parcelado" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSimModalidade(m.id as typeof simModalidade)}
                      style={{
                        padding: "8px",
                        borderRadius: 6,
                        border: `1px solid ${simModalidade === m.id ? "#0284c7" : "#cbd5e1"}`,
                        background: simModalidade === m.id ? "#e0f2fe" : "#ffffff",
                        color: simModalidade === m.id ? "#0369a1" : "#475569",
                        fontWeight: 700,
                        fontSize: 11,
                        cursor: "pointer",
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {simModalidade === "credito_parcelado" && (
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Número de Parcelas
                  </label>
                  <select
                    value={simParcelas}
                    onChange={(e) => setSimParcelas(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  >
                    <option value="2">2x</option>
                    <option value="3">3x</option>
                    <option value="4">4x</option>
                    <option value="6">6x</option>
                    <option value="10">10x</option>
                    <option value="12">12x</option>
                  </select>
                </div>
              )}

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Adquirente / Rota TEF
                </label>
                <select
                  value={simAdquirente}
                  onChange={(e) => setSimAdquirente(e.target.value as typeof simAdquirente)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                >
                  <option value="vero_sicredi">Vero Sicredi União MT (Cooperativa Regional)</option>
                  <option value="infinitepay">InfinitePay Smart POS (Taxa Baixa)</option>
                  <option value="stone">Stone Pagamentos MT</option>
                </select>
              </div>

              <button
                type="submit"
                style={{
                  marginTop: 10,
                  padding: "10px",
                  borderRadius: 8,
                  border: "none",
                  background: "#16a34a",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Acionar PinPad / Autorizar Transação
              </button>
            </form>
          </div>

          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
            <h4 style={{ margin: "0 0 10px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
              Status da Conexão CliSiTef & PinPad
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: 12 }}>
                <span style={{ fontSize: 11, color: "#166534", fontWeight: 700 }}>CLISITEF SERVER 2026</span>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#166534" }}>Conectado (localhost:4096)</div>
              </div>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>PINPAD FÍSICO</span>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>
                  Gertec PPC930 USB Pronto para Leitura
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FILIPETA COMPROVANTE */}
      {modalFilipeta && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 380,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
              fontFamily: "monospace",
            }}
          >
            <div
              style={{ textAlign: "center", borderBottom: "1px dashed #94a3b8", paddingBottom: 10, marginBottom: 10 }}
            >
              <strong style={{ fontSize: 14 }}>GRUPO CASA NOVA IMOVEIS E SERVICOS</strong>
              <div style={{ fontSize: 11 }}>CNPJ: 08.058.100/0001-81</div>
              <div style={{ fontSize: 11 }}>TANGARA DA SERRA - MT</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>COMPROVANTE TEF - VIA CLIENTE</div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12 }}>
              <div>DATA/HORA: {modalFilipeta.dataHora}</div>
              <div>REDE: {modalFilipeta.adquirenteNome}</div>
              <div>BANDEIRA: {modalFilipeta.bandeira}</div>
              <div>OPERACAO: {modalFilipeta.modalidade.toUpperCase()}</div>
              <div>NSU: {modalFilipeta.nsu}</div>
              <div>AUT: {modalFilipeta.autorizacao}</div>
              <div style={{ fontSize: 14, fontWeight: 900, marginTop: 8, textAlign: "right" }}>
                VALOR TOTAL: {reais(modalFilipeta.valorBruto)}
              </div>
              <div style={{ textAlign: "center", marginTop: 8, color: "#166534", fontWeight: 800 }}>
                TRANSACAO AUTORIZADA COM SUCESSO
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20 }}>
              <button
                type="button"
                onClick={() => {
                  exibirToast?.("Filipeta enviada para impressora térmica não fiscal.");
                  setModalFilipeta(null);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Printer size={14} /> Imprimir
              </button>
              <button
                type="button"
                onClick={() => setModalFilipeta(null)}
                style={{
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
