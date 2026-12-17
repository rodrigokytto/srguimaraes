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
  Minimize2,
  Pause,
  Phone,
  Play,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { precos } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { enderecoVideo, videosDoImovel } from "../lib/videos";

/**
 * Sintetizador de Áudio Ambiente Imobiliário (Web Audio API)
 * Gera harmonia acústica suave estilo lounge / showroom imobiliário de alta definição no volume médio calibrado (35%).
 */
class SintetizadorAmbienteImob {
  private ctx: AudioContext | null = null;
  private osciladores: OscillatorNode[] = [];
  private ganho: GainNode | null = null;
  public ativo = false;

  iniciar() {
    if (this.ativo) return;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.ganho = this.ctx.createGain();

      // Volume médio equilibrado e confortável (35%)
      this.ganho.gain.setValueAtTime(0.35, this.ctx.currentTime);

      const filtro = this.ctx.createBiquadFilter();
      filtro.type = "lowpass";
      filtro.frequency.setValueAtTime(580, this.ctx.currentTime);

      this.ganho.connect(filtro);
      filtro.connect(this.ctx.destination);

      // Acordes harmônicos suaves (Fá maior com 7ª e 9ª - ambient lounge imobiliário)
      const freqs = [174.61, 220.0, 261.63, 329.63, 392.0];
      this.osciladores = freqs.map((freq, i) => {
        const osc = this.ctx!.createOscillator();
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
        osc.detune.setValueAtTime(i * 3 - 6, this.ctx!.currentTime);
        osc.connect(this.ganho!);
        osc.start();
        return osc;
      });

      this.ativo = true;
    } catch {
      // Navegadores sem suporte a Web Audio continuam normalmente
    }
  }

  parar() {
    if (!this.ativo) return;
    try {
      this.osciladores.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {}
      });
      this.osciladores = [];
      if (this.ctx) {
        this.ctx.close().catch(() => {});
        this.ctx = null;
      }
      this.ativo = false;
    } catch {}
  }
}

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
  const [imovelNaVersaoCompleta, setImovelNaVersaoCompleta] = useState<string | null>(null);
  const [videoFalhou, setVideoFalhou] = useState(false);
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [pausado, setPausado] = useState(false);

  // Áudio sempre ativo por padrão no volume médio (sem botões gigantes sobre a imagem)
  const [somAtivo, setSomAtivo] = useState(true);
  const [emTelaCheia, setEmTelaCheia] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const videoPrincipal = videosDisponiveis.find((video) => video.url === imovel?.videoUrl) ?? videosDisponiveis[0];
  const videoCompleto = videosDisponiveis.find(
    (video) => video.url !== videoPrincipal?.url && /^versão completa(?:\s*[·–—-]|$)/i.test(video.titulo.trim()),
  );
  const versaoCompletaAtiva = !!videoCompleto && imovelNaVersaoCompleta === chave;
  const videoAtual = versaoCompletaAtiva ? videoCompleto : videoPrincipal;
  const midiaVideo = videoAtual ? enderecoVideo(videoAtual.url) : null;

  const touchStartX = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const motorAudioRef = useRef<SintetizadorAmbienteImob | null>(null);
  const narracaoInicialFeita = useRef(false);

  // Inicializa o motor de som ambiente
  useEffect(() => {
    motorAudioRef.current = new SintetizadorAmbienteImob();
    return () => {
      motorAudioRef.current?.parar();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Define modo inicial conforme vídeos disponíveis
  useEffect(() => {
    if (videosDisponiveis.length > 0 && !videoFalhou) {
      setModo("video");
    } else {
      setModo("tour-auto");
    }
  }, [videosDisponiveis.length, videoFalhou]);

  // Locução por voz neural (Web Speech API) no volume equilibrado
  const falarLocucao = useCallback((texto: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = "pt-BR";
      u.rate = 1.0;
      u.pitch = 1.0;
      u.volume = 0.75; // Volume médio/claro
      const vozes = window.speechSynthesis.getVoices();
      const vozPt = vozes.find((v) => v.lang.startsWith("pt"));
      if (vozPt) u.voice = vozPt;
      window.speechSynthesis.speak(u);
    } catch {}
  }, []);

  // Controle de ativação do áudio no volume médio
  const ativarAudioTotal = useCallback(() => {
    setSomAtivo(true);

    if (videoRef.current) {
      videoRef.current.volume = 0.5; // Volume médio (50%)
      videoRef.current.muted = false;
      videoRef.current.play().catch(() => {});
    }

    if (modo === "tour-auto") {
      motorAudioRef.current?.iniciar();
      if (imovel && !narracaoInicialFeita.current) {
        narracaoInicialFeita.current = true;
        const textoIntro = `Guimarães Construtora apresenta o Vídeo Tour do imóvel ${imovel.codigo.toUpperCase()}. ${imovel.titulo}. Localizado no bairro ${imovel.bairro}. Conheça cada detalhe a seguir.`;
        falarLocucao(textoIntro);
      }
    }
  }, [modo, imovel, falarLocucao]);

  const alternarMudo = useCallback(() => {
    if (somAtivo) {
      setSomAtivo(false);
      if (videoRef.current) videoRef.current.muted = true;
      motorAudioRef.current?.parar();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      ativarAudioTotal();
    }
  }, [somAtivo, ativarAudioTotal]);

  // Tentativa inicial de autoplay com som no volume médio sem banners intrusivos
  useEffect(() => {
    if (!somAtivo) return;

    // Desbloqueio transparente de áudio: o primeiro toque ou scroll desmuta imediatamente sem botões na frente
    const desmutarSilencioso = () => {
      if (videoRef.current) {
        videoRef.current.muted = false;
        videoRef.current.volume = 0.5;
        videoRef.current.play().catch(() => {});
      }
      if (modo === "tour-auto") motorAudioRef.current?.iniciar();
      window.removeEventListener("pointerdown", desmutarSilencioso);
      window.removeEventListener("touchstart", desmutarSilencioso);
      window.removeEventListener("click", desmutarSilencioso);
      window.removeEventListener("scroll", desmutarSilencioso);
    };

    window.addEventListener("pointerdown", desmutarSilencioso, { once: true });
    window.addEventListener("touchstart", desmutarSilencioso, { once: true });
    window.addEventListener("click", desmutarSilencioso, { once: true });
    window.addEventListener("scroll", desmutarSilencioso, { once: true });

    if (modo === "video" && videoRef.current) {
      videoRef.current.volume = 0.5; // Volume médio sempre
      videoRef.current.muted = false;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          if (videoRef.current) {
            videoRef.current.muted = true;
            videoRef.current.play().catch(() => {});
          }
        });
      }
    } else if (modo === "tour-auto") {
      motorAudioRef.current?.iniciar();
      if (imovel && !narracaoInicialFeita.current) {
        narracaoInicialFeita.current = true;
        const textoIntro = `Guimarães Construtora apresenta: ${imovel.titulo}, no bairro ${imovel.bairro}. Acompanhe o vídeo tour por todos os cômodos.`;
        falarLocucao(textoIntro);
      }
    }

    return () => {
      window.removeEventListener("pointerdown", desmutarSilencioso);
      window.removeEventListener("touchstart", desmutarSilencioso);
      window.removeEventListener("click", desmutarSilencioso);
      window.removeEventListener("scroll", desmutarSilencioso);
    };
  }, [modo, somAtivo, imovel, falarLocucao]);

  const abrirVideo = (completo: boolean) => {
    motorAudioRef.current?.parar();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    // Atualiza o player dentro do toque para preservar a autorização de áudio no celular.
    flushSync(() => {
      setImovelNaVersaoCompleta(completo ? chave : null);
      setVideoFalhou(false);
      setModo("video");
    });
    const player = videoRef.current;
    if (!player) return;
    player.muted = !somAtivo;
    player.play().catch(() => {});
  };

  // Estados do formulário "Receber fotos no WhatsApp"
  const [nomeLead, setNomeLead] = useState("");
  const [whatsLead, setWhatsLead] = useState("");
  const [consentimentoLead, setConsentimentoLead] = useState(false);
  const [leadEnviado, setLeadEnviado] = useState(false);

  useSeo({
    titulo: imovel ? `Vídeo Tour com Áudio · ${imovel.titulo} · ${site.marca.nome}` : `Vídeo Tour · ${site.marca.nome}`,
    descricao: imovel
      ? `Assista ao vídeo tour com som e narração do imóvel ${imovel.codigo.toUpperCase()} em ${imovel.bairro}. Conheça cada cômodo em alta definição no seu celular.`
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

      // Narra o cômodo atual suavemente se o áudio estiver ativo
      if (somAtivo) {
        const legenda = fotos[indiceNormalizado]?.legenda;
        if (legenda) {
          falarLocucao(`Agora: ${legenda}`);
        }
      }
    },
    [fotos, somAtivo, falarLocucao],
  );

  // Auto-play do tour em vídeo automático por cômodos (avança a cada 4.5 segundos)
  useEffect(() => {
    if (modo !== "tour-auto" || pausado || fotos.length <= 1) return;
    const timer = setInterval(() => {
      irParaFoto(indiceFoto + 1);
    }, 4500);
    return () => clearInterval(timer);
  }, [modo, pausado, indiceFoto, fotos.length, irParaFoto]);

  // Alternar tela cheia
  const alternarTelaCheia = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch(() => {});
      setEmTelaCheia(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setEmTelaCheia(false);
    }
  };

  // Navegação por teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setPausado(true);
        irParaFoto(indiceFoto + 1);
      } else if (e.key === "ArrowLeft") {
        setPausado(true);
        irParaFoto(indiceFoto - 1);
      } else if (e.key === "m" || e.key === "M") {
        alternarMudo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [indiceFoto, irParaFoto, alternarMudo]);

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
    const urlComSom = `${window.location.origin}/tour/${imovel?.codigo?.toLowerCase()}?som=1`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Vídeo Tour com Áudio · ${imovel?.titulo || "Imóvel Guimarães Construtora"}`,
          text: `Confira o vídeo tour completo com som e narração do imóvel ${imovel?.codigo?.toUpperCase()} (${imovel?.bairro}) em Tangará da Serra:`,
          url: urlComSom,
        });
        return;
      } catch {}
    }
    navigator.clipboard?.writeText(urlComSom);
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
      `Olá! Assisti ao Vídeo Tour do imóvel ${imovel.codigo.toUpperCase()} (${imovel.titulo}, ${imovel.bairro}) com áudio e quero receber a ficha completa e fotos no WhatsApp.\n\nNome: ${nomeLead.trim()}\nTelefone: ${whatsLead.trim()}`,
    );
    const linkZap = `https://wa.me/5565996604681?text=${msg}`;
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
          Carregando Vídeo Tour em alta definição com som…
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
            boxShadow: "0 4px 12px rgba(224, 83, 26,0.25)",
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
    `Olá! Assisti ao Vídeo Tour com áudio do imóvel ${codFormatado} (${imovel.titulo}, ${imovel.bairro}) pelo QR Code e quero agendar uma visita presencial!`,
  );
  const linkWhats = `https://wa.me/5565996604681?text=${msgWhats}`;
  const precoFormatado = precos(imovel);

  const fatos = [
    imovel.quartos ? `${imovel.quartos} quartos` : null,
    imovel.suites ? `${imovel.suites} suíte(s)` : null,
    imovel.banheiros ? `${imovel.banheiros} banheiro(s)` : null,
    imovel.vagas ? `${imovel.vagas} vaga(s)` : null,
    imovel.areaConstruida ? `${imovel.areaConstruida} m² construídos` : null,
    imovel.areaTerreno ? `${imovel.areaTerreno} m² de terreno` : null,
  ].filter(Boolean);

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
        paddingBottom: "96px", // Garante que a barra fixa e a barra do Safari nunca cubram o conteúdo
      }}
    >
      <style>{`
        @keyframes girar { to { transform: rotate(360deg); } }
        @keyframes onda1 { 0%, 100% { height: 3px; } 50% { height: 11px; } }
        @keyframes onda2 { 0%, 100% { height: 9px; } 50% { height: 4px; } }
        @keyframes onda3 { 0%, 100% { height: 5px; } 50% { height: 12px; } }
      `}</style>

      {/* CABEÇALHO MOBILE-FIRST */}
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
            src="/marcas/guimaraes/logo.png"
            alt="Guimarães Construtora"
            style={{ height: "26px", width: "auto" }}
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
            }}
          />
          <span style={{ fontSize: "14px", fontWeight: 800, letterSpacing: "-0.3px", color: "#062b19" }}>
            GUIMARÃES
          </span>
        </Link>

        {/* Botões do Topo: Compartilhar + Ficha */}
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
        {/* SELETOR DE MODOS E BADGES DE QUALIDADE / ÁUDIO */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "10px",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            {videoPrincipal && (!videoFalhou || versaoCompletaAtiva) && (
              <button
                type="button"
                aria-pressed={modo === "video" && !versaoCompletaAtiva}
                onClick={() => abrirVideo(false)}
                style={{
                  minHeight: "44px",
                  padding: "8px 13px",
                  borderRadius: "24px",
                  border: "none",
                  background: modo === "video" && !versaoCompletaAtiva ? "#047857" : "#ffffff",
                  color: modo === "video" && !versaoCompletaAtiva ? "#ffffff" : "#475569",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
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

            {videoCompleto && (!videoFalhou || !versaoCompletaAtiva) && (
              <button
                type="button"
                aria-pressed={modo === "video" && versaoCompletaAtiva}
                onClick={() => abrirVideo(true)}
                style={{
                  minHeight: "44px",
                  padding: "8px 13px",
                  borderRadius: "24px",
                  border: "1px solid #047857",
                  background: modo === "video" && versaoCompletaAtiva ? "#047857" : "#ecfdf5",
                  color: modo === "video" && versaoCompletaAtiva ? "#ffffff" : "#065f46",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Play size={14} aria-hidden="true" />
                <span>Ver versão completa</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setModo("tour-auto");
                ativarAudioTotal();
              }}
              style={{
                padding: "7px 13px",
                borderRadius: "24px",
                border: "none",
                background: modo === "tour-auto" ? "#059669" : "#ffffff",
                color: modo === "tour-auto" ? "#ffffff" : "#475569",
                boxShadow: modo === "tour-auto" ? "0 2px 6px rgba(224, 83, 26,0.3)" : "0 1px 3px rgba(0,0,0,0.05)",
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
                  boxShadow: modo === "360" ? "0 2px 6px rgba(224, 83, 26,0.3)" : "0 1px 3px rgba(0,0,0,0.05)",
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

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                fontSize: "11px",
                color: "#059669",
                fontWeight: 700,
                background: "#ecfdf5",
                padding: "4px 8px",
                borderRadius: "12px",
                border: "1px solid #a7f3d0",
                display: "inline-flex",
                alignItems: "center",
                gap: "3px",
              }}
            >
              <Volume2 size={12} /> Áudio Médio (50%)
            </span>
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
        </div>

        {/* CONTAINER DO PLAYER / FOTOS COM VISUAL TOTALMENTE LIMPO E SEM BANNERS */}
        <div
          ref={playerContainerRef}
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
          {/* MODO 1: REPRODUTOR DE VÍDEO REAL COM VOLUME MÉDIO */}
          {modo === "video" && midiaVideo && !videoFalhou ? (
            <div style={{ width: "100%", height: "100%", position: "relative" }}>
              {midiaVideo.tipo === "arquivo" ? (
                <video
                  key={midiaVideo.url}
                  ref={videoRef}
                  src={midiaVideo.url}
                  controls
                  autoPlay
                  playsInline
                  muted={!somAtivo}
                  onLoadedMetadata={(e) => {
                    e.currentTarget.volume = 0.5; // Volume médio (50%)
                  }}
                  onPlay={(e) => {
                    e.currentTarget.volume = 0.5;
                  }}
                  onError={() => {
                    setVideoFalhou(true);
                    setModo("tour-auto");
                  }}
                  style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }}
                />
              ) : midiaVideo.tipo === "incorporado" ? (
                <iframe
                  title={videoAtual?.titulo || "Vídeo Tour"}
                  src={`${midiaVideo.url}?autoplay=1&mute=${somAtivo ? "0" : "1"}&rel=0`}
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

          {/* MODO 2: TOUR POR CÔMODOS (COM EFEITO KEN BURNS SUAVE E LOCUÇÃO) */}
          {(modo === "tour-auto" || videoFalhou) && (
            <div style={{ width: "100%", height: "100%", position: "relative" }}>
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

          {/* CONTROLE COMPACTO E DISCRETO NO TOPO (SEM POLUIÇÃO VISUAL) */}
          <div
            style={{
              position: "absolute",
              top: "10px",
              right: "10px",
              zIndex: 25,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <button
              type="button"
              onClick={alternarMudo}
              aria-label={somAtivo ? "Desativar áudio" : "Ativar áudio"}
              style={{
                background: somAtivo ? "rgba(6, 43, 25, 0.85)" : "rgba(0, 0, 0, 0.75)",
                backdropFilter: "blur(8px)",
                color: "#ffffff",
                border: somAtivo ? "1px solid #10b981" : "1px solid rgba(255,255,255,0.3)",
                borderRadius: "16px",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: "5px",
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
              }}
            >
              {somAtivo ? (
                <>
                  <Volume2 size={13} color="#34d399" />
                  <span>Som Médio</span>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: "2px", height: "10px" }}>
                    <span
                      style={{
                        width: "2px",
                        background: "#34d399",
                        borderRadius: "1px",
                        animation: "onda1 0.8s ease-in-out infinite",
                      }}
                    />
                    <span
                      style={{
                        width: "2px",
                        background: "#34d399",
                        borderRadius: "1px",
                        animation: "onda2 0.7s ease-in-out infinite",
                      }}
                    />
                    <span
                      style={{
                        width: "2px",
                        background: "#34d399",
                        borderRadius: "1px",
                        animation: "onda3 0.9s ease-in-out infinite",
                      }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <VolumeX size={13} color="#cbd5e1" />
                  <span>Mudo</span>
                </>
              )}
            </button>

            {/* Botão de Tela Cheia */}
            <button
              type="button"
              onClick={alternarTelaCheia}
              aria-label="Tela cheia"
              style={{
                background: "rgba(0, 0, 0, 0.65)",
                backdropFilter: "blur(6px)",
                color: "#ffffff",
                border: "none",
                borderRadius: "50%",
                width: "28px",
                height: "28px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              {emTelaCheia ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>

        {/* REEL DE CÔMODOS / MINIATURAS (HORIZONTAL SCROLL) */}
        {fotos.length > 1 && (
          <div
            style={{
              display: "flex",
              gap: "8px",
              overflowX: "auto",
              padding: "12px 2px",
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
                  irParaFoto(k);
                  ativarAudioTotal();
                }}
                style={{
                  flex: "0 0 62px",
                  height: "62px",
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: k === indiceFoto && modo === "tour-auto" ? "2.5px solid #059669" : "1px solid #cbd5e1",
                  padding: 0,
                  cursor: "pointer",
                  position: "relative",
                  background: "#e2e8f0",
                  boxShadow: k === indiceFoto ? "0 2px 8px rgba(224, 83, 26,0.3)" : "none",
                  transition: "all 0.2s",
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

      {/* CARD DE DETALHES DO IMÓVEL */}
      <div style={{ padding: "8px 16px 20px 16px", display: "flex", flexDirection: "column", gap: "16px" }}>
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
              fontSize: "19px",
              lineHeight: 1.35,
              margin: "0 0 10px 0",
              fontWeight: 800,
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
                Apto a financiamento bancário pela Caixa Econômica Federal e bancos parceiros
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
                    padding: "6px 11px",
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

          {/* BOTÕES DE AÇÃO INLINE */}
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
              ✓ Solicitação enviada! Abrindo WhatsApp com nosso corretor de plantão da Guimarães Construtora.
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
                  Autorizo a Guimarães Construtora a me enviar fotos e informações deste imóvel via WhatsApp conforme a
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

        {/* RODAPÉ INSTITUCIONAL GUIMARÃES */}
        <div style={{ textAlign: "center", marginTop: "8px" }}>
          <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: 600 }}>
            Guimarães Construtora · CRECI J 6949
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

      {/* BARRA FIXA DE AÇÃO NO RODAPÉ MOBILE (STICKY BOTTOM ACTION BAR) */}
      <aside
        aria-label="Ações de Contato"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          background: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid #e2e8f0",
          padding: "10px 16px max(10px, env(safe-area-inset-bottom)) 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
          zIndex: 90,
          boxShadow: "0 -4px 16px rgba(0, 0, 0, 0.08)",
        }}
      >
        <div
          style={{
            maxWidth: "600px",
            width: "100%",
            display: "grid",
            gridTemplateColumns: "1.6fr 1fr",
            gap: "10px",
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
              minHeight: "46px",
              borderRadius: "12px",
              background: "#25d366",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "14px",
              textDecoration: "none",
              boxShadow: "0 2px 8px rgba(37,211,102,0.3)",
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
              gap: "6px",
              minHeight: "46px",
              borderRadius: "12px",
              background: "#ffffff",
              border: "1.5px solid #059669",
              color: "#062b19",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            <Phone size={15} color="#059669" />
            <span>(65) 3325-1310</span>
          </a>
        </div>
      </aside>
    </div>
  );
}
