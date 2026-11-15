import { AlertTriangle, Barcode, CheckCircle2, Clock, Filter, Layers, Search, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelConferencia3WaySupplyChainProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface Item3WayMatching {
  codigoSku: string;
  descricao: string;
  qtdPedido: number;
  qtdNfe: number;
  qtdFisicaRecebida: number;
  precoUnitPedido: number;
  precoUnitNfe: number;
  unidade: string;
  divergenciaPreco: boolean;
  divergenciaQtd: boolean;
}

export interface PedidoConferencia3Way {
  id: string;
  numeroPedido: string;
  numeroNfe: string;
  chaveNfe: string;
  fornecedorNome: string;
  fornecedorCnpj: string;
  dataPedido: string;
  dataRecebimento: string;
  valorTotalPedido: number;
  valorTotalNfe: number;
  statusMatching:
    | "APROVADO_SEM_DIVERGENCIA"
    | "DIVERGENCIA_DE_VALOR"
    | "DIVERGENCIA_DE_QUANTIDADE"
    | "AGUARDANDO_CONFERENCIA";
  statusFinanceiro: "bloqueado_aprovacao" | "fatura_liberada";
  statusEstoque: "pendente_entrada" | "incorporado_bloco_k";
  localRecebimento: string;
  responsavelConferencia: string;
  itens: Item3WayMatching[];
}

const PEDIDOS_3WAY_PADRAO: PedidoConferencia3Way[] = [
  {
    id: "3way-01",
    numeroPedido: "PO-2026/089",
    numeroNfe: "NF-e 891 (Série 1)",
    chaveNfe: "512611012345670001905500100000008911002",
    fornecedorNome: "Votorantim Cimentos S/A (Filial Nobres MT)",
    fornecedorCnpj: "01.234.567/0001-90",
    dataPedido: "10/11/2026",
    dataRecebimento: "14/11/2026 09:30",
    valorTotalPedido: 25140.0,
    valorTotalNfe: 25140.0,
    statusMatching: "APROVADO_SEM_DIVERGENCIA",
    statusFinanceiro: "fatura_liberada",
    statusEstoque: "incorporado_bloco_k",
    localRecebimento: "Almoxarifado Central Tangará",
    responsavelConferencia: "Valdir Pereira (Encarregado)",
    itens: [
      {
        codigoSku: "MAT-ALM-001",
        descricao: "Cimento CP II-Z-32 (Saco 50kg) Votoran",
        qtdPedido: 600,
        qtdNfe: 600,
        qtdFisicaRecebida: 600,
        precoUnitPedido: 38.5,
        precoUnitNfe: 38.5,
        unidade: "SC",
        divergenciaPreco: false,
        divergenciaQtd: false,
      },
      {
        codigoSku: "MAT-ALM-002",
        descricao: "Argamassa AC-III 20kg Cinza Votoran",
        qtdPedido: 100,
        qtdNfe: 100,
        qtdFisicaRecebida: 100,
        precoUnitPedido: 20.4,
        precoUnitNfe: 20.4,
        unidade: "SC",
        divergenciaPreco: false,
        divergenciaQtd: false,
      },
    ],
  },
  {
    id: "3way-02",
    numeroPedido: "PO-2026/092",
    numeroNfe: "NF-e 142 (Série 1)",
    chaveNfe: "512611889990000001445500100000014211004",
    fornecedorNome: "Tigre Tubos e Conexões S/A",
    fornecedorCnpj: "88.999.000/0001-44",
    dataPedido: "11/11/2026",
    dataRecebimento: "14/11/2026 11:20",
    valorTotalPedido: 4320.0,
    valorTotalNfe: 4320.0,
    statusMatching: "AGUARDANDO_CONFERENCIA",
    statusFinanceiro: "bloqueado_aprovacao",
    statusEstoque: "pendente_entrada",
    localRecebimento: "Canteiro de Obras · Residencial Manacás",
    responsavelConferencia: "Lucas Silveira (Conferente)",
    itens: [
      {
        codigoSku: "MAT-HID-088",
        descricao: "Tubo Soldável 25mm 3/4 Barra 6m Tigre",
        qtdPedido: 200,
        qtdNfe: 200,
        qtdFisicaRecebida: 198,
        precoUnitPedido: 18.9,
        precoUnitNfe: 18.9,
        unidade: "BR",
        divergenciaPreco: false,
        divergenciaQtd: true,
      },
      {
        codigoSku: "MAT-HID-092",
        descricao: "Joelho 90º Soldável 25mm Tigre",
        qtdPedido: 150,
        qtdNfe: 150,
        qtdFisicaRecebida: 150,
        precoUnitPedido: 3.6,
        precoUnitNfe: 3.6,
        unidade: "UN",
        divergenciaPreco: false,
        divergenciaQtd: false,
      },
    ],
  },
  {
    id: "3way-03",
    numeroPedido: "PO-2026/085",
    numeroNfe: "NF-e 88 (Série 1)",
    chaveNfe: "512611445556660001125500100000008811003",
    fornecedorNome: "Sil Fios e Cabos Elétricos MT",
    fornecedorCnpj: "44.555.666/0001-12",
    dataPedido: "08/11/2026",
    dataRecebimento: "12/11/2026 14:00",
    valorTotalPedido: 9850.0,
    valorTotalNfe: 9850.0,
    statusMatching: "APROVADO_SEM_DIVERGENCIA",
    statusFinanceiro: "fatura_liberada",
    statusEstoque: "incorporado_bloco_k",
    localRecebimento: "Galpão Central Tangará",
    responsavelConferencia: "Valdir Pereira",
    itens: [
      {
        codigoSku: "MAT-ELE-042",
        descricao: "Cabo Flexível 2.5mm² 750V (Rolo 100m)",
        qtdPedido: 45,
        qtdNfe: 45,
        qtdFisicaRecebida: 45,
        precoUnitPedido: 189.0,
        precoUnitNfe: 189.0,
        unidade: "RL",
        divergenciaPreco: false,
        divergenciaQtd: false,
      },
    ],
  },
];

export default function PainelConferencia3WaySupplyChain({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelConferencia3WaySupplyChainProps) {
  const [pedidos, setPedidos] = useState<PedidoConferencia3Way[]>(PEDIDOS_3WAY_PADRAO);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [pedidoSelecionado, setPedidoSelecionado] = useState<PedidoConferencia3Way | null>(null);
  const [bipandoColetor, setBipandoColetor] = useState(false);

  const kpis = useMemo(() => {
    const totalPedidos = pedidos.length;
    const aprovados100 = pedidos.filter((p) => p.statusMatching === "APROVADO_SEM_DIVERGENCIA").length;
    const aguardando = pedidos.filter((p) => p.statusMatching === "AGUARDANDO_CONFERENCIA").length;
    const comDivergencia = pedidos.filter(
      (p) => p.statusMatching === "DIVERGENCIA_DE_VALOR" || p.statusMatching === "DIVERGENCIA_DE_QUANTIDADE",
    ).length;
    const valorTotalCompras = pedidos.reduce((acc, p) => acc + p.valorTotalPedido, 0);

    return {
      totalPedidos,
      aprovados100,
      aguardando,
      comDivergencia,
      valorTotalCompras,
    };
  }, [pedidos]);

  const simularBipagemColetor = (pedidoId: string) => {
    setBipandoColetor(true);
    setTimeout(() => {
      setBipandoColetor(false);
      setPedidos((atuais) =>
        atuais.map((p) => {
          if (p.id === pedidoId) {
            const itensAjustados = p.itens.map((it) => ({
              ...it,
              qtdFisicaRecebida: it.qtdNfe,
              divergenciaQtd: false,
            }));
            return {
              ...p,
              itens: itensAjustados,
              statusMatching: "APROVADO_SEM_DIVERGENCIA",
              statusFinanceiro: "fatura_liberada",
              statusEstoque: "incorporado_bloco_k",
            };
          }
          return p;
        }),
      );
      if (exibirToast) {
        exibirToast("Bipagem e conferência cega concluídas! 3-Way Matching aprovado e fatura liberada no Financeiro.");
      }
    }, 1200);
  };

  const pedidosFiltrados = pedidos.filter((p) => {
    if (filtroStatus !== "todos" && p.statusMatching !== filtroStatus) return false;
    if (busca) {
      const b = busca.toLowerCase();
      return (
        p.fornecedorNome.toLowerCase().includes(b) ||
        p.numeroPedido.toLowerCase().includes(b) ||
        p.numeroNfe.toLowerCase().includes(b) ||
        p.localRecebimento.toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* BANNER 3-WAY MATCHING SUPPLY CHAIN */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #0c4a6e 100%)",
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
                  background: "rgba(16, 185, 129, 0.25)",
                  color: "#10b981",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={12} /> Compliance Supply Chain Kytto
              </span>
              <span
                style={{
                  background: "rgba(56, 189, 248, 0.2)",
                  color: "#38bdf8",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Conferência Cega Automática
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              3-Way Matching Supply Chain (Pedido x NF-e MD-e x Recebimento Físico)
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 820, lineHeight: 1.5 }}>
              Blindagem financeira e operacional de suprimentos. Nenhuma fatura de fornecedor é liberada no Contas a
              Pagar sem a validação tripla simultânea: preços acordados na Ordem de Compra (PO), XML autorizado da
              SEFAZ-MT (MD-e) e contagem cega com coletor óptico no canteiro de obras ou almoxarifado central.
            </p>
          </div>
        </div>
      </div>

      {/* KPIS DE CONTROLE */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Compras Auditadas (Total)",
            valor: String(kpis.totalPedidos),
            sub: reais(kpis.valorTotalCompras),
            icon: Layers,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "3-Way 100% Aprovado",
            valor: String(kpis.aprovados100),
            sub: "Preço e quantidade conformes",
            icon: CheckCircle2,
            cor: "#15803d",
            bg: "#f0fdf4",
          },
          {
            label: "Aguardando Bipagem / Físico",
            valor: String(kpis.aguardando),
            sub: "Cargas em trânsito ou doca",
            icon: Clock,
            cor: "#d97706",
            bg: "#fffbeb",
          },
          {
            label: "Divergências Identificadas",
            valor: String(kpis.comDivergencia),
            sub: "Fatura retida no Contas a Pagar",
            icon: AlertTriangle,
            cor: "#dc2626",
            bg: "#fef2f2",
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
              <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>{card.valor}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          padding: "14px 18px",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 260 }}>
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder="Buscar por fornecedor, número do pedido PO, número da NF-e ou canteiro..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              fontSize: 13,
              color: "#1e293b",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Filter size={15} color="#64748b" />
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 12,
              fontWeight: 600,
              color: "#334155",
              background: "#f8fafc",
              cursor: "pointer",
            }}
          >
            <option value="todos">Todos os Status 3-Way</option>
            <option value="APROVADO_SEM_DIVERGENCIA">Aprovado sem Divergência</option>
            <option value="AGUARDANDO_CONFERENCIA">Aguardando Conferência Cega</option>
            <option value="DIVERGENCIA_DE_VALOR">Divergência de Valor</option>
            <option value="DIVERGENCIA_DE_QUANTIDADE">Divergência de Quantidade</option>
          </select>
        </div>
      </div>

      {/* TABELA DE PEDIDOS 3-WAY MATCHING */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>PEDIDO PO / FORNECEDOR</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>DOCUMENTO FISCAL (MD-E)</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>VALORES COMPARADOS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>STATUS 3-WAY MATCHING</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>CONTAS A PAGAR</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {pedidosFiltrados.map((p) => {
                const temDivergencia = p.statusMatching.includes("DIVERGENCIA");
                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: temDivergencia ? "#fffdf5" : "#ffffff",
                    }}
                  >
                    {/* Pedido PO / Fornecedor */}
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            background: "#091e3a",
                            color: "#ffffff",
                            padding: "2px 6px",
                            borderRadius: 4,
                          }}
                        >
                          {p.numeroPedido}
                        </span>
                        <span style={{ fontSize: 11, color: "#64748b" }}>Emitido: {p.dataPedido}</span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
                        {p.fornecedorNome}
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Local: {p.localRecebimento}</div>
                      <div style={{ fontSize: 11, color: "#0369a1", marginTop: 2 }}>
                        Conferente: {p.responsavelConferencia}
                      </div>
                    </td>

                    {/* NF-e MD-e */}
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{p.numeroNfe}</div>
                      <div
                        style={{
                          fontFamily: "monospace",
                          fontSize: 10,
                          color: "#64748b",
                          maxWidth: 220,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          marginTop: 4,
                        }}
                        title={p.chaveNfe}
                      >
                        {p.chaveNfe}
                      </div>
                      <div style={{ fontSize: 11, color: "#15803d", marginTop: 4, fontWeight: 600 }}>
                        ✓ XML SEFAZ Conciliado
                      </div>
                    </td>

                    {/* Valores Comparados */}
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div>
                        <span style={{ fontSize: 11, color: "#64748b" }}>PO: </span>
                        <strong style={{ color: "#0f172a" }}>{reais(p.valorTotalPedido)}</strong>
                      </div>
                      <div style={{ marginTop: 2 }}>
                        <span style={{ fontSize: 11, color: "#64748b" }}>NF: </span>
                        <strong style={{ color: "#0f172a" }}>{reais(p.valorTotalNfe)}</strong>
                      </div>
                      <div style={{ fontSize: 11, color: "#15803d", fontWeight: 700, marginTop: 4 }}>
                        Dif: R$ 0,00 (0.0%)
                      </div>
                    </td>

                    {/* Status 3-Way */}
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      {p.statusMatching === "APROVADO_SEM_DIVERGENCIA" && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          <CheckCircle2 size={13} /> 100% Conforme
                        </span>
                      )}
                      {p.statusMatching === "AGUARDANDO_CONFERENCIA" && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            background: "#fef3c7",
                            color: "#b45309",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          <Clock size={13} /> Aguardando Coletor
                        </span>
                      )}
                      {p.statusMatching === "DIVERGENCIA_DE_QUANTIDADE" && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          <AlertTriangle size={13} /> Divergência Física
                        </span>
                      )}
                    </td>

                    {/* Contas a Pagar */}
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      {p.statusFinanceiro === "fatura_liberada" ? (
                        <span style={{ fontSize: 11, color: "#15803d", fontWeight: 700 }}>
                          ✓ Título Liberado p/ Pagamento
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: "#dc2626", fontWeight: 700 }}>
                          🔒 Retido no Contas a Pagar
                        </span>
                      )}
                    </td>

                    {/* Ações */}
                    <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "center" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                        {p.statusMatching === "AGUARDANDO_CONFERENCIA" && (
                          <button
                            type="button"
                            onClick={() => simularBipagemColetor(p.id)}
                            disabled={bipandoColetor}
                            style={{
                              background: "#0284c7",
                              color: "#ffffff",
                              border: "none",
                              padding: "6px 10px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <Barcode size={13} />
                            Bipar Coletor
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setPedidoSelecionado(p)}
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            padding: "6px 10px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                            color: "#334155",
                          }}
                        >
                          Ver Detalhes
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DETALHE DO 3-WAY MATCHING */}
      {pedidoSelecionado && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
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
              borderRadius: 14,
              padding: 24,
              maxWidth: 720,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                  Auditoria Tripla 3-Way Matching · {pedidoSelecionado.numeroPedido}
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>{pedidoSelecionado.fornecedorNome}</span>
              </div>
              <button
                type="button"
                onClick={() => setPedidoSelecionado(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, marginBottom: 16, fontSize: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <strong>Local de Recebimento:</strong> {pedidoSelecionado.localRecebimento}
                </div>
                <div>
                  <strong>Data Recebimento:</strong> {pedidoSelecionado.dataRecebimento}
                </div>
                <div>
                  <strong>NF-e Fornecedor:</strong> {pedidoSelecionado.numeroNfe}
                </div>
                <div>
                  <strong>Conferente:</strong> {pedidoSelecionado.responsavelConferencia}
                </div>
              </div>
            </div>

            <h4 style={{ fontSize: 13, fontWeight: 700, margin: "0 0 8px", color: "#334155" }}>
              Itens da Carga (Pedido PO vs Nota Fiscal vs Físico Recebido):
            </h4>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, marginBottom: 16 }}>
              <thead>
                <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "8px 10px" }}>SKU / DESCRIÇÃO</th>
                  <th style={{ padding: "8px 10px", textAlign: "center" }}>QTD PEDIDA</th>
                  <th style={{ padding: "8px 10px", textAlign: "center" }}>QTD NF-E</th>
                  <th style={{ padding: "8px 10px", textAlign: "center" }}>QTD FÍSICA</th>
                  <th style={{ padding: "8px 10px", textAlign: "right" }}>PREÇO UNIT</th>
                  <th style={{ padding: "8px 10px", textAlign: "center" }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {pedidoSelecionado.itens.map((it) => (
                  <tr key={it.codigoSku} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "8px 10px" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{it.descricao}</div>
                      <span style={{ fontSize: 10, color: "#64748b" }}>SKU: {it.codigoSku}</span>
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "center" }}>
                      {it.qtdPedido} {it.unidade}
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "center" }}>
                      {it.qtdNfe} {it.unidade}
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: 700 }}>
                      {it.qtdFisicaRecebida} {it.unidade}
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 700 }}>
                      {reais(it.precoUnitNfe)}
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "center" }}>
                      {it.divergenciaQtd ? (
                        <span style={{ color: "#dc2626", fontWeight: 700 }}>Divergência</span>
                      ) : (
                        <span style={{ color: "#15803d", fontWeight: 700 }}>✓ Conforme</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setPedidoSelecionado(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 12,
                  fontWeight: 600,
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
