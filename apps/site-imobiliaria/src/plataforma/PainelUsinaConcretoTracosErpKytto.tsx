import { Beaker, CheckCircle2, FileCheck, Gauge, Play, Printer, Search, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelUsinaConcretoTracosErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface TracoConcreto {
  codigo: string;
  nome: string;
  fckMpa: number; // Resistência característica à compressão
  slumpNominalCm: number; // Abatimento tronco de cone
  slumpToleranciaCm: number;
  relacaoAguaCimento: number;
  cimentoKgM3: number;
  areiaLavadaKgM3: number;
  brita0KgM3: number;
  brita1KgM3: number;
  aditivoPlastificanteLitrosM3: number;
  aplicacaoIndicada: string;
  custoPorM3: number;
  precoVendaM3: number;
}

export interface CargaBetoneiraRomaneio {
  id: string;
  numeroRomaneio: string;
  codigoTraco: string;
  fckMpa: number;
  volumeM3: number;
  placaCaminhao: string;
  numeroBetoneira: string;
  motorista: string;
  clienteObra: string;
  enderecoCanteiro: string;
  horaInicioCarregamento: string;
  horaSaidaUsina: string;
  horaLimiteAplicacao: string; // NBR 7212: máx 150 min (2h30) após adição de água
  slumpMedidoUsinaCm: number;
  slumpStatus: "conforme" | "desvio_reprovado";
  statusRomaneio: "dosando" | "em_transito" | "no_canteiro_descarregando" | "concluido";
  corposDeProvaMoldados: number; // Geralmente 4 a 6 CPs (NBR 5738)
  notaFiscalNumero?: string;
}

const TRACOS_HOMOLOGADOS_INICIAIS: TracoConcreto[] = [
  {
    codigo: "TR-FCK20",
    nome: "Concreto Estrutural Leve Fck 20 MPa",
    fckMpa: 20,
    slumpNominalCm: 10,
    slumpToleranciaCm: 2,
    relacaoAguaCimento: 0.58,
    cimentoKgM3: 310,
    areiaLavadaKgM3: 780,
    brita0KgM3: 420,
    brita1KgM3: 650,
    aditivoPlastificanteLitrosM3: 1.2,
    aplicacaoIndicada: "Calçadas, contrapisos, baldrames simples e muros",
    custoPorM3: 340.0,
    precoVendaM3: 450.0,
  },
  {
    codigo: "TR-FCK25",
    nome: "Concreto Convencional / Bombeável Fck 25 MPa",
    fckMpa: 25,
    slumpNominalCm: 12,
    slumpToleranciaCm: 2,
    relacaoAguaCimento: 0.52,
    cimentoKgM3: 350,
    areiaLavadaKgM3: 750,
    brita0KgM3: 400,
    brita1KgM3: 670,
    aditivoPlastificanteLitrosM3: 1.6,
    aplicacaoIndicada: "Vigas, pilares, lajes maciças residenciais e sapatas",
    custoPorM3: 380.0,
    precoVendaM3: 495.0,
  },
  {
    codigo: "TR-FCK30",
    nome: "Concreto Alta Resistência Bombeável Fck 30 MPa",
    fckMpa: 30,
    slumpNominalCm: 14,
    slumpToleranciaCm: 2,
    relacaoAguaCimento: 0.46,
    cimentoKgM3: 390,
    areiaLavadaKgM3: 720,
    brita0KgM3: 380,
    brita1KgM3: 690,
    aditivoPlastificanteLitrosM3: 2.1,
    aplicacaoIndicada: "Edifícios, lajes protendidas, radier e pilares pesados",
    custoPorM3: 430.0,
    precoVendaM3: 560.0,
  },
  {
    codigo: "TR-FCK35",
    nome: "Concreto Especial Piso Industrial Fck 35 MPa",
    fckMpa: 35,
    slumpNominalCm: 16,
    slumpToleranciaCm: 2,
    relacaoAguaCimento: 0.42,
    cimentoKgM3: 420,
    areiaLavadaKgM3: 700,
    brita0KgM3: 360,
    brita1KgM3: 710,
    aditivoPlastificanteLitrosM3: 2.5,
    aplicacaoIndicada: "Pavimentos industriais pesados, armazéns e lajes nervuradas",
    custoPorM3: 485.0,
    precoVendaM3: 640.0,
  },
];

const ROMANEIOS_BETONEIRA_INICIAIS: CargaBetoneiraRomaneio[] = [
  {
    id: "rom-001",
    numeroRomaneio: "ROM-2026-0891",
    codigoTraco: "TR-FCK25",
    fckMpa: 25,
    volumeM3: 8.0,
    placaCaminhao: "NPH-4E22",
    numeroBetoneira: "BET-03 (8m³)",
    motorista: "Joaquim Antunes",
    clienteObra: "Residencial Flamboyant - Lote 14 Quadra B",
    enderecoCanteiro: "Av. Brasil, 450 - Centro, Tangará da Serra - MT",
    horaInicioCarregamento: "08:15",
    horaSaidaUsina: "08:35",
    horaLimiteAplicacao: "11:05",
    slumpMedidoUsinaCm: 12.5,
    slumpStatus: "conforme",
    statusRomaneio: "em_transito",
    corposDeProvaMoldados: 4,
    notaFiscalNumero: "NF-e 10.450",
  },
  {
    id: "rom-002",
    numeroRomaneio: "ROM-2026-0892",
    codigoTraco: "TR-FCK30",
    fckMpa: 30,
    volumeM3: 8.0,
    placaCaminhao: "RAU-9G81",
    numeroBetoneira: "BET-07 (8m³)",
    motorista: "Edson Moreira",
    clienteObra: "Galpão Agroindustrial MT-358 Km 12",
    enderecoCanteiro: "Rod. MT-358, Km 12 - Zona Rural, Tangará da Serra - MT",
    horaInicioCarregamento: "09:00",
    horaSaidaUsina: "09:20",
    horaLimiteAplicacao: "11:50",
    slumpMedidoUsinaCm: 14.0,
    slumpStatus: "conforme",
    statusRomaneio: "no_canteiro_descarregando",
    corposDeProvaMoldados: 6,
    notaFiscalNumero: "NF-e 10.451",
  },
  {
    id: "rom-003",
    numeroRomaneio: "ROM-2026-0893",
    codigoTraco: "TR-FCK20",
    fckMpa: 20,
    volumeM3: 6.0,
    placaCaminhao: "NPH-4E22",
    numeroBetoneira: "BET-01 (6m³)",
    motorista: "Marcos Vinicius",
    clienteObra: "Condomínio Reserva da Mata - Casa 42",
    enderecoCanteiro: "Rua das Palmeiras, 100 - Tangará da Serra - MT",
    horaInicioCarregamento: "10:10",
    horaSaidaUsina: "10:25",
    horaLimiteAplicacao: "12:55",
    slumpMedidoUsinaCm: 10.0,
    slumpStatus: "conforme",
    statusRomaneio: "dosando",
    corposDeProvaMoldados: 4,
  },
];

export default function PainelUsinaConcretoTracosErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelUsinaConcretoTracosErpKyttoProps) {
  const [tracos] = useState<TracoConcreto[]>(TRACOS_HOMOLOGADOS_INICIAIS);
  const [romaneios, setRomaneios] = useState<CargaBetoneiraRomaneio[]>(ROMANEIOS_BETONEIRA_INICIAIS);
  const [abaAtiva, setAbaAtiva] = useState<"cargas_romaneios" | "matriz_tracos">("cargas_romaneios");
  const [busca, setBusca] = useState("");
  const [carregandoDosagem, setCarregandoDosagem] = useState(false);

  const kpis = useMemo(() => {
    const volumeTotalHojeM3 = romaneios.reduce((acc, r) => acc + r.volumeM3, 0);
    const totalCaminhoesAtivos = romaneios.filter((r) => r.statusRomaneio !== "concluido").length;
    const faturamentoConcretoHoje = romaneios.reduce((acc, r) => {
      const traco = tracos.find((t) => t.codigo === r.codigoTraco);
      return acc + (traco ? traco.precoVendaM3 * r.volumeM3 : 0);
    }, 0);
    const corposDeProvaTotal = romaneios.reduce((acc, r) => acc + r.corposDeProvaMoldados, 0);

    return {
      volumeTotalHojeM3,
      totalCaminhoesAtivos,
      faturamentoConcretoHoje,
      corposDeProvaTotal,
    };
  }, [romaneios, tracos]);

  const dispararNovaDosagem = (tracoCodigo: string, volumeM3: number) => {
    setCarregandoDosagem(true);
    setTimeout(() => {
      setCarregandoDosagem(false);
      const novoRomaneio: CargaBetoneiraRomaneio = {
        id: `rom-${Date.now().toString().slice(-4)}`,
        numeroRomaneio: `ROM-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        codigoTraco: tracoCodigo,
        fckMpa: tracoCodigo === "TR-FCK30" ? 30 : 25,
        volumeM3: volumeM3,
        placaCaminhao: "RAU-9G81",
        numeroBetoneira: "BET-07 (8m³)",
        motorista: "Edson Moreira",
        clienteObra: "Canteiro CasaNossa - Bloco C",
        enderecoCanteiro: "Av. Tancredo Neves, 1200 - Tangará da Serra - MT",
        horaInicioCarregamento: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        horaSaidaUsina: "11:15",
        horaLimiteAplicacao: "13:45",
        slumpMedidoUsinaCm: 13.5,
        slumpStatus: "conforme",
        statusRomaneio: "dosando",
        corposDeProvaMoldados: 4,
      };

      setRomaneios((atuais) => [novoRomaneio, ...atuais]);
      if (exibirToast) {
        exibirToast(
          `Batelada CCO iniciada! Silos pesados com precisão. Romaneio ${novoRomaneio.numeroRomaneio} gerado com ${volumeM3}m³ de Concreto Fck ${novoRomaneio.fckMpa} MPa.`,
        );
      }
    }, 1200);
  };

  const atualizarStatusCarga = (
    id: string,
    novoStatus: "dosando" | "em_transito" | "no_canteiro_descarregando" | "concluido",
  ) => {
    setRomaneios((atuais) => atuais.map((r) => (r.id === id ? { ...r, statusRomaneio: novoStatus } : r)));
    if (exibirToast) {
      exibirToast(`Status da betoneira atualizado para: ${novoStatus.toUpperCase()}`);
    }
  };

  const romaneiosFiltrados = romaneios.filter((r) => {
    if (busca) {
      const b = busca.toLowerCase();
      return (
        r.numeroRomaneio.toLowerCase().includes(b) ||
        r.clienteObra.toLowerCase().includes(b) ||
        r.motorista.toLowerCase().includes(b) ||
        r.placaCaminhao.toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER BANNER USINA DE CONCRETO */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.4)",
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
                  background: "rgba(59, 130, 246, 0.25)",
                  color: "#93c5fd",
                  border: "1px solid rgba(59, 130, 246, 0.4)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Beaker size={12} /> CCO Usina & NBR 7212 / NBR NM 67
              </span>
              <span
                style={{
                  background: "rgba(16, 185, 129, 0.25)",
                  color: "#a7f3d0",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Balança Automatizada Silo Ativo
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Central de Dosagem & Usina de Concreto Usinado CCO
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 840, lineHeight: 1.5 }}>
              Controle tecnológico e expedição de concreto usinado: matriz de traços homologados (fck 20 a 35 MPa),
              pesagem computadorizada por batelada de agregados (brita/areia) e cimento, teste de abatimento (Slump Test
              NBR NM 67), romaneio com prazo limite de pega (NBR 7212 - 150 min) e rastreamento de caminhões betoneira.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => dispararNovaDosagem("TR-FCK25", 8.0)}
              disabled={carregandoDosagem}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#0284c7",
                color: "#ffffff",
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(2, 132, 199, 0.35)",
              }}
            >
              <Play size={15} />
              {carregandoDosagem ? "Dosando Silo..." : "Carregar Betoneira (8m³ Fck 25)"}
            </button>
          </div>
        </div>
      </div>

      {/* KPIS OPERACIONAIS DA USINA */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Volume Expedido Hoje",
            valor: `${kpis.volumeTotalHojeM3.toFixed(1)} m³`,
            sub: "Total bombeado/entregue",
            icon: Gauge,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "Faturamento Concreto Hoje",
            valor: reais(kpis.faturamentoConcretoHoje),
            sub: "Romaneios emitidos c/ NF-e",
            icon: FileCheck,
            cor: "#15803d",
            bg: "#f0fdf4",
          },
          {
            label: "Betoneiras em Trânsito",
            valor: `${kpis.totalCaminhoesAtivos} caminhões`,
            sub: "Monitoramento de pega NBR 7212",
            icon: Truck,
            cor: "#d97706",
            bg: "#fffbeb",
          },
          {
            label: "Corpos de Prova (CPs)",
            valor: `${kpis.corposDeProvaTotal} amostras`,
            sub: "Ruptura aos 7 e 28 dias",
            icon: Beaker,
            cor: "#4f46e5",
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

      {/* ABAS DO MÓDULO DE CONCRETO */}
      <div style={{ display: "flex", gap: 8, borderBottom: "2px solid #e2e8f0", paddingBottom: 6 }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("cargas_romaneios")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            background: abaAtiva === "cargas_romaneios" ? "#0f172a" : "transparent",
            color: abaAtiva === "cargas_romaneios" ? "#ffffff" : "#64748b",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Truck size={15} /> Romaneios & Betoneiras em Trânsito ({romaneios.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("matriz_tracos")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            background: abaAtiva === "matriz_tracos" ? "#0f172a" : "transparent",
            color: abaAtiva === "matriz_tracos" ? "#ffffff" : "#64748b",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Beaker size={15} /> Matriz de Traços Homologados ({tracos.length})
        </button>
      </div>

      {abaAtiva === "cargas_romaneios" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* BUSCA */}
          <div
            style={{
              background: "#ffffff",
              padding: "12px 16px",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              placeholder="Buscar por romaneio, cliente, obra ou motorista..."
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

          {/* LISTA DE ROMANEIOS */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {romaneiosFiltrados.map((rom) => (
              <div
                key={rom.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: "18px 20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        background: "#0f172a",
                        color: "#ffffff",
                        padding: "4px 10px",
                        borderRadius: 6,
                        fontWeight: 800,
                        fontSize: 12,
                        fontFamily: "monospace",
                      }}
                    >
                      {rom.numeroRomaneio}
                    </span>
                    <span
                      style={{
                        background: "#dbeafe",
                        color: "#1e40af",
                        padding: "4px 10px",
                        borderRadius: 6,
                        fontWeight: 800,
                        fontSize: 12,
                      }}
                    >
                      Fck {rom.fckMpa} MPa · {rom.volumeM3} m³
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                      Betoneira {rom.numeroBetoneira} ({rom.placaCaminhao})
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {rom.statusRomaneio === "dosando" && (
                      <span
                        style={{
                          background: "#fef3c7",
                          color: "#92400e",
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      >
                        Dosando no Silo
                      </span>
                    )}
                    {rom.statusRomaneio === "em_transito" && (
                      <span
                        style={{
                          background: "#dbeafe",
                          color: "#1e40af",
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      >
                        Em Trânsito para Obra
                      </span>
                    )}
                    {rom.statusRomaneio === "no_canteiro_descarregando" && (
                      <span
                        style={{
                          background: "#e0e7ff",
                          color: "#4338ca",
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      >
                        No Canteiro Descarregando
                      </span>
                    )}
                    {rom.statusRomaneio === "concluido" && (
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#15803d",
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      >
                        Descarregado 100%
                      </span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 12,
                    background: "#f8fafc",
                    padding: "12px 16px",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                >
                  <div>
                    <div style={{ color: "#64748b", fontWeight: 600 }}>CLIENTE / CANTEIRO</div>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{rom.clienteObra}</div>
                    <div style={{ color: "#475569", fontSize: 11 }}>{rom.enderecoCanteiro}</div>
                  </div>

                  <div>
                    <div style={{ color: "#64748b", fontWeight: 600 }}>MOTORISTA & TRANSPORTE</div>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{rom.motorista}</div>
                    <div style={{ color: "#475569", fontSize: 11 }}>CPs Moldados: {rom.corposDeProvaMoldados} un</div>
                  </div>

                  <div>
                    <div style={{ color: "#64748b", fontWeight: 600 }}>SLUMP TEST (ABATIMENTO)</div>
                    <div style={{ fontWeight: 700, color: "#059669", display: "flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 size={13} /> {rom.slumpMedidoUsinaCm} cm (NBR NM 67 Conforme)
                    </div>
                    <div style={{ color: "#64748b", fontSize: 11 }}>Tolerância prevista: ± 2 cm</div>
                  </div>

                  <div>
                    <div style={{ color: "#64748b", fontWeight: 600 }}>PRAZO LIMITE NBR 7212 (2h30)</div>
                    <div style={{ fontWeight: 800, color: "#dc2626" }}>Até {rom.horaLimiteAplicacao}</div>
                    <div style={{ color: "#64748b", fontSize: 11 }}>
                      Saída: {rom.horaSaidaUsina} | Início: {rom.horaInicioCarregamento}
                    </div>
                  </div>
                </div>

                {/* BOTÕES DE AÇÃO OPERACIONAL */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  {rom.statusRomaneio === "dosando" && (
                    <button
                      type="button"
                      onClick={() => atualizarStatusCarga(rom.id, "em_transito")}
                      style={{
                        background: "#0284c7",
                        color: "#ffffff",
                        padding: "6px 14px",
                        borderRadius: 6,
                        border: "none",
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Liberar Saída Usina
                    </button>
                  )}
                  {rom.statusRomaneio === "em_transito" && (
                    <button
                      type="button"
                      onClick={() => atualizarStatusCarga(rom.id, "no_canteiro_descarregando")}
                      style={{
                        background: "#4338ca",
                        color: "#ffffff",
                        padding: "6px 14px",
                        borderRadius: 6,
                        border: "none",
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Chegada no Canteiro
                    </button>
                  )}
                  {rom.statusRomaneio === "no_canteiro_descarregando" && (
                    <button
                      type="button"
                      onClick={() => atualizarStatusCarga(rom.id, "concluido")}
                      style={{
                        background: "#15803d",
                        color: "#ffffff",
                        padding: "6px 14px",
                        borderRadius: 6,
                        border: "none",
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Finalizar Descarga (OK)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (exibirToast) exibirToast(`Imprimindo Romaneio CCO de Entrega ${rom.numeroRomaneio}...`);
                    }}
                    style={{
                      background: "#f1f5f9",
                      color: "#334155",
                      padding: "6px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontWeight: 600,
                      fontSize: 12,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Printer size={13} /> Imprimir Romaneio
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {abaAtiva === "matriz_tracos" && (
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
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>TRAÇO / FCK</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>SLUMP TEST (ABATIMENTO)</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>DOSAGEM POR M³ (KG/M³)</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>APLICAÇÃO INDICADA</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>CUSTO / VENDA M³</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {tracos.map((t) => (
                  <tr key={t.codigo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div style={{ fontWeight: 800, color: "#0f172a" }}>{t.nome}</div>
                      <div style={{ fontSize: 11, color: "#0284c7", fontWeight: 700, fontFamily: "monospace" }}>
                        {t.codigo} · {t.fckMpa} MPa
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>
                        {t.slumpNominalCm} ± {t.slumpToleranciaCm} cm
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>a/c: {t.relacaoAguaCimento}</div>
                    </td>
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div style={{ fontSize: 12, color: "#334155" }}>
                        Cimento: <strong>{t.cimentoKgM3} kg</strong> | Areia: <strong>{t.areiaLavadaKgM3} kg</strong>
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        Brita 0: {t.brita0KgM3} kg | Brita 1: {t.brita1KgM3} kg | Aditivo:{" "}
                        {t.aditivoPlastificanteLitrosM3}L
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div style={{ fontSize: 12, color: "#475569" }}>{t.aplicacaoIndicada}</div>
                    </td>
                    <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                      <div style={{ fontWeight: 800, color: "#15803d", fontSize: 14 }}>{reais(t.precoVendaM3)}/m³</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Custo: {reais(t.custoPorM3)}/m³</div>
                    </td>
                    <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => dispararNovaDosagem(t.codigo, 8.0)}
                        style={{
                          background: "#0284c7",
                          color: "#ffffff",
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "none",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Dosar Carga
                      </button>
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
