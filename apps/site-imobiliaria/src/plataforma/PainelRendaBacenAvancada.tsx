import { Banknote, FileCheck, Landmark, Receipt } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { reais } from "../lib/formato";

export interface DeclaracaoIrpfRfb {
  exercicio: string;
  anoCalendario: string;
  numeroReciboEntrega: string;
  dataProcessamentoRFB: string;
  rendimentosTributaveisDeclarados: number;
  deducoesLegaisApuradas: number;
  impostoDevidoApurado: number;
  impostoPagoRetidoFonte: number;
  statusDeclaracao: "PROCESSADA" | "EM_ANALISE" | "HOMOLOGADA";
  resumoBensDeclarados: {
    tipoBem: string;
    descricao: string;
    valorDeclarado: number;
  }[];
}

export interface ExtratoFgtsCaixa {
  empregadorPrincipal: string;
  cnpjEmpregador: string;
  saldoTotalHabitacao: number;
  depositoMensalRegular: number;
  numeroCertificadoCrf: string;
  validadeCrf: string;
  statusCrf: "REGULAR" | "PENDENTE";
  elegivelUtilizacaoMoradiaPropria: boolean;
  tempoTotalContribuicaoFgtsMeses: number;
}

interface PainelRendaBacenAvancadaProps {
  nomeCliente: string;
  cpf: string;
  rendaMensal: number;
  declaracaoIrpf?: DeclaracaoIrpfRfb;
  extratoFgts?: ExtratoFgtsCaixa;
}

export const PainelRendaBacenAvancada: React.FC<PainelRendaBacenAvancadaProps> = ({
  nomeCliente,
  cpf,
  rendaMensal,
  declaracaoIrpf,
  extratoFgts,
}) => {
  const [bancoSelecionado, setBancoSelecionado] = useState<string>("caixa");
  const [modalIrpfAberto, setModalIrpfAberto] = useState(false);
  const [modalFgtsAberto, setModalFgtsAberto] = useState(false);

  const irpf: DeclaracaoIrpfRfb = declaracaoIrpf || {
    exercicio: "2026",
    anoCalendario: "2025",
    numeroReciboEntrega: "78.41.90.22.18-84-RFB",
    dataProcessamentoRFB: "14/05/2026 às 11:24:18",
    rendimentosTributaveisDeclarados: 372000,
    deducoesLegaisApuradas: 42850,
    impostoDevidoApurado: 81120,
    impostoPagoRetidoFonte: 81120,
    statusDeclaracao: "HOMOLOGADA",
    resumoBensDeclarados: [
      {
        tipoBem: "Imóvel Urbano (Lote)",
        descricao:
          "Lote residencial nº 14, Qd 08, Residencial Reserva do Parque — Tangará da Serra/MT (Matrícula 48.912)",
        valorDeclarado: 380000,
      },
      {
        tipoBem: "Imóvel Urbano (Comercial)",
        descricao: "Edificação Comercial e Terreno no Centro de Tangará da Serra/MT (Matrícula 28.419)",
        valorDeclarado: 650000,
      },
      {
        tipoBem: "Veículo Automotor",
        descricao: "Toyota Hilux SRX 2.8 4x4 Diesel 2024/2024 — Placa RRA-8E49",
        valorDeclarado: 315000,
      },
      {
        tipoBem: "Participação Societária",
        descricao: "90% das cotas da empresa DIAS GESTÃO AGROINDUSTRIAL LTDA (CNPJ 38.912.441/0001-20)",
        valorDeclarado: 225000,
      },
    ],
  };

  const fgts: ExtratoFgtsCaixa = extratoFgts || {
    empregadorPrincipal: "Empresa Fictícia — BIORREFINARIA DE CANA-DE-AÇÚCAR (União Industrial Açucareira S.A.)",
    cnpjEmpregador: "04.421.173/0001-83",
    saldoTotalHabitacao: 145000,
    depositoMensalRegular: 2144,
    numeroCertificadoCrf: "CRF-20261114-8841-CAIXA",
    validadeCrf: "14/12/2026",
    statusCrf: "REGULAR",
    elegivelUtilizacaoMoradiaPropria: true,
    tempoTotalContribuicaoFgtsMeses: 172,
  };

  // Bancos regionais em Tangará da Serra e condições oficiais
  const bancosRegionais = [
    {
      id: "caixa",
      nome: "Caixa Econômica Federal",
      agenciaLocal: "Agência 0841 — Tangará da Serra/MT (Av. Brasil)",
      taxaAnualPct: 9.89,
      cotaMaximaPct: 80,
      prazoMaximoMeses: 420,
      destaque: "Líder SBPE / Menor Taxa de Mercado e Uso Ágil de FGTS",
      badge: "Recomendado SFH",
      corBadge: "#15803d",
      fundoBadge: "#dcfce7",
    },
    {
      id: "sicredi",
      nome: "Sicredi Sudoeste MT/PA",
      agenciaLocal: "Agência Lions Internacional — Tangará da Serra/MT",
      taxaAnualPct: 10.25,
      cotaMaximaPct: 80,
      prazoMaximoMeses: 360,
      destaque: "Cooperativa Regional com Distribuição Anual de Sobras aos Associados",
      badge: "Regional Forte",
      corBadge: "#0f766e",
      fundoBadge: "#ccfbf1",
    },
    {
      id: "bb",
      nome: "Banco do Brasil",
      agenciaLocal: "Agência Centro (0612) — Tangará da Serra/MT",
      taxaAnualPct: 10.4,
      cotaMaximaPct: 80,
      prazoMaximoMeses: 420,
      destaque: "Linhas Integradas com Folha Salarial e Crédito Agro",
      badge: "Oficial",
      corBadge: "#1d4ed8",
      fundoBadge: "#dbeafe",
    },
    {
      id: "bradesco",
      nome: "Banco Bradesco",
      agenciaLocal: "Agência Av. Brasil — Tangará da Serra/MT",
      taxaAnualPct: 10.65,
      cotaMaximaPct: 80,
      prazoMaximoMeses: 360,
      destaque: "Aprovação Digital em 24h e Portabilidade de Crédito",
      badge: "Privado",
      corBadge: "#991b1b",
      fundoBadge: "#fee2e2",
    },
    {
      id: "itau",
      nome: "Itaú Unibanco",
      agenciaLocal: "Agência Centro — Tangará da Serra/MT",
      taxaAnualPct: 10.75,
      cotaMaximaPct: 80,
      prazoMaximoMeses: 360,
      destaque: "Atendimento Personnalité e Isenção de Avaliação de Imóvel",
      badge: "Privado",
      corBadge: "#c2410c",
      fundoBadge: "#ffedd5",
    },
  ];

  // Cálculo da simulação de financiamento com o banco selecionado
  const bancoAtivo = (bancosRegionais.find((b) => b.id === bancoSelecionado) || bancosRegionais[0])!;
  const margem30 = Math.round(rendaMensal * 0.3);
  const taxaMensal = (1 + bancoAtivo.taxaAnualPct / 100) ** (1 / 12) - 1;
  const n = bancoAtivo.prazoMaximoMeses;

  // Valor Financiável Price
  const pvPrice = Math.round(margem30 * ((1 - (1 + taxaMensal) ** -n) / taxaMensal));
  const imovelPrice = Math.round(pvPrice / (bancoAtivo.cotaMaximaPct / 100));
  const entradaPrice = imovelPrice - pvPrice;

  // Valor Financiável SAC (Primeira parcela = Margem 30)
  const pvSac = Math.round(margem30 / (1 / n + taxaMensal));
  const imovelSac = Math.round(pvSac / (bancoAtivo.cotaMaximaPct / 100));
  const entradaSac = imovelSac - pvSac;
  const amortizacaoMensalSac = Math.round(pvSac / n);
  const ultimaParcelaSac = Math.round(amortizacaoMensalSac + amortizacaoMensalSac * taxaMensal);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
      {/* SEÇÃO 1: IRPF E FGTS LADO A LADO */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 14,
        }}
      >
        {/* CARD IRPF RFB */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 6,
                  background: "#eff6ff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Receipt size={18} color="#2563eb" />
              </div>
              <div>
                <strong style={{ fontSize: 13, color: "#0f172a", display: "block" }}>
                  Declaração IRPF / DIRPF (Recibo Oficial RFB)
                </strong>
                <span style={{ fontSize: 11, color: "#64748b" }}>
                  Exercício {irpf.exercicio} / Ano-Base {irpf.anoCalendario}
                </span>
              </div>
            </div>

            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                background: "#dcfce7",
                color: "#166534",
                padding: "3px 8px",
                borderRadius: 4,
                border: "1px solid #bbf7d0",
              }}
            >
              ● {irpf.statusDeclaracao}
            </span>
          </div>

          <div
            style={{
              background: "#f8fafc",
              padding: 12,
              borderRadius: 8,
              border: "1px solid #f1f5f9",
              fontSize: 12,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Recibo RFB de Entrega:</span>
              <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{irpf.numeroReciboEntrega}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Rendimentos Tributáveis Declarados:</span>
              <strong style={{ color: "#15803d", fontSize: 13 }}>
                {reais(irpf.rendimentosTributaveisDeclarados)}/ano
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Média Mensal Comprovada IRPF:</span>
              <strong style={{ color: "#0f172a" }}>
                {reais(Math.round(irpf.rendimentosTributaveisDeclarados / 12))}/mês
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Imposto Devido / Retido na Fonte:</span>
              <strong style={{ color: "#0f172a" }}>{reais(irpf.impostoDevidoApurado)} (100% Quitado)</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Total de Bens Declarados no IRPF:</span>
              <strong style={{ color: "#0f766e" }}>
                {reais(irpf.resumoBensDeclarados.reduce((acc, b) => acc + b.valorDeclarado, 0))} (
                {irpf.resumoBensDeclarados.length} Itens)
              </strong>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 10, color: "#166534", fontWeight: 700 }}>✓ Malha Fiscal Limpa · RFB</span>
            <button
              type="button"
              onClick={() => setModalIrpfAberto(true)}
              style={{
                fontSize: 11,
                background: "#eff6ff",
                border: "1px solid #93c5fd",
                color: "#1e40af",
                borderRadius: 4,
                padding: "3px 8px",
                cursor: "pointer",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <FileCheck size={12} /> Ver Recibo Completo
            </button>
          </div>
        </div>

        {/* CARD FGTS CAIXA */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 6,
                  background: "#f0fdf4",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Banknote size={18} color="#15803d" />
              </div>
              <div>
                <strong style={{ fontSize: 13, color: "#0f172a", display: "block" }}>
                  Extrato Analítico FGTS (Caixa Econômica)
                </strong>
                <span style={{ fontSize: 11, color: "#64748b" }}>Conta Vinculada Ativa · Lei nº 8.036/1990</span>
              </div>
            </div>

            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                background: "#dcfce7",
                color: "#166534",
                padding: "3px 8px",
                borderRadius: 4,
                border: "1px solid #bbf7d0",
              }}
            >
              ● {fgts.statusCrf}
            </span>
          </div>

          <div
            style={{
              background: "#f8fafc",
              padding: 12,
              borderRadius: 8,
              border: "1px solid #f1f5f9",
              fontSize: 12,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Saldo Total Disponível Habitação:</span>
              <strong style={{ color: "#15803d", fontSize: 14 }}>{reais(fgts.saldoTotalHabitacao)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Depósito Mensal Regular (8%):</span>
              <strong style={{ color: "#0f172a" }}>{reais(fgts.depositoMensalRegular)}/mês</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Certificado de Regularidade (CRF):</span>
              <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{fgts.numeroCertificadoCrf}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Validade do CRF Caixa:</span>
              <strong style={{ color: "#15803d" }}>Até {fgts.validadeCrf}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Tempo de Contribuição FGTS:</span>
              <strong style={{ color: "#0f172a" }}>
                {fgts.tempoTotalContribuicaoFgtsMeses} meses (14 anos e 4 meses)
              </strong>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 10, color: "#15803d", fontWeight: 700 }}>
              ✓ Elegível para Entrada & Amortização SFH
            </span>
            <button
              type="button"
              onClick={() => setModalFgtsAberto(true)}
              style={{
                fontSize: 11,
                background: "#f0fdf4",
                border: "1px solid #86efac",
                color: "#166534",
                borderRadius: 4,
                padding: "3px 8px",
                cursor: "pointer",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <FileCheck size={12} /> Ver Extrato CRF
            </button>
          </div>
        </div>
      </div>

      {/* SEÇÃO 2: SIMULADOR COMPARATIVO DE BANCOS REGIONAIS DE TANGARÁ DA SERRA */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          padding: 16,
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Landmark size={20} color="#0d9488" />
            <div>
              <strong style={{ fontSize: 14, color: "#0f172a", display: "block" }}>
                Comparativo de Condições de Financiamento nos Bancos Regionais de Tangará da Serra / MT
              </strong>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Cálculo instantâneo para a renda comprovada de <strong>{reais(rendaMensal)}/mês</strong> (Margem 30%:{" "}
                <strong>{reais(margem30)}/mês</strong>)
              </span>
            </div>
          </div>

          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              background: "#f0fdfa",
              color: "#0f766e",
              border: "1px solid #99f6e4",
              padding: "4px 10px",
              borderRadius: 6,
            }}
          >
            ● Simulação com FGTS ({reais(fgts.saldoTotalHabitacao)})
          </span>
        </div>

        {/* SELETOR DE INSTITUIÇÃO */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
            gap: 8,
            marginBottom: 14,
          }}
        >
          {bancosRegionais.map((banco) => {
            const selecionado = banco.id === bancoSelecionado;
            return (
              <button
                key={banco.id}
                type="button"
                onClick={() => setBancoSelecionado(banco.id)}
                style={{
                  background: selecionado ? "#f0fdfa" : "#ffffff",
                  border: selecionado ? "2px solid #0d9488" : "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: "10px 12px",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}
                  >
                    <strong style={{ fontSize: 12, color: selecionado ? "#0f766e" : "#0f172a" }}>{banco.nome}</strong>
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 800,
                        padding: "1px 5px",
                        borderRadius: 4,
                        background: banco.fundoBadge,
                        color: banco.corBadge,
                      }}
                    >
                      {banco.badge}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#0d9488" }}>
                    {banco.taxaAnualPct.toFixed(2)}% a.a.
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                    Cota {banco.cotaMaximaPct}% · Até {banco.prazoMaximoMeses / 12} anos
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* DETALHAMENTO DA INSTITUIÇÃO SELECIONADA */}
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: 14,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            gap: 14,
          }}
        >
          {/* COLUNA SAC */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #99f6e4",
              borderRadius: 6,
              padding: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <strong style={{ fontSize: 12, color: "#0f766e" }}>Sistema SAC (Decrescente)</strong>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#166534",
                  background: "#dcfce7",
                  padding: "1px 6px",
                  borderRadius: 4,
                }}
              >
                Economia em Juros
              </span>
            </div>
            <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 5 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>1ª Parcela (Margem 30%):</span>
                <strong style={{ color: "#0f172a" }}>{reais(margem30)}/mês</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Última Parcela ({n}ª):</span>
                <strong style={{ color: "#15803d" }}>{reais(ultimaParcelaSac)}/mês</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Financiamento Máximo:</span>
                <strong style={{ color: "#0f172a" }}>{reais(pvSac)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Entrada com FGTS:</span>
                <strong style={{ color: "#0f172a" }}>
                  {reais(Math.max(0, entradaSac - fgts.saldoTotalHabitacao))}
                </strong>
              </div>
              <div
                style={{
                  marginTop: 4,
                  paddingTop: 6,
                  borderTop: "1px dashed #cbd5e1",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <strong style={{ color: "#0f766e" }}>Poder de Compra do Imóvel:</strong>
                <strong style={{ fontSize: 14, color: "#0f766e" }}>{reais(imovelSac)}</strong>
              </div>
            </div>
          </div>

          {/* COLUNA PRICE */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #c7d2fe",
              borderRadius: 6,
              padding: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <strong style={{ fontSize: 12, color: "#3730a3" }}>Tabela PRICE (Prestações Fixas)</strong>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#3730a3",
                  background: "#e0e7ff",
                  padding: "1px 6px",
                  borderRadius: 4,
                }}
              >
                Maior Poder Inicial
              </span>
            </div>
            <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 5 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Parcela Fixa (1ª à {n}ª):</span>
                <strong style={{ color: "#0f172a" }}>{reais(margem30)}/mês</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Financiamento Máximo:</span>
                <strong style={{ color: "#0f172a" }}>{reais(pvPrice)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Entrada Recomendada:</span>
                <strong style={{ color: "#0f172a" }}>{reais(entradaPrice)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Entrada Líquida com FGTS:</span>
                <strong style={{ color: "#15803d" }}>
                  {reais(Math.max(0, entradaPrice - fgts.saldoTotalHabitacao))}
                </strong>
              </div>
              <div
                style={{
                  marginTop: 4,
                  paddingTop: 6,
                  borderTop: "1px dashed #cbd5e1",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <strong style={{ color: "#3730a3" }}>Poder de Compra do Imóvel:</strong>
                <strong style={{ fontSize: 14, color: "#3730a3" }}>{reais(imovelPrice)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 8, fontSize: 11, color: "#64748b", display: "flex", justifyContent: "space-between" }}>
          <span>
            📍 <strong>Agência Regional:</strong> {bancoAtivo.agenciaLocal}
          </span>
          <span>{bancoAtivo.destaque}</span>
        </div>
      </div>

      {/* MODAL IRPF */}
      {modalIrpfAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              maxWidth: 620,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
              border: "1px solid #cbd5e1",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}
            >
              <div>
                <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", color: "#0d9488" }}>
                  Receita Federal do Brasil · e-CAC Oficial
                </span>
                <h3 style={{ margin: "2px 0 0", fontSize: 16, color: "#0f172a", fontWeight: 800 }}>
                  Recibo Oficial da Declaração de Ajuste Anual IRPF {irpf.exercicio}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalIrpfAberto(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "4px 8px",
                  cursor: "pointer",
                  color: "#64748b",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ maxHeight: 380, overflowY: "auto", fontSize: 12, color: "#334155", lineHeight: 1.5 }}>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, marginBottom: 12 }}>
                <p style={{ margin: 0 }}>
                  <strong>Contribuinte:</strong> {nomeCliente} · <strong>CPF:</strong> {cpf}
                </p>
                <p style={{ margin: "4px 0 0" }}>
                  <strong>Número do Recibo:</strong> {irpf.numeroReciboEntrega} · <strong>Processamento:</strong>{" "}
                  {irpf.dataProcessamentoRFB}
                </p>
                <p style={{ margin: "4px 0 0", color: "#166534", fontWeight: 700 }}>
                  ✓ Declaração Recepcionada e Homologada com Sucesso pela Receita Federal.
                </p>
              </div>

              <strong style={{ fontSize: 12, color: "#0f172a", display: "block", marginBottom: 6 }}>
                Bens e Direitos Declarados no IRPF (Ano-Base {irpf.anoCalendario}):
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
                {irpf.resumoBensDeclarados.map((bem) => (
                  <div
                    key={`${bem.tipoBem}-${bem.descricao}`}
                    style={{
                      padding: 10,
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: 6,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <strong style={{ color: "#0f172a" }}>{bem.tipoBem}</strong>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{bem.descricao}</div>
                    </div>
                    <strong style={{ color: "#15803d", fontSize: 13, minWidth: 100, textAlign: "right" }}>
                      {reais(bem.valorDeclarado)}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
              <button
                type="button"
                onClick={() => setModalIrpfAberto(false)}
                style={{
                  padding: "8px 16px",
                  background: "#0d9488",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 13,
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

      {/* MODAL FGTS */}
      {modalFgtsAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
              border: "1px solid #cbd5e1",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}
            >
              <div>
                <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", color: "#15803d" }}>
                  Caixa Econômica Federal · Conectividade Social
                </span>
                <h3 style={{ margin: "2px 0 0", fontSize: 16, color: "#0f172a", fontWeight: 800 }}>
                  Extrato Analítico FGTS & Certificado CRF
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalFgtsAberto(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "4px 8px",
                  cursor: "pointer",
                  color: "#64748b",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.6 }}>
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  padding: 12,
                  borderRadius: 8,
                  marginBottom: 12,
                }}
              >
                <p style={{ margin: 0 }}>
                  <strong>Titular da Conta:</strong> {nomeCliente} · <strong>CPF:</strong> {cpf}
                </p>
                <p style={{ margin: "4px 0 0" }}>
                  <strong>Empregador:</strong> {fgts.empregadorPrincipal}
                </p>
                <p style={{ margin: "4px 0 0" }}>
                  <strong>CNPJ Empregador:</strong> {fgts.cnpjEmpregador}
                </p>
                <p style={{ margin: "4px 0 0", color: "#15803d", fontWeight: 700 }}>
                  Saldo Líquido Disponível para Habitação: {reais(fgts.saldoTotalHabitacao)}
                </p>
              </div>

              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: 12, borderRadius: 8 }}>
                <p style={{ margin: 0 }}>
                  <strong>Certificado de Regularidade do FGTS (CRF):</strong> {fgts.numeroCertificadoCrf}
                </p>
                <p style={{ margin: "4px 0 0" }}>
                  <strong>Validade Vigente:</strong> {fgts.validadeCrf} · <strong>Situação:</strong> Regular
                </p>
                <p style={{ margin: "4px 0 0", color: "#047857" }}>
                  ✓ Proponente cumpre com os requisitos do Art. 20, VII da Lei nº 8.036/1990 para saque e utilização
                  imediata como entrada ou liquidação de saldo devedor imobiliário.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button
                type="button"
                onClick={() => setModalFgtsAberto(false)}
                style={{
                  padding: "8px 16px",
                  background: "#0d9488",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 13,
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
};
