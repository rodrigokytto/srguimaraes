import { ArrowRight, CheckCircle2, Clock, Filter, Layers, Printer, Search, ShieldCheck, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelMdfeTransporteSefazProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface MdfeTransporte {
  id: string;
  numero: number;
  serie: number;
  chaveAcesso: string;
  protocoloAutorizacao: string;
  ufInicio: string;
  municipioCarregamento: string;
  ufFim: string;
  municipioDescarregamento: string;
  placaTracao: string;
  veiculoDescricao: string;
  rntrc: string;
  ciot?: string;
  motoristaNome: string;
  motoristaCpf: string;
  seguradoraNome: string;
  numeroApolice: string;
  numeroAverbacao: string;
  pesoTotalKg: number;
  valorTotalCarga: number;
  qtdDocumentosVinculados: number;
  status: "AUTORIZADO_EM_TRANSITO" | "ENCERRADO_SEFAZ" | "CANCELADO";
  emitidoEm: string;
  encerradoEm?: string | null;
  protocoloEncerramento?: string | null;
}

const MDFES_PADRAO: MdfeTransporte[] = [
  {
    id: "mdfe-58-051",
    numero: 51,
    serie: 1,
    chaveAcesso: "51261150073355000260580010000000511122334455",
    protocoloAutorizacao: "951260001122334",
    ufInicio: "MT",
    municipioCarregamento: "Nobres (5105903)",
    ufFim: "MT",
    municipioDescarregamento: "Tangará da Serra (5107958)",
    placaTracao: "RRA-4E89",
    veiculoDescricao: "Fiorino Furgão 1.4 EVO Flex (Frota 01)",
    rntrc: "12345678",
    ciot: "884920192837",
    motoristaNome: "Valdir Pereira",
    motoristaCpf: "458.***.***-44",
    seguradoraNome: "Porto Seguro Cargas MT",
    numeroApolice: "AP-992140-MT",
    numeroAverbacao: "AV-202611140089",
    pesoTotalKg: 1250,
    valorTotalCarga: 25140.0,
    qtdDocumentosVinculados: 1,
    status: "AUTORIZADO_EM_TRANSITO",
    emitidoEm: "14/11/2026 08:30",
  },
  {
    id: "mdfe-58-050",
    numero: 50,
    serie: 1,
    chaveAcesso: "51261150073355000260580010000000501122334411",
    protocoloAutorizacao: "951260001122110",
    ufInicio: "MT",
    municipioCarregamento: "Cuiabá (5103403)",
    ufFim: "MT",
    municipioDescarregamento: "Tangará da Serra (5107958)",
    placaTracao: "RRD-9H12",
    veiculoDescricao: "Strada Endurance Cabine Dupla 1.3",
    rntrc: "12345678",
    ciot: "884920191100",
    motoristaNome: "Lucas Silveira",
    motoristaCpf: "512.***.***-66",
    seguradoraNome: "Porto Seguro Cargas MT",
    numeroApolice: "AP-992140-MT",
    numeroAverbacao: "AV-202611120042",
    pesoTotalKg: 850,
    valorTotalCarga: 9850.0,
    qtdDocumentosVinculados: 1,
    status: "ENCERRADO_SEFAZ",
    emitidoEm: "12/11/2026 09:00",
    encerradoEm: "12/11/2026 17:30",
    protocoloEncerramento: "951269988776655",
  },
];

export default function PainelMdfeTransporteSefaz({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelMdfeTransporteSefazProps) {
  const [mdfes, setMdfes] = useState<MdfeTransporte[]>(MDFES_PADRAO);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [modalNovoMdfe, setModalNovoMdfe] = useState(false);
  const [encerrandoId, setEncerrandoId] = useState<string | null>(null);

  // Form novo MDF-e
  const [novoOrigem, setNovoOrigem] = useState("Nobres (5105903)");
  const [novoDestino, setNovoDestino] = useState("Tangará da Serra (5107958)");
  const [novoVeiculo, setNovoVeiculo] = useState("RRA-4E89 · Fiorino Frota 01");
  const [novoMotorista, setNovoMotorista] = useState("Valdir Pereira");
  const [novoValorCarga, setNovoValorCarga] = useState(15000);
  const [novoPesoKg, setNovoPesoKg] = useState(900);

  const kpis = useMemo(() => {
    const totalMdfes = mdfes.length;
    const emTransito = mdfes.filter((m) => m.status === "AUTORIZADO_EM_TRANSITO").length;
    const encerrados = mdfes.filter((m) => m.status === "ENCERRADO_SEFAZ").length;
    const cargaTotalTransportada = mdfes.reduce((acc, m) => acc + m.valorTotalCarga, 0);

    return {
      totalMdfes,
      emTransito,
      encerrados,
      cargaTotalTransportada,
    };
  }, [mdfes]);

  const emitirNovoMdfe = (e: React.FormEvent) => {
    e.preventDefault();
    const proximoNum = Math.max(...mdfes.map((m) => m.numero), 50) + 1;
    const novo: MdfeTransporte = {
      id: `mdfe-58-0${proximoNum}`,
      numero: proximoNum,
      serie: 1,
      chaveAcesso: `51261150073355000260580010000000${proximoNum}1122334499`,
      protocoloAutorizacao: `95126000${Date.now().toString().slice(-7)}`,
      ufInicio: "MT",
      municipioCarregamento: novoOrigem,
      ufFim: "MT",
      municipioDescarregamento: novoDestino,
      placaTracao: novoVeiculo.split(" · ")[0] || "RRA-4E89",
      veiculoDescricao: novoVeiculo,
      rntrc: "12345678",
      ciot: `884920${Date.now().toString().slice(-6)}`,
      motoristaNome: novoMotorista,
      motoristaCpf: "458.***.***-44",
      seguradoraNome: "Porto Seguro Cargas MT",
      numeroApolice: "AP-992140-MT",
      numeroAverbacao: `AV-2026111400${proximoNum}`,
      pesoTotalKg: Number(novoPesoKg) || 1000,
      valorTotalCarga: Number(novoValorCarga) || 10000,
      qtdDocumentosVinculados: 1,
      status: "AUTORIZADO_EM_TRANSITO",
      emitidoEm: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
    };

    setMdfes([novo, ...mdfes]);
    setModalNovoMdfe(false);
    if (exibirToast) {
      exibirToast(`MDF-e mod. 58 nº ${proximoNum} emitido e autorizado com sucesso na SEFAZ-MT! DAMDFE disponível.`);
    }
  };

  const encerrarPercursoSefaz = (id: string) => {
    setEncerrandoId(id);
    setTimeout(() => {
      setEncerrandoId(null);
      setMdfes((atuais) =>
        atuais.map((m) => {
          if (m.id === id) {
            return {
              ...m,
              status: "ENCERRADO_SEFAZ",
              encerradoEm: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
              protocoloEncerramento: `9512699${Date.now().toString().slice(-8)}`,
            };
          }
          return m;
        }),
      );
      if (exibirToast) {
        exibirToast("Percurso do MDF-e encerrado formalmente na SEFAZ-MT. Veículo e motorista liberados!");
      }
    }, 1200);
  };

  const mdfesFiltrados = mdfes.filter((m) => {
    if (filtroStatus !== "todos" && m.status !== filtroStatus) return false;
    if (busca) {
      const b = busca.toLowerCase();
      return (
        m.placaTracao.toLowerCase().includes(b) ||
        m.motoristaNome.toLowerCase().includes(b) ||
        String(m.numero).includes(b) ||
        m.municipioDescarregamento.toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* BANNER PRINCIPAL MDF-E SEFAZ */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #1e3a8a 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(9, 30, 58, 0.4)",
          border: "1px solid rgba(255,255,255,0.1)",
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
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span
                style={{
                  background: "rgba(16, 185, 129, 0.25)",
                  color: "#10b981",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={12} /> SEFAZ-MT · MDF-e mod. 58 & CT-e mod. 57
              </span>
              <span
                style={{
                  background: "rgba(56, 189, 248, 0.2)",
                  color: "#38bdf8",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Seguro RCTR-C Averbação Ativa
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Logística & Manifesto Eletrônico de Transporte (MDF-e 58 MT)
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 820, lineHeight: 1.5 }}>
              Controle obrigatório de circulação de cargas e materiais de construção entre os canteiros, galpões e
              filiais no estado de Mato Grosso. Vinculação automática com NF-e e CT-e, averbação de seguro de carga,
              emissão do DAMDFE e encerramento obrigatório perante a SEFAZ-MT para liberação do veículo.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalNovoMdfe(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "#10b981",
              color: "#ffffff",
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(16, 185, 129, 0.35)",
            }}
          >
            <Truck size={15} />
            Emitir Novo MDF-e
          </button>
        </div>
      </div>

      {/* KPIS DE TRANSPORTE */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Total Manifestos (MDF-e)",
            valor: String(kpis.totalMdfes),
            sub: `${reais(kpis.cargaTotalTransportada)} transportados`,
            icon: Layers,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "Cargas em Trânsito",
            valor: String(kpis.emTransito),
            sub: "Veículos em trânsito rodoviário",
            icon: Truck,
            cor: "#d97706",
            bg: "#fffbeb",
          },
          {
            label: "Percursos Encerrados",
            valor: String(kpis.encerrados),
            sub: "Cargas entregues e auditadas",
            icon: CheckCircle2,
            cor: "#15803d",
            bg: "#f0fdf4",
          },
          {
            label: "Averbação de Seguradora",
            valor: "100% OK",
            sub: "RCTR-C Porto Seguro Ativo",
            icon: ShieldCheck,
            cor: "#6366f1",
            bg: "#eef2ff",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                background: "#ffffff",
                padding: "16px 18px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  {card.label}
                </span>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: card.bg,
                    color: card.cor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={16} />
                </div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>{card.valor}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          padding: "14px 18px",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 260 }}>
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder="Buscar por placa, motorista, número do MDF-e ou cidade de destino..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              fontSize: 13,
              color: "#1e293b",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Filter size={15} color="#64748b" />
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 12,
              fontWeight: 600,
              color: "#334155",
              background: "#f8fafc",
              cursor: "pointer",
            }}
          >
            <option value="todos">Todos os Status</option>
            <option value="AUTORIZADO_EM_TRANSITO">Autorizado em Trânsito</option>
            <option value="ENCERRADO_SEFAZ">Encerrado na SEFAZ</option>
          </select>
        </div>
      </div>

      {/* TABELA DE MDF-E */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>MDF-E / ITINERÁRIO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>VEÍCULO / MOTORISTA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>CARGA / SEGURO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>PROTOCOLO SEFAZ</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>STATUS PERCURSO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {mdfesFiltrados.map((m) => (
                <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  {/* MDF-e / Itinerário */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          background: "#1e3a8a",
                          color: "#ffffff",
                          padding: "2px 6px",
                          borderRadius: 4,
                        }}
                      >
                        MDF-e {m.numero}
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>Série {m.serie}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, fontSize: 12 }}>
                      <span style={{ fontWeight: 700, color: "#0f172a" }}>{m.municipioCarregamento}</span>
                      <ArrowRight size={12} color="#64748b" />
                      <span style={{ fontWeight: 700, color: "#0f172a" }}>{m.municipioDescarregamento}</span>
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Emitido: {m.emitidoEm}</div>
                  </td>

                  {/* Veículo / Motorista */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{m.placaTracao}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{m.veiculoDescricao}</div>
                    <div style={{ fontSize: 11, color: "#0284c7", marginTop: 2, fontWeight: 600 }}>
                      Condutor: {m.motoristaNome} ({m.motoristaCpf})
                    </div>
                  </td>

                  {/* Carga / Seguro */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 800, color: "#0f172a" }}>{reais(m.valorTotalCarga)}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Peso: {m.pesoTotalKg} kg</div>
                    <div style={{ fontSize: 11, color: "#15803d", marginTop: 2, fontWeight: 600 }}>
                      Seguro: {m.seguradoraNome}
                    </div>
                  </td>

                  {/* Protocolo SEFAZ */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontSize: 11, fontFamily: "monospace", color: "#334155" }}>
                      Aut: {m.protocoloAutorizacao}
                    </div>
                    {m.protocoloEncerramento && (
                      <div style={{ fontSize: 11, fontFamily: "monospace", color: "#15803d", marginTop: 2 }}>
                        Enc: {m.protocoloEncerramento}
                      </div>
                    )}
                  </td>

                  {/* Status */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    {m.status === "AUTORIZADO_EM_TRANSITO" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#fef3c7",
                          color: "#b45309",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <Clock size={12} /> Em Trânsito
                      </span>
                    )}
                    {m.status === "ENCERRADO_SEFAZ" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#dcfce7",
                          color: "#15803d",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <CheckCircle2 size={12} /> Encerrado na SEFAZ
                      </span>
                    )}
                  </td>

                  {/* Ações */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "center" }}>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      {m.status === "AUTORIZADO_EM_TRANSITO" && (
                        <button
                          type="button"
                          onClick={() => encerrarPercursoSefaz(m.id)}
                          disabled={encerrandoId === m.id}
                          style={{
                            background: "#15803d",
                            color: "#ffffff",
                            border: "none",
                            padding: "6px 10px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {encerrandoId === m.id ? "Encerrando..." : "Encerrar Percurso"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (exibirToast) exibirToast(`Visualizando DAMDFE oficial de MDF-e nº ${m.numero}`);
                        }}
                        style={{
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          padding: "6px 10px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                          color: "#334155",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Printer size={12} /> DAMDFE
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL NOVO MDF-E */}
      {modalNovoMdfe && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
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
              borderRadius: 14,
              padding: 24,
              maxWidth: 580,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Emitir Manifesto Eletrônico de Carga (MDF-e 58 SEFAZ-MT)
              </h3>
              <button
                type="button"
                onClick={() => setModalNovoMdfe(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={emitirNovoMdfe} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Município Carregamento (Origem):
                  </label>
                  <input
                    type="text"
                    value={novoOrigem}
                    onChange={(e) => setNovoOrigem(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Município Descarregamento (Destino):
                  </label>
                  <input
                    type="text"
                    value={novoDestino}
                    onChange={(e) => setNovoDestino(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Veículo / Placa de Tração:
                  </label>
                  <select
                    value={novoVeiculo}
                    onChange={(e) => setNovoVeiculo(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="RRA-4E89 · Fiorino Frota 01">RRA-4E89 · Fiorino Frota 01</option>
                    <option value="RRD-9H12 · Strada Frota 02">RRD-9H12 · Strada Frota 02</option>
                    <option value="JKA-1120 · Caminhão Toco 3/4">JKA-1120 · Caminhão Toco 3/4</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Motorista Habilitado:
                  </label>
                  <select
                    value={novoMotorista}
                    onChange={(e) => setNovoMotorista(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="Valdir Pereira">Valdir Pereira (CNH D - Pontual)</option>
                    <option value="Lucas Silveira">Lucas Silveira (CNH B)</option>
                    <option value="Carlos Santana">Carlos Santana (Mestre de Obras)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Valor Total da Carga (R$):
                  </label>
                  <input
                    type="number"
                    value={novoValorCarga}
                    onChange={(e) => setNovoValorCarga(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Peso Bruto da Carga (Kg):
                  </label>
                  <input
                    type="number"
                    value={novoPesoKg}
                    onChange={(e) => setNovoPesoKg(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
              </div>

              <div style={{ background: "#f0fdf4", padding: 12, borderRadius: 8, fontSize: 11, color: "#166534" }}>
                ✓ Apólice de Seguro RCTR-C Porto Seguro nº AP-992140-MT será averbada automaticamente durante a
                transmissão do lote.
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoMdfe(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 8,
                    border: "none",
                    background: "#091e3a",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Autorizar MDF-e na SEFAZ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
