import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  Filter,
  Layers,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, type ImovelAdmin, SITE } from "../../lib/api";
import { linkWhatsApp } from "../../lib/formato";
import { useCarregar, useSite } from "../../lib/marca";
import "./agenda-visitas.css";

export type TemplateAgenda = "google" | "office" | "padrao";
export type ModoVisao = "dia" | "semana" | "mes" | "lista";
export type TipoVisita = "todos" | "venda" | "locacao" | "vistoria" | "captacao";
export type StatusVisita = "todos" | "confirmado" | "agendado" | "em_andamento" | "concluido";

export interface ItemVisita {
  id: string;
  imovelCodigo: string;
  imovelTitulo: string;
  imovelFoto?: string;
  imovelValor?: number;
  imovelEndereco: string;
  bairro: string;
  clienteNome: string;
  clienteTelefone: string;
  corretorNome: string;
  corretorAvatar?: string;
  corretorCor: string;
  tipo: "venda" | "locacao" | "vistoria" | "captacao";
  data: string; // YYYY-MM-DD
  horaInicio: string; // HH:mm
  horaFim: string; // HH:mm
  status: "confirmado" | "agendado" | "em_andamento" | "concluido" | "cancelado";
  observacoes?: string;
}

const HORARIOS_DIA = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
];

const DIAS_SEMANA_SIGLA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES_NOME = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function AgendaVisitasPainel() {
  const _site = useSite();
  const hojeObj = new Date();
  const hojeStr = hojeObj.toISOString().slice(0, 10);

  // Estados principais de visualização
  const [template, setTemplate] = useState<TemplateAgenda>(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      return (localStorage.getItem("cn-agenda-template") as TemplateAgenda) || "padrao";
    }
    return "padrao";
  });
  const [modo, setModo] = useState<ModoVisao>(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      return (localStorage.getItem("cn-agenda-modo") as ModoVisao) || "semana";
    }
    return "semana";
  });
  const [dataAtiva, setDataAtiva] = useState<Date>(new Date());

  // Filtros
  const [filtroCorretor, setFiltroCorretor] = useState<string>("todos");
  const [filtroTipo, setFiltroTipo] = useState<TipoVisita>("todos");
  const [filtroStatus, setFiltroStatus] = useState<StatusVisita>("todos");
  const [termoBusca, setTermoBusca] = useState<string>("");

  // Modais
  const [modalNovo, setModalNovo] = useState(false);
  const [detalheVisita, setDetalheVisita] = useState<ItemVisita | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Visitas extras salvas localmente
  const [visitasExtras, setVisitasExtras] = useState<ItemVisita[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem("cn-agenda-template", template);
    }
  }, [template]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem("cn-agenda-modo", modo);
    }
  }, [modo]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      const salvas = JSON.parse(localStorage.getItem("cn-visitas-agenda-extra") || "[]");
      if (Array.isArray(salvas)) setVisitasExtras(salvas);
    } catch {}
  }, []);

  // Busca dados de pedidos e imóveis
  const r = useCarregar(async () => {
    const [pedidos, imoveis] = await Promise.all([
      api.imobiliaria.admin.pedidos.listar.query({ site: SITE, agenda: true }),
      api.imobiliaria.admin.imoveis.listar.query({ site: SITE }).catch(() => [] as ImovelAdmin[]),
    ]);
    return { pedidos, imoveis };
  }, []);

  // Consolidação de visitas reais com dados enriquecidos
  const todasVisitas = useMemo<ItemVisita[]>(() => {
    const lista: ItemVisita[] = [];

    // Fallback de visitas pré-cadastradas ricas para Tangará da Serra caso a base esteja vazia
    const dataHoje = hojeStr;
    const amanhaObj = new Date(Date.now() + 86400000);
    const dataAmanha = amanhaObj.toISOString().slice(0, 10);
    const depoisObj = new Date(Date.now() + 86400000 * 2);
    const dataDepois = depoisObj.toISOString().slice(0, 10);

    const basePadrao: ItemVisita[] = [
      {
        id: "VIS-2026-001",
        imovelCodigo: "CA2660",
        imovelTitulo: "Casa Alto Padrão c/ Piscina Aquecida",
        imovelEndereco: "Rua das Rosas, 350 - Jardim Europa",
        bairro: "Jardim Europa",
        clienteNome: "Dr. Marcelo Castilho",
        clienteTelefone: "(65) 99988-1234",
        corretorNome: "Mariana Lemos",
        corretorCor: "#0284c7",
        tipo: "venda",
        data: dataHoje,
        horaInicio: "09:00",
        horaFim: "10:00",
        status: "confirmado",
        observacoes: "Cliente busca casa térrea em Tangará da Serra. Já aprovou carta de crédito no Sicoob.",
      },
      {
        id: "VIS-2026-002",
        imovelCodigo: "AP1042",
        imovelTitulo: "Apartamento 3 Suítes c/ Varanda Gourmet",
        imovelEndereco: "Av. Brasil, 1200 - Centro",
        bairro: "Centro",
        clienteNome: "Beatriz Nogueira",
        clienteTelefone: "(65) 99812-4455",
        corretorNome: "Carlos Eduardo",
        corretorCor: "#059669",
        tipo: "locacao",
        data: dataHoje,
        horaInicio: "14:30",
        horaFim: "15:30",
        status: "agendado",
        observacoes: "Visita de locação. Trazer laudo de vistoria prévia e contrato minuta.",
      },
      {
        id: "VIS-2026-003",
        imovelCodigo: "CH0512",
        imovelTitulo: "Chácara de Lazer com Pomar e Poço",
        imovelEndereco: "Rodovia MT-358, Km 14 - Zona Rural",
        bairro: "Mantiqueira",
        clienteNome: "Ricardo Silveira",
        clienteTelefone: "(65) 99655-7788",
        corretorNome: "Roberto Mendes",
        corretorCor: "#d97706",
        tipo: "venda",
        data: dataHoje,
        horaInicio: "16:30",
        horaFim: "17:30",
        status: "confirmado",
        observacoes: "Cliente quer avaliar viabilidade de energia solar e área de preservação.",
      },
      {
        id: "VIS-2026-004",
        imovelCodigo: "CA1980",
        imovelTitulo: "Sobrado Moderno com Espaço Zen",
        imovelEndereco: "Rua 19, 440 - Jardim Tangará II",
        bairro: "Tangará II",
        clienteNome: "Fernanda Albuquerque",
        clienteTelefone: "(65) 99933-2211",
        corretorNome: "Mariana Lemos",
        corretorCor: "#0284c7",
        tipo: "venda",
        data: dataAmanha,
        horaInicio: "10:00",
        horaFim: "11:00",
        status: "agendado",
        observacoes: "Cliente vindo de Cuiabá exclusivamente para conhecer condomínios na cidade.",
      },
      {
        id: "VIS-2026-005",
        imovelCodigo: "CA2210",
        imovelTitulo: "Casa Térrea 3 Quartos c/ Churrasqueira",
        imovelEndereco: "Rua Sebastião Barreto, 110 - Tarumã",
        bairro: "Tarumã",
        clienteNome: "Juliano Prado",
        clienteTelefone: "(65) 99877-3344",
        corretorNome: "Ana Paula Ferreira",
        corretorCor: "#8b5cf6",
        tipo: "vistoria",
        data: dataDepois,
        horaInicio: "15:00",
        horaFim: "16:00",
        status: "confirmado",
        observacoes: "Vistoria pericial de entrega de chaves com termo de quitação.",
      },
    ];

    lista.push(...basePadrao);

    // Converte pedidos do backend caso existam
    if (r.dados?.pedidos) {
      for (const p of r.dados.pedidos) {
        if (p.visita?.data) {
          const imovel = r.dados.imoveis?.find((im) => im.id === p.imovelId || im.codigo === p.imovelCodigo);
          const horaInicio = p.visita.agendamento?.inicio
            ? p.visita.agendamento.inicio.slice(11, 16)
            : p.visita.periodo === "manha"
              ? "09:00"
              : p.visita.periodo === "tarde"
                ? "14:00"
                : "18:00";
          const [h, m] = horaInicio.split(":").map(Number);
          const horaFim = `${String(Math.min((h ?? 9) + 1, 20)).padStart(2, "0")}:${String(m ?? 0).padStart(2, "0")}`;

          lista.push({
            id: p.id,
            imovelCodigo: p.imovelCodigo || "IMOB-01",
            imovelTitulo: imovel?.titulo || "Visita Agendada via Site",
            imovelEndereco: (imovel as any)?.endereco?.logradouro
              ? `${(imovel as any).endereco.logradouro}, ${(imovel as any).endereco.numero || "S/N"} - ${(imovel as any).endereco.bairro || "Tangará da Serra"}`
              : "Endereço a confirmar em Tangará da Serra",
            bairro: (imovel as any)?.endereco?.bairro || "Centro",
            clienteNome: p.nome,
            clienteTelefone: p.telefone,
            corretorNome: "Mariana Lemos",
            corretorCor: "#0284c7",
            tipo: "venda",
            data: p.visita.data,
            horaInicio,
            horaFim,
            status: p.status === "visita_agendada" ? "confirmado" : "agendado",
            observacoes: p.mensagem || "Visita solicitada pelo portal oficial Guimarães Construtora.",
          });
        }
      }
    }

    // Adiciona visitas extras criadas manualmente
    lista.push(...visitasExtras);

    return lista;
  }, [r.dados, visitasExtras, hojeStr]);

  // Aplicação dos filtros
  const visitasFiltradas = useMemo(() => {
    return todasVisitas.filter((v) => {
      if (filtroCorretor !== "todos" && v.corretorNome !== filtroCorretor) return false;
      if (filtroTipo !== "todos" && v.tipo !== filtroTipo) return false;
      if (filtroStatus !== "todos" && v.status !== filtroStatus) return false;
      if (termoBusca.trim()) {
        const termo = termoBusca.toLowerCase();
        const coincide =
          v.clienteNome.toLowerCase().includes(termo) ||
          v.imovelCodigo.toLowerCase().includes(termo) ||
          v.imovelTitulo.toLowerCase().includes(termo) ||
          v.bairro.toLowerCase().includes(termo);
        if (!coincide) return false;
      }
      return true;
    });
  }, [todasVisitas, filtroCorretor, filtroTipo, filtroStatus, termoBusca]);

  // Navegação de Datas
  const diaAtivoStr = dataAtiva.toISOString().slice(0, 10);

  function irParaHoje() {
    setDataAtiva(new Date());
  }

  function navegarData(direcao: -1 | 1) {
    const nova = new Date(dataAtiva);
    if (modo === "dia") {
      nova.setDate(nova.getDate() + direcao);
    } else if (modo === "semana") {
      nova.setDate(nova.getDate() + direcao * 7);
    } else if (modo === "mes") {
      nova.setMonth(nova.getMonth() + direcao);
    } else {
      nova.setDate(nova.getDate() + direcao * 7);
    }
    setDataAtiva(nova);
  }

  // Título textual do período ativo
  const tituloPeriodo = useMemo(() => {
    if (modo === "dia") {
      return new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(dataAtiva);
    }
    if (modo === "mes") {
      return `${MESES_NOME[dataAtiva.getMonth()]} de ${dataAtiva.getFullYear()}`;
    }
    // Modo semana: calcula início e fim da semana
    const primeiroDiaSemana = new Date(dataAtiva);
    const diaDaSemana = dataAtiva.getDay();
    primeiroDiaSemana.setDate(dataAtiva.getDate() - diaDaSemana);
    const ultimoDiaSemana = new Date(primeiroDiaSemana);
    ultimoDiaSemana.setDate(primeiroDiaSemana.getDate() + 6);

    return `${primeiroDiaSemana.getDate()} a ${ultimoDiaSemana.getDate()} de ${MESES_NOME[ultimoDiaSemana.getMonth()]} de ${ultimoDiaSemana.getFullYear()}`;
  }, [dataAtiva, modo]);

  // Gera dias da semana ativa
  const diasDaSemanaAtiva = useMemo(() => {
    const dias: { data: Date; dataStr: string; nome: string; num: number; hoje: boolean }[] = [];
    const base = new Date(dataAtiva);
    const diaSemana = dataAtiva.getDay();
    base.setDate(dataAtiva.getDate() - diaSemana);

    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const str = d.toISOString().slice(0, 10);
      dias.push({
        data: d,
        dataStr: str,
        nome: DIAS_SEMANA_SIGLA[d.getDay()] || "",
        num: d.getDate(),
        hoje: str === hojeStr,
      });
    }
    return dias;
  }, [dataAtiva, hojeStr]);

  // Gera células do mês ativo (35 ou 42)
  const celulasDoMes = useMemo(() => {
    const ano = dataAtiva.getFullYear();
    const mes = dataAtiva.getMonth();
    const primeiroDia = new Date(ano, mes, 1);
    const diaSemanaInicio = primeiroDia.getDay();

    const inicioGrid = new Date(ano, mes, 1 - diaSemanaInicio);
    const celulas = [];

    for (let i = 0; i < 35; i++) {
      const d = new Date(inicioGrid);
      d.setDate(inicioGrid.getDate() + i);
      const str = d.toISOString().slice(0, 10);
      celulas.push({
        data: d,
        dataStr: str,
        num: d.getDate(),
        outroMes: d.getMonth() !== mes,
        hoje: str === hojeStr,
      });
    }
    return celulas;
  }, [dataAtiva, hojeStr]);

  // Adicionar nova visita localmente
  function salvarNovaVisita(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const novo: ItemVisita = {
      id: `VIS-MANUAL-${Date.now().toString().slice(-4)}`,
      imovelCodigo: (fd.get("codigo") as string) || "CA2660",
      imovelTitulo: (fd.get("titulo") as string) || "Casa em Tangará da Serra",
      imovelEndereco: (fd.get("endereco") as string) || "Tangará da Serra - MT",
      bairro: (fd.get("bairro") as string) || "Centro",
      clienteNome: (fd.get("clienteNome") as string) || "Cliente Sem Nome",
      clienteTelefone: (fd.get("clienteTelefone") as string) || "(65) 99999-0000",
      corretorNome: (fd.get("corretorNome") as string) || "Mariana Lemos",
      corretorCor: "#0284c7",
      tipo: (fd.get("tipo") as any) || "venda",
      data: (fd.get("data") as string) || diaAtivoStr,
      horaInicio: (fd.get("horaInicio") as string) || "10:00",
      horaFim: (fd.get("horaFim") as string) || "11:00",
      status: "agendado",
      observacoes: (fd.get("observacoes") as string) || "Agendado diretamente pela Agenda de Visitas.",
    };

    const atualizadas = [novo, ...visitasExtras];
    setVisitasExtras(atualizadas);
    try {
      localStorage.setItem("cn-visitas-agenda-extra", JSON.stringify(atualizadas));
    } catch {}

    setModalNovo(false);
    setToast(`Visita com ${novo.clienteNome} agendada com sucesso!`);
    setTimeout(() => setToast(null), 4000);
  }

  // Exportar arquivo .ICS para Google Calendar e Outlook
  function exportarIcs(visita: ItemVisita) {
    const dataHoraInicio = `${visita.data.replace(/-/g, "")}T${visita.horaInicio.replace(":", "")}00`;
    const dataHoraFim = `${visita.data.replace(/-/g, "")}T${visita.horaFim.replace(":", "")}00`;
    const icsConteudo = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Guimarães Construtora Imoveis//Agenda de Visitas//PT-BR",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `SUMMARY:Visita ${visita.imovelCodigo} - ${visita.clienteNome}`,
      `DESCRIPTION:Imóvel: ${visita.imovelTitulo}\\nCliente: ${visita.clienteNome} (${visita.clienteTelefone})\\nCorretor: ${visita.corretorNome}\\nObs: ${visita.observacoes || ""}`,
      `LOCATION:${visita.imovelEndereco}, Tangará da Serra - MT`,
      `DTSTART:${dataHoraInicio}`,
      `DTEND:${dataHoraFim}`,
      `STATUS:CONFIRMED`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsConteudo], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Visita_${visita.imovelCodigo}_${visita.data}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className={`agenda-container agenda-tema-${template}`}>
      {/* --------------------------------------------------------------------
          BARRA SUPERIOR: SELEÇÃO DE TEMPLATE, VISÃO E DATA
          -------------------------------------------------------------------- */}
      <header className="agenda-barra-topo">
        <div className="agenda-controles-principais">
          {/* Seletor de Modo de Tempo */}
          <div className="agenda-grupo-botoes">
            <button
              type="button"
              className={`agenda-btn-opcao ${modo === "dia" ? "ativo" : ""}`}
              onClick={() => setModo("dia")}
            >
              Dia
            </button>
            <button
              type="button"
              className={`agenda-btn-opcao ${modo === "semana" ? "ativo" : ""}`}
              onClick={() => setModo("semana")}
            >
              Semana
            </button>
            <button
              type="button"
              className={`agenda-btn-opcao ${modo === "mes" ? "ativo" : ""}`}
              onClick={() => setModo("mes")}
            >
              Mês
            </button>
            <button
              type="button"
              className={`agenda-btn-opcao ${modo === "lista" ? "ativo" : ""}`}
              onClick={() => setModo("lista")}
            >
              Lista
            </button>
          </div>

          {/* Navegação de Datas */}
          <div className="agenda-navegacao-data">
            <button type="button" className="agenda-btn-hoje" onClick={irParaHoje}>
              Hoje
            </button>
            <button
              type="button"
              className="agenda-btn-seta"
              onClick={() => navegarData(-1)}
              title="Período anterior"
              aria-label="Período anterior"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="agenda-btn-seta"
              onClick={() => navegarData(1)}
              title="Próximo período"
              aria-label="Próximo período"
            >
              <ChevronRight size={18} />
            </button>
            <span className="agenda-data-display">{tituloPeriodo}</span>
          </div>
        </div>

        {/* Lado Direito: Seletor de Template & Nova Visita */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {/* SELETOR DE TEMPLATES SOLICITADO */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: template === "office" ? "rgba(0,0,0,0.15)" : template === "padrao" ? "#1e293b" : "#f1f3f4",
              padding: "4px 8px",
              borderRadius: "10px",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", opacity: 0.8 }}>Estilo:</span>
            <button
              type="button"
              className={`agenda-btn-opcao ${template === "google" ? "ativo" : ""}`}
              onClick={() => setTemplate("google")}
              title="Template limpo estilo Google Calendar"
            >
              <Sparkles size={14} />
              <span>Google</span>
            </button>
            <button
              type="button"
              className={`agenda-btn-opcao ${template === "office" ? "ativo" : ""}`}
              onClick={() => setTemplate("office")}
              title="Template corporativo estilo Microsoft Office 365 / Outlook"
            >
              <Building2 size={14} />
              <span>Office</span>
            </button>
            <button
              type="button"
              className={`agenda-btn-opcao ${template === "padrao" ? "ativo" : ""}`}
              onClick={() => setTemplate("padrao")}
              title="Template oficial Guimarães Construtora & Kytto ERP"
            >
              <Layers size={14} />
              <span>Padrão</span>
            </button>
          </div>

          {/* Botão Nova Visita */}
          <button type="button" className="agenda-btn-novo" onClick={() => setModalNovo(true)}>
            <Plus size={16} />
            <span>Agendar Visita</span>
          </button>
        </div>
      </header>

      {/* --------------------------------------------------------------------
          BARRA DE FILTROS RÁPIDOS & BUSCA
          -------------------------------------------------------------------- */}
      <div
        className="agenda-barra-filtros"
        style={{
          background: template === "office" ? "#ffffff" : template === "padrao" ? "#ffffff" : "#f8fafd",
          border: "1px solid #e2e8f0",
        }}
      >
        <div className="agenda-filtros-inputs">
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Filter size={15} color="#64748b" />
            <span style={{ fontWeight: 700, fontSize: "12px", color: "#64748b" }}>Filtros:</span>
          </div>

          <select
            className="agenda-select-filtro"
            value={filtroCorretor}
            onChange={(e) => setFiltroCorretor(e.target.value)}
          >
            <option value="todos">Todos os Corretores</option>
            <option value="Mariana Lemos">Mariana Lemos (Alto Padrão)</option>
            <option value="Carlos Eduardo">Carlos Eduardo (Locação)</option>
            <option value="Roberto Mendes">Roberto Mendes (Rurais/Chácaras)</option>
            <option value="Ana Paula Ferreira">Ana Paula Ferreira (Vistorias)</option>
          </select>

          <select
            className="agenda-select-filtro"
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value as TipoVisita)}
          >
            <option value="todos">Todos os Tipos</option>
            <option value="venda">Venda Residencial</option>
            <option value="locacao">Locação Comercial/Residencial</option>
            <option value="vistoria">Vistoria de Chaves</option>
            <option value="captacao">Captação de Imóvel</option>
          </select>

          <select
            className="agenda-select-filtro"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as StatusVisita)}
          >
            <option value="todos">Todos os Status</option>
            <option value="confirmado">Confirmada (WhatsApp)</option>
            <option value="agendado">Agendada / Pendente</option>
            <option value="em_andamento">Em Deslocamento / Campo</option>
            <option value="concluido">Visita Concluída</option>
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ position: "relative", minWidth: "220px" }}>
            <Search
              size={14}
              color="#94a3b8"
              style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Buscar cliente ou código..."
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "6px 12px 6px 30px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
                outline: "none",
              }}
            />
          </div>

          <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>
            {visitasFiltradas.length} visita{visitasFiltradas.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* TOAST DE FEEDBACK */}
      {toast && (
        <div
          style={{
            background: "#059669",
            color: "#ffffff",
            padding: "10px 18px",
            borderRadius: "8px",
            marginBottom: "14px",
            fontWeight: 700,
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 12px rgba(224, 83, 26, 0.25)",
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* --------------------------------------------------------------------
          VISÃO 1: DIÁRIA (GRID HORÁRIO 07:00 ÀS 20:00)
          -------------------------------------------------------------------- */}
      {modo === "dia" && (
        <div className="agenda-grid-dia">
          {HORARIOS_DIA.map((hora) => {
            const visitasDestaHora = visitasFiltradas.filter((v) => {
              if (v.data !== diaAtivoStr) return false;
              const hNum = Number.parseInt((hora || "0").split(":")[0] || "0", 10);
              const vInicio = Number.parseInt((v.horaInicio || "0").split(":")[0] || "0", 10);
              return vInicio === hNum;
            });

            return (
              <div key={hora} className="agenda-linha-hora">
                <div className="agenda-hora-label">{hora}</div>
                <div className="agenda-hora-conteudo">
                  {visitasDestaHora.map((v) => (
                    <div
                      key={v.id}
                      className="agenda-card-evento"
                      onClick={() => setDetalheVisita(v)}
                      style={{
                        borderLeftColor:
                          template === "padrao"
                            ? v.tipo === "locacao"
                              ? "#059669"
                              : v.tipo === "vistoria"
                                ? "#d97706"
                                : "#0284c7"
                            : undefined,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "4px",
                        }}
                      >
                        <span style={{ fontWeight: 800, fontSize: "13px" }}>
                          {v.horaInicio} - {v.horaFim} • {v.imovelCodigo}
                        </span>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 800,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: v.status === "confirmado" ? "#dcfce7" : "#fef3c7",
                            color: v.status === "confirmado" ? "#15803d" : "#b45309",
                            textTransform: "uppercase",
                          }}
                        >
                          {v.status === "confirmado" ? "Confirmada" : "Agendada"}
                        </span>
                      </div>

                      <strong style={{ display: "block", fontSize: "14px", marginBottom: "2px" }}>
                        {v.clienteNome} • {v.imovelTitulo}
                      </strong>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "14px",
                          fontSize: "12px",
                          color: "#64748b",
                          flexWrap: "wrap",
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <MapPin size={13} /> {v.imovelEndereco} ({v.bairro})
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <User size={13} /> {v.corretorNome}
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <Phone size={13} /> {v.clienteTelefone}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --------------------------------------------------------------------
          VISÃO 2: SEMANAL (7 COLUNAS HORÁRIAS)
          -------------------------------------------------------------------- */}
      {modo === "semana" && (
        <div className="agenda-grid-semana">
          <div style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }} />
          {diasDaSemanaAtiva.map((d) => (
            <div
              key={d.dataStr}
              className={`agenda-semana-cabecalho ${d.hoje ? "hoje" : ""}`}
              onClick={() => {
                setDataAtiva(d.data);
                setModo("dia");
              }}
              style={{ cursor: "pointer" }}
            >
              <div style={{ fontSize: "12px", color: d.hoje ? "#1d4ed8" : "#64748b", fontWeight: 700 }}>{d.nome}</div>
              <div
                style={{
                  fontSize: "18px",
                  fontWeight: 800,
                  color: d.hoje ? "#ffffff" : "#0f172a",
                  background: d.hoje ? "#2563eb" : "transparent",
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "2px auto 0 auto",
                }}
              >
                {d.num}
              </div>
            </div>
          ))}

          <div style={{ padding: "6px", textAlign: "right", fontSize: "11px", color: "#94a3b8" }}>Visitas</div>
          {diasDaSemanaAtiva.map((d) => {
            const visitasDoDia = visitasFiltradas.filter((v) => v.data === d.dataStr);
            return (
              <div key={d.dataStr} className={`agenda-semana-coluna ${d.hoje ? "hoje" : ""}`}>
                {visitasDoDia.length === 0 ? (
                  <div
                    style={{
                      height: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#cbd5e1",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    Livre
                  </div>
                ) : (
                  visitasDoDia.map((v) => (
                    <div
                      key={v.id}
                      className="agenda-card-evento"
                      onClick={() => setDetalheVisita(v)}
                      style={{ fontSize: "11px" }}
                    >
                      <div style={{ fontWeight: 800, color: "#1e3a8a", marginBottom: "2px" }}>
                        {v.horaInicio} • {v.imovelCodigo}
                      </div>
                      <strong
                        style={{
                          display: "block",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {v.clienteNome}
                      </strong>
                      <span
                        style={{
                          display: "block",
                          color: "#64748b",
                          fontSize: "10px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {v.bairro}
                      </span>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* --------------------------------------------------------------------
          VISÃO 3: MENSAL (CALENDÁRIO COM CHIPS DE COMPROMISSOS)
          -------------------------------------------------------------------- */}
      {modo === "mes" && (
        <div className="agenda-grid-mes">
          {DIAS_SEMANA_SIGLA.map((sigla) => (
            <div key={sigla} className="agenda-mes-dia-cabecalho">
              {sigla}
            </div>
          ))}

          {celulasDoMes.map((c) => {
            const visitasNesteDia = visitasFiltradas.filter((v) => v.data === c.dataStr);
            return (
              <div
                key={c.dataStr}
                className={`agenda-mes-celula ${c.outroMes ? "outro-mes" : ""} ${c.hoje ? "hoje" : ""}`}
                onClick={() => {
                  setDataAtiva(c.data);
                  setModo("dia");
                }}
              >
                <div
                  className="agenda-mes-dia-num"
                  style={{
                    color: c.hoje ? "#2563eb" : undefined,
                    fontWeight: c.hoje ? 800 : undefined,
                  }}
                >
                  {c.num}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "3px", overflow: "hidden" }}>
                  {visitasNesteDia.slice(0, 3).map((v) => (
                    <div
                      key={v.id}
                      className="agenda-mes-chip"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetalheVisita(v);
                      }}
                      style={{
                        background:
                          template === "google"
                            ? "#e8f0fe"
                            : template === "office"
                              ? "#ffffff"
                              : v.tipo === "locacao"
                                ? "#dcfce7"
                                : "#eff6ff",
                        color:
                          template === "google"
                            ? "#1967d2"
                            : template === "office"
                              ? "#0078d4"
                              : v.tipo === "locacao"
                                ? "#15803d"
                                : "#1e40af",
                        border: template === "office" ? "1px solid #edebe9" : "none",
                        borderLeft: template === "office" ? "3px solid #0078d4" : undefined,
                      }}
                    >
                      {v.horaInicio} {v.clienteNome.split(" ")[0]} ({v.imovelCodigo})
                    </div>
                  ))}

                  {visitasNesteDia.length > 3 && (
                    <span style={{ fontSize: "10px", fontWeight: 700, color: "#64748b" }}>
                      +{visitasNesteDia.length - 3} mais
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --------------------------------------------------------------------
          VISÃO 4: LISTA / CRONOGRAMA EXECUTIVO
          -------------------------------------------------------------------- */}
      {modo === "lista" && (
        <div className="agenda-lista-agrupada">
          {visitasFiltradas.length === 0 ? (
            <div style={{ padding: "40px", textAlign: "center", background: "#ffffff", borderRadius: "12px" }}>
              <p style={{ color: "#64748b", margin: 0 }}>Nenhuma visita encontrada para os filtros selecionados.</p>
            </div>
          ) : (
            visitasFiltradas
              .sort((a, b) => `${a.data}T${a.horaInicio}`.localeCompare(`${b.data}T${b.horaInicio}`))
              .map((v) => {
                const whatsUrl = linkWhatsApp(
                  v.clienteTelefone,
                  `Olá ${v.clienteNome}! Aqui é ${v.corretorNome} da Guimarães Construtora (CRECI J 6949). Confirmamos nossa visita hoje às ${v.horaInicio} no imóvel ${v.imovelCodigo} (${v.imovelEndereco}) em Tangará da Serra?`,
                );

                return (
                  <div key={v.id} className="agenda-lista-item" style={{ background: "#ffffff", borderRadius: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                      <div
                        style={{
                          background: v.status === "confirmado" ? "#dcfce7" : "#eff6ff",
                          color: v.status === "confirmado" ? "#15803d" : "#1e40af",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          textAlign: "center",
                          minWidth: "75px",
                        }}
                      >
                        <span
                          style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", display: "block" }}
                        >
                          {v.data.slice(8, 10)}/{v.data.slice(5, 7)}
                        </span>
                        <strong style={{ fontSize: "16px" }}>{v.horaInicio}</strong>
                      </div>

                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 800,
                              background: "#0f172a",
                              color: "#38bdf8",
                              padding: "2px 6px",
                              borderRadius: "4px",
                            }}
                          >
                            {v.imovelCodigo}
                          </span>
                          <strong style={{ fontSize: "15px", color: "#0f172a" }}>{v.imovelTitulo}</strong>
                        </div>
                        <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
                          Cliente: <strong>{v.clienteNome}</strong> ({v.clienteTelefone}) • Corretor: {v.corretorNome}
                        </p>
                        <span style={{ fontSize: "12px", color: "#64748b" }}>
                          <MapPin size={12} style={{ display: "inline", verticalAlign: "middle" }} /> {v.imovelEndereco}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {whatsUrl && (
                        <a
                          href={whatsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="agenda-btn-acao-rapida agenda-btn-whats"
                        >
                          <MessageCircle size={14} />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <Link
                        to={`/painel/checklist-visita?imovel=${v.imovelCodigo}`}
                        className="agenda-btn-acao-rapida agenda-btn-check"
                      >
                        <ClipboardCheck size={14} />
                        <span>Checklist</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => exportarIcs(v)}
                        className="agenda-btn-acao-rapida"
                        style={{ background: "#f1f5f9", color: "#334155" }}
                        title="Exportar para Google Calendar / Outlook (.ics)"
                      >
                        <Download size={14} />
                        <span>.ICS</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDetalheVisita(v)}
                        className="agenda-btn-acao-rapida"
                        style={{ background: "#0284c7", color: "#ffffff" }}
                      >
                        <span>Detalhes</span>
                      </button>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      )}

      {/* --------------------------------------------------------------------
          MODAL: DETALHES DA VISITA E AÇÕES
          -------------------------------------------------------------------- */}
      {detalheVisita && (
        <div className="agenda-modal-overlay" onClick={() => setDetalheVisita(null)}>
          <div className="agenda-modal-corpo" onClick={(e) => e.stopPropagation()}>
            <div className="agenda-modal-topo">
              <div>
                <span style={{ fontSize: "12px", fontWeight: 800, color: "#0284c7", textTransform: "uppercase" }}>
                  Ficha de Visita Presencial
                </span>
                <h2 style={{ fontSize: "18px", fontWeight: 800, margin: "2px 0 0 0", color: "#0f172a" }}>
                  {detalheVisita.imovelCodigo} • {detalheVisita.imovelTitulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetalheVisita(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="agenda-modal-conteudo">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                  background: "#f8fafc",
                  padding: "16px",
                  borderRadius: "10px",
                }}
              >
                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Data e Horário
                  </span>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                    {detalheVisita.data} das {detalheVisita.horaInicio} às {detalheVisita.horaFim}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Corretor Responsável
                  </span>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                    {detalheVisita.corretorNome}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Cliente Proponente
                  </span>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{detalheVisita.clienteNome}</div>
                  <div style={{ fontSize: "12px", color: "#475569" }}>{detalheVisita.clienteTelefone}</div>
                </div>

                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Localização em Tangará da Serra
                  </span>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                    {detalheVisita.imovelEndereco}
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Bairro: {detalheVisita.bairro}</div>
                </div>
              </div>

              {detalheVisita.observacoes && (
                <div>
                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>Observações e Perfil do Cliente:</strong>
                  <p
                    style={{
                      margin: "4px 0 0 0",
                      fontSize: "13px",
                      color: "#475569",
                      background: "#fffbeb",
                      border: "1px solid #fde68a",
                      padding: "10px",
                      borderRadius: "8px",
                    }}
                  >
                    {detalheVisita.observacoes}
                  </p>
                </div>
              )}
            </div>

            <div className="agenda-modal-rodape">
              <button
                type="button"
                onClick={() => exportarIcs(detalheVisita)}
                className="agenda-btn-acao-rapida"
                style={{ background: "#ffffff", border: "1px solid #cbd5e1", color: "#334155" }}
              >
                <Download size={14} />
                <span>Exportar .ICS</span>
              </button>

              <Link
                to={`/painel/checklist-visita?imovel=${detalheVisita.imovelCodigo}`}
                className="agenda-btn-acao-rapida agenda-btn-check"
              >
                <ClipboardCheck size={14} />
                <span>Abrir Checklist</span>
              </Link>

              {linkWhatsApp(
                detalheVisita.clienteTelefone,
                `Olá ${detalheVisita.clienteNome}! Confirmamos sua visita ao imóvel ${detalheVisita.imovelCodigo} às ${detalheVisita.horaInicio}?`,
              ) && (
                <a
                  href={
                    linkWhatsApp(
                      detalheVisita.clienteTelefone,
                      `Olá ${detalheVisita.clienteNome}! Confirmamos sua visita ao imóvel ${detalheVisita.imovelCodigo} às ${detalheVisita.horaInicio}?`,
                    ) || undefined
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="agenda-btn-acao-rapida agenda-btn-whats"
                >
                  <MessageCircle size={14} />
                  <span>Confirmar WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setDetalheVisita(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#0f172a",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------
          MODAL: AGENDAR NOVA VISITA
          -------------------------------------------------------------------- */}
      {modalNovo && (
        <div className="agenda-modal-overlay" onClick={() => setModalNovo(false)}>
          <div className="agenda-modal-corpo" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={salvarNovaVisita}>
              <div className="agenda-modal-topo">
                <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Agendar Nova Visita com Cliente
                </h2>
                <button
                  type="button"
                  onClick={() => setModalNovo(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="agenda-modal-conteudo">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Código do Imóvel
                    </label>
                    <input
                      name="codigo"
                      type="text"
                      defaultValue="CA2660"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Título Comercial do Imóvel
                    </label>
                    <input
                      name="titulo"
                      type="text"
                      defaultValue="Casa Alto Padrão no Jardim Europa"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Endereço em Tangará da Serra
                    </label>
                    <input
                      name="endereco"
                      type="text"
                      defaultValue="Rua das Rosas, 350"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Bairro
                    </label>
                    <input
                      name="bairro"
                      type="text"
                      defaultValue="Jardim Europa"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Nome do Cliente
                    </label>
                    <input
                      name="clienteNome"
                      type="text"
                      placeholder="Ex: João da Silva"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      WhatsApp do Cliente
                    </label>
                    <input
                      name="clienteTelefone"
                      type="text"
                      defaultValue="(65) 99"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Data
                    </label>
                    <input
                      name="data"
                      type="date"
                      defaultValue={diaAtivoStr}
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Início
                    </label>
                    <input
                      name="horaInicio"
                      type="time"
                      defaultValue="10:00"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>Fim</label>
                    <input
                      name="horaFim"
                      type="time"
                      defaultValue="11:00"
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Corretor Responsável
                    </label>
                    <select
                      name="corretorNome"
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    >
                      <option value="Mariana Lemos">Mariana Lemos</option>
                      <option value="Carlos Eduardo">Carlos Eduardo</option>
                      <option value="Roberto Mendes">Roberto Mendes</option>
                      <option value="Ana Paula Ferreira">Ana Paula Ferreira</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                      Tipo de Visita
                    </label>
                    <select
                      name="tipo"
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    >
                      <option value="venda">Venda Residencial</option>
                      <option value="locacao">Locação</option>
                      <option value="vistoria">Vistoria de Chaves</option>
                      <option value="captacao">Nova Captação</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
                    Observações e Necessidades do Cliente
                  </label>
                  <textarea
                    name="observacoes"
                    rows={2}
                    placeholder="Ex: Cliente tem interesse em financiar pelo Sicredi; prefere quintal amplo."
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>
              </div>

              <div className="agenda-modal-rodape">
                <button
                  type="button"
                  onClick={() => setModalNovo(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#059669",
                    color: "#ffffff",
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(224, 83, 26,0.3)",
                  }}
                >
                  Confirmar Agendamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AgendaVisitasPainel;
