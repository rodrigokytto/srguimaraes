import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building,
  CheckCircle2,
  ExternalLink,
  Filter,
  Home,
  Key,
  Layers,
  MapPin,
  Search,
  Tag,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Foto } from "../components/Foto";
import { api, type ImovelAdmin, SITE } from "../lib/api";
import { precos, reais, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useRaizGestao } from "../painel/gestao/rotas";
import {
  type AnuncioConcorrente,
  CASAS_CONCORRENTES_INICIAIS,
  IMOVEIS_NOSSOS_INICIAIS,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";
import { MercadoNoMapaTga } from "./MercadoNoMapaTga";

type TipoFiltro = "casas" | "todos";
type OperacaoFiltro = "todas" | "venda" | "locacao";

export function MercadoRegiao() {
  const raiz = useRaizGestao();
  const [params, setParams] = useSearchParams();
  const bairroParam = params.get("bairro") || "";
  const abaParam = params.get("aba") as "bairros" | "concorrentes" | "nossos" | "mapa" | null;
  const rotaAtual = typeof window !== "undefined" ? window.location.pathname : "";
  const abaInicial = rotaAtual.includes("concorrentes") ? "concorrentes" : abaParam || "bairros";

  // Abas de navegação
  const [abaAtiva, setAbaAtiva] = useState<"bairros" | "concorrentes" | "nossos" | "mapa">(abaInicial);

  // Filtros de inteligência de mercado
  const [tipoFiltro, setTipoFiltro] = useState<TipoFiltro>("casas");
  const [operacaoFiltro, setOperacaoFiltro] = useState<OperacaoFiltro>("todas");
  const [filtroConcorrente, setFiltroConcorrente] = useState<string>("todas");
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [bairroSelecionado, setBairroSelecionado] = useState<string>(bairroParam || "Jardim Tarumã");

  // 1. Carregar nossos imóveis
  const siteId = !SITE || SITE === "localhost" || SITE.includes("localhost") ? "casanova" : SITE;
  const rNossos = useCarregar(() => api.imobiliaria.admin.imoveis.listar.query({ site: siteId }), [siteId]);
  const imoveisNossos = rNossos.dados && rNossos.dados.length > 0 ? rNossos.dados : IMOVEIS_NOSSOS_INICIAIS;

  // 2. Carregar radar ao vivo de mercado (se disponível) ou usar acervo persistido
  const rMercado = useCarregar(() => api.leiloes.mercado.consultar.query({ site: siteId }), [siteId]);
  const anunciosConcorrentes = useMemo<AnuncioConcorrente[]>(() => {
    const aoVivo = rMercado.dados?.anuncios;
    if (aoVivo && aoVivo.length > 0) {
      return aoVivo
        .filter((a) => a.fonte !== "acervo" && a.cidade === "Tangará da Serra" && a.operacao !== "leilao")
        .map((a) => ({
          id: a.id,
          fonte: a.fonte,
          titulo: a.titulo || "Imóvel em Tangará da Serra",
          url: a.url || "",
          bairro: normalizarBairroTga(a.bairro),
          tipo: a.tipo || "casa",
          operacao: (((a.operacao as string) === "aluguel" ? "locacao" : a.operacao) || "venda") as "venda" | "locacao",
          preco: a.preco || 0,
          area: a.area || 0,
          quartos: a.quartos || 0,
          banheiros: a.banheiros || 0,
          vagas: a.vagas || 0,
          observadoEm: a.observadoEm || "2026-11-12",
        }));
    }
    return CASAS_CONCORRENTES_INICIAIS;
  }, [rMercado.dados]);

  // Filtragem dos Nossos Imóveis de acordo com os filtros de tipo e operação
  const nossosFiltrados = useMemo(() => {
    return imoveisNossos.filter((i) => {
      // Filtro de tipo: casas vs todos
      if (tipoFiltro === "casas" && !["casa", "sobrado", "casa_condominio"].includes(i.tipo)) {
        return false;
      }
      // Filtro de operação: venda vs locacao
      const finalidades = i.finalidades || ["venda"];
      if (operacaoFiltro === "venda" && !finalidades.includes("venda")) return false;
      if (operacaoFiltro === "locacao" && !finalidades.includes("aluguel")) {
        return false;
      }
      return true;
    });
  }, [imoveisNossos, tipoFiltro, operacaoFiltro]);

  // Filtragem dos Anúncios de Concorrentes
  const concorrentesFiltrados = useMemo(() => {
    return anunciosConcorrentes.filter((a) => {
      // Filtro de tipo
      if (tipoFiltro === "casas" && !["casa", "sobrado", "casa_condominio"].includes(a.tipo)) {
        return false;
      }
      // Filtro de operação
      if (operacaoFiltro === "venda" && a.operacao !== "venda") return false;
      if (operacaoFiltro === "locacao" && a.operacao !== "locacao") return false;

      // Filtro de concorrente específico
      if (filtroConcorrente !== "todas" && a.fonte !== filtroConcorrente) {
        return false;
      }

      // Filtro de busca textual
      if (termoBusca) {
        const termo = termoBusca.toLowerCase();
        const texto = `${a.titulo} ${a.bairro} ${obterNomeConcorrente(a.fonte)}`.toLowerCase();
        if (!texto.includes(termo)) return false;
      }

      return true;
    });
  }, [anunciosConcorrentes, tipoFiltro, operacaoFiltro, filtroConcorrente, termoBusca]);

  // Lista única de concorrentes presentes para o dropdown de filtro
  const listaFontesConcorrentes = useMemo(() => {
    const set = new Set<string>();
    for (const a of anunciosConcorrentes) {
      if (a.fonte) set.add(a.fonte);
    }
    return Array.from(set).sort();
  }, [anunciosConcorrentes]);

  // Agrupamento por Bairro unificando Casa Nova + Concorrentes
  const bairrosComparativos = useMemo(() => {
    const mapa = new Map<
      string,
      {
        bairro: string;
        nossos: ImovelAdmin[];
        concorrentes: AnuncioConcorrente[];
      }
    >();

    // Indexar nossos
    for (const i of nossosFiltrados) {
      const b = normalizarBairroTga(i.bairro);
      const reg = mapa.get(b) || { bairro: b, nossos: [], concorrentes: [] };
      reg.nossos.push(i);
      mapa.set(b, reg);
    }

    // Indexar concorrentes
    for (const a of concorrentesFiltrados) {
      const b = normalizarBairroTga(a.bairro);
      const reg = mapa.get(b) || { bairro: b, nossos: [], concorrentes: [] };
      reg.concorrentes.push(a);
      mapa.set(b, reg);
    }

    return Array.from(mapa.values())
      .map((item) => {
        const totalNosso = item.nossos.length;
        const totalConcorrente = item.concorrentes.length;
        const totalMercado = totalNosso + totalConcorrente;
        const percentualNosso = totalMercado > 0 ? (totalNosso / totalMercado) * 100 : 0;

        // Mediana de m² nossos (venda)
        const nossosM2List = item.nossos
          .map((i) => (i.precoVenda || 0) / (i.areaConstruida || i.areaTerreno || 1))
          .filter((v) => v > 0)
          .sort((a, b) => a - b);
        const medianaNossoM2 = nossosM2List.length > 0 ? nossosM2List[Math.floor(nossosM2List.length / 2)]! : 0;

        // Mediana de m² concorrentes (venda)
        const concM2List = item.concorrentes
          .filter((c) => c.operacao === "venda" && c.area > 0 && c.preco > 0)
          .map((c) => c.preco / c.area)
          .filter((v) => v > 100 && v < 25000)
          .sort((a, b) => a - b);
        const medianaConcM2 = concM2List.length > 0 ? concM2List[Math.floor(concM2List.length / 2)]! : 0;

        // Lista de concorrentes com presença neste bairro
        const concorrentesNoBairro = Array.from(new Set(item.concorrentes.map((c) => obterNomeConcorrente(c.fonte))));

        return {
          ...item,
          totalNosso,
          totalConcorrente,
          totalMercado,
          percentualNosso,
          medianaNossoM2: Math.round(medianaNossoM2),
          medianaConcM2: Math.round(medianaConcM2),
          concorrentesNoBairro,
        };
      })
      .sort((a, b) => b.totalMercado - a.totalMercado);
  }, [nossosFiltrados, concorrentesFiltrados]);

  // Bairro ativo selecionado
  useEffect(() => {
    if (bairroParam) {
      setBairroSelecionado(normalizarBairroTga(bairroParam));
    } else if (bairrosComparativos.length > 0 && !bairroSelecionado) {
      setBairroSelecionado(bairrosComparativos[0]!.bairro);
    }
  }, [bairroParam, bairrosComparativos, bairroSelecionado]);

  const dadosBairroAtual = useMemo(() => {
    const item = bairrosComparativos.find(
      (b) => b.bairro.toLowerCase() === normalizarBairroTga(bairroSelecionado).toLowerCase(),
    );
    if (!item) {
      return {
        bairro: bairroSelecionado,
        nossos: [],
        concorrentes: [],
        totalNosso: 0,
        totalConcorrente: 0,
        totalMercado: 0,
        percentualNosso: 0,
        medianaNossoM2: 0,
        medianaConcM2: 0,
        concorrentesNoBairro: [],
      };
    }
    return item;
  }, [bairrosComparativos, bairroSelecionado]);

  // Totais globais no recorte
  const totaisRecorte = useMemo(() => {
    let nossos = 0;
    let concorrentes = 0;
    for (const b of bairrosComparativos) {
      nossos += b.totalNosso;
      concorrentes += b.totalConcorrente;
    }
    const mercado = nossos + concorrentes;
    const shareGlobal = mercado > 0 ? (nossos / mercado) * 100 : 0;
    return { nossos, concorrentes, mercado, shareGlobal };
  }, [bairrosComparativos]);

  const maximoAbsoluto = useMemo(() => {
    let max = 10;
    for (const b of bairrosComparativos) {
      if (b.totalMercado > max) max = b.totalMercado;
    }
    return max;
  }, [bairrosComparativos]);

  // Filtrar casas dos concorrentes pelo bairro selecionado caso o usuário queira ver só o bairro ou todas
  const [apenasBairroSelecionado, setApenasBairroSelecionado] = useState(false);
  const casasConcorrentesExibicao = useMemo(() => {
    if (apenasBairroSelecionado && bairroSelecionado) {
      return concorrentesFiltrados.filter(
        (c) => normalizarBairroTga(c.bairro).toLowerCase() === bairroSelecionado.toLowerCase(),
      );
    }
    return concorrentesFiltrados;
  }, [concorrentesFiltrados, apenasBairroSelecionado, bairroSelecionado]);

  return (
    <div className="painel-pagina" style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "50px" }}>
      {/* 1. TOPO EXECUTIVO */}
      <div
        className="secao-topo"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 800, color: "#0f172a" }}>
              Mercado & Concorrência Regional
            </h1>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: "12px",
                background: "#dbeafe",
                color: "#1e40af",
              }}
            >
              Tangará da Serra · MT
            </span>
          </div>
          <p style={{ margin: 0, fontSize: "14px", color: "#64748b" }}>
            Cruzamento do acervo da <strong>Casa Nova</strong> com{" "}
            <strong>{anunciosConcorrentes.length.toLocaleString("pt-BR")} anúncios de concorrentes</strong> monitorados
            em tempo real na cidade.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <Link to="/plataforma/mercado" className="botao botao-contorno" style={{ fontSize: "13px" }}>
            <BarChart3 size={15} style={{ marginRight: 6 }} /> Radar Diário
          </Link>
          <Link to="/plataforma/grafo?no=bairro:centro" className="botao botao-contorno" style={{ fontSize: "13px" }}>
            <Layers size={15} style={{ marginRight: 6 }} /> Grafo Interativo
          </Link>
          <Link to={`${raiz}/imoveis/novo`} className="botao" style={{ fontSize: "13px" }}>
            + Nova Captação
          </Link>
        </div>
      </div>

      {/* 2. BARRA DE FILTROS PRINCIPAIS: CASAS, COMPRA OU LOCAÇÃO, CONCORRENTES */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "14px",
          padding: "16px 20px",
          marginBottom: "20px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Filter size={16} color="#059669" />
          <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", textTransform: "uppercase" }}>
            Filtros Estratégicos de Mercado
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
          {/* Filtro Tipologia (Casas vs Todos) */}
          <div style={{ display: "flex", borderRadius: "8px", overflow: "hidden", border: "1px solid #cbd5e1" }}>
            <button
              type="button"
              onClick={() => setTipoFiltro("casas")}
              style={{
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                background: tipoFiltro === "casas" ? "#059669" : "#f8fafc",
                color: tipoFiltro === "casas" ? "#ffffff" : "#475569",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Home size={14} /> Apenas Casas (Filtro Ativo)
            </button>
            <button
              type="button"
              onClick={() => setTipoFiltro("todos")}
              style={{
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                background: tipoFiltro === "todos" ? "#059669" : "#f8fafc",
                color: tipoFiltro === "todos" ? "#ffffff" : "#475569",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Building size={14} /> Todos os Imóveis
            </button>
          </div>

          {/* Filtro Operação (Compra/Venda vs Locação/Aluguel) */}
          <div style={{ display: "flex", borderRadius: "8px", overflow: "hidden", border: "1px solid #cbd5e1" }}>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("todas")}
              style={{
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                background: operacaoFiltro === "todas" ? "#1e293b" : "#f8fafc",
                color: operacaoFiltro === "todas" ? "#ffffff" : "#475569",
              }}
            >
              Todas Operações
            </button>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("venda")}
              style={{
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                background: operacaoFiltro === "venda" ? "#2563eb" : "#f8fafc",
                color: operacaoFiltro === "venda" ? "#ffffff" : "#475569",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Tag size={14} /> Compra / Venda
            </button>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("locacao")}
              style={{
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                background: operacaoFiltro === "locacao" ? "#d97706" : "#f8fafc",
                color: operacaoFiltro === "locacao" ? "#ffffff" : "#475569",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Key size={14} /> Locação / Aluguel
            </button>
          </div>

          {/* Filtro de Concorrente Específico */}
          <select
            value={filtroConcorrente}
            onChange={(e) => setFiltroConcorrente(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              fontWeight: 600,
              color: "#334155",
              background: "#f8fafc",
              cursor: "pointer",
            }}
          >
            <option value="todas">Todos os Concorrentes ({listaFontesConcorrentes.length} imobiliárias)</option>
            {listaFontesConcorrentes.map((f) => (
              <option key={f} value={f}>
                {obterNomeConcorrente(f)}
              </option>
            ))}
          </select>

          {/* Campo de Busca Rápida */}
          <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
            <Search
              size={15}
              color="#94a3b8"
              style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Buscar por bairro, rua ou imobiliária..."
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 32px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                outline: "none",
              }}
            />
          </div>
        </div>
      </div>

      {/* 3. 4 CARDS DE INDICADORES DE IMPACTO: % DO NOSSO NEGÓCIO (MARKET SHARE) & CONCORRÊNCIA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        {/* CARD 1: % DO NOSSO NEGÓCIO (MARKET SHARE) */}
        <div
          style={{
            background: "linear-gradient(135deg, #064e3b 0%, #047857 100%)",
            color: "#ffffff",
            borderRadius: "14px",
            padding: "18px 20px",
            boxShadow: "0 4px 12px rgba(6, 78, 59, 0.2)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "12px",
              opacity: 0.9,
              fontWeight: 600,
            }}
          >
            <span>% DO NOSSO NEGÓCIO</span>
            <TrendingUp size={16} />
          </div>
          <div style={{ fontSize: "32px", fontWeight: 900, margin: "6px 0 2px 0" }}>
            {dadosBairroAtual.percentualNosso.toFixed(1)}%
          </div>
          <div style={{ fontSize: "12px", opacity: 0.9 }}>
            em <strong>{dadosBairroAtual.bairro}</strong> ({dadosBairroAtual.totalNosso} de{" "}
            {dadosBairroAtual.totalMercado} casas)
          </div>
          {/* Barra de Market Share */}
          <div
            style={{
              height: "6px",
              background: "rgba(255,255,255,0.25)",
              borderRadius: "3px",
              marginTop: "10px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.min(100, Math.max(5, dadosBairroAtual.percentualNosso))}%`,
                height: "100%",
                background: "#34d399",
                borderRadius: "3px",
              }}
            />
          </div>
          <div style={{ fontSize: "11px", opacity: 0.8, marginTop: "6px" }}>
            Share global em Tangará: <strong>{totaisRecorte.shareGlobal.toFixed(1)}%</strong> ({totaisRecorte.nossos} de{" "}
            {totaisRecorte.mercado} no recorte)
          </div>
        </div>

        {/* CARD 2: TOTAL DE CASAS NO MERCADO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "18px 20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Oferta Total no Bairro
          </div>
          <div style={{ fontSize: "30px", fontWeight: 800, color: "#0f172a", margin: "4px 0 2px 0" }}>
            {dadosBairroAtual.totalMercado}{" "}
            <span style={{ fontSize: "16px", fontWeight: 600, color: "#64748b" }}>casas</span>
          </div>
          <div style={{ fontSize: "12px", color: "#475569" }}>
            <span style={{ color: "#059669", fontWeight: 700 }}>{dadosBairroAtual.totalNosso} nossas</span> ·{" "}
            <span style={{ color: "#2563eb", fontWeight: 700 }}>
              {dadosBairroAtual.totalConcorrente} da concorrência
            </span>
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "10px" }}>
            Total auditado na cidade: <strong>{totaisRecorte.mercado} ofertas</strong>
          </div>
        </div>

        {/* CARD 3: PREÇO / M² (CASA NOVA VS CONCORRÊNCIA) */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "18px 20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Preço / m² Mediano no Bairro
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "8px", margin: "4px 0 2px 0" }}>
            <div style={{ fontSize: "24px", fontWeight: 800, color: "#059669" }}>
              {dadosBairroAtual.medianaNossoM2 > 0 ? reais(dadosBairroAtual.medianaNossoM2) : "—"}
            </div>
            <div style={{ fontSize: "13px", color: "#64748b" }}>
              vs{" "}
              <strong style={{ color: "#2563eb" }}>
                {dadosBairroAtual.medianaConcM2 > 0 ? reais(dadosBairroAtual.medianaConcM2) : "—"}
              </strong>{" "}
              conc.
            </div>
          </div>
          <div style={{ fontSize: "12px", color: "#475569" }}>
            {dadosBairroAtual.medianaNossoM2 > 0 && dadosBairroAtual.medianaConcM2 > 0 ? (
              dadosBairroAtual.medianaNossoM2 <= dadosBairroAtual.medianaConcM2 ? (
                <span style={{ color: "#059669", fontWeight: 700, display: "inline-flex", alignItems: "center" }}>
                  <ArrowDownRight size={14} />{" "}
                  {(
                    ((dadosBairroAtual.medianaConcM2 - dadosBairroAtual.medianaNossoM2) /
                      dadosBairroAtual.medianaConcM2) *
                    100
                  ).toFixed(1)}
                  % mais competitivo que a concorrência
                </span>
              ) : (
                <span style={{ color: "#d97706", fontWeight: 700, display: "inline-flex", alignItems: "center" }}>
                  <ArrowUpRight size={14} /> Posicionado em padrão superior
                </span>
              )
            ) : (
              "Mediana calculada sobre vendas ativas"
            )}
          </div>
        </div>

        {/* CARD 4: CONCORRENTES ATIVOS NO BAIRRO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "18px 20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Concorrência Mapeada
          </div>
          <div style={{ fontSize: "30px", fontWeight: 800, color: "#2563eb", margin: "4px 0 2px 0" }}>
            {dadosBairroAtual.concorrentesNoBairro.length}{" "}
            <span style={{ fontSize: "15px", fontWeight: 600, color: "#64748b" }}>imobiliárias</span>
          </div>
          <div
            style={{
              fontSize: "12px",
              color: "#475569",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {dadosBairroAtual.concorrentesNoBairro.slice(0, 3).join(", ") || "Nenhum concorrente cadastrado"}
            {dadosBairroAtual.concorrentesNoBairro.length > 3 &&
              ` +${dadosBairroAtual.concorrentesNoBairro.length - 3}`}
          </div>
          <button
            type="button"
            onClick={() => {
              setApenasBairroSelecionado(true);
              setAbaAtiva("concorrentes");
            }}
            style={{
              background: "none",
              border: "none",
              color: "#2563eb",
              fontSize: "11px",
              fontWeight: 700,
              padding: 0,
              marginTop: "8px",
              cursor: "pointer",
            }}
          >
            Ver todas as {dadosBairroAtual.totalConcorrente} casas dos concorrentes →
          </button>
        </div>
      </div>

      {/* 4. SELETOR DE ABAS PRINCIPAIS */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px" }}>
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "bairros"}
          onClick={() => setAbaAtiva("bairros")}
          style={{
            background: abaAtiva === "bairros" ? "#0f172a" : "#ffffff",
            color: abaAtiva === "bairros" ? "#ffffff" : "#0f172a",
            fontWeight: 700,
          }}
        >
          📊 Oferta por Bairro & % do Nosso Negócio
        </button>
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "concorrentes"}
          onClick={() => setAbaAtiva("concorrentes")}
          style={{
            background: abaAtiva === "concorrentes" ? "#2563eb" : "#ffffff",
            color: abaAtiva === "concorrentes" ? "#ffffff" : "#2563eb",
            fontWeight: 700,
          }}
        >
          🏢 Todas as Casas dos Concorrentes ({casasConcorrentesExibicao.length.toLocaleString("pt-BR")})
        </button>
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "nossos"}
          onClick={() => setAbaAtiva("nossos")}
          style={{
            background: abaAtiva === "nossos" ? "#059669" : "#ffffff",
            color: abaAtiva === "nossos" ? "#ffffff" : "#059669",
            fontWeight: 700,
          }}
        >
          🏡 Nossas Casas em {dadosBairroAtual.bairro} ({dadosBairroAtual.totalNosso})
        </button>
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "mapa"}
          onClick={() => setAbaAtiva("mapa")}
          style={{
            background: abaAtiva === "mapa" ? "#0f172a" : "#ffffff",
            color: abaAtiva === "mapa" ? "#ffffff" : "#0f172a",
            fontWeight: 700,
          }}
        >
          🗺️ Mapa Territorial
        </button>
      </div>

      {/* ABA 1: RANKING POR BAIRRO COM % DO NOSSO NEGÓCIO */}
      {abaAtiva === "bairros" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
            gap: "24px",
            alignItems: "start",
          }}
        >
          {/* COLUNA 1: RANKING DE OFERTA POR BAIRRO */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}
            >
              <h2 style={{ fontSize: "17px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Participação de Mercado por Bairro
              </h2>
              <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>
                Top {Math.min(bairrosComparativos.length, 16)} bairros
              </span>
            </div>

            {/* Legenda de Cores */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                padding: "10px 14px",
                background: "#f8fafc",
                borderRadius: "8px",
                fontSize: "12px",
                marginBottom: "16px",
                color: "#475569",
                flexWrap: "wrap",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <i
                  style={{
                    width: "12px",
                    height: "8px",
                    borderRadius: "2px",
                    background: "#059669",
                    display: "inline-block",
                  }}
                />
                <strong>Casa Nova (Nossos)</strong>
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <i
                  style={{
                    width: "12px",
                    height: "8px",
                    borderRadius: "2px",
                    background: "#2563eb",
                    display: "inline-block",
                  }}
                />
                <span>Concorrentes</span>
              </span>
              <span style={{ marginLeft: "auto", fontSize: "11px", fontWeight: 700, color: "#059669" }}>
                % Nosso Negócio
              </span>
            </div>

            {/* Lista de Barras de Comparação com % do Nosso Negócio */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {bairrosComparativos.slice(0, 16).map((b) => {
                const selecionado = b.bairro.toLowerCase() === bairroSelecionado.toLowerCase();
                return (
                  <button
                    key={b.bairro}
                    type="button"
                    onClick={() => {
                      setBairroSelecionado(b.bairro);
                      setParams({ bairro: b.bairro });
                    }}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "130px 1fr 65px 55px",
                      alignItems: "center",
                      gap: "10px",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      background: selecionado ? "#f0fdf4" : "transparent",
                      border: selecionado ? "1px solid #86efac" : "1px solid transparent",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      width: "100%",
                      textAlign: "left",
                      font: "inherit",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: selecionado ? 700 : 500,
                        color: selecionado ? "#15803d" : "#1e293b",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {b.bairro}
                    </span>

                    {/* Barras duplas: Verde = Nossos, Azul = Concorrentes */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                      {/* Barra Nossos */}
                      <div
                        style={{
                          height: "6px",
                          borderRadius: "3px",
                          background: "#059669",
                          width: `${Math.max(4, (b.totalNosso / maximoAbsoluto) * 100)}%`,
                          transition: "width 0.3s ease",
                        }}
                        title={`${b.totalNosso} casas nossas`}
                      />
                      {/* Barra Concorrentes */}
                      <div
                        style={{
                          height: "6px",
                          borderRadius: "3px",
                          background: "#2563eb",
                          width: `${Math.max(4, (b.totalConcorrente / maximoAbsoluto) * 100)}%`,
                          transition: "width 0.3s ease",
                        }}
                        title={`${b.totalConcorrente} casas de concorrentes`}
                      />
                    </div>

                    {/* Quantidades */}
                    <div style={{ fontSize: "11px", textAlign: "right", color: "#475569" }}>
                      <span style={{ color: "#059669", fontWeight: 700 }}>{b.totalNosso}</span> /{" "}
                      <span style={{ color: "#2563eb" }}>{b.totalConcorrente}</span>
                    </div>

                    {/* % do Nosso Negócio em Destaque */}
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 800,
                        textAlign: "right",
                        color: b.percentualNosso >= 20 ? "#059669" : b.percentualNosso >= 10 ? "#d97706" : "#64748b",
                      }}
                    >
                      {b.percentualNosso.toFixed(1)}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* COLUNA 2: DETALHE DO BAIRRO SELECIONADO & RECOMENDAÇÃO ESTRATÉGICA */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "20px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ marginBottom: "16px" }}>
                <label
                  htmlFor="sel-bairro-cap"
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#64748b",
                    marginBottom: "6px",
                  }}
                >
                  SELECIONE O BAIRRO PARA ANÁLISE DETALHADA
                </label>
                <select
                  id="sel-bairro-cap"
                  value={bairroSelecionado}
                  onChange={(e) => {
                    setBairroSelecionado(e.target.value);
                    setParams({ bairro: e.target.value });
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                    fontWeight: 700,
                    color: "#0f172a",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  {bairrosComparativos.map((b) => (
                    <option key={b.bairro} value={b.bairro}>
                      {b.bairro} ({b.totalNosso} nossas · {b.totalConcorrente} concorrentes ·{" "}
                      {b.percentualNosso.toFixed(1)}% de share)
                    </option>
                  ))}
                </select>
              </div>

              {/* Parecer Estratégico do Bairro */}
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: "10px",
                  background: dadosBairroAtual.percentualNosso >= 20 ? "#f0fdf4" : "#eff6ff",
                  border: `1px solid ${dadosBairroAtual.percentualNosso >= 20 ? "#bbf7d0" : "#bfdbfe"}`,
                  fontSize: "13px",
                  color: dadosBairroAtual.percentualNosso >= 20 ? "#166534" : "#1e40af",
                  lineHeight: 1.5,
                  marginBottom: "16px",
                }}
              >
                <div
                  style={{ fontWeight: 800, marginBottom: "4px", display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <CheckCircle2 size={16} /> Diagnóstico Comercial em {dadosBairroAtual.bairro}:
                </div>
                {dadosBairroAtual.percentualNosso >= 20 ? (
                  <>
                    A Casa Nova possui <strong>forte presença e liderança de captação</strong> neste bairro, com{" "}
                    <strong>{dadosBairroAtual.percentualNosso.toFixed(1)}% de market share</strong> (
                    {dadosBairroAtual.totalNosso} casas ativas). Mantenha a política de precificação competitiva e
                    priorize exclusividades.
                  </>
                ) : dadosBairroAtual.totalConcorrente > 15 ? (
                  <>
                    Existe um <strong>grande volume da concorrência</strong> ({dadosBairroAtual.totalConcorrente} casas
                    ativas) frente a apenas {dadosBairroAtual.totalNosso} casas nossas (
                    {dadosBairroAtual.percentualNosso.toFixed(1)}% de share).{" "}
                    <strong>Oportunidade primária de captação ativa</strong> pela equipe comercial nos proprietários do
                    bairro.
                  </>
                ) : (
                  <>
                    Bairro de oferta intermediária ({dadosBairroAtual.totalMercado} casas no total). Acompanhe a
                    variação do m² médio (
                    {dadosBairroAtual.medianaConcM2 > 0 ? reais(dadosBairroAtual.medianaConcM2) : "sob consulta"}) para
                    posicionar novos lançamentos.
                  </>
                )}
              </div>

              {/* Concorrentes Presentes no Bairro */}
              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#475569",
                    marginBottom: "8px",
                  }}
                >
                  Imobiliárias Concorrentes com Ofertas Ativas em {dadosBairroAtual.bairro}:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {dadosBairroAtual.concorrentesNoBairro.map((c) => (
                    <span
                      key={c}
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        background: "#f1f5f9",
                        border: "1px solid #cbd5e1",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#334155",
                      }}
                    >
                      {c}
                    </span>
                  ))}
                  {dadosBairroAtual.concorrentesNoBairro.length === 0 && (
                    <span style={{ fontSize: "12px", color: "#94a3b8", fontStyle: "italic" }}>
                      Nenhum concorrente mapeado com oferta ativa neste bairro.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Atalho para Ver as Casas da Concorrência */}
            <div
              style={{
                background: "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)",
                border: "1px solid #bfdbfe",
                borderRadius: "14px",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: "14px", color: "#1e40af" }}>
                  Deseja examinar todas as {dadosBairroAtual.totalConcorrente} casas dos concorrentes em{" "}
                  {dadosBairroAtual.bairro}?
                </div>
                <div style={{ fontSize: "12px", color: "#3b82f6" }}>
                  Veja fotos, preços pedidos, área construída, quartos e links externos para as imobiliárias.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setApenasBairroSelecionado(true);
                  setAbaAtiva("concorrentes");
                }}
                className="botao"
                style={{ fontSize: "13px", background: "#2563eb" }}
              >
                Abrir Lista de Concorrentes →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: TODAS AS CASAS DOS CONCORRENTES (COM DETALHES COMPLETOS) */}
      {abaAtiva === "concorrentes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Barra de controle da lista de concorrentes */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                {apenasBairroSelecionado
                  ? `Casas dos Concorrentes em ${bairroSelecionado}`
                  : "Todas as Casas dos Concorrentes em Tangará da Serra"}
              </h2>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                Exibindo <strong>{casasConcorrentesExibicao.length.toLocaleString("pt-BR")} ofertas ativas</strong>{" "}
                monitoradas dos concorrentes
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setApenasBairroSelecionado(!apenasBairroSelecionado)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: apenasBairroSelecionado ? "#dbeafe" : "#f8fafc",
                  color: apenasBairroSelecionado ? "#1e40af" : "#475569",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {apenasBairroSelecionado
                  ? `Filtrando apenas ${bairroSelecionado} (Clique p/ ver todas)`
                  : `Filtrar apenas ${bairroSelecionado}`}
              </button>
            </div>
          </div>

          {/* Grid / Cards de Casas dos Concorrentes */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 360px), 1fr))",
              gap: "16px",
            }}
          >
            {casasConcorrentesExibicao.slice(0, 60).map((c) => {
              const precoM2 = c.area > 0 && c.preco > 0 ? Math.round(c.preco / c.area) : 0;
              return (
                <div
                  key={c.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "16px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "12px",
                    transition: "transform 0.15s ease",
                  }}
                >
                  <div>
                    {/* Topo do Card com Badge da Imobiliária Concorrente */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: "6px",
                          background: "#eff6ff",
                          color: "#1e40af",
                          border: "1px solid #bfdbfe",
                        }}
                      >
                        🏢 {obterNomeConcorrente(c.fonte)}
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: "6px",
                          background: c.operacao === "locacao" ? "#fef3c7" : "#ecfdf5",
                          color: c.operacao === "locacao" ? "#b45309" : "#065f46",
                        }}
                      >
                        {c.operacao === "locacao" ? "LOCAÇÃO" : "COMPRA / VENDA"}
                      </span>
                    </div>

                    {/* Preço em Destaque */}
                    <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
                      {reais(c.preco)}
                      {c.operacao === "locacao" && (
                        <span style={{ fontSize: "13px", fontWeight: 600, color: "#64748b" }}>/mês</span>
                      )}
                    </div>

                    {/* Preço por m² e Área */}
                    <div style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 8px 0" }}>
                      {precoM2 > 0 && (
                        <span>
                          <strong>{reais(precoM2)}/m²</strong> ·{" "}
                        </span>
                      )}
                      <span>{c.area > 0 ? `${c.area} m² área útil` : "Área não informada"}</span>
                    </div>

                    {/* Título do Anúncio Concorrente */}
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#1e293b",
                        lineHeight: 1.4,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                      title={c.titulo}
                    >
                      {c.titulo}
                    </div>

                    {/* Localização e Bairro */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "12px",
                        color: "#475569",
                        marginTop: "8px",
                      }}
                    >
                      <MapPin size={13} color="#059669" />
                      <strong>{c.bairro}</strong>, Tangará da Serra
                    </div>

                    {/* Detalhes de Cômodos */}
                    <div style={{ display: "flex", gap: "10px", fontSize: "11px", color: "#64748b", marginTop: "8px" }}>
                      {c.quartos > 0 && <span>🛏️ {c.quartos} qtos</span>}
                      {c.banheiros > 0 && <span>🚿 {c.banheiros} banheiros</span>}
                      {c.vagas > 0 && <span>🚗 {c.vagas} vagas</span>}
                    </div>
                  </div>

                  {/* Rodapé com Link Externo para o Anúncio Original da Concorrência */}
                  <div
                    style={{
                      borderTop: "1px solid #f1f5f9",
                      paddingTop: "10px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                      Obs: {new Date(c.observadoEm).toLocaleDateString("pt-BR")}
                    </span>
                    {c.url ? (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#2563eb",
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        Abrir Anúncio Concorrente <ExternalLink size={13} />
                      </a>
                    ) : (
                      <span style={{ fontSize: "11px", color: "#94a3b8" }}>Radar Interno</span>
                    )}
                  </div>
                </div>
              );
            })}

            {casasConcorrentesExibicao.length === 0 && (
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "40px 20px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: "12px",
                  border: "1px dashed #cbd5e1",
                  color: "#64748b",
                }}
              >
                Nenhuma casa de concorrente encontrada com os filtros selecionados.
              </div>
            )}
          </div>
          {casasConcorrentesExibicao.length > 60 && (
            <div style={{ textAlign: "center", padding: "16px", color: "#64748b", fontSize: "13px" }}>
              Mostrando as 60 primeiras ofertas de {casasConcorrentesExibicao.length.toLocaleString("pt-BR")}. Utilize a
              busca para refinar por bairro ou imobiliária.
            </div>
          )}
        </div>
      )}

      {/* ABA 3: NOSSOS IMÓVEIS NO BAIRRO SELECIONADO */}
      {abaAtiva === "nossos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "16px 20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Nossas Casas em {dadosBairroAtual.bairro} ({dadosBairroAtual.totalNosso})
              </h2>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                Fatia de mercado da Casa Nova no bairro: <strong>{dadosBairroAtual.percentualNosso.toFixed(1)}%</strong>
              </span>
            </div>
            <Link to={`${raiz}/imoveis/novo`} className="botao" style={{ fontSize: "13px" }}>
              + Captar Imóvel em {dadosBairroAtual.bairro}
            </Link>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
              gap: "16px",
            }}
          >
            {dadosBairroAtual.nossos.map((i) => (
              <Link
                key={i.id}
                to={`${raiz}/imoveis/${i.id}`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  overflow: "hidden",
                  textDecoration: "none",
                  color: "inherit",
                  background: "#ffffff",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                  transition: "transform 0.15s ease",
                }}
              >
                <div style={{ aspectRatio: "16/9", width: "100%", overflow: "hidden", background: "#e2e8f0" }}>
                  <Foto src={i.fotos?.[0]?.url} alt={i.titulo} />
                </div>
                <div style={{ padding: "14px" }}>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#059669" }}>
                    {precos(i)
                      .map((p) => p.valor)
                      .join(" · ")}
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#1e293b",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      marginTop: "3px",
                    }}
                  >
                    {i.titulo}
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                    Cód. {i.codigo.toUpperCase()} · {TIPOS[i.tipo]} · {i.areaConstruida || i.areaTerreno || 0} m²
                  </div>
                </div>
              </Link>
            ))}

            {dadosBairroAtual.nossos.length === 0 && (
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "40px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: "12px",
                  color: "#94a3b8",
                  fontSize: "13px",
                }}
              >
                Nenhuma casa própria cadastrada no bairro {dadosBairroAtual.bairro} ainda.
                <div style={{ marginTop: "10px" }}>
                  <Link to={`${raiz}/imoveis/novo`} className="botao" style={{ fontSize: "12px" }}>
                    Cadastrar Primeira Captação no Bairro
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 4: MAPA TERRITORIAL */}
      {abaAtiva === "mapa" && (
        <MercadoNoMapaTga
          imoveis={nossosFiltrados}
          concorrentes={concorrentesFiltrados}
          bairroInicial={bairroSelecionado}
          aoSelecionarBairro={setBairroSelecionado}
        />
      )}
    </div>
  );
}
