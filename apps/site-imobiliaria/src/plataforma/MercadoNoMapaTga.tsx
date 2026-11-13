import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { type ImovelAdmin, lerTokenPainel } from "../lib/api";
import {
  BAIRROS_TANGARA_DA_SERRA,
  CENTRO_TANGARA,
  calcularDistanciaKm,
  obterCoordenadaBairro,
} from "../lib/geografia-tga";
import {
  type AnuncioConcorrente,
  CASAS_CONCORRENTES_INICIAIS,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";

declare global {
  interface Window {
    __selecionarBairroMercado?: (bairro: string) => void;
  }
}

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

  // Expõe callback global para cliques dentro do HTML do popup Leaflet
  useEffect(() => {
    window.__selecionarBairroMercado = (nomeBairro: string) => {
      const dec = decodeURIComponent(nomeBairro);
      setBairroCentro(dec);
      aoSelecionarBairro?.(dec);
    };
    return () => {
      delete window.__selecionarBairroMercado;
    };
  }, [aoSelecionarBairro]);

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

  // Estatísticas ricas por bairro para detalhamento no popup
  const obterEstatisticasBairro = useMemo(() => {
    return (nomeBairro: string) => {
      const chave = normalizarBairroTga(nomeBairro).toLowerCase();
      const concBairro = concorrentes.filter((c) => normalizarBairroTga(c.bairro).toLowerCase() === chave);
      const nossosBairro = imoveis.filter((i) => normalizarBairroTga(i.bairro).toLowerCase() === chave);

      // Venda vs Locacao
      const vendas = concBairro.filter((c) => c.operacao === "venda" && c.preco > 0);
      const locacoes = concBairro.filter((c) => (c.operacao === "locacao" || c.operacao === "aluguel") && c.preco > 0);

      // Precos de venda
      const precosVenda = vendas.map((v) => v.preco).sort((a, b) => a - b);
      const precoMedioVenda = precosVenda.length > 0 ? precosVenda.reduce((s, p) => s + p, 0) / precosVenda.length : 0;
      const precoMin = precosVenda.length > 0 ? precosVenda[0]! : 0;
      const precoMax = precosVenda.length > 0 ? precosVenda[precosVenda.length - 1]! : 0;

      // Valor m2
      const m2List = vendas
        .filter((v) => v.area > 20)
        .map((v) => v.preco / v.area)
        .filter((v) => v > 100 && v < 25000);
      const precoMedioM2 = m2List.length > 0 ? m2List.reduce((s, p) => s + p, 0) / m2List.length : 0;

      // Principais concorrentes
      const contagemPorFonte = new Map<string, number>();
      for (const c of concBairro) {
        const nome = obterNomeConcorrente(c.fonte);
        contagemPorFonte.set(nome, (contagemPorFonte.get(nome) || 0) + 1);
      }
      const topConcorrentes = Array.from(contagemPorFonte.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([nome, qtd]) => `${nome} (${qtd})`)
        .join(" · ");

      return {
        totalNosso: nossosBairro.length,
        totalConcorrente: concBairro.length,
        totalMercado: nossosBairro.length + concBairro.length,
        vendasCount: vendas.length,
        locacoesCount: locacoes.length,
        precoMedioVenda,
        precoMin,
        precoMax,
        precoMedioM2,
        topConcorrentes,
      };
    };
  }, [imoveis, concorrentes]);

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

    const statsCentro = obterEstatisticasBairro(coordOrigem.nome);

    L.marker([coordOrigem.lat, coordOrigem.lng], { icon: iconeCentro })
      .bindPopup(
        `<div style="font-family:sans-serif; min-width:270px; max-width:320px; padding:4px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <strong style="color:#0f172a; font-size:14px;">📍 Centro: ${coordOrigem.nome}</strong>
            <span style="font-size:11px; background:#ecfdf5; color:#059669; font-weight:800; padding:2px 7px; border-radius:6px; border:1px solid #bbf7d0;">
              ${totaisRaio.shareRaio.toFixed(1)}% no raio
            </span>
          </div>
          <span style="font-size:11px; color:#64748b; font-weight:600;">Raio de análise ativa: <strong>${raioKm} km</strong></span>

          <div style="margin-top:8px; font-size:11px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px; line-height:1.6;">
            <div style="display:flex; justify-content:space-between;">
              <span>Casa Nova (Nossos):</span>
              <strong style="color:#059669;">${totaisRaio.nosso} imóveis</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span>Concorrentes no raio:</span>
              <strong style="color:#2563eb;">${totaisRaio.concorrente} ofertas</strong>
            </div>
            ${
              statsCentro.precoMedioVenda > 0
                ? `<div style="display:flex; justify-content:space-between; border-top:1px dashed #e2e8f0; margin-top:4px; padding-top:4px;">
              <span>Preço Médio Venda:</span>
              <strong style="color:#0f172a;">R$ ${(statsCentro.precoMedioVenda / 1000).toFixed(0)} mil</strong>
            </div>`
                : ""
            }
            <div style="font-size:10px; color:#64748b; margin-top:2px;">
              Abrange ${bairrosNoRaio.length} bairros em Tangará da Serra
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px; margin-top:10px;">
            <a href="/plataforma/mercado-regiao/detalhe?bairro=${encodeURIComponent(coordOrigem.nome)}&foco=share${lerTokenPainel() ? `&token=${encodeURIComponent(lerTokenPainel()!)}` : ""}" 
               target="_blank" 
               rel="noopener noreferrer" 
               style="background:#0284c7; color:#ffffff; font-weight:700; font-size:11px; padding:7px 10px; border-radius:6px; text-decoration:none; text-align:center; display:flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 1px 4px rgba(2,132,199,0.3);">
              <span>Abrir Análise Detalhada em Nova Página</span>
              <span style="font-size:13px;">↗</span>
            </a>
            <a href="/plataforma/imoveis/novo?bairro=${encodeURIComponent(coordOrigem.nome)}" 
               target="_blank" 
               rel="noopener noreferrer" 
               style="background:linear-gradient(135deg, #059669 0%, #047857 100%); color:#ffffff; font-weight:700; font-size:11px; padding:6px 10px; border-radius:6px; text-decoration:none; text-align:center; display:flex; align-items:center; justify-content:center; gap:6px;">
              <span>+ Nova Captação neste Bairro</span>
            </a>
          </div>
        </div>`,
      )
      .addTo(camadaMarcadores.current);

    // Marcadores dos bairros no raio com contagem e percentual
    for (const b of bairrosNoRaio) {
      if (b.nome === coordOrigem.nome) continue;

      const corBadge = b.percentualNosso >= 25 ? "#059669" : b.percentualNosso >= 10 ? "#d97706" : "#2563eb";
      const stats = obterEstatisticasBairro(b.nome);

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
          `<div style="font-family:sans-serif; min-width:270px; max-width:320px; padding:4px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <strong style="font-size:14px; color:#0f172a;">${b.nome}</strong>
              <span style="font-size:11px; background:${corBadge}18; color:${corBadge}; font-weight:800; padding:2px 7px; border-radius:6px; border:1px solid ${corBadge}40;">
                ${b.percentualNosso.toFixed(1)}% share
              </span>
            </div>
            <div style="font-size:11px; color:#64748b; margin-bottom:8px;">
              📍 Distância: <strong>${b.distanciaKm} km</strong> do centro (${coordOrigem.nome})
            </div>

            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px; font-size:11px; line-height:1.6; margin-bottom:8px;">
              <div style="display:flex; justify-content:space-between;">
                <span>Casa Nova (Nossos):</span>
                <strong style="color:#059669;">${b.totalNosso} imóveis</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>Concorrentes mapeados:</span>
                <strong style="color:#2563eb;">${b.totalConcorrente} ofertas</strong>
              </div>
              ${
                stats.precoMedioVenda > 0
                  ? `<div style="display:flex; justify-content:space-between; border-top:1px dashed #e2e8f0; margin-top:4px; padding-top:4px;">
                <span>Preço Médio Venda:</span>
                <strong style="color:#0f172a;">R$ ${(stats.precoMedioVenda / 1000).toFixed(0)} mil</strong>
              </div>
              <div style="display:flex; justify-content:space-between; font-size:10px; color:#64748b;">
                <span>Faixa anunciada:</span>
                <span>R$ ${(stats.precoMin / 1000).toFixed(0)}k a ${(stats.precoMax / 1000).toFixed(0)}k</span>
              </div>`
                  : ""
              }
              ${
                stats.precoMedioM2 > 0
                  ? `<div style="display:flex; justify-content:space-between;">
                <span>Valor médio do m²:</span>
                <strong style="color:#0f172a;">R$ ${stats.precoMedioM2.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}/m²</strong>
              </div>`
                  : ""
              }
              ${
                stats.topConcorrentes
                  ? `<div style="font-size:10px; color:#64748b; border-top:1px dashed #e2e8f0; margin-top:4px; padding-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                Imobiliárias: <strong>${stats.topConcorrentes}</strong>
              </div>`
                  : ""
              }
            </div>

            <div style="display:flex; flex-direction:column; gap:6px;">
              <a href="/plataforma/mercado-regiao/detalhe?bairro=${encodeURIComponent(b.nome)}&foco=share${lerTokenPainel() ? `&token=${encodeURIComponent(lerTokenPainel()!)}` : ""}" 
                 target="_blank" 
                 rel="noopener noreferrer" 
                 style="background:#0284c7; color:#ffffff; font-weight:700; font-size:11px; padding:7px 10px; border-radius:6px; text-decoration:none; text-align:center; display:flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 1px 4px rgba(2,132,199,0.3);">
                <span>Abrir Análise Detalhada em Nova Página</span>
                <span style="font-size:13px;">↗</span>
              </a>
              <div style="display:grid; grid-template-columns: 1fr 1fr; gap:6px;">
                <button type="button" 
                        onclick="window.__selecionarBairroMercado && window.__selecionarBairroMercado('${encodeURIComponent(b.nome)}')" 
                        style="background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; font-weight:600; font-size:11px; padding:6px 8px; border-radius:6px; cursor:pointer;">
                  Focar nesta tela ↓
                </button>
                <a href="/plataforma/imoveis/novo?bairro=${encodeURIComponent(b.nome)}" 
                   target="_blank" 
                   rel="noopener noreferrer" 
                   style="background:linear-gradient(135deg, #059669 0%, #047857 100%); color:#ffffff; font-weight:700; font-size:11px; padding:6px 8px; border-radius:6px; text-decoration:none; text-align:center; display:flex; align-items:center; justify-content:center;">
                  + Nova Captação
                </a>
              </div>
            </div>
          </div>`,
        )
        .addTo(camadaMarcadores.current);
    }
  }, [coordOrigem, raioKm, bairrosNoRaio, totaisRaio, obterEstatisticasBairro]);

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
        <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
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

          {/* BOTÃO PRIMÁRIO: NOVA CAPTAÇÃO NO BAIRRO */}
          <div style={{ alignSelf: "flex-end" }}>
            <Link
              to={`/plataforma/imoveis/novo?bairro=${encodeURIComponent(bairroCentro)}`}
              className="botao-captacao-esmeralda"
              style={{
                background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "13px",
                padding: "9px 16px",
                borderRadius: "8px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                textDecoration: "none",
                boxShadow: "0 2px 6px rgba(5, 150, 105, 0.35)",
                border: "1px solid #059669",
              }}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>+ Nova Captação no Bairro</span>
            </Link>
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
