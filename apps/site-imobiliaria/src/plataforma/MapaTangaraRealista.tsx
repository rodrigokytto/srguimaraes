import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ChevronDown, ChevronUp, Compass, Maximize2, Navigation, Palette, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buscarRotaViariaOsrm,
  CONFIG_MODOS_TRANSPORTE,
  CONFIG_PREFERENCIAS_ROTA,
  type CoordenadaTGA,
  type ModoTransporteTga,
  type PassoTurnByTurn,
  type PreferenciaRotaTga,
  type ResultadoRotaViaria,
} from "./servicoRoteamentoTga";

export type { CoordenadaTGA, ModoTransporteTga, PassoTurnByTurn, PreferenciaRotaTga };

export interface TrechoMapa {
  sequencia: number;
  imovelCodigo: string;
  titulo: string;
  bairro: string;
  endereco: string;
  distanciaKmTrecho: number;
  tempoEstimadoMinutos: number;
  horarioPrevisto: string;
  valorVenda?: number;
  fotoFachada?: string;
  quartos?: number;
  suites?: number;
  vagas?: number;
  gavetaClaviculario?: string;
  statusTrecho?: "aguardando" | "a_caminho" | "no_imovel" | "concluido";
  coordenadas?: CoordenadaTGA;
}

export type TemaPaletaEmpresa = "guimaraes" | "construtora" | "resolve" | "noturno";

export const CONFIG_PALETAS: Record<
  TemaPaletaEmpresa,
  {
    nome: string;
    corPrimaria: string;
    corSecundaria: string;
    corLinha: string;
    corFundoTopo: string;
    iconeEmpresa: string;
  }
> = {
  guimaraes: {
    nome: "Guimarães Construtora",
    corPrimaria: "#E0531A",
    corSecundaria: "#38bdf8",
    corLinha: "#E0531A",
    corFundoTopo: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    iconeEmpresa: "🏠",
  },
  construtora: {
    nome: "Construtora Guimarães Construtora",
    corPrimaria: "#ea580c",
    corSecundaria: "#fb923c",
    corLinha: "#ea580c",
    corFundoTopo: "linear-gradient(135deg, #431407 0%, #7c2d12 100%)",
    iconeEmpresa: "🏗️",
  },
  resolve: {
    nome: "Resolve Guimarães",
    corPrimaria: "#16a34a",
    corSecundaria: "#4ade80",
    corLinha: "#15803d",
    corFundoTopo: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
    iconeEmpresa: "🔧",
  },
  noturno: {
    nome: "Modo GPS Noturno",
    corPrimaria: "#6366f1",
    corSecundaria: "#818cf8",
    corLinha: "#38bdf8",
    corFundoTopo: "linear-gradient(135deg, #030712 0%, #111827 100%)",
    iconeEmpresa: "🌙",
  },
};

interface MapaTangaraRealistaProps {
  trechos: TrechoMapa[];
  pontoPartidaNome?: string;
  pontoPartidaCoordenadas?: CoordenadaTGA;
  distanciaTotalKm?: number;
  tempoTotalMinutos?: number;
  modoTransporte?: ModoTransporteTga;
  preferenciaRota?: PreferenciaRotaTga;
  temaPaleta?: TemaPaletaEmpresa;
  onAlterarModoTransporte?: (modo: ModoTransporteTga) => void;
  onAlterarPreferencia?: (pref: PreferenciaRotaTga) => void;
  onAlterarPaleta?: (paleta: TemaPaletaEmpresa) => void;
  onSelecionarTrecho?: (sequencia: number) => void;
  onOpinarImovel?: (codigo: string) => void;
}

// Coordenadas padrão da Sede Guimarães Construtora em Tangará da Serra / MT
const SEDE_GUIMARAES_COORD: CoordenadaTGA = {
  lat: -14.6208,
  lng: -57.4905,
};

// Coordenadas reais de bairros conhecidos de Tangará da Serra para fallback preciso
const COORDENADAS_BAIRROS_TGA: Record<string, CoordenadaTGA> = {
  "Jardim Tarumã": { lat: -14.6085, lng: -57.4725 },
  Tarumã: { lat: -14.6075, lng: -57.4715 },
  "Jardim Buritis": { lat: -14.6322, lng: -57.4988 },
  "Buritis 1": { lat: -14.634, lng: -57.496 },
  "Jardim Europa": { lat: -14.6315, lng: -57.4975 },
  Centro: { lat: -14.6235, lng: -57.4882 },
  "Parque do Bosque": { lat: -14.6152, lng: -57.4784 },
  "Reserva do Parque": { lat: -14.6118, lng: -57.4765 },
  "Jardim Acácia": { lat: -14.6185, lng: -57.502 },
  "Jardim Tanaka": { lat: -14.6288, lng: -57.4752 },
  "Vila Alta V": { lat: -14.628, lng: -57.511 },
  "Tangará II": { lat: -14.641, lng: -57.508 },
  "Residencial Manacás": { lat: -14.641, lng: -57.508 },
  "Jardim Itália": { lat: -14.636, lng: -57.485 },
};

export function MapaTangaraRealista({
  trechos,
  pontoPartidaNome = "Sede Guimarães Construtora (Av. Brasil, nº 1200 - Centro, Tangará da Serra/MT)",
  pontoPartidaCoordenadas = SEDE_GUIMARAES_COORD,
  distanciaTotalKm = 8.4,
  tempoTotalMinutos = 22,
  modoTransporte = "carro",
  preferenciaRota = "mais_rapida",
  temaPaleta = "guimaraes",
  onAlterarModoTransporte,
  onAlterarPreferencia,
  onAlterarPaleta,
  onSelecionarTrecho,
  onOpinarImovel: _onOpinarImovel,
}: MapaTangaraRealistaProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  const [tipoCamada, setTipoCamada] = useState<"ruas" | "satelite">("ruas");
  const [_mapaCarregado, setMapaCarregado] = useState(false);
  const [erroLeaflet, setErroLeaflet] = useState(false);
  const [trechoFocado, setTrechoFocado] = useState<number | null>(null);
  const [infoViaria, setInfoViaria] = useState<ResultadoRotaViaria | null>(null);
  const [calculandoRota, setCalculandoRota] = useState(false);
  const [painelPassosAberto, setPainelPassosAberto] = useState(false);
  const [menuOpcoesAberto, setMenuOpcoesAberto] = useState(false);

  const paletaAtiva = CONFIG_PALETAS[temaPaleta] || CONFIG_PALETAS.guimaraes;

  // Mapeamento de coordenadas dos trechos
  const pontosCompletos = useMemo(() => {
    return trechos.map((t) => {
      const coord = t.coordenadas ||
        COORDENADAS_BAIRROS_TGA[t.bairro] || {
          lat: -14.622 + (t.sequencia * 0.007 - 0.014),
          lng: -57.49 + (t.sequencia * 0.006 - 0.012),
        };
      return {
        ...t,
        coordenadaReal: coord,
      };
    });
  }, [trechos]);

  // Inicialização do Mapa Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;

    try {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [pontoPartidaCoordenadas.lat, pontoPartidaCoordenadas.lng],
        zoom: 14,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      mapInstanceRef.current = map;

      // Camada de Ruas (OpenStreetMap CartoDB Voyager ultra-nítida)
      const streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      });

      // Camada de Satélite (Esri World Imagery)
      const satLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid",
          maxZoom: 18,
        },
      );

      if (tipoCamada === "satelite") {
        satLayer.addTo(map);
      } else {
        streetLayer.addTo(map);
      }

      const markersGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = markersGroup;

      setMapaCarregado(true);
      setErroLeaflet(false);
    } catch (err) {
      console.error("Erro ao inicializar mapa Leaflet:", err);
      setErroLeaflet(true);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [tipoCamada, pontoPartidaCoordenadas]);

  // Atualização dos Marcadores e Traçado da Rota pelas Ruas Reais
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    const bounds = L.latLngBounds([[pontoPartidaCoordenadas.lat, pontoPartidaCoordenadas.lng]]);

    // 1. MARCADOR DA SEDE GUIMARÃES (PONTO 0)
    const sedeIcon = L.divIcon({
      className: "custom-sede-icon",
      html: `
        <div style="
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: #0f172a;
          border: 3px solid ${paletaAtiva.corSecundaria};
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 13px;
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.45);
          cursor: pointer;
        ">
          ${paletaAtiva.iconeEmpresa} 0
        </div>
      `,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });

    const sedeMarker = L.marker([pontoPartidaCoordenadas.lat, pontoPartidaCoordenadas.lng], {
      icon: sedeIcon,
      title: "Sede Guimarães Construtora - Ponto de Partida e Retorno",
    });

    sedeMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4; min-width: 220px;">
        <div style="font-weight: 800; font-size: 13px; color: #0f172a; margin-bottom: 4px;">
          ${paletaAtiva.iconeEmpresa} Sede ${paletaAtiva.nome}
        </div>
        <div style="color: #64748b; margin-bottom: 6px;">
          ${pontoPartidaNome}
        </div>
        <div style="background: #f1f5f9; padding: 4px 8px; border-radius: 4px; font-weight: 600; color: ${paletaAtiva.corPrimaria}; font-size: 11px;">
          Ponto de Saída & Retorno da Equipe
        </div>
      </div>
    `);

    markersGroup.addLayer(sedeMarker);
    bounds.extend([pontoPartidaCoordenadas.lat, pontoPartidaCoordenadas.lng]);

    // 2. MARCADORES DAS PARADAS DO ROTEIRO
    pontosCompletos.forEach((p) => {
      const lat = p.coordenadaReal.lat;
      const lng = p.coordenadaReal.lng;
      bounds.extend([lat, lng]);

      let corBg = paletaAtiva.corPrimaria;
      let pulsoCss = "";
      if (p.statusTrecho === "concluido") {
        corBg = "#16a34a";
      } else if (p.statusTrecho === "no_imovel") {
        corBg = "#ea580c";
        pulsoCss = "animation: pulse 1.5s infinite;";
      } else if (p.statusTrecho === "a_caminho") {
        corBg = "#0284c7";
        pulsoCss = "animation: pulse 2s infinite;";
      }

      const paradaIcon = L.divIcon({
        className: `custom-parada-icon-${p.sequencia}`,
        html: `
          <div style="
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: ${corBg};
            border: 3px solid #ffffff;
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 13px;
            box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
            cursor: pointer;
            ${pulsoCss}
          ">
            ${p.sequencia}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const paradaMarker = L.marker([lat, lng], {
        icon: paradaIcon,
        title: `${p.sequencia}ª Parada: ${p.titulo}`,
      });

      const fotoUrl =
        p.fotoFachada || "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=400&q=80";

      const popupHtml = `
        <div style="font-family: sans-serif; font-size: 12px; width: 250px; line-height: 1.4;">
          <div style="position: relative; height: 110px; border-radius: 6px; overflow: hidden; margin-bottom: 8px;">
            <img src="${fotoUrl}" style="width: 100%; height: 100%; object-fit: cover;" alt="${p.titulo}" />
            <span style="position: absolute; top: 6px; left: 6px; background: rgba(15,23,42,0.85); color: #ffffff; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 800;">
              ${p.imovelCodigo}
            </span>
            <span style="position: absolute; top: 6px; right: 6px; background: ${corBg}; color: #ffffff; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 800;">
              Parada ${p.sequencia}
            </span>
          </div>

          <div style="font-weight: 800; font-size: 13px; color: #0f172a; margin-bottom: 2px;">
            ${p.titulo}
          </div>
          <div style="color: #64748b; font-size: 11px; margin-bottom: 6px;">
            📍 ${p.endereco} - ${p.bairro}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; background: #f8fafc; padding: 6px 8px; border-radius: 6px; margin-bottom: 8px; border: 1px solid #e2e8f0;">
            <span style="font-weight: 800; color: #16a34a; font-size: 13px;">
              ${p.valorVenda ? `R$ ${p.valorVenda.toLocaleString("pt-BR")}` : "Consulte"}
            </span>
            <span style="font-size: 11px; color: #0369a1; font-weight: 700;">
              ⏱️ ${p.horarioPrevisto}
            </span>
          </div>

          <div style="font-size: 11px; color: #334155; margin-bottom: 8px;">
            🔑 <strong>Chave:</strong> ${p.gavetaClaviculario || "Claviculário Guimarães Construtora"}
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px;">
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noreferrer" style="display: block; text-align: center; background: #E0531A; color: #ffffff; text-decoration: none; padding: 5px 2px; border-radius: 4px; font-size: 10px; font-weight: 700;">
              Google
            </a>
            <a href="https://waze.com/ul?ll=${lat},${lng}&navigate=yes" target="_blank" rel="noreferrer" style="display: block; text-align: center; background: #0ea5e9; color: #ffffff; text-decoration: none; padding: 5px 2px; border-radius: 4px; font-size: 10px; font-weight: 700;">
              Waze
            </a>
            <a href="https://maps.apple.com/?daddr=${lat},${lng}&dirflg=d" target="_blank" rel="noreferrer" style="display: block; text-align: center; background: #1e293b; color: #ffffff; text-decoration: none; padding: 5px 2px; border-radius: 4px; font-size: 10px; font-weight: 700;">
              Apple
            </a>
          </div>
        </div>
      `;

      paradaMarker.bindPopup(popupHtml);
      paradaMarker.on("click", () => {
        setTrechoFocado(p.sequencia);
        if (onSelecionarTrecho) onSelecionarTrecho(p.sequencia);
      });

      markersGroup.addLayer(paradaMarker);
    });

    // 3. TRAÇADO DA ROTA VIÁRIA REAL PELAS RUAS E AVENIDAS DE TANGARÁ DA SERRA (OSRM)
    let cancelado = false;
    setCalculandoRota(true);

    const listaPontosRota: CoordenadaTGA[] = [
      pontoPartidaCoordenadas,
      ...pontosCompletos.map((p) => p.coordenadaReal),
      pontoPartidaCoordenadas,
    ];

    buscarRotaViariaOsrm(listaPontosRota, {
      modoTransporte,
      preferenciaRota,
    })
      .then((resultado) => {
        if (cancelado || !mapInstanceRef.current) return;

        if (routeLayerRef.current) {
          routeLayerRef.current.remove();
        }

        // Linha viária traçada exatamente sobre o asfalto das ruas
        const polylineViaria = L.polyline(resultado.pontosViarios, {
          color: paletaAtiva.corLinha,
          weight: 6,
          opacity: 0.94,
          lineJoin: "round",
          lineCap: "round",
        }).addTo(mapInstanceRef.current);

        routeLayerRef.current = polylineViaria;
        setInfoViaria(resultado);
        setCalculandoRota(false);
      })
      .catch((err) => {
        console.warn("Falha no cálculo viário:", err);
        if (!cancelado) setCalculandoRota(false);
      });

    // Ajusta o zoom para enquadrar a rota
    if (pontosCompletos.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }

    return () => {
      cancelado = true;
    };
  }, [
    pontosCompletos,
    pontoPartidaCoordenadas,
    pontoPartidaNome,
    modoTransporte,
    preferenciaRota,
    paletaAtiva,
    onSelecionarTrecho,
  ]);

  const handleAjustarRota = () => {
    const map = mapInstanceRef.current;
    if (!map || pontosCompletos.length === 0) return;

    const bounds = L.latLngBounds([[pontoPartidaCoordenadas.lat, pontoPartidaCoordenadas.lng]]);
    pontosCompletos.forEach((p) => {
      bounds.extend([p.coordenadaReal.lat, p.coordenadaReal.lng]);
    });
    map.fitBounds(bounds, { padding: [40, 40] });
  };

  const handleCentralizarSede = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView([pontoPartidaCoordenadas.lat, pontoPartidaCoordenadas.lng], 15);
  };

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: "14px",
        border: "1px solid #cbd5e1",
        overflow: "hidden",
        boxShadow: "0 4px 8px -1px rgba(0, 0, 0, 0.08)",
        marginBottom: "20px",
      }}
    >
      {/* BARRA SUPERIOR DO MAPA COM CONTROLES */}
      <div
        style={{
          background: paletaAtiva.corFundoTopo,
          color: "#ffffff",
          padding: "12px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          transition: "background 0.3s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "8px",
              background: "rgba(255, 255, 255, 0.15)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: paletaAtiva.corSecundaria,
            }}
          >
            <Compass size={18} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "14px", fontWeight: "800", letterSpacing: "0.3px" }}>
                Mapa Cartográfico de Tangará da Serra/MT
              </span>
              <span
                style={{
                  background: paletaAtiva.corPrimaria,
                  color: "#ffffff",
                  fontSize: "10px",
                  fontWeight: "800",
                  padding: "1px 8px",
                  borderRadius: "10px",
                  textTransform: "uppercase",
                }}
              >
                ● GPS Viário Oficial
              </span>
              <span
                style={{
                  background: "rgba(255, 255, 255, 0.15)",
                  color: "#f1f5f9",
                  fontSize: "10px",
                  fontWeight: "700",
                  padding: "1px 6px",
                  borderRadius: "6px",
                }}
              >
                {CONFIG_MODOS_TRANSPORTE[modoTransporte].icone} {CONFIG_MODOS_TRANSPORTE[modoTransporte].rotulo}
              </span>
            </div>
            <span style={{ fontSize: "11px", color: "#94a3b8" }}>
              {calculandoRota
                ? "Calculando melhor caminho viário pelas ruas de Tangará..."
                : `${CONFIG_PREFERENCIAS_ROTA[preferenciaRota].icone} ${CONFIG_PREFERENCIAS_ROTA[preferenciaRota].rotulo} • Malha OSRM`}
            </span>
          </div>
        </div>

        {/* CONTROLES DE CAMADA, PALETA E OPÇÕES */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {/* Seletor de Paleta / Marca */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => setMenuOpcoesAberto(!menuOpcoesAberto)}
              style={{
                background: "rgba(255, 255, 255, 0.12)",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                color: "#ffffff",
                padding: "5px 10px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "700",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Palette size={13} /> {paletaAtiva.nome.split(" ")[0]}
              {menuOpcoesAberto ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {menuOpcoesAberto && (
              <div
                style={{
                  position: "absolute",
                  top: "34px",
                  right: 0,
                  zIndex: 2000,
                  background: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: "8px",
                  padding: "8px",
                  boxShadow: "0 10px 25px rgba(0, 0, 0, 0.5)",
                  minWidth: "220px",
                }}
              >
                <div style={{ fontSize: "10px", color: "#94a3b8", fontWeight: "700", padding: "4px 8px" }}>
                  PALETAS & TEMAS DO GRUPO:
                </div>
                {(Object.keys(CONFIG_PALETAS) as TemaPaletaEmpresa[]).map((key) => {
                  const item = CONFIG_PALETAS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (onAlterarPaleta) onAlterarPaleta(key);
                        setMenuOpcoesAberto(false);
                      }}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        background: temaPaleta === key ? "rgba(56, 189, 248, 0.2)" : "transparent",
                        color: temaPaleta === key ? "#38bdf8" : "#f1f5f9",
                        border: "none",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontWeight: temaPaleta === key ? "800" : "500",
                      }}
                    >
                      <span>{item.iconeEmpresa}</span>
                      <span>{item.nome}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Camadas Ruas vs Satélite */}
          <div
            style={{
              display: "inline-flex",
              background: "rgba(255, 255, 255, 0.1)",
              borderRadius: "6px",
              padding: "2px",
            }}
          >
            <button
              type="button"
              onClick={() => setTipoCamada("ruas")}
              style={{
                background: tipoCamada === "ruas" ? paletaAtiva.corPrimaria : "transparent",
                color: "#ffffff",
                border: "none",
                borderRadius: "4px",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              Ruas (OSM)
            </button>
            <button
              type="button"
              onClick={() => setTipoCamada("satelite")}
              style={{
                background: tipoCamada === "satelite" ? paletaAtiva.corPrimaria : "transparent",
                color: "#ffffff",
                border: "none",
                borderRadius: "4px",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              Satélite (Esri)
            </button>
          </div>

          <button
            type="button"
            onClick={handleAjustarRota}
            title="Ajustar zoom para enquadrar toda a rota"
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              color: "#ffffff",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "600",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <Maximize2 size={13} /> Enquadrar
          </button>

          <button
            type="button"
            onClick={handleCentralizarSede}
            title="Centralizar na Sede Guimarães Construtora"
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              color: "#ffffff",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "600",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <RotateCcw size={13} /> Sede
          </button>
        </div>
      </div>

      {/* BARRA DE OPÇÕES AVANÇADAS DE ROTA (MODOS DE TRANSPORTE E PREFERÊNCIAS) */}
      <div
        style={{
          background: "#f8fafc",
          borderBottom: "1px solid #e2e8f0",
          padding: "8px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          fontSize: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <span style={{ color: "#475569", fontWeight: "700", fontSize: "11px" }}>Modo de Deslocamento:</span>
          {(Object.keys(CONFIG_MODOS_TRANSPORTE) as ModoTransporteTga[]).map((m) => {
            const conf = CONFIG_MODOS_TRANSPORTE[m];
            const selecionado = modoTransporte === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => onAlterarModoTransporte?.(m)}
                title={conf.descricao}
                style={{
                  background: selecionado ? paletaAtiva.corPrimaria : "#ffffff",
                  color: selecionado ? "#ffffff" : "#334155",
                  border: selecionado ? `1px solid ${paletaAtiva.corPrimaria}` : "1px solid #cbd5e1",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: selecionado ? "700" : "500",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span>{conf.icone}</span>
                <span>{conf.rotulo}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <span style={{ color: "#475569", fontWeight: "700", fontSize: "11px" }}>Critério:</span>
          {(Object.keys(CONFIG_PREFERENCIAS_ROTA) as PreferenciaRotaTga[]).map((pr) => {
            const conf = CONFIG_PREFERENCIAS_ROTA[pr];
            const selecionado = preferenciaRota === pr;
            return (
              <button
                key={pr}
                type="button"
                onClick={() => onAlterarPreferencia?.(pr)}
                title={conf.descricao}
                style={{
                  background: selecionado ? "#0f172a" : "#ffffff",
                  color: selecionado ? "#38bdf8" : "#475569",
                  border: selecionado ? "1px solid #0f172a" : "1px solid #cbd5e1",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: selecionado ? "700" : "500",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span>{conf.icone}</span>
                <span>{conf.rotulo.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* CONTAINER DO MAPA LEAFLET INTERATIVO */}
      <div style={{ position: "relative", width: "100%", height: "420px" }}>
        <div ref={mapContainerRef} style={{ width: "100%", height: "100%", zIndex: 1 }} />

        {/* FALLBACK CARTOGRÁFICO DE ALTA FIDELIDADE CASO LEAFLET FALHE */}
        {erroLeaflet && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "#0f172a",
              color: "#ffffff",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              textAlign: "center",
            }}
          >
            <Navigation size={48} color={paletaAtiva.corSecundaria} style={{ marginBottom: "12px" }} />
            <h4 style={{ margin: "0 0 6px 0", fontSize: "16px", fontWeight: "800" }}>
              Mapa Viário de Tangará da Serra/MT
            </h4>
            <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8", maxWidth: "420px" }}>
              Av. Brasil • Av. Tancredo Neves • Av. Ismael José do Nascimento • MT-480
            </p>
          </div>
        )}

        {/* OVERLAY DE RESUMO DE LOGÍSTICA DE TANGARÁ DA SERRA */}
        <div
          style={{
            position: "absolute",
            bottom: "12px",
            left: "12px",
            zIndex: 1000,
            background: "rgba(15, 23, 42, 0.92)",
            backdropFilter: "blur(6px)",
            color: "#ffffff",
            padding: "8px 14px",
            borderRadius: "8px",
            fontSize: "12px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div>
            <span style={{ color: "#94a3b8", fontSize: "10px", display: "block", textTransform: "uppercase" }}>
              Distância pelas Ruas
            </span>
            <strong style={{ color: paletaAtiva.corSecundaria, fontSize: "14px" }}>
              {infoViaria?.distanciaKm ? `${infoViaria.distanciaKm} km` : `${distanciaTotalKm} km`}
            </strong>
          </div>
          <div style={{ width: "1px", height: "24px", background: "rgba(255,255,255,0.2)" }} />
          <div>
            <span style={{ color: "#94a3b8", fontSize: "10px", display: "block", textTransform: "uppercase" }}>
              Tempo pelas Vias
            </span>
            <strong style={{ color: "#4ade80", fontSize: "14px" }}>
              ~{infoViaria?.tempoMinutos ? `${infoViaria.tempoMinutos} min` : `${tempoTotalMinutos} min`}
            </strong>
          </div>
          <div style={{ width: "1px", height: "24px", background: "rgba(255,255,255,0.2)" }} />
          <div>
            <span style={{ color: "#94a3b8", fontSize: "10px", display: "block", textTransform: "uppercase" }}>
              Malha Viária TGA
            </span>
            <span style={{ color: "#facc15", fontWeight: "700" }}>
              {calculandoRota ? "Otimizando percurso..." : "Ruas & Avenidas Reais"}
            </span>
          </div>

          {infoViaria?.passos && infoViaria.passos.length > 0 && (
            <>
              <div style={{ width: "1px", height: "24px", background: "rgba(255,255,255,0.2)" }} />
              <button
                type="button"
                onClick={() => setPainelPassosAberto(!painelPassosAberto)}
                style={{
                  background: painelPassosAberto ? paletaAtiva.corPrimaria : "rgba(255, 255, 255, 0.15)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                🧭 {painelPassosAberto ? "Ocultar Passos" : `Ver ${infoViaria.passos.length} Passos`}
              </button>
            </>
          )}
        </div>

        {/* LEGENDA RÁPIDA DAS PARADAS NO CANTO SUPERIOR DIREITO */}
        <div
          style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            zIndex: 1000,
            background: "rgba(255, 255, 255, 0.96)",
            backdropFilter: "blur(4px)",
            padding: "8px 12px",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            fontSize: "11px",
            border: "1px solid #e2e8f0",
            maxWidth: "260px",
          }}
        >
          <div style={{ fontWeight: "800", color: "#0f172a", marginBottom: "6px" }}>Sequência de Visitação:</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span
                style={{
                  width: "16px",
                  height: "16px",
                  borderRadius: "50%",
                  background: "#0f172a",
                  color: "#ffffff",
                  fontSize: "9px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "bold",
                }}
              >
                0
              </span>
              <span style={{ color: "#334155", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                Sede Guimarães Construtora (Av. Brasil)
              </span>
            </div>
            {pontosCompletos.map((p) => (
              <div key={p.sequencia} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span
                  style={{
                    width: "16px",
                    height: "16px",
                    borderRadius: "50%",
                    background: p.statusTrecho === "concluido" ? "#16a34a" : paletaAtiva.corPrimaria,
                    color: "#ffffff",
                    fontSize: "9px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "bold",
                  }}
                >
                  {p.sequencia}
                </span>
                <span
                  style={{
                    color: "#334155",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontWeight: trechoFocado === p.sequencia ? "800" : "500",
                  }}
                >
                  {p.imovelCodigo} • {p.bairro}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PAINEL RETRÁTIL DO ITINERÁRIO PASSO A PASSO (TURN-BY-TURN) */}
      {painelPassosAberto && infoViaria?.passos && infoViaria.passos.length > 0 && (
        <div
          style={{
            background: "#f8fafc",
            borderTop: "1px solid #e2e8f0",
            padding: "14px 18px",
            maxHeight: "220px",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Navigation size={14} color={paletaAtiva.corPrimaria} />
              <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                Itinerário Turn-by-Turn pelas Vias de Tangará da Serra ({infoViaria.passos.length} manobras)
              </strong>
            </div>
            <span style={{ fontSize: "11px", color: "#64748b" }}>
              Calculado para {CONFIG_MODOS_TRANSPORTE[modoTransporte].rotulo}
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "8px" }}>
            {infoViaria.passos.map((passo) => (
              <div
                key={passo.sequencia}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  padding: "8px 10px",
                  fontSize: "11px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    background: "#f1f5f9",
                    color: "#0f172a",
                    fontWeight: "700",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "10px",
                    flexShrink: 0,
                  }}
                >
                  {passo.sequencia}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#0f172a", fontWeight: "600", lineHeight: 1.3 }}>{passo.instrucao}</div>
                  <div style={{ color: "#64748b", fontSize: "10px", marginTop: "2px" }}>
                    Via: <strong>{passo.nomeVia}</strong>
                    {passo.distanciaMetros > 0 ? ` • ${passo.distanciaMetros}m` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
