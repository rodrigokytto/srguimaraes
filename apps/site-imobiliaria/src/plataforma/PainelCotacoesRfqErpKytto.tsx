import { CheckCircle2, Plus, ShoppingCart, TrendingDown, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelCotacoesRfqErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
  onGerarOrdemCompra?: (cotacao: CotacaoRfq, fornecedorEscolhido: FornecedorCotacao) => void;
}

export interface FornecedorCotacao {
  id: string;
  fornecedorNome: string;
  cnpj: string;
  cidade: string;
  valorUnitario: number;
  valorTotal: number;
  tipoFrete: "cif_obra" | "fob_retirada";
  valorFrete: number;
  prazoEntregaDias: number;
  condicaoPagamento: string;
  status: "selecionado" | "cotado" | "recusado";
  melhorPreco: boolean;
}

export interface CotacaoRfq {
  id: string;
  numeroRfq: string;
  titulo: string;
  categoria: string;
  obraDestino: string;
  dataAbertura: string;
  dataLimiteResposta: string;
  status: "em_cotacao" | "homologada" | "cancelada";
  itemDescricao: string;
  quantidade: number;
  unidade: string;
  referenciaSinapiMt: string;
  fornecedores: FornecedorCotacao[];
}

const COTACOES_PADRAO: CotacaoRfq[] = [
  {
    id: "rfq-101",
    numeroRfq: "RFQ-2026/045",
    titulo: "Cotação Lote 1.200 Sacos Cimento CP II-Z-32 para Fundação",
    categoria: "Alvenaria & Estrutural",
    obraDestino: "Residencial Manacás · Bloco C",
    dataAbertura: "12/11/2026",
    dataLimiteResposta: "15/11/2026",
    status: "em_cotacao",
    itemDescricao: "Cimento Portland Composto CP II-Z-32 (Sacos 50kg)",
    quantidade: 1200,
    unidade: "SC",
    referenciaSinapiMt: "SINAPI-MT 00001379 (R$ 39,80/sc)",
    fornecedores: [
      {
        id: "forn-1",
        fornecedorNome: "Votorantim Cimentos S/A (Filial Nobres MT)",
        cnpj: "01.637.312/0045-89",
        cidade: "Nobres / MT",
        valorUnitario: 36.8,
        valorTotal: 44160.0,
        tipoFrete: "cif_obra",
        valorFrete: 0.0,
        prazoEntregaDias: 3,
        condicaoPagamento: "Boleto 28 / 56 dias",
        status: "cotado",
        melhorPreco: true,
      },
      {
        id: "forn-2",
        fornecedorNome: "InterCement Brasil (Distribuidora Parecis)",
        cnpj: "04.552.189/0012-30",
        cidade: "Cuiabá / MT",
        valorUnitario: 38.2,
        valorTotal: 45840.0,
        tipoFrete: "cif_obra",
        valorFrete: 0.0,
        prazoEntregaDias: 4,
        condicaoPagamento: "Boleto 30 dias",
        status: "cotado",
        melhorPreco: false,
      },
      {
        id: "forn-3",
        fornecedorNome: "Comercial de Materiais Parecis TGA",
        cnpj: "18.992.341/0001-02",
        cidade: "Tangará da Serra / MT",
        valorUnitario: 39.5,
        valorTotal: 47400.0,
        tipoFrete: "fob_retirada",
        valorFrete: 1200.0,
        prazoEntregaDias: 1,
        condicaoPagamento: "Boleto 14 / 28 dias",
        status: "cotado",
        melhorPreco: false,
      },
    ],
  },
  {
    id: "rfq-102",
    numeroRfq: "RFQ-2026/044",
    titulo: "Cotação 800m Tubo Soldável PVC 25mm e 50mm",
    categoria: "Hidráulica",
    obraDestino: "Edifício Royal Park",
    dataAbertura: "10/11/2026",
    dataLimiteResposta: "13/11/2026",
    status: "homologada",
    itemDescricao: "Tubo Soldável PVC Marrom 25mm 3/4 Barra 6m",
    quantidade: 135,
    unidade: "BARRAS",
    referenciaSinapiMt: "SINAPI-MT 00009865 (R$ 19,50/barra)",
    fornecedores: [
      {
        id: "forn-11",
        fornecedorNome: "Tigre Tubos e Conexões (Distr. MT)",
        cnpj: "84.684.455/0019-90",
        cidade: "Cuiabá / MT",
        valorUnitario: 17.9,
        valorTotal: 2416.5,
        tipoFrete: "cif_obra",
        valorFrete: 0.0,
        prazoEntregaDias: 2,
        condicaoPagamento: "Boleto 30 dias",
        status: "selecionado",
        melhorPreco: true,
      },
      {
        id: "forn-12",
        fornecedorNome: "Amanco Wavin Soluções Prediais",
        cnpj: "60.409.075/0008-14",
        cidade: "Várzea Grande / MT",
        valorUnitario: 18.5,
        valorTotal: 2497.5,
        tipoFrete: "cif_obra",
        valorFrete: 0.0,
        prazoEntregaDias: 3,
        condicaoPagamento: "Boleto 28 dias",
        status: "recusado",
        melhorPreco: false,
      },
    ],
  },
];

export default function PainelCotacoesRfqErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
  onGerarOrdemCompra,
}: PainelCotacoesRfqErpKyttoProps) {
  const [cotacoes, setCotacoes] = useState<CotacaoRfq[]>(COTACOES_PADRAO);
  const [rfqSelecionada, setRfqSelecionada] = useState<CotacaoRfq | null>(COTACOES_PADRAO[0] || null);

  const totaisKpis = useMemo(() => {
    const abertas = cotacoes.filter((c) => c.status === "em_cotacao").length;
    const homologadas = cotacoes.filter((c) => c.status === "homologada").length;
    const economiaMediaPct = 7.8; // Economia média vs preço de referência SINAPI-MT
    return { abertas, homologadas, economiaMediaPct };
  }, [cotacoes]);

  const handleHomologarFornecedor = (rfq: CotacaoRfq, forn: FornecedorCotacao) => {
    setCotacoes((prev) =>
      prev.map((c) => {
        if (c.id !== rfq.id) return c;
        return {
          ...c,
          status: "homologada",
          fornecedores: c.fornecedores.map((f) => ({
            ...f,
            status: f.id === forn.id ? "selecionado" : "recusado",
          })),
        };
      }),
    );
    onGerarOrdemCompra?.(rfq, forn);
    exibirToast?.(
      `Cotação ${rfq.numeroRfq} homologada com ${forn.fornecedorNome} no valor de ${reais(forn.valorTotal)}! Ordem de Compra e provisão em Contas a Pagar criadas no Razão Único.`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE SUPPLY CHAIN */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>RFQS EM COTAÇÃO ATIVA</span>
            <ShoppingCart size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{totaisKpis.abertas} processos</div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>Fornecedores de MT consultados</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>HOMOLOGADAS / APROVADAS</span>
            <CheckCircle2 size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{totaisKpis.homologadas} concluídas</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Convertidas em OCs faturadas</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>ECONOMIA VS SINAPI-MT</span>
            <TrendingDown size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>-{totaisKpis.economiaMediaPct}%</div>
          <span style={{ fontSize: 12, color: "#8b5cf6", fontWeight: 700 }}>Saving em compras de grande porte</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>LOGÍSTICA & FRETE CIF</span>
            <Truck size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#d97706" }}>100% MONITORADO</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Entregas rastreadas em canteiro</span>
        </div>
      </div>

      {/* LISTAGEM DE COTAÇÕES E MAPA COMPARATIVO */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 18, alignItems: "start" }}>
        {/* LISTA DE PROCESSOS RFQ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>Processos de Cotação</h4>
            <button
              type="button"
              onClick={() => exibirToast?.("Criar novo processo de cotação RFQ com fornecedores homologados.")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "6px 10px",
                borderRadius: 6,
                border: "none",
                background: "#0284c7",
                color: "#ffffff",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Plus size={14} /> Nova RFQ
            </button>
          </div>

          {cotacoes.map((c) => {
            const selecionada = rfqSelecionada?.id === c.id;
            return (
              <button
                type="button"
                key={c.id}
                onClick={() => setRfqSelecionada(c)}
                style={{
                  background: selecionada ? "#f0f9ff" : "#ffffff",
                  borderRadius: 10,
                  border: `1px solid ${selecionada ? "#0284c7" : "#e2e8f0"}`,
                  padding: 14,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  textAlign: "left",
                  width: "100%",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: 13, color: "#0f172a" }}>{c.numeroRfq}</strong>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 800,
                      background: c.status === "homologada" ? "#dcfce7" : "#fef3c7",
                      color: c.status === "homologada" ? "#166534" : "#92400e",
                      textTransform: "uppercase",
                    }}
                  >
                    {c.status === "homologada" ? "Homologada" : "Em Cotação"}
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>{c.titulo}</div>
                <span style={{ fontSize: 11, color: "#64748b" }}>
                  {c.obraDestino} · {c.fornecedores.length} fornecedores consultados
                </span>
              </button>
            );
          })}
        </div>

        {/* MAPA COMPARATIVO DO PROCESSO SELECIONADO */}
        {rfqSelecionada && (
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#0284c7" }}>
                    MAPA COMPARATIVO DE PREÇOS · {rfqSelecionada.numeroRfq}
                  </span>
                  <h3 style={{ margin: "4px 0", fontSize: 17, fontWeight: 900, color: "#0f172a" }}>
                    {rfqSelecionada.titulo}
                  </h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Item:{" "}
                    <strong>
                      {rfqSelecionada.quantidade} {rfqSelecionada.unidade}
                    </strong>{" "}
                    de {rfqSelecionada.itemDescricao}
                  </span>
                </div>
                <span
                  style={{
                    background: "#f1f5f9",
                    padding: "4px 10px",
                    borderRadius: 8,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#475569",
                  }}
                >
                  Ref. SINAPI-MT: {rfqSelecionada.referenciaSinapiMt}
                </span>
              </div>
            </div>

            {/* TABELA COMPARATIVA DE FORNECEDORES */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", color: "#475569", textAlign: "left" }}>
                    <th style={{ padding: "10px" }}>Fornecedor</th>
                    <th style={{ padding: "10px", textAlign: "right" }}>Unitário</th>
                    <th style={{ padding: "10px", textAlign: "right" }}>Total</th>
                    <th style={{ padding: "10px" }}>Frete</th>
                    <th style={{ padding: "10px" }}>Prazo</th>
                    <th style={{ padding: "10px" }}>Pagamento</th>
                    <th style={{ padding: "10px", textAlign: "center" }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {rfqSelecionada.fornecedores.map((f) => (
                    <tr
                      key={f.id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        background: f.status === "selecionado" ? "#f0fdf4" : f.melhorPreco ? "#f8fafc" : "transparent",
                      }}
                    >
                      <td style={{ padding: "12px 10px" }}>
                        <strong style={{ color: "#0f172a", display: "block" }}>{f.fornecedorNome}</strong>
                        <span style={{ fontSize: 11, color: "#64748b" }}>
                          {f.cidade} · {f.cnpj}
                        </span>
                        {f.melhorPreco && (
                          <span
                            style={{
                              marginLeft: 6,
                              padding: "2px 6px",
                              borderRadius: 4,
                              background: "#dcfce7",
                              color: "#166534",
                              fontSize: 10,
                              fontWeight: 800,
                            }}
                          >
                            MENOR PREÇO
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "12px 10px", textAlign: "right", fontWeight: 700 }}>
                        {reais(f.valorUnitario)}
                      </td>
                      <td
                        style={{
                          padding: "12px 10px",
                          textAlign: "right",
                          fontWeight: 900,
                          color: f.melhorPreco ? "#16a34a" : "#0f172a",
                        }}
                      >
                        {reais(f.valorTotal)}
                      </td>
                      <td style={{ padding: "12px 10px" }}>
                        <span style={{ textTransform: "uppercase", fontSize: 11, fontWeight: 700 }}>
                          {f.tipoFrete === "cif_obra" ? "CIF (Incluso)" : `FOB (+${reais(f.valorFrete)})`}
                        </span>
                      </td>
                      <td style={{ padding: "12px 10px" }}>{f.prazoEntregaDias} dia(s)</td>
                      <td style={{ padding: "12px 10px", fontSize: 11, color: "#64748b" }}>{f.condicaoPagamento}</td>
                      <td style={{ padding: "12px 10px", textAlign: "center" }}>
                        {f.status === "selecionado" ? (
                          <span
                            style={{
                              padding: "4px 10px",
                              borderRadius: 6,
                              background: "#16a34a",
                              color: "#ffffff",
                              fontSize: 11,
                              fontWeight: 800,
                            }}
                          >
                            HOMOLOGADO
                          </span>
                        ) : rfqSelecionada.status === "em_cotacao" ? (
                          <button
                            type="button"
                            onClick={() => handleHomologarFornecedor(rfqSelecionada, f)}
                            style={{
                              padding: "6px 12px",
                              borderRadius: 6,
                              border: "none",
                              background: "#0284c7",
                              color: "#ffffff",
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            Aprovar Fornecedor
                          </button>
                        ) : (
                          <span style={{ fontSize: 11, color: "#94a3b8" }}>Não selecionado</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
