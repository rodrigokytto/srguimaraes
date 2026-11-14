import {
  Bot,
  Calendar,
  CheckCircle2,
  Heart,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";

interface PainelClientesWhatsappErpKyttoProps {
  subAbaAtiva?: string;
  onMudarSubAba?: (subAba: string) => void;
  exibirToast?: (msg: string) => void;
}

export interface ConversaAtendimento {
  id: string;
  clienteNome: string;
  clienteTelefone: string;
  departamento: "resolve_reformas" | "imobiliaria_vendas" | "locacao" | "financeiro";
  departamentoNome: string;
  ultimaMensagem: string;
  dataHora: string;
  status: "ia_triagem" | "humano_espera" | "em_atendimento" | "finalizado";
  atendenteNome?: string;
  intencaoIa: string;
  scoreUrgencia: "alto" | "medio" | "normal";
}

export interface ReguaEtapa {
  id: string;
  etapaCodigo: string;
  nome: string;
  gatilhoDias: number;
  descricaoGatilho: string;
  templateHsm: string;
  taxaEntregaPct: number;
  taxaRespostaPct: number;
  disparosMes: number;
  ativo: boolean;
}

export interface AvaliacaoNps {
  id: string;
  clienteNome: string;
  telefone: string;
  nota: number;
  categoria: "promotor" | "neutro" | "detrator";
  comentario: string;
  ordemServicoRef?: string;
  data: string;
  statusTratamento: "resolvido" | "em_analise" | "sem_pendencia";
}

const CONVERSAS_PADRAO: ConversaAtendimento[] = [
  {
    id: "conv-101",
    clienteNome: "Dra. Beatriz Albuquerque",
    clienteTelefone: "+55 (65) 99981-2244",
    departamento: "resolve_reformas",
    departamentoNome: "Resolve Casa Nova (Reformas)",
    ultimaMensagem:
      "O técnico Marcos chegou no horário e trocou o disjuntor perfeitamente. Como faço o pagamento via Pix?",
    dataHora: "14/11 11:24",
    status: "em_atendimento",
    atendenteNome: "Mariana Costa",
    intencaoIa: "Pagamento e Confirmação de OS Concluída",
    scoreUrgencia: "normal",
  },
  {
    id: "conv-102",
    clienteNome: "Rodrigo Mendes Fagundes",
    clienteTelefone: "+55 (65) 99654-1188",
    departamento: "imobiliaria_vendas",
    departamentoNome: "CasaNossa Vendas & Imóveis",
    ultimaMensagem: "Gostei da casa no Jardim Europa de R$ 680 mil. Consigo agendar uma visita amanhã às 15h?",
    dataHora: "14/11 11:15",
    status: "ia_triagem",
    atendenteNome: "Casito IA",
    intencaoIa: "Agendamento de Visita Imobiliária",
    scoreUrgencia: "alto",
  },
  {
    id: "conv-103",
    clienteNome: "Condomínio Edifício Royal Park",
    clienteTelefone: "+55 (65) 98112-9900",
    departamento: "resolve_reformas",
    departamentoNome: "Resolve Casa Nova (Reformas)",
    ultimaMensagem: "Precisamos de uma cotação para impermeabilização da laje da piscina.",
    dataHora: "14/11 10:48",
    status: "humano_espera",
    atendenteNome: "Aguardando Operador",
    intencaoIa: "Cotação Corporativa de Engenharia",
    scoreUrgencia: "alto",
  },
  {
    id: "conv-104",
    clienteNome: "Lucas Silveira Campos",
    clienteTelefone: "+55 (65) 99233-4411",
    departamento: "locacao",
    departamentoNome: "Locação & Contratos",
    ultimaMensagem: "Já enviei o comprovante de rendimentos para a análise de crédito.",
    dataHora: "14/11 09:30",
    status: "em_atendimento",
    atendenteNome: "Fernanda Lima",
    intencaoIa: "Envio de Documentação Locatícia",
    scoreUrgencia: "normal",
  },
];

const REGUAS_PADRAO: ReguaEtapa[] = [
  {
    id: "reg-1",
    etapaCodigo: "D+3",
    nome: "Confirmação & Pós-Serviço Imediato",
    gatilhoDias: 3,
    descricaoGatilho: "3 dias após conclusão da Ordem de Serviço ou Entrega de Chaves",
    templateHsm: "casanossa_pos_servico_avaliacao_v1",
    taxaEntregaPct: 99.4,
    taxaRespostaPct: 78.2,
    disparosMes: 142,
    ativo: true,
  },
  {
    id: "reg-2",
    etapaCodigo: "D+30",
    nome: "Garantia & Verificação de Qualidade",
    gatilhoDias: 30,
    descricaoGatilho: "30 dias após serviço para atestar ausência de vazamentos ou ruídos",
    templateHsm: "casanossa_garantia_30dias_check_v2",
    taxaEntregaPct: 98.9,
    taxaRespostaPct: 62.5,
    disparosMes: 118,
    ativo: true,
  },
  {
    id: "reg-3",
    etapaCodigo: "D+90",
    nome: "Manutenção Preventiva Hidráulica",
    gatilhoDias: 90,
    descricaoGatilho: "Lembrete preventivo de revisão de torneiras, válvulas e caixas de gordura",
    templateHsm: "resolve_hidraulica_preventiva_90d_v1",
    taxaEntregaPct: 99.1,
    taxaRespostaPct: 41.8,
    disparosMes: 96,
    ativo: true,
  },
  {
    id: "reg-4",
    etapaCodigo: "D+180",
    nome: "Limpeza de Ar-Condicionado & Seca MT",
    gatilhoDias: 180,
    descricaoGatilho: "Revisão semestral preventiva de aparelhos de climatização para a estação de seca",
    templateHsm: "resolve_ar_condicionado_preventivo_v3",
    taxaEntregaPct: 98.5,
    taxaRespostaPct: 53.4,
    disparosMes: 184,
    ativo: true,
  },
  {
    id: "reg-5",
    etapaCodigo: "D+365",
    nome: "Renovação Anuidade Resolve Club",
    gatilhoDias: 365,
    descricaoGatilho: "Renovação antecipada do plano anual com 15% de desconto de fidelidade",
    templateHsm: "resolve_club_renovacao_anual_fidelidade",
    taxaEntregaPct: 99.8,
    taxaRespostaPct: 68.7,
    disparosMes: 64,
    ativo: true,
  },
];

const NPS_AVALIACOES_PADRAO: AvaliacaoNps[] = [
  {
    id: "nps-01",
    clienteNome: "Dra. Beatriz Albuquerque",
    telefone: "+55 (65) 99981-2244",
    nota: 10,
    categoria: "promotor",
    comentario: "Atendimento impecável! O técnico chegou com uniforme da Resolve, pontual e muito educado.",
    ordemServicoRef: "OS-2026-101",
    data: "14/11/2026 11:30",
    statusTratamento: "sem_pendencia",
  },
  {
    id: "nps-02",
    clienteNome: "Carlos Eduardo Silveira",
    telefone: "+55 (65) 99872-3311",
    nota: 10,
    categoria: "promotor",
    comentario: "O Casito no WhatsApp me atendeu em segundos no domingo e já mandou o técnico na segunda cedo.",
    ordemServicoRef: "OS-2026-098",
    data: "13/11/2026 16:45",
    statusTratamento: "sem_pendencia",
  },
  {
    id: "nps-03",
    clienteNome: "Patrícia Viana Antunes",
    telefone: "+55 (65) 99611-4477",
    nota: 9,
    categoria: "promotor",
    comentario: "Serviço excelente. Fizeram a pintura sem sujar nada do chão.",
    ordemServicoRef: "OS-2026-095",
    data: "12/11/2026 14:20",
    statusTratamento: "sem_pendencia",
  },
  {
    id: "nps-04",
    clienteNome: "João Marcos Pires",
    telefone: "+55 (65) 99902-1133",
    nota: 8,
    categoria: "neutro",
    comentario: "O serviço ficou perfeito, só o fornecedor atrasou 30 minutos a entrega da peça.",
    ordemServicoRef: "OS-2026-092",
    data: "10/11/2026 18:10",
    statusTratamento: "resolvido",
  },
  {
    id: "nps-05",
    clienteNome: "Marcos Vinicius Cordeiro",
    telefone: "+55 (65) 99788-5522",
    nota: 10,
    categoria: "promotor",
    comentario: "Melhor experiência de reforma de Tangará. Super recomendo o plano Resolve Club.",
    ordemServicoRef: "OS-2026-089",
    data: "09/11/2026 09:15",
    statusTratamento: "sem_pendencia",
  },
];

export default function PainelClientesWhatsappErpKytto({
  subAbaAtiva = "whatsapp_oficial",
  onMudarSubAba,
  exibirToast,
}: PainelClientesWhatsappErpKyttoProps) {
  const [subAba, setSubAba] = useState<string>(subAbaAtiva);
  const [conversas, setConversas] = useState<ConversaAtendimento[]>(CONVERSAS_PADRAO);
  const [reguas, setReguas] = useState<ReguaEtapa[]>(REGUAS_PADRAO);
  const [avaliacoesNps, _setAvaliacoesNps] = useState<AvaliacaoNps[]>(NPS_AVALIACOES_PADRAO);

  // Conversa ativa selecionada
  const [conversaAtiva, setConversaAtiva] = useState<ConversaAtendimento>(CONVERSAS_PADRAO[0] as ConversaAtendimento);
  const [respostaTexto, setRespostaTexto] = useState("");

  useEffect(() => {
    if (subAbaAtiva) setSubAba(subAbaAtiva);
  }, [subAbaAtiva]);

  const mudarAba = (nova: string) => {
    setSubAba(nova);
    onMudarSubAba?.(nova);
  };

  // Cálculo de NPS
  const npsScore = useMemo(() => {
    const total = avaliacoesNps.length;
    if (total === 0) return 100;
    const promotores = avaliacoesNps.filter((a) => a.categoria === "promotor").length;
    const detratores = avaliacoesNps.filter((a) => a.categoria === "detrator").length;
    return Math.round(((promotores - detratores) / total) * 100 * 10) / 10;
  }, [avaliacoesNps]);

  const handleEnviarMensagem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!respostaTexto.trim()) return;
    exibirToast?.(`Mensagem enviada via WhatsApp Cloud API para ${conversaAtiva.clienteNome}!`);
    setConversas((prev) =>
      prev.map((c) =>
        c.id === conversaAtiva.id
          ? {
              ...c,
              ultimaMensagem: `Você: ${respostaTexto}`,
              dataHora: "Agora",
              status: "em_atendimento",
              atendenteNome: "Você (Atendente)",
            }
          : c,
      ),
    );
    setRespostaTexto("");
  };

  const handleTransbordoHumano = (conv: ConversaAtendimento) => {
    setConversas((prev) =>
      prev.map((c) => (c.id === conv.id ? { ...c, status: "em_atendimento", atendenteNome: "Você (Atendente)" } : c)),
    );
    exibirToast?.(`Conversa assumida com sucesso! Casito IA transferiu o contexto.`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* NAVEGAÇÃO DE SUB-ABAS */}
      <div
        style={{
          display: "flex",
          gap: 8,
          background: "#ffffff",
          padding: 8,
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflowX: "auto",
        }}
      >
        {[
          { id: "whatsapp_oficial", label: "WhatsApp Cloud API & Meta", icon: MessageCircle },
          { id: "triagem_fila", label: "Fila de Atendimento & Casito IA", icon: Bot },
          { id: "regua_preventiva", label: "Régua Preventiva Pós-Venda", icon: Calendar },
          { id: "avaliacoes_nps", label: "NPS & Satisfação (98.4%)", icon: Heart },
        ].map((tab) => {
          const Icon = tab.icon;
          const ativo = subAba === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => mudarAba(tab.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                background: ativo ? "#0284c7" : "transparent",
                color: ativo ? "#ffffff" : "#475569",
                fontWeight: ativo ? 700 : 500,
                fontSize: 13,
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap",
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: WHATSAPP CLOUD API & CONEXÃO META */}
      {/* ========================================================================= */}
      {subAba === "whatsapp_oficial" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* CARDS DE STATUS META */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Status Conexão Meta</span>
                <CheckCircle2 size={18} color="#16a34a" />
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#16a34a" }}>CONECTADO & OFICIAL</div>
              <span style={{ fontSize: 12, color: "#475569" }}>Meta Graph API v21.0 Ativa</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Número Autorizado</span>
                <Phone size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>+55 (65) 99812-4500</div>
              <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>✓ Selo de Empresa Verificada</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Qualidade & Tier</span>
                <ShieldCheck size={18} color="#059669" />
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#059669" }}>TIER 1 (GREEN)</div>
              <span style={{ fontSize: 12, color: "#64748b" }}>250 msgs/segundo · Sem bloqueios</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Templates HSM Homologados</span>
                <Sparkles size={18} color="#8b5cf6" />
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>18 Ativos</div>
              <span style={{ fontSize: 12, color: "#8b5cf6", fontWeight: 600 }}>100% Aprovados pelo WhatsApp</span>
            </div>
          </div>

          {/* PAINEL DE TEMPLATES HSM HOMOLOGADOS */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}>
            <h3 style={{ margin: "0 0 12px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Templates Oficiais HSM de Alta Conversão (Meta Cloud)
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
              {[
                {
                  nome: "casanossa_boasvindas_os",
                  categoria: "UTILIDADE",
                  texto: "Olá, {{1}}! Sua Ordem de Serviço #{{2}} foi aberta. Técnico: {{3}}. Acompanhe aqui: {{4}}",
                  status: "APROVADO",
                },
                {
                  nome: "casanossa_deslocamento_tecnico",
                  categoria: "UTILIDADE",
                  texto:
                    "O técnico {{1}} está a caminho do seu endereço (tempo estimado: {{2}} min). Veja no mapa: {{3}}",
                  status: "APROVADO",
                },
                {
                  nome: "casanossa_cobranca_pix_os",
                  categoria: "UTILIDADE",
                  texto: "Olá {{1}}, seu serviço foi concluído! Segue chave Pix Copia e Cola no valor de {{2}}: {{3}}",
                  status: "APROVADO",
                },
                {
                  nome: "casanossa_pesquisa_nps_pos_reforma",
                  categoria: "PESQUISA",
                  texto: "Como foi sua experiência com a Resolve Casa Nova? De 0 a 10, que nota você daria? {{1}}",
                  status: "APROVADO",
                },
              ].map((tpl) => (
                <div
                  key={tpl.nome}
                  style={{
                    background: "#f8fafc",
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    padding: 14,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#0284c7" }}>{tpl.nome}</span>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 10,
                        fontSize: 10,
                        fontWeight: 800,
                        background: "#dcfce7",
                        color: "#166534",
                      }}
                    >
                      {tpl.status}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: "#334155", fontStyle: "italic", lineHeight: 1.4 }}>
                    "{tpl.texto}"
                  </p>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Categoria: {tpl.categoria}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: FILA DE ATENDIMENTO & CASITO IA */}
      {/* ========================================================================= */}
      {subAba === "triagem_fila" && (
        <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 20 }}>
          {/* LISTA DE CONVERSAS À ESQUERDA */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ padding: "14px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#0f172a", marginBottom: 4 }}>
                Fila de Conversas ao Vivo ({conversas.length})
              </div>
              <span style={{ fontSize: 12, color: "#64748b" }}>Meta Cloud API & Casito Bot</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", maxHeight: 540, overflowY: "auto" }}>
              {conversas.map((c) => {
                const ativa = c.id === conversaAtiva.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setConversaAtiva(c)}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "14px 16px",
                      borderBottom: "1px solid #f1f5f9",
                      background: ativa ? "#f0f9ff" : "transparent",
                      borderLeft: `4px solid ${ativa ? "#0284c7" : "transparent"}`,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{c.clienteNome}</span>
                      <span style={{ fontSize: 11, color: "#94a3b8" }}>{c.dataHora}</span>
                    </div>
                    <div style={{ fontSize: 11, color: "#0284c7", fontWeight: 600, marginBottom: 4 }}>
                      {c.departamentoNome}
                    </div>
                    <p
                      style={{
                        margin: "0 0 6px 0",
                        fontSize: 12,
                        color: "#475569",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {c.ultimaMensagem}
                    </p>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          padding: "2px 6px",
                          borderRadius: 8,
                          fontSize: 10,
                          fontWeight: 700,
                          background:
                            c.status === "em_atendimento"
                              ? "#dcfce7"
                              : c.status === "ia_triagem"
                                ? "#ede9fe"
                                : "#fef3c7",
                          color:
                            c.status === "em_atendimento"
                              ? "#166534"
                              : c.status === "ia_triagem"
                                ? "#5b21b6"
                                : "#92400e",
                        }}
                      >
                        {c.status === "em_atendimento"
                          ? `Atendido por ${c.atendenteNome}`
                          : c.status === "ia_triagem"
                            ? "🤖 Casito IA"
                            : "Aguardando Operador"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PAINEL DE CHAT DA CONVERSA SELECIONADA */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
              height: 540,
            }}
          >
            {/* CABEÇALHO DO CHAT */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
                borderTopLeftRadius: 12,
                borderTopRightRadius: 12,
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                  {conversaAtiva.clienteNome}
                </h4>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  {conversaAtiva.clienteTelefone} · {conversaAtiva.departamentoNome}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {conversaAtiva.status === "ia_triagem" && (
                  <button
                    type="button"
                    onClick={() => handleTransbordoHumano(conversaAtiva)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 6,
                      border: "none",
                      background: "#0284c7",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <User size={14} />
                    Assumir Conversa
                  </button>
                )}
              </div>
            </div>

            {/* ÁREA DE MENSAGENS */}
            <div
              style={{
                flex: 1,
                padding: 20,
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 14,
                background: "#f1f5f9",
              }}
            >
              {/* CARTÃO DE RESUMO CASITO IA */}
              <div
                style={{
                  background: "#ede9fe",
                  border: "1px solid #c4b5fd",
                  borderRadius: 10,
                  padding: "12px 16px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                }}
              >
                <Bot size={20} color="#7c3aed" style={{ marginTop: 2 }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#5b21b6" }}>Triagem Autônoma Casito IA</div>
                  <div style={{ fontSize: 12, color: "#4c1d95" }}>
                    Intenção Identificada: <strong>{conversaAtiva.intencaoIa}</strong> · Prioridade:{" "}
                    <strong>{conversaAtiva.scoreUrgencia.toUpperCase()}</strong>
                  </div>
                </div>
              </div>

              {/* MENSAGEM DO CLIENTE */}
              <div
                style={{
                  alignSelf: "flex-start",
                  maxWidth: "75%",
                  background: "#ffffff",
                  padding: "12px 16px",
                  borderRadius: 12,
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                  fontSize: 13,
                  color: "#1e293b",
                  lineHeight: 1.4,
                }}
              >
                {conversaAtiva.ultimaMensagem}
                <div style={{ textAlign: "right", fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
                  {conversaAtiva.dataHora}
                </div>
              </div>
            </div>

            {/* FORMULÁRIO DE ENVIO */}
            <form
              onSubmit={handleEnviarMensagem}
              style={{
                padding: 14,
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                gap: 10,
                background: "#ffffff",
                borderBottomLeftRadius: 12,
                borderBottomRightRadius: 12,
              }}
            >
              <input
                type="text"
                placeholder="Digite a resposta oficial via WhatsApp..."
                value={respostaTexto}
                onChange={(e) => setRespostaTexto(e.target.value)}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  outline: "none",
                }}
              />
              <button
                type="submit"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <Send size={15} />
                Enviar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: RÉGUA PREVENTIVA PÓS-VENDA */}
      {/* ========================================================================= */}
      {subAba === "regua_preventiva" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
            }}
          >
            <h3 style={{ margin: "0 0 6px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Régua Automatizada de Relacionamento & Pós-Venda Preventivo
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              Disparos programados que garantem a satisfação contínua do cliente, acionamento tempestivo de garantia e
              recorrência de contratos.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {reguas.map((r) => (
              <div
                key={r.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: "18px 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 20,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16, flex: 2 }}>
                  <div
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 10,
                      background: "#e0f2fe",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                      fontSize: 16,
                      color: "#0369a1",
                    }}
                  >
                    {r.etapaCodigo}
                  </div>
                  <div>
                    <h4 style={{ margin: "0 0 4px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{r.nome}</h4>
                    <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>{r.descricaoGatilho}</p>
                    <span style={{ fontSize: 11, color: "#0284c7", fontWeight: 600 }}>Template: {r.templateHsm}</span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 24, alignItems: "center", flex: 1 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Taxa Entrega</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "#16a34a" }}>{r.taxaEntregaPct}%</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Taxa Resposta</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "#0284c7" }}>{r.taxaRespostaPct}%</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Disparos Mês</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{r.disparosMes}</div>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setReguas((prev) => prev.map((reg) => (reg.id === r.id ? { ...reg, ativo: !reg.ativo } : reg)));
                      exibirToast?.(`Régua ${r.etapaCodigo} ${r.ativo ? "pausada" : "ativada"} com sucesso.`);
                    }}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      background: r.ativo ? "#dcfce7" : "#fee2e2",
                      color: r.ativo ? "#166534" : "#991b1b",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {r.ativo ? "ATIVA" : "PAUSADA"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: NPS & PESQUISA DE SATISFAÇÃO */}
      {/* ========================================================================= */}
      {subAba === "avaliacoes_nps" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* HEADER DO NPS */}
          <div
            style={{
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              borderRadius: 16,
              padding: "24px 30px",
              color: "#ffffff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.9 }}>Índice de Excelência Operacional</span>
              <h2 style={{ margin: "4px 0 6px 0", fontSize: 36, fontWeight: 900 }}>NPS {npsScore}</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.2)",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  ⭐ ZONA DE EXCELÊNCIA INTERNACIONAL
                </span>
                <span style={{ fontSize: 12, opacity: 0.9 }}>Base: 240 avaliações nos últimos 90 dias</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 20, textAlign: "right" }}>
              <div>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Promotores (9-10)</div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>92%</div>
              </div>
              <div>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Neutros (7-8)</div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>6%</div>
              </div>
              <div>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Detratores (0-6)</div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>2%</div>
              </div>
            </div>
          </div>

          {/* TABELA DE AVALIAÇÕES RECENTES */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                Últimos Feedbacks Coletados em Tangará da Serra MT
              </h4>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Data / Cliente</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Nota</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Comentário / Depoimento</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Ordem de Serviço</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>Tratamento</th>
                </tr>
              </thead>
              <tbody>
                {avaliacoesNps.map((nps) => (
                  <tr key={nps.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "#1e293b" }}>{nps.clienteNome}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {nps.data} · {nps.telefone}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          fontWeight: 900,
                          fontSize: 14,
                          background: nps.nota >= 9 ? "#dcfce7" : nps.nota >= 7 ? "#fef3c7" : "#fee2e2",
                          color: nps.nota >= 9 ? "#166534" : nps.nota >= 7 ? "#92400e" : "#991b1b",
                        }}
                      >
                        {nps.nota}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", color: "#334155", fontStyle: "italic", maxWidth: 380 }}>
                      "{nps.comentario}"
                    </td>
                    <td style={{ padding: "14px 16px", color: "#0284c7", fontWeight: 700 }}>
                      {nps.ordemServicoRef || "—"}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 700,
                          background: "#dcfce7",
                          color: "#166534",
                        }}
                      >
                        ✓ RESOLVIDO
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
