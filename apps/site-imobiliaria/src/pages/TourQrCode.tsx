import {
  ArrowLeft,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Maximize2,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Share2,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { precos } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { enderecoVideo, videosDoImovel } from "../lib/videos";

export function TourQrCode() {
  const { codigo = "" } = useParams();
  const [params] = useSearchParams();
  const chave = codigo || params.get("id") || params.get("codigo") || "ap2670";
  const navigate = useNavigate();
  const site = useSite();

  const r = useCarregar(() => api.imobiliaria.publico.detalhe.query({ site: SITE, chave }), [chave]);
  const imovel = r.dados?.imovel;

  // Lista de vídeos e fotos do imóvel
  const videosDisponiveis = useMemo(() => {
    if (!imovel) return [];
    return videosDoImovel(imovel);
  }, [imovel]);

  const fotos = useMemo(() => {
    if (!imovel?.fotos) return [];
    return [...imovel.fotos].sort((a, b) => a.ordem - b.ordem);
  }, [imovel?.fotos]);

  // Modo de visualização: se houver vídeo gravado, começa direto em "video"; caso contrário, "tour-auto"
  const [modo, setModo] = useState<"video" | "tour-auto" | "360">("video");
  const [videoAtivoIdx, _setVideoAtivoIdx] = useState(0);
  const [videoFalhou, setVideoFalhou] = useState(false);
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [somAtivo, setSomAtivo] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Define modo inicial conforme vídeos disponíveis
  useEffect(() => {
    if (videosDisponiveis.length > 0 && !videoFalhou) {
      setModo("video");
    } else {
      setModo("tour-auto");
    }
  }, [videosDisponiveis.length, videoFalhou]);

  // Estados do formulário "Receber fotos no WhatsApp"
  const [nomeLead, setNomeLead] = useState("");
  const [whatsLead, setWhatsLead] = useState("");
  const [consentimentoLead, setConsentimentoLead] = useState(false);
  const [leadEnviado, setLeadEnviado] = useState(false);

  useSeo({
    titulo: imovel ? `Vídeo Tour · ${imovel.titulo} · ${site.marca.nome}` : `Vídeo Tour · ${site.marca.nome}`,
    descricao: imovel
      ? `Assista ao vídeo tour do imóvel ${imovel.codigo.toUpperCase()} em ${imovel.bairro}. Conheça cada cômodo em alta definição no seu celular.`
      : site.marca.nome,
  });

  // Registra leitura de QR Code no histórico local
  useEffect(() => {
    if (!imovel) return;
    try {
      const leituras = JSON.parse(localStorage.getItem("cn-leituras-placas") || "[]");
      const novaLeitura = {
        codigo: imovel.codigo.toUpperCase(),
        titulo: imovel.titulo,
        bairro: imovel.bairro,
        data: new Date().toISOString(),
      };
      leituras.unshift(novaLeitura);
      localStorage.setItem("cn-leituras-placas", JSON.stringify(leituras.slice(0, 50)));
    } catch {}
  }, [imovel]);

  const irParaFoto = useCallback(
    (novoIndice: number) => {
      if (fotos.length === 0) return;
      const total = fotos.length;
      const indiceNormalizado = ((novoIndice % total) + total) % total;
      setIndiceFoto(indiceNormalizado);
    },
    [fotos.length],
  );

  // Auto-play do tour em vídeo automático por cômodos (avança a cada 4 segundos)
  useEffect(() => {
    if (modo !== "tour-auto" || pausado || fotos.length <= 1) return;
    const timer = setInterval(() => {
      irParaFoto(indiceFoto + 1);
    }, 4000);
    return () => clearInterval(timer);
  }, [modo, pausado, indiceFoto, fotos.length, irParaFoto]);

  // Navegação por teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setPausado(true);
        irParaFoto(indiceFoto + 1);
      } else if (e.key === "ArrowLeft") {
        setPausado(true);
        irParaFoto(indiceFoto - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [indiceFoto, irParaFoto]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    if (Math.abs(diff) > 40) {
      setPausado(true);
      if (diff < 0) irParaFoto(indiceFoto + 1);
      else irParaFoto(indiceFoto - 1);
    }
    touchStartX.current = null;
  };

  const compartilhar = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Vídeo Tour · ${imovel?.titulo || "Imóvel Casa Nova"}`,
          text: `Confira o vídeo tour completo do imóvel ${imovel?.codigo?.toUpperCase()} em Tangará da Serra:`,
          url: window.location.href,
        });
        return;
      } catch {}
    }
    navigator.clipboard?.writeText(window.location.href);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const enviarLeadFotos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imovel || !consentimentoLead || !nomeLead.trim() || !whatsLead.trim()) return;
    try {
      const pedidos = JSON.parse(localStorage.getItem("cn-pedidos-fotos") || "[]");
      pedidos.unshift({
        codigo: imovel.codigo.toUpperCase(),
        titulo: imovel.titulo,
        bairro: imovel.bairro,
        nome: nomeLead.trim(),
        telefone: whatsLead.trim(),
        data: new Date().toISOString(),
      });
      localStorage.setItem("cn-pedidos-fotos", JSON.stringify(pedidos.slice(0, 50)));
    } catch {}
    setLeadEnviado(true);
    const msg = encodeURIComponent(
      `Olá! Assisti ao Vídeo Tour do imóvel ${imovel.codigo.toUpperCase()} (${imovel.titulo}, ${imovel.bairro}) pelo celular e quero receber a ficha completa e book de fotos no WhatsApp.\n\nNome: ${nomeLead.trim()}\nTelefone: ${whatsLead.trim()}`,
    );
    const linkZap = `https://wa.me/5565999025800?text=${msg}`;
    window.open(linkZap, "_blank");
  };

  if (r.carregando) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          color: "#0f172a",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            width: "44px",
            height: "44px",
            border: "3px solid #e2e8f0",
            borderTopColor: "#059669",
            borderRadius: "50%",
            animation: "girar 0.8s linear infinite",
          }}
        />
        <style>{`@keyframes girar { to { transform: rotate(360deg); } }`}</style>
        <p style={{ marginTop: "16px", color: "#64748b", fontSize: "15px", fontWeight: 600 }}>
          Carregando Vídeo Tour em alta definição…
        </p>
      </div>
    );
  }

  if (!imovel) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          color: "#0f172a",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
          padding: "24px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            background: "#fee2e2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "16px",
          }}
        >
          <Film size={28} color="#ef4444" />
        </div>
        <h1 style={{ fontSize: "20px", fontWeight: 700, margin: "0 0 8px 0" }}>Imóvel não encontrado</h1>
        <p style={{ color: "#64748b", maxWidth: "340px", fontSize: "14px", lineHeight: 1.5, margin: "0 0 20px 0" }}>
          Não localizamos o imóvel com o código "{chave}". Ele pode ter sido atualizado ou já negociado.
        </p>
        <button
          type="button"
          onClick={() => navigate("/imoveis")}
          style={{
            padding: "12px 24px",
            background: "#059669",
            color: "#ffffff",
            border: "none",
            borderRadius: "12px",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(5,150,105,0.25)",
          }}
        >
          Ver outros imóveis disponíveis
        </button>
      </div>
    );
  }

  const codFormatado = imovel.codigo.toUpperCase();
  const telVendas = "(65) 3325-1310";
  const telLimpo = telVendas.replace(/\D/g, "");
  const msgWhats = encodeURIComponent(
    `Olá! Assisti ao Vídeo Tour do imóvel ${codFormatado} (${imovel.titulo}, ${imovel.bairro}) pelo QR Code e quero agendar uma visita presencial!`,
  );
  const linkWhats = `https://wa.me/5565999025800?text=${msgWhats}`;
  const precoFormatado = precos(imovel);

  const fatos = [
    imovel.quartos ? `${imovel.quartos} quartos` : null,
    imovel.suites ? `${imovel.suites} suíte(s)` : null,
    imovel.banheiros ? `${imovel.banheiros} banheiro(s)` : null,
    imovel.vagas ? `${imovel.vagas} vaga(s)` : null,
    imovel.areaConstruida ? `${imovel.areaConstruida} m² construídos` : null,
    imovel.areaTerreno ? `${imovel.areaTerreno} m² de terreno` : null,
  ].filter(Boolean);

  const videoAtual = videosDisponiveis[videoAtivoIdx];
  const midiaVideo = videoAtual ? enderecoVideo(videoAtual.url) : null;

  return (
    <div
      style={{
        maxWidth: "600px",
        margin: "0 auto",
        minHeight: "100vh",
        background: "#f8fafc",
        color: "#0f172a",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* CABEÇALHO CLEAN MOBILE-FIRST */}
      <header
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 50,
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <Link
          to="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            textDecoration: "none",
            color: "#062b19",
          }}
        >
          <img
            src="/marcas/casanova/logo.png"
            alt="Casa Nova Imóveis"
            style={{ height: "26px", width: "auto" }}
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
            }}
          />
          <span style={{ fontSize: "14px", fontWeight: 800, letterSpacing: "-0.3px", color: "#062b19" }}>
            CASA NOVA
          </span>
        </Link>

        {/* Botoes de Acao do Topo */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={compartilhar}
            aria-label="Compartilhar"
            style={{
              background: copiado ? "#ecfdf5" : "#f1f5f9",
              color: copiado ? "#059669" : "#475569",
              border: copiado ? "1px solid #a7f3d0" : "1px solid #e2e8f0",
              borderRadius: "20px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "5px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            {copiado ? <Check size={14} color="#059669" /> : <Share2 size={14} />}
            <span>{copiado ? "Copiado!" : "Compartilhar"}</span>
          </button>

          <Link
            to={`/imovel/${imovel.slug}`}
            style={{
              background: "#f1f5f9",
              color: "#475569",
              border: "1px solid #e2e8f0",
              borderRadius: "20px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "5px",
              textDecoration: "none",
            }}
          >
            <span>Ficha</span>
            <ExternalLink size={13} />
          </Link>
        </div>
      </header>

      {/* ÁREA PRINCIPAL DO TOUR */}
      <div style={{ padding: "16px 16px 0 16px" }}>
        {/* SELETOR DE MODOS: VÍDEO TOUR | FOTOS POR CÔMODO | 360 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "10px",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            {videosDisponiveis.length > 0 && !videoFalhou && (
              <button
                type="button"
                onClick={() => setModo("video")}
                style={{
                  padding: "7px 13px",
                  borderRadius: "24px",
                  border: "none",
                  background: modo === "video" ? "#059669" : "#ffffff",
                  color: modo === "video" ? "#ffffff" : "#475569",
                  boxShadow: modo === "video" ? "0 2px 6px rgba(5,150,105,0.3)" : "0 1px 3px rgba(0,0,0,0.05)",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.2s",
                }}
              >
                <Film size={14} />
                <span>Vídeo Tour</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setModo("tour-auto")}
              style={{
                padding: "7px 13px",
                borderRadius: "24px",
                border: "none",
                background: modo === "tour-auto" ? "#059669" : "#ffffff",
                color: modo === "tour-auto" ? "#ffffff" : "#475569",
                boxShadow: modo === "tour-auto" ? "0 2px 6px rgba(5,150,105,0.3)" : "0 1px 3px rgba(0,0,0,0.05)",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.2s",
              }}
            >
              <Camera size={14} />
              <span>Fotos por Cômodo ({fotos.length})</span>
            </button>

            {imovel.tourUrl && (
              <button
                type="button"
                onClick={() => setModo("360")}
                style={{
                  padding: "7px 13px",
                  borderRadius: "24px",
                  border: "none",
                  background: modo === "360" ? "#059669" : "#ffffff",
                  color: modo === "360" ? "#ffffff" : "#475569",
                  boxShadow: modo === "360" ? "0 2px 6px rgba(5,150,105,0.3)" : "0 1px 3px rgba(0,0,0,0.05)",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.2s",
                }}
              >
                <Maximize2 size={14} />
                <span>Tour 360°</span>
              </button>
            )}
          </div>

          <span
            style={{
              fontSize: "11px",
              color: "#64748b",
              fontWeight: 600,
              background: "#ffffff",
              padding: "4px 8px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            HD 1080p
          </span>
        </div>

        {/* CONTAINER DO PLAYER / FOTOS */}
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "16/9",
            borderRadius: "16px",
            overflow: "hidden",
            background: "#0f172a",
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.12)",
          }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {/* MODO 1: REPRODUTOR DE VÍDEO REAL */}
          {modo === "video" && midiaVideo && !videoFalhou ? (
            <div style={{ width: "100%", height: "100%", position: "relative" }}>
              {midiaVideo.tipo === "arquivo" ? (
                <>
                  <video
                    ref={videoRef}
                    src={midiaVideo.url}
                    controls
                    autoPlay
                    playsInline
                    muted={!somAtivo}
                    onError={() => {
                      console.warn("Vídeo tour principal indisponível, alternando para tour por cômodos");
                      setVideoFalhou(true);
                      setModo("tour-auto");
                    }}
                    style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }}
                  />

                  {/* Botão de áudio para iOS Safari */}
                  {!somAtivo && (
                    <button
                      type="button"
                      onClick={() => {
                        setSomAtivo(true);
                        if (videoRef.current) {
                          videoRef.current.muted = false;
                          videoRef.current.play().catch(() => {});
                        }
                      }}
                      style={{
                        position: "absolute",
                        bottom: "16px",
                        left: "16px",
                        background: "rgba(0,0,0,0.75)",
                        backdropFilter: "blur(6px)",
                        color: "#ffffff",
                        border: "1px solid rgba(255,255,255,0.2)",
                        borderRadius: "20px",
                        padding: "6px 12px",
                        fontSize: "12px",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        cursor: "pointer",
                        zIndex: 20,
                      }}
                    >
                      <Volume2 size={15} color="#34d399" />
                      <span>Toque para ativar o som</span>
                    </button>
                  )}
                </>
              ) : midiaVideo.tipo === "incorporado" ? (
                <iframe
                  title={videoAtual?.titulo || "Vídeo Tour"}
                  src={`${midiaVideo.url}?autoplay=1&mute=0&rel=0`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  style={{ width: "100%", height: "100%", border: "none" }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    padding: "20px",
                    textAlign: "center",
                    color: "#ffffff",
                  }}
                >
                  <Film size={40} color="#34d399" />
                  <p style={{ marginTop: "12px", fontSize: "14px", color: "rgba(255,255,255,0.9)" }}>
                    {videoAtual?.titulo || "Apresentação em vídeo do imóvel"}
                  </p>
                  <a
                    href={midiaVideo.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      marginTop: "10px",
                      padding: "8px 16px",
                      background: "#059669",
                      color: "#ffffff",
                      borderRadius: "8px",
                      fontWeight: 700,
                      textDecoration: "none",
                      fontSize: "13px",
                    }}
                  >
                    Abrir Vídeo Externo
                  </a>
                </div>
              )}
            </div>
          ) : null}

          {/* MODO 2: TOUR POR CÔMODOS (KEN BURNS EFFECT) */}
          {(modo === "tour-auto" || videoFalhou) && (
            <div style={{ width: "100%", height: "100%", position: "relative" }}>
              {/* Fotos com Transição Suave */}
              {fotos.map((foto, idx) => {
                const ativa = idx === indiceFoto;
                return (
                  <div
                    key={`foto-${foto.url || idx}`}
                    style={{
                      position: "absolute",
                      inset: 0,
                      opacity: ativa ? 1 : 0,
                      transition: "opacity 0.8s ease-in-out",
                      overflow: "hidden",
                    }}
                  >
                    <img
                      src={foto.url}
                      alt={foto.legenda || `Cômodo ${idx + 1}`}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        transform: ativa ? "scale(1.05) translate(0.5%, -0.5%)" : "scale(1)",
                        transition: "transform 4.5s ease-out",
                      }}
                    />
                  </div>
                );
              })}

              {/* Overlay Superior com Barra de Progresso e Legenda */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  padding: "12px 14px 28px 14px",
                  background: "linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 100%)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  zIndex: 10,
                }}
              >
                {/* Barras de Progresso estilo Stories */}
                {fotos.length > 1 && (
                  <div style={{ display: "flex", gap: "3px", width: "100%" }}>
                    {fotos.map((f, k) => (
                      <div
                        key={`b-${f.url || k}`}
                        style={{
                          flex: 1,
                          height: "3px",
                          borderRadius: "2px",
                          background:
                            k === indiceFoto ? "#34d399" : k < indiceFoto ? "#ffffff" : "rgba(255,255,255,0.3)",
                          transition: "background 0.3s",
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Tag do Cômodo Ativo + Controles */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    style={{
                      background: "rgba(6, 43, 25, 0.85)",
                      backdropFilter: "blur(4px)",
                      color: "#ffffff",
                      padding: "4px 10px",
                      borderRadius: "14px",
                      fontSize: "12px",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <span>📸</span>
                    <span>{fotos[indiceFoto]?.legenda || `Cômodo ${indiceFoto + 1} de ${fotos.length}`}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setPausado((p) => !p)}
                    aria-label={pausado ? "Retomar" : "Pausar"}
                    style={{
                      background: "rgba(0,0,0,0.5)",
                      backdropFilter: "blur(4px)",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "50%",
                      width: "30px",
                      height: "30px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    {pausado ? <Play size={14} /> : <Pause size={14} />}
                  </button>
                </div>
              </div>

              {/* Setas Laterais de Navegação */}
              {fotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPausado(true);
                      irParaFoto(indiceFoto - 1);
                    }}
                    aria-label="Anterior"
                    style={{
                      position: "absolute",
                      left: "8px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "rgba(0,0,0,0.4)",
                      border: "none",
                      borderRadius: "50%",
                      width: "34px",
                      height: "34px",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      zIndex: 15,
                    }}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPausado(true);
                      irParaFoto(indiceFoto + 1);
                    }}
                    aria-label="Próximo"
                    style={{
                      position: "absolute",
                      right: "8px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "rgba(0,0,0,0.4)",
                      border: "none",
                      borderRadius: "50%",
                      width: "34px",
                      height: "34px",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      zIndex: 15,
                    }}
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>
          )}

          {/* MODO 3: TOUR 360 */}
          {modo === "360" && imovel.tourUrl && (
            <iframe
              src={imovel.tourUrl}
              title="Tour 360° do Imóvel"
              allow="fullscreen; accelerometer; gyroscope"
              allowFullScreen
              style={{ width: "100%", height: "100%", border: "none" }}
            />
          )}
        </div>

        {/* REEL DE CÔMODOS / MINIATURAS (HORIZONTAL SCROLL) */}
        {fotos.length > 1 && (
          <div
            style={{
              display: "flex",
              gap: "6px",
              overflowX: "auto",
              padding: "10px 2px",
              WebkitOverflowScrolling: "touch",
            }}
          >
            {fotos.map((f, k) => (
              <button
                key={`thumb-${f.url || k}`}
                type="button"
                onClick={() => {
                  setModo("tour-auto");
                  setPausado(true);
                  setIndiceFoto(k);
                }}
                style={{
                  flex: "0 0 54px",
                  height: "54px",
                  borderRadius: "8px",
                  overflow: "hidden",
                  border: k === indiceFoto && modo === "tour-auto" ? "2px solid #059669" : "1px solid #cbd5e1",
                  padding: 0,
                  cursor: "pointer",
                  position: "relative",
                  background: "#e2e8f0",
                }}
              >
                <img
                  src={f.url}
                  alt={`Miniatura ${k + 1}`}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CARD DE DETALHES DO IMÓVEL (DESIGN CLEAN, MODERNO E DIRETO) */}
      <div style={{ padding: "8px 16px 32px 16px", display: "flex", flexDirection: "column", gap: "16px" }}>
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          }}
        >
          {/* Tags Superiores */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "8px",
              flexWrap: "wrap",
              gap: "6px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span
                style={{
                  background: imovel.finalidades.includes("aluguel") ? "#eff6ff" : "#ecfdf5",
                  color: imovel.finalidades.includes("aluguel") ? "#1d4ed8" : "#047857",
                  fontSize: "12px",
                  fontWeight: 700,
                  padding: "3px 10px",
                  borderRadius: "12px",
                  textTransform: "uppercase",
                  letterSpacing: "0.4px",
                }}
              >
                {imovel.finalidades.includes("aluguel") ? "Para Alugar" : "À Venda"}
              </span>

              <span style={{ fontSize: "13px", color: "#64748b", fontWeight: 500 }}>
                {imovel.bairro} · {imovel.cidade || "Tangará da Serra"}
              </span>
            </div>

            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#059669",
                background: "#ecfdf5",
                padding: "3px 8px",
                borderRadius: "6px",
                letterSpacing: "0.5px",
              }}
            >
              CÓD. {codFormatado}
            </span>
          </div>

          {/* Título do Imóvel */}
          <h1
            style={{
              fontSize: "18px",
              lineHeight: 1.35,
              margin: "0 0 10px 0",
              fontWeight: 700,
              color: "#0f172a",
            }}
          >
            {imovel.titulo}
          </h1>

          {/* Preço de Venda / Aluguel */}
          <div style={{ marginBottom: "14px" }}>
            <div style={{ fontSize: "26px", fontWeight: 800, color: "#059669", letterSpacing: "-0.5px" }}>
              {precoFormatado.map((p) => p.valor).join(" · ")}
            </div>
            {imovel.finalidades.includes("venda") && imovel.precoVenda && (
              <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                Apto a financiamento bancário pela Caixa Econômica Federal
              </div>
            )}
          </div>

          {/* Grade de Características */}
          {fatos.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "16px" }}>
              {fatos.map((fato) => (
                <span
                  key={fato}
                  style={{
                    background: "#f1f5f9",
                    borderRadius: "8px",
                    padding: "5px 10px",
                    fontSize: "12px",
                    color: "#334155",
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  {fato}
                </span>
              ))}
            </div>
          )}

          {/* BOTOES DE ACAO PRINCIPAIS (WHATSAPP + TELEFONE) */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <a
              href={linkWhats}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                minHeight: "50px",
                borderRadius: "14px",
                background: "#25d366",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "15px",
                textDecoration: "none",
                boxShadow: "0 4px 14px rgba(37,211,102,0.25)",
                transition: "transform 0.1s ease",
              }}
            >
              <MessageCircle size={20} />
              <span>Quero Visitar este Imóvel</span>
            </a>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <a
                href={`tel:${telLimpo}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  minHeight: "44px",
                  borderRadius: "12px",
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  color: "#0f172a",
                  fontWeight: 600,
                  fontSize: "13px",
                  textDecoration: "none",
                }}
              >
                <Phone size={15} color="#059669" />
                <span>Ligar Agora</span>
              </a>

              <Link
                to={`/imovel/${imovel.slug}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  minHeight: "44px",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  color: "#334155",
                  fontWeight: 600,
                  fontSize: "13px",
                  textDecoration: "none",
                }}
              >
                <span>Ver Ficha Técnica</span>
                <ExternalLink size={13} />
              </Link>
            </div>
          </div>
        </div>

        {/* CARD DE CAPTURA RÁPIDA: RECEBER BOOK COMPLETO NO WHATSAPP */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "16px 18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <Sparkles size={17} color="#059669" />
            <h3 style={{ fontSize: "14px", margin: 0, fontWeight: 700, color: "#0f172a" }}>
              Receber book de fotos no WhatsApp
            </h3>
          </div>
          <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px 0", lineHeight: 1.4 }}>
            Gostou do vídeo tour? Enviamos as fotos originais em alta resolução e a documentação completa direto no seu
            WhatsApp.
          </p>

          {leadEnviado ? (
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                borderRadius: "10px",
                padding: "12px",
                textAlign: "center",
                color: "#047857",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              ✓ Solicitação enviada! Abrindo WhatsApp com nosso corretor de plantão.
            </div>
          ) : (
            <form onSubmit={enviarLeadFotos} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <input
                type="text"
                placeholder="Seu nome"
                value={nomeLead}
                onChange={(e) => setNomeLead(e.target.value)}
                required
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
              <input
                type="tel"
                placeholder="Seu WhatsApp (ex.: 65 99999-9999)"
                value={whatsLead}
                onChange={(e) => setWhatsLead(e.target.value)}
                required
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />

              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "8px",
                  fontSize: "11px",
                  color: "#64748b",
                  cursor: "pointer",
                  lineHeight: 1.4,
                }}
              >
                <input
                  type="checkbox"
                  checked={consentimentoLead}
                  onChange={(e) => setConsentimentoLead(e.target.checked)}
                  required
                  style={{ accentColor: "#059669", marginTop: "2px" }}
                />
                <span>
                  Autorizo a Casa Nova Imóveis a me enviar fotos e informações deste imóvel via WhatsApp conforme a
                  LGPD.
                </span>
              </label>

              <button
                type="submit"
                disabled={!consentimentoLead || !nomeLead.trim() || !whatsLead.trim()}
                style={{
                  padding: "12px",
                  borderRadius: "12px",
                  background: consentimentoLead && nomeLead.trim() && whatsLead.trim() ? "#059669" : "#cbd5e1",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "14px",
                  border: "none",
                  cursor: consentimentoLead && nomeLead.trim() && whatsLead.trim() ? "pointer" : "not-allowed",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  transition: "background 0.2s",
                }}
              >
                <Camera size={16} />
                <span>Receber fotos no WhatsApp</span>
              </button>
            </form>
          )}
        </div>

        {/* RODAPÉ DISCRETO */}
        <div style={{ textAlign: "center", marginTop: "8px" }}>
          <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: 600 }}>
            Casa Nova Imóveis · CRECI J 6949
          </p>
          <p style={{ fontSize: "11px", color: "#94a3b8", margin: 0 }}>
            R. Antônio Hortolani, 663-W, Sala 01, Centro, Tangará da Serra-MT
          </p>
          <div style={{ marginTop: "12px" }}>
            <Link
              to="/"
              style={{
                fontSize: "12px",
                color: "#059669",
                fontWeight: 600,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <ArrowLeft size={13} />
              <span>Voltar para a página inicial</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
