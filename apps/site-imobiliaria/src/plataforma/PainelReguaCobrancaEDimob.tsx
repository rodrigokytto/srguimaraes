import {
  AlertTriangle,
  ArrowRight,
  Building,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Download,
  FileText,
  Filter,
  Printer,
  Receipt,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  User,
} from "lucide-react";
import React, { useState } from "react";

export interface ContratoLocacaoRegua {
  id: string;
  numeroContrato: string;
  imovelTitulo: string;
  bairro: string;
  locatarioNome: string;
  locatarioCpf: string;
  locatarioTelefone: string;
  locadorNome: string;
  locadorCpf: string;
  locadorPixChave: string;
  valorAluguel: number;
  taxaAdmPct: number; // 8% a 10%
  diaVencimento: number;
  etapaRegua: "d_menos_5" | "d_zero" | "d_mais_3" | "d_mais_10" | "d_mais_30" | "quitado";
  statusPagamento: "em_dia" | "vence_hoje" | "atrasado_recente" | "inadimplente_grave" | "pago_repassado";
  ultimoEnvioWhatsApp?: string;
  valorMultaJuros?: number;
  comprovanteRepasseNsu?: string;
}

export interface RegistroDimob {
  sequencial: number;
  numeroContrato: string;
  dataContrato: string;
  cpfLocador: string;
  nomeLocador: string;
  cpfLocatario: string;
  nomeLocatario: string;
  rendimentoBrutoAnual: number;
  comissaoRetidaAnual: number;
  impostoRendaRetidoAnual: number;
  valorLiquidoRepassado: number;
}

const CONTRATOS_LOCACAO: ContratoLocacaoRegua[] = [
  {
    id: "loc-01",
    numeroContrato: "LOC-2026-081",
    imovelTitulo: "Apto 402 · Edifício Tangará Center",
    bairro: "Centro",
    locatarioNome: "Dr. Rafael Nogueira da Silva",
    locatarioCpf: "049.***.***-82",
    locatarioTelefone: "(65) 99981-4422",
    locadorNome: "Marcos Vinícius Barbosa (Proprietário)",
    locadorCpf: "074.***.***-40",
    locadorPixChave: "marcos.proprietario@terra.com.br",
    valorAluguel: 2400,
    taxaAdmPct: 8,
    diaVencimento: 10,
    etapaRegua: "quitado",
    statusPagamento: "pago_repassado",
    ultimoEnvioWhatsApp: "10/11/2026 às 08:30",
    comprovanteRepasseNsu: "NSU-PIX-20261110-849201",
  },
  {
    id: "loc-02",
    numeroContrato: "LOC-2026-094",
    imovelTitulo: "Casa Térrea 3 Quartos · Jardim Europa",
    bairro: "Jardim Europa",
    locatarioNome: "Mariana Castro Albuquerque",
    locatarioCpf: "018.***.***-12",
    locatarioTelefone: "(65) 99933-2211",
    locadorNome: "Dra. Beatriz Albuquerque",
    locadorCpf: "322.***.***-43",
    locadorPixChave: "beatriz.albuquerque@med.br",
    valorAluguel: 1850,
    taxaAdmPct: 10,
    diaVencimento: 17,
    etapaRegua: "d_zero",
    statusPagamento: "vence_hoje",
    ultimoEnvioWhatsApp: "17/11/2026 às 08:00",
  },
  {
    id: "loc-03",
    numeroContrato: "LOC-2026-102",
    imovelTitulo: "Sala Comercial 12 · Av. Brasil",
    bairro: "Centro",
    locatarioNome: "Carlos Eduardo Mendes ME",
    locatarioCpf: "009.***.***-34",
    locatarioTelefone: "(65) 99602-5544",
    locadorNome: "José Roberto Gonçalves",
    locadorCpf: "117.***.***-54",
    locadorPixChave: "(65) 99988-1122",
    valorAluguel: 3200,
    taxaAdmPct: 8,
    diaVencimento: 5,
    etapaRegua: "d_mais_10",
    statusPagamento: "atrasado_recente",
    valorMultaJuros: 102.4, // 2% multa + juros pro rata
    ultimoEnvioWhatsApp: "15/11/2026 às 10:15",
  },
  {
    id: "loc-04",
    numeroContrato: "LOC-2026-115",
    imovelTitulo: "Sobrado 4 Suítes · Jardim Buritis II",
    bairro: "Jardim Buritis",
    locatarioNome: "Eng. Roberto Cavalcanti",
    locatarioCpf: "529.***.***-25",
    locatarioTelefone: "(65) 99881-1223",
    locadorNome: "Helena Ferreira Gonçalves",
    locadorCpf: "069.***.***-61",
    locadorPixChave: "helena.goncalves@gmail.com",
    valorAluguel: 4500,
    taxaAdmPct: 8,
    diaVencimento: 22,
    etapaRegua: "d_menos_5",
    statusPagamento: "em_dia",
    ultimoEnvioWhatsApp: "17/11/2026 às 09:00",
  },
];

const BASE_DIMOB_ANUAL: RegistroDimob[] = [
  {
    sequencial: 1,
    numeroContrato: "LOC-2026-081",
    dataContrato: "15/01/2026",
    cpfLocador: "07436612140",
    nomeLocador: "MARCOS VINICIUS BARBOSA",
    cpfLocatario: "04988219082",
    nomeLocatario: "RAFAEL NOGUEIRA DA SILVA",
    rendimentoBrutoAnual: 28800.0, // 12x 2400
    comissaoRetidaAnual: 2304.0, // 8%
    impostoRendaRetidoAnual: 0.0,
    valorLiquidoRepassado: 26496.0,
  },
  {
    sequencial: 2,
    numeroContrato: "LOC-2026-094",
    dataContrato: "01/03/2026",
    cpfLocador: "32285522843",
    nomeLocador: "BEATRIZ ALBUQUERQUE",
    cpfLocatario: "01844910212",
    nomeLocatario: "MARIANA CASTRO ALBUQUERQUE",
    rendimentoBrutoAnual: 22200.0, // 12x 1850
    comissaoRetidaAnual: 2220.0, // 10%
    impostoRendaRetidoAnual: 0.0,
    valorLiquidoRepassado: 19980.0,
  },
  {
    sequencial: 3,
    numeroContrato: "LOC-2026-102",
    dataContrato: "10/02/2026",
    cpfLocador: "11787998754",
    nomeLocador: "JOSE ROBERTO GONCALVES",
    cpfLocatario: "00988129034",
    nomeLocatario: "CARLOS EDUARDO MENDES",
    rendimentoBrutoAnual: 38400.0, // 12x 3200
    comissaoRetidaAnual: 3072.0, // 8%
    impostoRendaRetidoAnual: 1420.5,
    valorLiquidoRepassado: 33907.5,
  },
  {
    sequencial: 4,
    numeroContrato: "LOC-2026-115",
    dataContrato: "05/04/2026",
    cpfLocador: "06988722661",
    nomeLocador: "HELENA FERREIRA GONCALVES",
    cpfLocatario: "52998224725",
    nomeLocatario: "ROBERTO CAVALCANTI",
    rendimentoBrutoAnual: 54000.0, // 12x 4500
    comissaoRetidaAnual: 4320.0, // 8%
    impostoRendaRetidoAnual: 3850.0,
    valorLiquidoRepassado: 45830.0,
  },
];

export default function PainelReguaCobrancaEDimob() {
  const [abaAtiva, setAbaAtiva] = useState<"regua" | "dimob" | "repasses">("regua");
  const [contratos, setContratos] = useState<ContratoLocacaoRegua[]>(CONTRATOS_LOCACAO);
  const [toast, setToast] = useState<string | null>(null);
  const [modalInformeAberto, setModalInformeAberto] = useState(false);
  const [locadorSelecionadoInforme, setLocadorSelecionadoInforme] = useState<RegistroDimob | null>(null);

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Disparar etapa da régua via WhatsApp / E-mail
  const dispararReguaContrato = (id: string, etapaNome: string) => {
    const hora = new Date().toLocaleString("pt-BR");
    setContratos((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ultimoEnvioWhatsApp: `${hora} (${etapaNome})` } : c)),
    );
    exibirToast(`✓ Notificação de "${etapaNome}" despachada com sucesso com Chave Pix e Boleto Asaas!`);
  };

  // Efetuar Repasse Pix ao Proprietário
  const efetuarRepassePix = (id: string) => {
    const nsu = `NSU-PIX-${Date.now().toString().slice(-8)}`;
    setContratos((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              statusPagamento: "pago_repassado",
              etapaRegua: "quitado",
              comprovanteRepasseNsu: nsu,
            }
          : c,
      ),
    );
    exibirToast(`✓ Repasse Pix efetuado com sucesso ao proprietário! Comprovante: ${nsu}`);
  };

  // Gerar e Baixar Arquivo DIMOB Oficial (.txt)
  const baixarArquivoDimobTxt = () => {
    const anoCalendario = "2026";
    const cnpjImobiliaria = "00000000000191";
    const nomeEmpresa = "CASA NOVA IMOVEIS E CONSTRUTORA LTDA".padEnd(60, " ");

    let txt = `DIMOB|${cnpjImobiliaria}|${anoCalendario}|N|${nomeEmpresa}|0|0\r\n`;

    BASE_DIMOB_ANUAL.forEach((reg) => {
      const valorBruto = Math.round(reg.rendimentoBrutoAnual * 100)
        .toString()
        .padStart(12, "0");
      const comissao = Math.round(reg.comissaoRetidaAnual * 100)
        .toString()
        .padStart(12, "0");
      const irrf = Math.round(reg.impostoRendaRetidoAnual * 100)
        .toString()
        .padStart(12, "0");

      txt += `R01|${reg.numeroContrato.padEnd(15, " ")}|${reg.dataContrato}|${reg.cpfLocador.padStart(14, "0")}|${reg.nomeLocador.padEnd(60, " ")}|${reg.cpfLocatario.padStart(14, "0")}|${reg.nomeLocatario.padEnd(60, " ")}|${valorBruto}|${comissao}|${irrf}\r\n`;
    });

    txt += `T9999|${BASE_DIMOB_ANUAL.length.toString().padStart(8, "0")}\r\n`;

    const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DIMOB_${anoCalendario}_CASA_NOVA_${cnpjImobiliaria}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    exibirToast("✓ Arquivo oficial DIMOB 2026 baixado com sucesso para validação na Receita Federal!");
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
                background: "#059669",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Locação & Financeiro
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Régua Automática de Cobrança, Repasses & DIMOB (Receita Federal)
            </h1>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Automação de cobrança de aluguéis (D-5 a D+30), conciliação Asaas/Pix, repasse líquido aos proprietários e
            emissão da declaração DIMOB oficial anual com Informes de Rendimentos para IRPF.
          </p>
        </div>

        {/* ABAS DO MÓDULO */}
        <div style={{ display: "flex", gap: 8, background: "#f1f5f9", padding: 4, borderRadius: 8 }}>
          <button
            type="button"
            onClick={() => setAbaAtiva("regua")}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              background: abaAtiva === "regua" ? "#ffffff" : "transparent",
              color: abaAtiva === "regua" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaAtiva === "regua" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Régua de Cobrança (5 Etapas)
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("repasses")}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              background: abaAtiva === "repasses" ? "#ffffff" : "transparent",
              color: abaAtiva === "repasses" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaAtiva === "repasses" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Repasse aos Proprietários
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("dimob")}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              background: abaAtiva === "dimob" ? "#ffffff" : "transparent",
              color: abaAtiva === "dimob" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaAtiva === "dimob" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            DIMOB Oficial & IRPF
          </button>
        </div>
      </div>

      {/* ABA 1: RÉGUA AUTOMÁTICA DE COBRANÇA */}
      {abaAtiva === "regua" && (
        <div>
          {/* VISUALIZADOR DAS 5 FASES DA RÉGUA */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 20,
              marginBottom: 24,
            }}
          >
            <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", margin: "0 0 16px" }}>
              Ciclo da Régua de Cobrança da Locação Casa Nova
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
              }}
            >
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
                  Fase 1 · D-5
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#14532d", marginTop: 4 }}>
                  Lembrete Amigável
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#166534" }}>
                  WhatsApp com link Pix Copia e Cola 5 dias antes do vencimento.
                </p>
              </div>

              <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#1e40af", textTransform: "uppercase" }}>
                  Fase 2 · D-0
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#1e3a8a", marginTop: 4 }}>
                  Dia do Vencimento
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#1e40af" }}>
                  Notificação matinal com código de barras Febraban e Pix Dinâmico.
                </p>
              </div>

              <div style={{ background: "#fefce8", border: "1px solid #fef08a", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#854d0e", textTransform: "uppercase" }}>
                  Fase 3 · D+3
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#713f12", marginTop: 4 }}>
                  1º Aviso de Tolerância
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#854d0e" }}>
                  Aplicação de multa de 2% e juros de 1% a.m. pro rata die.
                </p>
              </div>

              <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#9a3412", textTransform: "uppercase" }}>
                  Fase 4 · D+10
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#7c2d12", marginTop: 4 }}>
                  Notificação Preventiva
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9a3412" }}>
                  Aviso formal de negativação nos órgãos de proteção ao crédito (SPC/Serasa).
                </p>
              </div>

              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#991b1b", textTransform: "uppercase" }}>
                  Fase 5 · D+30
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#7f1d1d", marginTop: 4 }}>
                  Cobrança Jurídica
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#991b1b" }}>
                  Protesto em cartório e acionamento formal do seguro fiança ou fiador.
                </p>
              </div>
            </div>
          </div>

          {/* TABELA DE CONTRATOS ATIVOS NA RÉGUA */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Contratos de Locação em Tangará da Serra na Régua Ativa ({contratos.length})
              </h3>
              <span style={{ fontSize: 12, color: "#64748b" }}>Sincronizado com Asaas e Banco do Brasil</span>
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
                    <th style={{ padding: "12px 14px" }}>Contrato / Imóvel</th>
                    <th style={{ padding: "12px 14px" }}>Locatário</th>
                    <th style={{ padding: "12px 14px" }}>Vencimento</th>
                    <th style={{ padding: "12px 14px" }}>Valor Total</th>
                    <th style={{ padding: "12px 14px" }}>Status na Régua</th>
                    <th style={{ padding: "12px 14px" }}>Último Disparo</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {contratos.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ color: "#0f172a", display: "block" }}>{c.numeroContrato}</strong>
                        <span style={{ fontSize: 12, color: "#64748b" }}>
                          {c.imovelTitulo} ({c.bairro})
                        </span>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{c.locatarioNome}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          CPF: {c.locatarioCpf} · {c.locatarioTelefone}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>Dia {c.diaVencimento}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>Mês atual</div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 800, color: "#0f172a" }}>
                          {c.valorAluguel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </div>
                        {c.valorMultaJuros && c.valorMultaJuros > 0 && (
                          <div style={{ fontSize: 11, color: "#dc2626", fontWeight: 700 }}>
                            + {c.valorMultaJuros.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}{" "}
                            (multa/juros)
                          </div>
                        )}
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
                              c.statusPagamento === "pago_repassado"
                                ? "#dcfce7"
                                : c.statusPagamento === "vence_hoje"
                                  ? "#dbeafe"
                                  : c.statusPagamento === "atrasado_recente"
                                    ? "#fef08a"
                                    : "#fee2e2",
                            color:
                              c.statusPagamento === "pago_repassado"
                                ? "#15803d"
                                : c.statusPagamento === "vence_hoje"
                                  ? "#1d4ed8"
                                  : c.statusPagamento === "atrasado_recente"
                                    ? "#854d0e"
                                    : "#b91c1c",
                          }}
                        >
                          {c.statusPagamento === "pago_repassado" && "✓ Pago & Repassado"}
                          {c.statusPagamento === "vence_hoje" && "⚡ Vence Hoje (D-0)"}
                          {c.statusPagamento === "atrasado_recente" && "⚠️ Atraso (D+10)"}
                          {c.statusPagamento === "em_dia" && "Em Dia (D-5)"}
                        </span>
                      </td>

                      <td style={{ padding: "12px 14px", fontSize: 12, color: "#64748b" }}>
                        {c.ultimoEnvioWhatsApp || "Pendente"}
                      </td>

                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            onClick={() => dispararReguaContrato(c.id, c.etapaRegua)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "6px 10px",
                              borderRadius: 6,
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            <Send size={12} color="#0284c7" />
                            Disparar
                          </button>

                          {c.statusPagamento !== "pago_repassado" && (
                            <button
                              type="button"
                              onClick={() => efetuarRepassePix(c.id)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "6px 12px",
                                borderRadius: 6,
                                border: "none",
                                background: "#059669",
                                color: "#ffffff",
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              <DollarSign size={13} />
                              Repassar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: REPASSE AOS PROPRIETÁRIOS */}
      {abaAtiva === "repasses" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Demonstrativo de Repasses aos Proprietários de Tangará da Serra
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Cálculo do valor líquido do aluguel com retenção automática da taxa de administração (8% a 10%) e
                emissão de comprovante Pix.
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
                  <th style={{ padding: "12px 14px" }}>Proprietário / Locador</th>
                  <th style={{ padding: "12px 14px" }}>Chave Pix Cadastrada</th>
                  <th style={{ padding: "12px 14px" }}>Aluguel Bruto</th>
                  <th style={{ padding: "12px 14px" }}>Taxa Adm Casa Nova</th>
                  <th style={{ padding: "12px 14px" }}>Repasse Líquido</th>
                  <th style={{ padding: "12px 14px" }}>Comprovante NSU</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {contratos.map((c) => {
                  const taxaValor = (c.valorAluguel * c.taxaAdmPct) / 100;
                  const liquido = c.valorAluguel - taxaValor;

                  return (
                    <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ color: "#0f172a", display: "block" }}>{c.locadorNome}</strong>
                        <span style={{ fontSize: 11, color: "#64748b" }}>
                          CPF: {c.locadorCpf} · {c.imovelTitulo}
                        </span>
                      </td>

                      <td style={{ padding: "12px 14px", fontFamily: "monospace", color: "#334155" }}>
                        {c.locadorPixChave}
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                        {c.valorAluguel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", color: "#dc2626" }}>
                        - {taxaValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} ({c.taxaAdmPct}%)
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 800, color: "#16a34a" }}>
                        {liquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", fontSize: 11, fontFamily: "monospace", color: "#475569" }}>
                        {c.comprovanteRepasseNsu ? (
                          <span style={{ color: "#16a34a", fontWeight: 700 }}>✓ {c.comprovanteRepasseNsu}</span>
                        ) : (
                          <span style={{ color: "#d97706" }}>Aguardando Liquidação</span>
                        )}
                      </td>

                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => efetuarRepassePix(c.id)}
                          style={{
                            padding: "6px 14px",
                            borderRadius: 6,
                            border: "none",
                            background: c.comprovanteRepasseNsu ? "#f1f5f9" : "#0284c7",
                            color: c.comprovanteRepasseNsu ? "#64748b" : "#ffffff",
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: "pointer",
                          }}
                        >
                          {c.comprovanteRepasseNsu ? "Reenviar Recibo" : "Efetuar Pix"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 3: DIMOB OFICIAL DA RECEITA FEDERAL & INFORME DE RENDIMENTOS IRPF */}
      {abaAtiva === "dimob" && (
        <div>
          {/* BANNER INSTITUCIONAL DIMOB */}
          <div
            style={{
              background: "linear-gradient(135deg, #1e3a8a 0%, #0369a1 100%)",
              color: "#ffffff",
              padding: 24,
              borderRadius: 12,
              marginBottom: 24,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    background: "#38bdf8",
                    color: "#0c4a6e",
                    padding: "3px 8px",
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  RFB · IN nº 1.987/2020
                </span>
                <h3 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>
                  DIMOB 2026 — Declaração de Informações sobre Atividades Imobiliárias
                </h3>
              </div>
              <p style={{ margin: "8px 0 0", opacity: 0.9, fontSize: 13, maxWidth: 650 }}>
                Arquivo fiscal oficial gerado pela Imobiliária Casa Nova para entrega à Secretaria da Receita Federal do
                Brasil, contendo todos os contratos de locação, rendimentos brutos, taxas de intermediação retidas e
                IRRF.
              </p>
            </div>

            <button
              type="button"
              onClick={baixarArquivoDimobTxt}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "12px 22px",
                borderRadius: 8,
                border: "none",
                background: "#ffffff",
                color: "#0369a1",
                fontWeight: 800,
                fontSize: 14,
                cursor: "pointer",
                boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
              }}
            >
              <Download size={18} />
              Baixar Arquivo DIMOB (.txt)
            </button>
          </div>

          {/* TABELA DE REGISTROS R01 DA DIMOB */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Registros R01 — Operações de Locação do Ano-Calendário 2026
              </h3>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                Total Declarado:{" "}
                {BASE_DIMOB_ANUAL.reduce((acc, r) => acc + r.rendimentoBrutoAnual, 0).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </span>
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
                    <th style={{ padding: "12px 14px" }}>Contrato</th>
                    <th style={{ padding: "12px 14px" }}>Locador (Proprietário)</th>
                    <th style={{ padding: "12px 14px" }}>Locatário (Inquilino)</th>
                    <th style={{ padding: "12px 14px" }}>Rendimento Bruto</th>
                    <th style={{ padding: "12px 14px" }}>Comissão Retida</th>
                    <th style={{ padding: "12px 14px" }}>IRRF Retido</th>
                    <th style={{ padding: "12px 14px" }}>Valor Líquido</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Informe IRPF</th>
                  </tr>
                </thead>
                <tbody>
                  {BASE_DIMOB_ANUAL.map((r) => (
                    <tr key={r.sequencial} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                        {r.numeroContrato}
                        <div style={{ fontSize: 11, color: "#64748b" }}>{r.dataContrato}</div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{r.nomeLocador}</div>
                        <div style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>
                          CPF: {r.cpfLocador}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{r.nomeLocatario}</div>
                        <div style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>
                          CPF: {r.cpfLocatario}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                        {r.rendimentoBrutoAnual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", color: "#dc2626" }}>
                        {r.comissaoRetidaAnual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", color: "#64748b" }}>
                        {r.impostoRendaRetidoAnual > 0
                          ? r.impostoRendaRetidoAnual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                          : "Isento"}
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 800, color: "#16a34a" }}>
                        {r.valorLiquidoRepassado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setLocadorSelecionadoInforme(r);
                            setModalInformeAberto(true);
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 12px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#0f172a",
                            cursor: "pointer",
                          }}
                        >
                          <Printer size={13} />
                          Emitir Informe
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL INFORME DE RENDIMENTOS IRPF OFICIAL */}
      {modalInformeAberto && locadorSelecionadoInforme && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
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
              borderRadius: 14,
              maxWidth: 700,
              width: "100%",
              padding: 28,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}
            >
              <div>
                <span
                  style={{ fontSize: 11, background: "#e2e8f0", padding: "3px 8px", borderRadius: 4, fontWeight: 700 }}
                >
                  COMPROVANTE DE RENDIMENTOS PAGOS E RETENÇÃO DE IMPOSTO DE RENDA
                </span>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: "6px 0 0", color: "#0f172a" }}>
                  Informe Oficial de Rendimentos de Locação — IRPF 2026
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalInformeAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 22, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            {/* QUADRO 1: FONTE PAGADORA */}
            <div
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 14,
                marginBottom: 14,
                background: "#f8fafc",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                1. Fonte Pagadora / Intermediadora (Imobiliária)
              </div>
              <div style={{ fontSize: 13, color: "#0f172a", marginTop: 4 }}>
                <strong>CASA NOVA IMÓVEIS E CONSTRUTORA LTDA</strong> · CNPJ: 00.000.000/0001-91
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Av. Brasil, nº 1450, Centro · Tangará da Serra/MT · CRECI-MT nº 12.345-J
              </div>
            </div>

            {/* QUADRO 2: PESSOA FÍSICA BENEFICIÁRIA (LOCADOR) */}
            <div
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 14,
                marginBottom: 14,
                background: "#f8fafc",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                2. Beneficiário dos Rendimentos (Proprietário)
              </div>
              <div style={{ fontSize: 13, color: "#0f172a", marginTop: 4 }}>
                <strong>{locadorSelecionadoInforme.nomeLocador}</strong> · CPF: {locadorSelecionadoInforme.cpfLocador}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Contrato de Locação nº {locadorSelecionadoInforme.numeroContrato} · Locatário:{" "}
                {locadorSelecionadoInforme.nomeLocatario}
              </div>
            </div>

            {/* QUADRO 3: RENDIMENTOS TRIBUTÁVEIS, DEDUÇÕES E RETENÇÃO */}
            <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 14, marginBottom: 20 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#64748b",
                  textTransform: "uppercase",
                  marginBottom: 10,
                }}
              >
                3. Rendimentos Tributáveis, Deduções e Imposto Retido na Fonte (Ano-Calendário 2026)
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    paddingBottom: 6,
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <span>01. Rendimento Bruto de Aluguéis no Ano</span>
                  <strong>
                    {locadorSelecionadoInforme.rendimentoBrutoAnual.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    paddingBottom: 6,
                    borderBottom: "1px solid #f1f5f9",
                    color: "#dc2626",
                  }}
                >
                  <span>02. Comissão e Taxa de Administração Retida pela Imobiliária</span>
                  <strong>
                    -{" "}
                    {locadorSelecionadoInforme.comissaoRetidaAnual.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    paddingBottom: 6,
                    borderBottom: "1px solid #f1f5f9",
                    color: "#475569",
                  }}
                >
                  <span>03. Imposto sobre a Renda Retido na Fonte (IRRF)</span>
                  <strong>
                    {locadorSelecionadoInforme.impostoRendaRetidoAnual > 0
                      ? locadorSelecionadoInforme.impostoRendaRetidoAnual.toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })
                      : "R$ 0,00"}
                  </strong>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    paddingTop: 6,
                    fontSize: 15,
                    color: "#16a34a",
                    fontWeight: 800,
                  }}
                >
                  <span>04. Rendimento Líquido Efetivamente Repassado</span>
                  <span>
                    {locadorSelecionadoInforme.valorLiquidoRepassado.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalInformeAberto(false)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 20px",
                  borderRadius: 6,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Printer size={16} />
                Imprimir Informe
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
