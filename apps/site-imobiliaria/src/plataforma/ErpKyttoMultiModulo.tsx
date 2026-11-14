import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Gift,
  Package,
  Plus,
  RotateCw,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { reais } from "../lib/formato";

export type AreaErp =
  | "visao_geral"
  | "clientes_whatsapp"
  | "barbearia_servicos"
  | "loja_online"
  | "compras_estoque"
  | "fiscal"
  | "gestao"
  | "admin_plataforma"
  | "backoffice"
  | "servicos_publicos";

export default function ErpKyttoMultiModulo() {
  const [searchParams, setSearchParams] = useSearchParams();
  const areaUrl = (searchParams.get("area") as AreaErp) || "barbearia_servicos";
  const [areaAtiva, setAreaAtiva] = useState<AreaErp>(areaUrl);
  const [subAba, setSubAba] = useState<string>(searchParams.get("tab") || "operacao_dia");
  const [mensagemToast, setMensagemToast] = useState<string | null>(null);

  // Estados dos menus acordeom
  const [abertoClientes, setAbertoClientes] = useState(false);
  const [abertoBarbearia, setAbertoBarbearia] = useState(true);
  const [abertoLoja, setAbertoLoja] = useState(false);
  const [abertoCompras, setAbertoCompras] = useState(false);
  const [abertoFiscal, setAbertoFiscal] = useState(false);
  const [abertoGestao, setAbertoGestao] = useState(false);

  // Estados de dados da Barbearia Dino
  const [comandas, setComandas] = useState([
    {
      id: "cmd-001",
      numero: "CMD-001",
      cliente: "Eduardo Queiroz",
      telefone: "(65) 99612-4411",
      barbeiro: "Bruno Silveira",
      servicos: ["Corte Masculino Premium Fade", "Barboterapia com Toalha Quente"],
      produtos: ["Pomada Matte Efeito Seco Dino (Produto)"],
      total: 135,
      status: "em_cadeira",
      inicio: "10:30",
    },
    {
      id: "cmd-002",
      numero: "CMD-002",
      cliente: "Carlos Alberto Silveira",
      telefone: "(65) 99844-3321",
      barbeiro: "Bruno Silveira",
      servicos: ["Barba Navalhada Tradicional"],
      produtos: [],
      total: 55,
      status: "aberta",
      inicio: "11:15",
    },
    {
      id: "cmd-003",
      numero: "CMD-003",
      cliente: "Dr. Marcelo Fagundes (Plano VIP)",
      telefone: "(65) 99911-2099",
      barbeiro: "Bruno Silveira",
      servicos: ["Corte Social Tesoura", "Sobrancelha"],
      produtos: ["Shampoo Fortalecedor Café (Produto)"],
      total: 80,
      status: "paga",
      inicio: "09:00",
    },
    {
      id: "cmd-004",
      numero: "CMD-004",
      cliente: "Rodrigo Gonçalves",
      telefone: "(65) 99933-8712",
      barbeiro: "Bruno Silveira",
      servicos: ["Corte Masculino Executivo", "Alinhamento Térmico de Barba"],
      produtos: ["Óleo para Barba Amadeirado Dino"],
      total: 155,
      status: "em_cadeira",
      inicio: "11:45",
    },
  ]);

  // Modal de Nova Comanda
  const [modalNovaComanda, setModalNovaComanda] = useState(false);
  const [novoCliente, setNovoCliente] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novoServico, setNovoServico] = useState("Corte Masculino Premium Fade");
  const [novoValor, setNovoValor] = useState(70);

  // Roleta de Metas & Gamificação
  const [girandoRoleta, setGirandoRoleta] = useState(false);
  const [anguloRoleta, setAnguloRoleta] = useState(0);
  const [premioSorteado, setPremioSorteado] = useState<string | null>(null);
  const [historicoRoleta, setHistoricoRoleta] = useState([
    { id: "1", profissional: "Bruno Silveira", premio: "Bônus R$ 50 no Pix Instantâneo", data: "13/11/2026 17:30" },
    { id: "2", profissional: "Mariana Lemos", premio: "+3% de Comissão Turbinada na Semana", data: "12/11/2026 14:15" },
    { id: "3", profissional: "Carlos Mendes", premio: "Folga na Segunda-feira", data: "11/11/2026 18:00" },
  ]);

  // Recuperação de Clientes (Avec)
  const [clientesRecuperacao, setClientesRecuperacao] = useState([
    {
      id: "rec-1",
      nome: "Felipe Zanetti",
      telefone: "(65) 99611-3320",
      diasSemVisita: 28,
      freqMedia: 14,
      barbeiro: "Bruno Silveira",
      churn: "Alta",
      ltv: 1250,
      status: "pendente",
      mensagem:
        "Fala Felipe! Sentimos sua falta na Barbearia Dino. Seu corte tradicional já tem 28 dias. Agende hoje e ganhe 15% de desconto!",
    },
    {
      id: "rec-2",
      nome: "Dr. André Meirelles",
      telefone: "(65) 99844-5512",
      diasSemVisita: 35,
      freqMedia: 20,
      barbeiro: "Bruno Silveira",
      churn: "Alta",
      ltv: 2100,
      status: "pendente",
      mensagem:
        "Olá Dr. André! Bruno Silveira reservou os horários mais exclusivos de sexta-feira para você alinhar o corte e a barba com toalha quente.",
    },
    {
      id: "rec-3",
      nome: "Lucas Bortolini",
      telefone: "(65) 99902-8871",
      diasSemVisita: 22,
      freqMedia: 15,
      barbeiro: "Bruno Silveira",
      churn: "Média",
      ltv: 890,
      status: "pendente",
      mensagem:
        "Lucas, tudo bem? Chegou novo lote de Pomada Matte Dino e temos vaga amanhã às 16h para dar aquele talento!",
    },
    {
      id: "rec-4",
      nome: "Guilherme Antunes",
      telefone: "(65) 99677-1044",
      diasSemVisita: 42,
      freqMedia: 21,
      barbeiro: "Bruno Silveira",
      churn: "Crítica",
      ltv: 1680,
      status: "pendente",
      mensagem:
        "Guilherme, tudo bem? Faz 42 dias desde sua última visita. Liberamos um voucher VIP para sua barba e cabelo hoje!",
    },
  ]);

  const exibirToast = (msg: string) => {
    setMensagemToast(msg);
    setTimeout(() => setMensagemToast(null), 4000);
  };

  const selecionarMenu = (area: AreaErp, tab: string) => {
    setAreaAtiva(area);
    setSubAba(tab);
    setSearchParams({ area, tab });
  };

  useEffect(() => {
    const areaParam = searchParams.get("area") as AreaErp;
    if (areaParam && areaParam !== areaAtiva) {
      setAreaAtiva(areaParam);
    }
    const tabParam = searchParams.get("tab");
    if (tabParam) {
      setSubAba(tabParam);
    }
  }, [searchParams, areaAtiva]);

  const fecharComanda = (id: string) => {
    setComandas((atuais) => atuais.map((c) => (c.id === id ? { ...c, status: "paga" } : c)));
    exibirToast(`Comanda ${id} recebida com sucesso via Pix Bacen! Recibo emitido.`);
  };

  const criarNovaComanda = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoCliente) return;
    const nova = {
      id: `cmd-00${comandas.length + 1}`,
      numero: `CMD-00${comandas.length + 1}`,
      cliente: novoCliente,
      telefone: novoTelefone || "(65) 99999-0000",
      barbeiro: "Bruno Silveira",
      servicos: [novoServico],
      produtos: [],
      total: novoValor,
      status: "em_cadeira",
      inicio: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };
    setComandas([nova, ...comandas]);
    setModalNovaComanda(false);
    setNovoCliente("");
    setNovoTelefone("");
    exibirToast(`Comanda ${nova.numero} aberta com sucesso para ${nova.cliente}!`);
  };

  const dispararRecuperacao = (id: string, nome: string) => {
    setClientesRecuperacao((prev) => prev.map((c) => (c.id === id ? { ...c, status: "enviado" } : c)));
    exibirToast(`Mensagem personalizada de WhatsApp enviada com sucesso para ${nome}!`);
  };

  const girarRoleta = () => {
    if (girandoRoleta) return;
    setGirandoRoleta(true);
    setPremioSorteado(null);
    const voltas = 5 + Math.floor(Math.random() * 5);
    const novoAngulo = anguloRoleta + voltas * 360 + Math.floor(Math.random() * 360);
    setAnguloRoleta(novoAngulo);

    const premios = [
      "Bônus R$ 50 no Pix Instantâneo",
      "Folga na Segunda-feira",
      "Pomada Dino VIP Edição Limitada",
      "+3% de Comissão Turbinada na Semana",
      "Almoço Executivo por Conta da Casa",
      "Kit Cuidados Barba & Cabelo",
    ];

    setTimeout(() => {
      const premio = premios[Math.floor(Math.random() * premios.length)]!;
      setPremioSorteado(premio);
      setGirandoRoleta(false);
      setHistoricoRoleta([
        {
          id: String(Date.now()),
          profissional: "Bruno Silveira",
          premio,
          data: new Date().toLocaleString("pt-BR"),
        },
        ...historicoRoleta,
      ]);
      exibirToast(`Parabéns! Prêmio conquistado: ${premio}`);
    }, 3500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Toast Notification */}
      {mensagemToast && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "#0f172a",
            color: "#ffffff",
            padding: "14px 20px",
            borderRadius: "10px",
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            zIndex: 9999,
            borderLeft: "4px solid #10b981",
            fontWeight: 600,
            fontSize: "13px",
          }}
        >
          <CheckCircle2 size={18} color="#10b981" />
          <span>{mensagemToast}</span>
        </div>
      )}

      {/* Header Corporativo Multi-Módulo Kytto */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #102a45 100%)",
          borderRadius: "14px",
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(56, 189, 248, 0.15)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              padding: "4px 10px",
              borderRadius: "20px",
              fontSize: "11px",
              fontWeight: 700,
              color: "#38bdf8",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              marginBottom: "8px",
            }}
          >
            <Sparkles size={13} />
            KYTTO ERP SOBERANO · Módulo Integrado de Gestão Cross-Business
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
            Casa Nova · Barbearia Dino & ERP Multi-Módulo
          </h1>
          <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: "13px" }}>
            Gestão operacional de atendimento, comandas em cadeira, vendas de loja, controle fiscal, fornecedores e
            inteligência empresarial.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link
            to="/plataforma/cadastros-base"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              textDecoration: "none",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            <Users size={16} />
            Cadastros Base
          </Link>
          <Link
            to="/plataforma/pedidos"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "#0284c7",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              textDecoration: "none",
              fontSize: "13px",
              fontWeight: 700,
              boxShadow: "0 4px 12px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Package size={16} />
            Pedidos Unificados (/pedidos)
          </Link>
        </div>
      </div>

      {/* Grid Principal: Sidebar Fiel do Kytto ERP à esquerda + Conteúdo Operacional à direita */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "280px 1fr",
          gap: "20px",
          alignItems: "start",
        }}
      >
        {/* SIDEBAR FIEL DO ERP DINO (Conforme o print) */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          {/* CLIENTES & WHATSAPP */}
          <div style={{ borderBottom: "1px solid #f1f5f9" }}>
            <button
              type="button"
              onClick={() => setAbertoClientes(!abertoClientes)}
              style={{
                width: "100%",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontWeight: 700,
                fontSize: 13,
                color: "#475569",
                letterSpacing: "0.02em",
              }}
            >
              <span>CLIENTES & WHATSAPP</span>
              {abertoClientes ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {abertoClientes && (
              <div style={{ background: "#f8fafc", padding: "6px 0 10px" }}>
                <button
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", "whatsapp_empresa")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "whatsapp_empresa" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "whatsapp_empresa" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  WhatsApp Oficial & Cloud API
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", "whatsapp_gestao")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "whatsapp_gestao" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "whatsapp_gestao" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Fila Humana & Triagem IA
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", "recuperacao_avec")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "recuperacao_avec" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "recuperacao_avec" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Recuperação de Clientes (Avec)
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", "carteira_barbeiro")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "carteira_barbeiro" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "carteira_barbeiro" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Carteira por Profissional
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", "indicacoes_nps")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "indicacoes_nps" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "indicacoes_nps" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Avaliações & NPS (94.2)
                </button>
              </div>
            )}
          </div>

          {/* BARBEARIA */}
          <div style={{ borderBottom: "1px solid #f1f5f9" }}>
            <button
              type="button"
              onClick={() => setAbertoBarbearia(!abertoBarbearia)}
              style={{
                width: "100%",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontWeight: 700,
                fontSize: 13,
                color: "#475569",
                letterSpacing: "0.02em",
              }}
            >
              <span>BARBEARIA</span>
              {abertoBarbearia ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {abertoBarbearia && (
              <div style={{ background: "#f8fafc", padding: "6px 0 10px" }}>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "operacao_dia")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "operacao_dia" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "operacao_dia" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Operação do Dia & Comandas
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "agenda_atendimento")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "agenda_atendimento" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "agenda_atendimento" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Agenda & Agendamento
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "caixa_fechamento")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "caixa_fechamento" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "caixa_fechamento" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Caixa e Fechamento
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "equipe_profissionais")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "equipe_profissionais" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "equipe_profissionais" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Equipe & Especialistas
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "planos_vip")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "planos_vip" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "planos_vip" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Planos e Assinaturas VIP
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "saude_clube")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "saude_clube" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "saude_clube" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Saúde do Clube (MRR R$ 14.8k)
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "revenda_estoque")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "revenda_estoque" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "revenda_estoque" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Revenda e Cosméticos Dino
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "comissoes_repasses")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "comissoes_repasses" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "comissoes_repasses" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Comissões & Repasses Pix
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "metas_roleta")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "metas_roleta" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "metas_roleta" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Metas & Roleta Gamificada
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("barbearia_servicos", "receita_ia")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "receita_ia" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "receita_ia" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Receita da IA (Noturna)
                </button>
              </div>
            )}
          </div>

          {/* LOJA ONLINE */}
          <div style={{ borderBottom: "1px solid #f1f5f9" }}>
            <button
              type="button"
              onClick={() => setAbertoLoja(!abertoLoja)}
              style={{
                width: "100%",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontWeight: 700,
                fontSize: 13,
                color: "#475569",
                letterSpacing: "0.02em",
              }}
            >
              <span>LOJA ONLINE</span>
              {abertoLoja ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {abertoLoja && (
              <div style={{ background: "#f8fafc", padding: "6px 0 10px" }}>
                <button
                  type="button"
                  onClick={() => selecionarMenu("loja_online", "visao_loja")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "visao_loja" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "visao_loja" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Visão Geral da Loja
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("loja_online", "produtos_loja")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "produtos_loja" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "produtos_loja" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Produtos e Estoque Virtual
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("loja_online", "pedidos_loja")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "pedidos_loja" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "pedidos_loja" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Pedidos e Entregas Motoboy
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("loja_online", "promocoes_cupons")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "promocoes_cupons" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "promocoes_cupons" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Cupons & Promoções
                </button>
              </div>
            )}
          </div>

          {/* COMPRAS E ESTOQUE */}
          <div style={{ borderBottom: "1px solid #f1f5f9" }}>
            <button
              type="button"
              onClick={() => setAbertoCompras(!abertoCompras)}
              style={{
                width: "100%",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontWeight: 700,
                fontSize: 13,
                color: "#475569",
                letterSpacing: "0.02em",
              }}
            >
              <span>COMPRAS E ESTOQUE</span>
              {abertoCompras ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {abertoCompras && (
              <div style={{ background: "#f8fafc", padding: "6px 0 10px" }}>
                <button
                  type="button"
                  onClick={() => selecionarMenu("compras_estoque", "estoque")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "estoque" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "estoque" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Almoxarifado & Estoque Físico
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("compras_estoque", "compras_fornecedores")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "compras_fornecedores" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "compras_fornecedores" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Compras & Fornecedores MT
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("compras_estoque", "fichas_tecnicas")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "fichas_tecnicas" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "fichas_tecnicas" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Fichas Técnicas de Insumos
                </button>
              </div>
            )}
          </div>

          {/* FISCAL */}
          <div style={{ borderBottom: "1px solid #f1f5f9" }}>
            <button
              type="button"
              onClick={() => setAbertoFiscal(!abertoFiscal)}
              style={{
                width: "100%",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontWeight: 700,
                fontSize: 13,
                color: "#475569",
                letterSpacing: "0.02em",
              }}
            >
              <span>FISCAL</span>
              {abertoFiscal ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {abertoFiscal && (
              <div style={{ background: "#f8fafc", padding: "6px 0 10px" }}>
                <button
                  type="button"
                  onClick={() => selecionarMenu("fiscal", "nfe")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "nfe" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "nfe" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Notas Fiscais (NFS-e / NF-e 55)
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("fiscal", "matriz_mt")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "matriz_mt" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "matriz_mt" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Matriz Tributária SEFAZ-MT
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("fiscal", "sped_k")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "sped_k" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "sped_k" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  SPED Fiscal Bloco K
                </button>
              </div>
            )}
          </div>

          {/* GESTÃO */}
          <div style={{ borderBottom: "1px solid #f1f5f9" }}>
            <button
              type="button"
              onClick={() => setAbertoGestao(!abertoGestao)}
              style={{
                width: "100%",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontWeight: 700,
                fontSize: 13,
                color: "#475569",
                letterSpacing: "0.02em",
              }}
            >
              <span>GESTÃO</span>
              {abertoGestao ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {abertoGestao && (
              <div style={{ background: "#f8fafc", padding: "6px 0 10px" }}>
                <button
                  type="button"
                  onClick={() => selecionarMenu("gestao", "dre")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "dre" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "dre" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  DRE Contábil & EBITDA
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("gestao", "fluxo_caixa")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "fluxo_caixa" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "fluxo_caixa" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Financeiro & Conciliação PIX
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("gestao", "desempenho_equipe")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "desempenho_equipe" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "desempenho_equipe" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Desempenho da Equipe
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("gestao", "contas_pagar_receber")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "contas_pagar_receber" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "contas_pagar_receber" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Contas a Pagar & Receber
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("gestao", "tesouraria_cofre")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "tesouraria_cofre" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "tesouraria_cofre" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Tesouraria & Cofre SHA-256
                </button>
              </div>
            )}
          </div>

          {/* ADMINISTRAÇÃO DA PLATAFORMA */}
          <div style={{ padding: "14px 18px", borderBottom: "1px solid #f1f5f9" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 10,
              }}
            >
              ADMINISTRAÇÃO DA PLATAFORMA
            </div>

            <button
              type="button"
              onClick={() => selecionarMenu("admin_plataforma", "empresas")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "empresas" ? 700 : 500,
                color: subAba === "empresas" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <Building2 size={16} color="#64748b" />
              <span>Empresas e Módulos</span>
            </button>

            <button
              type="button"
              onClick={() => selecionarMenu("admin_plataforma", "governanca")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "governanca" ? 700 : 500,
                color: subAba === "governanca" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <Zap size={16} color="#eab308" />
              <span>Governança de Negócios</span>
            </button>

            <button
              type="button"
              onClick={() => selecionarMenu("admin_plataforma", "conciliacao")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "conciliacao" ? 700 : 500,
                color: subAba === "conciliacao" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <Scale size={16} color="#64748b" />
              <span>Conciliação financeira</span>
            </button>

            <button
              type="button"
              onClick={() => selecionarMenu("admin_plataforma", "licenciamento")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "licenciamento" ? 700 : 500,
                color: subAba === "licenciamento" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <ShieldCheck size={16} color="#ef4444" />
              <span>Licenciamento & Instâncias</span>
            </button>

            <button
              type="button"
              onClick={() => selecionarMenu("admin_plataforma", "advisor")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "advisor" ? 700 : 500,
                color: subAba === "advisor" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <Sparkles size={16} color="#8b5cf6" />
              <span>Kytto Advisor (Copilot IA)</span>
            </button>
          </div>

          {/* BACKOFFICE DA PLATAFORMA */}
          <div style={{ padding: "14px 18px", borderBottom: "1px solid #f1f5f9" }}>
            <button
              type="button"
              onClick={() => selecionarMenu("backoffice", "instancias")}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                padding: 0,
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                  BACKOFFICE DA PLATAFORMA
                </div>
                <div style={{ fontSize: 11, color: "#10b981", fontWeight: 600, marginTop: 2 }}>
                  53 no ar · 3 em homologação · 0 em implantação
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </button>
          </div>

          {/* DINO PÚBLICO */}
          <div style={{ padding: "14px 18px" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 10,
              }}
            >
              DINO PÚBLICO
            </div>

            <button
              type="button"
              onClick={() => selecionarMenu("servicos_publicos", "pub_loja")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "pub_loja" ? 700 : 500,
                color: subAba === "pub_loja" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <ExternalLink size={15} color="#64748b" />
              <span>Abrir loja Dino</span>
            </button>

            <button
              type="button"
              onClick={() => selecionarMenu("servicos_publicos", "pub_sorteios")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "pub_sorteios" ? 700 : 500,
                color: subAba === "pub_sorteios" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <Gift size={15} color="#ef4444" />
              <span>Consultar Sorteios</span>
            </button>

            <button
              type="button"
              onClick={() => selecionarMenu("servicos_publicos", "pub_agendamento")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                fontWeight: subAba === "pub_agendamento" ? 700 : 500,
                color: subAba === "pub_agendamento" ? "#0284c7" : "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <Calendar size={15} color="#64748b" />
              <span>Agendamento público</span>
            </button>
          </div>
        </div>

        {/* ÁREA DE CONTEÚDO OPERACIONAL (Renderização Dinâmica Ultra-Completa) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* ========================================================================= */}
          {/* 1. BARBEARIA: OPERAÇÃO DO DIA & COMANDAS */}
          {/* ========================================================================= */}
          {areaAtiva === "barbearia_servicos" && subAba === "operacao_dia" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 20,
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                    Operação do Dia & Atendimento Barbearia Dino
                  </h2>
                  <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                    Controle de comandas ativas, serviços executados pelos especialistas, revenda de cosméticos e caixa
                    rápido.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalNovaComanda(true)}
                  style={{
                    background: "#091e3a",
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
                  Abrir Comanda
                </button>
              </div>

              {/* Grid de Comandas */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
                {comandas.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                      padding: "16px",
                      background: c.status === "paga" ? "#f8fafc" : "#ffffff",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 10,
                      }}
                    >
                      <span style={{ fontWeight: 800, fontSize: 14, color: "#0f172a" }}>{c.numero}</span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 12,
                          background:
                            c.status === "em_cadeira" ? "#fef3c7" : c.status === "paga" ? "#dcfce7" : "#e0f2fe",
                          color: c.status === "em_cadeira" ? "#b45309" : c.status === "paga" ? "#15803d" : "#0369a1",
                        }}
                      >
                        {c.status === "em_cadeira" ? "✂ Em Cadeira" : c.status === "paga" ? "✓ Liquidada" : "Aberta"}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b", marginBottom: 2 }}>{c.cliente}</div>
                    <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
                      Especialista: <strong>{c.barbeiro}</strong> · Início: {c.inicio}
                    </div>

                    <div
                      style={{
                        background: "#f1f5f9",
                        borderRadius: 6,
                        padding: "8px 12px",
                        fontSize: 12,
                        color: "#334155",
                        marginBottom: 14,
                      }}
                    >
                      <div style={{ fontWeight: 700, marginBottom: 4, color: "#0f172a" }}>Procedimentos e Consumo:</div>
                      {c.servicos.map((s) => (
                        <div key={s}>• {s}</div>
                      ))}
                      {c.produtos.map((p) => (
                        <div key={p} style={{ color: "#0284c7" }}>
                          • {p}
                        </div>
                      ))}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>{reais(c.total)}</div>
                      {c.status !== "paga" ? (
                        <button
                          type="button"
                          onClick={() => fecharComanda(c.id)}
                          style={{
                            background: "#16a34a",
                            color: "#fff",
                            padding: "8px 16px",
                            borderRadius: 8,
                            border: "none",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Receber & Fechar
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#16a34a" }}>Pago via Pix</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 2. BARBEARIA: METAS & ROLETA GAMIFICADA (Interativa!) */}
          {/* ========================================================================= */}
          {areaAtiva === "barbearia_servicos" && subAba === "metas_roleta" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div style={{ marginBottom: 20 }}>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                  Metas & Roleta Gamificada Dino · Premiação da Equipe
                </h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                  Mecanismo de incentivo onde especialistas que batem a meta diária de atendimentos ou revenda giram a
                  roleta e ganham bonificações reais.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "center" }}>
                {/* Roleta Visual em SVG */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "20px" }}>
                  <div style={{ position: "relative", width: 280, height: 280 }}>
                    {/* Ponteiro */}
                    <div
                      style={{
                        position: "absolute",
                        top: -10,
                        left: "50%",
                        transform: "translateX(-50%)",
                        width: 0,
                        height: 0,
                        borderLeft: "12px solid transparent",
                        borderRight: "12px solid transparent",
                        borderTop: "24px solid #ef4444",
                        zIndex: 10,
                      }}
                    />

                    {/* Disco da Roleta com Rotação */}
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        borderRadius: "50%",
                        border: "8px solid #091e3a",
                        boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                        background:
                          "conic-gradient(#3b82f6 0deg 60deg, #10b981 60deg 120deg, #f59e0b 120deg 180deg, #8b5cf6 180deg 240deg, #ec4899 240deg 300deg, #06b6d4 300deg 360deg)",
                        transform: `rotate(${anguloRoleta}deg)`,
                        transition: girandoRoleta ? "transform 3.5s cubic-bezier(0.15, 0.9, 0.2, 1)" : "none",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <div
                        style={{
                          width: 80,
                          height: 80,
                          background: "#ffffff",
                          borderRadius: "50%",
                          border: "4px solid #091e3a",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: 14,
                          color: "#091e3a",
                        }}
                      >
                        DINO VIP
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={girarRoleta}
                    disabled={girandoRoleta}
                    style={{
                      marginTop: 24,
                      background: girandoRoleta ? "#94a3b8" : "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                      color: "#ffffff",
                      border: "none",
                      padding: "12px 28px",
                      borderRadius: 10,
                      fontWeight: 800,
                      fontSize: 15,
                      cursor: girandoRoleta ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      boxShadow: "0 4px 14px rgba(16, 185, 129, 0.4)",
                    }}
                  >
                    <RotateCw size={18} className={girandoRoleta ? "animate-spin" : ""} />
                    {girandoRoleta ? "Girando Roleta..." : "Girar Roleta de Recompensas"}
                  </button>

                  {premioSorteado && (
                    <div
                      style={{
                        marginTop: 16,
                        padding: "12px 20px",
                        background: "#ecfdf5",
                        border: "1px solid #a7f3d0",
                        borderRadius: 8,
                        textAlign: "center",
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#065f46" }}>
                        PARABÉNS! PRÊMIO CONQUISTADO:
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#047857", marginTop: 4 }}>
                        🎉 {premioSorteado}
                      </div>
                    </div>
                  )}
                </div>

                {/* Histórico de Premiações */}
                <div style={{ background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0", padding: "16px" }}>
                  <h3 style={{ fontSize: 14, fontWeight: 800, margin: "0 0 12px", color: "#0f172a" }}>
                    Histórico de Premiações Resgatadas
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {historicoRoleta.map((h) => (
                      <div
                        key={h.id}
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: 8,
                          padding: "10px 14px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "#1e293b" }}>{h.premio}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>Especialista: {h.profissional}</div>
                        </div>
                        <div style={{ fontSize: 11, color: "#94a3b8", textAlign: "right" }}>{h.data}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 3. CLIENTES & WHATSAPP: RECUPERAÇÃO DE CLIENTES (AVEC) */}
          {/* ========================================================================= */}
          {(areaAtiva === "clientes_whatsapp" || subAba === "recuperacao_avec") && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div style={{ marginBottom: 20 }}>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                  Recuperação Inteligente de Clientes (Método Avec)
                </h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                  Identificação preditiva de clientes ausentes há mais de 20 dias, com cálculo de probabilidade de churn
                  e disparo de mensagens persuasivas via WhatsApp.
                </p>
              </div>

              <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "12px 16px" }}>Cliente & Contato</th>
                      <th style={{ padding: "12px 16px" }}>Dias sem Visita</th>
                      <th style={{ padding: "12px 16px" }}>Frequência Média</th>
                      <th style={{ padding: "12px 16px" }}>Especialista</th>
                      <th style={{ padding: "12px 16px" }}>Risco de Churn</th>
                      <th style={{ padding: "12px 16px" }}>Mensagem de Reengajamento (IA)</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientesRecuperacao.map((c) => (
                      <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>{c.nome}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>{c.telefone}</div>
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 700, color: "#b91c1c" }}>
                          {c.diasSemVisita} dias
                        </td>
                        <td style={{ padding: "12px 16px", color: "#475569" }}>a cada {c.freqMedia} dias</td>
                        <td style={{ padding: "12px 16px", color: "#475569" }}>{c.barbeiro}</td>
                        <td style={{ padding: "12px 16px" }}>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 12,
                              fontSize: 11,
                              fontWeight: 700,
                              background: c.churn === "Alta" || c.churn === "Crítica" ? "#fee2e2" : "#fef3c7",
                              color: c.churn === "Alta" || c.churn === "Crítica" ? "#991b1b" : "#92400e",
                            }}
                          >
                            {c.churn}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: "#334155", maxWidth: 280 }}>
                          {c.mensagem}
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "right" }}>
                          {c.status === "enviado" ? (
                            <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>✓ Enviado</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => dispararRecuperacao(c.id, c.nome)}
                              style={{
                                background: "#22c55e",
                                color: "#ffffff",
                                border: "none",
                                padding: "6px 12px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              <Send size={13} />
                              Enviar WhatsApp
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 4. BARBEARIA: COMISSÕES & REPASSES PIX */}
          {/* ========================================================================= */}
          {areaAtiva === "barbearia_servicos" && subAba === "comissoes_repasses" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div style={{ marginBottom: 20 }}>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                  Comissões & Repasses de Especialistas · Split Automático
                </h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                  Cálculo automático de repasses com dedução do custo de insumos da ficha técnica e taxa de maquininha
                  (2.1%).
                </p>
              </div>

              <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "12px 16px" }}>Especialista & Chave Pix</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Atendimentos</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Faturamento Bruto</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Deduções (Insumos/Taxas)</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Base Líquida</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Comissão (50%)</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>Bruno Silveira Santos</div>
                        <div style={{ fontSize: 11, color: "#0284c7" }}>PIX: bruno.dino@casanova.kytto.com.br</div>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700 }}>42 cortes/barbas</td>
                      <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700 }}>R$ 4.250,00</td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#b91c1c" }}>- R$ 380,00</td>
                      <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700 }}>R$ 3.870,00</td>
                      <td
                        style={{
                          padding: "12px 16px",
                          textAlign: "right",
                          fontWeight: 800,
                          color: "#16a34a",
                          fontSize: 14,
                        }}
                      >
                        R$ 1.935,00
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() =>
                            exibirToast("Repasse de R$ 1.935,00 pago com sucesso via Pix para Bruno Silveira!")
                          }
                          style={{
                            background: "#0284c7",
                            color: "#ffffff",
                            border: "none",
                            padding: "6px 12px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Pagar via Pix
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 5. GESTÃO: DRE CONTÁBIL & EBITDA */}
          {/* ========================================================================= */}
          {(areaAtiva === "gestao" || subAba === "dre") && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div style={{ marginBottom: 16 }}>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                  Demonstrativo de Resultado do Exercício (DRE Consolidado)
                </h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                  Demonstrativo contábil e financeiro integrado de todas as empresas do grupo em Tangará da Serra / MT.
                </p>
              </div>

              <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "12px 16px" }}>Linha do DRE Gerencial</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>Valor Realizado (R$)</th>
                      <th style={{ padding: "12px 16px", textAlign: "right" }}>% da Receita</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ background: "#f0fdf4", borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "14px 16px", fontWeight: 800, color: "#166534" }}>
                        (+) RECEITA OPERACIONAL BRUTA
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 800, color: "#166534" }}>
                        R$ 1.144.885,50
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 700, color: "#166534" }}>
                        100.0%
                      </td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px", color: "#b91c1c" }}>
                        (-) Custos Diretos de Obras & Materiais
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#b91c1c", fontWeight: 600 }}>
                        - R$ 420.800,00
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>36.7%</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px", color: "#b91c1c" }}>
                        (-) Comissões CRECI & Repasses de Equipe
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#b91c1c", fontWeight: 600 }}>
                        - R$ 185.000,00
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>16.1%</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px", color: "#b91c1c" }}>(-) Despesas Administrativas & TI</td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#b91c1c", fontWeight: 600 }}>
                        - R$ 84.500,00
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>7.4%</td>
                    </tr>
                    <tr style={{ background: "#f8fafc", fontWeight: 800 }}>
                      <td style={{ padding: "14px 16px", color: "#0f172a", fontSize: 14 }}>
                        (=) EBITDA / LUCRO OPERACIONAL
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", color: "#15803d", fontSize: 16 }}>
                        R$ 454.585,50
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", color: "#15803d", fontSize: 14 }}>
                        39.7%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 6. ADMINISTRAÇÃO DA PLATAFORMA & GOVERNANÇA */}
          {/* ========================================================================= */}
          {areaAtiva === "admin_plataforma" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                Administração da Plataforma Kytto & Governança
              </h2>
              <p style={{ margin: "0 0 20px", color: "#64748b", fontSize: 13 }}>
                Governança corporativa, conciliação contábil intercompany e licenciamento das empresas ativas.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <Building2 size={20} color="#0284c7" />
                    <span style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>Empresas & Unidades (5)</span>
                  </div>
                  <p style={{ fontSize: 13, color: "#475569", margin: "0 0 12px" }}>
                    Isolamento seguro de dados no PostgreSQL e RLS por tenant.
                  </p>
                  <Link
                    to="/plataforma/cadastros-base"
                    style={{ fontSize: 12, color: "#0284c7", fontWeight: 700, textDecoration: "none" }}
                  >
                    Gerenciar em Cadastros Base →
                  </Link>
                </div>

                <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <ShieldCheck size={20} color="#16a34a" />
                    <span style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>Licenciamento Kytto</span>
                  </div>
                  <p style={{ fontSize: 13, color: "#475569", margin: "0 0 12px" }}>
                    53 instâncias no ar · 3 em homologação · 0 em implantação.
                  </p>
                  <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>
                    ✓ Certificado de Conformidade Vigente
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 7. DINO PÚBLICO & DEMONSTRAÇÃO */}
          {/* ========================================================================= */}
          {areaAtiva === "servicos_publicos" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                Canais Públicos da Barbearia Dino
              </h2>
              <p style={{ margin: "0 0 20px", color: "#64748b", fontSize: 13 }}>
                Acessos públicos para clientes consultarem sorteios, agendarem horários e comprarem produtos.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "16px" }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4, color: "#0f172a" }}>
                    Loja Online Dino
                  </div>
                  <p style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
                    Catálogo de cosméticos masculinos e produtos de cuidados para cabelo e barba.
                  </p>
                  <button
                    type="button"
                    onClick={() => exibirToast("Loja pública Dino aberta no endereço https://kytto.com.br/loja-dino")}
                    style={{
                      background: "#091e3a",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 14px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Visualizar Loja
                  </button>
                </div>

                <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "16px" }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4, color: "#0f172a" }}>
                    Consultar Sorteios
                  </div>
                  <p style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
                    Consulta de bilhetes e números da sorte para campanhas promocionais ativas.
                  </p>
                  <button
                    type="button"
                    onClick={() => exibirToast("Módulo de sorteios ativo com 1.240 cupons cadastrados.")}
                    style={{
                      background: "#091e3a",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 14px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Consultar Cupons
                  </button>
                </div>

                <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "16px" }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4, color: "#0f172a" }}>
                    Agendamento Público
                  </div>
                  <p style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
                    Agendador self-service para clientes escolherem profissional e horário sem atendente.
                  </p>
                  <button
                    type="button"
                    onClick={() => exibirToast("Agendamento público operacional e sincronizado com o Google Agenda.")}
                    style={{
                      background: "#091e3a",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 14px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Ver Agendador
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Nova Comanda */}
      {modalNovaComanda && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 99999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 480,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ fontSize: 18, fontWeight: 800, margin: "0 0 16px", color: "#0f172a" }}>
              Abrir Nova Comanda de Atendimento
            </h3>
            <form onSubmit={criarNovaComanda} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Nome do Cliente
                </label>
                <input
                  type="text"
                  required
                  value={novoCliente}
                  onChange={(e) => setNovoCliente(e.target.value)}
                  placeholder="Ex.: Lucas Andrade"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={novoTelefone}
                  onChange={(e) => setNovoTelefone(e.target.value)}
                  placeholder="(65) 99999-0000"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Serviço Inicial
                </label>
                <select
                  value={novoServico}
                  onChange={(e) => {
                    setNovoServico(e.target.value);
                    if (e.target.value.includes("Fade")) setNovoValor(70);
                    else if (e.target.value.includes("Barba")) setNovoValor(55);
                    else if (e.target.value.includes("Combo")) setNovoValor(110);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                >
                  <option value="Corte Masculino Premium Fade">Corte Masculino Premium Fade - R$ 70</option>
                  <option value="Barba Navalhada com Toalha Quente">Barba Navalhada com Toalha Quente - R$ 55</option>
                  <option value="Combo Dino VIP (Cabelo + Barba)">Combo Dino VIP (Cabelo + Barba) - R$ 110</option>
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaComanda(false)}
                  style={{
                    background: "none",
                    border: "1px solid #cbd5e1",
                    padding: "8px 16px",
                    borderRadius: 6,
                    fontSize: 13,
                    cursor: "pointer",
                    color: "#475569",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 16px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Confirmar Abertura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
