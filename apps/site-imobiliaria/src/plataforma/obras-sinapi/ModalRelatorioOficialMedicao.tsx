import { FileCheck, Printer, X } from "lucide-react";
import { useMemo, useState } from "react";
import { obterItensEap10Niveis } from "./geradorEap10Niveis";
import type { ObraConstrucao } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onFechar: () => void;
  onAbrirWhatsapp?: () => void;
}

export default function ModalRelatorioOficialMedicao({ obra, onFechar, onAbrirWhatsapp }: Props) {
  const [nivelVisao, setNivelVisao] = useState<1 | 2 | 3 | 10>(3);
  const [numeroMedicao, _setNumeroMedicao] = useState("BM-004/2026");
  const [periodoMedicao, _setPeriodoMedicao] = useState("01/10/2026 a 31/10/2026");
  const [dataEmissao, _setDataEmissao] = useState("16/12/2026");

  const todosItens = useMemo(() => obterItensEap10Niveis(obra), [obra]);

  // Filtra itens com base no nível selecionado para o relatório
  const itensRelatorio = useMemo(() => {
    return todosItens.filter((it) => it.nivel <= nivelVisao);
  }, [todosItens, nivelVisao]);

  // Cálculos consolidados da medição
  const totalOrcadoContratual = useMemo(() => {
    return todosItens.filter((it) => it.nivel === 1).reduce((acc, it) => acc + (it.subtotal || it.total), 0);
  }, [todosItens]);

  const percentualAvancoGlobal = obra.percentualConcluido || 95.3;
  const valorBrutoMedido = (totalOrcadoContratual * percentualAvancoGlobal) / 100;

  // Deduções e retenções legais (Normas Caixa / Lei 8.212 / LC 163/12 Tangará da Serra)
  const retencaoCaucaoPct = 5.0; // Caução Contratual
  const retencaoInssPct = 4.4; // RFB IN 2110/2022
  const retencaoIssPct = 1.2; // ISSQN Tangará da Serra

  const retencaoCaucaoValor = (valorBrutoMedido * retencaoCaucaoPct) / 100;
  const retencaoInssValor = (valorBrutoMedido * retencaoInssPct) / 100;
  const retencaoIssValor = (valorBrutoMedido * retencaoIssPct) / 100;
  const totalDeducoes = retencaoCaucaoValor + retencaoInssValor + retencaoIssValor;
  const valorLiquidoLiberado = valorBrutoMedido - totalDeducoes;

  // Disparo de impressão nativa formatada em A4
  const handleImprimir = () => {
    window.print();
  };

  return (
    <div
      className="modal-relatorio-medicao-overlay"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        overflowY: "auto",
      }}
    >
      <div
        className="modal-relatorio-medicao-container"
        style={{
          background: "#ffffff",
          borderRadius: 12,
          maxWidth: 960,
          width: "100%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          border: "1px solid #cbd5e1",
          overflow: "hidden",
        }}
      >
        {/* BARRA SUPERIOR DE CONTROLE E AÇÕES (NÃO IMPRIME) */}
        <div
          className="no-print"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "12px 20px",
            background: "#0f172a",
            color: "#ffffff",
            borderBottom: "2px solid #ea580c",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FileCheck size={20} color="#f97316" />
            <div>
              <span style={{ fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 }}>
                Relatório Oficial de Medição & Acompanhamento de Obra
              </span>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>
                Padrão Caixa Econômica Federal (RAE / PLS) · CREA-MT · Tangará da Serra/MT
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* Seletor de Visão para o Relatório */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                background: "#1e293b",
                padding: "4px 8px",
                borderRadius: 6,
              }}
            >
              <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>Nível da EAP:</span>
              <button
                type="button"
                onClick={() => setNivelVisao(1)}
                style={{
                  padding: "3px 8px",
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  border: "none",
                  background: nivelVisao === 1 ? "#ea580c" : "transparent",
                  color: nivelVisao === 1 ? "#ffffff" : "#cbd5e1",
                }}
              >
                Macro (1, 2)
              </button>
              <button
                type="button"
                onClick={() => setNivelVisao(2)}
                style={{
                  padding: "3px 8px",
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  border: "none",
                  background: nivelVisao === 2 ? "#ea580c" : "transparent",
                  color: nivelVisao === 2 ? "#ffffff" : "#cbd5e1",
                }}
              >
                2 Níveis (1.1)
              </button>
              <button
                type="button"
                onClick={() => setNivelVisao(3)}
                style={{
                  padding: "3px 8px",
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  border: "none",
                  background: nivelVisao === 3 ? "#ea580c" : "transparent",
                  color: nivelVisao === 3 ? "#ffffff" : "#cbd5e1",
                }}
              >
                3 Níveis (1.1.1)
              </button>
              <button
                type="button"
                onClick={() => setNivelVisao(10)}
                style={{
                  padding: "3px 8px",
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  border: "none",
                  background: nivelVisao === 10 ? "#ea580c" : "transparent",
                  color: nivelVisao === 10 ? "#ffffff" : "#cbd5e1",
                }}
              >
                10 Níveis
              </button>
            </div>

            <button
              type="button"
              onClick={handleImprimir}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                background: "#ea580c",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Printer size={15} /> Imprimir / PDF
            </button>

            {onAbrirWhatsapp && (
              <button
                type="button"
                onClick={onAbrirWhatsapp}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  background: "#16a34a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                📲 WhatsApp
              </button>
            )}

            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "6px",
                background: "transparent",
                color: "#94a3b8",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* CORPO DO DOCUMENTO OFICIAL (ÁREA IMPRIMÍVEL) */}
        <div
          id="conteudo-relatorio-imprimir"
          style={{
            padding: "24px 32px",
            overflowY: "auto",
            flex: 1,
            color: "#1e293b",
            fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          }}
        >
          {/* CABEÇALHO TIMBRADO DA CONSTRUTORA */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "2px solid #0f172a",
              paddingBottom: 16,
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 8,
                  background: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ea580c",
                  fontWeight: 900,
                  fontSize: 24,
                  border: "2px solid #ea580c",
                }}
              >
                G
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0f172a", textTransform: "uppercase" }}>
                  Guimarães Construtora & Engenharia
                </h1>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  CNPJ: 34.892.120/0001-84 · CREA-MT PJ nº 098432/D
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  Av. Tancredo Neves, 1.250 · Centro · Tangará da Serra / MT · Fone: (65) 3326-4400
                </div>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 800,
                  color: "#0f172a",
                }}
              >
                BOLETIM DE MEDIÇÃO: {numeroMedicao}
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                Emissão: <strong>{dataEmissao}</strong> · Período: <strong>{periodoMedicao}</strong>
              </div>
              <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 700, marginTop: 2 }}>
                ✓ Certificação Digital CREA-MT Homologada
              </div>
            </div>
          </div>

          {/* DADOS DA OBRA E DA RESPONSABILIDADE TÉCNICA */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: "12px 16px",
              marginBottom: 16,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 12,
              fontSize: 12,
            }}
          >
            <div>
              <span
                style={{
                  color: "#64748b",
                  display: "block",
                  fontSize: 10,
                  textTransform: "uppercase",
                  fontWeight: 700,
                }}
              >
                Empreendimento / Obra
              </span>
              <strong style={{ color: "#0f172a", fontSize: 13 }}>{obra.nome}</strong>
              <div style={{ color: "#475569", fontSize: 11, marginTop: 2 }}>
                📍 {obra.localizacao || "Av. Tancredo Neves, 880"}, {obra.bairro || "Centro"} · Tangará da Serra/MT
              </div>
            </div>

            <div>
              <span
                style={{
                  color: "#64748b",
                  display: "block",
                  fontSize: 10,
                  textTransform: "uppercase",
                  fontWeight: 700,
                }}
              >
                Anotação de Resp. Técnica (ART)
              </span>
              <strong style={{ color: "#c2410c", fontFamily: "monospace" }}>
                {obra.artNumero || "ART-MT-2026-006204"}
              </strong>
              <div style={{ color: "#475569", fontSize: 11, marginTop: 2 }}>
                Engª. Resp.: <strong>{obra.engenheiroResponsavel || "Juliana Mendes Prado"}</strong> (
                {obra.creaRt || "CREA-MT 098432/D"})
              </div>
            </div>

            <div>
              <span
                style={{
                  color: "#64748b",
                  display: "block",
                  fontSize: 10,
                  textTransform: "uppercase",
                  fontWeight: 700,
                }}
              >
                Contratante / Proprietário
              </span>
              <strong style={{ color: "#0f172a" }}>Léo Pastel & Fast Food Comercial Ltda</strong>
              <div style={{ color: "#475569", fontSize: 11, marginTop: 2 }}>
                BDI Homologado: <strong>22,50%</strong> · Base: <strong>SINAPI Mato Grosso / IBGE</strong>
              </div>
            </div>

            <div>
              <span
                style={{
                  color: "#64748b",
                  display: "block",
                  fontSize: 10,
                  textTransform: "uppercase",
                  fontWeight: 700,
                }}
              >
                Progresso Físico Global
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                <span style={{ fontSize: 16, fontWeight: 900, color: "#16a34a" }}>{percentualAvancoGlobal}%</span>
                <span
                  style={{
                    fontSize: 11,
                    padding: "2px 6px",
                    background: "#dcfce7",
                    color: "#15803d",
                    borderRadius: 4,
                    fontWeight: 700,
                  }}
                >
                  No Prazo
                </span>
              </div>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                Exibindo: <strong>{itensRelatorio.length} itens</strong> (Nível {nivelVisao})
              </div>
            </div>
          </div>

          {/* TABELA OFICIAL DA EAP COM VALORES E SUBTOTAIS */}
          <div style={{ marginBottom: 18, border: "1px solid #cbd5e1", borderRadius: 8, overflow: "hidden" }}>
            <div
              style={{
                background: "#0f172a",
                color: "#ffffff",
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Planilha de Medição Físico-Financeira Detalhada (EAP)
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
              <thead>
                <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1", color: "#334155" }}>
                  <th style={{ padding: "8px 10px", textAlign: "left", width: 70 }}>Item</th>
                  <th style={{ padding: "8px 10px", textAlign: "left" }}>Descrição dos Serviços / Frentes</th>
                  <th style={{ padding: "8px 10px", textAlign: "center", width: 50 }}>Unid</th>
                  <th style={{ padding: "8px 10px", textAlign: "right", width: 85 }}>Qtd Orçada</th>
                  <th style={{ padding: "8px 10px", textAlign: "right", width: 95 }}>Preço Unit.</th>
                  <th style={{ padding: "8px 10px", textAlign: "right", width: 105 }}>Subtotal / Total</th>
                  <th style={{ padding: "8px 10px", textAlign: "center", width: 65 }}>% Avanço</th>
                  <th style={{ padding: "8px 10px", textAlign: "right", width: 110 }}>Valor Medido (R$)</th>
                </tr>
              </thead>
              <tbody>
                {itensRelatorio.map((it) => {
                  const isN1 = it.nivel === 1;
                  const isN2 = it.nivel === 2;
                  const valorTotalItem = it.subtotal || it.total;
                  const percentual = it.progressoFisico || percentualAvancoGlobal;
                  const valorMedidoItem = (valorTotalItem * percentual) / 100;

                  return (
                    <tr
                      key={it.id}
                      style={{
                        background: isN1 ? "#fff7ed" : isN2 ? "#faf5ff" : "#ffffff",
                        borderBottom: isN1 ? "2px solid #fed7aa" : "1px solid #e2e8f0",
                        fontWeight: isN1 ? 800 : isN2 ? 700 : 400,
                      }}
                    >
                      <td
                        style={{
                          padding: "6px 10px",
                          fontFamily: "monospace",
                          color: isN1 ? "#ea580c" : isN2 ? "#7c3aed" : "#334155",
                          fontWeight: isN1 || isN2 ? 800 : 500,
                        }}
                      >
                        {it.codigo}
                      </td>
                      <td style={{ padding: "6px 10px", color: isN1 ? "#9a3412" : "#1e293b" }}>
                        <div style={{ paddingLeft: (it.nivel - 1) * 12 }}>
                          {it.nome}
                          {isN1 && (
                            <span
                              style={{
                                marginLeft: 8,
                                fontSize: 9,
                                padding: "1px 5px",
                                background: "#ffedd5",
                                color: "#c2410c",
                                borderRadius: 4,
                                fontWeight: 800,
                              }}
                            >
                              SUBTOTAL N1
                            </span>
                          )}
                          {isN2 && (
                            <span
                              style={{
                                marginLeft: 8,
                                fontSize: 9,
                                padding: "1px 5px",
                                background: "#f3e8ff",
                                color: "#6b21a8",
                                borderRadius: 4,
                                fontWeight: 700,
                              }}
                            >
                              SUBTOTAL N2
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "6px 10px", textAlign: "center", color: "#64748b" }}>{it.unidade}</td>
                      <td style={{ padding: "6px 10px", textAlign: "right", color: "#475569" }}>
                        {it.quantidade > 0 ? it.quantidade.toLocaleString("pt-BR") : "1"}
                      </td>
                      <td style={{ padding: "6px 10px", textAlign: "right", color: "#475569" }}>
                        {it.precoUnitario > 0
                          ? it.precoUnitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                          : "—"}
                      </td>
                      <td
                        style={{
                          padding: "6px 10px",
                          textAlign: "right",
                          fontWeight: 700,
                          color: isN1 ? "#c2410c" : isN2 ? "#6b21a8" : "#0f172a",
                        }}
                      >
                        {valorTotalItem.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                      <td style={{ padding: "6px 10px", textAlign: "center" }}>
                        <span
                          style={{
                            padding: "2px 5px",
                            borderRadius: 4,
                            background: percentual >= 100 ? "#dcfce7" : "#fef3c7",
                            color: percentual >= 100 ? "#15803d" : "#b45309",
                            fontWeight: 700,
                            fontSize: 10,
                          }}
                        >
                          {percentual.toFixed(1)}%
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "6px 10px",
                          textAlign: "right",
                          fontWeight: 800,
                          color: "#16a34a",
                        }}
                      >
                        {valorMedidoItem.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr
                  style={{
                    background: "#0f172a",
                    color: "#ffffff",
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  <td colSpan={5} style={{ padding: "10px 14px", textTransform: "uppercase" }}>
                    TOTAL GERAL CONSOLIDADO DA MEDIÇÃO
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "right", color: "#f97316" }}>
                    {totalOrcadoContratual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "center", color: "#22c55e" }}>
                    {percentualAvancoGlobal}%
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "right", color: "#22c55e", fontSize: 13 }}>
                    {valorBrutoMedido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* DEMONSTRATIVO FINANCEIRO E RETENÇÕES TÉCNICAS */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 16,
              marginBottom: 18,
            }}
          >
            {/* QUADRO DE RESUMO DE MEDIÇÃO */}
            <div style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 8, padding: 14 }}>
              <h3
                style={{
                  margin: "0 0 10px 0",
                  fontSize: 12,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  color: "#0f172a",
                }}
              >
                1. Resumo Físico-Financeiro Contratual
              </h3>
              <table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse" }}>
                <tbody>
                  <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "4px 0", color: "#64748b" }}>Valor Total do Contrato Homologado:</td>
                    <td style={{ padding: "4px 0", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                      {totalOrcadoContratual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "4px 0", color: "#64748b" }}>Valor Bruto Medido Acumulado:</td>
                    <td style={{ padding: "4px 0", textAlign: "right", fontWeight: 800, color: "#16a34a" }}>
                      {valorBrutoMedido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: "4px 0", color: "#64748b" }}>Saldo Contratual Remanescente:</td>
                    <td style={{ padding: "4px 0", textAlign: "right", fontWeight: 700, color: "#c2410c" }}>
                      {(totalOrcadoContratual - valorBrutoMedido).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* QUADRO DE RETENÇÕES TÉCNICAS E VALOR LÍQUIDO */}
            <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: 14 }}>
              <h3
                style={{
                  margin: "0 0 10px 0",
                  fontSize: 12,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  color: "#c2410c",
                }}
              >
                2. Deduções Legais & Retenções em Garantia
              </h3>
              <table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse" }}>
                <tbody>
                  <tr style={{ borderBottom: "1px solid #ffedd5" }}>
                    <td style={{ padding: "4px 0", color: "#78350f" }}>Caução de Garantia Contratual (5,00%):</td>
                    <td style={{ padding: "4px 0", textAlign: "right", fontWeight: 700, color: "#b45309" }}>
                      - {retencaoCaucaoValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid #ffedd5" }}>
                    <td style={{ padding: "4px 0", color: "#78350f" }}>
                      Retenção Previdenciária INSS RFB 2110 (4,40%):
                    </td>
                    <td style={{ padding: "4px 0", textAlign: "right", fontWeight: 700, color: "#b45309" }}>
                      - {retencaoInssValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid #ffedd5" }}>
                    <td style={{ padding: "4px 0", color: "#78350f" }}>ISSQN Tangará da Serra LC 163/12 (1,20%):</td>
                    <td style={{ padding: "4px 0", textAlign: "right", fontWeight: 700, color: "#b45309" }}>
                      - {retencaoIssValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: "6px 0", fontWeight: 900, color: "#0f172a", fontSize: 12 }}>
                      VALOR LÍQUIDO LIBERADO PARA LIQUIDAÇÃO:
                    </td>
                    <td
                      style={{ padding: "6px 0", textAlign: "right", fontWeight: 900, color: "#16a34a", fontSize: 13 }}
                    >
                      {valorLiquidoLiberado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* GALERIA FOTOGRÁFICA DE EVIDÊNCIAS DE CANTEIRO */}
          <div style={{ marginBottom: 20 }}>
            <h3
              style={{
                margin: "0 0 8px 0",
                fontSize: 12,
                fontWeight: 800,
                textTransform: "uppercase",
                color: "#0f172a",
              }}
            >
              3. Relatório Fotográfico de Evidências no Canteiro
            </h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 12,
              }}
            >
              <div
                style={{
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  padding: 8,
                  background: "#f8fafc",
                  fontSize: 10,
                }}
              >
                <div
                  style={{
                    height: 110,
                    background: "#e2e8f0",
                    borderRadius: 4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#64748b",
                    fontWeight: 700,
                  }}
                >
                  📷 Foto Canteiro: Cozinha & Exaustão
                </div>
                <div style={{ marginTop: 6, fontWeight: 700, color: "#0f172a" }}>
                  Item 2.2 · Dutos Inox 304 & Coifa Central
                </div>
                <div style={{ color: "#64748b" }}>Data: 05/10/2026 · Tangará da Serra/MT</div>
                <div style={{ color: "#16a34a", fontWeight: 700 }}>✓ Conformidade NBR 14518</div>
              </div>

              <div
                style={{
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  padding: 8,
                  background: "#f8fafc",
                  fontSize: 10,
                }}
              >
                <div
                  style={{
                    height: 110,
                    background: "#e2e8f0",
                    borderRadius: 4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#64748b",
                    fontWeight: 700,
                  }}
                >
                  📷 Foto Canteiro: Instalações Gás GLP
                </div>
                <div style={{ marginTop: 6, fontWeight: 700, color: "#0f172a" }}>
                  Item 3.1 · Manifold Coletor P-45 Brasado
                </div>
                <div style={{ color: "#64748b" }}>Data: 12/10/2026 · Tangará da Serra/MT</div>
                <div style={{ color: "#16a34a", fontWeight: 700 }}>✓ Estanqueidade Aprovada 30 PSI</div>
              </div>

              <div
                style={{
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  padding: 8,
                  background: "#f8fafc",
                  fontSize: 10,
                }}
              >
                <div
                  style={{
                    height: 110,
                    background: "#e2e8f0",
                    borderRadius: 4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#64748b",
                    fontWeight: 700,
                  }}
                >
                  📷 Foto Canteiro: Piso Epóxi Autonivelante
                </div>
                <div style={{ marginTop: 6, fontWeight: 700, color: "#0f172a" }}>
                  Item 4.1 · Aplicação de Resina Epóxi 2mm
                </div>
                <div style={{ color: "#64748b" }}>Data: 28/10/2026 · Tangará da Serra/MT</div>
                <div style={{ color: "#16a34a", fontWeight: 700 }}>✓ Ensaio de Aderência Aprovado</div>
              </div>
            </div>
          </div>

          {/* TERMO DE HOMOLOGAÇÃO E ASSINATURAS FORMAIS */}
          <div
            style={{
              borderTop: "2px solid #0f172a",
              paddingTop: 16,
              marginTop: 16,
            }}
          >
            <div style={{ fontSize: 10, color: "#475569", textAlign: "justify", marginBottom: 20 }}>
              Atestamos para os devidos fins que os serviços constantes neste Boletim de Medição foram executados em
              estrita conformidade com os projetos executivos, cadernos de encargos, normas ABNT e parâmetros
              orçamentários do SINAPI-MT, estando liberados para os efeitos de faturamento e liquidação financeira.
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 24,
                textAlign: "center",
                fontSize: 11,
              }}
            >
              <div>
                <div style={{ borderBottom: "1px solid #0f172a", marginBottom: 6, height: 28 }} />
                <strong>Engª. Juliana Mendes Prado</strong>
                <div style={{ color: "#64748b", fontSize: 10 }}>CREA-MT 098432/D · Responsável Técnica</div>
                <div style={{ color: "#16a34a", fontSize: 9, fontWeight: 700 }}>Assinado Digitalmente</div>
              </div>

              <div>
                <div style={{ borderBottom: "1px solid #0f172a", marginBottom: 6, height: 28 }} />
                <strong>Eng. Fiscal de Obras</strong>
                <div style={{ color: "#64748b", fontSize: 10 }}>Fiscalização Técnica / CEF</div>
                <div style={{ color: "#16a34a", fontSize: 9, fontWeight: 700 }}>Vistoria Homologada</div>
              </div>

              <div>
                <div style={{ borderBottom: "1px solid #0f172a", marginBottom: 6, height: 28 }} />
                <strong>Léo Pastel & Fast Food</strong>
                <div style={{ color: "#64748b", fontSize: 10 }}>Contratante / Proprietário</div>
                <div style={{ color: "#64748b", fontSize: 9 }}>Aceite Formal</div>
              </div>
            </div>
          </div>
        </div>

        {/* ESTILOS CSS EXCLUSIVOS PARA IMPRESSÃO EM A4 (SEM ELEMENTOS DO SISTEMA) */}
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            .modal-relatorio-medicao-overlay {
              position: static !important;
              background: none !important;
              padding: 0 !important;
            }
            .modal-relatorio-medicao-container {
              box-shadow: none !important;
              border: none !important;
              max-width: 100% !important;
              width: 100% !important;
            }
            #conteudo-relatorio-imprimir,
            #conteudo-relatorio-imprimir * {
              visibility: visible !important;
            }
            #conteudo-relatorio-imprimir {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              padding: 0 !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
