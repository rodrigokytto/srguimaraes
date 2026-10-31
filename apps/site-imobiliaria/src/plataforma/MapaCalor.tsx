import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { CamadaMapa, DadosMapaSite } from "./mapa-site-tipos";

type Regiao = DadosMapaSite["regioes"][number];
const CENTRO_TGA: L.LatLngExpression = [-14.62, -57.49];

function calor(
  mapa: L.Map,
  pontos: { centro: [number, number]; peso: number }[],
  raio: number,
  canvas: HTMLCanvasElement,
) {
  const tamanho = mapa.getSize(),
    dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = tamanho.x * dpr;
  canvas.height = tamanho.y * dpr;
  canvas.style.width = `${tamanho.x}px`;
  canvas.style.height = `${tamanho.y}px`;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !tamanho.x || !tamanho.y) return;
  const max = Math.max(1, ...pontos.map((p) => p.peso));
  for (const p of pontos) {
    const pt = mapa.latLngToContainerPoint(p.centro),
      x = pt.x * dpr,
      y = pt.y * dpr,
      r = raio * dpr;
    if (x < -r || y < -r || x > canvas.width + r || y > canvas.height + r) continue;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(0,0,0,${Math.max(0.18, Math.sqrt(p.peso / max) * 0.8)})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const imagem = ctx.getImageData(0, 0, canvas.width, canvas.height),
    pixels = imagem.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3]!;
    if (!a) continue;
    const t = Math.min(1, a / 190);
    pixels[i] = Math.round(255 * Math.min(1, Math.max(0, (t - 0.4) * 2.5)));
    pixels[i + 1] = Math.round(220 * (t < 0.65 ? 1 : Math.max(0, (1 - t) / 0.35)));
    pixels[i + 2] = Math.round(235 * Math.max(0, 1 - t * 2));
    pixels[i + 3] = Math.min(205, a + 25);
  }
  ctx.putImageData(imagem, 0, 0);
}

export default function MapaCalor({
  regioes,
  camada,
  raio,
  selecionada,
  selecionar,
  mostrarCalor = true,
  mostrarOferta = true,
  mostrarDemanda = true,
}: {
  mostrarCalor?: boolean;
  mostrarOferta?: boolean;
  mostrarDemanda?: boolean;
  regioes: Regiao[];
  camada: CamadaMapa;
  raio: number;
  selecionada: string;
  selecionar: (chave: string) => void;
}) {
  const alvo = useRef<HTMLElement>(null),
    mapa = useRef<L.Map | null>(null);
  const dados = useRef(regioes);
  dados.current = regioes;
  const [falhaTiles, setFalhaTiles] = useState(false);
  const [limites, setLimites] = useState(false),
    [falhaLimites, setFalhaLimites] = useState(false);
  useEffect(() => {
    if (!alvo.current) return;
    const m = L.map(alvo.current, {
      center: CENTRO_TGA,
      zoom: 13,
      maxZoom: 17,
      scrollWheelZoom: false,
      dragging: false,
      touchZoom: false,
      zoomControl: false,
    });
    mapa.current = m;
    const paneLimites = m.createPane("bairrosReferencia");
    paneLimites.style.zIndex = "300";
    const paneCalor = m.createPane("calorSite");
    paneCalor.style.zIndex = "350";
    paneCalor.style.pointerEvents = "none";
    m.attributionControl.setPrefix(
      '<a href="/licencas/leaflet-BSD-2-Clause.txt" target="_blank" rel="noreferrer">Leaflet · BSD-2-Clause</a>',
    );
    L.control.scale({ imperial: false }).addTo(m);
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    });
    tiles.on("tileerror", () => setFalhaTiles(true));
    tiles.addTo(m);
    const ro = new ResizeObserver(() => m.invalidateSize({ animate: false }));
    ro.observe(alvo.current);
    return () => {
      ro.disconnect();
      m.remove();
      mapa.current = null;
    };
  }, []);
  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    const canvas = document.createElement("canvas");
    canvas.className = "mapa-site-calor leaflet-zoom-hide";
    canvas.setAttribute("aria-hidden", "true");
    m.getPane("calorSite")!.append(canvas);
    const camadaPontos = L.layerGroup().addTo(m);
    const pontos = regioes.filter(
      (r): r is Regiao & { centro: [number, number] } => !!r.centro && (r[camada] ?? 0) > 0,
    );
    for (const r of regioes.filter((r): r is Regiao & { centro: [number, number] } => !!r.centro)) {
      const marcado = r.chave === selecionada;
      const rotulo = document.createElement("span");
      rotulo.textContent = `${r.bairro}: ${r.ofertas} ofertas · ${r.buscas} incidências de busca · ${r.pedidos ?? "indisponível"} pedidos · indicador ${r[camada] ?? "sem dado"}`;
      if (mostrarDemanda && r.buscas > 0) {
        L.circleMarker(r.centro, {
          radius: marcado ? 17 : 14,
          color: "#9a4700",
          weight: 3,
          fillColor: "#ffb35c",
          fillOpacity: 0.35,
        })
          .addTo(camadaPontos)
          .bindTooltip(rotulo.cloneNode(true) as HTMLElement)
          .on("click", () => selecionar(r.chave));
      }
      if (!mostrarOferta || !r.ofertas) continue;
      const circulo = L.circleMarker(r.centro, {
        radius: marcado ? 10 : 6,
        color: marcado ? "#142f27" : "#fff",
        weight: marcado ? 3 : 2,
        fillColor: "#164f40",
        fillOpacity: 0.8,
      }).addTo(camadaPontos);
      circulo.bindTooltip(rotulo);
      circulo.on("click", () => selecionar(r.chave));
    }
    const desenhar = () => {
      L.DomUtil.setPosition(canvas, m.containerPointToLayerPoint(L.point(0, 0)));
      if (mostrarCalor)
        calor(
          m,
          pontos.map((r) => ({ centro: r.centro, peso: r[camada] ?? 0 })),
          raio,
          canvas,
        );
    };
    m.on("moveend zoomend resize", desenhar);
    desenhar();
    return () => {
      m.off("moveend zoomend resize", desenhar);
      camadaPontos.remove();
      canvas.remove();
    };
  }, [regioes, camada, raio, selecionada, selecionar, mostrarCalor, mostrarOferta, mostrarDemanda]);
  useEffect(() => {
    const centro = dados.current.find((r) => r.chave === selecionada)?.centro;
    if (centro) mapa.current?.panTo(centro, { animate: false });
  }, [selecionada]);
  useEffect(() => {
    const m = mapa.current;
    if (!limites || !m) return;
    const controle = new AbortController();
    let camada: L.GeoJSON | null = null;
    setFalhaLimites(false);
    void fetch("/mapas/tga-bairros-ibge-2022.geojson", { signal: controle.signal })
      .then(async (r) => {
        if (!r.ok) throw Error("Base de bairros indisponível");
        return r.json();
      })
      .then((geometria) => {
        if (controle.signal.aborted) return;
        camada = L.geoJSON(geometria, {
          pane: "bairrosReferencia",
          style: { color: "#3a5562", weight: 1.5, fillOpacity: 0.03 },
          onEachFeature: (f, layer) => {
            const nome = typeof f.properties?.bairro === "string" ? f.properties.bairro : "Bairro IBGE";
            const texto = document.createElement("span");
            texto.textContent = `${nome} · referência IBGE/Censo 2022`;
            layer.bindTooltip(texto);
            layer.on("click", () => {
              const regiao = dados.current.find((r) => r.codigoBairroIbge === f.properties?.codigoIbge);
              if (regiao) selecionar(regiao.chave);
            });
          },
        }).addTo(m);
      })
      .catch(() => {
        if (!controle.signal.aborted) setFalhaLimites(true);
      });
    return () => {
      controle.abort();
      camada?.remove();
    };
  }, [limites, selecionar]);
  const [interagir, setInteragir] = useState(false);
  function alternar() {
    const m = mapa.current;
    if (!m) return;
    const proximo = !interagir;
    setInteragir(proximo);
    if (proximo) {
      m.dragging.enable();
      m.touchZoom.enable();
    } else {
      m.dragging.disable();
      m.touchZoom.disable();
    }
  }
  return (
    <>
      <section className="mapa-site-navegar" aria-label="Controles do mapa">
        <button type="button" onClick={() => mapa.current?.zoomIn()} aria-label="Aproximar mapa">
          +
        </button>
        <button type="button" onClick={() => mapa.current?.zoomOut()} aria-label="Afastar mapa">
          −
        </button>
        <button type="button" onClick={() => mapa.current?.setView(CENTRO_TGA, 13, { animate: false })}>
          Tangará da Serra
        </button>
        <button
          type="button"
          onClick={() => {
            const pontos = dados.current.flatMap((r) => (r.centro ? [r.centro] : []));
            if (pontos.length)
              mapa.current?.fitBounds(L.latLngBounds(pontos), { padding: [35, 35], maxZoom: 14, animate: false });
          }}
        >
          Enquadrar dados
        </button>
        <button type="button" aria-pressed={interagir} onClick={alternar}>
          {interagir ? "Liberar rolagem da página" : "Mover mapa com toque"}
        </button>
        <button type="button" aria-pressed={limites} onClick={() => setLimites(!limites)}>
          Limites de bairros · IBGE 2022
        </button>
      </section>
      <section className="mapa-site-mapa" ref={alvo} aria-label="Mapa de calor de Tangará da Serra" />
      {falhaLimites && (
        <p role="status">Não foi possível carregar os limites IBGE. O calor e a lista continuam disponíveis.</p>
      )}
      {falhaTiles && (
        <p role="status">
          A cartografia não carregou por completo. Os dados e detalhes continuam disponíveis na lista de bairros.
        </p>
      )}
    </>
  );
}
