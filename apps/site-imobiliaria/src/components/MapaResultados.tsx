import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { ImovelPublico } from "../lib/api";
import { coordenadaPublica } from "../lib/qualidade-publica";

/** Os pontos representam as coordenadas aproximadas já publicáveis do acervo. */
export default function MapaResultados({ itens }: { itens: ImovelPublico[] }) {
  const raiz = useRef<HTMLElement>(null);
  const [falha, setFalha] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const localizados = itens.filter((i) => coordenadaPublica(i));
  useEffect(() => {
    if (!raiz.current || tentativa < 0 || !itens.some((i) => coordenadaPublica(i))) return;
    let mapa: L.Map | undefined;
    try {
      mapa = L.map(raiz.current, { scrollWheelZoom: false, zoomControl: false });
      L.control.zoom({ zoomInTitle: "Aproximar mapa", zoomOutTitle: "Afastar mapa" }).addTo(mapa);
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Leaflet BSD-2-Clause',
      });
      let erros = 0;
      tiles.on("tileerror", () => {
        if (++erros >= 3) setFalha(true);
      });
      tiles.addTo(mapa);
      const pontos: L.LatLngTuple[] = [];
      for (const i of itens) {
        const p = coordenadaPublica(i);
        if (!p) continue;
        pontos.push(p);
        const link = document.createElement("a");
        link.href = `/imovel/${encodeURIComponent(i.slug)}`;
        link.textContent = `${i.codigo} · ${i.bairro} · localização aproximada`;
        L.circleMarker(p, { radius: 9, color: "#194f43", fillOpacity: 0.7 }).bindPopup(link).addTo(mapa);
      }
      if (pontos.length) mapa.fitBounds(L.latLngBounds(pontos), { padding: [30, 30], maxZoom: 14 });
      else mapa.setView([-14.62, -57.49], 12);
    } catch {
      setFalha(true);
    }
    return () => {
      mapa?.remove();
    };
  }, [itens, tentativa]);
  return (
    <section className="mapa-resultados" aria-label="Mapa dos resultados desta página">
      <h2>Explore a região dos imóveis</h2>
      <p>
        Localizações aproximadas, não endereços exatos. {localizados.length} de {itens.length} anúncios desta página têm
        coordenadas; {itens.length - localizados.length} continuam somente na lista. A paginação também muda os pontos.
      </p>
      <section
        ref={raiz}
        hidden={!localizados.length}
        className="mapa-resultados-canvas"
        aria-label="Mapa aproximado; todos os imóveis também estão na lista abaixo"
      />
      {falha && (
        <div role="status">
          <p>Não foi possível carregar todo o mapa. Os anúncios e filtros continuam disponíveis na lista abaixo.</p>
          <button
            type="button"
            className="botao botao-contorno"
            onClick={() => {
              setFalha(false);
              setTentativa((n) => n + 1);
            }}
          >
            Tentar carregar mapa novamente
          </button>
        </div>
      )}
      {!localizados.length && (
        <p role="status">Sem coordenadas nesta página. Não criamos pontos a partir do nome do bairro.</p>
      )}
      <a href="#lista-resultados" className="link-forte">
        Ir para a lista de imóveis
      </a>
    </section>
  );
}
