import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { CENTRO_TANGARA, obterCoordenadaBairro } from "../lib/geografia-tga";

interface Props {
  bairro: string;
  cidade: string;
  uf: string;
  titulo: string;
}

export function MapaLocalizacaoImovel({ bairro, cidade, uf, titulo }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);

  const coord = obterCoordenadaBairro(bairro) || {
    nome: bairro,
    lat: CENTRO_TANGARA[0],
    lng: CENTRO_TANGARA[1],
  };

  useEffect(() => {
    if (!containerRef.current || mapaRef.current) return;

    const map = L.map(containerRef.current, {
      center: [coord.lat, coord.lng],
      zoom: 14,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Casa Nova Imóveis',
    }).addTo(map);

    const icone = L.divIcon({
      className: "pin-imovel",
      html: `
        <div style="background:#059669; color:#fff; border:2px solid #ffffff; border-radius:50%; width:32px; height:32px; display:flex; align-items:center; justify-content:center; box-shadow:0 3px 8px rgba(0,0,0,0.3); font-size:14px;">
          🏠
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    L.marker([coord.lat, coord.lng], { icon: icone })
      .bindPopup(
        `<div style="font-family:sans-serif; min-width:160px;">
          <strong style="color:#0f172a; font-size:13px; display:block;">${titulo}</strong>
          <span style="font-size:11px; color:#059669; font-weight:600;">${bairro}, ${cidade}-${uf}</span>
          <p style="font-size:10px; color:#64748b; margin:4px 0 0 0;">Localização aproximada por segurança do proprietário.</p>
        </div>`,
      )
      .addTo(map)
      .openPopup();

    mapaRef.current = map;

    return () => {
      map.remove();
      mapaRef.current = null;
    };
  }, [coord.lat, coord.lng, bairro, cidade, uf, titulo]);

  return (
    <section className="detalhe-secao" style={{ marginTop: "24px" }}>
      <h2 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px" }}>
        Localização em {bairro}, {cidade}
      </h2>
      <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 12px 0" }}>
        Mapa interativo oficial da região (OpenStreetMap). Por privacidade do proprietário, a localização indica a
        região do bairro.
      </p>
      <div
        style={{
          borderRadius: "14px",
          overflow: "hidden",
          border: "1px solid #e2e8f0",
          height: "320px",
          width: "100%",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      </div>
    </section>
  );
}
