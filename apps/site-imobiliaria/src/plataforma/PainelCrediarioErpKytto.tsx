import { AlertTriangle, BadgeAlert, CreditCard, MessageCircle, Plus, Send, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelCrediarioErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface ParcelaCrediario {
  numero: number;
  vencimento: string;
  valor: number;
  status: "pago" | "aberto" | "vencido";
  pagoEm?: string;
  linhaDigitavelPix: string;
}

export interface ContaCrediario {
  id: string;
  numeroContrato: string;
  clienteNome: string;
  cpf: string;
  telefone: string;
  cidade: string;
  descricaoCompra: string;
  valorTotal: number;
  valorEntrada: number;
  valorRestante: number;
  numParcelas: number;
  diaVencimento: number;
  status: "ativo" | "liquidado" | "inadimplente" | "renegociado";
  limiteDisponivel: number;
  scoreRisco: "baixo" | "medio" | "alto";
  parcelas: ParcelaCrediario[];
  diasAtraso?: number;
}

const CONTAS_CREDIARIO_PADRAO: ContaCrediario[] = [
  {
    id: "cred-01",
    numeroContrato: "CRD-2026/041",
    clienteNome: "Sebastião Moreira de Souza",
    cpf: "348.910.451-22",
    telefone: "65999441122",
    cidade: "Tangará da Serra / MT",
    descricaoCompra: "Kit Porcelanato Acetinado 80x80 + Argamassa AC-III Obra Residencial",
    valorTotal: 5800.0,
    valorEntrada: 1000.0,
    valorRestante: 4800.0,
    numParcelas: 4,
    diaVencimento: 15,
    status: "ativo",
    limiteDisponivel: 10000.0,
    scoreRisco: "baixo",
    parcelas: [
      {
        numero: 1,
        vencimento: "15/10/2026",
        valor: 1200.0,
        status: "pago",
        pagoEm: "15/10/2026",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd041-p1-chave-pix-tga",
      },
      {
        numero: 2,
        vencimento: "15/11/2026",
        valor: 1200.0,
        status: "aberto",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd041-p2-chave-pix-tga",
      },
      {
        numero: 3,
        vencimento: "15/12/2026",
        valor: 1200.0,
        status: "aberto",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd041-p3-chave-pix-tga",
      },
      {
        numero: 4,
        vencimento: "15/01/2027",
        valor: 1200.0,
        status: "aberto",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd041-p4-chave-pix-tga",
      },
    ],
  },
  {
    id: "cred-02",
    numeroContrato: "CRD-2026/038",
    clienteNome: "Márcia Helena Barreto",
    cpf: "512.678.901-44",
    telefone: "65988223344",
    cidade: "Nova Olímpia / MT",
    descricaoCompra: "Reforma Elétrica e Padrão Bifásico Bifocal com Chuveiros",
    valorTotal: 2950.0,
    valorEntrada: 500.0,
    valorRestante: 2450.0,
    numParcelas: 3,
    diaVencimento: 10,
    status: "inadimplente",
    limiteDisponivel: 4000.0,
    scoreRisco: "medio",
    diasAtraso: 4,
    parcelas: [
      {
        numero: 1,
        vencimento: "10/10/2026",
        valor: 816.66,
        status: "pago",
        pagoEm: "10/10/2026",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd038-p1-chave-pix-tga",
      },
      {
        numero: 2,
        vencimento: "10/11/2026",
        valor: 816.67,
        status: "vencido",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd038-p2-chave-pix-tga",
      },
      {
        numero: 3,
        vencimento: "10/12/2026",
        valor: 816.67,
        status: "aberto",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd038-p3-chave-pix-tga",
      },
    ],
  },
  {
    id: "cred-03",
    numeroContrato: "CRD-2026/029",
    clienteNome: "Valdemir Antunes Ferreira",
    cpf: "721.345.890-77",
    telefone: "65999778899",
    cidade: "Tangará da Serra / MT",
    descricaoCompra: "Fossa Séptica Biodigestora 1.500L + Tubos de Esgoto e Caixa Gordura",
    valorTotal: 4200.0,
    valorEntrada: 1200.0,
    valorRestante: 3000.0,
    numParcelas: 3,
    diaVencimento: 20,
    status: "liquidado",
    limiteDisponivel: 8000.0,
    scoreRisco: "baixo",
    parcelas: [
      {
        numero: 1,
        vencimento: "20/08/2026",
        valor: 1000.0,
        status: "pago",
        pagoEm: "19/08/2026",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd029-p1",
      },
      {
        numero: 2,
        vencimento: "20/09/2026",
        valor: 1000.0,
        status: "pago",
        pagoEm: "20/09/2026",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd029-p2",
      },
      {
        numero: 3,
        vencimento: "20/10/2026",
        valor: 1000.0,
        status: "pago",
        pagoEm: "18/10/2026",
        linhaDigitavelPix: "00020126580014BR.GOV.BCB.PIX0136cred-crd029-p3",
      },
    ],
  },
];

export default function PainelCrediarioErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelCrediarioErpKyttoProps) {
  const [contas, setContas] = useState<ContaCrediario[]>(CONTAS_CREDIARIO_PADRAO);
  const [subAba, setSubAba] = useState<"contas" | "inadimplencia" | "regua_cobranca" | "simulador">("contas");
  const [contaSelecionada, setContaSelecionada] = useState<ContaCrediario | null>(null);

  // Formulário de simulação de carnê
  const [simNome, setSimNome] = useState("");
  const [simValorTotal, setSimValorTotal] = useState("3000");
  const [simEntrada, setSimEntrada] = useState("500");
  const [simParcelas, setSimParcelas] = useState("4");
  const [simDiaVencimento, setSimDiaVencimento] = useState("15");

  const totaisKpis = useMemo(() => {
    const totalCarteira = contas.reduce((acc, c) => acc + c.valorRestante, 0);
    const ativas = contas.filter((c) => c.status === "ativo").length;
    const inadimplentes = contas.filter((c) => c.status === "inadimplente");
    const valorInadimplente = inadimplentes.reduce((acc, c) => {
      const vencidas = c.parcelas.filter((p) => p.status === "vencido");
      return acc + vencidas.reduce((sub, p) => sub + p.valor, 0);
    }, 0);
    const taxaInadimplencia = totalCarteira > 0 ? (valorInadimplente / totalCarteira) * 100 : 0;
    return { totalCarteira, ativas, valorInadimplente, taxaInadimplencia: taxaInadimplencia.toFixed(1) };
  }, [contas]);

  const parcelasSimuladas = useMemo(() => {
    const total = Number.parseFloat(simValorTotal || "0");
    const entrada = Number.parseFloat(simEntrada || "0");
    const n = Number.parseInt(simParcelas || "1", 10);
    const restante = Math.max(0, total - entrada);
    if (n <= 0) return [];
    const valorParcela = restante / n;
    return Array.from({ length: n }, (_, i) => ({
      numero: i + 1,
      valor: valorParcela,
      dia: simDiaVencimento,
    }));
  }, [simValorTotal, simEntrada, simParcelas, simDiaVencimento]);

  const dispararWhatsAppCobranca = (conta: ContaCrediario) => {
    exibirToast?.(
      `Disparo de cobrança via WhatsApp Guimaraes IA para ${conta.clienteNome} (${conta.telefone}) com chave Pix Copia e Cola enviada!`,
    );
  };

  const baixarParcela = (contaId: string, parcelaNum: number) => {
    setContas((prev) =>
      prev.map((c) => {
        if (c.id !== contaId) return c;
        const novasParcelas = c.parcelas.map((p) =>
          p.numero === parcelaNum
            ? { ...p, status: "pago" as const, pagoEm: new Date().toLocaleDateString("pt-BR") }
            : p,
        );
        const todasPagas = novasParcelas.every((p) => p.status === "pago");
        return {
          ...c,
          status: todasPagas ? "liquidado" : c.status,
          parcelas: novasParcelas,
        };
      }),
    );
    exibirToast?.(`Parcela ${parcelaNum} baixada e recebimento registrado no Razão Único!`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE CARTEIRA CREDIÁRIO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>CARTEIRA CREDIÁRIO PRÓPRIO</span>
            <CreditCard size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(totaisKpis.totalCarteira)}</div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>{totaisKpis.ativas} contratos ativos</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TAXA DE INADIMPLÊNCIA</span>
            <BadgeAlert size={18} color="#dc2626" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#dc2626" }}>{totaisKpis.taxaInadimplencia}%</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>{reais(totaisKpis.valorInadimplente)} em atraso</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>RÉGUA WHATSAPP GUIMARAES IA</span>
            <MessageCircle size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>AUTOMATIZADA</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Avisos D-3, D0 e D+3</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>POLÍTICA DE SCORE REGIONAL</span>
            <ShieldCheck size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>ANÁLISE MT ATIVA</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Limite rotativo Tangará e região</span>
        </div>
      </div>

      {/* SUB-NAVEGAÇÃO */}
      <div style={{ display: "flex", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10, flexWrap: "wrap" }}>
        {[
          { id: "contas", label: "Contas & Carnês do Crediário", icon: CreditCard },
          { id: "inadimplencia", label: "Inadimplência & Cobrança", icon: BadgeAlert },
          { id: "regua_cobranca", label: "Régua Automatizada WhatsApp", icon: MessageCircle },
          { id: "simulador", label: "Novo Carnê / Simulador de Parcelas", icon: Plus },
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

      {/* ABA 1: CONTAS E CARNÊS */}
      {subAba === "contas" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 14px" }}>Contrato / Cliente</th>
                  <th style={{ padding: "12px 14px" }}>Descrição da Compra</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Total</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Restante</th>
                  <th style={{ padding: "12px 14px" }}>Parcelas</th>
                  <th style={{ padding: "12px 14px" }}>Status</th>
                  <th style={{ padding: "12px 14px", textAlign: "center" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {contas.map((c) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ color: "#0f172a" }}>{c.numeroContrato}</strong>
                      <div style={{ fontSize: 12, color: "#334155" }}>{c.clienteNome}</div>
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        CPF: {c.cpf} · {c.cidade}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", maxWidth: 260, fontSize: 12, color: "#475569" }}>
                      {c.descricaoCompra}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 700 }}>{reais(c.valorTotal)}</td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800, color: "#0284c7" }}>
                      {reais(c.valorRestante)}
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: 12 }}>
                      {c.parcelas.filter((p) => p.status === "pago").length}/{c.numParcelas} pagas
                      <div style={{ fontSize: 11, color: "#64748b" }}>Vence todo dia {c.diaVencimento}</div>
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: 8,
                          fontSize: 10,
                          fontWeight: 800,
                          background:
                            c.status === "liquidado" ? "#dcfce7" : c.status === "inadimplente" ? "#fee2e2" : "#FFF7ED",
                          color:
                            c.status === "liquidado" ? "#166534" : c.status === "inadimplente" ? "#991b1b" : "#0369a1",
                          textTransform: "uppercase",
                        }}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => setContaSelecionada(c)}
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
                        Ver Carnê
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 2: INADIMPLÊNCIA & RECUPERAÇÃO */}
      {subAba === "inadimplencia" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#991b1b", fontWeight: 800 }}>
              <AlertTriangle size={20} />
              <span>Contas com Parcelas Vencidas e Ações de Cobrança em Andamento</span>
            </div>
            <p style={{ margin: "6px 0 0 0", fontSize: 12, color: "#7f1d1d" }}>
              Régua com notificações automáticas via WhatsApp com botões de pagamento Pix instantâneo e renegociação
              gerencial.
            </p>
          </div>

          {contas
            .filter((c) => c.status === "inadimplente")
            .map((c) => (
              <div
                key={c.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: 18,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>{c.clienteNome}</strong>
                    <span
                      style={{
                        background: "#fee2e2",
                        color: "#991b1b",
                        fontSize: 10,
                        fontWeight: 800,
                        padding: "2px 6px",
                        borderRadius: 6,
                      }}
                    >
                      {c.diasAtraso} dias em atraso
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Contrato: {c.numeroContrato} · Telefone: {c.telefone} · CPF: {c.cpf}
                  </div>
                  <div style={{ fontSize: 12, color: "#334155", marginTop: 2 }}>{c.descricaoCompra}</div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => dispararWhatsAppCobranca(c)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 8,
                      border: "none",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Send size={14} /> Cobrar WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exibirToast?.(
                        `Abrir termo de renegociação para ${c.clienteNome}: reparcelamento em até 6x com desconto de juros.`,
                      )
                    }
                    style={{
                      padding: "8px 14px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Renegociar Dívida
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* ABA 3: RÉGUA DE COBRANÇA */}
      {subAba === "regua_cobranca" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
            <h3 style={{ margin: "0 0 10px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Parâmetros da Régua de Cobrança WhatsApp (Guimaraes IA)
            </h3>
            <p style={{ margin: "0 0 18px 0", fontSize: 13, color: "#64748b" }}>
              Disparos programados por webhook e Meta WhatsApp Cloud API para redução ativa do PDD (Provisão de
              Devedores Duvidosos).
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 14, border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <strong style={{ fontSize: 13, color: "#0284c7" }}>Fase 1: Lembrete Preventivo (D-3)</strong>
                  <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 700 }}>ATIVO</span>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#475569" }}>
                  "Olá, [Nome]! Lembrando que sua parcela do crediário vence em 3 dias. Segue o código Pix para sua
                  comodidade."
                </p>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 14, border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <strong style={{ fontSize: 13, color: "#f59e0b" }}>Fase 2: Dia do Vencimento (D0)</strong>
                  <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 700 }}>ATIVO</span>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#475569" }}>
                  "Sua parcela do crediário Guimarães / Resolve vence hoje! Pague com Pix Copia e Cola instantâneo sem
                  juros."
                </p>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 14, border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <strong style={{ fontSize: 13, color: "#dc2626" }}>Fase 3: Cobrança Amigável (D+3)</strong>
                  <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 700 }}>ATIVO</span>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#475569" }}>
                  "Identificamos que sua parcela está pendente. Evite encargos e restrições no crediário. Clique para
                  quitar ou renegociar."
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: SIMULADOR DE CARNÊ */}
      {subAba === "simulador" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
            <h3 style={{ margin: "0 0 14px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Emissão de Novo Carnê de Crediário
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Nome do Cliente / Telefone
                </label>
                <input
                  type="text"
                  placeholder="Ex: Pedro Henrique (65 99911-2233)"
                  value={simNome}
                  onChange={(e) => setSimNome(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Valor Total da Compra (R$)
                  </label>
                  <input
                    type="number"
                    value={simValorTotal}
                    onChange={(e) => setSimValorTotal(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Entrada à Vista (R$)
                  </label>
                  <input
                    type="number"
                    value={simEntrada}
                    onChange={(e) => setSimEntrada(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Quantidade de Parcelas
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
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Melhor Dia de Vencimento
                  </label>
                  <select
                    value={simDiaVencimento}
                    onChange={(e) => setSimDiaVencimento(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  >
                    <option value="5">Dia 05</option>
                    <option value="10">Dia 10</option>
                    <option value="15">Dia 15</option>
                    <option value="20">Dia 20</option>
                    <option value="25">Dia 25</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  exibirToast?.(
                    `Carnê gerado com sucesso para ${simNome || "o cliente"} com ${simParcelas} parcelas e enviado para o WhatsApp!`,
                  )
                }
                style={{
                  marginTop: 10,
                  padding: "10px",
                  borderRadius: 8,
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Salvar Contrato & Emitir Carnê
              </button>
            </div>
          </div>

          {/* PREVIEW DO CARNÊ */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
            <h4 style={{ margin: "0 0 12px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
              Simulação das Folhas do Carnê
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {parcelasSimuladas.map((p) => (
                <div
                  key={p.numero}
                  style={{
                    background: "#f8fafc",
                    border: "1px dashed #cbd5e1",
                    borderRadius: 8,
                    padding: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13, color: "#0f172a" }}>Parcela {p.numero}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>Vence no dia {p.dia} dos meses subsequentes</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 900, color: "#0284c7" }}>{reais(p.valor)}</div>
                    <span style={{ fontSize: 10, color: "#16a34a", fontWeight: 700 }}>Com QR Pix Bacen</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALHES DO CARNÊ */}
      {contaSelecionada && (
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
              borderRadius: 16,
              padding: 24,
              width: "100%",
              maxWidth: 580,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <strong style={{ fontSize: 16, color: "#0f172a" }}>
                  Carnê de Crediário · {contaSelecionada.numeroContrato}
                </strong>
                <div style={{ fontSize: 12, color: "#64748b" }}>Cliente: {contaSelecionada.clienteNome}</div>
              </div>
              <button
                type="button"
                onClick={() => setContaSelecionada(null)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: 16,
                  cursor: "pointer",
                  color: "#64748b",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 380, overflowY: "auto" }}>
              {contaSelecionada.parcelas.map((p) => (
                <div
                  key={p.numero}
                  style={{
                    background: p.status === "pago" ? "#f0fdf4" : p.status === "vencido" ? "#fef2f2" : "#f8fafc",
                    border: `1px solid ${p.status === "pago" ? "#bbf7d0" : p.status === "vencido" ? "#fecaca" : "#e2e8f0"}`,
                    borderRadius: 8,
                    padding: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 800, fontSize: 13, color: "#0f172a" }}>Parcela {p.numero}</span>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      Vencimento: {p.vencimento} {p.pagoEm && `· Pago em ${p.pagoEm}`}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>{reais(p.valor)}</strong>
                    {p.status === "pago" ? (
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#16a34a" }}>PAGO</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => baixarParcela(contaSelecionada.id, p.numero)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "none",
                          background: "#16a34a",
                          color: "#ffffff",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Baixar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setContaSelecionada(null)}
                style={{
                  padding: "8px 18px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  fontWeight: 700,
                  fontSize: 13,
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
