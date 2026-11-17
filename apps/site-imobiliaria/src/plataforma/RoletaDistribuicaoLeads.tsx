import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building,
  CheckCircle2,
  Clock,
  Flame,
  Globe,
  Mail,
  Phone,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sliders,
  UserCheck,
  Users,
  Zap,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";

export interface CorretorRoleta {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  email: string;
  avatar: string;
  especialidades: ("alto_padrao" | "locacao" | "mcmv" | "rural")[];
  status: "online" | "em_atendimento" | "pausa" | "offline";
  limiteDiario: number;
  leadsHoje: number;
  tempoMedioRespostaMinutos: number;
  taxaConversao: number;
  posicaoFila: number;
}

export interface LeadRoleta {
  id: string;
  codigo: string;
  nome: string;
  telefone: string;
  email: string;
  origem: "ZAP Imóveis" | "VivaReal" | "OLX" | "Chaves na Mão" | "Site Casa Nova" | "WhatsApp Casito";
  imovelCodigo: string;
  imovelTitulo: string;
  bairro: string;
  valor: number;
  tipo: "venda" | "locacao";
  categoriaImovel: "alto_padrao" | "locacao" | "mcmv" | "rural";
  mensagem: string;
  dataHora: string;
  corretorAtribuidoId: string;
  corretorNome: string;
  statusSla: "no_prazo" | "atencao" | "estourado" | "respondido";
  segundosRestantes: number; // SLA regressivo de 900s (15 min)
  transbordoOcorrido: boolean;
  transbordoDe?: string;
  primeiraRespostaEm?: string;
}

const CORRETORES_INICIAIS: CorretorRoleta[] = [
  {
    id: "corretor-01",
    nome: "Carlos Alberto de Lima",
    creci: "CRECI-MT 11.450",
    telefone: "(65) 99981-1100",
    email: "carlos.lima@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80",
    especialidades: ["alto_padrao", "mcmv"],
    status: "online",
    limiteDiario: 8,
    leadsHoje: 4,
    tempoMedioRespostaMinutos: 6.5,
    taxaConversao: 18.2,
    posicaoFila: 1,
  },
  {
    id: "corretor-02",
    nome: "Fernanda Silveira Prado",
    creci: "CRECI-MT 14.820",
    telefone: "(65) 99982-2200",
    email: "fernanda.prado@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
    especialidades: ["locacao", "alto_padrao"],
    status: "online",
    limiteDiario: 10,
    leadsHoje: 6,
    tempoMedioRespostaMinutos: 8.0,
    taxaConversao: 22.5,
    posicaoFila: 2,
  },
  {
    id: "corretor-03",
    nome: "Marcos Vinícius Barbosa",
    creci: "CRECI-MT 16.310",
    telefone: "(65) 99983-3300",
    email: "marcos.barbosa@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80",
    especialidades: ["mcmv", "alto_padrao"],
    status: "online",
    limiteDiario: 8,
    leadsHoje: 3,
    tempoMedioRespostaMinutos: 10.2,
    taxaConversao: 15.0,
    posicaoFila: 3,
  },
  {
    id: "corretor-04",
    nome: "Juliana Mendes Cavalcante",
    creci: "CRECI-MT 17.590",
    telefone: "(65) 99984-4400",
    email: "juliana.mendes@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
    especialidades: ["rural", "locacao"],
    status: "online",
    limiteDiario: 6,
    leadsHoje: 2,
    tempoMedioRespostaMinutos: 7.1,
    taxaConversao: 25.0,
    posicaoFila: 4,
  },
];

const LEADS_INICIAIS: LeadRoleta[] = [
  {
    id: "lead-2026-901",
    codigo: "LD-901",
    nome: "Dr. Marcelo Castilho",
    telefone: "(65) 99654-2211",
    email: "marcelo.castilho@med.br",
    origem: "ZAP Imóveis",
    imovelCodigo: "CA-2235",
    imovelTitulo: "Casa Térrea 3 Suítes · Jardim Buritis II",
    bairro: "Jardim Buritis",
    valor: 850000,
    tipo: "venda",
    categoriaImovel: "alto_padrao",
    mensagem: "Gostaria de saber se aceita financiamento Caixa e se o imóvel possui espaço para piscina.",
    dataHora: new Date(Date.now() - 4 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "corretor-01",
    corretorNome: "Carlos Alberto de Lima",
    statusSla: "no_prazo",
    segundosRestantes: 660, // 11 minutos
    transbordoOcorrido: false,
  },
  {
    id: "lead-2026-902",
    codigo: "LD-902",
    nome: "Juliana Peixoto de Abreu",
    telefone: "(65) 99933-7788",
    email: "juliana.peixoto@agro.com.br",
    origem: "VivaReal",
    imovelCodigo: "AP-104",
    imovelTitulo: "Apartamento 2 Dormitórios · Residencial Tangará Center",
    bairro: "Centro",
    valor: 2400,
    tipo: "locacao",
    categoriaImovel: "locacao",
    mensagem: "Tenho interesse na locação imediata. É possível visitar hoje no final da tarde?",
    dataHora: new Date(Date.now() - 9 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "corretor-02",
    corretorNome: "Fernanda Silveira Prado",
    statusSla: "atencao",
    segundosRestantes: 360, // 6 minutos
    transbordoOcorrido: false,
  },
  {
    id: "lead-2026-903",
    codigo: "LD-903",
    nome: "Eng. Roberto Cavalcanti",
    telefone: "(65) 99881-1223",
    email: "roberto.cavalcanti@terra.com.br",
    origem: "OLX",
    imovelCodigo: "CH-304",
    imovelTitulo: "Chácara 5.000m² com Pomar · Estrada da Serra",
    bairro: "Zona Rural",
    valor: 450000,
    tipo: "venda",
    categoriaImovel: "rural",
    mensagem: "Tenho interesse na chácara com água de mina. Aceita permuta por caminhonete?",
    dataHora: new Date(Date.now() - 16 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "corretor-04",
    corretorNome: "Juliana Mendes Cavalcante",
    statusSla: "estourado",
    segundosRestantes: 0,
    transbordoOcorrido: true,
    transbordoDe: "Marcos Vinícius Barbosa",
  },
];

export default function RoletaDistribuicaoLeads() {
  const [corretores, setCorretores] = useState<CorretorRoleta[]>(CORRETORES_INICIAIS);
  const [leads, setLeads] = useState<LeadRoleta[]>(LEADS_INICIAIS);
  const [modoAutomatico, setModoAutomatico] = useState<boolean>(true);
  const [filtroEspecialidade, setFiltroEspecialidade] = useState<string>("todas");
  const [toast, setToast] = useState<string | null>(null);

  // Webhook Simulator State
  const [modalWebhook, setModalWebhook] = useState(false);
  const [webhookNome, setWebhookNome] = useState("Thiago Arantes");
  const [webhookTelefone, setWebhookTelefone] = useState("(65) 99812-4455");
  const [webhookEmail, setWebhookEmail] = useState("thiago.arantes@gmail.com");
  const [webhookOrigem, setWebhookOrigem] = useState<LeadRoleta["origem"]>("ZAP Imóveis");
  const [webhookImovelCodigo, setWebhookImovelCodigo] = useState("CA-2235");
  const [webhookImovelTitulo, setWebhookImovelTitulo] = useState("Casa 3 Suítes Jardim Buritis");
  const [webhookCategoria, setWebhookCategoria] = useState<LeadRoleta["categoriaImovel"]>("alto_padrao");
  const [webhookValor, setWebhookValor] = useState<number>(780000);
  const [webhookMensagem, setWebhookMensagem] = useState(
    "Olá! Gostei muito das fotos deste imóvel no ZAP. Gostaria de agendar visita para amanhã.",
  );

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Timer do SLA regressivo (atualiza a cada segundo)
  useEffect(() => {
    const timer = setInterval(() => {
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.statusSla === "respondido") return lead;
          const novosSegundos = Math.max(0, lead.segundosRestantes - 1);
          let novoStatus = lead.statusSla;
          let transbordo = lead.transbordoOcorrido;
          let transbordoDe = lead.transbordoDe;
          let corretorId = lead.corretorAtribuidoId;
          let corretorNome = lead.corretorNome;

          if (novosSegundos === 0 && lead.statusSla !== "estourado") {
            novoStatus = "estourado";
            // Acionar transbordo automático se modo automático ativo
            if (modoAutomatico && !transbordo) {
              transbordo = true;
              transbordoDe = corretorNome;
              // Encontrar próximo corretor online
              const outrosCorretores = corretores.filter(
                (c) => c.status === "online" && c.id !== lead.corretorAtribuidoId,
              );
              if (outrosCorretores.length > 0) {
                const proximo = outrosCorretores[0]!;
                corretorId = proximo.id;
                corretorNome = proximo.nome;
              }
            }
          } else if (novosSegundos > 0 && novosSegundos <= 300) {
            novoStatus = "atencao";
          } else if (novosSegundos > 300) {
            novoStatus = "no_prazo";
          }

          return {
            ...lead,
            segundosRestantes: novosSegundos,
            statusSla: novoStatus,
            transbordoOcorrido: transbordo,
            transbordoDe,
            corretorAtribuidoId: corretorId,
            corretorNome,
          };
        }),
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [modoAutomatico, corretores]);

  // Função para rodar a roleta e atribuir um lead ao corretor ideal
  const selecionarProximoCorretor = (categoria: LeadRoleta["categoriaImovel"]): CorretorRoleta => {
    // 1. Filtrar corretores online que atendem a especialidade e não estouraram o limite diário
    const aptos = corretores.filter(
      (c) => c.status === "online" && c.leadsHoje < c.limiteDiario && c.especialidades.includes(categoria),
    );

    // Se nenhum especialista apto, pegar qualquer online
    const listaFinal = aptos.length > 0 ? aptos : corretores.filter((c) => c.status === "online");
    if (listaFinal.length === 0) return corretores[0]!;

    // Ordenar por menor quantidade de leads hoje e menor tempo de resposta (Round-Robin ponderado)
    listaFinal.sort((a, b) => a.leadsHoje - b.leadsHoje || a.posicaoFila - b.posicaoFila);
    return listaFinal[0]!;
  };

  // Processar Webhook de Portais
  const dispararWebhookPortal = (e: React.FormEvent) => {
    e.preventDefault();
    const corretorEscolhido = selecionarProximoCorretor(webhookCategoria);

    const novoLead: LeadRoleta = {
      id: `lead-${Date.now()}`,
      codigo: `LD-${Math.floor(100 + Math.random() * 900)}`,
      nome: webhookNome,
      telefone: webhookTelefone,
      email: webhookEmail,
      origem: webhookOrigem,
      imovelCodigo: webhookImovelCodigo,
      imovelTitulo: webhookImovelTitulo,
      bairro: "Jardim Buritis",
      valor: webhookValor,
      tipo: webhookValor > 5000 ? "venda" : "locacao",
      categoriaImovel: webhookCategoria,
      mensagem: webhookMensagem,
      dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      corretorAtribuidoId: corretorEscolhido.id,
      corretorNome: corretorEscolhido.nome,
      statusSla: "no_prazo",
      segundosRestantes: 900, // 15 minutos cheios
      transbordoOcorrido: false,
    };

    // Incrementar contagem do corretor e rotacionar posições
    setCorretores((prev) =>
      prev.map((c) =>
        c.id === corretorEscolhido.id
          ? { ...c, leadsHoje: c.leadsHoje + 1, posicaoFila: prev.length }
          : { ...c, posicaoFila: Math.max(1, c.posicaoFila - 1) },
      ),
    );

    setLeads((prev) => [novoLead, ...prev]);
    setModalWebhook(false);
    exibirToast(
      `✓ Lead ${novoLead.codigo} do ${webhookOrigem} atribuído a ${corretorEscolhido.nome} com SLA de 15 min!`,
    );

    // Disparar Web Push
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(`Novo Lead (${webhookOrigem}): ${novoLead.nome}`, {
        body: `${novoLead.imovelTitulo} · Atribuído a você. Prazo: 15 min.`,
        icon: "/favicon.ico",
      });
    }
  };

  // Registrar 1ª resposta do corretor
  const responderLead = (leadId: string) => {
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, statusSla: "respondido", primeiraRespostaEm: hora } : l)),
    );
    exibirToast(`✓ 1ª Resposta registrada às ${hora}. SLA concluído com sucesso!`);
  };

  // Formatar tempo regressivo MM:SS
  const formatarTempo = (segundos: number) => {
    const m = Math.floor(segundos / 60);
    const s = segundos % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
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
                background: "#0284c7",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Vendas & CRM
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Roleta Automática de Leads & Portais Imobiliários
            </h1>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Distribuição round-robin autônoma, SLA regressivo de 1ª resposta (15 min), transbordo inteligente e ingestão
            via webhook (ZAP, VivaReal, OLX).
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {/* Alternador de Modo Automático */}
          <button
            type="button"
            onClick={() => {
              setModoAutomatico(!modoAutomatico);
              exibirToast(
                modoAutomatico ? "Modo de distribuição manual ativado." : "Modo autônomo round-robin ATIVADO!",
              );
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: modoAutomatico ? "#f0fdf4" : "#f8fafc",
              color: modoAutomatico ? "#166534" : "#475569",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={15} className={modoAutomatico ? "girando" : ""} />
            {modoAutomatico ? "Distribuição Autônoma (Ativa)" : "Distribuição Manual"}
          </button>

          {/* Botão de Webhook Simulador */}
          <button
            type="button"
            onClick={() => setModalWebhook(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              background: "#0284c7",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 4px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Globe size={16} />
            Simular Webhook de Portal
          </button>
        </div>
      </div>

      {/* KPI METRICS CARDS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Leads na Fila Hoje</span>
            <Users size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>{leads.length} leads</div>
          <div style={{ fontSize: 12, color: "#16a34a", marginTop: 4, fontWeight: 600 }}>
            100% distribuídos pela roleta
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Tempo Médio 1ª Resposta</span>
            <Clock size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>7 min 48s</div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 600 }}>
            Meta do SLA: &lt; 15 min (94% no prazo)
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Transbordos por Estouro</span>
            <AlertTriangle size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>1 lead</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Redirecionado automaticamente</div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Portais Integrados</span>
            <Zap size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>4 canais ativos</div>
          <div style={{ fontSize: 12, color: "#7c3aed", marginTop: 4, fontWeight: 600 }}>
            ZAP · VivaReal · OLX · Chaves na Mão
          </div>
        </div>
      </div>

      {/* GRID PRINCIPAL: CORRETORES NA ROLETA & FILA DE LEADS */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 24 }}>
        {/* COLUNA 1: CORRETORES NA ROLETA ROUND-ROBIN */}
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Users size={18} color="#0284c7" /> Corretores na Roleta ({corretores.length})
            </h2>
            <span
              style={{
                fontSize: 11,
                background: "#f1f5f9",
                padding: "4px 8px",
                borderRadius: 6,
                fontWeight: 600,
                color: "#475569",
              }}
            >
              Fila Rotativa
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {corretores.map((c) => (
              <div
                key={c.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 14,
                  background: c.status === "online" ? "#ffffff" : "#f8fafc",
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div style={{ position: "relative" }}>
                  <img
                    src={c.avatar}
                    alt={c.nome}
                    style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover" }}
                  />
                  <span
                    style={{
                      position: "absolute",
                      bottom: 0,
                      right: 0,
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: c.status === "online" ? "#22c55e" : "#cbd5e1",
                      border: "2px solid #ffffff",
                    }}
                  />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>{c.nome}</strong>
                    <span style={{ fontSize: 11, color: "#64748b" }}>{c.creci}</span>
                  </div>

                  <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                    {c.especialidades.map((esp) => (
                      <span
                        key={esp}
                        style={{
                          fontSize: 10,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#e0f2fe",
                          color: "#0369a1",
                          fontWeight: 600,
                        }}
                      >
                        {esp === "alto_padrao" && "Alto Padrão"}
                        {esp === "locacao" && "Locação"}
                        {esp === "mcmv" && "MCMV"}
                        {esp === "rural" && "Rurais"}
                      </span>
                    ))}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: 8,
                      fontSize: 11,
                      color: "#64748b",
                    }}
                  >
                    <span>
                      Leads Hoje:{" "}
                      <strong>
                        {c.leadsHoje}/{c.limiteDiario}
                      </strong>
                    </span>
                    <span>
                      SLA Médio: <strong>{c.tempoMedioRespostaMinutos}m</strong>
                    </span>
                    <span>
                      Conv: <strong>{c.taxaConversao}%</strong>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COLUNA 2: LEADS DA ROLETA & SLA REGRESSIVO */}
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <h2
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Flame size={18} color="#ea580c" /> Leads Recebidos & SLA Regressivo de 1ª Resposta
            </h2>

            {/* Filtro rápido */}
            <div style={{ display: "flex", gap: 6 }}>
              {["todas", "alto_padrao", "locacao", "rural"].map((esp) => (
                <button
                  key={esp}
                  type="button"
                  onClick={() => setFiltroEspecialidade(esp)}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 6,
                    border: "none",
                    background: filtroEspecialidade === esp ? "#0284c7" : "#f1f5f9",
                    color: filtroEspecialidade === esp ? "#ffffff" : "#475569",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {esp === "todas"
                    ? "Todos"
                    : esp === "alto_padrao"
                      ? "Alto Padrão"
                      : esp === "locacao"
                        ? "Locação"
                        : "Rural"}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {leads
              .filter((l) => filtroEspecialidade === "todas" || l.categoriaImovel === filtroEspecialidade)
              .map((lead) => (
                <div
                  key={lead.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 16,
                    background:
                      lead.statusSla === "estourado" ? "#fef2f2" : lead.statusSla === "atencao" ? "#fffbeb" : "#ffffff",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          style={{
                            fontSize: 11,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background:
                              lead.origem === "ZAP Imóveis"
                                ? "#ffedd5"
                                : lead.origem === "VivaReal"
                                  ? "#dbeafe"
                                  : "#fef08a",
                            color:
                              lead.origem === "ZAP Imóveis"
                                ? "#c2410c"
                                : lead.origem === "VivaReal"
                                  ? "#1d4ed8"
                                  : "#854d0e",
                            fontWeight: 700,
                          }}
                        >
                          {lead.origem}
                        </span>
                        <strong style={{ fontSize: 15, color: "#0f172a" }}>{lead.nome}</strong>
                        <span style={{ fontSize: 12, color: "#64748b" }}>· {lead.dataHora}</span>
                      </div>

                      <div style={{ fontSize: 13, color: "#334155", marginTop: 4, fontWeight: 500 }}>
                        Interesse: <strong>{lead.imovelTitulo}</strong> ({lead.bairro}) ·{" "}
                        <span style={{ color: "#059669", fontWeight: 700 }}>
                          {lead.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </span>
                      </div>

                      <p
                        style={{
                          margin: "8px 0 0",
                          fontSize: 13,
                          color: "#475569",
                          background: "#f8fafc",
                          padding: "8px 12px",
                          borderRadius: 6,
                          borderLeft: "3px solid #0284c7",
                        }}
                      >
                        "{lead.mensagem}"
                      </p>
                    </div>

                    {/* TIMER DE SLA REGRESSIVO */}
                    <div style={{ textAlign: "right", minWidth: 140 }}>
                      {lead.statusSla === "respondido" ? (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "6px 12px",
                            borderRadius: 8,
                            fontWeight: 700,
                            fontSize: 13,
                          }}
                        >
                          <CheckCircle2 size={16} /> Atendido ({lead.primeiraRespostaEm})
                        </div>
                      ) : (
                        <div>
                          <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                            SLA 1ª Resposta
                          </div>
                          <div
                            style={{
                              fontSize: 20,
                              fontWeight: 800,
                              fontFamily: "monospace",
                              color:
                                lead.statusSla === "estourado"
                                  ? "#dc2626"
                                  : lead.statusSla === "atencao"
                                    ? "#d97706"
                                    : "#059669",
                            }}
                          >
                            {lead.statusSla === "estourado" ? "ESTOURADO" : formatarTempo(lead.segundosRestantes)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RODAPÉ DO CARD: CORRETOR ATRIBUÍDO E AÇÕES */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: "1px solid #f1f5f9",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 13, color: "#475569" }}>
                      Atribuído a: <strong style={{ color: "#0f172a" }}>{lead.corretorNome}</strong>
                      {lead.transbordoOcorrido && (
                        <span
                          style={{
                            marginLeft: 8,
                            fontSize: 11,
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontWeight: 600,
                          }}
                        >
                          Transbordo de {lead.transbordoDe}
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 8 }}>
                      {lead.statusSla !== "respondido" && (
                        <button
                          type="button"
                          onClick={() => responderLead(lead.id)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 14px",
                            borderRadius: 6,
                            border: "none",
                            background: "#16a34a",
                            color: "#ffffff",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <Send size={13} />
                          Registrar 1ª Resposta
                        </button>
                      )}

                      <a
                        href={`https://wa.me/55${lead.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                          `Olá, ${lead.nome}! Sou ${lead.corretorNome} da Casa Nova Imóveis. Vi seu interesse no imóvel ${lead.imovelTitulo} pelo ${lead.origem}. Como posso te ajudar?`,
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 14px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          color: "#0f172a",
                          fontSize: 12,
                          fontWeight: 600,
                          textDecoration: "none",
                        }}
                      >
                        <Phone size={13} color="#25D366" />
                        Chamar no WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* MODAL SIMULADOR DE WEBHOOK DE PORTAL */}
      {modalWebhook && (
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
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Globe size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Simulador de Ingestão de Leads de Portais
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalWebhook(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Simula a chamada de API/Webhook vinda de portais como ZAP, VivaReal, OLX ou Chaves na Mão. O lead entrará
              instantaneamente no Cliente 360 e passará pela Roleta com SLA de 15 min.
            </p>

            <form onSubmit={dispararWebhookPortal} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Portal de Origem
                  </label>
                  <select
                    value={webhookOrigem}
                    onChange={(e) => setWebhookOrigem(e.target.value as any)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="ZAP Imóveis">ZAP Imóveis</option>
                    <option value="VivaReal">VivaReal (VRsync)</option>
                    <option value="OLX">OLX Imóveis</option>
                    <option value="Chaves na Mão">Chaves na Mão</option>
                    <option value="Site Casa Nova">Site Oficial Casa Nova</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Especialidade
                  </label>
                  <select
                    value={webhookCategoria}
                    onChange={(e) => setWebhookCategoria(e.target.value as any)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="alto_padrao">Alto Padrão / Venda</option>
                    <option value="locacao">Locação Residencial/Comercial</option>
                    <option value="mcmv">MCMV / Popular</option>
                    <option value="rural">Chácaras & Rurais</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Nome do Lead
                  </label>
                  <input
                    type="text"
                    required
                    value={webhookNome}
                    onChange={(e) => setWebhookNome(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Telefone WhatsApp (DDD 65)
                  </label>
                  <input
                    type="text"
                    required
                    value={webhookTelefone}
                    onChange={(e) => setWebhookTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Imóvel de Interesse
                </label>
                <input
                  type="text"
                  required
                  value={webhookImovelTitulo}
                  onChange={(e) => setWebhookImovelTitulo(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Mensagem Enviada pelo Lead
                </label>
                <textarea
                  rows={3}
                  required
                  value={webhookMensagem}
                  onChange={(e) => setWebhookMensagem(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalWebhook(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Ingerir Lead & Rodar Roleta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
