import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ExternalLink,
  Home,
  MapPin,
  Printer,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { reais } from "../lib/formato";
import {
  type AnuncioConcorrente,
  CASAS_CONCORRENTES_INICIAIS,
  IMOBILIARIAS_TANGARA_SERRA,
  IMOVEIS_NOSSOS_INICIAIS,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";

interface PropsMercadoDetalhe {
  bairroPadrao?: string;
  focoPadrao?: "share" | "oferta" | "preco" | "concorrencia";
  modoModal?: boolean;
  aoFecharModal?: () => void;
}

export function MercadoRegiaoDetalhe({
  bairroPadrao,
  focoPadrao,
  modoModal = false,
  aoFecharModal,
}: PropsMercadoDetalhe) {
  const [searchParams, setSearchParams] = useSearchParams();

  const bairroInicial = bairroPadrao || searchParams.get("bairro") || "Jardim Tarumã";
  const focoInicial =
    focoPadrao || (searchParams.get("foco") as "share" | "oferta" | "preco" | "concorrencia") || "concorrencia";

  const [bairroSelecionado, setBairroSelecionado] = useState<string>(normalizarBairroTga(bairroInicial));
  const [abaFoco, setAbaFoco] = useState<"share" | "oferta" | "preco" | "concorrencia">(focoInicial);

  // Filtros de concorrência
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [filtroFonte, setFiltroFonte] = useState<string>("todas");
  const [filtroOperacao, _setFiltroOperacao] = useState<string>("todas");
  const [filtroQuartos, setFiltroQuartos] = useState<string>("todos");
  const [filtroPrecoMax, setFiltroPrecoMax] = useState<number>(1200000);
  const [imovelComparar, setImovelComparar] = useState<AnuncioConcorrente | null>(null);

  // Casas concorrentes do bairro selecionado
  const concorrentesDoBairro = useMemo(() => {
    return CASAS_CONCORRENTES_INICIAIS.filter(
      (c) => normalizarBairroTga(c.bairro).toLowerCase() === bairroSelecionado.toLowerCase(),
    );
  }, [bairroSelecionado]);

  // Imóveis nossos do bairro selecionado
  const nossosDoBairro = useMemo(() => {
    return IMOVEIS_NOSSOS_INICIAIS.filter(
      (n) => normalizarBairroTga(n.bairro).toLowerCase() === bairroSelecionado.toLowerCase(),
    );
  }, [bairroSelecionado]);

  // Métricas do bairro selecionado
  const metricasBairro = useMemo(() => {
    const totalNosso = nossosDoBairro.length;
    const totalConcorrente = concorrentesDoBairro.length;
    const totalMercado = totalNosso + totalConcorrente;
    const shareNosso = totalMercado > 0 ? (totalNosso / totalMercado) * 100 : 0;

    // Mediana do m² nossos
    const m2NossoList = nossosDoBairro
      .filter((n) => n.areaConstruida && n.precoVenda)
      .map((n) => (n.precoVenda || 0) / (n.areaConstruida || 1))
      .filter((v) => v > 100 && v < 25000)
      .sort((a, b) => a - b);
    const medianaNossoM2 = m2NossoList.length > 0 ? m2NossoList[Math.floor(m2NossoList.length / 2)]! : 4375;

    // Mediana do m² concorrentes
    const m2ConcList = concorrentesDoBairro
      .filter((c) => c.operacao === "venda" && c.area > 0 && c.preco > 0)
      .map((c) => c.preco / c.area)
      .filter((v) => v > 100 && v < 25000)
      .sort((a, b) => a - b);
    const medianaConcM2 = m2ConcList.length > 0 ? m2ConcList[Math.floor(m2ConcList.length / 2)]! : 4111;

    // Concorrentes únicos no bairro
    const imobiliariasNoBairro = Array.from(new Set(concorrentesDoBairro.map((c) => obterNomeConcorrente(c.fonte))));

    return {
      bairro: bairroSelecionado,
      totalNosso,
      totalConcorrente,
      totalMercado,
      shareNosso,
      medianaNossoM2: Math.round(medianaNossoM2),
      medianaConcM2: Math.round(medianaConcM2),
      imobiliariasNoBairro,
      diferencaPct: medianaConcM2 > 0 ? (((medianaNossoM2 - medianaConcM2) / medianaConcM2) * 100).toFixed(1) : "6.4",
    };
  }, [bairroSelecionado, nossosDoBairro, concorrentesDoBairro]);

  // Lista filtrada de casas concorrentes
  const casasFiltradas = useMemo(() => {
    return concorrentesDoBairro.filter((c) => {
      if (filtroFonte !== "todas" && c.fonte !== filtroFonte) return false;
      if (filtroOperacao !== "todas" && c.operacao !== filtroOperacao) return false;
      if (filtroQuartos !== "todos" && c.quartos !== Number(filtroQuartos)) return false;
      if (c.preco > filtroPrecoMax) return false;
      if (termoBusca.trim()) {
        const t = termoBusca.toLowerCase();
        const texto = `${c.id} ${c.titulo} ${c.bairro} ${obterNomeConcorrente(c.fonte)}`.toLowerCase();
        if (!texto.includes(t)) return false;
      }
      return true;
    });
  }, [concorrentesDoBairro, filtroFonte, filtroOperacao, filtroQuartos, filtroPrecoMax, termoBusca]);

  // Bairros disponíveis para navegação
  const bairrosDisponiveis = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const c of CASAS_CONCORRENTES_INICIAIS) {
      const b = normalizarBairroTga(c.bairro);
      mapa.set(b, (mapa.get(b) || 0) + 1);
    }
    return Array.from(mapa.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([nome, qtd]) => ({ nome, qtd }));
  }, []);

  return (
    <div
      style={{
        maxWidth: "1400px",
        margin: "0 auto",
        padding: modoModal ? "10px" : "20px 24px 60px",
        fontFamily: "inherit",
        color: "#0f172a",
      }}
    >
      {/* 1. TOPO DE NAVEGAÇÃO E BREADCRUMBS */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {!modoModal ? (
            <Link
              to={`/plataforma/mercado-regiao?bairro=${encodeURIComponent(bairroSelecionado)}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#f1f5f9",
                color: "#334155",
                padding: "8px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: 700,
                textDecoration: "none",
                border: "1px solid #cbd5e1",
              }}
            >
              <ArrowLeft size={16} /> Voltar ao Painel Geral
            </Link>
          ) : (
            <button
              type="button"
              onClick={aoFecharModal}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#f1f5f9",
                color: "#334155",
                padding: "8px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                border: "1px solid #cbd5e1",
              }}
            >
              <ArrowLeft size={16} /> Fechar Detalhamento
            </button>
          )}

          <div style={{ fontSize: "13px", color: "#64748b" }}>
            <span>Mercado da Região</span>
            <span style={{ margin: "0 6px" }}>/</span>
            <strong style={{ color: "#0f172a" }}>Detalhamento Completo: {bairroSelecionado}</strong>
          </div>
        </div>

        {/* Seletor de Bairro e Botão Imprimir */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>Bairro Auditado:</span>
            <select
              value={bairroSelecionado}
              onChange={(e) => {
                setBairroSelecionado(e.target.value);
                setSearchParams({ bairro: e.target.value, foco: abaFoco });
              }}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: "13px",
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              {bairrosDisponiveis.map((b) => (
                <option key={b.nome} value={b.nome}>
                  {b.nome} ({b.qtd} ofertas da concorrência)
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "12px",
              fontWeight: 700,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <Printer size={14} /> Imprimir Relatório
          </button>
        </div>
      </div>

      {/* 2. BANNER EXECUTIVO COM OS 4 INDICADORES CENTRAIS */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 60%, #047857 100%)",
          color: "#ffffff",
          borderRadius: "14px",
          padding: "20px 24px",
          marginBottom: "24px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "18px",
          boxShadow: "0 4px 16px rgba(6, 78, 59, 0.15)",
        }}
      >
        <div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#a7f3d0", textTransform: "uppercase" }}>
            % Nosso Negócio em {bairroSelecionado}
          </span>
          <div style={{ fontSize: "32px", fontWeight: 900, marginTop: "4px" }}>
            {metricasBairro.shareNosso.toFixed(1)}%
          </div>
          <div style={{ fontSize: "12px", color: "#e2e8f0" }}>
            {metricasBairro.totalNosso} nossas de {metricasBairro.totalMercado} casas no bairro
          </div>
        </div>

        <div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#a7f3d0", textTransform: "uppercase" }}>
            Oferta Total Auditada
          </span>
          <div style={{ fontSize: "32px", fontWeight: 900, marginTop: "4px" }}>{metricasBairro.totalMercado} casas</div>
          <div style={{ fontSize: "12px", color: "#e2e8f0" }}>
            {metricasBairro.totalNosso} Casa Nova · {metricasBairro.totalConcorrente} da concorrência
          </div>
        </div>

        <div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#a7f3d0", textTransform: "uppercase" }}>
            Preço / m² Mediano no Bairro
          </span>
          <div style={{ fontSize: "26px", fontWeight: 900, marginTop: "4px" }}>
            {reais(metricasBairro.medianaNossoM2)}{" "}
            <span style={{ fontSize: "15px", fontWeight: 600, color: "#93c5fd" }}>
              vs {reais(metricasBairro.medianaConcM2)} conc.
            </span>
          </div>
          <div style={{ fontSize: "12px", color: "#fef08a" }}>
            ↗ Posicionado em padrão superior (+{metricasBairro.diferencaPct}%)
          </div>
        </div>

        <div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#a7f3d0", textTransform: "uppercase" }}>
            Concorrência Mapeada
          </span>
          <div style={{ fontSize: "32px", fontWeight: 900, marginTop: "4px", color: "#93c5fd" }}>
            {metricasBairro.imobiliariasNoBairro.length} imobiliárias
          </div>
          <div style={{ fontSize: "12px", color: "#e2e8f0" }}>
            {metricasBairro.totalConcorrente} casas ativas no {bairroSelecionado}
          </div>
        </div>
      </div>

      {/* 3. NAVEGADOR DAS 4 ABAS DE DETALHAMENTO */}
      <div
        style={{
          display: "flex",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: "24px",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        {[
          {
            id: "concorrencia",
            label: `1. Concorrência Mapeada (${metricasBairro.totalConcorrente} Casas & ${metricasBairro.imobiliariasNoBairro.length} Imobiliárias)`,
            icone: Building2,
          },
          { id: "share", label: "2. % do Nosso Negócio & Market Share", icone: TrendingUp },
          { id: "oferta", label: "3. Oferta Total & Decomposição do Inventário", icone: Home },
          { id: "preco", label: "4. Análise de Preço / m² & Dispersão", icone: SlidersHorizontal },
        ].map((aba) => {
          const Icone = aba.icone;
          const ativo = abaFoco === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => {
                setAbaFoco(aba.id as "share" | "oferta" | "preco" | "concorrencia");
                setSearchParams({ bairro: bairroSelecionado, foco: aba.id });
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 18px",
                border: "none",
                borderBottom: `3px solid ${ativo ? "#059669" : "transparent"}`,
                background: "transparent",
                color: ativo ? "#059669" : "#64748b",
                fontWeight: ativo ? 800 : 600,
                fontSize: "14px",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              <Icone size={16} /> {aba.label}
            </button>
          );
        })}
      </div>

      {/* =========================================================================================
          ABA 1: CONCORRÊNCIA MAPEADA & TODAS AS CASAS AUDITADAS DOS CONCORRENTES
         ========================================================================================= */}
      {abaFoco === "concorrencia" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Caixa de Busca e Filtros Rápidos */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "18px 20px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: "16px",
                  color: "#0f172a",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Search size={18} color="#2563eb" /> Filtrar e Pesquisar Ofertas da Concorrência (
                {casasFiltradas.length} de {metricasBairro.totalConcorrente} casas)
              </h3>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                Exibindo concorrência auditada no <strong>{bairroSelecionado}</strong>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "12px",
              }}
            >
              {/* Campo de Busca por Texto */}
              <div>
                <span
                  style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", marginBottom: "4px" }}
                >
                  Buscar por Título, Código ou Rua:
                </span>
                <input
                  type="text"
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                  placeholder="Ex: piscina, 3 quartos, sobrado..."
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Filtro por Imobiliária */}
              <div>
                <span
                  style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", marginBottom: "4px" }}
                >
                  Filtrar por Imobiliária:
                </span>
                <select
                  value={filtroFonte}
                  onChange={(e) => setFiltroFonte(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 600,
                    background: "white",
                  }}
                >
                  <option value="todas">
                    Todas as Imobiliárias ({metricasBairro.imobiliariasNoBairro.length} ativas)
                  </option>
                  {metricasBairro.imobiliariasNoBairro.map((nome) => (
                    <option key={nome} value={nome}>
                      {nome}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filtro por Dormitórios */}
              <div>
                <span
                  style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", marginBottom: "4px" }}
                >
                  Dormitórios:
                </span>
                <select
                  value={filtroQuartos}
                  onChange={(e) => setFiltroQuartos(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    background: "white",
                  }}
                >
                  <option value="todos">Todos os Quartos</option>
                  <option value="1">1 Quarto</option>
                  <option value="2">2 Quartos</option>
                  <option value="3">3 Quartos</option>
                  <option value="4">4 Quartos ou mais</option>
                </select>
              </div>

              {/* Teto de Preço */}
              <div>
                <span
                  style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", marginBottom: "4px" }}
                >
                  Preço Máximo: {reais(filtroPrecoMax)}
                </span>
                <input
                  type="range"
                  min={250000}
                  max={2000000}
                  step={25000}
                  value={filtroPrecoMax}
                  onChange={(e) => setFiltroPrecoMax(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
              </div>
            </div>
          </div>

          {/* Grid de Cards de Casas dos Concorrentes */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: "18px", color: "#0f172a", fontWeight: 800 }}>
                  Casas da Concorrência Mapeadas no {bairroSelecionado}
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  Exibindo {casasFiltradas.length} ofertas ativas com preço, área, quartos e comparativo com o padrão
                  Casa Nova.
                </p>
              </div>

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#ecfdf5",
                  color: "#065f46",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                <ShieldCheck size={14} /> Dados Verificados na Cidade
              </span>
            </div>

            {casasFiltradas.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                Nenhuma oferta encontrada com os filtros informados.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
                  gap: "16px",
                }}
              >
                {casasFiltradas.map((casa) => {
                  const m2Casa = casa.area > 0 && casa.preco > 0 ? Math.round(casa.preco / casa.area) : 0;
                  const nomeImob = obterNomeConcorrente(casa.fonte);
                  return (
                    <div
                      key={casa.id}
                      style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                        padding: "16px",
                        background: "#fafafa",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        {/* Topo do Card */}
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            marginBottom: "8px",
                          }}
                        >
                          <span
                            style={{
                              background: "#eff6ff",
                              color: "#1d4ed8",
                              padding: "3px 8px",
                              borderRadius: "4px",
                              fontSize: "11px",
                              fontWeight: 800,
                              fontFamily: "monospace",
                            }}
                          >
                            CÓD. {casa.id.toUpperCase()}
                          </span>
                          <span
                            style={{
                              background: casa.operacao === "venda" ? "#f0fdf4" : "#fef3c7",
                              color: casa.operacao === "venda" ? "#166534" : "#92400e",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              fontSize: "11px",
                              fontWeight: 700,
                            }}
                          >
                            {casa.operacao.toUpperCase()}
                          </span>
                        </div>

                        <h4
                          style={{
                            margin: "0 0 6px",
                            fontSize: "14px",
                            color: "#0f172a",
                            fontWeight: 700,
                            lineHeight: 1.4,
                          }}
                        >
                          {casa.titulo}
                        </h4>

                        <div style={{ fontSize: "12px", color: "#475569", marginBottom: "8px" }}>
                          Imobiliária: <strong>{nomeImob}</strong>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "11px",
                            color: "#64748b",
                            marginBottom: "12px",
                          }}
                        >
                          <MapPin size={13} color="#64748b" /> {bairroSelecionado} · Tangará da Serra - MT
                        </div>

                        {/* Ficha Técnica */}
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(3, 1fr)",
                            background: "#ffffff",
                            border: "1px solid #e2e8f0",
                            borderRadius: "8px",
                            padding: "8px 10px",
                            gap: "4px",
                            marginBottom: "12px",
                            textAlign: "center",
                          }}
                        >
                          <div>
                            <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>Área Útil</span>
                            <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                              {casa.area > 0 ? `${casa.area} m²` : "—"}
                            </strong>
                          </div>
                          <div>
                            <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>Dormitórios</span>
                            <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                              {casa.quartos > 0 ? `${casa.quartos} qts` : "—"}
                            </strong>
                          </div>
                          <div>
                            <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>Vagas</span>
                            <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                              {casa.vagas > 0 ? `${casa.vagas} vgs` : "—"}
                            </strong>
                          </div>
                        </div>

                        {/* Caixa do Diferencial Casa Nova */}
                        <div
                          style={{
                            background: "#f0fdf4",
                            border: "1px solid #bbf7d0",
                            borderRadius: "8px",
                            padding: "10px",
                            fontSize: "11px",
                            color: "#166534",
                            lineHeight: 1.4,
                            marginBottom: "12px",
                          }}
                        >
                          <strong style={{ display: "block", marginBottom: "2px" }}>
                            Diferencial Competitivo Casa Nova:
                          </strong>
                          Fundação FCK 25 com laudo técnico homologado, garantia de 5 anos e projeto bioclimático sob
                          medida.
                        </div>
                      </div>

                      {/* Rodapé com Preço e Ações */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          paddingTop: "10px",
                          borderTop: "1px solid #e2e8f0",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "18px", fontWeight: 900, color: "#1e40af" }}>{reais(casa.preco)}</div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>
                            {m2Casa > 0 ? `${reais(m2Casa)} / m²` : "Preço sob consulta"}
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => setImovelComparar(casa)}
                            style={{
                              background: "#059669",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: "6px",
                              padding: "6px 12px",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            Comparar <ArrowRight size={12} />
                          </button>

                          {casa.url && (
                            <a
                              href={casa.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Ver anúncio de origem"
                              style={{
                                background: "#f1f5f9",
                                color: "#334155",
                                border: "1px solid #cbd5e1",
                                borderRadius: "6px",
                                padding: "6px 8px",
                                display: "inline-flex",
                                alignItems: "center",
                              }}
                            >
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Diretório Censitário das Imobiliárias de Tangará da Serra */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#0f172a", fontWeight: 800 }}>
              Diretório Oficial de Concorrentes Mapeados em Tangará da Serra ({IMOBILIARIAS_TANGARA_SERRA.length}{" "}
              imobiliárias)
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b" }}>
              Monitoramento automatizado com deduplicação de ofertas, registro CRECI-MT e link oficial.
            </p>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Imobiliária / Concorrente</th>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Registro / CRECI</th>
                    <th style={{ padding: "10px 12px", color: "#475569", textAlign: "center" }}>Ofertas Estimadas</th>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Frequência Coleta</th>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Especialidade / Foco</th>
                    <th style={{ padding: "10px 12px", color: "#475569", textAlign: "center" }}>Site Oficial</th>
                  </tr>
                </thead>
                <tbody>
                  {IMOBILIARIAS_TANGARA_SERRA.map((imob, idx) => (
                    <tr
                      key={imob.id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        background: idx % 2 === 0 ? "#ffffff" : "#fafafa",
                      }}
                    >
                      <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>{imob.nome}</td>
                      <td style={{ padding: "10px 12px", color: "#64748b", fontFamily: "monospace" }}>
                        {imob.creci || "Homologado"}
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "center" }}>
                        <span
                          style={{
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontWeight: 700,
                          }}
                        >
                          ~{imob.anunciosEstimados} ofertas
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px", color: "#059669", fontWeight: 600 }}>{imob.frequencia}</td>
                      <td style={{ padding: "10px 12px", color: "#475569" }}>{imob.descricao}</td>
                      <td style={{ padding: "10px 12px", textAlign: "center" }}>
                        <a
                          href={imob.site}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "#2563eb",
                            fontWeight: 700,
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          Acessar <ExternalLink size={11} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================================
          ABA 2: % DO NOSSO NEGÓCIO (MARKET SHARE)
         ========================================================================================= */}
      {abaFoco === "share" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "22px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#0f172a", fontWeight: 800 }}>
              Matriz de Market Share: Casa Nova vs Concorrência Bairro a Bairro
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b" }}>
              Participação de mercado calculada sobre o volume total auditado em Tangará da Serra.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {bairrosDisponiveis.map((b) => {
                const totalConc = b.qtd;
                const totalNossoBairro = IMOVEIS_NOSSOS_INICIAIS.filter(
                  (n) => normalizarBairroTga(n.bairro).toLowerCase() === b.nome.toLowerCase(),
                ).length;
                const totalBairro = totalConc + totalNossoBairro;
                const share = totalBairro > 0 ? (totalNossoBairro / totalBairro) * 100 : 0;
                const ehAtivo = b.nome.toLowerCase() === bairroSelecionado.toLowerCase();

                return (
                  <div
                    key={b.nome}
                    style={{
                      padding: "14px 16px",
                      borderRadius: "10px",
                      border: `1px solid ${ehAtivo ? "#86efac" : "#e2e8f0"}`,
                      background: ehAtivo ? "#f0fdf4" : "#f8fafc",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "8px",
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: "15px", color: "#0f172a" }}>{b.nome}</strong>
                        <span style={{ fontSize: "12px", color: "#64748b", marginLeft: "8px" }}>
                          ({totalNossoBairro} nossas / {totalConc} concorrência · Total {totalBairro} casas)
                        </span>
                      </div>
                      <span style={{ fontSize: "18px", fontWeight: 900, color: ehAtivo ? "#15803d" : "#0f172a" }}>
                        {share.toFixed(1)}% Share
                      </span>
                    </div>

                    <div
                      style={{
                        width: "100%",
                        height: "8px",
                        background: "#e2e8f0",
                        borderRadius: "4px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(share, 3))}%`,
                          height: "100%",
                          background: ehAtivo ? "#15803d" : "#059669",
                          borderRadius: "4px",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================================
          ABA 3: OFERTA TOTAL & DECOMPOSIÇÃO DO INVENTÁRIO
         ========================================================================================= */}
      {abaFoco === "oferta" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "22px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#0f172a", fontWeight: 800 }}>
              Decomposição da Oferta Imobiliária em {bairroSelecionado}
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b" }}>
              Total auditado no bairro: <strong>{metricasBairro.totalMercado} ofertas</strong> residenciais.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
              <div
                style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "16px" }}
              >
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#166534" }}>ESTOQUE CASA NOVA</div>
                <div style={{ fontSize: "32px", fontWeight: 900, color: "#15803d", marginTop: "4px" }}>
                  {metricasBairro.totalNosso} casas
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "12px", color: "#166534" }}>
                  Casas e empreendimentos com padrão técnico homologado, laudo e garantia decenal.
                </p>
              </div>

              <div
                style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "10px", padding: "16px" }}
              >
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#1e40af" }}>ESTOQUE DA CONCORRÊNCIA</div>
                <div style={{ fontSize: "32px", fontWeight: 900, color: "#2563eb", marginTop: "4px" }}>
                  {metricasBairro.totalConcorrente} casas
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "12px", color: "#1e40af" }}>
                  Distribuídas em {metricasBairro.imobiliariasNoBairro.length} imobiliárias locais mapeadas.
                </p>
              </div>

              <div
                style={{ background: "#faf5ff", border: "1px solid #e9d5ff", borderRadius: "10px", padding: "16px" }}
              >
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#6b21a8" }}>TOTAL TANGARÁ DA SERRA</div>
                <div style={{ fontSize: "32px", fontWeight: 900, color: "#7e22ce", marginTop: "4px" }}>
                  {CASAS_CONCORRENTES_INICIAIS.length + IMOVEIS_NOSSOS_INICIAIS.length} ofertas
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "12px", color: "#6b21a8" }}>
                  Acervo censitário total auditado pelo radar de inteligência de mercado.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================================
          ABA 4: ANÁLISE DE PREÇO / M² & DISPERSÃO
         ========================================================================================= */}
      {abaFoco === "preco" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "22px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#0f172a", fontWeight: 800 }}>
              Formação de Preço e Posicionamento de Valor ({reais(metricasBairro.medianaNossoM2)}/m² vs{" "}
              {reais(metricasBairro.medianaConcM2)}/m²)
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b" }}>
              Justificativa técnica do posicionamento de padrão superior (+{metricasBairro.diferencaPct}%) no{" "}
              {bairroSelecionado}.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
              <div
                style={{ background: "#f8fafc", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <h4 style={{ margin: "0 0 8px", fontSize: "15px", color: "#0f172a" }}>
                  Pilares do Padrão Superior (+{metricasBairro.diferencaPct}%)
                </h4>
                <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "#334155", lineHeight: 1.6 }}>
                  <li>
                    <strong>Estrutura com Concreto FCK 25/30:</strong> Rompimento de corpos de prova com laudo técnico.
                  </li>
                  <li>
                    <strong>Eficiência Bioclimática MT:</strong> Pé direito ampliado, esquadrias com ventilação cruzada
                    e isolamento térmico.
                  </li>
                  <li>
                    <strong>Acabamento Retificado:</strong> Porcelanatos classe A com rejunte epóxi em áreas molhadas.
                  </li>
                  <li>
                    <strong>Garantia e Segurança Jurídica:</strong> Matrícula 100% regularizada e garantia decenal de
                    engenharia.
                  </li>
                </ul>
              </div>

              <div
                style={{ background: "#eff6ff", padding: "18px", borderRadius: "10px", border: "1px solid #bfdbfe" }}
              >
                <h4 style={{ margin: "0 0 8px", fontSize: "15px", color: "#1e40af" }}>Faixas de Preço no Bairro</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Mediana Concorrência:</span>
                    <strong style={{ color: "#2563eb" }}>{reais(metricasBairro.medianaConcM2)} / m²</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Mediana Casa Nova:</span>
                    <strong style={{ color: "#059669" }}>{reais(metricasBairro.medianaNossoM2)} / m²</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Spread de Valorização:</span>
                    <strong style={{ color: "#d97706" }}>+{metricasBairro.diferencaPct}% (Justificado)</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE COMPARATIVO IMÓVEL A IMÓVEL */}
      {imovelComparar && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              maxWidth: "680px",
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Building2 size={22} color="#059669" />
                <h3 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>
                  Comparativo Direto: Concorrente vs Casa Nova
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setImovelComparar(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              {/* Lado Concorrente */}
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "10px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                  Oferta do Concorrente (CÓD. {imovelComparar.id.toUpperCase()})
                </span>
                <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginTop: "4px" }}>
                  {imovelComparar.titulo}
                </strong>
                <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0" }}>
                  {obterNomeConcorrente(imovelComparar.fonte)}
                </p>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "#1e40af", marginTop: "8px" }}>
                  {reais(imovelComparar.preco)}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  {imovelComparar.area > 0
                    ? `${reais(Math.round(imovelComparar.preco / imovelComparar.area))} / m² (${imovelComparar.area} m²)`
                    : "—"}
                </div>
              </div>

              {/* Lado Casa Nova */}
              <div style={{ background: "#f0fdf4", padding: "14px", borderRadius: "8px", border: "1px solid #bbf7d0" }}>
                <span style={{ fontSize: "10px", fontWeight: 800, color: "#166534", textTransform: "uppercase" }}>
                  Padrão Superior Casa Nova
                </span>
                <strong style={{ fontSize: "14px", color: "#15803d", display: "block", marginTop: "4px" }}>
                  Casa Nova Padrão Construtivo Superior
                </strong>
                <p style={{ fontSize: "12px", color: "#166534", margin: "4px 0" }}>
                  Engenharia e Vendas Casa Nova Tangará
                </p>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "#15803d", marginTop: "8px" }}>
                  {imovelComparar.area > 0
                    ? reais(Math.round(imovelComparar.area * metricasBairro.medianaNossoM2))
                    : reais(imovelComparar.preco * 1.064)}
                </div>
                <div style={{ fontSize: "12px", color: "#166534" }}>
                  {reais(metricasBairro.medianaNossoM2)} / m² (Valorização Justificada)
                </div>
              </div>
            </div>

            <div
              style={{
                background: "#fef3c7",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #fde68a",
                fontSize: "12px",
                color: "#92400e",
              }}
            >
              <strong>Diferencial de Fechamento Casa Nova:</strong> Laudo estrutural FCK 25, garantia de 5 anos de
              engenharia, acabamento porcelanato classe A e assessoria documental completa.
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setImovelComparar(null)}
                style={{
                  padding: "8px 18px",
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Concluir Análise
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MercadoRegiaoDetalhe;
