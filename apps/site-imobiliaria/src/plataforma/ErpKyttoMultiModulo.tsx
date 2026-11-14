import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Gift,
  Package,
  Plus,
  Scale,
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

  // Estados de expansão dos menus do Sidebar Kytto ERP
  const [abertoClientes, setAbertoClientes] = useState(false);
  const [abertoBarbearia, setAbertoBarbearia] = useState(true);
  const [abertoLoja, setAbertoLoja] = useState(false);
  const [abertoCompras, setAbertoCompras] = useState(false);
  const [abertoFiscal, setAbertoFiscal] = useState(false);
  const [abertoGestao, setAbertoGestao] = useState(false);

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

  const dispararToast = (msg: string) => {
    setMensagemToast(msg);
    setTimeout(() => setMensagemToast(null), 3500);
  };

  // Comandas Simuladas para a Barbearia Dino (Agro-Open)
  const [comandas, setComandas] = useState([
    {
      id: "cmd-101",
      numero: "01",
      cliente: "Eduardo Queiroz",
      profissional: "Bruno Silveira",
      servicos: ["Corte Masculino Premium Fade", "Barboterapia com Toalha Quente"],
      produtos: ["Pomada Matte Efeito Seco Dino"],
      total: 135,
      status: "em_atendimento",
      horario: "10:30",
    },
    {
      id: "cmd-102",
      numero: "02",
      cliente: "Carlos Alberto Silveira",
      profissional: "Bruno Silveira",
      servicos: ["Barba Navalhada Tradicional"],
      produtos: [],
      total: 55,
      status: "aberta",
      horario: "11:15",
    },
    {
      id: "cmd-103",
      numero: "03",
      cliente: "Dr. Marcelo Fagundes (Plano VIP)",
      profissional: "Bruno Silveira",
      servicos: ["Corte Social Tesoura", "Sobrancelha"],
      produtos: ["Shampoo Fortalecedor Café"],
      total: 80,
      status: "paga",
      horario: "09:00",
    },
  ]);

  const fecharComanda = (id: string) => {
    setComandas((ant) => ant.map((c) => (c.id === id ? { ...c, status: "paga" } : c)));
    dispararToast("Comanda liquidada com sucesso no Caixa Diário!");
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", padding: "16px 20px" }}>
      {mensagemToast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            zIndex: 9999,
            background: "#ecfdf5",
            border: "1px solid #10b981",
            color: "#065f46",
            padding: "12px 18px",
            borderRadius: 10,
            boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          <CheckCircle2 size={18} color="#10b981" /> {mensagemToast}
        </div>
      )}

      {/* Header Corporativo ERP */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
          color: "#fff",
          padding: "20px 24px",
          borderRadius: 16,
          marginBottom: 20,
          boxShadow: "0 8px 20px -4px rgba(0,0,0,0.2)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                background: "#0284c7",
                color: "#fff",
                padding: "2px 8px",
                borderRadius: 4,
              }}
            >
              KYTTO ERP SOBERANO
            </span>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>· Módulo Integrado de Gestão Cross-Business</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: "#ffffff" }}>
            Casa Nova · Barbearia Dino & ERP Multi-Módulo
          </h1>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            to="/plataforma/cadastros-base"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#334155",
              color: "#f8fafc",
              padding: "8px 14px",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            <Users size={14} /> Cadastros Base
          </Link>
          <Link
            to="/plataforma/pedidos"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#0284c7",
              color: "#fff",
              padding: "8px 14px",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            <Package size={14} /> Pedidos Unificados (/pedidos)
          </Link>
        </div>
      </div>

      {/* Grid Principal: Sidebar Estilo Print à Esquerda + Conteúdo à Direita */}
      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20, alignItems: "start" }}>
        {/* SIDEBAR DO ERP */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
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
                  onClick={() => selecionarMenu("clientes_whatsapp", "clientes_360")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "clientes_360" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "clientes_360" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Clientes 360 & Carteira
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", "crm_campanhas")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "crm_campanhas" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "crm_campanhas" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  CRM e Campanhas
                </button>
                <button
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", "retorno_previsto")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "retorno_previsto" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "retorno_previsto" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Retorno Previsto
                </button>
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
                  WhatsApp & Automações IA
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
                  Comissões & Repasses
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
                  onClick={() => selecionarMenu("loja_online", "produtos")}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px 18px 8px 28px",
                    fontSize: 13,
                    color: subAba === "produtos" ? "#0284c7" : "#475569",
                    fontWeight: subAba === "produtos" ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  Catálogo de Produtos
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
                  Pedidos da Loja Online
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
                  Estoque Multi-Almoxarifado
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
                  Compras e Fornecedores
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
                  Notas Fiscais (NF-e/NFC-e)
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
                  Matriz Tributária MT & DIFAL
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
                  DRE & EBITDA Operacional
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
              onClick={() => selecionarMenu("backoffice", "status")}
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                padding: 0,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                BACKOFFICE DA PLATAFORMA
              </span>
              <ChevronRight size={14} color="#64748b" />
            </button>
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
              53 no ar · 3 em homologação · 0 em implantação
            </div>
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
              onClick={() => dispararToast("Abrindo Loja Pública Dino em nova guia...")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                color: "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <ExternalLink size={16} color="#64748b" />
              <span>Abrir loja Dino</span>
            </button>
            <button
              type="button"
              onClick={() => dispararToast("Módulo de Sorteios & Fidelidade")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                color: "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <Gift size={16} color="#f59e0b" />
              <span>Consultar Sorteios</span>
            </button>
            <button
              type="button"
              onClick={() => dispararToast("Agendamento Público Online Aberto")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 0",
                fontSize: 13,
                color: "#334155",
                background: "none",
                border: "none",
                cursor: "pointer",
                width: "100%",
                textAlign: "left",
              }}
            >
              <CalendarDays size={16} color="#64748b" />
              <span>Agendamento público</span>
            </button>
          </div>
        </div>

        {/* PAINEL DE CONTEÚDO PRINCIPAL */}
        <div>
          {/* OPERAÇÃO DO DIA & COMANDAS */}
          {(areaAtiva === "barbearia_servicos" || subAba === "operacao_dia") && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                    Operação do Dia & Atendimento Barbearia Dino
                  </h2>
                  <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                    Controle de comandas, serviços executados pelos especialistas, revenda de cosméticos e caixa rápido.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dispararToast("Nova comanda gerada com sucesso!")}
                  style={{
                    background: "#0f172a",
                    color: "#fff",
                    padding: "10px 16px",
                    borderRadius: 8,
                    fontWeight: 700,
                    fontSize: 13,
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Plus size={16} /> Abrir Comanda
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
                {comandas.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      background: "#f8fafc",
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 8,
                        }}
                      >
                        <span style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>Comanda #{c.numero}</span>
                        <span
                          style={{
                            padding: "3px 10px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            background:
                              c.status === "paga" ? "#ecfdf5" : c.status === "em_atendimento" ? "#fef3c7" : "#e0f2fe",
                            color:
                              c.status === "paga" ? "#15803d" : c.status === "em_atendimento" ? "#b45309" : "#0369a1",
                          }}
                        >
                          {c.status === "paga"
                            ? "✓ Liquidada"
                            : c.status === "em_atendimento"
                              ? "✂ Em Cadeira"
                              : "Aberta"}
                        </span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                        {c.cliente}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
                        Especialista: <strong>{c.profissional}</strong> · Início: {c.horario}
                      </div>
                      <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10, marginBottom: 14 }}>
                        <span style={{ fontSize: 11, color: "#475569", fontWeight: 700, textTransform: "uppercase" }}>
                          Procedimentos e Consumo:
                        </span>
                        <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13, color: "#334155" }}>
                          {c.servicos.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                          {c.produtos.map((p) => (
                            <li key={p} style={{ color: "#0284c7", fontWeight: 600 }}>
                              {p} (Produto)
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderTop: "1px solid #e2e8f0",
                        paddingTop: 12,
                      }}
                    >
                      <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>{reais(c.total)}</div>
                      {c.status !== "paga" && (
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
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DRE & GESTÃO FINANCEIRA */}
          {(areaAtiva === "gestao" || subAba === "dre") && areaAtiva !== "barbearia_servicos" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                Demonstrativo de Resultado do Exercício (DRE Consolidado)
              </h2>
              <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>
                Demonstrativo contábil e financeiro integrado de todas as empresas do grupo em Tangará da Serra / MT.
              </p>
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

          {/* ADMINISTRAÇÃO DA PLATAFORMA */}
          {areaAtiva === "admin_plataforma" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                Administração da Plataforma Kytto
              </h2>
              <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>
                Governança, conciliação e licenciamento das empresas do ecossistema Casa Nova.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <Building2 size={18} color="#0284c7" />
                    <span style={{ fontWeight: 700, color: "#1e293b" }}>Empresas e Módulos</span>
                  </div>
                  <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 12px" }}>
                    5 empresas ativas com isolamento multitenant no Postgres.
                  </p>
                  <Link to="/plataforma/cadastros-base" style={{ fontSize: 12, fontWeight: 700, color: "#0284c7" }}>
                    Acessar Cadastros Base →
                  </Link>
                </div>
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <Sparkles size={18} color="#f59e0b" />
                    <span style={{ fontWeight: 700, color: "#1e293b" }}>Kytto Advisor (Copilot IA)</span>
                  </div>
                  <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 12px" }}>
                    Copilot corporativo ativo auxiliando compras, auditoria e precificação.
                  </p>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#15803d" }}>✓ Operacional</span>
                </div>
              </div>
            </div>
          )}

          {/* BACKOFFICE */}
          {areaAtiva === "backoffice" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                Backoffice da Plataforma
              </h2>
              <div
                style={{
                  display: "inline-block",
                  background: "#f1f5f9",
                  padding: "4px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#334155",
                  margin: "8px 0 16px",
                }}
              >
                53 no ar · 3 em homologação · 0 em implantação
              </div>
              <p style={{ color: "#64748b", fontSize: 13 }}>
                Instâncias em execução no GCP Cloud Run com fuso horário Tangará da Serra (UTC-4) e banco PostgreSQL com
                Transactional Outbox.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
