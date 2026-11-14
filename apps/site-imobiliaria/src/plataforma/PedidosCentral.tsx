import {
  Building2,
  CheckCircle2,
  Eye,
  FileCheck,
  Glasses,
  HardHat,
  MessageCircle,
  Package,
  Plus,
  Scissors,
  Search,
  ShoppingBag,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";

export interface PedidoItem {
  id: string;
  codigo: string;
  negocio: "imobiliaria" | "construtora" | "otica" | "barbearia" | "loja";
  tipo: string;
  titulo: string;
  solicitante: string;
  clienteOuFornecedor: string;
  telefoneContato?: string;
  valorTotal: number;
  status: "novo" | "em_atendimento" | "aprovado" | "entregue_obra" | "concluido" | "cancelado";
  nfeChave?: string;
  dataCriacao: string;
  previsaoEntrega?: string;
  itensResumo: string;
}

const PEDIDOS_PADRAO: PedidoItem[] = [
  {
    id: "ped-101",
    codigo: "PED-IMOB-2026-041",
    negocio: "imobiliaria",
    tipo: "Proposta de Compra",
    titulo: "Proposta à Vista Casa Jardim Europa CA2235",
    solicitante: "Mariana Lemos (Corretora)",
    clienteOuFornecedor: "Dra. Helena Barreto (Compradora)",
    telefoneContato: "(65) 99912-3400",
    valorTotal: 620000,
    status: "concluido",
    dataCriacao: "2026-11-12T14:30:00",
    previsaoEntrega: "2026-11-20",
    itensResumo: "Aquisição à vista de imóvel com escritura pública e cláusula resolutiva.",
  },
  {
    id: "ped-102",
    codigo: "PED-CONST-2026-102",
    negocio: "construtora",
    tipo: "Ordem de Compra Suprimentos",
    titulo: "100x Cimento Votoran CP II 50kg (Tarumã)",
    solicitante: "Eng. Ricardo Silveira",
    clienteOuFornecedor: "Votorantim Cimentos S/A",
    telefoneContato: "(65) 3326-1000",
    valorTotal: 4100,
    status: "concluido",
    nfeChave: "51261101637895004288550010000412891982736182",
    dataCriacao: "2026-11-13T09:15:00",
    previsaoEntrega: "2026-11-14",
    itensResumo: "100 sacos de cimento CP II E-32 com entrega no canteiro e frete zero.",
  },
  {
    id: "ped-103",
    codigo: "PED-CONST-2026-104",
    negocio: "construtora",
    tipo: "Medição de Empreitada",
    titulo: "Medição #04 Estrutura e Ferragem Gerdau 50m³",
    solicitante: "Mestre Arnaldo Fontes",
    clienteOuFornecedor: "Empreiteira Fontes & Filhos",
    telefoneContato: "(65) 99602-4411",
    valorTotal: 14850,
    status: "concluido",
    dataCriacao: "2026-11-13T16:00:00",
    previsaoEntrega: "2026-11-15",
    itensResumo: "Armação e concretagem de vigas e pilares do Jardim São Paulo.",
  },
  {
    id: "ped-104",
    codigo: "PED-OTICA-2026-089",
    negocio: "otica",
    tipo: "Pedido Laboratorial",
    titulo: "Lote Especial Lentes Zeiss Multifocais Digitais",
    solicitante: "Dra. Amanda Peixoto",
    clienteOuFornecedor: "Carl Zeiss Vision Brasil",
    telefoneContato: "(11) 3512-1000",
    valorTotal: 6890,
    status: "concluido",
    nfeChave: "35261133155842000490550020000889211092837192",
    dataCriacao: "2026-11-13T11:40:00",
    previsaoEntrega: "2026-11-18",
    itensResumo: "8 pares de lentes Zeiss DriveSafe e Progressive SmartLife sob medida.",
  },
  {
    id: "ped-105",
    codigo: "PED-BARB-2026-015",
    negocio: "barbearia",
    tipo: "Ordem de Serviços e Comanda",
    titulo: "Pacote VIP Barba Terapia & Corte Navalhado",
    solicitante: "Bruno Silveira",
    clienteOuFornecedor: "Fernando Albuquerque (Cliente VIP)",
    telefoneContato: "(65) 99933-2211",
    valorTotal: 185,
    status: "concluido",
    dataCriacao: "2026-11-14T09:30:00",
    previsaoEntrega: "2026-11-14",
    itensResumo: "Corte fade, alinhamento térmico de barba e pomada modeladora Dino.",
  },
  {
    id: "ped-106",
    codigo: "PED-IMOB-2026-042",
    negocio: "imobiliaria",
    tipo: "Agendamento de Visita",
    titulo: "Visita Guiada Residencial Manacá Casa 03",
    solicitante: "Carlos Eduardo Mendes",
    clienteOuFornecedor: "Marcelo Silveira (Proponente)",
    telefoneContato: "(65) 99877-1122",
    valorTotal: 496000,
    status: "em_atendimento",
    dataCriacao: "2026-11-14T10:15:00",
    previsaoEntrega: "2026-11-16",
    itensResumo: "Imóvel 3 suítes, financiamento habitacional SBPE Caixa pré-aprovado.",
  },
];

export function PedidosCentral() {
  const [pedidos, setPedidos] = useState<PedidoItem[]>(PEDIDOS_PADRAO);
  const [filtroNegocio, setFiltroNegocio] = useState<string>("todos");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [modalNovoPedido, setModalNovoPedido] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState<PedidoItem | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Formulário Novo Pedido
  const [form, setForm] = useState({
    negocio: "imobiliaria",
    tipo: "Proposta de Compra",
    titulo: "",
    solicitante: "",
    clienteOuFornecedor: "",
    telefoneContato: "",
    valorTotal: "",
    previsaoEntrega: "",
    itensResumo: "",
  });

  const carregarPedidosRemotos = useCallback(async () => {
    try {
      const resp = await fetch("/painel/cadastros-mestres/pedidos-unificados");
      if (resp.ok) {
        const dados = await resp.json();
        if (Array.isArray(dados.pedidos) && dados.pedidos.length > 0) {
          setPedidos(dados.pedidos);
        }
      }
    } catch {
      // Fallback gracioso
    }
  }, []);

  useEffect(() => {
    carregarPedidosRemotos();
  }, [carregarPedidosRemotos]);

  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter((p) => {
      const bateNegocio = filtroNegocio === "todos" || p.negocio === filtroNegocio;
      const bateStatus = filtroStatus === "todos" || p.status === filtroStatus;
      const bateTermo =
        !termoBusca ||
        p.codigo.toLowerCase().includes(termoBusca.toLowerCase()) ||
        p.titulo.toLowerCase().includes(termoBusca.toLowerCase()) ||
        p.solicitante.toLowerCase().includes(termoBusca.toLowerCase()) ||
        p.clienteOuFornecedor.toLowerCase().includes(termoBusca.toLowerCase()) ||
        p.itensResumo.toLowerCase().includes(termoBusca.toLowerCase());
      return bateNegocio && bateStatus && bateTermo;
    });
  }, [pedidos, filtroNegocio, filtroStatus, termoBusca]);

  const totalGasto = useMemo(() => {
    return pedidosFiltrados.reduce((acc, p) => acc + p.valorTotal, 0);
  }, [pedidosFiltrados]);

  const concluidosCount = useMemo(() => {
    return pedidos.filter((p) => p.status === "concluido" || p.status === "entregue_obra").length;
  }, [pedidos]);

  const emAbertoCount = useMemo(() => {
    return pedidos.filter((p) => p.status === "novo" || p.status === "em_atendimento").length;
  }, [pedidos]);

  const criarNovoPedido = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titulo || !form.clienteOuFornecedor) {
      alert("Preencha o título e o cliente/fornecedor do pedido.");
      return;
    }
    const prefixo = form.negocio.slice(0, 4).toUpperCase();
    const novo: PedidoItem = {
      id: `ped-${Date.now()}`,
      codigo: `PED-${prefixo}-2026-${Math.floor(100 + Math.random() * 900)}`,
      negocio: form.negocio as PedidoItem["negocio"],
      tipo: form.tipo,
      titulo: form.titulo,
      solicitante: form.solicitante || "Gestor da Plataforma",
      clienteOuFornecedor: form.clienteOuFornecedor,
      telefoneContato: form.telefoneContato || "(65) 99999-0000",
      valorTotal: Number(form.valorTotal || 0),
      status: "novo",
      dataCriacao: new Date().toISOString(),
      previsaoEntrega: form.previsaoEntrega || new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
      itensResumo: form.itensResumo || "Solicitação registrada no sistema.",
    };

    try {
      await fetch("/painel/cadastros-mestres/pedidos-unificados", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novo),
      });
    } catch {
      // Ignora erro em modo local
    }

    setPedidos((ant) => [novo, ...ant]);
    setModalNovoPedido(false);
    setMensagemSucesso(`Pedido ${novo.codigo} gerado com sucesso.`);
    setTimeout(() => setMensagemSucesso(null), 4000);
  };

  const getBadgeNegocio = (negocio: string) => {
    switch (negocio) {
      case "imobiliaria":
        return { label: "Imobiliária", bg: "#e0f2fe", text: "#0369a1", icon: <Building2 size={12} /> };
      case "construtora":
        return { label: "Construtora", bg: "#ffedd5", text: "#c2410c", icon: <HardHat size={12} /> };
      case "otica":
        return { label: "Ótica", bg: "#f3e8ff", text: "#7e22ce", icon: <Glasses size={12} /> };
      case "barbearia":
        return { label: "Barbearia Dino", bg: "#fef3c7", text: "#b45309", icon: <Scissors size={12} /> };
      default:
        return { label: "Loja & Varejo", bg: "#f1f5f9", text: "#334155", icon: <ShoppingBag size={12} /> };
    }
  };

  return (
    <div className="painel-pagina" style={{ maxWidth: 1400, margin: "0 auto", padding: "16px 20px" }}>
      {/* Banner de Topo Executivo */}
      <div
        style={{
          background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
          color: "#fff",
          padding: "24px 28px",
          borderRadius: 16,
          marginBottom: 24,
          boxShadow: "0 10px 25px -5px rgba(2, 132, 199, 0.3)",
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
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: "#e0f2fe",
                display: "flex",
                alignItems: "center",
                gap: 6,
                marginBottom: 6,
              }}
            >
              <Package size={14} /> CENTRAL OPERACIONAL DE PEDIDOS · CASA NOVA
            </span>
            <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, color: "#ffffff" }}>
              Pedidos Unificados Cross-Business
            </h1>
            <p style={{ margin: "6px 0 0", color: "#bae6fd", fontSize: 14, maxWidth: 800 }}>
              Controle integral de pedidos de compras, suprimentos de obras, propostas imobiliárias, ordens
              laboratoriais ópticas e comandas de serviços. Todas as demandas sincronizadas com NF-e e WhatsApp.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setModalNovoPedido(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#0f172a",
                color: "#fff",
                padding: "10px 18px",
                borderRadius: 10,
                fontWeight: 700,
                fontSize: 13,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
              }}
            >
              <Plus size={16} /> Emitir Novo Pedido
            </button>
            <Link
              to="/plataforma/cadastros-base"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.15)",
                color: "#fff",
                padding: "10px 16px",
                borderRadius: 10,
                fontWeight: 600,
                fontSize: 13,
                textDecoration: "none",
                border: "1px solid rgba(255,255,255,0.25)",
              }}
            >
              <Users size={16} /> Cadastros Base
            </Link>
          </div>
        </div>

        {/* Indicadores em Tempo Real */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 14,
            marginTop: 22,
            paddingTop: 18,
            borderTop: "1px solid rgba(255,255,255,0.2)",
          }}
        >
          <div style={{ background: "rgba(255,255,255,0.1)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#e0f2fe" }}>Total de Pedidos</span>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#ffffff", marginTop: 2 }}>{pedidos.length}</div>
            <span style={{ fontSize: 11, color: "#bae6fd" }}>Em todas as 5 verticais</span>
          </div>
          <div style={{ background: "rgba(255,255,255,0.1)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#e0f2fe" }}>Volume Financeiro</span>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#ffffff", marginTop: 2 }}>{reais(totalGasto)}</div>
            <span style={{ fontSize: 11, color: "#bae6fd" }}>Pedidos filtrados</span>
          </div>
          <div style={{ background: "rgba(255,255,255,0.1)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#e0f2fe" }}>Em Atendimento</span>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#fef08a", marginTop: 2 }}>{emAbertoCount}</div>
            <span style={{ fontSize: 11, color: "#bae6fd" }}>Aguardando entrega/conclusão</span>
          </div>
          <div style={{ background: "rgba(255,255,255,0.1)", padding: "12px 16px", borderRadius: 10 }}>
            <span style={{ fontSize: 12, color: "#e0f2fe" }}>Concluídos & Entregues</span>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#86efac", marginTop: 2 }}>{concluidosCount}</div>
            <span style={{ fontSize: 11, color: "#bae6fd" }}>Comprovados com NF-e</span>
          </div>
        </div>
      </div>

      {mensagemSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #10b981",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: 10,
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          <CheckCircle2 size={18} color="#10b981" /> {mensagemSucesso}
        </div>
      )}

      {/* Filtros por Linha de Negócio */}
      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 16,
          overflowX: "auto",
          paddingBottom: 4,
        }}
      >
        <button
          type="button"
          onClick={() => setFiltroNegocio("todos")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filtroNegocio === "todos" ? "#0284c7" : "#cbd5e1",
            background: filtroNegocio === "todos" ? "#e0f2fe" : "#fff",
            color: filtroNegocio === "todos" ? "#0369a1" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          Todos os Negócios ({pedidos.length})
        </button>
        <button
          type="button"
          onClick={() => setFiltroNegocio("imobiliaria")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filtroNegocio === "imobiliaria" ? "#0284c7" : "#cbd5e1",
            background: filtroNegocio === "imobiliaria" ? "#e0f2fe" : "#fff",
            color: filtroNegocio === "imobiliaria" ? "#0369a1" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Building2 size={14} /> Imobiliária
        </button>
        <button
          type="button"
          onClick={() => setFiltroNegocio("construtora")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filtroNegocio === "construtora" ? "#f97316" : "#cbd5e1",
            background: filtroNegocio === "construtora" ? "#ffedd5" : "#fff",
            color: filtroNegocio === "construtora" ? "#c2410c" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <HardHat size={14} /> Construtora & Obras
        </button>
        <button
          type="button"
          onClick={() => setFiltroNegocio("otica")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filtroNegocio === "otica" ? "#9333ea" : "#cbd5e1",
            background: filtroNegocio === "otica" ? "#f3e8ff" : "#fff",
            color: filtroNegocio === "otica" ? "#7e22ce" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Glasses size={14} /> Ótica Casa Nova
        </button>
        <button
          type="button"
          onClick={() => setFiltroNegocio("barbearia")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: filtroNegocio === "barbearia" ? "#d97706" : "#cbd5e1",
            background: filtroNegocio === "barbearia" ? "#fef3c7" : "#fff",
            color: filtroNegocio === "barbearia" ? "#b45309" : "#475569",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Scissors size={14} /> Barbearia Dino
        </button>
      </div>

      {/* Barra de Busca e Filtro de Status */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 20,
          background: "#fff",
          padding: "12px 16px",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
        }}
      >
        <div style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 280 }}>
          <Search size={18} color="#64748b" />
          <input
            type="text"
            placeholder="Buscar por código, título, cliente, fornecedor ou item..."
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            style={{
              border: "none",
              outline: "none",
              width: "100%",
              fontSize: 14,
              color: "#1e293b",
            }}
          />
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              color: "#334155",
              background: "#f8fafc",
            }}
          >
            <option value="todos">Status: Todos</option>
            <option value="novo">Novo / Registrado</option>
            <option value="em_atendimento">⏳ Em Atendimento</option>
            <option value="concluido">✓ Concluído / Entregue</option>
          </select>
        </div>
      </div>

      {/* Tabela de Pedidos Unificados */}
      <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: "12px 16px" }}>Código & Negócio</th>
              <th style={{ padding: "12px 16px" }}>Solicitação / Título</th>
              <th style={{ padding: "12px 16px" }}>Solicitante & Destinatário</th>
              <th style={{ padding: "12px 16px" }}>Valor Total</th>
              <th style={{ padding: "12px 16px" }}>NF-e / Comprovante</th>
              <th style={{ padding: "12px 16px" }}>Status</th>
              <th style={{ padding: "12px 16px", textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {pedidosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
                  Nenhum pedido encontrado com os filtros selecionados.
                </td>
              </tr>
            ) : (
              pedidosFiltrados.map((p) => {
                const badge = getBadgeNegocio(p.negocio);
                return (
                  <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 13 }}>{p.codigo}</div>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: badge.bg,
                          color: badge.text,
                          fontSize: 10,
                          fontWeight: 700,
                          marginTop: 3,
                        }}
                      >
                        {badge.icon} {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", maxWidth: 320 }}>
                      <div style={{ fontWeight: 600, color: "#1e293b", fontSize: 13 }}>{p.titulo}</div>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 2, lineHeight: 1.3 }}>
                        {p.itensResumo}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 600, color: "#334155" }}>{p.clienteOuFornecedor}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Por: {p.solicitante}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 800, color: "#0f172a", fontSize: 14 }}>{reais(p.valorTotal)}</div>
                      <span style={{ fontSize: 10, color: "#64748b" }}>Previsão: {p.previsaoEntrega}</span>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      {p.nfeChave ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <FileCheck size={14} color="#16a34a" />
                          <span style={{ fontSize: 11, color: "#166534", fontWeight: 600 }}>
                            NF-e {p.nfeChave.slice(-8)}
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: "#94a3b8" }}>Não emitida</span>
                      )}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 700,
                          background:
                            p.status === "concluido" || p.status === "entregue_obra"
                              ? "#ecfdf5"
                              : p.status === "em_atendimento"
                                ? "#fef3c7"
                                : "#f1f5f9",
                          color:
                            p.status === "concluido" || p.status === "entregue_obra"
                              ? "#15803d"
                              : p.status === "em_atendimento"
                                ? "#b45309"
                                : "#475569",
                        }}
                      >
                        {p.status === "concluido" || p.status === "entregue_obra"
                          ? "✓ Concluído"
                          : p.status === "em_atendimento"
                            ? "⏳ Em Atendimento"
                            : "Novo"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                        {p.telefoneContato && (
                          <a
                            href={`https://wa.me/55${p.telefoneContato.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Contato via WhatsApp"
                            style={{
                              padding: 6,
                              borderRadius: 6,
                              background: "#dcfce7",
                              color: "#15803d",
                              display: "inline-flex",
                              alignItems: "center",
                            }}
                          >
                            <MessageCircle size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setPedidoSelecionado(p)}
                          title="Ver Detalhes"
                          style={{
                            padding: 6,
                            borderRadius: 6,
                            background: "#f1f5f9",
                            color: "#0284c7",
                            border: "none",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL DETALHES DO PEDIDO */}
      {pedidoSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              maxWidth: 550,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}
            >
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#0284c7" }}>{pedidoSelecionado.codigo}</span>
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: "2px 0 0", color: "#0f172a" }}>
                  {pedidoSelecionado.titulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPedidoSelecionado(null)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>
            <div style={{ display: "grid", gap: 10, fontSize: 13, color: "#334155" }}>
              <div>
                <strong>Linha de Negócio:</strong> {pedidoSelecionado.negocio.toUpperCase()} ({pedidoSelecionado.tipo})
              </div>
              <div>
                <strong>Destinatário / Cliente:</strong> {pedidoSelecionado.clienteOuFornecedor}
              </div>
              <div>
                <strong>Solicitante Responsável:</strong> {pedidoSelecionado.solicitante}
              </div>
              <div>
                <strong>Valor Total:</strong> {reais(pedidoSelecionado.valorTotal)}
              </div>
              <div>
                <strong>Descrição Completa:</strong>
                <p style={{ margin: "4px 0 0", color: "#475569", lineHeight: 1.4 }}>{pedidoSelecionado.itensResumo}</p>
              </div>
              {pedidoSelecionado.nfeChave && (
                <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8, wordBreak: "break-all" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Chave de Acesso NF-e MT:</span>
                  <div style={{ fontSize: 11, fontFamily: "monospace", color: "#0f172a", marginTop: 2 }}>
                    {pedidoSelecionado.nfeChave}
                  </div>
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setPedidoSelecionado(null)}
                style={{
                  padding: "10px 18px",
                  background: "#0f172a",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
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

      {/* MODAL NOVO PEDIDO */}
      {modalNovoPedido && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              maxWidth: 600,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>Emitir Novo Pedido</h2>
              <button
                type="button"
                onClick={() => setModalNovoPedido(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={criarNovoPedido} style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Linha de Negócio *
                  </label>
                  <select
                    value={form.negocio}
                    onChange={(e) => setForm({ ...form, negocio: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  >
                    <option value="imobiliaria">Imobiliária</option>
                    <option value="construtora">Construtora & Obras</option>
                    <option value="otica">Ótica Casa Nova</option>
                    <option value="barbearia">Barbearia Dino</option>
                    <option value="loja">Loja & Varejo</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tipo do Pedido
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Ordem de Compra / Proposta"
                    value={form.tipo}
                    onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Título / Objeto do Pedido *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: 50x Sacos Cimento Votoran ou Proposta Lote Tarumã"
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Cliente ou Fornecedor *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Votorantim Cimentos ou Nome Cliente"
                    value={form.clienteOuFornecedor}
                    onChange={(e) => setForm({ ...form, clienteOuFornecedor: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="(65) 99999-9999"
                    value={form.telefoneContato}
                    onChange={(e) => setForm({ ...form, telefoneContato: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Valor Total (R$) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="0.00"
                    value={form.valorTotal}
                    onChange={(e) => setForm({ ...form, valorTotal: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Previsão de Entrega / Data
                  </label>
                  <input
                    type="date"
                    value={form.previsaoEntrega}
                    onChange={(e) => setForm({ ...form, previsaoEntrega: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Especificações / Itens
                </label>
                <textarea
                  rows={3}
                  placeholder="Descreva itens, quantidades, condições de entrega e observações..."
                  value={form.itensResumo}
                  onChange={(e) => setForm({ ...form, itensResumo: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoPedido(false)}
                  style={{
                    padding: "10px 16px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    background: "#0284c7",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Registrar Pedido
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PedidosCentral;
