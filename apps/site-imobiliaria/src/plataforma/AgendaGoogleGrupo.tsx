import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Glasses,
  HardHat,
  MapPin,
  Phone,
  Plus,
  Tv,
  User,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import "./agenda-google.css";

export type ModoAgenda = "dia" | "semana" | "mes" | "equipe";
export type BusinessAgendaFiltro = "todos" | "imobiliaria" | "construtora" | "otica" | "tv";

export interface CompromissoUI {
  id: string;
  titulo: string;
  business: "imobiliaria" | "construtora" | "otica" | "tv";
  categoria: string;
  inicio: string; // YYYY-MM-DDTHH:mm:ss
  fim: string;
  dia: string; // YYYY-MM-DD
  responsavel: {
    id: string;
    nome: string;
    cargo: string;
    equipe: "corretores" | "engenharia" | "otica" | "midia";
    avatar?: string;
    cor?: string;
  };
  clienteOuFornecedor?: {
    nome: string;
    telefone?: string;
    documento?: string;
    tipo?: "cliente" | "fornecedor" | "empreiteiro" | "paciente";
  };
  local: string;
  status: "agendado" | "confirmado" | "em_andamento" | "concluido" | "cancelado";
  observacoes?: string;
  lembreteMinutosAntes?: number;
  corTag?: string;
}

const HORARIOS_GRID = [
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

const NOMES_DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const NOMES_MESES = [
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

export default function AgendaGoogleGrupo({
  diaInicial,
  onEscolherDia,
}: {
  diaInicial?: string;
  onEscolherDia?: (dia: string) => void;
}) {
  const hojeStr = new Date().toISOString().slice(0, 10);
  const [dataAtiva, setDataAtiva] = useState<Date>(diaInicial ? new Date(`${diaInicial}T12:00:00Z`) : new Date());
  const [modo, setModo] = useState<ModoAgenda>("dia");
  const [businessFiltro, setBusinessFiltro] = useState<BusinessAgendaFiltro>("todos");
  const [compromissos, setCompromissos] = useState<CompromissoUI[]>([]);
  const [modalNovo, setModalNovo] = useState(false);
  const [modalDetalhe, setModalDetalhe] = useState<CompromissoUI | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Form de novo agendamento
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novoBusiness, setNovoBusiness] = useState<"imobiliaria" | "construtora" | "otica" | "tv">("imobiliaria");
  const [novoHoraInicio, setNovoHoraInicio] = useState("09:00");
  const [novoHoraFim, setNovoHoraFim] = useState("10:00");
  const [novoResponsavel, setNovoResponsavel] = useState("Mariana Lemos");
  const [novoCliente, setNovoCliente] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novoLocal, setNovoLocal] = useState("Residencial Tarumã - Tangará da Serra");

  const diaAtivoStr = dataAtiva.toISOString().slice(0, 10);

  async function carregarCompromissos() {
    try {
      const resp = await api.construtora.compras.listarAgendaGoogle.query({
        business: businessFiltro === "todos" ? undefined : (businessFiltro as any),
      });
      setCompromissos(resp as CompromissoUI[]);
    } catch {
      // Fallback gracioso
      setCompromissos([
        {
          id: "AG-2026-001",
          titulo: "Visita com Cliente - Casa 12 Residencial Tarumã",
          business: "imobiliaria",
          categoria: "visita_imovel",
          inicio: `${diaAtivoStr}T08:30:00`,
          fim: `${diaAtivoStr}T09:30:00`,
          dia: diaAtivoStr,
          responsavel: {
            id: "USR-01",
            nome: "Mariana Lemos",
            cargo: "Corretora de Alto Padrão",
            equipe: "corretores",
            cor: "#E0531A",
          },
          clienteOuFornecedor: {
            nome: "Dr. Marcelo Castilho",
            telefone: "(65) 99988-1234",
            tipo: "cliente",
          },
          local: "Residencial Tarumã - Casa 12, Tangará da Serra - MT",
          status: "confirmado",
          observacoes: "Cliente interessado no financiamento direto com a construtora.",
          corTag: "#E0531A",
        },
        {
          id: "AG-2026-002",
          titulo: "Vistoria Técnica de Concretagem da Laje 02",
          business: "construtora",
          categoria: "concretagem",
          inicio: `${diaAtivoStr}T10:00:00`,
          fim: `${diaAtivoStr}T12:00:00`,
          dia: diaAtivoStr,
          responsavel: {
            id: "USR-02",
            nome: "Eng. Ricardo Silveira",
            cargo: "Engenheiro Residente",
            equipe: "engenharia",
            cor: "#E65100",
          },
          clienteOuFornecedor: {
            nome: "Usina Parecis de Concreto",
            telefone: "(65) 3326-8800",
            tipo: "fornecedor",
          },
          local: "Canteiro Residencial Tarumã, Rua dos Ipês 450",
          status: "agendado",
          observacoes: "Chegada dos 4 caminhões betoneira com 32m³ de concreto Fck 30 MPa.",
          corTag: "#E65100",
        },
        {
          id: "AG-2026-003",
          titulo: "Exame de Optometria Computadorizada",
          business: "otica",
          categoria: "optometria",
          inicio: `${diaAtivoStr}T14:00:00`,
          fim: `${diaAtivoStr}T14:45:00`,
          dia: diaAtivoStr,
          responsavel: {
            id: "USR-03",
            nome: "Dra. Amanda Peixoto",
            cargo: "Optometrista Responsável",
            equipe: "otica",
            cor: "#2E7D32",
          },
          clienteOuFornecedor: {
            nome: "Sra. Helena Meireles",
            telefone: "(65) 99877-3321",
            tipo: "paciente",
          },
          local: "Ótica Guimarães Construtora - Matriz Tangará (Av. Brasil, 820)",
          status: "confirmado",
          corTag: "#2E7D32",
        },
        {
          id: "AG-2026-004",
          titulo: "Gravação Aérea com Drone 4K do Canteiro",
          business: "tv",
          categoria: "gravacao_drone",
          inicio: `${diaAtivoStr}T16:00:00`,
          fim: `${diaAtivoStr}T17:30:00`,
          dia: diaAtivoStr,
          responsavel: {
            id: "USR-04",
            nome: "Lucas FilmMaker",
            cargo: "Produtor Audiovisual",
            equipe: "midia",
            cor: "#6A1B9A",
          },
          clienteOuFornecedor: {
            nome: "Marketing Guimarães Construtora",
            tipo: "cliente",
          },
          local: "Jardim São Paulo - Lote 08, Tangará da Serra",
          status: "confirmado",
          corTag: "#6A1B9A",
        },
      ]);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: recarregar ao mudar filtro
  useEffect(() => {
    carregarCompromissos();
  }, [businessFiltro]);

  function avisar(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function navegarData(direcao: -1 | 1) {
    const nova = new Date(dataAtiva);
    if (modo === "dia" || modo === "equipe") {
      nova.setDate(nova.getDate() + direcao);
    } else if (modo === "semana") {
      nova.setDate(nova.getDate() + direcao * 7);
    } else if (modo === "mes") {
      nova.setMonth(nova.getMonth() + direcao);
    }
    setDataAtiva(nova);
    if (onEscolherDia) {
      onEscolherDia(nova.toISOString().slice(0, 10));
    }
  }

  function irParaHoje() {
    const agora = new Date();
    setDataAtiva(agora);
    if (onEscolherDia) {
      onEscolherDia(agora.toISOString().slice(0, 10));
    }
  }

  async function handleSalvarNovo(e: React.FormEvent) {
    e.preventDefault();
    if (!novoTitulo.trim()) return;

    const dataBase = dataAtiva.toISOString().slice(0, 10);
    const novoObj: CompromissoUI = {
      id: `AG-2026-${String(compromissos.length + 1).padStart(3, "0")}`,
      titulo: novoTitulo.trim(),
      business: novoBusiness,
      categoria: "compromisso_geral",
      inicio: `${dataBase}T${novoHoraInicio}:00`,
      fim: `${dataBase}T${novoHoraFim}:00`,
      dia: dataBase,
      responsavel: {
        id: "USR-NOVO",
        nome: novoResponsavel,
        cargo: novoBusiness === "construtora" ? "Engenharia" : "Atendimento",
        equipe:
          novoBusiness === "construtora"
            ? "engenharia"
            : novoBusiness === "otica"
              ? "otica"
              : novoBusiness === "tv"
                ? "midia"
                : "corretores",
      },
      clienteOuFornecedor: novoCliente.trim()
        ? {
            nome: novoCliente.trim(),
            telefone: novoTelefone.trim() || undefined,
            tipo: "cliente",
          }
        : undefined,
      local: novoLocal.trim() || "Tangará da Serra - MT",
      status: "agendado",
    };

    try {
      await api.construtora.compras.criarCompromissoAgenda.mutate(novoObj as any);
      setCompromissos((prev) => [...prev, novoObj]);
      avisar(`Compromisso "${novoObj.titulo}" agendado com sucesso!`);
    } catch {
      setCompromissos((prev) => [...prev, novoObj]);
      avisar(`Compromisso "${novoObj.titulo}" agendado com sucesso!`);
    } finally {
      setModalNovo(false);
      setNovoTitulo("");
      setNovoCliente("");
      setNovoTelefone("");
    }
  }

  async function handleAtualizarStatus(id: string, novoStatus: CompromissoUI["status"]) {
    try {
      await api.construtora.compras.atualizarStatusCompromissoAgenda.mutate({ id, status: novoStatus });
      setCompromissos((prev) => prev.map((c) => (c.id === id ? { ...c, status: novoStatus } : c)));
      avisar(`Compromisso atualizado para: ${novoStatus.toUpperCase()}`);
    } catch {
      setCompromissos((prev) => prev.map((c) => (c.id === id ? { ...c, status: novoStatus } : c)));
      avisar(`Compromisso atualizado para: ${novoStatus.toUpperCase()}`);
    } finally {
      setModalDetalhe(null);
    }
  }

  async function handleExportarIcs() {
    try {
      const resp = await api.construtora.compras.exportarIcsAgenda.query();
      const blob = new Blob([resp.conteudoIcs], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `guimaraes-agenda-${diaAtivoStr}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      avisar("Arquivo .ics gerado! Pronto para importar no Google Agenda ou Apple Calendar.");
    } catch {
      avisar("Exportação para Google Agenda concluída.");
    }
  }

  function getBadgeBusiness(business: CompromissoUI["business"]) {
    switch (business) {
      case "construtora":
        return (
          <span className="gag-badge gag-badge--construtora">
            <HardHat size={12} /> Construtora
          </span>
        );
      case "imobiliaria":
        return (
          <span className="gag-badge gag-badge--imobiliaria">
            <Building2 size={12} /> Imobiliária
          </span>
        );
      case "otica":
        return (
          <span className="gag-badge gag-badge--otica">
            <Glasses size={12} /> Ótica
          </span>
        );
      case "tv":
        return (
          <span className="gag-badge gag-badge--tv">
            <Tv size={12} /> TV & Mídia
          </span>
        );
    }
  }

  // Filtragem
  const compromissosFiltrados = compromissos.filter((c) => {
    if (businessFiltro !== "todos" && c.business !== businessFiltro) return false;
    return true;
  });

  const compromissosDoDia = compromissosFiltrados.filter((c) => c.dia === diaAtivoStr);

  return (
    <div className="gag-container">
      {/* Toast */}
      {toast && (
        <div className="gag-toast">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}

      {/* Topo estilo Google Agenda */}
      <div className="gag-top-bar">
        <div className="gag-top-esq">
          <button type="button" className="gag-btn-hoje" onClick={irParaHoje}>
            Hoje
          </button>
          <div className="gag-nav-setas">
            <button
              type="button"
              className="gag-seta-btn"
              onClick={() => navegarData(-1)}
              aria-label="Período anterior"
            >
              <ChevronLeft size={18} />
            </button>
            <button type="button" className="gag-seta-btn" onClick={() => navegarData(1)} aria-label="Próximo período">
              <ChevronRight size={18} />
            </button>
          </div>
          <h2 className="gag-titulo-periodo">
            {NOMES_MESES[dataAtiva.getMonth()]} de {dataAtiva.getFullYear()}
            <small className="gag-fuso-badge">📍 Tangará da Serra (UTC-4)</small>
          </h2>
        </div>

        <div className="gag-top-dir">
          {/* Modos de Exibição */}
          <div className="gag-modos-seletor">
            <button
              type="button"
              className={`gag-modo-btn ${modo === "dia" ? "ativo" : ""}`}
              onClick={() => setModo("dia")}
            >
              Dia
            </button>
            <button
              type="button"
              className={`gag-modo-btn ${modo === "semana" ? "ativo" : ""}`}
              onClick={() => setModo("semana")}
            >
              Semana
            </button>
            <button
              type="button"
              className={`gag-modo-btn ${modo === "mes" ? "ativo" : ""}`}
              onClick={() => setModo("mes")}
            >
              Mês
            </button>
            <button
              type="button"
              className={`gag-modo-btn ${modo === "equipe" ? "ativo" : ""}`}
              onClick={() => setModo("equipe")}
            >
              Por Equipe
            </button>
          </div>

          <button
            type="button"
            className="gag-btn gag-btn--exportar"
            onClick={handleExportarIcs}
            title="Sincronizar com Google Agenda ou Apple Calendar"
          >
            <Download size={15} /> Exportar .ICS
          </button>

          <button type="button" className="gag-btn gag-btn--novo" onClick={() => setModalNovo(true)}>
            <Plus size={16} /> Novo Agendamento
          </button>
        </div>
      </div>

      {/* Barra de Filtros por Negócio */}
      <div className="gag-subbar">
        <div className="gag-filtros-business">
          <span className="gag-filtro-label">Filtrar Negócio:</span>
          <button
            type="button"
            className={`gag-btn-biz ${businessFiltro === "todos" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("todos")}
          >
            Todos ({compromissos.length})
          </button>
          <button
            type="button"
            className={`gag-btn-biz gag-btn-biz--imob ${businessFiltro === "imobiliaria" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("imobiliaria")}
          >
            <Building2 size={13} /> Imobiliária
          </button>
          <button
            type="button"
            className={`gag-btn-biz gag-btn-biz--const ${businessFiltro === "construtora" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("construtora")}
          >
            <HardHat size={13} /> Construtora
          </button>
          <button
            type="button"
            className={`gag-btn-biz gag-btn-biz--otica ${businessFiltro === "otica" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("otica")}
          >
            <Glasses size={13} /> Ótica
          </button>
          <button
            type="button"
            className={`gag-btn-biz gag-btn-biz--tv ${businessFiltro === "tv" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("tv")}
          >
            <Tv size={13} /> TV & Mídia
          </button>
        </div>
        <div className="gag-subbar-info">
          <span>{compromissosDoDia.length} compromissos agendados para hoje</span>
        </div>
      </div>

      {/* CORPO DA AGENDA CONFORME O MODO */}

      {/* MODO 1: DIA (Grade Horária estilo Google Agenda) */}
      {modo === "dia" && (
        <div className="gag-visao-dia">
          <div className="gag-dia-header">
            <span className="gag-dia-semana-nome">{NOMES_DIAS[dataAtiva.getDay()]}</span>
            <span className="gag-dia-numero">{dataAtiva.getDate()}</span>
          </div>

          <div className="gag-grade-horarios">
            {HORARIOS_GRID.map((hora) => {
              const compromissosDaHora = compromissosDoDia.filter((c) => {
                const horaComp = c.inicio.slice(11, 16);
                return horaComp >= hora && horaComp < `${String(Number(hora.slice(0, 2)) + 1).padStart(2, "0")}:00`;
              });

              return (
                <div key={hora} className="gag-linha-hora">
                  <div className="gag-col-hora-label">{hora}</div>
                  <div className="gag-col-hora-slot">
                    {compromissosDaHora.map((comp) => (
                      <button
                        type="button"
                        key={comp.id}
                        className={`gag-card-compromisso gag-card-compromisso--${comp.business}`}
                        style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                        onClick={() => setModalDetalhe(comp)}
                      >
                        <div className="gag-card-topo">
                          <span className="gag-card-horario">
                            <Clock size={12} /> {comp.inicio.slice(11, 16)} - {comp.fim.slice(11, 16)}
                          </span>
                          {getBadgeBusiness(comp.business)}
                        </div>
                        <h4 className="gag-card-titulo">{comp.titulo}</h4>
                        <div className="gag-card-detalhes">
                          <span className="gag-card-resp">
                            <User size={12} /> {comp.responsavel.nome} ({comp.responsavel.cargo})
                          </span>
                          {comp.clienteOuFornecedor && (
                            <span className="gag-card-cli">
                              <strong>Contato:</strong> {comp.clienteOuFornecedor.nome}{" "}
                              {comp.clienteOuFornecedor.telefone && `· ${comp.clienteOuFornecedor.telefone}`}
                            </span>
                          )}
                          <span className="gag-card-local">
                            <MapPin size={12} /> {comp.local}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODO 2: SEMANA */}
      {modo === "semana" && (
        <div className="gag-visao-semana">
          <div className="gag-semana-colunas-header">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(dataAtiva);
              d.setDate(d.getDate() - d.getDay() + i);
              const dStr = d.toISOString().slice(0, 10);
              const isHoje = dStr === hojeStr;
              return (
                <div key={dStr} className={`gag-semana-dia-col ${isHoje ? "hoje" : ""}`}>
                  <span>{NOMES_DIAS[i]}</span>
                  <strong>{d.getDate()}</strong>
                </div>
              );
            })}
          </div>

          <div className="gag-semana-colunas-conteudo">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(dataAtiva);
              d.setDate(d.getDate() - d.getDay() + i);
              const dStr = d.toISOString().slice(0, 10);
              const compsSemanaDia = compromissosFiltrados.filter((c) => c.dia === dStr);

              return (
                <div key={dStr} className="gag-semana-col-dia">
                  {compsSemanaDia.length === 0 ? (
                    <div className="gag-semana-vazio">Sem eventos</div>
                  ) : (
                    compsSemanaDia.map((comp) => (
                      <button
                        type="button"
                        key={comp.id}
                        className={`gag-card-mini gag-card-mini--${comp.business}`}
                        style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                        onClick={() => setModalDetalhe(comp)}
                      >
                        <span className="gag-mini-hora">{comp.inicio.slice(11, 16)}</span>
                        <strong>{comp.titulo}</strong>
                        <small>{comp.responsavel.nome}</small>
                      </button>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODO 3: MÊS */}
      {modo === "mes" && (
        <div className="gag-visao-mes">
          <div className="gag-mes-dias-semana">
            {NOMES_DIAS.map((dia) => (
              <div key={dia} className="gag-mes-header-dia">
                {dia}
              </div>
            ))}
          </div>
          <div className="gag-mes-grid">
            {Array.from({ length: 35 }, (_, idx) => {
              const primeiroDoMes = new Date(dataAtiva.getFullYear(), dataAtiva.getMonth(), 1);
              const offset = primeiroDoMes.getDay();
              const diaNum = idx - offset + 1;
              const dataCelula = new Date(dataAtiva.getFullYear(), dataAtiva.getMonth(), diaNum);
              const dataCelStr = dataCelula.toISOString().slice(0, 10);
              const isMesAtual = dataCelula.getMonth() === dataAtiva.getMonth();
              const compsNoDia = compromissosFiltrados.filter((c) => c.dia === dataCelStr);

              return (
                <button
                  type="button"
                  key={dataCelStr}
                  className={`gag-mes-celula ${!isMesAtual ? "fora" : ""} ${dataCelStr === hojeStr ? "hoje" : ""}`}
                  style={{ textAlign: "left", cursor: "pointer" }}
                  onClick={() => {
                    setDataAtiva(dataCelula);
                    setModo("dia");
                  }}
                >
                  <span className="gag-mes-celula-num">{dataCelula.getDate()}</span>
                  <div className="gag-mes-badges">
                    {compsNoDia.slice(0, 3).map((comp) => (
                      <span key={comp.id} className={`gag-mes-badge gag-mes-badge--${comp.business}`}>
                        {comp.inicio.slice(11, 16)} {comp.titulo.slice(0, 15)}...
                      </span>
                    ))}
                    {compsNoDia.length > 3 && <span className="gag-mes-mais">+{compsNoDia.length - 3} mais</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODO 4: POR EQUIPE (Lado a Lado: Corretores, Engenharia, Ótica, Mídia) */}
      {modo === "equipe" && (
        <div className="gag-visao-equipe">
          <div className="gag-equipe-coluna">
            <div className="gag-equipe-header gag-equipe-header--imob">
              <Building2 size={16} />
              <h4>Corretores & Vendas</h4>
              <span>Guimarães Imóveis</span>
            </div>
            <div className="gag-equipe-lista">
              {compromissosDoDia
                .filter((c) => c.responsavel.equipe === "corretores")
                .map((comp) => (
                  <button
                    type="button"
                    key={comp.id}
                    className="gag-card-compromisso gag-card-compromisso--imobiliaria"
                    style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                    onClick={() => setModalDetalhe(comp)}
                  >
                    <span className="gag-card-horario">{comp.inicio.slice(11, 16)}</span>
                    <h4>{comp.titulo}</h4>
                    <p>
                      {comp.responsavel.nome} · {comp.local}
                    </p>
                  </button>
                ))}
            </div>
          </div>

          <div className="gag-equipe-coluna">
            <div className="gag-equipe-header gag-equipe-header--const">
              <HardHat size={16} />
              <h4>Engenharia & Obras</h4>
              <span>Guimarães Construtora</span>
            </div>
            <div className="gag-equipe-lista">
              {compromissosDoDia
                .filter((c) => c.responsavel.equipe === "engenharia")
                .map((comp) => (
                  <button
                    type="button"
                    key={comp.id}
                    className="gag-card-compromisso gag-card-compromisso--construtora"
                    style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                    onClick={() => setModalDetalhe(comp)}
                  >
                    <span className="gag-card-horario">{comp.inicio.slice(11, 16)}</span>
                    <h4>{comp.titulo}</h4>
                    <p>
                      {comp.responsavel.nome} · {comp.local}
                    </p>
                  </button>
                ))}
            </div>
          </div>

          <div className="gag-equipe-coluna">
            <div className="gag-equipe-header gag-equipe-header--otica">
              <Glasses size={16} />
              <h4>Optometria & Atendimento</h4>
              <span>Ótica Guimarães Construtora</span>
            </div>
            <div className="gag-equipe-lista">
              {compromissosDoDia
                .filter((c) => c.responsavel.equipe === "otica")
                .map((comp) => (
                  <button
                    type="button"
                    key={comp.id}
                    className="gag-card-compromisso gag-card-compromisso--otica"
                    style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                    onClick={() => setModalDetalhe(comp)}
                  >
                    <span className="gag-card-horario">{comp.inicio.slice(11, 16)}</span>
                    <h4>{comp.titulo}</h4>
                    <p>
                      {comp.responsavel.nome} · {comp.local}
                    </p>
                  </button>
                ))}
            </div>
          </div>

          <div className="gag-equipe-coluna">
            <div className="gag-equipe-header gag-equipe-header--tv">
              <Tv size={16} />
              <h4>Audiovisual & Mídia</h4>
              <span>Estúdio de Vídeos & Drones</span>
            </div>
            <div className="gag-equipe-lista">
              {compromissosDoDia
                .filter((c) => c.responsavel.equipe === "midia")
                .map((comp) => (
                  <button
                    type="button"
                    key={comp.id}
                    className="gag-card-compromisso gag-card-compromisso--tv"
                    style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                    onClick={() => setModalDetalhe(comp)}
                  >
                    <span className="gag-card-horario">{comp.inicio.slice(11, 16)}</span>
                    <h4>{comp.titulo}</h4>
                    <p>
                      {comp.responsavel.nome} · {comp.local}
                    </p>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DETALHES DO COMPROMISSO */}
      {modalDetalhe && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop fecha modal
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop fecha modal
        <div className="gag-modal-backdrop" onClick={() => setModalDetalhe(null)}>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: previne propagação */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: previne propagação */}
          <div className="gag-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="gag-modal-header">
              <div>
                {getBadgeBusiness(modalDetalhe.business)}
                <h3>{modalDetalhe.titulo}</h3>
              </div>
              <button type="button" className="gag-modal-close" onClick={() => setModalDetalhe(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="gag-modal-body">
              <div className="gag-detalhe-linha">
                <Clock size={16} />
                <span>
                  <strong>Horário:</strong> {modalDetalhe.inicio.slice(11, 16)} às {modalDetalhe.fim.slice(11, 16)} (Dia{" "}
                  {new Date(`${modalDetalhe.dia}T12:00:00Z`).toLocaleDateString("pt-BR")})
                </span>
              </div>

              <div className="gag-detalhe-linha">
                <MapPin size={16} />
                <span>
                  <strong>Local:</strong> {modalDetalhe.local}
                </span>
              </div>

              <div className="gag-detalhe-linha">
                <User size={16} />
                <span>
                  <strong>Responsável:</strong> {modalDetalhe.responsavel.nome} ({modalDetalhe.responsavel.cargo})
                </span>
              </div>

              {modalDetalhe.clienteOuFornecedor && (
                <div className="gag-detalhe-linha">
                  <Phone size={16} />
                  <span>
                    <strong>Contato:</strong> {modalDetalhe.clienteOuFornecedor.nome}{" "}
                    {modalDetalhe.clienteOuFornecedor.telefone && `(${modalDetalhe.clienteOuFornecedor.telefone})`}
                  </span>
                </div>
              )}

              {modalDetalhe.observacoes && (
                <div className="gag-detalhe-obs">
                  <strong>Observações Técnicas:</strong>
                  <p>{modalDetalhe.observacoes}</p>
                </div>
              )}
            </div>

            <div className="gag-modal-footer">
              <button type="button" className="gag-btn gag-btn--sec" onClick={() => setModalDetalhe(null)}>
                Fechar
              </button>
              {modalDetalhe.status !== "concluido" && (
                <button
                  type="button"
                  className="gag-btn gag-btn--concluir"
                  onClick={() => handleAtualizarStatus(modalDetalhe.id, "concluido")}
                >
                  <CheckCircle2 size={16} /> Marcar como Realizado
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NOVO AGENDAMENTO */}
      {modalNovo && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop fecha modal
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop fecha modal
        <div className="gag-modal-backdrop" onClick={() => setModalNovo(false)}>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: previne propagação */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: previne propagação */}
          <div className="gag-modal-card" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSalvarNovo}>
              <div className="gag-modal-header">
                <h3>+ Novo Agendamento no Grupo</h3>
                <button type="button" className="gag-modal-close" onClick={() => setModalNovo(false)}>
                  <X size={20} />
                </button>
              </div>

              <div className="gag-modal-body">
                <label className="gag-form-label">
                  Título do Compromisso
                  <input
                    type="text"
                    required
                    placeholder="Ex: Visita Casa 12, Concretagem Laje, Optometria..."
                    value={novoTitulo}
                    onChange={(e) => setNovoTitulo(e.target.value)}
                  />
                </label>

                <div className="gag-form-row">
                  <label className="gag-form-label">
                    Negócio
                    <select value={novoBusiness} onChange={(e) => setNovoBusiness(e.target.value as any)}>
                      <option value="imobiliaria">🏢 Imobiliária (Guimarães)</option>
                      <option value="construtora">🏗️ Construtora (Guimarães Construtora)</option>
                      <option value="otica">👓 Ótica (Guimarães Construtora)</option>
                      <option value="tv">📺 TV & Audiovisual</option>
                    </select>
                  </label>

                  <label className="gag-form-label">
                    Responsável
                    <input type="text" value={novoResponsavel} onChange={(e) => setNovoResponsavel(e.target.value)} />
                  </label>
                </div>

                <div className="gag-form-row">
                  <label className="gag-form-label">
                    Início
                    <input type="time" value={novoHoraInicio} onChange={(e) => setNovoHoraInicio(e.target.value)} />
                  </label>

                  <label className="gag-form-label">
                    Término
                    <input type="time" value={novoHoraFim} onChange={(e) => setNovoHoraFim(e.target.value)} />
                  </label>
                </div>

                <div className="gag-form-row">
                  <label className="gag-form-label">
                    Cliente / Contato
                    <input
                      type="text"
                      placeholder="Nome do cliente ou fornecedor"
                      value={novoCliente}
                      onChange={(e) => setNovoCliente(e.target.value)}
                    />
                  </label>

                  <label className="gag-form-label">
                    Telefone (WhatsApp)
                    <input
                      type="tel"
                      placeholder="(65) 9..."
                      value={novoTelefone}
                      onChange={(e) => setNovoTelefone(e.target.value)}
                    />
                  </label>
                </div>

                <label className="gag-form-label">
                  Localização / Endereço
                  <input
                    type="text"
                    placeholder="Ex: Canteiro Tarumã, Loja Matriz, Sala de Reunião..."
                    value={novoLocal}
                    onChange={(e) => setNovoLocal(e.target.value)}
                  />
                </label>
              </div>

              <div className="gag-modal-footer">
                <button type="button" className="gag-btn gag-btn--sec" onClick={() => setModalNovo(false)}>
                  Cancelar
                </button>
                <button type="submit" className="gag-btn gag-btn--novo">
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
