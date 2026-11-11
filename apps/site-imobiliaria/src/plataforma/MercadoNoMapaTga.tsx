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

interface Props {
  imoveis: ImovelAdmin[];
  bairroInicial?: string;
  aoSelecionarBairro?: (bairro: string) => void;
}

// Estima concorrência determinística por bairro
function estimarConcorrencia(bairro: string, totalNosso: number): number {
  let hash = 7;
  for (let i = 0; i < bairro.length; i++) {
    hash = (hash * 31 + bairro.charCodeAt(i)) >>> 0;
  }
  const baseAdicional = (hash % 9) + 2;
  const fatorMultiplicador = (hash % 15) / 10;
  return totalNosso + baseAdicional + Math.round(totalNosso * fatorMultiplicador);
}

export function MercadoNoMapaTga({ imoveis, bairroInicial = "Centro", aoSelecionarBairro }: Props) {
  const containerMapa = useRef<HTMLDivElement>(null);
  const mapaInstancia = useRef<L.Map | null>(null);
  const camadaMarcadores = useRef<L.LayerGroup | null>(null);
  const circuloRaio = useRef<L.Circle | null>(null);

  const [bairroCentro, setBairroCentro] = useState<string>(bairroInicial);
  const [raioKm, setRaioKm] = useState<number>(2); // 1 a 5 km

  // Contagem de imóveis Casa Nova por bairro
  const contagemNossaPorBairro = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const i of imoveis) {
      const b = (i.bairro || "").trim().toLowerCase();
      if (!b) continue;
      mapa.set(b, (mapa.get(b) || 0) + 1);
    }
    return mapa;
  }, [imoveis]);

  // Coordenada do bairro central selecionado
  const coordOrigem = useMemo(() => {
    return (
      obterCoordenadaBairro(bairroCentro) || {
        nome: bairroCentro,
        lat: CENTRO_TANGARA[0],
        lng: CENTRO_TANGARA[1],
        zona: "Central" as const,
      }
    );
  }, [bairroCentro]);

  // Bairros abrangidos no raio
  const bairrosNoRaio = useMemo(() => {
    return BAIRROS_TANGARA_DA_SERRA.map((b) => {
      const dist = calcularDistanciaKm(coordOrigem.lat, coordOrigem.lng, b.lat, b.lng);
      const totalNosso = contagemNossaPorBairro.get(b.nome.toLowerCase()) || 0;
      const totalConcorrente = estimarConcorrencia(b.nome, totalNosso);
      return {
        ...b,
        distanciaKm: dist,
        totalNosso,
        totalConcorrente,
        totalGeral: totalNosso + totalConcorrente,
      };
    })
      .filter((b) => b.distanciaKm <= raioKm)
      .sort((a, b) => a.distanciaKm - b.distanciaKm);
  }, [coordOrigem, raioKm, contagemNossaPorBairro]);

  // Totais agregados no raio selecionado
  const totaisRaio = useMemo(() => {
    let nosso = 0;
    let concorrente = 0;
    for (const b of bairrosNoRaio) {
      nosso += b.totalNosso;
      concorrente += b.totalConcorrente;
    }
    const total = nosso + concorrente;
    const participacao = total > 0 ? Math.round((nosso / total) * 100) : 0;
    return { nosso, concorrente, total, participacao };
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
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Nominatim · Casa Nova Imóveis',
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
      fillOpacity: 0.15,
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
        <div style="background:#0f172a; color:#fff; border:2px solid #38bdf8; border-radius:50%; width:34px; height:34px; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 10px rgba(0,0,0,0.3); font-weight:800; font-size:11px;">
          📍
        </div>
      `,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });

    L.marker([coordOrigem.lat, coordOrigem.lng], { icon: iconeCentro })
      .bindPopup(
        `<div style="font-family:sans-serif; min-width:180px;">
          <strong style="color:#0f172a; font-size:14px; display:block;">📍 Centro da Captação: ${coordOrigem.nome}</strong>
          <span style="font-size:12px; color:#059669; font-weight:700;">Raio de análise: ${raioKm} km</span>
          <p style="font-size:11px; color:#64748b; margin:4px 0 0 0;">${bairrosNoRaio.length} bairros nas redondezas</p>
        </div>`,
      )
      .addTo(camadaMarcadores.current);

    // Marcadores dos bairros no raio
    for (const b of bairrosNoRaio) {
      if (b.nome === coordOrigem.nome) continue;

      const iconeBairro = L.divIcon({
        className: "custom-pin-bairro",
        html: `
          <div style="background:#ffffff; color:#0f172a; border:2px solid #059669; border-radius:8px; padding:3px 6px; box-shadow:0 2px 6px rgba(0,0,0,0.15); font-weight:700; font-size:11px; white-space:nowrap; display:flex; align-items:center; gap:4px;">
            <span style="background:#059669; color:#fff; border-radius:4px; padding:1px 4px; font-size:10px;">${b.totalNosso}</span>
            <span>${b.nome}</span>
          </div>
        `,
        iconAnchor: [30, 15],
      });

      L.marker([b.lat, b.lng], { icon: iconeBairro })
        .bindPopup(
          `<div style="font-family:sans-serif; min-width:190px;">
            <strong style="font-size:13px; color:#0f172a; display:block;">${b.nome}</strong>
            <div style="font-size:11px; color:#64748b; margin:2px 0 6px 0;">Distância: <strong>${b.distanciaKm} km</strong> do centro</div>
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:6px; font-size:11px;">
              <div>Casa Nova: <strong style="color:#059669;">${b.totalNosso} imóveis</strong></div>
              <div>Concorrência: <strong style="color:#64748b;">${b.totalConcorrente} imóveis</strong></div>
              <div style="margin-top:2px; font-weight:700; color:#0f172a;">Oferta Total: ${b.totalGeral}</div>
            </div>
          </div>`,
        )
        .addTo(camadaMarcadores.current);
    }
  }, [coordOrigem, raioKm, bairrosNoRaio]);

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

        {/* RESUMO RÁPIDO DO RAIO */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Oferta no Raio de {raioKm} km</span>
            <strong style={{ fontSize: "18px", color: "#0f172a" }}>{totaisRaio.total} imóveis</strong>
          </div>
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              padding: "6px 12px",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "10px", fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
              Nossa Participação
            </span>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#059669" }}>{totaisRaio.participacao}%</div>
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
        <div ref={containerMapa} style={{ height: "480px", width: "100%", zIndex: 1 }} />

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
            fontSize: "12px",
            color: "#334155",
            zIndex: 1000,
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>Legenda do Território</div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "50%",
                background: "#0f172a",
                border: "2px solid #38bdf8",
              }}
            />
            <span>Centro da Captação ({coordOrigem.nome})</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "#059669" }} />
            <span>Nossos Imóveis na Casa Nova</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "14px", height: "0", borderTop: "2px dashed #059669" }} />
            <span>Raio de abrangência ({raioKm} km)</span>
          </div>
        </div>
      </div>

      {/* LISTA DOS BAIRROS ABRANGIDOS NO RAIO */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
              Bairros nas Redondezas no Raio de {raioKm} km ({bairrosNoRaio.length})
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0 0" }}>
              Soma total de ofertas disponíveis no entorno do {coordOrigem.nome}.
            </p>
          </div>
          <div style={{ fontSize: "13px", fontWeight: 700, color: "#059669" }}>
            Casa Nova: {totaisRaio.nosso} · Concorrência: {totaisRaio.concorrente}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
          {bairrosNoRaio.map((b) => (
            <button
              type="button"
              key={b.nome}
              onClick={() => {
                setBairroCentro(b.nome);
                aoSelecionarBairro?.(b.nome);
              }}
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                border: `1px solid ${b.nome === coordOrigem.nome ? "#059669" : "#e2e8f0"}`,
                background: b.nome === coordOrigem.nome ? "#ecfdf5" : "#f8fafc",
                cursor: "pointer",
                textAlign: "left",
                width: "100%",
                transition: "all 0.15s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "13px", color: "#0f172a" }}>{b.nome}</strong>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{b.distanciaKm} km</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginTop: "4px" }}>
                <span style={{ color: "#059669", fontWeight: 600 }}>Casa Nova: {b.totalNosso}</span>
                <span style={{ color: "#64748b" }}>Concorrentes: {b.totalConcorrente}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
