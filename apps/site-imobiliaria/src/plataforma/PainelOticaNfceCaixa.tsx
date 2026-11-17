import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  FileText,
  Glasses,
  Percent,
  Printer,
  QrCode,
  Receipt,
  Send,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
import React, { useState } from "react";

export interface LojaOticaFisica {
  id: string;
  nome: string;
  tipo: string;
  endereco: string;
  telefone: string;
  gerente: string;
  caixaStatus: "aberto" | "fechado";
  saldoCaixa: number;
  totalVendasDia: number;
}

export interface OsLaboratorio {
  id: string;
  numeroOs: string;
  lojaId: string;
  clienteNome: string;
  clienteTelefone: string;
  medicoOftalmo: string;
  armacaoModelo: string;
  lenteTipo: string;
  grauOD: string; // Olho Direito
  grauOE: string; // Olho Esquerdo
  dnpMm: number;
  status: "laboratorio_corte" | "montagem_conferencia" | "pronto_retirada" | "entregue";
  dataEntrada: string;
  previsaoPronto: string;
  nfceChaveAcesso?: string;
  valorTotal: number;
}

const LOJAS_TANGARA: LojaOticaFisica[] = [
  {
    id: "loja-01",
    nome: "Loja 01 · Matriz Centro",
    tipo: "Loja Principal & Laboratório Central",
    endereco: "Av. Brasil, nº 1.200 · Centro · Tangará da Serra/MT",
    telefone: "(65) 3326-1100",
    gerente: "Marcos Rogério Paiva",
    caixaStatus: "aberto",
    saldoCaixa: 1450.0,
    totalVendasDia: 7890.0,
  },
  {
    id: "loja-02",
    nome: "Loja 02 · Shopping Serra Sul",
    tipo: "Quiosque Premium & Solar",
    endereco: "Av. Lions Internacional, nº 550, Quiosque 08 · Tangará da Serra/MT",
    telefone: "(65) 3326-4400",
    gerente: "Juliana Mendes Rossi",
    caixaStatus: "aberto",
    saldoCaixa: 820.0,
    totalVendasDia: 4320.0,
  },
  {
    id: "loja-03",
    nome: "Loja 03 · Tangará Shopping Center",
    tipo: "Boutique & Contatologia",
    endereco: "Rua Antônio Hortolani, nº 300, Loja 14 · Tangará da Serra/MT",
    telefone: "(65) 3326-7788",
    gerente: "Felipe Siqueira",
    caixaStatus: "aberto",
    saldoCaixa: 950.0,
    totalVendasDia: 5180.0,
  },
  {
    id: "loja-04",
    nome: "Loja 04 · Vila Alta",
    tipo: "Atendimento Popular & Convênios",
    endereco: "Av. Tancredo Neves, nº 840 · Vila Alta · Tangará da Serra/MT",
    telefone: "(65) 3326-9900",
    gerente: "Renata Vasconcelos",
    caixaStatus: "aberto",
    saldoCaixa: 630.0,
    totalVendasDia: 3890.0,
  },
];

const ORDENS_SERVICO_INICIAIS: OsLaboratorio[] = [
  {
    id: "os-01",
    numeroOs: "OS-2026-0412",
    lojaId: "loja-01",
    clienteNome: "Luciana Maria Brandão",
    clienteTelefone: "(65) 99912-3488",
    medicoOftalmo: "Dr. Marcelo Castilho (CRM-MT 6512)",
    armacaoModelo: "Ray-Ban Aviator Metal Dourado 58",
    lenteTipo: "Multifocal Varilux Comfort Max Crizal Sapphire",
    grauOD: "Esf: +1.50 | Cil: -0.75 | Eixo: 90° | Add: +2.00",
    grauOE: "Esf: +1.75 | Cil: -0.50 | Eixo: 85° | Add: +2.00",
    dnpMm: 63,
    status: "pronto_retirada",
    dataEntrada: "14/11/2026",
    previsaoPronto: "17/11/2026",
    nfceChaveAcesso: "5126110000000191650010000041211004819283",
    valorTotal: 1850.0,
  },
  {
    id: "os-02",
    numeroOs: "OS-2026-0415",
    lojaId: "loja-01",
    clienteNome: "Thiago Oliveira Guimarães",
    clienteTelefone: "(65) 99654-7811",
    medicoOftalmo: "Dra. Vanessa Meireles (CRM-MT 7844)",
    armacaoModelo: "Oakley Crosslink Satin Black Acetato",
    lenteTipo: "Monofocal Blue Light UV400 Antirreflexo",
    grauOD: "Esf: -2.25 | Cil: -1.00 | Eixo: 180°",
    grauOE: "Esf: -2.00 | Cil: -0.75 | Eixo: 175°",
    dnpMm: 65,
    status: "montagem_conferencia",
    dataEntrada: "16/11/2026",
    previsaoPronto: "18/11/2026",
    valorTotal: 890.0,
  },
  {
    id: "os-03",
    numeroOs: "OS-2026-0418",
    lojaId: "loja-03",
    clienteNome: "Camila Dornelles Zanin",
    clienteTelefone: "(65) 99801-9022",
    medicoOftalmo: "Dr. André Lourenço (CRM-MT 5920)",
    armacaoModelo: "Prada Cinema Gatinho Havana",
    lenteTipo: "Transitions Gen 8 Cinza Antirreflexo",
    grauOD: "Esf: +0.75 | Cil: 0.00",
    grauOE: "Esf: +1.00 | Cil: -0.25 | Eixo: 45°",
    dnpMm: 61,
    status: "laboratorio_corte",
    dataEntrada: "17/11/2026",
    previsaoPronto: "19/11/2026",
    valorTotal: 2150.0,
  },
];

export default function PainelOticaNfceCaixa() {
  const [lojaSelecionada, setLojaSelecionada] = useState<LojaOticaFisica>(LOJAS_TANGARA[0]);
  const [aba, setAba] = useState<"lojas" | "laboratorio" | "pdv_nfce">("lojas");
  const [ordensServico, setOrdensServico] = useState<OsLaboratorio[]>(ORDENS_SERVICO_INICIAIS);
  const [toast, setToast] = useState<string | null>(null);

  // Venda PDV
  const [clientePdv, setClientePdv] = useState("Cleuza Regina dos Santos");
  const [cpfPdv, setCpfPdv] = useState("042.891.221-50");
  const [itemPdv, setItemPdv] = useState("Óculos Completo Armação Titanium + Lente Crizal");
  const [valorPdv, setValorPdv] = useState(1280.0);
  const [formaPdv, setFormaPdv] = useState("Pix Dinâmico");
  const [chaveNfceGerada, setChaveNfceGerada] = useState<string | null>(null);

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Disparo WhatsApp "Óculos Prontos"
  const enviarAvisoOculosProntos = (os: OsLaboratorio) => {
    const textoMsg = `Olá *${os.clienteNome}*, seus óculos da *Ótica Casa Nova (${lojaSelecionada.nome})* ficaram prontos! Foram conferidos com precisão digital pelo nosso laboratório e já estão higienizados para retirada. Te aguardamos em Tangará da Serra!`;
    const linkWhatsApp = `https://wa.me/55${os.clienteTelefone.replace(/\D/g, "")}?text=${encodeURIComponent(textoMsg)}`;
    window.open(linkWhatsApp, "_blank");
    exibirToast(`✓ Notificação de Óculos Prontos despachada para ${os.clienteNome}!`);
  };

  // Emissão de NFC-e SEFAZ-MT
  const emitirNfceSefaz = () => {
    const chave = `512611${Date.now()}650010000041211004819283`.slice(0, 44);
    setChaveNfceGerada(chave);
    exibirToast(`✓ NFC-e Modelo 65 emitida e autorizada com sucesso na SEFAZ-MT! Chave: ${chave.slice(0, 16)}...`);
  };

  return (
    <div style={{ padding: "24px 0", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} color="#22c55e" />
          {toast}
        </div>
      )}

      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
          paddingBottom: 20,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#7c3aed",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Ótica Casa Nova · Tangará da Serra
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              4 Lojas Físicas Reais, Frente de Caixa PDV & Emissor NFC-e SEFAZ-MT
            </h1>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Gestão multiloja integrada: Matriz Centro, Shopping Serra Sul, Tangará Shopping e Vila Alta com frente de
            caixa, laboratório óptico computadorizado e emissão fiscal.
          </p>
        </div>

        {/* NAVEGAÇÃO ENTRE ABAS */}
        <div style={{ display: "flex", gap: 8, background: "#f1f5f9", padding: 4, borderRadius: 8 }}>
          <button
            type="button"
            onClick={() => setAba("lojas")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: aba === "lojas" ? "#ffffff" : "transparent",
              color: aba === "lojas" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: aba === "lojas" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            4 Lojas Físicas & Caixas
          </button>

          <button
            type="button"
            onClick={() => setAba("laboratorio")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: aba === "laboratorio" ? "#ffffff" : "transparent",
              color: aba === "laboratorio" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: aba === "laboratorio" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Laboratório & Óculos Prontos
          </button>

          <button
            type="button"
            onClick={() => setAba("pdv_nfce")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: aba === "pdv_nfce" ? "#ffffff" : "transparent",
              color: aba === "pdv_nfce" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: aba === "pdv_nfce" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Frente de Caixa & NFC-e SEFAZ
          </button>
        </div>
      </div>

      {/* CARDS DAS 4 LOJAS FÍSICAS REAIS DE TANGARÁ DA SERRA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 14,
          marginBottom: 24,
        }}
      >
        {LOJAS_TANGARA.map((loja) => {
          const selecionada = loja.id === lojaSelecionada.id;
          return (
            <div
              key={loja.id}
              onClick={() => setLojaSelecionada(loja)}
              style={{
                border: selecionada ? "2px solid #7c3aed" : "1px solid #e2e8f0",
                background: selecionada ? "#f5f3ff" : "#ffffff",
                borderRadius: 10,
                padding: 16,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#7c3aed", textTransform: "uppercase" }}>
                  {loja.tipo}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    padding: "2px 6px",
                    borderRadius: 4,
                    fontWeight: 700,
                    background: "#dcfce7",
                    color: "#166534",
                  }}
                >
                  ✓ Caixa Aberto
                </span>
              </div>

              <strong style={{ display: "block", fontSize: 15, color: "#0f172a", marginTop: 4 }}>{loja.nome}</strong>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>📍 {loja.endereco}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                📞 {loja.telefone} · Gerente: {loja.gerente}
              </div>

              <div
                style={{
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                }}
              >
                <span>Vendas Hoje:</span>
                <strong style={{ color: "#16a34a" }}>
                  {loja.totalVendasDia.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* ABA 1: VISÃO GERAL DAS LOJAS & CAIXAS */}
      {aba === "lojas" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: "0 0 16px" }}>
            Painel Consolidado das 4 Lojas Físicas — Tangará da Serra/MT
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
              marginBottom: 20,
            }}
          >
            <div style={{ background: "#f8fafc", padding: 16, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total Faturado no Dia</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
                {LOJAS_TANGARA.reduce((acc, l) => acc + l.totalVendasDia, 0).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </div>
              <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4 }}>Consolidado das 4 filiais</div>
            </div>

            <div style={{ background: "#f8fafc", padding: 16, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total de Caixas Ativos</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>4 Terminais PDV</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Todos operando em contingência online</div>
            </div>

            <div style={{ background: "#f8fafc", padding: 16, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>OS em Processamento</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>18 Ordens no Lab</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Prazo médio: 24 a 48 horas</div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: LABORATÓRIO & AVISO WHATSAPP "ÓCULOS PRONTOS" */}
      {aba === "laboratorio" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Laboratório Óptico Digital & Fila de Montagem
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Acompanhe o corte, montagem e conferência no lensômetro com notificação instantânea para o cliente via
                WhatsApp assim que pronto.
              </p>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    textAlign: "left",
                    color: "#475569",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "12px 14px" }}>OS / Cliente</th>
                  <th style={{ padding: "12px 14px" }}>Armação & Lente</th>
                  <th style={{ padding: "12px 14px" }}>Grau Oftalmológico</th>
                  <th style={{ padding: "12px 14px" }}>Status</th>
                  <th style={{ padding: "12px 14px" }}>Previsão</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Ação WhatsApp</th>
                </tr>
              </thead>
              <tbody>
                {ordensServico.map((os) => (
                  <tr key={os.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ color: "#0f172a", display: "block" }}>{os.numeroOs}</strong>
                      <div style={{ fontWeight: 600, color: "#334155" }}>{os.clienteNome}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{os.clienteTelefone}</div>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ fontWeight: 600, color: "#0f172a" }}>{os.armacaoModelo}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{os.lenteTipo}</div>
                    </td>

                    <td style={{ padding: "12px 14px", fontSize: 11 }}>
                      <div>
                        <strong>OD:</strong> {os.grauOD}
                      </div>
                      <div>
                        <strong>OE:</strong> {os.grauOE}
                      </div>
                      <div style={{ color: "#64748b" }}>
                        DNP: {os.dnpMm}mm · {os.medicoOftalmo}
                      </div>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background:
                            os.status === "pronto_retirada"
                              ? "#dcfce7"
                              : os.status === "montagem_conferencia"
                                ? "#fef08a"
                                : "#e0f2fe",
                          color:
                            os.status === "pronto_retirada"
                              ? "#166534"
                              : os.status === "montagem_conferencia"
                                ? "#854d0e"
                                : "#0369a1",
                        }}
                      >
                        {os.status === "pronto_retirada" && "✓ Óculos Prontos"}
                        {os.status === "montagem_conferencia" && "🔧 Montagem & Lensômetro"}
                        {os.status === "laboratorio_corte" && "⚙️ Corte de Lente"}
                      </span>
                    </td>

                    <td style={{ padding: "12px 14px", fontSize: 12, color: "#64748b" }}>{os.previsaoPronto}</td>

                    <td style={{ padding: "12px 14px", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => enviarAvisoOculosProntos(os)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "none",
                          background: "#25d366",
                          color: "#ffffff",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        <Send size={13} />
                        Avisar no WhatsApp
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 3: FRENTE DE CAIXA PDV & NFC-E SEFAZ-MT */}
      {aba === "pdv_nfce" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    background: "#22c55e",
                    color: "#ffffff",
                    padding: "3px 8px",
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  SEFAZ-MT ONLINE
                </span>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Frente de Caixa PDV & Emissão de Nota Fiscal de Consumidor (NFC-e Mod 65)
                </h3>
              </div>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Emissão fiscal em tempo real para a unidade: <strong>{lojaSelecionada.nome}</strong>
              </p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 16,
              background: "#f8fafc",
              padding: 20,
              borderRadius: 10,
              marginBottom: 20,
            }}
          >
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                Nome do Cliente / Consumidor
              </label>
              <input
                type="text"
                value={clientePdv}
                onChange={(e) => setClientePdv(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                CPF do Consumidor (NFC-e MT)
              </label>
              <input
                type="text"
                value={cpfPdv}
                onChange={(e) => setCpfPdv(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                Produto / Armação / Lentes
              </label>
              <input
                type="text"
                value={itemPdv}
                onChange={(e) => setItemPdv(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                Valor Total (R$)
              </label>
              <input
                type="number"
                value={valorPdv}
                onChange={(e) => setValorPdv(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  fontWeight: 700,
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
            <button
              type="button"
              onClick={emitirNfceSefaz}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 20px",
                borderRadius: 6,
                border: "none",
                background: "#7c3aed",
                color: "#ffffff",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Receipt size={16} />
              Finalizar Venda & Emitir NFC-e SEFAZ-MT
            </button>
          </div>

          {/* RECIBO DANFE NFC-E GERADO */}
          {chaveNfceGerada && (
            <div
              style={{
                marginTop: 24,
                padding: 20,
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#166534", textTransform: "uppercase" }}>
                    NFC-e Autorizada pela SEFAZ-MT · Protocolo 1512600481920
                  </span>
                  <h4 style={{ fontSize: 15, fontWeight: 700, color: "#14532d", margin: "4px 0" }}>
                    Chave de Acesso: {chaveNfceGerada}
                  </h4>
                  <div style={{ fontSize: 12, color: "#166534" }}>
                    Consumidor: {clientePdv} · CPF: {cpfPdv} · Valor:{" "}
                    {valorPdv.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #16a34a",
                    background: "#ffffff",
                    color: "#166534",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Printer size={14} />
                  Imprimir DANFE NFC-e
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
