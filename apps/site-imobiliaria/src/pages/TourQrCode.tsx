import {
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
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { precos, TIPOS } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { enderecoVideo, videosDoImovel } from "../lib/videos";

export function TourQrCode() {
  const { codigo = "" } = useParams();
  const [params] = useSearchParams();
  const chave = codigo || params.get("id") || params.get("codigo") || "ca2623";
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
  const [modo, setModo] = useState<"video" | "tour-auto" | "360">("tour-auto");
  const [videoAtivoIdx, setVideoAtivoIdx] = useState(0);
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [somAtivo, setSomAtivo] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Define modo inicial conforme vídeos disponíveis
  useEffect(() => {
    if (videosDisponiveis.length > 0) {
      setModo("video");
    } else {
      setModo("tour-auto");
    }
  }, [videosDisponiveis.length]);

  // Estados do formulário "Receber fotos no WhatsApp"
  const [nomeLead, setNomeLead] = useState("");
  const [whatsLead, setWhatsLead] = useState("");
  const [consentimentoLead, setConsentimentoLead] = useState(false);
  const [leadEnviado, setLeadEnviado] = useState(false);

  useSeo({
    titulo: imovel ? `Vídeo Tour · ${imovel.titulo} · ${site.marca.nome}` : `Vídeo Tour · ${site.marca.nome}`,
    descricao: imovel
      ? `Assista ao vídeo tour pelo imóvel ${imovel.codigo.toUpperCase()} em ${imovel.bairro}. Conheça cada cômodo direto no seu celular.`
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

  // Auto-play do tour em vídeo automático (avança a cada 4.5 segundos)
  useEffect(() => {
    if (modo !== "tour-auto" || pausado || fotos.length <= 1) return;
    const timer = setInterval(() => {
      irParaFoto(indiceFoto + 1);
    }, 4500);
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

  const copiarLink = () => {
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
      `Olá! Assisti ao Vídeo Tour do imóvel ${imovel.codigo.toUpperCase()} (${imovel.titulo}, ${imovel.bairro}) pelo celular e quero receber o book de fotos completo no WhatsApp.\n\nNome: ${nomeLead.trim()}\nTelefone: ${whatsLead.trim()}`,
    );
    const linkZap = `https://wa.me/5565999025800?text=${msg}`;
    window.open(linkZap, "_blank");
  };

  if (r.carregando) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#080e12",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "sans-serif",
          padding: "20px",
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            border: "3px solid rgba(255,255,255,0.2)",
            borderTopColor: "#38bdf8",
            borderRadius: "50%",
            animation: "girar 0.8s linear infinite",
          }}
        />
        <style>{`@keyframes girar { to { transform: rotate(360deg); } }`}</style>
        <p style={{ marginTop: "16px", color: "rgba(255,255,255,0.8)", fontSize: "15px", fontWeight: 600 }}>
          Carregando Vídeo Tour do imóvel…
        </p>
      </div>
    );
  }

  if (!imovel) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#080e12",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "sans-serif",
          padding: "20px",
          textAlign: "center",
        }}
      >
        <h1 style={{ fontSize: "22px", marginBottom: "8px" }}>Imóvel não encontrado</h1>
        <p style={{ color: "rgba(255,255,255,0.7)", maxWidth: "340px", fontSize: "14px" }}>
          Não localizamos o imóvel com o código "{chave}". Pode ter sido vendido ou alugado recentemente.
        </p>
        <button
          type="button"
          onClick={() => navigate("/imoveis")}
          style={{
            marginTop: "16px",
            padding: "10px 20px",
            background: "#059669",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Ver outros imóveis
        </button>
      </div>
    );
  }

  const codFormatado = imovel.codigo.toUpperCase();
  const telVendas = "(65) 3325-1310";
  const telLimpo = telVendas.replace(/\D/g, "");
  const msgWhats = encodeURIComponent(
    `Olá! Assisti ao Vídeo Tour do imóvel ${codFormatado} (${imovel.titulo}, ${imovel.bairro}) direto no celular e quero agendar uma visita presencial!`,
  );
  const linkWhats = `https://wa.me/55${telLimpo}?text=${msgWhats}`;
  const precoFormatado = precos(imovel);

  const fatos = [
    imovel.quartos ? `${imovel.quartos} quartos` : null,
    imovel.suites ? `${imovel.suites} suíte(s)` : null,
    imovel.banheiros ? `${imovel.banheiros} banheiros` : null,
    imovel.vagas ? `${imovel.vagas} vagas` : null,
    imovel.areaConstruida ? `${imovel.areaConstruida} m² construídos` : null,
    imovel.areaTerreno ? `${imovel.areaTerreno} m² de terreno` : null,
  ].filter(Boolean);

  const videoAtual = videosDisponiveis[videoAtivoIdx];
  const midiaVideo = videoAtual ? enderecoVideo(videoAtual.url) : null;

  return (
    <div
      style={{
        maxWidth: "560px",
        margin: "0 auto",
        minHeight: "100vh",
        background: "#080e12",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        boxShadow: "0 0 40px rgba(0,0,0,0.8)",
      }}
    >
      {/* SELETOR DE MODO NO TOPO: VÍDEO TOUR | FOTOS | TOUR 360 */}
      <div
        style={{
          background: "#0b1319",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <Link to="/" style={{ display: "flex", alignItems: "center", textDecoration: "none" }}>
          <img
            src="/marcas/casanova/logo-branco.png"
            alt="Casa Nova Imóveis"
            style={{ height: "24px", width: "auto" }}
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
            }}
          />
        </Link>

        {/* Abas de Modo */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {videosDisponiveis.length > 0 && (
            <button
              type="button"
              onClick={() => setModo("video")}
              style={{
                padding: "6px 10px",
                borderRadius: "20px",
                border: "none",
                background: modo === "video" ? "#0284c7" : "rgba(255,255,255,0.1)",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Film size={13} />
              <span>Vídeo Tour</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setModo("tour-auto")}
            style={{
              padding: "6px 10px",
              borderRadius: "20px",
              border: "none",
              background: modo === "tour-auto" ? "#059669" : "rgba(255,255,255,0.1)",
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            <Camera size={13} />
            <span>Tour por Cômodos</span>
          </button>

          {imovel.tourUrl && (
            <button
              type="button"
              onClick={() => setModo("360")}
              style={{
                padding: "6px 10px",
                borderRadius: "20px",
                border: "none",
                background: modo === "360" ? "#7c3aed" : "rgba(255,255,255,0.1)",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Maximize2 size={13} />
              <span>Tour 360°</span>
            </button>
          )}

          <button
            type="button"
            onClick={copiarLink}
            aria-label="Compartilhar"
            style={{
              background: "rgba(255,255,255,0.1)",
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
            {copiado ? <Check size={14} color="#10b981" /> : <Share2 size={14} />}
          </button>
        </div>
      </div>

      {/* PALCO PRINCIPAL DO VÍDEO TOUR */}
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: modo === "video" ? "16/9" : "3/4",
          maxHeight: "72vh",
          overflow: "hidden",
          background: "#000000",
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* MODO 1: REPRODUTOR DE VÍDEO REAL */}
        {modo === "video" && midiaVideo && (
          <div style={{ width: "100%", height: "100%", position: "relative" }}>
            {midiaVideo.tipo === "arquivo" ? (
              <video
                ref={videoRef}
                src={midiaVideo.url}
                controls
                autoPlay
                playsInline
                muted={!somAtivo}
                style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }}
              />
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
                }}
              >
                <Film size={48} color="#38bdf8" />
                <p style={{ marginTop: "12px", fontSize: "14px", color: "rgba(255,255,255,0.8)" }}>
                  Este vídeo está hospedado em link externo:
                </p>
                <a
                  href={midiaVideo.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    marginTop: "8px",
                    padding: "10px 18px",
                    background: "#0284c7",
                    color: "#ffffff",
                    borderRadius: "8px",
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  Abrir Vídeo Completo
                </a>
              </div>
            )}

            {/* Se houver múltiplos vídeos, seletor de vídeos abaixo do player */}
            {videosDisponiveis.length > 1 && (
              <div
                style={{
                  position: "absolute",
                  bottom: "8px",
                  left: "8px",
                  right: "8px",
                  display: "flex",
                  gap: "6px",
                  overflowX: "auto",
                  padding: "4px",
                  background: "rgba(0,0,0,0.6)",
                  backdropFilter: "blur(6px)",
                  borderRadius: "8px",
                  zIndex: 20,
                }}
              >
                {videosDisponiveis.map((vid, idx) => (
                  <button
                    key={vid.url}
                    type="button"
                    onClick={() => setVideoAtivoIdx(idx)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: "6px",
                      border: "none",
                      background: idx === videoAtivoIdx ? "#38bdf8" : "rgba(255,255,255,0.2)",
                      color: idx === videoAtivoIdx ? "#080e12" : "#ffffff",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {vid.titulo || `Vídeo ${idx + 1}`}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODO 2: TOUR VIRTUAL 360 INTERATIVO */}
        {modo === "360" && imovel.tourUrl && (
          <iframe
            src={imovel.tourUrl}
            title="Tour 360° do Imóvel"
            allow="fullscreen; accelerometer; gyroscope"
            allowFullScreen
            style={{ width: "100%", height: "100%", border: "none" }}
          />
        )}

        {/* MODO 3: VÍDEO TOUR AUTOMÁTICO POR CÔMODOS (CINEMA 2.5D MOBILE) */}
        {modo === "tour-auto" && (
          <div style={{ width: "100%", height: "100%", position: "relative" }}>
            {/* Fotos com Ken Burns Effect */}
            {fotos.map((foto, idx) => {
              const ativa = idx === indiceFoto;
              return (
                <div
                  key={`foto-${foto.url || idx}`}
                  style={{
                    position: "absolute",
                    inset: 0,
                    opacity: ativa ? 1 : 0,
                    transition: "opacity 0.9s ease-in-out",
                    overflow: "hidden",
                  }}
                >
                  <img
                    src={foto.url}
                    alt={foto.legenda || `Ambiente ${idx + 1}`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: ativa ? "scale(1.06) translate(1%, -1%)" : "scale(1)",
                      transition: "transform 5.5s cubic-bezier(0.25, 1, 0.5, 1)",
                    }}
                  />
                </div>
              );
            })}

            {/* Overlay gradiente superior */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                padding: "14px 16px 36px 16px",
                background: "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                zIndex: 10,
              }}
            >
              {/* Barras de progresso estilo Reels */}
              {fotos.length > 1 && (
                <div style={{ display: "flex", gap: "3px", width: "100%" }}>
                  {fotos.map((f, k) => (
                    <div
                      key={`b-${f.url || k}`}
                      style={{
                        flex: 1,
                        height: "3px",
                        borderRadius: "2px",
                        background: k === indiceFoto ? "#38bdf8" : k < indiceFoto ? "#ffffff" : "rgba(255,255,255,0.3)",
                        transition: "background 0.3s",
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Tag de ambiente ativo */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span
                  style={{
                    background: "rgba(5, 150, 105, 0.85)",
                    backdropFilter: "blur(4px)",
                    color: "#ffffff",
                    padding: "4px 10px",
                    borderRadius: "14px",
                    fontSize: "12px",
                    fontWeight: 700,
                    letterSpacing: "0.4px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <span>🎬</span>
                  <span>{fotos[indiceFoto]?.legenda || `Cômodo ${indiceFoto + 1} de ${fotos.length}`}</span>
                </span>

                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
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
                      width: "32px",
                      height: "32px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    {pausado ? <Play size={16} /> : <Pause size={16} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSomAtivo((s) => !s)}
                    aria-label={somAtivo ? "Mudo" : "Som"}
                    style={{
                      background: "rgba(0,0,0,0.5)",
                      backdropFilter: "blur(4px)",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "50%",
                      width: "32px",
                      height: "32px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    {somAtivo ? <Volume2 size={16} color="#34d399" /> : <VolumeX size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Setas de navegação lateral */}
            {fotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPausado(true);
                    irParaFoto(indiceFoto - 1);
                  }}
                  aria-label="Cômodo anterior"
                  style={{
                    position: "absolute",
                    left: "8px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "rgba(0,0,0,0.45)",
                    border: "none",
                    borderRadius: "50%",
                    width: "40px",
                    height: "40px",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    zIndex: 15,
                  }}
                >
                  <ChevronLeft size={24} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPausado(true);
                    irParaFoto(indiceFoto + 1);
                  }}
                  aria-label="Próximo cômodo"
                  style={{
                    position: "absolute",
                    right: "8px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "rgba(0,0,0,0.45)",
                    border: "none",
                    borderRadius: "50%",
                    width: "40px",
                    height: "40px",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    zIndex: 15,
                  }}
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            {/* Seletor horizontal de cômodos na parte inferior da foto */}
            <div
              style={{
                position: "absolute",
                bottom: "10px",
                left: "8px",
                right: "8px",
                display: "flex",
                gap: "5px",
                overflowX: "auto",
                padding: "6px 8px",
                background: "rgba(0,0,0,0.6)",
                backdropFilter: "blur(6px)",
                borderRadius: "10px",
                zIndex: 20,
              }}
            >
              {fotos.map((f, k) => (
                <button
                  key={`pill-${f.url || k}`}
                  type="button"
                  onClick={() => {
                    setPausado(true);
                    setIndiceFoto(k);
                  }}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "6px",
                    border: "none",
                    background: k === indiceFoto ? "#10b981" : "rgba(255,255,255,0.15)",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {f.legenda || `Foto ${k + 1}`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* PAINEL INFORMATIVO DO IMÓVEL COM SELO DO VÍDEO TOUR */}
      <section
        style={{
          padding: "18px 18px 30px 18px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          flex: 1,
        }}
      >
        {/* SELO: VOCÊ ESTÁ NO VÍDEO TOUR DO IMÓVEL */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "rgba(5, 150, 105, 0.25)",
            border: "1px solid rgba(16, 185, 129, 0.5)",
            color: "#34d399",
            padding: "5px 12px",
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: 700,
            width: "fit-content",
          }}
        >
          <span>🎬</span>
          <span>Vídeo Tour pelo Celular · Acesso Direto</span>
        </div>

        {/* Identificação rápida */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "6px",
          }}
        >
          <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.65)", fontWeight: 500 }}>
            {TIPOS[imovel.tipo]} · {imovel.bairro}
          </span>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              color: "#9fdcf0",
              background: "rgba(159,220,240,0.12)",
              padding: "2px 8px",
              borderRadius: "6px",
              letterSpacing: "0.5px",
            }}
          >
            CÓD. {codFormatado}
          </span>
        </div>

        {/* Título e Valor */}
        <h1 style={{ fontSize: "21px", lineHeight: 1.25, margin: 0, fontWeight: 700, color: "#ffffff" }}>
          {imovel.titulo}
        </h1>

        <div style={{ margin: "2px 0 4px 0" }}>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#38bdf8", letterSpacing: "-0.5px" }}>
            {precoFormatado.map((p) => p.valor).join(" · ")}
          </div>
          {imovel.finalidades.includes("venda") && imovel.precoVenda && (
            <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)" }}>
              Aceita proposta e simulação de financiamento bancário
            </div>
          )}
        </div>

        {/* Lista de Características Rápidas */}
        {fatos.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", margin: "2px 0" }}>
            {fatos.map((fato) => (
              <span
                key={fato}
                style={{
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: "8px",
                  padding: "5px 10px",
                  fontSize: "13px",
                  color: "rgba(255,255,255,0.85)",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                {fato}
              </span>
            ))}
          </div>
        )}

        {/* BOTÕES DE AÇÃO IMEDIATA (WHATSAPP + TELEFONE) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "10px",
            marginTop: "6px",
          }}
        >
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
              fontSize: "14px",
              textDecoration: "none",
              boxShadow: "0 4px 14px rgba(37,211,102,0.3)",
            }}
          >
            <MessageCircle size={18} />
            <span>Quero Visitar</span>
          </a>

          <a
            href={`tel:${telLimpo}`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              minHeight: "50px",
              borderRadius: "14px",
              background: "#ffffff",
              color: "#0f172a",
              fontWeight: 700,
              fontSize: "14px",
              textDecoration: "none",
              boxShadow: "0 4px 14px rgba(255,255,255,0.15)",
            }}
          >
            <Phone size={18} color="#059669" />
            <span>Ligar Agora</span>
          </a>
        </div>

        {/* FORMULÁRIO RÁPIDO: RECEBER FOTOS NO WHATSAPP */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.05)",
            borderRadius: "14px",
            padding: "16px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            marginTop: "6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <Camera size={18} color="#34d399" />
            <h3 style={{ fontSize: "14px", margin: 0, fontWeight: 700, color: "#ffffff" }}>
              Receber book completo no WhatsApp
            </h3>
          </div>
          <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", margin: "0 0 10px 0", lineHeight: 1.4 }}>
            Gostou do vídeo tour? Enviamos as fotos originais e a ficha técnica completa direto no seu WhatsApp.
          </p>

          {leadEnviado ? (
            <div
              style={{
                background: "rgba(16, 185, 129, 0.2)",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                borderRadius: "10px",
                padding: "12px",
                textAlign: "center",
                color: "#34d399",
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
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.2)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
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
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.2)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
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
                  color: "rgba(255,255,255,0.7)",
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
                  borderRadius: "10px",
                  background:
                    consentimentoLead && nomeLead.trim() && whatsLead.trim() ? "#059669" : "rgba(255,255,255,0.2)",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  border: "none",
                  cursor: consentimentoLead && nomeLead.trim() && whatsLead.trim() ? "pointer" : "not-allowed",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Camera size={16} />
                <span>Receber fotos no WhatsApp</span>
              </button>
            </form>
          )}
        </div>

        {/* Link para Ficha Completa no Site */}
        <div style={{ marginTop: "10px", textAlign: "center" }}>
          <Link
            to={`/imovel/${imovel.slug}`}
            style={{
              color: "#9fdcf0",
              fontSize: "13px",
              fontWeight: 600,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
            }}
          >
            <span>Ver anúncio completo com mapa e simulador</span>
            <ExternalLink size={14} />
          </Link>
        </div>

        <p
          style={{
            fontSize: "11px",
            color: "rgba(255,255,255,0.45)",
            textAlign: "center",
            margin: "6px 0 0 0",
          }}
        >
          Casa Nova Imóveis · CRECI J 6949 · R. Antônio Hortolani, 663-W, Centro, Tangará da Serra-MT
        </p>
      </section>
    </div>
  );
}
