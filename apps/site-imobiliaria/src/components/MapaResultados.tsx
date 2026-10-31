import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { api, type Filtros, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";

type Area = { sul: number; norte: number; oeste: number; leste: number };
export default function MapaResultados({ filtros }: { filtros: Filtros }) {
  const raiz = useRef<HTMLElement>(null),
    mapa = useRef<L.Map | null>(null),
    tilesRef = useRef<L.TileLayer | null>(null),
    ajustado = useRef(false);
  const [area, setArea] = useState<Area | undefined>(),
    [tentativa, setTentativa] = useState(0),
    [falha, setFalha] = useState(false),
    [mover, setMover] = useState(false),
    [zoom, setZoom] = useState(13);
  const { pagina: _pagina, porPagina: _porPagina, ...recorte } = filtros;
  const chave = JSON.stringify(recorte),
    r = useCarregar(
      () => api.imobiliaria.publico.mapaResultados.query({ site: SITE, filtros: recorte, area }),
      [chave, area, tentativa],
    );
  useEffect(() => {
    if (!raiz.current) return;
    const m = L.map(raiz.current, {
      center: [-14.62, -57.49],
      zoom: 13,
      scrollWheelZoom: false,
      dragging: false,
      touchZoom: false,
      zoomControl: false,
    });
    mapa.current = m;
    L.control.zoom({ zoomInTitle: "Aproximar mapa", zoomOutTitle: "Afastar mapa" }).addTo(m);
    let erros = 0;
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="/licencas/leaflet-BSD-2-Clause.txt">Leaflet BSD-2-Clause</a>',
    });
    tiles.on("tileerror", () => {
      if (++erros >= 3) setFalha(true);
    });
    tiles.addTo(m);
    tilesRef.current = tiles;
    const mudou = () => {
      const b = m.getBounds(),
        proxima = { sul: b.getSouth(), norte: b.getNorth(), oeste: b.getWest(), leste: b.getEast() };
      setArea((a) => (JSON.stringify(a) === JSON.stringify(proxima) ? a : proxima));
      setZoom(m.getZoom());
    };
    m.on("moveend", mudou);
    const ro = new ResizeObserver(() => m.invalidateSize({ animate: false }));
    ro.observe(raiz.current);
    return () => {
      ro.disconnect();
      m.remove();
      mapa.current = null;
      tilesRef.current = null;
      ajustado.current = false;
    };
  }, []);
  useEffect(() => {
    const m = mapa.current;
    if (!m || !r.dados) return;
    const grupo = L.layerGroup().addTo(m),
      baldes = new Map<string, typeof r.dados.itens>();
    for (const i of r.dados.itens) {
      const p = m.latLngToContainerPoint([i.latitude, i.longitude]),
        k = `${Math.floor(p.x / (zoom >= 17 ? 24 : 64))}:${Math.floor(p.y / (zoom >= 17 ? 24 : 64))}`;
      baldes.set(k, [...(baldes.get(k) ?? []), i]);
    }
    for (const itens of baldes.values()) {
      const centro: [number, number] = [
        itens.reduce((a, i) => a + i.latitude, 0) / itens.length,
        itens.reduce((a, i) => a + i.longitude, 0) / itens.length,
      ];
      const ponto = L.circleMarker(centro, {
        radius: itens.length > 1 ? 15 : 9,
        color: "#194f43",
        fillOpacity: 0.75,
      }).addTo(grupo);
      const conteudo = document.createElement("div");
      for (const i of itens) {
        const a = document.createElement("a");
        a.href = `/imovel/${encodeURIComponent(i.slug)}`;
        const aluguel = filtros.finalidade === "aluguel" || (!i.precoVenda && !!i.precoAluguel),
          valor = aluguel ? i.precoAluguel : i.precoVenda;
        a.textContent = `${i.codigo} · ${i.bairro} · ${valor ? `${valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}${aluguel ? "/mês" : ""}` : "Consulte o preço"}`;
        a.style.display = "block";
        conteudo.append(a);
      }
      ponto.bindPopup(conteudo, { maxHeight: 240, maxWidth: 320 });
      if (itens.length > 1) {
        const texto = document.createElement("span");
        texto.textContent = `${itens.length} imóveis nesta área · aproxime para separar`;
        ponto.bindTooltip(texto, { permanent: true, direction: "top" });
        ponto.on("dblclick", () => m.setView(centro, Math.min(18, m.getZoom() + 2)));
      }
    }
    if (!ajustado.current && r.dados.itens.length) {
      ajustado.current = true;
      m.fitBounds(L.latLngBounds(r.dados.itens.map((i) => [i.latitude, i.longitude])), {
        padding: [30, 30],
        maxZoom: 14,
        animate: false,
      });
    }
    return () => {
      grupo.remove();
    };
  }, [r.dados, zoom, filtros.finalidade]);
  return (
    <section className="mapa-resultados" aria-label="Mapa de todos os resultados filtrados">
      <h2>Explore a região dos imóveis</h2>
      <p>
        Localizações aproximadas, não endereços exatos. O mapa consulta o conjunto filtrado, independentemente da página
        da lista. Ao mover, consulta a área visível.
      </p>
      {r.dados && (
        <p role="status">
          {r.dados.totalRecorte} imóveis no recorte · {r.dados.totalArea} com coordenadas na área visível ·{" "}
          {r.dados.semCoordenadas} sem coordenadas continuam na lista.{" "}
          {r.dados.limitado ? "Mostramos até 1.000 pontos; aproxime ou filtre para detalhar." : ""}
        </p>
      )}
      <button
        type="button"
        className="botao botao-contorno"
        aria-pressed={mover}
        onClick={() => {
          const m = mapa.current;
          if (!m) return;
          if (!mover) {
            m.dragging.enable();
            m.touchZoom.enable();
          } else {
            m.dragging.disable();
            m.touchZoom.disable();
          }
          setMover(!mover);
        }}
      >
        {mover ? "Liberar rolagem da página" : "Mover mapa com toque"}
      </button>
      <section
        ref={raiz}
        className="mapa-resultados-canvas"
        aria-label="Mapa aproximado; todos os imóveis também estão na lista abaixo"
        aria-busy={r.carregando}
      />
      {(falha || r.erro) && (
        <div role="status">
          <p>Não foi possível carregar todo o mapa. Os anúncios e filtros continuam disponíveis na lista abaixo.</p>
          <button
            type="button"
            className="botao botao-contorno"
            onClick={() => {
              setFalha(false);
              tilesRef.current?.redraw();
              setTentativa((a) => a + 1);
              r.recarregar();
            }}
          >
            Tentar carregar mapa novamente
          </button>
        </div>
      )}
      {!r.dados?.itens.length && !r.carregando && (
        <p role="status">Sem coordenadas disponíveis nesta área. Não criamos pontos a partir do nome do bairro.</p>
      )}
      <a href="#lista-resultados" className="link-forte">
        Ir para a lista de imóveis
      </a>
    </section>
  );
}
