import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ImovelAdmin } from "../lib/api";
import {
  BAIRROS_TANGARA_DA_SERRA,
  CENTRO_TANGARA,
  calcularDistanciaKm,
  obterCoordenadaBairro,
} from "../lib/geografia-tga";
import { type AnuncioConcorrente, CASAS_CONCORRENTES_INICIAIS, normalizarBairroTga } from "./dados-concorrentes-tga";

interface Props {
  imoveis: ImovelAdmin[];
  concorrentes?: AnuncioConcorrente[];
  bairroInicial?: string;
  aoSelecionarBairro?: (bairro: string) => void;
}

export function MercadoNoMapaTga({
  imoveis,
  concorrentes = CASAS_CONCORRENTES_INICIAIS,
  bairroInicial = "Centro",
  aoSelecionarBairro,
}: Props) {
  const containerMapa = useRef<HTMLDivElement>(null);
  const mapaInstancia = useRef<L.Map | null>(null);
  const camadaMarcadores = useRef<L.LayerGroup | null>(null);
  const circuloRaio = useRef<L.Circle | null>(null);

  const [bairroCentro, setBairroCentro] = useState<string>(normalizarBairroTga(bairroInicial));
  const [raioKm, setRaioKm] = useState<number>(2); // 1 a 5 km

  // Contagem de imóveis Casa Nova por bairro
  const contagemNossaPorBairro = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const i of imoveis) {
      const b = normalizarBairroTga(i.bairro).toLowerCase();
      mapa.set(b, (mapa.get(b) || 0) + 1);
    }
    return mapa;
  }, [imoveis]);

  // Contagem de casas dos concorrentes por bairro
  const contagemConcorrentesPorBairro = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const c of concorrentes) {
      const b = normalizarBairroTga(c.bairro).toLowerCase();
      mapa.set(b, (mapa.get(b) || 0) + 1);
    }
    return mapa;
  }, [concorrentes]);

  // Coordenada do bairro central selecionado
  const coordOrigem = useMemo(() => {
    return (
      obterCoordenadaBairro(bairroCentro) || {
        nome: "Centro",
        lat: CENTRO_TANGARA[0],
        lng: CENTRO_TANGARA[1],
        zona: "Central" as const,
      }
    );
  }, [bairroCentro]);

  // Bairros abrangidos no raio com totais nossos e de concorrentes
  const bairrosNoRaio = useMemo(() => {
    return BAIRROS_TANGARA_DA_SERRA.map((b) => {
      const dist = calcularDistanciaKm(coordOrigem.lat, coordOrigem.lng, b.lat, b.lng);
      const chave = normalizarBairroTga(b.nome).toLowerCase();
      const totalNosso = contagemNossaPorBairro.get(chave) || 0;
      const totalConcorrente = contagemConcorrentesPorBairro.get(chave) || 0;
      const totalMercado = totalNosso + totalConcorrente;
      const percentualNosso = totalMercado > 0 ? (totalNosso / totalMercado) * 100 : 0;

      return {
        ...b,
        distanciaKm: dist,
        totalNosso,
        totalConcorrente,
        totalMercado,
        percentualNosso,
      };
    })
      .filter((b) => b.distanciaKm <= raioKm)
      .sort((a, b) => a.distanciaKm - b.distanciaKm);
  }, [coordOrigem, raioKm, contagemNossaPorBairro, contagemConcorrentesPorBairro]);

  // Totais agregados no raio selecionado
  const totaisRaio = useMemo(() => {
    let nosso = 0;
    let concorrente = 0;
    for (const b of bairrosNoRaio) {
      nosso += b.totalNosso;
      concorrente += b.totalConcorrente;
    }
    const totalMercado = nosso + concorrente;
    const shareRaio = totalMercado > 0 ? (nosso / totalMercado) * 100 : 0;
    return { nosso, concorrente, totalMercado, shareRaio };
  }, [bairrosNoRaio]);

  // Inicializa mapa Leaflet
  useEffect(() => {
    if (!containerMapa.current || mapaInstancia.current) return;

    const map = L.map(containerMapa.current, {
      center: [coordOrigem.lat, coordOrigem.lng],
      zoom: 14,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Casa Nova Imóveis',
    }).addTo(map);

    camadaMarcadores.current = L.layerGroup().addTo(map);
    mapaInstancia.current = map;

    return () => {
      map.remove();
      mapaInstancia.current = null;
    };
  }, [coordOrigem.lng, coordOrigem.lat]);

  // Atualiza marcadores e círculo de raio quando o bairro central ou o raio mudam
  useEffect(() => {
    const map = mapaInstancia.current;
    if (!map || !camadaMarcadores.current) return;

    camadaMarcadores.current.clearLayers();

    // Remove círculo anterior se existir
    if (circuloRaio.current) {
      map.removeLayer(circuloRaio.current);
    }

    // Cria novo círculo de raio (1 a 5 km)
    const circulo = L.circle([coordOrigem.lat, coordOrigem.lng], {
      radius: raioKm * 1000,
      color: "#059669",
      weight: 2,
      fillColor: "#10b981",
      fillOpacity: 0.12,
      dashArray: "4, 6",
    }).addTo(map);
    circuloRaio.current = circulo;

    // Centraliza e ajusta visualização
    map.flyTo([coordOrigem.lat, coordOrigem.lng], raioKm <= 1.5 ? 15 : raioKm <= 3 ? 14 : 13, {
      duration: 0.8,
    });

    // Marcador de destaque no centro da captação
    const iconeCentro = L.divIcon({
      className: "custom-pin-centro",
      html: `
        <div style="background:#0f172a; color:#fff; border:2px solid #38bdf8; border-radius:50%; width:36px; height:36px; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 10px rgba(0,0,0,0.3); font-weight:800; font-size:13px;">
          📍
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    L.marker([coordOrigem.lat, coordOrigem.lng], { icon: iconeCentro })
      .bindPopup(
        `<div style="font-family:sans-serif; min-width:210px; padding:4px;">
          <strong style="color:#0f172a; font-size:14px; display:block;">📍 Centro: ${coordOrigem.nome}</strong>
          <span style="font-size:12px; color:#059669; font-weight:700;">Raio de análise: ${raioKm} km</span>
          <div style="margin-top:6px; font-size:11px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:6px; padding:6px;">
            <div>Fatia Casa Nova no raio: <strong>${totaisRaio.shareRaio.toFixed(1)}%</strong></div>
            <div style="color:#64748b; font-size:10px;">${totaisRaio.nosso} nossas · ${totaisRaio.concorrente} conc.</div>
          </div>
          <p style="font-size:11px; color:#64748b; margin:6px 0 0 0;">${bairrosNoRaio.length} bairros abrangidos</p>
        </div>`,
      )
      .addTo(camadaMarcadores.current);

    // Marcadores dos bairros no raio com contagem e percentual
    for (const b of bairrosNoRaio) {
      if (b.nome === coordOrigem.nome) continue;

      const corBadge = b.percentualNosso >= 25 ? "#059669" : b.percentualNosso >= 10 ? "#d97706" : "#2563eb";

      const iconeBairro = L.divIcon({
        className: "custom-pin-bairro",
        html: `
          <div style="background:#ffffff; color:#0f172a; border:2px solid ${corBadge}; border-radius:8px; padding:3px 7px; box-shadow:0 2px 6px rgba(0,0,0,0.15); font-weight:700; font-size:11px; white-space:nowrap; display:flex; align-items:center; gap:5px;">
            <span style="background:${corBadge}; color:#fff; border-radius:4px; padding:1px 5px; font-size:10px;">${b.totalNosso} / ${b.totalConcorrente}</span>
            <span>${b.nome}</span>
            <span style="font-size:9px; color:${corBadge}; font-weight:800;">${b.percentualNosso.toFixed(0)}%</span>
          </div>
        `,
        iconAnchor: [35, 15],
      });

      L.marker([b.lat, b.lng], { icon: iconeBairro })
        .bindPopup(
          `<div style="font-family:sans-serif; min-width:210px; padding:4px;">
            <strong style="font-size:13px; color:#0f172a; display:block;">${b.nome}</strong>
            <div style="font-size:11px; color:#64748b; margin:2px 0 6px 0;">Distância: <strong>${b.distanciaKm} km</strong> do centro</div>
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px; font-size:11px; line-height:1.5;">
              <div>Casa Nova: <strong style="color:#059669;">${b.totalNosso} imóveis</strong></div>
              <div>Concorrentes: <strong style="color:#2563eb;">${b.totalConcorrente} ofertas</strong></div>
              <div style="border-top:1px solid #e2e8f0; margin-top:4px; padding-top:4px;">
                Fatia de Mercado: <strong style="color:#0f172a; font-size:12px;">${b.percentualNosso.toFixed(1)}% do negócio</strong>
              </div>
            </div>
          </div>`,
        )
        .addTo(camadaMarcadores.current);
    }
  }, [coordOrigem, raioKm, bairrosNoRaio, totaisRaio]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* BARRA DE CONTROLE: ESCOLHA DO BAIRRO E RAIO (1 A 5 KM) */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "16px 20px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                display: "block",
                marginBottom: "4px",
              }}
            >
              Bairro Central da Captação
            </span>
            <select
              value={bairroCentro}
              onChange={(e) => {
                setBairroCentro(e.target.value);
                aoSelecionarBairro?.(e.target.value);
              }}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                fontWeight: 600,
                color: "#0f172a",
                background: "#f8fafc",
                cursor: "pointer",
              }}
            >
              {BAIRROS_TANGARA_DA_SERRA.map((b) => (
                <option key={b.nome} value={b.nome}>
                  {b.nome} ({b.zona})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                display: "block",
                marginBottom: "4px",
              }}
            >
              Raio de Análise nas Redondezas
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              {[1, 2, 3, 5].map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => setRaioKm(km)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: `1px solid ${raioKm === km ? "#059669" : "#cbd5e1"}`,
                    background: raioKm === km ? "#ecfdf5" : "#ffffff",
                    color: raioKm === km ? "#065f46" : "#475569",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    boxShadow: raioKm === km ? "0 2px 4px rgba(16, 185, 129, 0.2)" : "none",
                  }}
                >
                  {km} km
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RESUMO RÁPIDO DO RAIO COM A PARTICIPAÇÃO CALCULADA */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
              Oferta total no raio de {raioKm} km
            </span>
            <strong style={{ fontSize: "18px", color: "#0f172a" }}>
              {totaisRaio.totalMercado} imóveis ({totaisRaio.nosso} nossos · {totaisRaio.concorrente} conc.)
            </strong>
          </div>

          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              padding: "8px 14px",
              textAlign: "center",
              minWidth: "140px",
            }}
          >
            <span style={{ fontSize: "10px", fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
              Nossa Participação
            </span>
            <div style={{ fontSize: "18px", fontWeight: 900, color: "#059669" }}>
              {totaisRaio.shareRaio.toFixed(1)}%
            </div>
            <span style={{ fontSize: "10px", color: "#166534" }}>
              {totaisRaio.nosso} de {totaisRaio.totalMercado} no raio
            </span>
          </div>
        </div>
      </div>

      {/* PAINEL DO MAPA OPENSTREETMAP LEAFLET */}
      <div
        style={{
          position: "relative",
          borderRadius: "14px",
          overflow: "hidden",
          border: "1px solid #e2e8f0",
          boxShadow: "0 4px 14px rgba(0,0,0,0.06)",
        }}
      >
        <div ref={containerMapa} style={{ height: "500px", width: "100%", zIndex: 1 }} />

        {/* Card Flutuante de Legenda */}
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "16px",
            background: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(8px)",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "10px 14px",
            fontSize: "11px",
            color: "#334155",
            zIndex: 1000,
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
          }}
        >
          <div style={{ fontWeight: 800, marginBottom: "4px", color: "#0f172a" }}>Legenda do Território</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <i
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "50%",
                  background: "#0f172a",
                  display: "inline-block",
                }}
              />
              Centro selecionado ({coordOrigem.nome})
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <i
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "3px",
                  background: "#059669",
                  display: "inline-block",
                }}
              />
              Casa Nova (Forte participação ≥ 25%)
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <i
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "3px",
                  background: "#2563eb",
                  display: "inline-block",
                }}
              />
              Concorrência mapeada (Nossos / Concorrentes)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
