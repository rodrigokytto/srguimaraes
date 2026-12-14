import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { obterCoordenadaBairro } from "../lib/geografia-tga";

interface Props {
  bairro: string;
  cidade: string;
  uf: string;
  titulo: string;
}

export function MapaLocalizacaoImovel({ bairro, cidade, uf, titulo }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);

  const cidadeLocal =
    cidade
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim() === "tangara da serra";
  const coord = cidadeLocal && uf.toUpperCase() === "MT" ? obterCoordenadaBairro(bairro) : undefined;

  useEffect(() => {
    if (!coord || !containerRef.current || mapaRef.current) return;

    const map = L.map(containerRef.current, {
      center: [coord.lat, coord.lng],
      zoom: 14,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Guimarães Construtora',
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

    const popup = document.createElement("div");
    const tituloPopup = document.createElement("strong");
    tituloPopup.textContent = titulo;
    const localPopup = document.createElement("p");
    localPopup.textContent = `${bairro}, ${cidade}-${uf}`;
    const aviso = document.createElement("p");
    aviso.textContent = "Referência aproximada do bairro; não indica a posição exata do imóvel.";
    popup.append(tituloPopup, localPopup, aviso);
    L.marker([coord.lat, coord.lng], { icon: icone }).bindPopup(popup).addTo(map).openPopup();

    mapaRef.current = map;

    return () => {
      map.remove();
      mapaRef.current = null;
    };
  }, [coord, bairro, cidade, uf, titulo]);

  if (!coord) return <p>Localização no mapa ainda não verificada. Consulte a equipe sobre o endereço.</p>;

  return (
    <section className="detalhe-secao" style={{ marginTop: "24px" }}>
      <h2 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px" }}>
        Localização em {bairro}, {cidade}
      </h2>
      <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 12px 0" }}>
        Mapa com base OpenStreetMap e coordenada de referência do bairro. A posição exata do imóvel não foi confirmada
        neste mapa.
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
