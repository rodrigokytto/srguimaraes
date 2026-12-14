import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { BAIRROS_TANGARA_DA_SERRA, CENTRO_TANGARA } from "../lib/geografia-tga";

interface Props {
  bairros: { nome: string; total: number }[];
}

export function MapaBairrosInicio({ bairros }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapaRef.current) return;

    const map = L.map(containerRef.current, {
      center: CENTRO_TANGARA,
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Guimarães Construtora',
    }).addTo(map);

    const contagem = new Map<string, number>();
    for (const b of bairros) {
      contagem.set(b.nome.toLowerCase().trim(), b.total);
    }

    for (const b of BAIRROS_TANGARA_DA_SERRA) {
      const qtd = contagem.get(b.nome.toLowerCase().trim()) || 0;
      if (qtd === 0 && b.nome !== "Centro") continue;

      const icone = L.divIcon({
        className: "pin-bairro-inicio",
        html: `
          <div style="background:${qtd > 0 ? "#059669" : "#64748b"}; color:#ffffff; border:2px solid #ffffff; border-radius:12px; padding:3px 8px; font-weight:700; font-size:11px; white-space:nowrap; box-shadow:0 2px 6px rgba(0,0,0,0.2); cursor:pointer;">
            ${b.nome} ${qtd > 0 ? `(${qtd})` : ""}
          </div>
        `,
        iconAnchor: [35, 12],
      });

      L.marker([b.lat, b.lng], { icon: icone })
        .bindPopup(
          `<div style="font-family:sans-serif; min-width:140px;">
            <strong style="color:#0f172a; font-size:13px; display:block;">${b.nome}</strong>
            <span style="font-size:12px; color:#059669; font-weight:700;">${qtd} imóveis disponíveis</span>
            <div style="margin-top:6px;">
              <a href="/imoveis?bairros=${encodeURIComponent(b.nome)}" style="display:inline-block; padding:4px 8px; background:#059669; color:#fff; text-decoration:none; border-radius:4px; font-size:11px; font-weight:600;">Ver imóveis →</a>
            </div>
          </div>`,
        )
        .addTo(map);
    }

    mapaRef.current = map;

    return () => {
      map.remove();
      mapaRef.current = null;
    };
  }, [bairros]);

  return (
    <div style={{ marginTop: "16px", marginBottom: "20px" }}>
      <div
        style={{
          borderRadius: "14px",
          overflow: "hidden",
          border: "1px solid #e2e8f0",
          height: "360px",
          width: "100%",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      </div>
      <span style={{ fontSize: "11px", color: "#64748b", marginTop: "6px", display: "block" }}>
        Mapa de Tangará da Serra com coordenadas de referência dos bairros e base OpenStreetMap. Clique nos bairros para
        ver as opções do acervo.
      </span>
    </div>
  );
}
