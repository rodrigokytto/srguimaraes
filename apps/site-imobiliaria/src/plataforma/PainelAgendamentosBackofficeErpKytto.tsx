import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import CertificadoGarantiaA4Modal from "../components/CertificadoGarantiaA4Modal";
import ModalAgendamentoAtendente from "../components/ModalAgendamentoAtendente";
import { reais } from "../lib/formato";
import {
  type AgendamentoOsResolve,
  carregarOrdensServico,
  sincronizarOrdensServicoComBackend,
} from "../lib/resolveStorage";
import { gerarRotaAtendimentoResolve } from "../lib/whatsappFila";
import { dispararWhatsappLembreteMatinal } from "../lib/whatsappResolve";

interface PainelAgendamentosBackofficeErpKyttoProps {
  exibirToast?: (msg: string) => void;
}

export default function PainelAgendamentosBackofficeErpKytto({
  exibirToast,
}: PainelAgendamentosBackofficeErpKyttoProps) {
  const [ordens, setOrdens] = useState<AgendamentoOsResolve[]>([]);
  const [busca, setBusca] = useState("");
  const [filtroTurno, setFiltroTurno] = useState<string>("todos");
  const [filtroStatus, _setFiltroStatus] = useState<string>("todos");
  const [modalAtendenteAberto, setModalAtendenteAberto] = useState(false);
  const [osCertificado, setOsCertificado] = useState<AgendamentoOsResolve | null>(null);
  const [_osCheckout, _setOsCheckout] = useState<AgendamentoOsResolve | null>(null);
  const [enviandoLote, setEnviandoLote] = useState(false);

  const hojeIso = new Date().toISOString().split("T")[0]!;

  const recarregar = () => {
    setOrdens(carregarOrdensServico());
    sincronizarOrdensServicoComBackend().then((lista) => {
      if (lista && lista.length > 0) setOrdens(lista);
    });
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial
  useEffect(() => {
    recarregar();
  }, []);

  const ordensHoje = ordens.filter(
    (o) => o.dataAgendada === hojeIso || o.dataAgendada === "16/11/2026" || o.dataAgendada === "2026-11-16",
  );

  const ordensFiltradas = ordens.filter((o) => {
    const matchBusca =
      !busca.trim() ||
      o.clienteNome.toLowerCase().includes(busca.toLowerCase()) ||
      o.numeroOs.toLowerCase().includes(busca.toLowerCase()) ||
      o.protocolo.toLowerCase().includes(busca.toLowerCase()) ||
      o.clienteTelefone.includes(busca) ||
      o.bairro.toLowerCase().includes(busca.toLowerCase()) ||
      o.tecnicoAlocado?.nome?.toLowerCase().includes(busca.toLowerCase());

    const matchTurno = filtroTurno === "todos" || o.turno === filtroTurno;
    const matchStatus = filtroStatus === "todos" || o.status === filtroStatus;

    return matchBusca && matchTurno && matchStatus;
  });

  const handleDispararLembrete = async (os: AgendamentoOsResolve) => {
    try {
      const resp = await dispararWhatsappLembreteMatinal(os);
      if (resp.sucesso) {
        if (exibirToast) exibirToast(`Lembrete matinal enviado para ${os.clienteNome}!`);
        recarregar();
      } else if (exibirToast) {
        exibirToast(
          `Falha ao enviar o lembrete de ${os.clienteNome}. ${resp.erro || "Verifique o atendimento antes de tentar novamente."}`,
        );
      }
    } catch {
      if (exibirToast) exibirToast(`Falha ao enviar o lembrete de ${os.clienteNome}. Tente novamente.`);
    }
  };

  const handleDispararLoteHoje = async () => {
    if (ordensHoje.length === 0) {
      alert("Nenhuma ordem agendada para hoje.");
      return;
    }
    setEnviandoLote(true);
    let enviados = 0;
    let falhas = 0;
    let motivoFalha: string | undefined;
    for (const os of ordensHoje) {
      try {
        const resp = await dispararWhatsappLembreteMatinal(os);
        if (resp.sucesso) enviados++;
        else {
          falhas++;
          motivoFalha ??= resp.erro;
        }
      } catch {
        falhas++;
      }
    }
    setEnviandoLote(false);
    if (exibirToast) {
      exibirToast(
        falhas > 0
          ? `${enviados} lembrete(s) enviado(s); ${falhas} falha(s).${motivoFalha ? ` ${motivoFalha}` : ""}`
          : `${enviados} lembretes matinais disparados com sucesso!`,
      );
    }
    if (enviados > 0) recarregar();
  };

  const totalFaturamentoHoje = ordensHoje.reduce((acc, o) => acc + o.valorTotal, 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* CABEÇALHO DO BACKOFFICE DE AGENDAMENTOS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          padding: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "10px",
              background: "#e0f2fe",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CalendarDays size={24} color="#0284c7" />
          </div>
          <div>
            <h2 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
              Central de Agendamentos & Escala Operacional (Backoffice)
            </h2>
            <p style={{ margin: "3px 0 0", color: "#64748b", fontSize: "13px" }}>
              Gestão integrada da agenda da frota de Tangará da Serra (MT), alocação de técnicos e automação de
              lembretes matinais
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleDispararLoteHoje}
            disabled={enviandoLote}
            style={{
              background: "#0284c7",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "10px 18px",
              fontWeight: 700,
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: enviandoLote ? "not-allowed" : "pointer",
              boxShadow: "0 2px 8px rgba(2,132,199,0.25)",
            }}
          >
            <Sun size={16} />
            {enviandoLote ? "Disparando..." : `Disparar Lembretes de Hoje (${ordensHoje.length})`}
          </button>

          <button
            type="button"
            onClick={() => setModalAtendenteAberto(true)}
            style={{
              background: "#16a34a",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "10px 18px",
              fontWeight: 800,
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
            }}
          >
            <Plus size={16} />
            Novo Agendamento (Balcão)
          </button>
        </div>
      </div>

      {/* MÉTRICAS EM TEMPO REAL */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px" }}>
        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>AGENDAMENTOS HOJE</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0284c7", margin: "4px 0" }}>
            {ordensHoje.length}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b" }}>Atendimentos confirmados</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>FATURAMENTO HOJE</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#16a34a", margin: "4px 0" }}>
            {reais(totalFaturamentoHoje)}
          </div>
          <div style={{ fontSize: "11px", color: "#16a34a" }}>Serviços + Deslocamento</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>TÉCNICOS NA FROTA TGA</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>4 Viaturas</div>
          <div style={{ fontSize: "11px", color: "#0284c7" }}>Saveiro, Strada & Fiorino</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>TOTAL NA BASE RESOLVE</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#8b5cf6", margin: "4px 0" }}>{ordens.length} OS</div>
          <div style={{ fontSize: "11px", color: "#64748b" }}>Histórico completo</div>
        </div>
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          padding: "16px 20px",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
          <Search
            size={16}
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por cliente, OS, protocolo, técnico ou bairro..."
            style={{
              width: "100%",
              padding: "9px 12px 9px 36px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>Turno:</span>
          {[
            { id: "todos", label: "Todos" },
            { id: "manha", label: "Manhã" },
            { id: "tarde", label: "Tarde" },
            { id: "noite", label: "Plantão" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFiltroTurno(t.id)}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: `1px solid ${filtroTurno === t.id ? "#0284c7" : "#cbd5e1"}`,
                background: filtroTurno === t.id ? "#0284c7" : "#ffffff",
                color: filtroTurno === t.id ? "#ffffff" : "#475569",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* LISTA / GRADE DE AGENDAMENTOS */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {ordensFiltradas.length === 0 ? (
          <div
            style={{
              background: "#ffffff",
              padding: "40px",
              borderRadius: "12px",
              textAlign: "center",
              color: "#64748b",
            }}
          >
            Nenhum agendamento encontrado para o filtro selecionado.
          </div>
        ) : (
          ordensFiltradas.map((os) => {
            const dataFmt = os.dataAgendada.includes("-")
              ? os.dataAgendada.split("-").reverse().join("/")
              : os.dataAgendada;

            return (
              <div
                key={os.id}
                style={{
                  background: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  padding: "18px 22px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                }}
              >
                {/* LADO ESQUERDO: OS & CLIENTE */}
                <div style={{ minWidth: "260px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span
                      style={{
                        background: "#091e3a",
                        color: "#ffffff",
                        fontWeight: 900,
                        fontSize: "12px",
                        padding: "2px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      {os.numeroOs}
                    </span>
                    <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>
                      Protocolo: {os.protocolo}
                    </span>
                    {os.origemAgendamento === "atendente_balcao" && (
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          background: "#e0f2fe",
                          color: "#0369a1",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        Balcão ({os.atendenteNome || "Atendente"})
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>{os.clienteNome}</div>
                  <div style={{ fontSize: "12px", color: "#475569", marginTop: "2px" }}>
                    WhatsApp: <strong>{os.clienteTelefone}</strong> · Tangará da Serra (MT)
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                    <MapPin size={12} style={{ display: "inline", marginRight: 3 }} />
                    {os.endereco}
                    {os.numero ? `, Nº ${os.numero}` : ""} - {os.bairro}
                  </div>
                </div>

                {/* CENTRO: DATA, HORÁRIO & TÉCNICO */}
                <div style={{ minWidth: "220px" }}>
                  <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>
                    <Calendar size={13} style={{ display: "inline", marginRight: 4, color: "#0284c7" }} />
                    {dataFmt} ({os.slotHorario})
                  </div>
                  <div style={{ fontSize: "12px", color: "#334155", marginTop: "3px" }}>
                    Turno: <strong>{os.turno.toUpperCase()}</strong> | Viatura:{" "}
                    <strong>{os.tecnicoAlocado?.veiculo || "Saveiro Cross"}</strong>
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                    Técnico: <strong>{os.tecnicoAlocado?.nome || "Márcio Silva"}</strong>
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: 900, color: "#16a34a", marginTop: "4px" }}>
                    Valor Total: {reais(os.valorTotal)}
                  </div>
                </div>

                {/* DIREITA: STATUS & AÇÕES */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {os.whatsappConfirmacaoEnviado && os.whatsappConfirmacaoEnvioId && (
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#dcfce7",
                          color: "#166534",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <CheckCircle2 size={12} /> WhatsApp Confirmado
                      </span>
                    )}
                    {os.lembreteMatinalEnviado && os.lembreteMatinalEnvioId && (
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#fef3c7",
                          color: "#b45309",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Sun size={12} /> Lembrete Matinal Enviado
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      onClick={() => handleDispararLembrete(os)}
                      style={{
                        background: "#f8fafc",
                        color: "#0f172a",
                        border: "1px solid #cbd5e1",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Sun size={13} color="#f59e0b" />
                      Lembrete Matinal
                    </button>

                    <a
                      href={gerarRotaAtendimentoResolve(os.id)}
                      aria-label={`Abrir atendimento interno de ${os.clienteNome}`}
                      style={{
                        background: "#16a34a",
                        color: "#ffffff",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <MessageCircle size={13} />
                      Atendimento Resolve
                    </a>

                    <button
                      type="button"
                      onClick={() => setOsCertificado(os)}
                      style={{
                        background: "#091e3a",
                        color: "#ffffff",
                        border: "none",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <ShieldCheck size={13} color="#38bdf8" />
                      Certificado A4
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAIS INTEGRADOS */}
      <ModalAgendamentoAtendente
        aberto={modalAtendenteAberto}
        aoFechar={() => setModalAtendenteAberto(false)}
        aoSucesso={(nova) => {
          if (exibirToast) exibirToast(`Agendamento ${nova.numeroOs} emitido com sucesso!`);
          recarregar();
        }}
      />

      {osCertificado && (
        <CertificadoGarantiaA4Modal
          aberto={!!osCertificado}
          aoFechar={() => setOsCertificado(null)}
          ordemServico={osCertificado}
        />
      )}
    </div>
  );
}
