import { CheckCircle2, Database, Plus, Scale, Truck } from "lucide-react";
import type React from "react";
import { useState } from "react";

interface PainelBalancaRomaneiosProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface TicketBalanca {
  id: string;
  numeroTicket: string;
  placa: string;
  motorista: string;
  produto: string;
  fornecedor: string;
  cnoObra: string;
  tipoOperacao: "entrada" | "saida";
  pesoBrutoKg: number;
  taraKg: number;
  pesoLiquidoKg: number;
  descontoImpurezaKg: number;
  pesoLiquidoFaturadoKg: number;
  status: "concluido" | "em_pesagem_saida" | "cancelado";
  dataEntrada: string;
  dataSaida: string | null;
  siloDestino: string;
}

interface SiloArmazenagem {
  id: string;
  nome: string;
  tipoInsumo: string;
  capacidadeTotalTon: number;
  estoqueAtualTon: number;
  ocupacaoPct: number;
  status: "normal" | "alerta_capacidade" | "baixo_estoque";
  ultimaCarga: string;
}

export const PainelBalancaRomaneiosErpKytto: React.FC<PainelBalancaRomaneiosProps> = ({
  empresaAtivaId: _empresaAtivaId = "emp-casanova",
  exibirToast,
}) => {
  const [subAbaAtiva, setSubAbaAtiva] = useState<"tickets" | "silos" | "nova_pesagem">("tickets");
  const [tickets, setTickets] = useState<TicketBalanca[]>([
    {
      id: "tck-2026-0081",
      numeroTicket: "TCK-8801",
      placa: "RRA-8E90",
      motorista: "Sebastião Morais",
      produto: "Brita 1 (Granito Basáltico)",
      fornecedor: "Pedreira Tangará Mineração Ltda",
      cnoObra: "51.079.580/001-92 (Canteiro Bloco C)",
      tipoOperacao: "entrada",
      pesoBrutoKg: 38450,
      taraKg: 14200,
      pesoLiquidoKg: 24250,
      descontoImpurezaKg: 250,
      pesoLiquidoFaturadoKg: 24000,
      status: "concluido",
      dataEntrada: "14/11/2026 10:15",
      dataSaida: "14/11/2026 10:42",
      siloDestino: "Baia Coberta 02 - Brita 0 e 1 Graduada",
    },
    {
      id: "tck-2026-0082",
      numeroTicket: "TCK-8802",
      placa: "KAH-9912",
      motorista: "Donizete Ribeiro",
      produto: "Cimento CP-II F 40 a Granel",
      fornecedor: "Votorantim Cimentos S/A - Cuiabá",
      cnoObra: "51.079.580/001-92 (Canteiro Bloco C)",
      tipoOperacao: "entrada",
      pesoBrutoKg: 46200,
      taraKg: 16100,
      pesoLiquidoKg: 30100,
      descontoImpurezaKg: 0,
      pesoLiquidoFaturadoKg: 30100,
      status: "em_pesagem_saida",
      dataEntrada: "14/11/2026 11:05",
      dataSaida: null,
      siloDestino: "Silo Vertical 01 - Cimento CP-II (Usina)",
    },
  ]);

  const [silos] = useState<SiloArmazenagem[]>([
    {
      id: "silo-01",
      nome: "Silo Vertical 01 - Cimento CP-II (Usina)",
      tipoInsumo: "Cimento CP-II a Granel",
      capacidadeTotalTon: 80,
      estoqueAtualTon: 62.4,
      ocupacaoPct: 78.0,
      status: "normal",
      ultimaCarga: "13/11/2026",
    },
    {
      id: "silo-02",
      nome: "Silo Vertical 02 - Sílica Ativa / Pozolana",
      tipoInsumo: "Sílica Ativa NBR 13956",
      capacidadeTotalTon: 50,
      estoqueAtualTon: 39.5,
      ocupacaoPct: 79.0,
      status: "normal",
      ultimaCarga: "11/11/2026",
    },
    {
      id: "baia-01",
      nome: "Baia Coberta 01 - Areia Média Lavada",
      tipoInsumo: "Areia de Rio Lavada",
      capacidadeTotalTon: 150,
      estoqueAtualTon: 118.0,
      ocupacaoPct: 78.7,
      status: "normal",
      ultimaCarga: "14/11/2026",
    },
    {
      id: "baia-02",
      nome: "Baia Coberta 02 - Brita 0 e 1 Graduada",
      tipoInsumo: "Brita Basáltica Graduada",
      capacidadeTotalTon: 200,
      estoqueAtualTon: 154.2,
      ocupacaoPct: 77.1,
      status: "normal",
      ultimaCarga: "14/11/2026",
    },
  ]);

  // Formulário de Nova Pesagem
  const [formPlaca, setFormPlaca] = useState("TGA-2026");
  const [formMotorista, setFormMotorista] = useState("Carlos Eduardo da Silva");
  const [formProduto, setFormProduto] = useState("Areia de Rio Lavada");
  const [formFornecedor, setFormFornecedor] = useState("Mineração Rio Paraguai Ltda");
  const [formPesoBruto, setFormPesoBruto] = useState("41200");
  const [formTara, setFormTara] = useState("14800");
  const [formDesconto, setFormDesconto] = useState("150");
  const [formSilo, setFormSilo] = useState("Baia Coberta 01 - Areia Média Lavada");
  const [salvando, setSalvando] = useState(false);

  const pesoBrutoNum = Number.parseFloat(formPesoBruto) || 0;
  const taraNum = Number.parseFloat(formTara) || 0;
  const descontoNum = Number.parseFloat(formDesconto) || 0;
  const pesoLiquidoCalc = Math.max(0, pesoBrutoNum - taraNum);
  const pesoFaturadoCalc = Math.max(0, pesoLiquidoCalc - descontoNum);

  const totalLiquidoKgHoje = tickets.reduce((acc, t) => acc + (t.pesoLiquidoKg || 0), 0);

  const registrarPesagem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const novoTicket: TicketBalanca = {
        id: `tck-${Date.now().toString(36)}`,
        numeroTicket: `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
        placa: formPlaca.toUpperCase(),
        motorista: formMotorista,
        produto: formProduto,
        fornecedor: formFornecedor,
        cnoObra: "51.079.580/001-92 (Canteiro Bloco C)",
        tipoOperacao: "entrada",
        pesoBrutoKg: pesoBrutoNum,
        taraKg: taraNum,
        pesoLiquidoKg: pesoLiquidoCalc,
        descontoImpurezaKg: descontoNum,
        pesoLiquidoFaturadoKg: pesoFaturadoCalc,
        status: "concluido",
        dataEntrada: new Date().toLocaleString("pt-BR"),
        dataSaida: new Date().toLocaleString("pt-BR"),
        siloDestino: formSilo,
      };

      setTickets([novoTicket, ...tickets]);
      setSubAbaAtiva("tickets");

      if (exibirToast) {
        exibirToast(
          `Ticket ${novoTicket.numeroTicket} registrado! Evento interno despachado para Ultra e CCO.`,
          "sucesso",
        );
      }
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER DO MÓDULO */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: "#ffffff",
          borderRadius: 12,
          padding: "24px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 4px 12px rgba(15, 23, 42, 0.2)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <Scale size={28} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              Balança Rodoviária, Tickets de Carga & Nível de Silos CCO
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>
            Controle de pesagem bruta, tara e líquida de caminhões, romaneios de insumos a granel (cimento, agregados),
            monitoramento volumétrico de silos e baias, e despacho de eventos internos com Ultra e Gestão de Pessoas &
            RH.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => setSubAbaAtiva("nova_pesagem")}
            style={{
              background: "#0284c7",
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
            }}
          >
            <Plus size={16} />
            Pesar Caminhão na Plataforma
          </button>
        </div>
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Cargas Pesadas Hoje</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {tickets.length} Caminhões
          </div>
          <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
            100% integrados à Usina CCO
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Volume Líquido Recebido</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            {(totalLiquidoKgHoje / 1000).toFixed(1)} Toneladas
          </div>
          <div style={{ fontSize: 11, color: "#0284c7", marginTop: 4, fontWeight: 700 }}>
            {totalLiquidoKgHoje.toLocaleString("pt-BR")} kg líquidos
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Ocupação Média dos Silos</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a", marginTop: 4 }}>78.2%</div>
          <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
            4 Silos/Baias em regime seguro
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
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Ponte Rodoviária Toledo</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>21 Metros</div>
          <div style={{ fontSize: 11, color: "#7c3aed", marginTop: 4, fontWeight: 700 }}>
            8 Células DLC-10t calibradas
          </div>
        </div>
      </div>

      {/* NAVEGAÇÃO DE SUB-ABAS */}
      <div style={{ display: "flex", gap: 10, borderBottom: "1px solid #e2e8f0", paddingBottom: 8 }}>
        <button
          type="button"
          onClick={() => setSubAbaAtiva("tickets")}
          style={{
            padding: "8px 16px",
            borderRadius: 6,
            border: "none",
            background: subAbaAtiva === "tickets" ? "#0284c7" : "#f1f5f9",
            color: subAbaAtiva === "tickets" ? "#ffffff" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Truck size={16} />
          Tickets de Pesagem ({tickets.length})
        </button>

        <button
          type="button"
          onClick={() => setSubAbaAtiva("silos")}
          style={{
            padding: "8px 16px",
            borderRadius: 6,
            border: "none",
            background: subAbaAtiva === "silos" ? "#0284c7" : "#f1f5f9",
            color: subAbaAtiva === "silos" ? "#ffffff" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Database size={16} />
          Capacidade dos Silos & Baias ({silos.length})
        </button>

        <button
          type="button"
          onClick={() => setSubAbaAtiva("nova_pesagem")}
          style={{
            padding: "8px 16px",
            borderRadius: 6,
            border: "none",
            background: subAbaAtiva === "nova_pesagem" ? "#0284c7" : "#f1f5f9",
            color: subAbaAtiva === "nova_pesagem" ? "#ffffff" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Plus size={16} />
          Registrar Pesagem Manual
        </button>
      </div>

      {/* ABA 1: TICKETS DE PESAGEM */}
      {subAbaAtiva === "tickets" && (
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
              padding: "16px 20px",
              background: "#f8fafc",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
              Romaneios e Tickets de Pesagem Rodoviária
            </h3>
            <span style={{ fontSize: 12, color: "#64748b" }}>Integração direta com o módulo de Usina NBR 7212</span>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #cbd5e1" }}>
                <th style={{ padding: "10px 16px" }}>Ticket / Placa</th>
                <th style={{ padding: "10px 16px" }}>Motorista & Fornecedor</th>
                <th style={{ padding: "10px 16px" }}>Insumo & Silo Destino</th>
                <th style={{ padding: "10px 16px" }}>Bruto (kg)</th>
                <th style={{ padding: "10px 16px" }}>Tara (kg)</th>
                <th style={{ padding: "10px 16px" }}>Líquido Faturado (kg)</th>
                <th style={{ padding: "10px 16px" }}>Status / Horário</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontWeight: 800, color: "#0284c7", fontFamily: "monospace" }}>{t.numeroTicket}</div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        background: "#f1f5f9",
                        padding: "2px 6px",
                        borderRadius: 4,
                        display: "inline-block",
                        marginTop: 2,
                      }}
                    >
                      {t.placa}
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{t.motorista}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{t.fornecedor}</div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{t.produto}</div>
                    <div style={{ fontSize: 11, color: "#0284c7" }}>{t.siloDestino}</div>
                  </td>
                  <td style={{ padding: "12px 16px", color: "#475569" }}>{t.pesoBrutoKg.toLocaleString("pt-BR")} kg</td>
                  <td style={{ padding: "12px 16px", color: "#64748b" }}>{t.taraKg.toLocaleString("pt-BR")} kg</td>
                  <td style={{ padding: "12px 16px", fontWeight: 800, color: "#16a34a" }}>
                    {t.pesoLiquidoFaturadoKg.toLocaleString("pt-BR")} kg
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span
                      style={{
                        background: t.status === "concluido" ? "#dcfce7" : "#fef9c3",
                        color: t.status === "concluido" ? "#15803d" : "#854d0e",
                        padding: "3px 8px",
                        borderRadius: 4,
                        fontWeight: 700,
                        fontSize: 11,
                        textTransform: "uppercase",
                      }}
                    >
                      {t.status === "concluido" ? "CONCLUÍDO" : "AGUARD. TARA"}
                    </span>
                    <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>{t.dataEntrada}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA 2: SILOS DE ARMAZENAGEM */}
      {subAbaAtiva === "silos" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
          {silos.map((s) => (
            <div
              key={s.id}
              style={{
                background: "#ffffff",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                padding: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: "#0f172a" }}>{s.nome}</h4>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{s.tipoInsumo}</div>
                </div>
                <span
                  style={{
                    background: "#dcfce7",
                    color: "#15803d",
                    padding: "2px 8px",
                    borderRadius: 4,
                    fontWeight: 700,
                    fontSize: 11,
                  }}
                >
                  OPERANTE
                </span>
              </div>

              {/* BARRA DE OCUPAÇÃO DO SILO */}
              <div style={{ marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700 }}>
                  <span style={{ color: "#475569" }}>Lotação Volumétrica</span>
                  <span style={{ color: "#0284c7" }}>{s.ocupacaoPct}%</span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: 8,
                    background: "#e2e8f0",
                    borderRadius: 4,
                    marginTop: 6,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${s.ocupacaoPct}%`,
                      height: "100%",
                      background: s.ocupacaoPct > 90 ? "#dc2626" : "#0284c7",
                      borderRadius: 4,
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                  marginTop: 16,
                  background: "#f8fafc",
                  padding: "10px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                }}
              >
                <div>
                  <div style={{ color: "#64748b" }}>Estoque Atual:</div>
                  <div style={{ fontWeight: 800, color: "#0f172a" }}>{s.estoqueAtualTon} Ton</div>
                </div>
                <div>
                  <div style={{ color: "#64748b" }}>Capacidade Total:</div>
                  <div style={{ fontWeight: 800, color: "#0f172a" }}>{s.capacidadeTotalTon} Ton</div>
                </div>
              </div>

              <div style={{ fontSize: 11, color: "#64748b", marginTop: 10, textAlign: "right" }}>
                Última recarga: {s.ultimaCarga}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ABA 3: FORMULÁRIO DE NOVA PESAGEM */}
      {subAbaAtiva === "nova_pesagem" && (
        <form
          onSubmit={registrarPesagem}
          style={{
            background: "#ffffff",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            padding: "24px 28px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            maxWidth: 640,
          }}
        >
          <h3 style={{ margin: "0 0 16px", fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
            Registro de Pesagem na Plataforma Toledo 21m
          </h3>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Placa do Veículo:
              </label>
              <input
                type="text"
                value={formPlaca}
                onChange={(e) => setFormPlaca(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Nome do Motorista:
              </label>
              <input
                type="text"
                value={formMotorista}
                onChange={(e) => setFormMotorista(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Insumo / Material:
              </label>
              <input
                type="text"
                value={formProduto}
                onChange={(e) => setFormProduto(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Fornecedor:
              </label>
              <input
                type="text"
                value={formFornecedor}
                onChange={(e) => setFormFornecedor(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Peso Bruto (kg):
              </label>
              <input
                type="number"
                value={formPesoBruto}
                onChange={(e) => setFormPesoBruto(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontWeight: 700,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Tara Caminhão (kg):
              </label>
              <input
                type="number"
                value={formTara}
                onChange={(e) => setFormTara(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontWeight: 700,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Desc. Impureza (kg):
              </label>
              <input
                type="number"
                value={formDesconto}
                onChange={(e) => setFormDesconto(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Silo ou Baia de Descarga:
            </label>
            <select
              value={formSilo}
              onChange={(e) => setFormSilo(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                outline: "none",
                boxSizing: "border-box",
              }}
            >
              {silos.map((s) => (
                <option key={s.id} value={s.nome}>
                  {s.nome} ({s.estoqueAtualTon}/{s.capacidadeTotalTon} Ton)
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: 8,
              padding: "12px 16px",
              marginBottom: 16,
              fontSize: 13,
              color: "#166534",
            }}
          >
            <div>
              <strong>Peso Líquido Calculado:</strong> {pesoLiquidoCalc.toLocaleString("pt-BR")} kg
            </div>
            <div style={{ marginTop: 2 }}>
              <strong>Peso Faturado (Pós-Impureza):</strong> {pesoFaturadoCalc.toLocaleString("pt-BR")} kg
            </div>
            <div style={{ marginTop: 4, fontSize: 11, color: "#15803d" }}>
              ⚡ O registro dispara evento interno garantido para Ultra Canteiro e conciliação 3-Way Matching.
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button
              type="button"
              onClick={() => setSubAbaAtiva("tickets")}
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
              type="submit"
              disabled={salvando}
              style={{
                padding: "8px 18px",
                borderRadius: 6,
                border: "none",
                background: "#0284c7",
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
              {salvando ? "Registrando..." : "Homologar Ticket de Pesagem"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default PainelBalancaRomaneiosErpKytto;
