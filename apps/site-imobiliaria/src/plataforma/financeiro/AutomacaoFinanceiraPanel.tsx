import {
  ArrowDownLeft,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Play,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { reais } from "../../lib/formato";
import type { RegraAutomacaoFinanceira } from "./types";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
  onAtualizar?: () => void;
}

const REGRAS_PADRAO: RegraAutomacaoFinanceira[] = [
  {
    id: "reg-01",
    nome: "Liquidação Automática de Concessionárias (Energia/Água/Internet)",
    tipo: "liquidacao_automatica_pagar",
    descricao:
      "Identifica boletos e faturas de concessionárias (Energisa MT, SAMAE Tangará, Telecom Fibra) até R$ 2.500 e realiza a quitação automática com DDA bancário.",
    ativo: true,
    criterio: "CNPJ da concessionária cadastrado + Valor <= R$ 2.500 + Vencimento até Hoje",
    acao: "Liquidação no Razão + Débito em Conta Sicredi + Baixa de Título",
    titulosAfetadosHoje: 3,
  },
  {
    id: "reg-02",
    nome: "Liquidação Automática de Honorários e Contabilidade Mensal",
    tipo: "liquidacao_automatica_pagar",
    descricao:
      "Executa a baixa automática dos honorários contábeis e softwares fiscais no 5º dia útil de cada mês com retenção de IRRF e emissão de comprovante.",
    ativo: true,
    criterio: "Categoria = 'Serviços de Contabilidade' + Valor Exato Contratado",
    acao: "Liquidação no Razão + Split de Retenção RFB (1,5% IRRF)",
    titulosAfetadosHoje: 1,
  },
  {
    id: "reg-03",
    nome: "Régua Preventiva D-3: Alerta Amigável WhatsApp + Pix Dinâmico",
    tipo: "regua_cobranca_receber",
    descricao:
      "Envia mensagem amigável via Guimaraes AI no WhatsApp 3 dias antes do vencimento com chave Pix Copia-e-Cola e código de barras para locatários e clientes de planos.",
    ativo: true,
    criterio: "Títulos a Receber com vencimento em exatamente 3 dias",
    acao: "Disparo WhatsApp Guimaraes (+55 65 99660-4681) + Link Pix Bacen",
    titulosAfetadosHoje: 8,
  },
  {
    id: "reg-04",
    nome: "Régua Pontual D-0: Lembrete no Dia do Vencimento",
    tipo: "regua_cobranca_receber",
    descricao:
      "Lembrete cordial no dia do vencimento às 08h30 com botão de pagamento imediato para evitar encargos e juros moratórios.",
    ativo: true,
    criterio: "Títulos a Receber vencendo Hoje até 17h00",
    acao: "Disparo WhatsApp / Notificação Push no App do Cliente",
    titulosAfetadosHoje: 5,
  },
  {
    id: "reg-05",
    nome: "Régua Reativa D+2: Cobrança com Cálculo de Juros e Multa",
    tipo: "regua_cobranca_receber",
    descricao:
      "Notificação automática para títulos em atraso de 2 dias com cálculo de 2% de multa e juros de 1% a.m. pro-rata e convite para negociação autônoma.",
    ativo: true,
    criterio: "Títulos em aberto com atraso de 2 a 5 dias",
    acao: "Reemissão de Pix Atualizado + Acionamento do Robô Guimaraes AI",
    titulosAfetadosHoje: 2,
  },
  {
    id: "reg-06",
    nome: "Geração Mensal Autônoma de Aluguéis e Planos MRR",
    tipo: "geracao_recorrencia",
    descricao:
      "Gera em lote no dia 1º de cada mês todos os lançamentos a receber de contratos de locação imobiliária ativos e mensalidades do Resolve Guimarães.",
    ativo: true,
    criterio: "Contratos ativos com cláusula de recorrência mensal",
    acao: "Criação dos títulos a receber no Razão + Emissão de Boletos Híbridos",
    titulosAfetadosHoje: 14,
  },
];

interface LogExecucao {
  id: string;
  dataHora: string;
  tipo: "pagar" | "receber" | "recorrencia";
  titulo: string;
  descricao: string;
  valor: number;
  status: "sucesso" | "alerta";
}

const LOGS_INICIAIS: LogExecucao[] = [
  {
    id: "log-1",
    dataHora: "Hoje às 08:00:14",
    tipo: "pagar",
    titulo: "Liquidação Automática Energisa MT (Fatura Matriz Tangará)",
    descricao: "Código de barras verificado no DDA Sicredi. Título #DESP-9921 baixado no Razão.",
    valor: 1420.5,
    status: "sucesso",
  },
  {
    id: "log-2",
    dataHora: "Hoje às 08:15:22",
    tipo: "pagar",
    titulo: "Liquidação SAMAE Tangará da Serra (Água e Esgoto)",
    descricao: "Débito automático confirmado na conta corrente Banco do Brasil. Título quitado.",
    valor: 380.0,
    status: "sucesso",
  },
  {
    id: "log-3",
    dataHora: "Hoje às 08:30:00",
    tipo: "receber",
    titulo: "Disparo de Régua D-0 (5 Contatos via Guimaraes AI WhatsApp)",
    descricao: "Disparadas notificações com Pix copia-e-cola para inquilinos com vencimento hoje.",
    valor: 9450.0,
    status: "sucesso",
  },
  {
    id: "log-4",
    dataHora: "Hoje às 09:00:10",
    tipo: "recorrencia",
    titulo: "Geração de Contratos de Locação (Ciclo Dezembro/2026)",
    descricao: "14 faturamentos recorrentes gerados no contas a receber com split de repasse.",
    valor: 34800.0,
    status: "sucesso",
  },
];

export default function AutomacaoFinanceiraPanel({ toast, onAtualizar }: Props) {
  const [pilotoAutomaticoAtivo, setPilotoAutomaticoAtivo] = useState(true);
  const [regras, setRegras] = useState<RegraAutomacaoFinanceira[]>(REGRAS_PADRAO);
  const [logs, setLogs] = useState<LogExecucao[]>(LOGS_INICIAIS);
  const [executandoCiclo, setExecutandoCiclo] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [modalNovaRegra, setModalNovaRegra] = useState(false);

  // Form nova regra
  const [novaNome, setNovaNome] = useState("");
  const [novaTipo, setNovaTipo] = useState<RegraAutomacaoFinanceira["tipo"]>("liquidacao_automatica_pagar");
  const [novaDesc, setNovaDesc] = useState("");
  const [novaCriterio, setNovaCriterio] = useState("");
  const [novaAcao, setNovaAcao] = useState("");

  const toggleRegra = (id: string) => {
    setRegras((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const novoSt = !r.ativo;
          toast?.(`Regra "${r.nome}" ${novoSt ? "ativada" : "pausada"} com sucesso!`);
          return { ...r, ativo: novoSt };
        }
        return r;
      }),
    );
  };

  const executarCicloImediato = () => {
    setExecutandoCiclo(true);
    toast?.("Iniciando ciclo autônomo de liquidação, cobrança e conciliação...");

    setTimeout(() => {
      const agoraStr = `Hoje às ${new Date().toLocaleTimeString("pt-BR")}`;
      const novosLogs: LogExecucao[] = [
        {
          id: `log-${Date.now()}-1`,
          dataHora: agoraStr,
          tipo: "pagar",
          titulo: "Liquidação Automática Telecom Fibra Tangará",
          descricao: "Fatura de internet corporativa auditada e quitada via Sicredi C/C.",
          valor: 289.9,
          status: "sucesso",
        },
        {
          id: `log-${Date.now()}-2`,
          dataHora: agoraStr,
          tipo: "receber",
          titulo: "Régua Reativa D+2 Disparada (2 Inadimplentes Notificados)",
          descricao: "Guimaraes AI enviou propostas de liquidação Pix com abatimento de juros para quitação hoje.",
          valor: 3200.0,
          status: "sucesso",
        },
      ];

      setLogs((prev) => [...novosLogs, ...prev]);
      setExecutandoCiclo(false);
      toast?.("⚡ Ciclo de Automação Financeira concluído com 2 títulos processados e 100% de sucesso!");
      onAtualizar?.();
    }, 1200);
  };

  const handleSalvarRegra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNome.trim()) {
      toast?.("Informe o nome da regra de automação.", true);
      return;
    }

    const nova: RegraAutomacaoFinanceira = {
      id: `reg-${Date.now()}`,
      nome: novaNome,
      tipo: novaTipo,
      descricao: novaDesc || "Regra customizada pelo gestor financeiro.",
      ativo: true,
      criterio: novaCriterio || "Critério padrão do plano financeiro",
      acao: novaAcao || "Executar ação no Razão Único",
      titulosAfetadosHoje: 0,
    };

    setRegras((prev) => [nova, ...prev]);
    setModalNovaRegra(false);
    setNovaNome("");
    setNovaDesc("");
    setNovaCriterio("");
    setNovaAcao("");
    toast?.("Nova regra de automação financeira cadastrada e ativada!");
  };

  const regrasFiltradas = regras.filter((r) => {
    if (filtroTipo === "todos") return true;
    return r.tipo === filtroTipo;
  });

  const totalTitulosHoje = regras.reduce((acc, r) => acc + (r.ativo ? r.titulosAfetadosHoje : 0), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* BANNER PRINCIPAL DO PILOTO AUTOMÁTICO */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%)",
          color: "#ffffff",
          padding: "26px 30px",
          borderRadius: 16,
          boxShadow: "0 8px 24px rgba(6, 78, 59, 0.3)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 20,
        }}
      >
        <div style={{ maxWidth: 780 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
            <span
              style={{
                background: pilotoAutomaticoAtivo ? "#10b981" : "#eab308",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "4px 10px",
                borderRadius: 20,
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Sparkles size={13} />
              {pilotoAutomaticoAtivo ? "PILOTO AUTOMÁTICO ATIVO" : "EM MODO MANUAL / PAUSADO"}
            </span>
            <span
              style={{
                background: "rgba(255,255,255,0.15)",
                fontSize: 11,
                fontWeight: 600,
                padding: "4px 10px",
                borderRadius: 20,
              }}
            >
              Motor Autônomo de Liquidação & Régua WhatsApp
            </span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 900, margin: "0 0 8px", color: "#ffffff" }}>
            Automação Inteligente de Contas a Pagar & Receber
          </h2>
          <p style={{ fontSize: 14, color: "#d1fae5", lineHeight: 1.6, margin: 0 }}>
            Liquidação automática de despesas recorrentes (energia, água, licenças, contabilidade) via DDA, régua
            autônoma de cobrança no WhatsApp via Guimaraes AI e geração mensal de mensalidades e aluguéis em 1 clique.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={() => {
              const novo = !pilotoAutomaticoAtivo;
              setPilotoAutomaticoAtivo(novo);
              toast?.(novo ? "Piloto automático financeiro ativado!" : "Piloto automático pausado.");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: pilotoAutomaticoAtivo ? "rgba(255,255,255,0.15)" : "#f59e0b",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.25)",
              padding: "10px 16px",
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {pilotoAutomaticoAtivo ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
            {pilotoAutomaticoAtivo ? "Pausar Robô" : "Ligar Robô"}
          </button>

          <button
            type="button"
            onClick={executarCicloImediato}
            disabled={executandoCiclo}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#ffffff",
              color: "#065f46",
              border: "none",
              padding: "11px 20px",
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            }}
          >
            {executandoCiclo ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
            Executar Automação Agora
          </button>
        </div>
      </div>

      {/* METRICAS RÁPIDAS DE AUTOMAÇÃO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>TÍTULOS ATENDIDOS HOJE</span>
            <Bot size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", marginTop: 6 }}>
            {totalTitulosHoje} Operações
          </div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 600 }}>Sem intervenção manual</div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>DESPESAS LIQUIDADAS NO DDA</span>
            <ArrowDownLeft size={18} color="#dc2626" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", marginTop: 6 }}>{reais(1800.5)}</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Energisa, SAMAE & Telecom</div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>COBRANÇAS ENVIADAS (D-3 / D-0)</span>
            <Send size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", marginTop: 6 }}>13 Mensagens</div>
          <div style={{ fontSize: 12, color: "#0284c7", marginTop: 4, fontWeight: 600 }}>
            Guimaraes AI WhatsApp (+55 65 99660-4681)
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>RECORRÊNCIAS PROGRAMADAS</span>
            <Calendar size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", marginTop: 6 }}>{reais(34800.0)}</div>
          <div style={{ fontSize: 12, color: "#7c3aed", marginTop: 4, fontWeight: 600 }}>14 contratos ativos</div>
        </div>
      </div>

      {/* GRADE DE REGRAS DE AUTOMAÇÃO */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "20px 24px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Regras e Políticas de Execução Autônoma
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              Configure os critérios de autorização para liquidação de contas a pagar e os gatilhos da régua de
              recebimento.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div style={{ display: "flex", background: "#f1f5f9", borderRadius: 8, padding: 3 }}>
              {[
                { id: "todos", label: "Todas" },
                { id: "liquidacao_automatica_pagar", label: "A Pagar (Liquidação)" },
                { id: "regua_cobranca_receber", label: "A Receber (Régua)" },
                { id: "geracao_recorrencia", label: "Recorrências" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroTipo(f.id)}
                  style={{
                    border: "none",
                    background: filtroTipo === f.id ? "#ffffff" : "transparent",
                    color: filtroTipo === f.id ? "#0f172a" : "#64748b",
                    fontWeight: filtroTipo === f.id ? 700 : 500,
                    padding: "6px 12px",
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setModalNovaRegra(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Plus size={15} /> Nova Regra
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {regrasFiltradas.map((r) => (
            <div
              key={r.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 14,
                background: r.ativo ? "#ffffff" : "#f8fafc",
                opacity: r.ativo ? 1 : 0.75,
              }}
            >
              <div style={{ flex: 1, minWidth: 300 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 10,
                      background:
                        r.tipo === "liquidacao_automatica_pagar"
                          ? "#fee2e2"
                          : r.tipo === "regua_cobranca_receber"
                            ? "#FFF7ED"
                            : "#f3e8ff",
                      color:
                        r.tipo === "liquidacao_automatica_pagar"
                          ? "#b91c1c"
                          : r.tipo === "regua_cobranca_receber"
                            ? "#0369a1"
                            : "#7e22ce",
                    }}
                  >
                    {r.tipo === "liquidacao_automatica_pagar"
                      ? "A PAGAR (DDA / PIX)"
                      : r.tipo === "regua_cobranca_receber"
                        ? "RÉGUA WHATSAPP"
                        : "RECORRÊNCIA MENSAL"}
                  </span>
                  <strong style={{ fontSize: 14, color: "#0f172a" }}>{r.nome}</strong>
                </div>
                <p style={{ margin: "4px 0 8px", fontSize: 13, color: "#475569" }}>{r.descricao}</p>
                <div style={{ display: "flex", gap: 16, fontSize: 12, color: "#64748b", flexWrap: "wrap" }}>
                  <span>
                    <strong>Critério:</strong> {r.criterio}
                  </span>
                  <span>
                    <strong>Ação:</strong> {r.acao}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>TÍTULOS HOJE</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#059669" }}>
                    {r.titulosAfetadosHoje} processados
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleRegra(r.id)}
                  style={{
                    background: r.ativo ? "#ecfdf5" : "#f1f5f9",
                    color: r.ativo ? "#059669" : "#64748b",
                    border: `1px solid ${r.ativo ? "#a7f3d0" : "#cbd5e1"}`,
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {r.ativo ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                  {r.ativo ? "Regra Ativa" : "Pausada"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* LOG DE EXECUÇÕES DO ROBÔ */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Clock size={18} color="#059669" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
              Trilha de Auditoria & Execuções em Tempo Real
            </h3>
          </div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Último ciclo executado há poucos instantes</span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "#f8fafc",
                  textAlign: "left",
                  color: "#64748b",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <th style={{ padding: "10px 16px" }}>Data / Hora</th>
                <th style={{ padding: "10px 16px" }}>Evento de Automação</th>
                <th style={{ padding: "10px 16px" }}>Detalhamento Técnico</th>
                <th style={{ padding: "10px 16px", textAlign: "right" }}>Impacto Financeiro</th>
                <th style={{ padding: "10px 16px", textAlign: "center" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", color: "#64748b", fontSize: 12, whiteSpace: "nowrap" }}>
                    {l.dataHora}
                  </td>
                  <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>{l.titulo}</td>
                  <td style={{ padding: "12px 16px", color: "#475569" }}>{l.descricao}</td>
                  <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#059669" }}>
                    {reais(l.valor)}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "center" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 10,
                        fontSize: 11,
                        fontWeight: 700,
                        background: "#dcfce7",
                        color: "#15803d",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <CheckCircle2 size={13} /> SUCESSO
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL NOVA REGRA */}
      {modalNovaRegra && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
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
              borderRadius: 16,
              maxWidth: 580,
              width: "100%",
              overflow: "hidden",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                background: "#065f46",
                color: "#ffffff",
                padding: "18px 24px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Nova Regra de Automação Financeira</h3>
              <button
                type="button"
                onClick={() => setModalNovaRegra(false)}
                style={{ background: "transparent", border: "none", color: "#ffffff", fontSize: 20, cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSalvarRegra}
              style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Nome da Regra
                </label>
                <input
                  type="text"
                  placeholder="Ex: Liquidação automática de tarifas de cartões Stone"
                  value={novaNome}
                  onChange={(e) => setNovaNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Tipo de Automação
                </label>
                <select
                  value={novaTipo}
                  onChange={(e) => setNovaTipo(e.target.value as RegraAutomacaoFinanceira["tipo"])}
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value="liquidacao_automatica_pagar">Contas a Pagar (Liquidação e Baixa Automática)</option>
                  <option value="regua_cobranca_receber">
                    Contas a Receber (Régua de Cobrança WhatsApp/Guimaraes)
                  </option>
                  <option value="geracao_recorrencia">Geração Recorrente de Títulos</option>
                  <option value="conciliacao_ofx">Conciliação Automática de Extrato</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Critério de Disparo
                </label>
                <input
                  type="text"
                  placeholder="Ex: Fornecedor contém 'Stone' e valor menor que R$ 500"
                  value={novaCriterio}
                  onChange={(e) => setNovaCriterio(e.target.value)}
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Ação Executada
                </label>
                <input
                  type="text"
                  placeholder="Ex: Liquidar no Razão e debitar da Conta Digital Stone"
                  value={novaAcao}
                  onChange={(e) => setNovaAcao(e.target.value)}
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaRegra(false)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    padding: "10px 16px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 18px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cadastrar Regra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
