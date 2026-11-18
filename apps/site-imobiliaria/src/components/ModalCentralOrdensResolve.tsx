import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  Filter,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sun,
  Truck,
  User,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";
import { type AgendamentoOsResolve, carregarOrdensServico } from "../lib/resolveStorage";
import { gerarRotaAtendimentoResolve } from "../lib/whatsappFila";
import { dispararWhatsappConfirmacao, dispararWhatsappLembreteMatinal } from "../lib/whatsappResolve";
import CertificadoGarantiaA4Modal from "./CertificadoGarantiaA4Modal";
import ModalCheckoutPagamentos from "./ModalCheckoutPagamentos";

interface ModalCentralOrdensResolveProps {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirNovoAgendamento?: () => void;
}

export default function ModalCentralOrdensResolve({
  aberto,
  aoFechar,
  aoAbrirNovoAgendamento,
}: ModalCentralOrdensResolveProps) {
  const [ordens, setOrdens] = useState<AgendamentoOsResolve[]>(() => carregarOrdensServico());
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [dataFiltro, setDataFiltro] = useState<string>(() => {
    const hoje = new Date();
    return hoje.toISOString().split("T")[0]!;
  });
  const [enviandoWhatsId, setEnviandoWhatsId] = useState<string | null>(null);
  const [mensagemToast, setMensagemToast] = useState<string | null>(null);
  const [disparandoLote, setDisparandoLote] = useState(false);

  // Modais auxiliares
  const [osSelecionadaCertificado, setOsSelecionadaCertificado] = useState<AgendamentoOsResolve | null>(null);
  const [osSelecionadaCheckout, setOsSelecionadaCheckout] = useState<AgendamentoOsResolve | null>(null);

  const exibirToast = (msg: string) => {
    setMensagemToast(msg);
    setTimeout(() => setMensagemToast(null), 4500);
  };

  const recarregar = () => {
    setOrdens(carregarOrdensServico());
  };

  // Filtragem de agendamentos
  const ordensFiltradas = useMemo(() => {
    return ordens.filter((os) => {
      // Filtro de busca textual
      const termo = busca.toLowerCase().trim();
      const bateTexto =
        !termo ||
        os.numeroOs.toLowerCase().includes(termo) ||
        os.protocolo.toLowerCase().includes(termo) ||
        os.clienteNome.toLowerCase().includes(termo) ||
        os.clienteTelefone.includes(termo) ||
        os.bairro.toLowerCase().includes(termo) ||
        os.tecnicoAlocado?.nome?.toLowerCase().includes(termo) ||
        os.servicos.some((s) => s.titulo.toLowerCase().includes(termo));

      if (!bateTexto) return false;

      // Filtro por status / data
      if (filtroStatus === "hoje") {
        return os.dataAgendada === dataFiltro;
      }
      if (filtroStatus !== "todos") {
        return os.status === filtroStatus;
      }
      return true;
    });
  }, [ordens, busca, filtroStatus, dataFiltro]);

  // Agendamentos programados para hoje
  const ordensDeHoje = useMemo(() => {
    return ordens.filter((os) => os.dataAgendada === dataFiltro);
  }, [ordens, dataFiltro]);

  const ordensDeHojeSemLembrete = useMemo(() => {
    return ordensDeHoje.filter((os) => !(os.lembreteMatinalEnviado && os.lembreteMatinalEnvioId));
  }, [ordensDeHoje]);

  // Disparo individual de confirmação de agendamento via WhatsApp
  const handleEnviarConfirmacao = async (os: AgendamentoOsResolve) => {
    setEnviandoWhatsId(`conf-${os.id}`);
    try {
      const resp = await dispararWhatsappConfirmacao(os);
      if (resp.sucesso) {
        recarregar();
        exibirToast(`✅ WhatsApp de confirmação enviado para ${os.clienteNome}!`);
      } else {
        exibirToast(`⚠️ ${resp.erro || "Não foi possível confirmar o envio. Verifique o atendimento."}`);
      }
    } catch (_e) {
      exibirToast("⚠️ Não foi possível confirmar o envio. Verifique o atendimento antes de tentar novamente.");
    } finally {
      setEnviandoWhatsId(null);
    }
  };

  // Disparo individual de lembrete matinal via WhatsApp
  const handleEnviarLembreteMatinal = async (os: AgendamentoOsResolve) => {
    setEnviandoWhatsId(`mat-${os.id}`);
    try {
      const resp = await dispararWhatsappLembreteMatinal(os);
      if (resp.sucesso) {
        recarregar();
        exibirToast(`☀️ Lembrete matinal enviado com sucesso para ${os.clienteNome}!`);
      } else {
        exibirToast(
          `⚠️ Falha ao enviar o lembrete de ${os.clienteNome}. ${resp.erro || "Verifique o atendimento antes de tentar novamente."}`,
        );
      }
    } catch (_e) {
      exibirToast(`⚠️ Falha ao enviar o lembrete de ${os.clienteNome}. Tente novamente.`);
    } finally {
      setEnviandoWhatsId(null);
    }
  };

  // Disparo em lote de lembretes matinais para todos os clientes de hoje
  const handleDispararTodosLembretesMatinaisHoje = async () => {
    if (ordensDeHoje.length === 0) {
      alert("Nenhum agendamento programado para a data selecionada.");
      return;
    }
    setDisparandoLote(true);
    let enviados = 0;
    let falhas = 0;
    let motivoFalha: string | undefined;
    for (const os of ordensDeHoje) {
      try {
        const resp = await dispararWhatsappLembreteMatinal(os);
        if (resp.sucesso) enviados++;
        else {
          falhas++;
          motivoFalha ??= resp.erro;
        }
      } catch (_e) {
        falhas++;
      }
    }
    if (enviados > 0) recarregar();
    setDisparandoLote(false);
    exibirToast(
      falhas > 0
        ? `⚠️ ${enviados} lembrete(s) enviado(s); ${falhas} falha(s).${motivoFalha ? ` ${motivoFalha}` : ""}`
        : `☀️ Sucesso! ${enviados} lembrete(s) matinais enviados para os clientes de hoje.`,
    );
  };

  if (!aberto) return null;

  return (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9990,
          background: "rgba(15, 23, 42, 0.82)",
          backdropFilter: "blur(6px)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "16px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            width: "100%",
            maxWidth: "1240px",
            height: "92vh",
            display: "flex",
            flexDirection: "column",
            boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
            overflow: "hidden",
            border: "1px solid #cbd5e1",
          }}
        >
          {/* HEADER DA CENTRAL */}
          <div
            style={{
              padding: "18px 24px",
              background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0369a1 100%)",
              color: "#ffffff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  background: "rgba(255,255,255,0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Calendar size={24} color="#38bdf8" />
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h2 style={{ fontSize: "18px", fontWeight: 900, margin: 0, letterSpacing: "-0.01em" }}>
                    <span style={{ color: "#ffffff" }}>Central de Agendamentos & Ordens de Serviço (OS)</span>
                  </h2>
                  <span
                    style={{
                      background: "#38bdf8",
                      color: "#0c4a6e",
                      fontSize: "11px",
                      fontWeight: 900,
                      padding: "2px 8px",
                      borderRadius: "12px",
                    }}
                  >
                    {ordens.length} Registradas
                  </span>
                </div>
                <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#e0f2fe" }}>
                  Gestão integrada de atendimentos presenciais em Tangará da Serra (MT), automação de WhatsApp e
                  lembretes matinais
                </p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {aoAbrirNovoAgendamento && (
                <button
                  type="button"
                  onClick={() => {
                    aoFechar();
                    aoAbrirNovoAgendamento();
                  }}
                  style={{
                    background: "#16a34a",
                    color: "#ffffff",
                    border: "none",
                    padding: "9px 16px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 4px 12px rgba(22,163,74,0.3)",
                  }}
                >
                  <Plus size={16} /> Novo Agendamento (Atendente)
                </button>
              )}

              <button
                type="button"
                onClick={recarregar}
                title="Recarregar Ordens"
                style={{
                  background: "rgba(255,255,255,0.12)",
                  color: "#ffffff",
                  border: "none",
                  padding: "9px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <RefreshCw size={16} />
              </button>

              <button
                type="button"
                onClick={aoFechar}
                style={{
                  background: "rgba(255,255,255,0.15)",
                  color: "#ffffff",
                  border: "none",
                  padding: "9px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* MENSAGEM TOAST INLINE */}
          {mensagemToast && (
            <div
              style={{
                background: "#065f46",
                color: "#ecfdf5",
                padding: "10px 20px",
                fontSize: "13px",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <CheckCircle2 size={16} color="#34d399" />
              <span>{mensagemToast}</span>
            </div>
          )}

          {/* CARD DESTAQUE: AUTOMAÇÃO MATINAL DE LEMBRETES NO DIA DO AGENDAMENTO */}
          <div
            style={{
              padding: "14px 20px",
              background: "#eff6ff",
              borderBottom: "1px solid #bfdbfe",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "8px",
                  background: "#fef08a",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Sun size={20} color="#ca8a04" />
              </div>
              <div>
                <div style={{ fontSize: "13px", fontWeight: 800, color: "#1e3a8a" }}>
                  Disparo Matinal de WhatsApp · Confirmação no Dia da Agenda
                </div>
                <div style={{ fontSize: "12px", color: "#3b82f6" }}>
                  Data Selecionada: <strong>{dataFiltro.split("-").reverse().join("/")}</strong> ·{" "}
                  <strong>{ordensDeHoje.length}</strong> agendamento(s) hoje ({ordensDeHojeSemLembrete.length}{" "}
                  pendente(s) de lembrete matinal)
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <input
                type="date"
                value={dataFiltro}
                onChange={(e) => setDataFiltro(e.target.value)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #93c5fd",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#1e3a8a",
                  background: "#ffffff",
                }}
              />

              <button
                type="button"
                onClick={handleDispararTodosLembretesMatinaisHoje}
                disabled={disparandoLote || ordensDeHoje.length === 0}
                style={{
                  background: ordensDeHoje.length > 0 ? "#2563eb" : "#94a3b8",
                  color: "#ffffff",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: ordensDeHoje.length > 0 ? "pointer" : "not-allowed",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 2px 8px rgba(37,99,235,0.25)",
                }}
              >
                <Sun size={15} />
                {disparandoLote
                  ? "Enviando Lembretes..."
                  : `Disparar Lembretes Matinais de Hoje (${ordensDeHoje.length})`}
              </button>
            </div>
          </div>

          {/* BARRA DE FILTROS E BUSCA */}
          <div
            style={{
              padding: "12px 20px",
              background: "#f8fafc",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            {/* Campo de Busca */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "6px 12px",
                width: "100%",
                maxWidth: "380px",
              }}
            >
              <Search size={16} color="#64748b" />
              <input
                type="text"
                placeholder="Buscar por OS, cliente, telefone, bairro ou técnico..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  fontSize: "13px",
                  width: "100%",
                }}
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                >
                  <X size={14} color="#64748b" />
                </button>
              )}
            </div>

            {/* Filtros por Status */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <span
                style={{
                  fontSize: "12px",
                  color: "#64748b",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Filter size={13} /> Filtrar:
              </span>
              {[
                { id: "todos", label: "Todas" },
                { id: "hoje", label: `Hoje (${ordensDeHoje.length})` },
                { id: "agendado_online", label: "Agendadas" },
                { id: "tecnico_alocado", label: "Técnico Alocado" },
                { id: "em_execucao", label: "Em Execução" },
                { id: "concluido", label: "Concluídas" },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setFiltroStatus(btn.id)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: filtroStatus === btn.id ? "1px solid #0284c7" : "1px solid #cbd5e1",
                    background: filtroStatus === btn.id ? "#0284c7" : "#ffffff",
                    color: filtroStatus === btn.id ? "#ffffff" : "#334155",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* LISTA DE ORDENS DE SERVIÇO */}
          <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
            {ordensFiltradas.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "48px 20px",
                  color: "#64748b",
                }}
              >
                <Calendar size={48} color="#cbd5e1" style={{ margin: "0 auto 12px" }} />
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#1e293b", margin: "0 0 6px" }}>
                  Nenhuma ordem de serviço encontrada
                </h3>
                <p style={{ fontSize: "13px", margin: 0 }}>
                  Ajuste o termo da busca ou selecione outro filtro para visualizar os agendamentos.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {ordensFiltradas.map((os) => {
                  const dataFormatada = os.dataAgendada.includes("-")
                    ? os.dataAgendada.split("-").reverse().join("/")
                    : os.dataAgendada;
                  const eHoje = os.dataAgendada === dataFiltro;

                  return (
                    <div
                      key={os.id}
                      style={{
                        background: "#ffffff",
                        border: eHoje ? "2px solid #38bdf8" : "1px solid #e2e8f0",
                        borderRadius: "12px",
                        padding: "16px",
                        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      {/* Linha 1: OS, Protocolo, Status e Badges */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "8px",
                          borderBottom: "1px solid #f1f5f9",
                          paddingBottom: "10px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span
                            style={{
                              background: "#0f172a",
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 900,
                              padding: "4px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            {os.numeroOs}
                          </span>
                          <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 700 }}>
                            Protocolo: <strong>{os.protocolo}</strong>
                          </span>
                          {os.origemAgendamento === "atendente_balcao" && (
                            <span
                              style={{
                                background: "#fef3c7",
                                color: "#b45309",
                                fontSize: "10px",
                                fontWeight: 800,
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              Balcão / Atendente
                            </span>
                          )}
                          {eHoje && (
                            <span
                              style={{
                                background: "#dbeafe",
                                color: "#1d4ed8",
                                fontSize: "10px",
                                fontWeight: 900,
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              AGENDAMENTO DE HOJE
                            </span>
                          )}
                        </div>

                        {/* Status da OS */}
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              background:
                                os.status === "concluido"
                                  ? "#dcfce7"
                                  : os.status === "em_execucao"
                                    ? "#fef9c3"
                                    : "#e0f2fe",
                              color:
                                os.status === "concluido"
                                  ? "#166534"
                                  : os.status === "em_execucao"
                                    ? "#854d0e"
                                    : "#075985",
                              fontSize: "11px",
                              fontWeight: 800,
                              padding: "3px 8px",
                              borderRadius: "6px",
                              textTransform: "uppercase",
                            }}
                          >
                            ● {os.status.replace("_", " ")}
                          </span>

                          <span style={{ fontSize: "14px", fontWeight: 900, color: "#0f172a" }}>
                            {reais(os.valorTotal)}
                          </span>
                        </div>
                      </div>

                      {/* Linha 2: Dados do Cliente, Localização, Data e Serviços */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                          gap: "12px",
                          fontSize: "12px",
                          color: "#334155",
                        }}
                      >
                        {/* Cliente */}
                        <div>
                          <div
                            style={{ fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 5 }}
                          >
                            <User size={14} color="#0284c7" /> {os.clienteNome}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3 }}>
                            <Phone size={13} color="#16a34a" />
                            <span style={{ color: "#16a34a", fontWeight: 700 }}>{os.clienteTelefone}</span>
                          </div>
                        </div>

                        {/* Endereço Tangará da Serra */}
                        <div>
                          <div
                            style={{ fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 5 }}
                          >
                            <MapPin size={14} color="#ef4444" /> {os.bairro} (Tangará da Serra)
                          </div>
                          <div style={{ color: "#64748b", marginTop: 3 }}>
                            {os.endereco}
                            {os.numero ? `, Nº ${os.numero}` : ""}
                            {os.cep ? ` · CEP: ${os.cep}` : ""}
                          </div>
                        </div>

                        {/* Data e Horário */}
                        <div>
                          <div
                            style={{ fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 5 }}
                          >
                            <Clock size={14} color="#f59e0b" /> {dataFormatada} · {os.slotHorario}
                          </div>
                          <div style={{ color: "#64748b", marginTop: 3 }}>
                            Turno: {os.turno?.toUpperCase()} · Prioridade: {os.urgencia}
                          </div>
                        </div>

                        {/* Técnico e Viatura */}
                        <div>
                          <div
                            style={{ fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 5 }}
                          >
                            <Truck size={14} color="#6366f1" /> {os.tecnicoAlocado?.nome || "Márcio Roberto Silva"}
                          </div>
                          <div style={{ color: "#64748b", marginTop: 3 }}>
                            {os.tecnicoAlocado?.veiculo || "Saveiro Robust Oficial (QBO-3C45)"}
                          </div>
                        </div>
                      </div>

                      {/* Serviços */}
                      <div
                        style={{
                          background: "#f8fafc",
                          borderRadius: "8px",
                          padding: "8px 12px",
                          fontSize: "12px",
                        }}
                      >
                        <span style={{ fontWeight: 800, color: "#475569" }}>Serviços Solicitados: </span>
                        {os.servicos.map((s) => s.titulo).join(" · ")}
                      </div>

                      {/* Linha 3: Status de WhatsApp e Botões de Ação */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "10px",
                          borderTop: "1px solid #f1f5f9",
                          paddingTop: "10px",
                        }}
                      >
                        {/* Status dos envios de WhatsApp */}
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          {/* Confirmação */}
                          {os.whatsappConfirmacaoEnviado && os.whatsappConfirmacaoEnvioId ? (
                            <span
                              style={{
                                background: "#dcfce7",
                                color: "#166534",
                                fontSize: "11px",
                                fontWeight: 800,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <CheckCircle2 size={12} color="#16a34a" /> WhatsApp Confirmação Enviado
                              {os.whatsappConfirmacaoDataHora ? ` (${os.whatsappConfirmacaoDataHora})` : ""}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEnviarConfirmacao(os)}
                              disabled={enviandoWhatsId === `conf-${os.id}`}
                              style={{
                                background: "#ffffff",
                                color: "#16a34a",
                                border: "1px solid #16a34a",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: 800,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Send size={11} />{" "}
                              {enviandoWhatsId === `conf-${os.id}` ? "Enviando..." : "Enviar Confirmação WhatsApp"}
                            </button>
                          )}

                          {/* Lembrete Matinal */}
                          {os.lembreteMatinalEnviado && os.lembreteMatinalEnvioId ? (
                            <span
                              style={{
                                background: "#fef08a",
                                color: "#854d0e",
                                fontSize: "11px",
                                fontWeight: 800,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Sun size={12} color="#ca8a04" /> Lembrete Matinal Enviado
                              {os.lembreteMatinalDataHora ? ` (${os.lembreteMatinalDataHora})` : ""}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEnviarLembreteMatinal(os)}
                              disabled={enviandoWhatsId === `mat-${os.id}`}
                              style={{
                                background: "#ffffff",
                                color: "#d97706",
                                border: "1px solid #d97706",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: 800,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Sun size={11} />{" "}
                              {enviandoWhatsId === `mat-${os.id}` ? "Enviando..." : "Disparar Lembrete Matinal"}
                            </button>
                          )}
                        </div>

                        {/* Botões de Ação na OS */}
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          {/* Abrir atendimento Resolve interno */}
                          <a
                            href={gerarRotaAtendimentoResolve(os.id)}
                            aria-label={`Abrir atendimento interno de ${os.clienteNome}`}
                            style={{
                              background: "#16a34a",
                              color: "#ffffff",
                              padding: "5px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <MessageCircle size={13} /> Atendimento Resolve
                          </a>

                          {/* Pagar Online / Checkout */}
                          <button
                            type="button"
                            onClick={() => setOsSelecionadaCheckout(os)}
                            style={{
                              background: "#0284c7",
                              color: "#ffffff",
                              border: "none",
                              padding: "5px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <CreditCard size={13} /> Pagar Online
                          </button>

                          {/* Certificado de Garantia 90 Dias */}
                          <button
                            type="button"
                            onClick={() => setOsSelecionadaCertificado(os)}
                            style={{
                              background: "#0f172a",
                              color: "#ffffff",
                              border: "none",
                              padding: "5px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <FileCheck2 size={13} /> Certificado 90 Dias
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL DE CERTIFICADO DE GARANTIA 90 DIAS */}
      {osSelecionadaCertificado && (
        <CertificadoGarantiaA4Modal os={osSelecionadaCertificado} aoFechar={() => setOsSelecionadaCertificado(null)} />
      )}

      {/* MODAL DE CHECKOUT DE PAGAMENTO */}
      {osSelecionadaCheckout && (
        <ModalCheckoutPagamentos
          aberto={true}
          aoFechar={() => setOsSelecionadaCheckout(null)}
          ordemServicoId={osSelecionadaCheckout.id}
          numeroOs={osSelecionadaCheckout.numeroOs}
          clienteNome={osSelecionadaCheckout.clienteNome}
          clienteTelefone={osSelecionadaCheckout.clienteTelefone}
          valorTotal={osSelecionadaCheckout.valorTotal}
          aoConcluirPagamento={() => {
            exibirToast(`Pagamento da ${osSelecionadaCheckout.numeroOs} registrado com sucesso!`);
            setOsSelecionadaCheckout(null);
            recarregar();
          }}
        />
      )}
    </>
  );
}
