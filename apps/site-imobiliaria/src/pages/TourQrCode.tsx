import { Calendar, Check, ChevronLeft, ChevronRight, ExternalLink, MessageCircle, Share2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Foto } from "../components/Foto";
import { api, SITE } from "../lib/api";
import { precos, TIPOS } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function TourQrCode() {
  const { codigo = "" } = useParams();
  const [params] = useSearchParams();
  const chave = codigo || params.get("id") || params.get("codigo") || "ca2623";
  const navigate = useNavigate();
  const site = useSite();

  const r = useCarregar(() => api.imobiliaria.publico.detalhe.query({ site: SITE, chave }), [chave]);

  const imovel = r.dados?.imovel;
  const fotos = useMemo(() => {
    if (!imovel?.fotos) return [];
    return [...imovel.fotos].sort((a, b) => a.ordem - b.ordem);
  }, [imovel?.fotos]);

  const [indiceFoto, setIndiceFoto] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useSeo({
    titulo: imovel ? `Tour Virtual · ${imovel.titulo} · ${site.marca.nome}` : `Tour Virtual · ${site.marca.nome}`,
    descricao: imovel
      ? `Veja por dentro o imóvel ${imovel.codigo.toUpperCase()} em ${imovel.bairro}. Fotos em alta resolução e agendamento direto.`
      : site.marca.nome,
  });

  const irPara = useCallback(
    (novoIndice: number) => {
      if (fotos.length === 0) return;
      const total = fotos.length;
      const indiceNormalizado = ((novoIndice % total) + total) % total;
      setIndiceFoto(indiceNormalizado);
    },
    [fotos.length],
  );

  // Auto-play do tour (avança a cada 4.5 segundos se não estiver pausado)
  useEffect(() => {
    if (pausado || fotos.length <= 1) return;
    const timer = setInterval(() => {
      irPara(indiceFoto + 1);
    }, 4500);
    return () => clearInterval(timer);
  }, [pausado, indiceFoto, fotos.length, irPara]);

  // Navegação por teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setPausado(true);
        irPara(indiceFoto + 1);
      } else if (e.key === "ArrowLeft") {
        setPausado(true);
        irPara(indiceFoto - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [indiceFoto, irPara]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    if (Math.abs(diff) > 40) {
      setPausado(true);
      if (diff < 0) irPara(indiceFoto + 1);
      else irPara(indiceFoto - 1);
    }
    touchStartX.current = null;
  };

  const copiarLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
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
            width: "40px",
            height: "40px",
            border: "3px solid rgba(255,255,255,0.2)",
            borderTopColor: "#059669",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            marginBottom: "16px",
          }}
        />
        <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.8)" }}>Abrindo tour pelo QR Code da placa…</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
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
    `Olá! Vi a placa do imóvel ${codFormatado} (${imovel.titulo}, ${imovel.bairro}) e quero saber mais.`,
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
      {/* PALCO DO TOUR COM FOTOS E TRANSIÇÃO SUAVE */}
      <div
        style={{
          position: "relative",
          aspectRatio: "3/4",
          maxHeight: "68vh",
          width: "100%",
          overflow: "hidden",
          background: "#000000",
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Botão invisível de clique para pausar/retomar */}
        <button
          type="button"
          onClick={() => setPausado((p) => !p)}
          aria-label={pausado ? "Retomar tour" : "Pausar tour"}
          style={{
            position: "absolute",
            inset: 0,
            background: "transparent",
            border: "none",
            cursor: "pointer",
            zIndex: 1,
            width: "100%",
            height: "100%",
          }}
        />
        {fotos.map((f, k) => {
          const ativa = k === indiceFoto;
          return (
            <div
              key={f.url}
              style={{
                position: "absolute",
                inset: 0,
                opacity: ativa ? 1 : 0,
                transition: "opacity 0.65s ease-in-out",
                pointerEvents: ativa ? "auto" : "none",
              }}
            >
              <img
                src={f.url}
                alt={f.legenda || `${imovel.titulo} - Foto ${k + 1}`}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: ativa ? "scale(1.04)" : "scale(1)",
                  transition: "transform 6s ease-out",
                }}
              />
            </div>
          );
        })}

        {fotos.length === 0 && (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#1e293b",
            }}
          >
            <Foto alt={imovel.titulo} />
          </div>
        )}

        {/* TOPO COM LOGO E BARRAS DE PROGRESSO */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            background: "linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)",
            zIndex: 10,
          }}
        >
          {/* Barras de Progresso no topo */}
          {fotos.length > 1 && (
            <div style={{ display: "flex", gap: "4px", width: "100%" }}>
              {fotos.map((f, k) => (
                <div
                  key={`barra-${f.url || k}`}
                  style={{
                    flex: 1,
                    height: "3px",
                    borderRadius: "2px",
                    background: k === indiceFoto ? "#ffffff" : "rgba(255,255,255,0.3)",
                    transition: "background 0.3s",
                  }}
                />
              ))}
            </div>
          )}

          {/* Logo e botões de cabeçalho */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Link to="/" style={{ display: "flex", alignItems: "center", textDecoration: "none" }}>
              <img
                src="/marcas/casanova/logo-branco.png"
                alt="Casa Nova Imóveis"
                style={{ height: "26px", width: "auto" }}
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = "none";
                }}
              />
            </Link>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  background: "rgba(0,0,0,0.5)",
                  backdropFilter: "blur(4px)",
                  padding: "4px 8px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#ffffff",
                }}
              >
                {fotos.length > 0 ? `${indiceFoto + 1}/${fotos.length}` : "0 fotos"}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  copiarLink();
                }}
                aria-label="Compartilhar link do tour"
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
                {copiado ? <Check size={16} color="#10b981" /> : <Share2 size={16} />}
              </button>
            </div>
          </div>
        </div>

        {/* SETAS DE NAVEGAÇÃO LATERAL */}
        {fotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPausado(true);
                irPara(indiceFoto - 1);
              }}
              aria-label="Foto anterior"
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: "25%",
                background: "transparent",
                border: "none",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                paddingLeft: "10px",
                cursor: "pointer",
                zIndex: 5,
              }}
            >
              <div
                style={{
                  background: "rgba(0,0,0,0.4)",
                  borderRadius: "50%",
                  padding: "6px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ChevronLeft size={24} />
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPausado(true);
                irPara(indiceFoto + 1);
              }}
              aria-label="Próxima foto"
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                bottom: 0,
                width: "25%",
                background: "transparent",
                border: "none",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                paddingRight: "10px",
                cursor: "pointer",
                zIndex: 5,
              }}
            >
              <div
                style={{
                  background: "rgba(0,0,0,0.4)",
                  borderRadius: "50%",
                  padding: "6px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ChevronRight size={24} />
              </div>
            </button>
          </>
        )}
      </div>

      {/* PAINEL INFORMATIVO DO IMÓVEL (ÁUDIO EDUARDO · QUEM APONTA A CÂMERA NA PLACA) */}
      <section
        style={{
          padding: "20px 20px 32px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          flex: 1,
        }}
      >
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
        <h1 style={{ fontSize: "22px", lineHeight: 1.25, margin: 0, fontWeight: 700, color: "#ffffff" }}>
          {imovel.titulo}
        </h1>

        <div style={{ margin: "2px 0 6px 0" }}>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#38bdf8", letterSpacing: "-0.5px" }}>
            {precoFormatado.map((p) => p.valor).join(" · ")}
          </div>
          {imovel.finalidades.includes("venda") && imovel.precoVenda && (
            <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)" }}>
              Aceita proposta e simulação de financiamento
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

        {/* BOTÕES DE AÇÃO IMEDIATA (WHATSAPP + AGENDAR) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "10px",
            marginTop: "10px",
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
              minHeight: "52px",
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
            <span>WhatsApp</span>
          </a>

          <Link
            to={`/imovel/${imovel.slug}#agendar`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              minHeight: "52px",
              borderRadius: "14px",
              background: "#ffffff",
              color: "#080e12",
              fontWeight: 700,
              fontSize: "14px",
              textDecoration: "none",
              boxShadow: "0 4px 14px rgba(255,255,255,0.15)",
            }}
          >
            <Calendar size={18} />
            <span>Agendar visita</span>
          </Link>
        </div>

        {/* Link para Ficha Completa no Site */}
        <div style={{ marginTop: "12px", textAlign: "center" }}>
          <Link
            to={`/imovel/${imovel.slug}`}
            style={{
              color: "#9fdcf0",
              fontSize: "14px",
              fontWeight: 600,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 12px",
            }}
          >
            <span>Ver anúncio completo no site</span>
            <ExternalLink size={14} />
          </Link>
        </div>

        <p
          style={{
            fontSize: "11px",
            color: "rgba(255,255,255,0.45)",
            textAlign: "center",
            margin: "8px 0 0 0",
          }}
        >
          Casa Nova Imóveis · CRECI J 6949 · "R. Antônio Hortolani, 663-W, Centro, Tangará da Serra-MT"
        </p>
      </section>
    </div>
  );
}
