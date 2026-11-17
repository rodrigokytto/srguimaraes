import {
  BatteryCharging,
  Building,
  Calculator,
  Camera,
  CheckCircle,
  ChevronRight,
  Clock,
  DollarSign,
  Download,
  FileText,
  MapPin,
  MessageCircle,
  Package,
  PenTool,
  Phone,
  RotateCw,
  Send,
  ShieldCheck,
  Sparkles,
  Tablet,
  Tv,
  UserCheck,
  Wifi,
  WifiOff,
  Wrench,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import "./aplicativos-samsung.css";

// QR Code SVG Helper (gera QR Codes elegantes nativos sem bibliotecas pesadas)
function SvgQrCode({ value, size = 110 }: { value: string; size?: number }) {
  // Padrão visual estilizado de QR Code com cantos de localização fiéis
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <title>QR Code para download do app ({value})</title>
      <rect width="100" height="100" fill="white" rx="8" />
      {/* Top Left Marker */}
      <rect x="10" y="10" width="24" height="24" rx="4" fill="#0f172a" />
      <rect x="14" y="14" width="16" height="16" rx="2" fill="white" />
      <rect x="18" y="18" width="8" height="8" rx="1" fill="#0f172a" />
      {/* Top Right Marker */}
      <rect x="66" y="10" width="24" height="24" rx="4" fill="#0f172a" />
      <rect x="70" y="14" width="16" height="16" rx="2" fill="white" />
      <rect x="74" y="18" width="8" height="8" rx="1" fill="#0f172a" />
      {/* Bottom Left Marker */}
      <rect x="10" y="66" width="24" height="24" rx="4" fill="#0f172a" />
      <rect x="14" y="70" width="16" height="16" rx="2" fill="white" />
      <rect x="18" y="74" width="8" height="8" rx="1" fill="#0f172a" />
      {/* Dynamic Data Modules */}
      <rect x="38" y="14" width="6" height="6" fill="#0284c7" />
      <rect x="48" y="14" width="6" height="6" fill="#0f172a" />
      <rect x="56" y="22" width="6" height="6" fill="#0284c7" />
      <rect x="38" y="26" width="6" height="6" fill="#0f172a" />
      <rect x="48" y="32" width="6" height="6" fill="#059669" />
      <rect x="14" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="24" y="44" width="6" height="6" fill="#0284c7" />
      <rect x="34" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="44" y="44" width="6" height="6" fill="#059669" />
      <rect x="54" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="64" y="44" width="6" height="6" fill="#0284c7" />
      <rect x="74" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="84" y="44" width="6" height="6" fill="#059669" />
      <rect x="38" y="54" width="6" height="6" fill="#0284c7" />
      <rect x="48" y="62" width="6" height="6" fill="#0f172a" />
      <rect x="64" y="58" width="6" height="6" fill="#0284c7" />
      <rect x="78" y="58" width="6" height="6" fill="#0f172a" />
      <rect x="40" y="74" width="6" height="6" fill="#059669" />
      <rect x="52" y="74" width="6" height="6" fill="#0f172a" />
      <rect x="64" y="74" width="6" height="6" fill="#0284c7" />
      <rect x="76" y="74" width="6" height="6" fill="#0f172a" />
      <rect x="84" y="82" width="6" height="6" fill="#059669" />
    </svg>
  );
}

export default function PaginaAplicativosAndroid() {
  // Aba principal da página: "emulador" | "downloads" | "arquitetura"
  const [abaPrincipal, setAbaPrincipal] = useState<"emulador" | "downloads" | "arquitetura">("emulador");

  // Estado do Emulador
  const [appSelecionado, setAppSelecionado] = useState<"tecnico" | "corretor">("tecnico");
  const [orientacao, setOrientacao] = useState<"landscape" | "portrait">("landscape");
  const [modoConexao, setModoConexao] = useState<"online" | "offline">("online");
  const [bateria] = useState(98);
  const [horaAtual, setHoraAtual] = useState("09:41");

  // Sub-abas do App 1 (Resolve Técnico): "os" | "checklist" | "spen" | "almoxarifado" | "garantia"
  const [subTabTecnico, setSubTabTecnico] = useState<"os" | "checklist" | "spen" | "almoxarifado" | "garantia">("os");

  // Sub-abas do App 2 (Casa Nova Corretor): "showroom" | "roleta" | "simulador" | "comissoes"
  const [subTabCorretor, setSubTabCorretor] = useState<"showroom" | "roleta" | "simulador" | "comissoes">("showroom");

  // Estados interativos do App Técnico
  const [filtroOs, setFiltroOs] = useState<"todas" | "andamento" | "concluidas">("todas");
  const [osSelecionada, setOsSelecionada] = useState("OS-2026-089");
  const [checklist, setChecklist] = useState({
    vazamento: true,
    pressao: true,
    registro: false,
    disjuntor: true,
    limpeza: true,
  });
  const [assinaturaSalva, setAssinaturaSalva] = useState(false);
  const [pecasEstoque, setPecasEstoque] = useState([
    { id: 1, nome: "Registro de Gaveta 3/4 Docol", qtd: 8, uso: 1 },
    { id: 2, nome: "Disjuntor Bipolar 40A Schneider", qtd: 14, uso: 0 },
    { id: 3, nome: "Fita Veda-Rosca Tigre 18mm", qtd: 22, uso: 2 },
    { id: 4, nome: "Cabo Flexível 6mm² Cobresul (m)", qtd: 140, uso: 12 },
    { id: 5, nome: "Torneira Esfera Jardim 1/2 Tigre", qtd: 6, uso: 0 },
  ]);

  // Estados interativos do App Corretor
  const [imovelShowroomIndex, setImovelShowroomIndex] = useState(0);
  const [slaSegundos, setSlaSegundos] = useState(742); // 12 min 22 seg
  const [simValorImovel, setSimValorImovel] = useState(650000);
  const [simEntrada, setSimEntrada] = useState(130000);
  const [simMeses, setSimMeses] = useState(360);
  const [simAmortizacao, setSimAmortizacao] = useState<"SAC" | "PRICE">("SAC");
  const [notificacaoAtiva, setNotificacaoAtiva] = useState<string | null>(null);

  // Canvas da S-Pen
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Relógio e Timer do SLA em tempo real
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, "0");
      const m = String(now.getMinutes()).padStart(2, "0");
      setHoraAtual(`${h}:${m}`);

      setSlaSegundos((prev) => (prev > 0 ? prev - 1 : 900));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Canvas S-Pen handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0284c7";
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const limparAssinatura = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setAssinaturaSalva(false);
  };

  const confirmarAssinatura = () => {
    setAssinaturaSalva(true);
    mostrarAviso("Assinatura com S-Pen autenticada e vinculada à OS-2026-089!");
  };

  const mostrarAviso = (msg: string) => {
    setNotificacaoAtiva(msg);
    setTimeout(() => setNotificacaoAtiva(null), 4000);
  };

  // Cálculo do Financiamento Caixa
  const valorFinanciado = Math.max(0, simValorImovel - simEntrada);
  const taxaAnual = 0.098; // 9.8% a.a.
  const taxaMensal = taxaAnual / 12;
  const amortizacaoMensalSac = valorFinanciado / simMeses;
  const jurosMes1 = valorFinanciado * taxaMensal;
  const primeiraParcelaSac = amortizacaoMensalSac + jurosMes1;
  const ultimaParcelaSac = amortizacaoMensalSac * (1 + taxaMensal);
  const parcelaPrice =
    (valorFinanciado * (taxaMensal * (1 + taxaMensal) ** simMeses)) / ((1 + taxaMensal) ** simMeses - 1);
  const primeiraParcela = simAmortizacao === "SAC" ? primeiraParcelaSac : parcelaPrice;
  const rendaMinima = primeiraParcela * 3.33; // 30% de comprometimento

  // Imóveis do Showroom
  const imoveisShowroom = [
    {
      titulo: "Residencial Tarumã · Casa Alto Padrão",
      preco: "R$ 850.000,00",
      bairro: "Residencial Tarumã, Tangará da Serra / MT",
      metragem: "245 m²",
      quartos: "3 Suítes",
      vagas: "3 Vagas Cobertas",
      destaques: "Piscina aquecida, Espaço Gourmet climatizado, Usina Solar 1.200 kWh/mês",
      imagem: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80",
    },
    {
      titulo: "Sobrado Contemporâneo · Jardim Europa",
      preco: "R$ 1.250.000,00",
      bairro: "Jardim Europa, Tangará da Serra / MT",
      metragem: "380 m²",
      quartos: "4 Suítes (1 Master c/ Closet)",
      vagas: "4 Vagas",
      destaques: "Pé-direito duplo de 6m, automação residencial total, acabamento em mármore",
      imagem: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
    },
    {
      titulo: "Apartamento Vista Panorâmica · Centro",
      preco: "R$ 580.000,00",
      bairro: "Av. Brasil, Centro, Tangará da Serra / MT",
      metragem: "128 m²",
      quartos: "3 Quartos (1 Suíte)",
      vagas: "2 Vagas",
      destaques: "Varanda Gourmet integrada, condomínio com quadra e piscina, andar alto",
      imagem: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80",
    },
  ];

  const imovelAtual = imoveisShowroom[imovelShowroomIndex] || imoveisShowroom[0]!;

  return (
    <div className="samsung-page-wrap">
      <div className="samsung-container">
        {/* Notificação Toast Flutuante */}
        {notificacaoAtiva && (
          <div
            style={{
              position: "fixed",
              top: "24px",
              right: "24px",
              background: "#065f46",
              color: "#ffffff",
              border: "1px solid #10b981",
              padding: "14px 22px",
              borderRadius: "14px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontWeight: 700,
              fontSize: "14px",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <CheckCircle size={18} color="#34d399" />
            {notificacaoAtiva}
          </div>
        )}

        {/* Hero Section */}
        <div className="samsung-hero">
          <div className="samsung-badge-pill">
            <Tablet size={16} />
            Ecossistema Samsung Galaxy Tab S & Tab A · Homologado em Produção
          </div>
          <h1>
            Aplicativos Móveis & <span className="samsung-gradient-text">Emulador Interativo</span>
          </h1>
          <p className="samsung-hero-desc">
            Experimente em tempo real as duas aplicações nativas diretamente nesta tela: teste o fluxo de campo do{" "}
            <strong>Técnico Resolve</strong> com laudo e assinatura S-Pen, e o showroom e roleta de leads do{" "}
            <strong>Corretor Casa Nova</strong> com simulador Caixa. Baixe os pacotes <strong>.apk</strong> oficiais
            prontos para instalar.
          </p>

          {/* Abas Principais de Navegação */}
          <div className="samsung-nav-tabs">
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "emulador" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("emulador")}
            >
              <Tablet size={18} />📱 Emulador Interativo Tablet Galaxy
            </button>
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "downloads" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("downloads")}
            >
              <Download size={18} />📥 Download dos APKs Nativos & QR Code
            </button>
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "arquitetura" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("arquitetura")}
            >
              <ShieldCheck size={18} />
              ⚙️ Arquitetura Samsung (DeX, S-Pen, Knox)
            </button>
          </div>
        </div>

        {/* ===================================================================
            ABA 1: EMULADOR INTERATIVO SAMSUNG GALAXY TAB
            =================================================================== */}
        {abaPrincipal === "emulador" && (
          <div style={{ marginTop: "10px" }}>
            {/* Barra de Ferramentas do Emulador */}
            <div className="emulator-controls-bar">
              <div className="emulator-control-group">
                <span className="control-label">Aplicativo:</span>
                <button
                  type="button"
                  className={`btn-app-selector tecnico ${appSelecionado === "tecnico" ? "selected" : ""}`}
                  onClick={() => setAppSelecionado("tecnico")}
                >
                  <Wrench size={16} />
                  Resolve Técnico (Campo)
                </button>
                <button
                  type="button"
                  className={`btn-app-selector corretor ${appSelecionado === "corretor" ? "selected" : ""}`}
                  onClick={() => setAppSelecionado("corretor")}
                >
                  <Building size={16} />
                  Casa Nova Corretor (Showroom)
                </button>
              </div>

              <div className="emulator-control-group">
                <span className="control-label">Orientação:</span>
                <button
                  type="button"
                  className="btn-action-tool"
                  onClick={() => setOrientacao((prev) => (prev === "landscape" ? "portrait" : "landscape"))}
                >
                  <RotateCw size={14} />
                  {orientacao === "landscape" ? "Paisagem (16:10 Showroom)" : "Retrato (Vertical)"}
                </button>

                <span className="control-label" style={{ marginLeft: "10px" }}>
                  Conexão:
                </span>
                <button
                  type="button"
                  className={`btn-action-tool ${modoConexao === "offline" ? "active-offline" : ""}`}
                  onClick={() =>
                    setModoConexao((prev) => {
                      const next = prev === "online" ? "offline" : "online";
                      mostrarAviso(
                        next === "offline"
                          ? "Modo Contingência Offline Rural Ativado!"
                          : "Reconectado ao Servidor em Produção (5G MT)!",
                      );
                      return next;
                    })
                  }
                >
                  {modoConexao === "online" ? (
                    <Wifi size={14} color="#10b981" />
                  ) : (
                    <WifiOff size={14} color="#f59e0b" />
                  )}
                  {modoConexao === "online" ? "Online (5G Produção)" : "Contingência Rural (Offline)"}
                </button>
              </div>
            </div>

            {/* Chassi do Tablet Samsung Galaxy Tab S9 */}
            <div className="tablet-chassis-wrapper">
              <div className={`samsung-galaxy-tab-frame ${orientacao}`}>
                {/* Câmera Frontal do Tablet */}
                <div className="tablet-camera-notch" />

                {/* Tela do Tablet */}
                <div className={`tablet-screen ${orientacao}`}>
                  {/* Status Bar Samsung One UI */}
                  <div className="samsung-status-bar">
                    <div className="status-bar-left">
                      <span>{horaAtual}</span>
                      <span style={{ color: "#64748b" }}>·</span>
                      <span style={{ color: appSelecionado === "tecnico" ? "#38bdf8" : "#34d399" }}>
                        {appSelecionado === "tecnico" ? "Resolve Viatura 01" : "Casa Nova Showroom"}
                      </span>
                    </div>
                    <div className="status-bar-right">
                      {modoConexao === "online" ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#38bdf8" }}>
                          <Wifi size={13} /> 5G Vivo MT
                        </span>
                      ) : (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#f59e0b" }}>
                          <WifiOff size={13} /> Offline Local
                        </span>
                      )}
                      <span className="status-battery-icon">
                        <BatteryCharging size={14} /> {bateria}%
                      </span>
                    </div>
                  </div>

                  {/* Banner de Contingência quando Offline */}
                  {modoConexao === "offline" && (
                    <div className="offline-banner">
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <WifiOff size={16} />
                        <span>Operando via Cache Local de Contingência (Tangará da Serra · Zona Rural)</span>
                      </div>
                      <span style={{ fontSize: "11px", opacity: 0.9 }}>Dados serão sincronizados ao reconectar</span>
                    </div>
                  )}

                  {/* =========================================================
                      APP 1: RESOLVE TÉCNICO
                      ========================================================= */}
                  {appSelecionado === "tecnico" && (
                    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
                      {/* Header do App Técnico */}
                      <div className="app-internal-header tecnico">
                        <div className="app-brand-info">
                          <h2>
                            <Wrench size={20} /> Resolve Técnico · Viatura 01
                          </h2>
                          <p>Técnico RT: Marcelo Rezende · Tangará da Serra / MT</p>
                        </div>
                        <div className="app-header-badges">
                          <span className={`badge-status-chip ${modoConexao === "online" ? "online" : "offline"}`}>
                            {modoConexao === "online" ? "● Nuvem Sincronizada" : "▲ Modo Offline"}
                          </span>
                        </div>
                      </div>

                      {/* Sub-abas de Navegação do App Técnico */}
                      <div className="app-nav-internal-tabs">
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "os" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("os")}
                        >
                          <FileText size={14} /> Ordens de Serviço (3)
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "checklist" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("checklist")}
                        >
                          <Camera size={14} /> Laudo & Checklist
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "spen" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("spen")}
                        >
                          <PenTool size={14} /> Assinatura S-Pen
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "almoxarifado" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("almoxarifado")}
                        >
                          <Package size={14} /> Almoxarifado Viatura
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "garantia" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("garantia")}
                        >
                          <ShieldCheck size={14} /> Garantia 90D
                        </button>
                      </div>

                      {/* Conteúdo da Aba Ativa do App Técnico */}
                      <div className="tablet-screen-body">
                        {/* SUBTAB: ORDENS DE SERVIÇO */}
                        {subTabTecnico === "os" && (
                          <div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: "14px",
                                alignItems: "center",
                              }}
                            >
                              <div style={{ display: "flex", gap: "8px" }}>
                                <button
                                  type="button"
                                  className={`emul-btn ${filtroOs === "todas" ? "emul-btn-primary" : "emul-btn-secondary"}`}
                                  onClick={() => setFiltroOs("todas")}
                                >
                                  Todas (3)
                                </button>
                                <button
                                  type="button"
                                  className={`emul-btn ${filtroOs === "andamento" ? "emul-btn-primary" : "emul-btn-secondary"}`}
                                  onClick={() => setFiltroOs("andamento")}
                                >
                                  Em Execução (1)
                                </button>
                                <button
                                  type="button"
                                  className={`emul-btn ${filtroOs === "concluidas" ? "emul-btn-primary" : "emul-btn-secondary"}`}
                                  onClick={() => setFiltroOs("concluidas")}
                                >
                                  Concluídas (2)
                                </button>
                              </div>
                              <span style={{ fontSize: "12px", color: "#94a3b8" }}>Rota do Dia: 14.8 km previstos</span>
                            </div>

                            <div className="emul-grid-2">
                              {/* OS 1 */}
                              <div
                                className="emul-card"
                                style={{
                                  borderLeft:
                                    osSelecionada === "OS-2026-089" ? "4px solid #0284c7" : "1px solid #1f2937",
                                  background: osSelecionada === "OS-2026-089" ? "#1e293b" : "#111827",
                                }}
                              >
                                <div className="emul-card-header">
                                  <span className="emul-card-title">OS-2026-089 · Reparo Hidráulico</span>
                                  <span
                                    style={{
                                      background: "#fef3c7",
                                      color: "#92400e",
                                      padding: "2px 8px",
                                      borderRadius: "4px",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                    }}
                                  >
                                    Em Execução
                                  </span>
                                </div>
                                <p style={{ fontSize: "13px", color: "#94a3b8", margin: "6px 0 10px 0" }}>
                                  <strong>Cliente:</strong> Marcos Silveira (Tarumã)
                                  <br />
                                  <strong>Endereço:</strong> Rua 19-A, nº 450 · Residencial Tarumã
                                  <br />
                                  <strong>Serviço:</strong> Substituição de registro de gaveta 3/4 Docol com teste de
                                  estanqueidade da rede.
                                </p>
                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-primary"
                                    onClick={() => {
                                      setOsSelecionada("OS-2026-089");
                                      setSubTabTecnico("checklist");
                                    }}
                                  >
                                    <Camera size={13} /> Abrir Checklist & Laudo
                                  </button>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-secondary"
                                    onClick={() =>
                                      mostrarAviso("Rota traçada no Waze/Google Maps para Rua 19-A, Tarumã!")
                                    }
                                  >
                                    <MapPin size={13} /> Navegar GPS
                                  </button>
                                </div>
                              </div>

                              {/* OS 2 */}
                              <div className="emul-card">
                                <div className="emul-card-header">
                                  <span className="emul-card-title">OS-2026-092 · Manutenção Elétrica</span>
                                  <span
                                    style={{
                                      background: "#dcfce7",
                                      color: "#166534",
                                      padding: "2px 8px",
                                      borderRadius: "4px",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                    }}
                                  >
                                    Concluída
                                  </span>
                                </div>
                                <p style={{ fontSize: "13px", color: "#94a3b8", margin: "6px 0 10px 0" }}>
                                  <strong>Cliente:</strong> Dra. Juliana Vasconcelos
                                  <br />
                                  <strong>Endereço:</strong> Av. Brasil, nº 880 · Centro
                                  <br />
                                  <strong>Serviço:</strong> Troca de disjuntor bipolar 40A Schneider e balanceamento
                                  térmico do quadro de comando.
                                </p>
                                <div style={{ display: "flex", gap: "8px" }}>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-success"
                                    onClick={() => {
                                      setOsSelecionada("OS-2026-092");
                                      setSubTabTecnico("garantia");
                                    }}
                                  >
                                    <ShieldCheck size={13} /> Ver Certificado 90D
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB: CHECKLIST & LAUDO */}
                        {subTabTecnico === "checklist" && (
                          <div>
                            <div className="emul-card" style={{ marginBottom: "16px" }}>
                              <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#38bdf8", margin: "0 0 8px 0" }}>
                                Checklist Pericial · {osSelecionada}
                              </h3>
                              <p style={{ fontSize: "12px", color: "#94a3b8", margin: "0 0 14px 0" }}>
                                Marque as etapas validadas no tablet durante a execução do serviço:
                              </p>

                              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                <label
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checklist.vazamento}
                                    onChange={(e) => setChecklist({ ...checklist, vazamento: e.target.checked })}
                                    style={{ width: "16px", height: "16px" }}
                                  />
                                  <span>1. Teste de estanqueidade e aferição de pressão de água (18 m.c.a.)</span>
                                </label>
                                <label
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checklist.pressao}
                                    onChange={(e) => setChecklist({ ...checklist, pressao: e.target.checked })}
                                    style={{ width: "16px", height: "16px" }}
                                  />
                                  <span>2. Substituição do registro com união roscável e veda-rosca tigre</span>
                                </label>
                                <label
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checklist.registro}
                                    onChange={(e) => setChecklist({ ...checklist, registro: e.target.checked })}
                                    style={{ width: "16px", height: "16px" }}
                                  />
                                  <span>3. Verificação de vazamento residual nas conexões de barrilete</span>
                                </label>
                                <label
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checklist.limpeza}
                                    onChange={(e) => setChecklist({ ...checklist, limpeza: e.target.checked })}
                                    style={{ width: "16px", height: "16px" }}
                                  />
                                  <span>4. Limpeza da área de serviço e descarte ecológico do material trocado</span>
                                </label>
                              </div>
                            </div>

                            {/* Registro Fotográfico Antes/Depois */}
                            <div className="emul-grid-2">
                              <div className="emul-card">
                                <span className="control-label">📸 Evidência Antes (Câmera Tablet)</span>
                                <div
                                  style={{
                                    height: "140px",
                                    background: "#1e293b",
                                    borderRadius: "10px",
                                    marginTop: "8px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    overflow: "hidden",
                                    position: "relative",
                                  }}
                                >
                                  <img
                                    src="https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=400&q=80"
                                    alt="Antes"
                                    style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.8 }}
                                  />
                                  <span
                                    style={{
                                      position: "absolute",
                                      bottom: "8px",
                                      left: "8px",
                                      background: "rgba(0,0,0,0.7)",
                                      color: "#f87171",
                                      padding: "2px 8px",
                                      borderRadius: "4px",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                    }}
                                  >
                                    Vazamento Ativo
                                  </span>
                                </div>
                              </div>
                              <div className="emul-card">
                                <span className="control-label">✅ Evidência Depois (Câmera Tablet)</span>
                                <div
                                  style={{
                                    height: "140px",
                                    background: "#1e293b",
                                    borderRadius: "10px",
                                    marginTop: "8px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    overflow: "hidden",
                                    position: "relative",
                                  }}
                                >
                                  <img
                                    src="https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=400&q=80"
                                    alt="Depois"
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                  />
                                  <span
                                    style={{
                                      position: "absolute",
                                      bottom: "8px",
                                      left: "8px",
                                      background: "rgba(0,0,0,0.7)",
                                      color: "#34d399",
                                      padding: "2px 8px",
                                      borderRadius: "4px",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                    }}
                                  >
                                    Registro Instalado & Estanque
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div style={{ marginTop: "14px", textAlign: "right" }}>
                              <button
                                type="button"
                                className="emul-btn emul-btn-primary"
                                onClick={() => {
                                  mostrarAviso("Checklist gravado com sucesso! Prosseguindo para assinatura S-Pen.");
                                  setSubTabTecnico("spen");
                                }}
                              >
                                Avançar para Assinatura do Cliente <ChevronRight size={14} />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB: ASSINATURA S-PEN */}
                        {subTabTecnico === "spen" && (
                          <div>
                            <div className="emul-card">
                              <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#38bdf8", margin: "0 0 6px 0" }}>
                                Termo de Conclusão & Aceite · Assinatura Digital S-Pen
                              </h3>
                              <p style={{ fontSize: "12px", color: "#94a3b8", margin: "0 0 12px 0" }}>
                                Solicite ao cliente para assinar com a caneta <strong>S-Pen</strong> ou com o dedo
                                diretamente no campo abaixo:
                              </p>

                              <div className="spen-canvas-box">
                                <canvas
                                  ref={canvasRef}
                                  width={600}
                                  height={180}
                                  onMouseDown={startDrawing}
                                  onMouseMove={draw}
                                  onMouseUp={stopDrawing}
                                  onMouseLeave={stopDrawing}
                                  onTouchStart={startDrawing}
                                  onTouchMove={draw}
                                  onTouchEnd={stopDrawing}
                                />
                                {!assinaturaSalva && (
                                  <div className="spen-hint-overlay">
                                    ✍️ Rabisque aqui com a caneta S-Pen ou mouse para assinar...
                                  </div>
                                )}
                              </div>

                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  flexWrap: "wrap",
                                  gap: "8px",
                                }}
                              >
                                <div style={{ display: "flex", gap: "8px" }}>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-secondary"
                                    onClick={limparAssinatura}
                                  >
                                    Limpar Assinatura
                                  </button>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-success"
                                    onClick={confirmarAssinatura}
                                  >
                                    <CheckCircle size={14} /> Confirmar & Salvar na OS
                                  </button>
                                </div>

                                {assinaturaSalva && (
                                  <span style={{ fontSize: "12px", color: "#34d399", fontWeight: 700 }}>
                                    ✓ Assinatura vinculada · Carimbo SHA-256 e GPS gravados!
                                  </span>
                                )}
                              </div>
                            </div>

                            {assinaturaSalva && (
                              <div style={{ marginTop: "14px", textAlign: "right" }}>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-primary"
                                  onClick={() => setSubTabTecnico("garantia")}
                                >
                                  Emitir Certificado de Garantia 90D <ChevronRight size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* SUBTAB: ALMOXARIFADO DA VIATURA */}
                        {subTabTecnico === "almoxarifado" && (
                          <div>
                            <div className="emul-card">
                              <div className="emul-card-header">
                                <span className="emul-card-title">
                                  <Package size={16} /> Estoque Móvel · Viatura 01 (Tangará da Serra)
                                </span>
                                <span style={{ fontSize: "12px", color: "#38bdf8" }}>34 itens catalogados</span>
                              </div>
                              <p style={{ fontSize: "12px", color: "#94a3b8", margin: "0 0 12px 0" }}>
                                Realize a baixa dos insumos utilizados diretamente na OS para reposição automática no
                                almoxarifado central:
                              </p>

                              <table style={{ width: "100%", fontSize: "13px", borderCollapse: "collapse" }}>
                                <thead>
                                  <tr
                                    style={{ color: "#64748b", borderBottom: "1px solid #1f2937", textAlign: "left" }}
                                  >
                                    <th style={{ padding: "8px 0" }}>Material / Insumo</th>
                                    <th style={{ padding: "8px 0", textAlign: "center" }}>Na Viatura</th>
                                    <th style={{ padding: "8px 0", textAlign: "center" }}>Usado na OS</th>
                                    <th style={{ padding: "8px 0", textAlign: "right" }}>Ação</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {pecasEstoque.map((peca) => (
                                    <tr key={peca.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                                      <td style={{ padding: "10px 0", fontWeight: 600 }}>{peca.nome}</td>
                                      <td
                                        style={{
                                          padding: "10px 0",
                                          textAlign: "center",
                                          color: "#38bdf8",
                                          fontWeight: 700,
                                        }}
                                      >
                                        {peca.qtd} un
                                      </td>
                                      <td
                                        style={{
                                          padding: "10px 0",
                                          textAlign: "center",
                                          color: "#f59e0b",
                                          fontWeight: 700,
                                        }}
                                      >
                                        {peca.uso} un
                                      </td>
                                      <td style={{ padding: "10px 0", textAlign: "right" }}>
                                        <button
                                          type="button"
                                          className="emul-btn emul-btn-secondary"
                                          style={{ padding: "4px 8px", fontSize: "11px" }}
                                          onClick={() => {
                                            setPecasEstoque((prev) =>
                                              prev.map((p) =>
                                                p.id === peca.id && p.qtd > 0
                                                  ? { ...p, qtd: p.qtd - 1, uso: p.uso + 1 }
                                                  : p,
                                              ),
                                            );
                                            mostrarAviso(`Baixa registrada: 1x ${peca.nome}`);
                                          }}
                                        >
                                          + Usar 1
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB: CERTIFICADO DE GARANTIA */}
                        {subTabTecnico === "garantia" && (
                          <div>
                            <div
                              className="emul-card"
                              style={{
                                background: "linear-gradient(135deg, #0c4a6e 0%, #082f49 100%)",
                                border: "1px solid #0284c7",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "flex-start",
                                  marginBottom: "14px",
                                }}
                              >
                                <div>
                                  <span
                                    style={{
                                      fontSize: "11px",
                                      textTransform: "uppercase",
                                      fontWeight: 800,
                                      color: "#38bdf8",
                                      letterSpacing: "0.05em",
                                    }}
                                  >
                                    Resolve Reparos & Serviços · Certificado Oficial
                                  </span>
                                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#ffffff", margin: "4px 0" }}>
                                    Garantia Pericial de 90 Dias
                                  </h3>
                                  <p style={{ fontSize: "12px", color: "#bae6fd", margin: 0 }}>
                                    Autenticação: RES-2026-TGA-98442 · Emitido em Tangará da Serra / MT
                                  </p>
                                </div>
                                <div style={{ background: "#ffffff", padding: "6px", borderRadius: "8px" }}>
                                  <SvgQrCode value="https://casanova.kytto.com.br/garantia/RES-2026-98442" size={60} />
                                </div>
                              </div>

                              <div
                                style={{
                                  fontSize: "13px",
                                  lineHeight: "1.6",
                                  color: "#e0f2fe",
                                  borderTop: "1px solid rgba(255,255,255,0.15)",
                                  paddingTop: "12px",
                                }}
                              >
                                <p style={{ margin: "0 0 8px 0" }}>
                                  <strong>Serviço Certificado:</strong> Substituição de registro de gaveta Docol 3/4 e
                                  teste hidrostático de pressão de rede.
                                </p>
                                <p style={{ margin: "0 0 8px 0" }}>
                                  <strong>Cliente Titular:</strong> Marcos Silveira (Tarumã) ·{" "}
                                  <strong>Responsável:</strong> Marcelo Rezende (Técnico RT)
                                </p>
                                <p style={{ margin: 0 }}>
                                  <strong>Vigência da Cobertura:</strong> 90 dias corridos a partir da assinatura
                                  digital em tablet.
                                </p>
                              </div>

                              <div style={{ marginTop: "16px", display: "flex", gap: "10px" }}>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-success"
                                  onClick={() =>
                                    mostrarAviso("Certificado de Garantia enviado em PDF para o WhatsApp do cliente!")
                                  }
                                >
                                  <Send size={13} /> Enviar PDF no WhatsApp do Cliente
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    mostrarAviso("Imprimindo via Bluetooth na impressora térmica da viatura...")
                                  }
                                >
                                  🖨️ Imprimir na Viatura
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* =========================================================
                      APP 2: CASA NOVA CORRETOR (SHOWROOM & COMERCIAL)
                      ========================================================= */}
                  {appSelecionado === "corretor" && (
                    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
                      {/* Header do App Corretor */}
                      <div className="app-internal-header corretor">
                        <div className="app-brand-info">
                          <h2>
                            <Building size={20} color="#34d399" /> Casa Nova Imóveis · Painel do Corretor
                          </h2>
                          <p>Plantão de Vendas · Corretor: Ricardo Silveira (CRECI 8.420-MT)</p>
                        </div>
                        <div className="app-header-badges">
                          <span className="sla-timer-chip">
                            <Clock size={12} /> SLA Roleta: {formatTimer(slaSegundos)}
                          </span>
                        </div>
                      </div>

                      {/* Sub-abas de Navegação do App Corretor */}
                      <div className="app-nav-internal-tabs">
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "showroom" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("showroom")}
                        >
                          <Tv size={14} /> Showroom TV (DeX)
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "roleta" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("roleta")}
                        >
                          <Sparkles size={14} /> Roleta de Leads (SLA 15m)
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "simulador" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("simulador")}
                        >
                          <Calculator size={14} /> Simulador Financiamento Caixa
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "comissoes" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("comissoes")}
                        >
                          <DollarSign size={14} /> Metas & Comissões
                        </button>
                      </div>

                      {/* Conteúdo da Aba Ativa do App Corretor */}
                      <div className="tablet-screen-body">
                        {/* SUBTAB: SHOWROOM DE IMÓVEIS */}
                        {subTabCorretor === "showroom" && (
                          <div>
                            <div className="emul-card" style={{ padding: 0, overflow: "hidden", position: "relative" }}>
                              <div style={{ position: "relative", height: "240px" }}>
                                <img
                                  src={imovelAtual.imagem}
                                  alt="Imóvel Showroom"
                                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                />
                                <div
                                  style={{
                                    position: "absolute",
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                    padding: "20px 16px 14px 16px",
                                    background: "linear-gradient(to top, rgba(15,23,42,0.95) 0%, transparent 100%)",
                                    color: "#ffffff",
                                  }}
                                >
                                  <div
                                    style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}
                                  >
                                    <div>
                                      <span
                                        style={{
                                          background: "#059669",
                                          color: "#ffffff",
                                          padding: "2px 8px",
                                          borderRadius: "4px",
                                          fontSize: "11px",
                                          fontWeight: 700,
                                        }}
                                      >
                                        Disponível para Visita Imediata
                                      </span>
                                      <h3 style={{ fontSize: "18px", fontWeight: 800, margin: "6px 0 2px 0" }}>
                                        {imovelAtual.titulo}
                                      </h3>
                                      <p style={{ fontSize: "12px", color: "#cbd5e1", margin: 0 }}>
                                        {imovelAtual.bairro}
                                      </p>
                                    </div>
                                    <div style={{ textAlign: "right" }}>
                                      <span style={{ fontSize: "20px", fontWeight: 800, color: "#34d399" }}>
                                        {imovelAtual.preco}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div style={{ padding: "16px" }}>
                                <div
                                  style={{
                                    display: "flex",
                                    gap: "16px",
                                    fontSize: "12px",
                                    color: "#94a3b8",
                                    marginBottom: "12px",
                                  }}
                                >
                                  <span>📐 {imovelAtual.metragem}</span>
                                  <span>🛏️ {imovelAtual.quartos}</span>
                                  <span>🚗 {imovelAtual.vagas}</span>
                                </div>
                                <p style={{ fontSize: "13px", color: "#cbd5e1", margin: "0 0 14px 0" }}>
                                  <strong>Destaques:</strong> {imovelAtual.destaques}
                                </p>

                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    flexWrap: "wrap",
                                    gap: "8px",
                                  }}
                                >
                                  <div style={{ display: "flex", gap: "6px" }}>
                                    {imoveisShowroom.map((imv, i) => (
                                      <button
                                        type="button"
                                        key={`dot-${imv.titulo}`}
                                        style={{
                                          width: "12px",
                                          height: "12px",
                                          borderRadius: "50%",
                                          background: imovelShowroomIndex === i ? "#34d399" : "#334155",
                                          border: "none",
                                          cursor: "pointer",
                                        }}
                                        onClick={() => setImovelShowroomIndex(i)}
                                      />
                                    ))}
                                  </div>

                                  <div style={{ display: "flex", gap: "8px" }}>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-secondary"
                                      onClick={() =>
                                        mostrarAviso("Espelhando apresentação em tela cheia na TV via Samsung DeX!")
                                      }
                                    >
                                      <Tv size={14} /> Modo TV (Samsung DeX)
                                    </button>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-success"
                                      onClick={() => {
                                        mostrarAviso("Ficha do imóvel carregada no simulador de financiamento!");
                                        setSimValorImovel(
                                          imovelShowroomIndex === 0
                                            ? 850000
                                            : imovelShowroomIndex === 1
                                              ? 1250000
                                              : 580000,
                                        );
                                        setSubTabCorretor("simulador");
                                      }}
                                    >
                                      <Calculator size={14} /> Simular Financiamento
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB: ROLETA DE LEADS */}
                        {subTabCorretor === "roleta" && (
                          <div>
                            <div className="emul-card" style={{ marginBottom: "14px" }}>
                              <div className="emul-card-header">
                                <span className="emul-card-title">
                                  <Sparkles size={16} color="#34d399" /> Novo Lead Recebido pela Roleta
                                </span>
                                <span className="sla-timer-chip">⏱️ SLA Restante: {formatTimer(slaSegundos)}</span>
                              </div>
                              <p style={{ fontSize: "13px", color: "#e2e8f0", margin: "6px 0 12px 0" }}>
                                <strong>Nome:</strong> Fernando Henrique Santos
                                <br />
                                <strong>Telefone:</strong> (65) 99901-2244
                                <br />
                                <strong>Origem:</strong> Portal ZAP Imóveis (Interesse: Residencial Tarumã · Ref CS1042)
                                <br />
                                <strong>Perfil:</strong> Compra à vista ou Financiamento Caixa · Renda declarada R$
                                22.000
                              </p>

                              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-success"
                                  onClick={() =>
                                    window.open(
                                      "https://wa.me/5565999012244?text=Olá%20Fernando,%20sou%20Ricardo%20da%20Casa%20Nova%20Imóveis!",
                                      "_blank",
                                    )
                                  }
                                >
                                  <MessageCircle size={14} /> Abrir WhatsApp Imediato
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-primary"
                                  onClick={() => mostrarAviso("Iniciando discagem para (65) 99901-2244...")}
                                >
                                  <Phone size={14} /> Ligar pelo Tablet
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    mostrarAviso("Lead qualificado como 'Visita Agendada para Sábado 10h'!")
                                  }
                                >
                                  <UserCheck size={14} /> Qualificar Lead
                                </button>
                              </div>
                            </div>

                            <div className="emul-card">
                              <span className="control-label">Fila de Corretores de Plantão (Round-Robin)</span>
                              <div
                                style={{
                                  marginTop: "10px",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "8px",
                                  fontSize: "13px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    padding: "6px 0",
                                    borderBottom: "1px solid #1f2937",
                                  }}
                                >
                                  <span>1. Ricardo Silveira (Você)</span>
                                  <span style={{ color: "#34d399", fontWeight: 700 }}>Atendendo Agora</span>
                                </div>
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    padding: "6px 0",
                                    borderBottom: "1px solid #1f2937",
                                  }}
                                >
                                  <span>2. Amanda Cristina</span>
                                  <span style={{ color: "#94a3b8" }}>Próxima na Fila</span>
                                </div>
                                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
                                  <span>3. Carlos Eduardo</span>
                                  <span style={{ color: "#94a3b8" }}>Em Atendimento Externo</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB: SIMULADOR HABITACIONAL CAIXA */}
                        {subTabCorretor === "simulador" && (
                          <div className="caixa-calc-box">
                            <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#34d399", margin: "0 0 14px 0" }}>
                              Calculadora de Financiamento Imobiliário Caixa
                            </h3>

                            <div className="caixa-slider-group">
                              <label>
                                <span>Valor do Imóvel</span>
                                <span className="val">R$ {simValorImovel.toLocaleString("pt-BR")}</span>
                              </label>
                              <input
                                type="range"
                                min={150000}
                                max={2000000}
                                step={10000}
                                value={simValorImovel}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setSimValorImovel(val);
                                  if (simEntrada > val * 0.8) setSimEntrada(Math.round(val * 0.2));
                                }}
                                className="caixa-slider"
                              />
                            </div>

                            <div className="caixa-slider-group">
                              <label>
                                <span>Entrada (Mínimo 20%)</span>
                                <span className="val">
                                  R$ {simEntrada.toLocaleString("pt-BR")} (
                                  {Math.round((simEntrada / simValorImovel) * 100)}%)
                                </span>
                              </label>
                              <input
                                type="range"
                                min={Math.round(simValorImovel * 0.2)}
                                max={Math.round(simValorImovel * 0.8)}
                                step={5000}
                                value={simEntrada}
                                onChange={(e) => setSimEntrada(Number(e.target.value))}
                                className="caixa-slider"
                              />
                            </div>

                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: "12px",
                                marginBottom: "14px",
                              }}
                            >
                              <div>
                                <label
                                  style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}
                                >
                                  Prazo: {simMeses} meses ({Math.round(simMeses / 12)} anos)
                                </label>
                                <select
                                  value={simMeses}
                                  onChange={(e) => setSimMeses(Number(e.target.value))}
                                  style={{
                                    width: "100%",
                                    background: "#1f2937",
                                    color: "#ffffff",
                                    border: "1px solid #374151",
                                    padding: "8px",
                                    borderRadius: "8px",
                                  }}
                                >
                                  <option value={180}>180 meses (15 anos)</option>
                                  <option value={240}>240 meses (20 anos)</option>
                                  <option value={300}>300 meses (25 anos)</option>
                                  <option value={360}>360 meses (30 anos)</option>
                                  <option value={420}>420 meses (35 anos)</option>
                                </select>
                              </div>
                              <div>
                                <label
                                  style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}
                                >
                                  Tabela de Amortização
                                </label>
                                <select
                                  value={simAmortizacao}
                                  onChange={(e) => setSimAmortizacao(e.target.value as "SAC" | "PRICE")}
                                  style={{
                                    width: "100%",
                                    background: "#1f2937",
                                    color: "#ffffff",
                                    border: "1px solid #374151",
                                    padding: "8px",
                                    borderRadius: "8px",
                                  }}
                                >
                                  <option value="SAC">SAC (Parcelas Decrescentes)</option>
                                  <option value="PRICE">PRICE (Parcelas Fixas)</option>
                                </select>
                              </div>
                            </div>

                            {/* Resultados Calculados ao Vivo */}
                            <div className="caixa-result-card">
                              <div className="caixa-result-item">
                                <div className="label">1ª Parcela</div>
                                <div className="value">R$ {Math.round(primeiraParcela).toLocaleString("pt-BR")}</div>
                              </div>
                              <div className="caixa-result-item">
                                <div className="label">Última Parcela</div>
                                <div className="value">
                                  R${" "}
                                  {Math.round(
                                    simAmortizacao === "SAC" ? ultimaParcelaSac : primeiraParcela,
                                  ).toLocaleString("pt-BR")}
                                </div>
                              </div>
                              <div className="caixa-result-item">
                                <div className="label">Renda Mínima</div>
                                <div className="value">R$ {Math.round(rendaMinima).toLocaleString("pt-BR")}</div>
                              </div>
                              <div className="caixa-result-item">
                                <div className="label">Valor Financiado</div>
                                <div className="value">R$ {valorFinanciado.toLocaleString("pt-BR")}</div>
                              </div>
                            </div>

                            <div style={{ marginTop: "14px", textAlign: "right" }}>
                              <button
                                type="button"
                                className="emul-btn emul-btn-success"
                                onClick={() =>
                                  mostrarAviso("Simulação gerada em PDF e pronta para envio no WhatsApp do cliente!")
                                }
                              >
                                <Send size={13} /> Enviar Proposta de Financiamento ao Cliente
                              </button>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB: METAS & COMISSÕES */}
                        {subTabCorretor === "comissoes" && (
                          <div>
                            <div className="emul-grid-2">
                              <div className="emul-card">
                                <span className="control-label">Minha Produção no Mês</span>
                                <h3 style={{ fontSize: "24px", fontWeight: 800, color: "#34d399", margin: "6px 0" }}>
                                  R$ 2.450.000,00
                                </h3>
                                <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0 }}>
                                  Meta do Mês: R$ 2.000.000,00 · <strong>122% Batida!</strong>
                                </p>
                              </div>

                              <div className="emul-card">
                                <span className="control-label">Comissão Líquida a Receber</span>
                                <h3 style={{ fontSize: "24px", fontWeight: 800, color: "#38bdf8", margin: "6px 0" }}>
                                  R$ 36.750,00
                                </h3>
                                <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0 }}>
                                  Próximo fechamento: 30 de Novembro · Via Pix
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Barra de Navegação Inferior (One UI Gesture Bar) */}
                  <div className="samsung-nav-bottom-bar">
                    <div className="samsung-gesture-pill" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            ABA 2: DOWNLOADS DOS APKS NATIVOS & QR CODE
            =================================================================== */}
        {abaPrincipal === "downloads" && (
          <div className="downloads-section-grid">
            {/* CARD 1: RESOLVE TÉCNICO */}
            <div className="apk-download-card">
              <div>
                <div className="apk-card-top">
                  <div className="apk-app-icon tecnico">
                    <Wrench size={30} />
                  </div>
                  <div className="apk-qr-container">
                    <SvgQrCode
                      value="https://casanova.kytto.com.br/downloads/ResolveTecnico_SamsungGalaxyTab_v2.5.apk"
                      size={90}
                    />
                  </div>
                </div>

                <h3 style={{ fontSize: "22px", fontWeight: 800, color: "#ffffff", margin: "0 0 4px 0" }}>
                  Resolve Técnico
                </h3>
                <span style={{ fontSize: "12px", color: "#38bdf8", fontFamily: "monospace" }}>
                  br.com.kytto.resolve.tecnico
                </span>
                <p style={{ fontSize: "13px", color: "#94a3b8", margin: "12px 0 16px 0", lineHeight: "1.5" }}>
                  Aplicativo de campo e viatura para gestão de Ordens de Serviço (OS), laudos fotográficos com a câmera
                  do tablet, assinatura com S-Pen, almoxarifado de reposição e modo offline de contingência rural.
                </p>

                <table className="apk-meta-table">
                  <tbody>
                    <tr>
                      <td className="key">Versão</td>
                      <td className="val">v2.5.0 (Build 25000)</td>
                    </tr>
                    <tr>
                      <td className="key">Tamanho</td>
                      <td className="val">17 KB (Leve e Rápido)</td>
                    </tr>
                    <tr>
                      <td className="key">Target SDK</td>
                      <td className="val">Android 14 (API 34) · Min API 26</td>
                    </tr>
                    <tr>
                      <td className="key">Assinatura</td>
                      <td className="val">APK Signature Scheme v2 & v3</td>
                    </tr>
                    <tr>
                      <td className="key">Compatibilidade</td>
                      <td className="val">Samsung Galaxy Tab S7/S8/S9 / Tab A</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <a
                  href="/downloads/ResolveTecnico_SamsungGalaxyTab_v2.5.apk"
                  download="ResolveTecnico_SamsungGalaxyTab_v2.5.apk"
                  className="btn-download-big tecnico"
                >
                  <Download size={18} />
                  Baixar APK Resolve Técnico (.apk)
                </a>
                <p style={{ textAlign: "center", fontSize: "11px", color: "#64748b", margin: "8px 0 0 0" }}>
                  Aponte a câmera do tablet para o QR Code acima para baixar direto
                </p>
              </div>
            </div>

            {/* CARD 2: CASA NOVA CORRETOR */}
            <div className="apk-download-card">
              <div>
                <div className="apk-card-top">
                  <div className="apk-app-icon corretor">
                    <Building size={30} />
                  </div>
                  <div className="apk-qr-container">
                    <SvgQrCode
                      value="https://casanova.kytto.com.br/downloads/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
                      size={90}
                    />
                  </div>
                </div>

                <h3 style={{ fontSize: "22px", fontWeight: 800, color: "#ffffff", margin: "0 0 4px 0" }}>
                  Casa Nova Corretor
                </h3>
                <span style={{ fontSize: "12px", color: "#34d399", fontFamily: "monospace" }}>
                  br.com.kytto.casanova.corretor
                </span>
                <p style={{ fontSize: "13px", color: "#94a3b8", margin: "12px 0 16px 0", lineHeight: "1.5" }}>
                  Aplicativo de showroom imobiliário e esteira comercial para corretores da Imobiliária Casa Nova. Modo
                  apresentação em tela cheia para TV (Samsung DeX), Roleta de Leads ativa com SLA de 15 minutos e
                  simulador Caixa.
                </p>

                <table className="apk-meta-table">
                  <tbody>
                    <tr>
                      <td className="key">Versão</td>
                      <td className="val">v3.2.0 (Build 32000)</td>
                    </tr>
                    <tr>
                      <td className="key">Tamanho</td>
                      <td className="val">17 KB (Otimizado)</td>
                    </tr>
                    <tr>
                      <td className="key">Target SDK</td>
                      <td className="val">Android 14 (API 34) · Min API 26</td>
                    </tr>
                    <tr>
                      <td className="key">Assinatura</td>
                      <td className="val">APK Signature Scheme v2 & v3</td>
                    </tr>
                    <tr>
                      <td className="key">Otimização</td>
                      <td className="val">Samsung DeX / Smart View / S-Pen</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <a
                  href="/downloads/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
                  download="CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
                  className="btn-download-big corretor"
                >
                  <Download size={18} />
                  Baixar APK Casa Nova Corretor (.apk)
                </a>
                <p style={{ textAlign: "center", fontSize: "11px", color: "#64748b", margin: "8px 0 0 0" }}>
                  Aponte a câmera do tablet para o QR Code acima para baixar direto
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            ABA 3: ESPECIFICAÇÕES DE ENGENHARIA SAMSUNG
            =================================================================== */}
        {abaPrincipal === "arquitetura" && (
          <div
            style={{
              marginTop: "30px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "20px",
            }}
          >
            <div className="emul-card" style={{ padding: "24px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px", color: "#38bdf8", marginBottom: "12px" }}
              >
                <Tv size={24} />
                <h3 style={{ fontSize: "18px", fontWeight: 800, margin: 0 }}>Samsung DeX & Smart View</h3>
              </div>
              <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: "1.6" }}>
                O aplicativo <strong>Casa Nova Corretor</strong> suporta nativamente o modo desktop Samsung DeX. Ao
                conectar o tablet por HDMI ou sem fio (Smart View) em televisores do showroom ou do estande de vendas, a
                interface redimensiona dinamicamente para resolução 4K/Full HD sem perdas visuais.
              </p>
            </div>

            <div className="emul-card" style={{ padding: "24px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px", color: "#34d399", marginBottom: "12px" }}
              >
                <PenTool size={24} />
                <h3 style={{ fontSize: "18px", fontWeight: 800, margin: 0 }}>Integração S-Pen com Rejeição de Palma</h3>
              </div>
              <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: "1.6" }}>
                No <strong>Resolve Técnico</strong>, o componente de assinatura foi desenvolvido com suporte a eventos
                de ponteiro nativos e rejeição de palma da mão (Palm Rejection), permitindo que o cliente assine o laudo
                na tela do tablet de forma tão fluida e natural quanto no papel.
              </p>
            </div>

            <div className="emul-card" style={{ padding: "24px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px", color: "#f59e0b", marginBottom: "12px" }}
              >
                <WifiOff size={24} />
                <h3 style={{ fontSize: "18px", fontWeight: 800, margin: 0 }}>Contingência Offline para Zonas Rurais</h3>
              </div>
              <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: "1.6" }}>
                As viaturas em Tangará da Serra atendem perímetros rurais sem cobertura de dados. O WebView nativo
                monitora erros de rede e faz fallback automático para os recursos locais embutidos em{" "}
                <code>file:///android_asset/www/</code>, gravando ações no banco local para envio em lote assim que o 5G
                é restabelecido.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
