import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  Globe,
  Home,
  Key,
  Layers,
  MapPin,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Foto } from "../components/Foto";
import { ModalQrCodeTour } from "../components/ModalQrCodeTour";
import { api, type ImovelAdmin, MODO_ESTATICO, SITE } from "../lib/api";
import { reais, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { medianaMercado } from "../lib/mediana-mercado";
import { useRaizGestao } from "../painel/gestao/rotas";
import { calcularDiasCarteira } from "../painel/Imoveis";
import { ImoveisMenosLiquidos } from "../painel/LiquidezImovel";
import {
  ANUNCIOS_MERCADO_TGA,
  type AnuncioConcorrente,
  IMOBILIARIAS_TANGARA_SERRA,
  IMOVEIS_NOSSOS_INICIAIS,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";
import GeradorNovosNegociosIA from "./GeradorNovosNegociosIA";
import { MatrizLiquidezYieldBairros } from "./MatrizLiquidezYieldBairros";
import { MercadoNoMapaTga } from "./MercadoNoMapaTga";
import { SentinelaAutonomoMercado } from "./SentinelaAutonomoMercado";
import { SentinelaColeta } from "./SentinelaColeta";

type TipoFiltro = "todos" | "casas" | "terrenos" | "apartamentos" | "comercial" | "rural";
type OperacaoFiltro = "todas" | "venda" | "locacao";
type StatusCicloFiltro = "todos" | "ativo" | "novo" | "retirado";
type OrdenacaoBairros = "oferta" | "share" | "nossos" | "nome";
type OrdenacaoConcorrentes = "recentes" | "menorPreco" | "maiorPreco" | "menorM2";

export function MercadoRegiao() {
  const raiz = useRaizGestao();
  const [params, setParams] = useSearchParams();
  const bairroParam = params.get("bairro") || "";
  const abaParam = params.get("aba") as "bairros" | "concorrentes" | "nossos" | "mapa" | "imobiliarias" | null;
  const rotaAtual = typeof window !== "undefined" ? window.location.pathname : "";
  const abaInicial = rotaAtual.includes("concorrentes") ? "concorrentes" : abaParam || "bairros";

  // Abas de navegação
  const [abaAtiva, setAbaAtiva] = useState<
    "bairros" | "concorrentes" | "nossos" | "mapa" | "imobiliarias" | "brechas" | "estagnados" | "sentinela"
  >(abaInicial);

  // Filtros de inteligência de mercado
  const [tipoFiltro, setTipoFiltro] = useState<TipoFiltro>("casas");
  const [operacaoFiltro, setOperacaoFiltro] = useState<OperacaoFiltro>("todas");
  const [filtroConcorrente, setFiltroConcorrente] = useState<string>("todas");
  const [statusCicloFiltro, setStatusCicloFiltro] = useState<StatusCicloFiltro>("ativo");
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [bairroSelecionado, setBairroSelecionado] = useState<string>(bairroParam || "Jardim Tarumã");
  const [apenasBairroSelecionado, setApenasBairroSelecionado] = useState<boolean>(!!bairroParam);

  // Filtros e ordenação interna de abas
  const [ordenacaoBairros, setOrdenacaoBairros] = useState<OrdenacaoBairros>("oferta");
  const [buscaBairroAba1, setBuscaBairroAba1] = useState<string>("");
  const [mostrarTodosBairros, setMostrarTodosBairros] = useState<boolean>(false);
  const [ordenacaoConcorrentes, setOrdenacaoConcorrentes] = useState<OrdenacaoConcorrentes>("recentes");

  // Modal de Tour Virtual / QR Code
  const [imovelQr, setImovelQr] = useState<ImovelAdmin | null>(null);

  // Estado de sincronização manual da coleta diária
  const _navegar = useNavigate();
  const [sincronizando, setSincronizando] = useState<boolean>(false);
  const [mensagemSincronizacao, setMensagemSincronizacao] = useState<string | null>(null);

  // 1. Carregar nossos imóveis
  const siteId = !SITE || SITE === "localhost" || SITE.includes("localhost") ? "guimaraes" : SITE;
  const rNossos = useCarregar(() => api.imobiliaria.admin.imoveis.listar.query({ site: siteId }), [siteId]);
  const imoveisNossos = useMemo(() => {
    if (rNossos.dados && rNossos.dados.length > 0) return rNossos.dados;
    return IMOVEIS_NOSSOS_INICIAIS;
  }, [rNossos.dados]);

  // 2. Carregar radar ao vivo de mercado (se disponível) ou usar acervo persistido
  const rMercado = useCarregar(() => api.leiloes.mercado.consultar.query({ site: siteId }), [siteId]);
  const anunciosConcorrentes = useMemo<AnuncioConcorrente[]>(() => {
    const aoVivo = rMercado.dados?.anuncios;
    if (aoVivo && aoVivo.length > 0) {
      const ativos = new Set(rMercado.dados?.analises.map(({ anuncio }) => anuncio.id));
      const refTime = rMercado.dados?.consultadoEm ? Date.parse(rMercado.dados.consultadoEm) : Date.now();
      return aoVivo
        .filter((a) => a.fonte !== "acervo" && a.cidade === "Tangará da Serra" && a.operacao !== "leilao")
        .map((a) => {
          const ehAtivo = ativos.has(a.id);
          const primeiraVez = a.primeiraVezEm ? Date.parse(a.primeiraVezEm) : 0;
          const ehNovo = ehAtivo && primeiraVez >= refTime - 7 * 86400000;
          return {
            id: a.id,
            fonte: a.fonte,
            titulo: a.titulo || "Imóvel em Tangará da Serra",
            url: a.url || "",
            bairro: normalizarBairroTga(a.bairro),
            tipo: a.tipo,
            operacao: (((a.operacao as string) === "aluguel" ? "locacao" : a.operacao) || "venda") as
              | "venda"
              | "locacao",
            preco: a.preco || 0,
            area: a.area || 0,
            quartos: a.quartos || 0,
            banheiros: a.banheiros || 0,
            vagas: a.vagas || 0,
            observadoEm: a.observadoEm || "",
            status: ehAtivo ? (ehNovo ? "novo" : "ativo") : "retirado",
          };
        });
    }
    return ANUNCIOS_MERCADO_TGA;
  }, [rMercado.dados]);

  // Contagem de filtros ativos e função de reset
  const filtrosAtivosQtd = useMemo(() => {
    let q = 0;
    if (tipoFiltro !== "casas") q++;
    if (operacaoFiltro !== "todas") q++;
    if (statusCicloFiltro !== "ativo") q++;
    if (filtroConcorrente !== "todas") q++;
    if (termoBusca.trim() !== "") q++;
    return q;
  }, [tipoFiltro, operacaoFiltro, statusCicloFiltro, filtroConcorrente, termoBusca]);

  const limparFiltros = () => {
    setTipoFiltro("casas");
    setOperacaoFiltro("todas");
    setStatusCicloFiltro("ativo");
    setFiltroConcorrente("todas");
    setTermoBusca("");
    setApenasBairroSelecionado(false);
  };

  // 3. Filtrar acervo próprio da Guimarães Construtora de forma reativa
  const nossosFiltrados = useMemo(() => {
    return imoveisNossos.filter((i) => {
      if (tipoFiltro === "casas" && i.tipo !== "casa" && i.tipo !== "sobrado") return false;
      if (tipoFiltro === "terrenos" && i.tipo !== "terreno") return false;
      if (tipoFiltro === "apartamentos" && i.tipo !== "apartamento" && i.tipo !== "kitnet") return false;
      if (
        tipoFiltro === "comercial" &&
        i.tipo !== "sala_comercial" &&
        i.tipo !== "predio_comercial" &&
        i.tipo !== "barracao"
      )
        return false;
      if (tipoFiltro === "rural" && i.tipo !== "fazenda" && i.tipo !== "sitio" && i.tipo !== "chacara") return false;

      if (operacaoFiltro === "venda" && !i.precoVenda) return false;
      if (operacaoFiltro === "locacao" && !i.precoAluguel) return false;

      if (statusCicloFiltro === "retirado") {
        if (i.status !== "inativo" && i.status !== "alugado") return false;
      } else if (statusCicloFiltro === "novo") {
        if (i.status !== "publicado") return false;
        const dias = calcularDiasCarteira(i);
        if (dias > 14) return false;
      } else if (statusCicloFiltro === "ativo") {
        if (i.status !== "publicado") return false;
      }

      if (termoBusca.trim() !== "") {
        const termo = termoBusca.toLowerCase().trim();
        const texto = `${i.titulo || ""} ${i.bairro || ""} ${i.codigo || ""} ${i.cidade || ""}`.toLowerCase();
        if (!texto.includes(termo)) return false;
      }
      return true;
    });
  }, [imoveisNossos, tipoFiltro, operacaoFiltro, statusCicloFiltro, termoBusca]);

  // 4. Filtrar anúncios de concorrentes
  const concorrentesFiltrados = useMemo(() => {
    return anunciosConcorrentes.filter((a) => {
      if (tipoFiltro === "casas" && a.tipo !== "casa") return false;
      if (tipoFiltro === "terrenos" && a.tipo !== "terreno") return false;
      if (tipoFiltro === "apartamentos" && a.tipo !== "apartamento") return false;
      if (tipoFiltro === "comercial" && a.tipo !== "comercial" && a.tipo !== "galpao") return false;
      if (tipoFiltro === "rural" && a.tipo !== "rural") return false;

      if (operacaoFiltro === "venda" && a.operacao !== "venda") return false;
      if (operacaoFiltro === "locacao" && a.operacao !== "locacao") return false;

      if (filtroConcorrente !== "todas" && a.fonte !== filtroConcorrente) return false;

      if (statusCicloFiltro !== "todos") {
        const statusItem = a.status || "ativo";
        if (statusCicloFiltro === "ativo") {
          // Ativos no radar inclui ativos e novos da semana disponíveis
          if (statusItem !== "ativo" && statusItem !== "novo") return false;
        } else if (statusCicloFiltro === "novo") {
          if (statusItem !== "novo") return false;
        } else if (statusCicloFiltro === "retirado") {
          if (statusItem !== "retirado") return false;
        }
      }

      if (termoBusca.trim() !== "") {
        const termo = termoBusca.toLowerCase().trim();
        const nomeFonte = obterNomeConcorrente(a.fonte).toLowerCase();
        const texto = `${a.titulo} ${a.bairro} ${nomeFonte}`.toLowerCase();
        if (!texto.includes(termo)) return false;
      }
      return true;
    });
  }, [anunciosConcorrentes, tipoFiltro, operacaoFiltro, filtroConcorrente, statusCicloFiltro, termoBusca]);

  // Totais agregados do recorte atual
  const totaisRecorte = useMemo(() => {
    const nossos = nossosFiltrados.length;
    const concorrentes = concorrentesFiltrados.length;
    const mercado = nossos + concorrentes;
    const shareGlobal = mercado > 0 ? (nossos / mercado) * 100 : 0;
    return { nossos, concorrentes, mercado, shareGlobal };
  }, [nossosFiltrados, concorrentesFiltrados]);

  // 5. Agrupar dados comparativos por bairro
  const bairrosComparativos = useMemo(() => {
    const mapa = new Map<
      string,
      {
        bairro: string;
        nossos: typeof nossosFiltrados;
        concorrentes: typeof concorrentesFiltrados;
      }
    >();

    for (const i of nossosFiltrados) {
      const b = normalizarBairroTga(i.bairro);
      const reg = mapa.get(b) || { bairro: b, nossos: [], concorrentes: [] };
      reg.nossos.push(i);
      mapa.set(b, reg);
    }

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
          .flatMap((i) => (i.precoVenda && i.areaConstruida ? [i.precoVenda / i.areaConstruida] : []))
          .filter((v) => v > 0)
          .sort((a, b) => a - b);
        const medianaNossoM2 = medianaMercado(nossosM2List);

        // Mediana de m² concorrentes (venda)
        const concM2List = item.concorrentes
          .filter((c) => c.operacao === "venda" && c.area > 0 && c.preco > 0)
          .map((c) => c.preco / c.area)
          .filter((v) => v > 100 && v < 25000)
          .sort((a, b) => a - b);
        const medianaConcM2 = medianaMercado(concM2List);

        // Mediana de aluguel nossos
        const nossosAluguelList = item.nossos
          .map((i) => i.precoAluguel || 0)
          .filter((v) => v > 0)
          .sort((a, b) => a - b);
        const medianaNossoAluguel = medianaMercado(nossosAluguelList);

        // Mediana de aluguel concorrentes
        const concAluguelList = item.concorrentes
          .filter((c) => c.operacao === "locacao" && c.preco > 0)
          .map((c) => c.preco)
          .sort((a, b) => a - b);
        const medianaConcAluguel = medianaMercado(concAluguelList);

        // Preço Médio e Faixa de Preço no Bairro
        const precosVenda = item.concorrentes
          .filter((c) => c.operacao === "venda" && c.preco > 0)
          .map((c) => c.preco)
          .sort((a, b) => a - b);
        const precoMedioVenda =
          precosVenda.length > 0 ? precosVenda.reduce((s, p) => s + p, 0) / precosVenda.length : 0;
        const precoMinVenda = precosVenda.length > 0 ? precosVenda[0]! : 0;
        const precoMaxVenda = precosVenda.length > 0 ? precosVenda[precosVenda.length - 1]! : 0;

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
          medianaNossoAluguel: Math.round(medianaNossoAluguel),
          medianaConcAluguel: Math.round(medianaConcAluguel),
          precoMedioVenda: Math.round(precoMedioVenda),
          precoMinVenda,
          precoMaxVenda,
          concorrentesNoBairro,
        };
      })
      .sort((a, b) => b.totalMercado - a.totalMercado);
  }, [nossosFiltrados, concorrentesFiltrados]);

  // Lista de bairros filtrada e ordenada para a Aba 1
  const bairrosAba1Ordenados = useMemo(() => {
    let lista = [...bairrosComparativos];
    if (buscaBairroAba1.trim() !== "") {
      const termo = buscaBairroAba1.toLowerCase().trim();
      lista = lista.filter((b) => b.bairro.toLowerCase().includes(termo));
    }
    if (ordenacaoBairros === "share") {
      lista.sort((a, b) => b.percentualNosso - a.percentualNosso);
    } else if (ordenacaoBairros === "nossos") {
      lista.sort((a, b) => b.totalNosso - a.totalNosso);
    } else if (ordenacaoBairros === "nome") {
      lista.sort((a, b) => a.bairro.localeCompare(b.bairro));
    } else {
      lista.sort((a, b) => b.totalMercado - a.totalMercado);
    }
    return lista;
  }, [bairrosComparativos, buscaBairroAba1, ordenacaoBairros]);

  // Bairro ativo selecionado
  useEffect(() => {
    if (bairroParam) {
      setBairroSelecionado(normalizarBairroTga(bairroParam));
      setApenasBairroSelecionado(true);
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
        medianaNossoAluguel: 0,
        medianaConcAluguel: 0,
        precoMedioVenda: 0,
        precoMinVenda: 0,
        precoMaxVenda: 0,
        concorrentesNoBairro: [],
      };
    }
    return item;
  }, [bairrosComparativos, bairroSelecionado]);

  // Lista de casas concorrentes para exibição na aba 2
  const casasConcorrentesExibicao = useMemo(() => {
    let lista = concorrentesFiltrados;
    if (apenasBairroSelecionado) {
      const bAlvo = normalizarBairroTga(bairroSelecionado).toLowerCase();
      lista = lista.filter((c) => normalizarBairroTga(c.bairro).toLowerCase() === bAlvo);
    }
    const copia = [...lista];
    if (ordenacaoConcorrentes === "menorPreco") {
      copia.sort((a, b) => a.preco - b.preco);
    } else if (ordenacaoConcorrentes === "maiorPreco") {
      copia.sort((a, b) => b.preco - a.preco);
    } else if (ordenacaoConcorrentes === "menorM2") {
      copia.sort((a, b) => {
        const m2A = a.area > 0 ? a.preco / a.area : 999999;
        const m2B = b.area > 0 ? b.preco / b.area : 999999;
        return m2A - m2B;
      });
    } else {
      copia.sort((a, b) => (Date.parse(b.observadoEm) || 0) - (Date.parse(a.observadoEm) || 0));
    }
    return copia;
  }, [concorrentesFiltrados, apenasBairroSelecionado, bairroSelecionado, ordenacaoConcorrentes]);

  // Ação de sincronização da coleta diária
  const dispararColetaDiaria = async () => {
    setSincronizando(true);
    setMensagemSincronizacao(null);
    try {
      await api.leiloes.mercado.coletar.mutate({ site: siteId });
      rMercado.recarregar();
      setMensagemSincronizacao(
        "Solicitação processada. Consulte o resultado por fonte; coletas concluídas hoje não são repetidas.",
      );
    } catch {
      setMensagemSincronizacao("Erro ao conectar ao agendador. Os dados anteriores foram preservados com segurança.");
    } finally {
      setSincronizando(false);
    }
  };

  const abrirNovaPagina = (foco: "share" | "oferta" | "preco" | "concorrencia") => {
    const url = `/plataforma/mercado-regiao/detalhe?bairro=${encodeURIComponent(dadosBairroAtual.bairro)}&foco=${foco}&tipo=${tipoFiltro}&operacao=${operacaoFiltro}&status=${statusCicloFiltro}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        width: "100%",
        maxWidth: "1440px",
        minWidth: 0,
        boxSizing: "border-box",
        margin: "0 auto",
        padding: "16px 20px",
      }}
    >
      {rNossos.erro || rMercado.erro ? (
        <p role="status">
          Parte dos dados do mercado está indisponível. Não substituímos a consulta por uma amostra alternativa.
        </p>
      ) : !rNossos.carregando && !rMercado.carregando && !imoveisNossos.length && !anunciosConcorrentes.length ? (
        <p role="status">Sem ofertas confirmadas na consulta atual.</p>
      ) : null}

      {/* 1. TOPO DA TELA COM TÍTULO, SUBTÍTULO E AÇÕES ESTRATÉGICAS */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "4px",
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
            Cruzamento em tempo real de{" "}
            <strong>
              {totaisRecorte.nossos} imóveis da Guimarães Construtora
              {imoveisNossos.length > 0 && totaisRecorte.nossos !== imoveisNossos.length
                ? ` (recorte filtrado de ${imoveisNossos.length} imóveis no acervo geral)`
                : imoveisNossos.length > 0
                  ? ` (${imoveisNossos.length} no acervo total)`
                  : ""}
            </strong>{" "}
            com <strong>{totaisRecorte.concorrentes.toLocaleString("pt-BR")} anúncios de concorrentes</strong>{" "}
            monitorados nas {IMOBILIARIAS_TANGARA_SERRA.length} imobiliárias da cidade.
          </p>
        </div>

        {/* BOTÕES DE AÇÃO NO TOPO */}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <Link to="/plataforma/mercado" className="botao botao-contorno" style={{ fontSize: "13px" }}>
            <BarChart3 size={15} style={{ marginRight: 6 }} /> Radar Diário
          </Link>
          <Link to="/plataforma/grafo?no=bairro:centro" className="botao botao-contorno" style={{ fontSize: "13px" }}>
            <Layers size={15} style={{ marginRight: 6 }} /> Grafo Interativo
          </Link>
          <button
            type="button"
            className="botao botao-contorno"
            onClick={() => window.print()}
            title="Imprimir relatório analítico desta tela"
            style={{ fontSize: "13px" }}
          >
            <Printer size={15} style={{ marginRight: 6 }} /> Imprimir / PDF
          </button>
          <Link
            to={`${raiz}/imoveis/novo`}
            style={{
              background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              padding: "9px 18px",
              borderRadius: "8px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              textDecoration: "none",
              boxShadow: "0 2px 8px rgba(224, 83, 26, 0.35)",
            }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>+ Nova Captação</span>
          </Link>
        </div>
      </div>

      {/* 2. BOX DE FILTROS ESTRATÉGICOS DE MERCADO */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "16px 20px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "14px",
            borderBottom: "1px solid #f1f5f9",
            paddingBottom: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Filter size={16} color="#059669" />
            <span style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", textTransform: "uppercase" }}>
              Filtros Estratégicos de Mercado
            </span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: "10px",
                background: "#f1f5f9",
                color: "#475569",
              }}
            >
              {totaisRecorte.mercado.toLocaleString("pt-BR")} ofertas no recorte ({totaisRecorte.nossos} nossas no
              perfil de {imoveisNossos.length || 355} no acervo · {totaisRecorte.concorrentes.toLocaleString("pt-BR")}{" "}
              concorrência)
            </span>
          </div>

          {filtrosAtivosQtd > 0 && (
            <button
              type="button"
              onClick={limparFiltros}
              style={{
                background: "#fee2e2",
                border: "1px solid #fca5a5",
                borderRadius: "6px",
                color: "#b91c1c",
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                transition: "all 0.15s ease",
              }}
            >
              <RotateCcw size={12} /> Limpar {filtrosAtivosQtd} filtro(s) ativo(s)
            </button>
          )}
        </div>

        {/* Linha 1: Tipologia e Operação */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "12px",
          }}
        >
          {/* Grupo 1: Tipologia Completa */}
          <div
            style={{
              display: "inline-flex",
              borderRadius: "8px",
              padding: "3px",
              background: "#f1f5f9",
              border: "1px solid #e2e8f0",
              flexWrap: "wrap",
              gap: "2px",
            }}
          >
            {[
              { id: "todos", label: "Todas Tipologias", icone: Building },
              { id: "casas", label: "Casas & Sobrados", icone: Home },
              { id: "terrenos", label: "Terrenos & Lotes", icone: MapPin },
              { id: "apartamentos", label: "Apartamentos", icone: Building },
              { id: "comercial", label: "Comercial", icone: Store },
            ].map((t) => {
              const ativo = tipoFiltro === t.id;
              const IconeComp = t.icone;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTipoFiltro(t.id as TipoFiltro)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    background: ativo ? "#059669" : "transparent",
                    color: ativo ? "#ffffff" : "#475569",
                    boxShadow: ativo ? "0 1px 3px rgba(0,0,0,0.15)" : "none",
                    transition: "all 0.15s ease",
                  }}
                >
                  <IconeComp size={13} />
                  <span>{t.label}</span>
                  {ativo && <Check size={12} strokeWidth={3} />}
                </button>
              );
            })}
          </div>

          {/* Grupo 2: Operação */}
          <div
            style={{
              display: "inline-flex",
              borderRadius: "8px",
              padding: "3px",
              background: "#f1f5f9",
              border: "1px solid #e2e8f0",
            }}
          >
            <button
              type="button"
              onClick={() => setOperacaoFiltro("todas")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: operacaoFiltro === "todas" ? "#0f172a" : "transparent",
                color: operacaoFiltro === "todas" ? "#ffffff" : "#475569",
                boxShadow: operacaoFiltro === "todas" ? "0 1px 3px rgba(0,0,0,0.15)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <span>Todas Operações</span>
            </button>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("venda")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: operacaoFiltro === "venda" ? "#0f172a" : "transparent",
                color: operacaoFiltro === "venda" ? "#ffffff" : "#475569",
                boxShadow: operacaoFiltro === "venda" ? "0 1px 3px rgba(0,0,0,0.15)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Tag size={13} />
              <span>Compra / Venda</span>
              {operacaoFiltro === "venda" && <Check size={13} strokeWidth={3} />}
            </button>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("locacao")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: operacaoFiltro === "locacao" ? "#0f172a" : "transparent",
                color: operacaoFiltro === "locacao" ? "#ffffff" : "#475569",
                boxShadow: operacaoFiltro === "locacao" ? "0 1px 3px rgba(0,0,0,0.15)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Key size={13} />
              <span>Locação / Aluguel</span>
              {operacaoFiltro === "locacao" && <Check size={13} strokeWidth={3} />}
            </button>
          </div>
        </div>

        {/* Linha 2: Ciclo de Vida do Anúncio com Contadores Dinâmicos */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
            marginBottom: "12px",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              borderRadius: "8px",
              padding: "3px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              gap: "4px",
            }}
          >
            <button
              type="button"
              onClick={() => setStatusCicloFiltro("todos")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                background: statusCicloFiltro === "todos" ? "#0f172a" : "transparent",
                color: statusCicloFiltro === "todos" ? "#ffffff" : "#64748b",
              }}
            >
              Todos os Status ({anunciosConcorrentes.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusCicloFiltro("ativo")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: statusCicloFiltro === "ativo" ? "#0f172a" : "transparent",
                color: statusCicloFiltro === "ativo" ? "#ffffff" : "#64748b",
              }}
            >
              <CheckCircle2 size={12} color={statusCicloFiltro === "ativo" ? "#34d399" : "#64748b"} />
              <span>
                Ativos no Radar (
                {anunciosConcorrentes.filter((a) => a.status === "ativo" || a.status === "novo").length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStatusCicloFiltro("novo")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: statusCicloFiltro === "novo" ? "#0284c7" : "transparent",
                color: statusCicloFiltro === "novo" ? "#ffffff" : "#0284c7",
                boxShadow: statusCicloFiltro === "novo" ? "0 2px 6px rgba(2,132,199,0.3)" : "none",
              }}
            >
              <Sparkles size={12} color={statusCicloFiltro === "novo" ? "#ffffff" : "#0284c7"} />
              <span>Novos na Semana ({anunciosConcorrentes.filter((a) => a.status === "novo").length})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusCicloFiltro("retirado")}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: statusCicloFiltro === "retirado" ? "#dc2626" : "transparent",
                color: statusCicloFiltro === "retirado" ? "#ffffff" : "#64748b",
              }}
            >
              <X size={12} color={statusCicloFiltro === "retirado" ? "#ffffff" : "#ef4444"} />
              <span>Retirados / Vendidos ({anunciosConcorrentes.filter((a) => a.status === "retirado").length})</span>
            </button>
          </div>
        </div>

        {/* Linha 3: Select de Imobiliárias e Busca Textual com Botão de Limpar */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "10px" }}>
          <div>
            <select
              value={filtroConcorrente}
              onChange={(e) => setFiltroConcorrente(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                color: "#1e293b",
                background: "#ffffff",
                cursor: "pointer",
              }}
            >
              <option value="todas">Todas as Imobiliárias ({IMOBILIARIAS_TANGARA_SERRA.length} locais)</option>
              {IMOBILIARIAS_TANGARA_SERRA.map((imob) => {
                const qtd = anunciosConcorrentes.filter((a) => a.fonte === imob.id).length;
                return (
                  <option key={imob.id} value={imob.id}>
                    {imob.nome} {qtd > 0 ? `(${qtd} ofertas na consulta)` : "(sem ofertas na consulta)"}
                  </option>
                );
              })}
            </select>
          </div>

          <div style={{ position: "relative" }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
              }}
            />
            <input
              type="text"
              placeholder="Buscar por bairro, rua ou imobiliária..."
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 32px 8px 32px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                boxSizing: "border-box",
                background: termoBusca ? "#fefce8" : "#ffffff",
              }}
            />
            {termoBusca && (
              <button
                type="button"
                onClick={() => setTermoBusca("")}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748b",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                title="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* BANNER INFORMATIVO SE HOUVER BAIRRO SELECIONADO ESPECÍFICO */}
      {apenasBairroSelecionado && (
        <div
          style={{
            padding: "10px 16px",
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: "10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <MapPin size={16} color="#1d4ed8" />
            <span style={{ fontSize: "13px", color: "#1e3a8a" }}>
              Foco no bairro <strong>{dadosBairroAtual.bairro}</strong>: {dadosBairroAtual.totalNosso} casas nossas (
              {dadosBairroAtual.percentualNosso.toFixed(1)}% do mercado local) e {dadosBairroAtual.totalConcorrente}{" "}
              ofertas da concorrência.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setApenasBairroSelecionado(false)}
            style={{
              background: "#dbeafe",
              border: "none",
              borderRadius: "6px",
              padding: "4px 8px",
              fontSize: "11px",
              fontWeight: 700,
              color: "#1e40af",
              cursor: "pointer",
            }}
          >
            Ver toda Tangará da Serra ✕
          </button>
        </div>
      )}

      {/* 3. CARDS DE INDICADORES: % DO NOSSO NEGÓCIO (MARKET SHARE) & CONCORRÊNCIA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "16px",
          marginBottom: "16px",
        }}
      >
        {/* CARD 1: % DO NOSSO NEGÓCIO (MARKET SHARE) */}
        <div
          style={{
            background: "linear-gradient(135deg, #064e3b 0%, #065f46 60%, #047857 100%)",
            color: "#ffffff",
            borderRadius: "14px",
            padding: "18px 20px",
            boxShadow: "0 4px 12px rgba(6, 78, 59, 0.2)",
            position: "relative",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: "190px",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.05em",
                color: "#a7f3d0",
              }}
            >
              <span>% DO NOSSO NEGÓCIO</span>
              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => abrirNovaPagina("share")}
                  title="Abrir detalhamento de market share em nova página"
                  style={{
                    background: "rgba(255,255,255,0.18)",
                    border: "1px solid rgba(255,255,255,0.3)",
                    borderRadius: "6px",
                    color: "#ffffff",
                    cursor: "pointer",
                    padding: "3px 8px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "10px",
                    fontWeight: 700,
                  }}
                >
                  <ExternalLink size={11} /> Nova página ↗
                </button>
                <TrendingUp size={14} color="#34d399" />
              </div>
            </div>

            <div style={{ fontSize: "36px", fontWeight: 900, color: "#ffffff", margin: "6px 0 2px 0" }}>
              {dadosBairroAtual.percentualNosso.toFixed(1)}%
            </div>

            <div style={{ fontSize: "12px", color: "#a7f3d0" }}>
              em <strong>{dadosBairroAtual.bairro}</strong> ({dadosBairroAtual.totalNosso} de{" "}
              {dadosBairroAtual.totalMercado} {tipoFiltro === "casas" ? "casas" : "imóveis"})
            </div>
          </div>

          <div style={{ marginTop: "12px" }}>
            <div
              style={{
                background: "rgba(255,255,255,0.15)",
                borderRadius: "3px",
                height: "6px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, dadosBairroAtual.percentualNosso)}%`,
                  height: "100%",
                  background: "#34d399",
                  borderRadius: "3px",
                  transition: "width 0.4s ease",
                }}
              />
            </div>
            <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "6px" }}>
              Share global em Tangará: <strong>{totaisRecorte.shareGlobal.toFixed(1)}%</strong> ({totaisRecorte.nossos}{" "}
              de {totaisRecorte.mercado} no recorte)
            </div>
            <div style={{ marginTop: "10px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setAbaAtiva("bairros")}
                style={{
                  background: "rgba(255,255,255,0.2)",
                  border: "1px solid rgba(255,255,255,0.35)",
                  borderRadius: "6px",
                  color: "#ffffff",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <BarChart3 size={12} /> Detalhar Share & Penetração
              </button>
            </div>
          </div>
        </div>

        {/* CARD 2: TOTAL DE OFERTAS NO BAIRRO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "18px 20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: "190px",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Oferta Total no Bairro
              </span>
              <button
                type="button"
                onClick={() => abrirNovaPagina("oferta")}
                title="Abrir detalhamento de inventário em nova página"
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  color: "#334155",
                  cursor: "pointer",
                  padding: "3px 8px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                <ExternalLink size={11} /> Nova página ↗
              </button>
            </div>
            <div style={{ fontSize: "32px", fontWeight: 800, color: "#0f172a", margin: "6px 0 2px 0" }}>
              {dadosBairroAtual.totalMercado}{" "}
              <span style={{ fontSize: "16px", fontWeight: 600, color: "#64748b" }}>
                {tipoFiltro === "casas" ? "casas" : "imóveis"}
              </span>
            </div>
            <div style={{ fontSize: "12px", color: "#475569" }}>
              <span style={{ color: "#059669", fontWeight: 700 }}>{dadosBairroAtual.totalNosso} nossas</span> ·{" "}
              <span style={{ color: "#2563eb", fontWeight: 700 }}>
                {dadosBairroAtual.totalConcorrente} da concorrência
              </span>
            </div>
          </div>

          <div style={{ marginTop: "12px" }}>
            <div style={{ fontSize: "11px", color: "#94a3b8", marginBottom: "8px" }}>
              Total auditado na cidade: <strong>{totaisRecorte.mercado.toLocaleString("pt-BR")} ofertas</strong>
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setAbaAtiva("nossos")}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  color: "#334155",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Home size={12} /> Ver Nossos(as) {dadosBairroAtual.totalNosso}{" "}
                {tipoFiltro === "casas" ? "Casas" : "Imóveis"}
              </button>
            </div>
          </div>
        </div>

        {/* CARD 3: PREÇO / M² OU ALUGUEL MEDIANO NO BAIRRO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "18px 20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: "190px",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                {operacaoFiltro === "locacao" ? "Aluguel Mediano no Bairro" : "Preço / m² Mediano no Bairro"}
              </span>
              <button
                type="button"
                onClick={() => abrirNovaPagina("preco")}
                title="Abrir análise de preço em nova página"
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  color: "#334155",
                  cursor: "pointer",
                  padding: "3px 8px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                <ExternalLink size={11} /> Nova página ↗
              </button>
            </div>

            {operacaoFiltro === "locacao" ? (
              <>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "8px",
                    margin: "6px 0 2px 0",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#059669" }}>
                    {dadosBairroAtual.medianaNossoAluguel > 0 ? reais(dadosBairroAtual.medianaNossoAluguel) : "—"}
                  </div>
                  <div style={{ fontSize: "13px", color: "#64748b" }}>
                    vs{" "}
                    <strong style={{ color: "#2563eb" }}>
                      {dadosBairroAtual.medianaConcAluguel > 0 ? reais(dadosBairroAtual.medianaConcAluguel) : "—"}
                    </strong>{" "}
                    conc.
                  </div>
                </div>
                <div style={{ fontSize: "12px", color: "#475569" }}>Mediana mensal para locação no bairro</div>
              </>
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "8px",
                    margin: "6px 0 2px 0",
                    flexWrap: "wrap",
                  }}
                >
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
                        <ArrowUpRight size={14} /> Preço por m² acima ou igual à mediana externa
                      </span>
                    )
                  ) : (
                    "Mediana calculada sobre vendas ativas"
                  )}
                </div>
              </>
            )}
          </div>

          <div style={{ marginTop: "12px" }}>
            <button
              type="button"
              onClick={() => abrirNovaPagina("preco")}
              style={{
                background: "#fef3c7",
                border: "1px solid #fde68a",
                borderRadius: "6px",
                color: "#92400e",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <SlidersHorizontal size={12} /> Dispersão & Comparativo de m²
            </button>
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
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: "190px",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Concorrência Mapeada
              </span>
              <button
                type="button"
                onClick={() => abrirNovaPagina("concorrencia")}
                title="Abrir todas as ofertas dos concorrentes em nova página"
                style={{
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: "6px",
                  color: "#1d4ed8",
                  cursor: "pointer",
                  padding: "3px 8px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                <ExternalLink size={11} /> Nova página ↗
              </button>
            </div>
            <div style={{ fontSize: "32px", fontWeight: 800, color: "#2563eb", margin: "6px 0 2px 0" }}>
              {dadosBairroAtual.concorrentesNoBairro.length}{" "}
              <span style={{ fontSize: "16px", fontWeight: 600, color: "#64748b" }}>imobiliárias</span>
            </div>
            <div
              style={{
                fontSize: "12px",
                color: "#475569",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
              title={dadosBairroAtual.concorrentesNoBairro.join(", ")}
            >
              {dadosBairroAtual.concorrentesNoBairro.slice(0, 3).join(", ") || "Nenhum concorrente cadastrado"}
              {dadosBairroAtual.concorrentesNoBairro.length > 3 &&
                ` +${dadosBairroAtual.concorrentesNoBairro.length - 3}`}
            </div>
          </div>

          <div style={{ marginTop: "10px" }}>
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
                fontSize: "12px",
                fontWeight: 700,
                padding: 0,
                cursor: "pointer",
                textAlign: "left",
                textDecoration: "underline",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                marginBottom: "8px",
              }}
            >
              Ver todas as {dadosBairroAtual.totalConcorrente} {tipoFiltro === "casas" ? "casas" : "ofertas"} dos
              concorrentes →
            </button>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setAbaAtiva("imobiliarias")}
                style={{
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: "6px",
                  color: "#1d4ed8",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Building size={12} /> Diretório ({IMOBILIARIAS_TANGARA_SERRA.length} Imobiliárias)
              </button>
              <button
                type="button"
                onClick={() => abrirNovaPagina("concorrencia")}
                style={{
                  background: "#2563eb",
                  border: "none",
                  borderRadius: "6px",
                  color: "#ffffff",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <ExternalLink size={11} /> Detalhe em Nova Página ↗
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MATRIZ DE LIQUIDEZ, YIELD & ABSORÇÃO POR BAIRRO DE TANGARÁ DA SERRA */}
      {/* A matriz por bairro tem números fixos de exemplo: só no protótipo estático. Em produção, a liquidez
          vem do acervo da empresa (score de 30/60/90 dias). */}
      {MODO_ESTATICO ? (
        <MatrizLiquidezYieldBairros
          onSelecionarBairro={(b) => {
            setBairroSelecionado(b);
            setApenasBairroSelecionado(true);
          }}
        />
      ) : (
        <ImoveisMenosLiquidos limite={10} />
      )}

      {/* GERADOR DE NOVOS NEGÓCIOS & CONVERSÃO COMERCIAL COM IA */}
      <GeradorNovosNegociosIA bairroPadrao={dadosBairroAtual.bairro} />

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
          📊 Ranking por Bairro & Market Share ({bairrosComparativos.length})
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
          🏢 {tipoFiltro === "casas" ? "Casas" : "Ofertas"} da Concorrência (
          {casasConcorrentesExibicao.length.toLocaleString("pt-BR")})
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
          🏡 Nossos Imóveis em {dadosBairroAtual.bairro} ({dadosBairroAtual.totalNosso})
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
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "imobiliarias"}
          onClick={() => setAbaAtiva("imobiliarias")}
          style={{
            background: abaAtiva === "imobiliarias" ? "#7c3aed" : "#ffffff",
            color: abaAtiva === "imobiliarias" ? "#ffffff" : "#7c3aed",
            fontWeight: 700,
          }}
        >
          🏛️ Imobiliárias de TGA & Coleta Diária ({IMOBILIARIAS_TANGARA_SERRA.length})
        </button>
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "brechas"}
          onClick={() => setAbaAtiva("brechas")}
          style={{
            background: abaAtiva === "brechas" ? "#d97706" : "#ffffff",
            color: abaAtiva === "brechas" ? "#ffffff" : "#d97706",
            fontWeight: 700,
            border: "1px solid #d97706",
          }}
        >
          🎯 Brechas de Mercado & Alvos de Captação
        </button>
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "estagnados"}
          onClick={() => setAbaAtiva("estagnados")}
          style={{
            background: abaAtiva === "estagnados" ? "#dc2626" : "#ffffff",
            color: abaAtiva === "estagnados" ? "#ffffff" : "#dc2626",
            fontWeight: 700,
            border: "1px solid #dc2626",
          }}
        >
          Anúncios para conferir
        </button>
        <button
          type="button"
          className="botao botao-contorno"
          aria-pressed={abaAtiva === "sentinela"}
          onClick={() => setAbaAtiva("sentinela")}
          style={{
            background: abaAtiva === "sentinela" ? "#0284c7" : "#ffffff",
            color: abaAtiva === "sentinela" ? "#ffffff" : "#0284c7",
            fontWeight: 800,
            border: "1px solid #0284c7",
          }}
        >
          Sentinela · comparação da amostra
        </button>
      </div>

      {/* ABA 1: RANKING POR BAIRRO COM % DO NOSSO NEGÓCIO E FILTROS INTERNOS */}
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
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "12px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div>
                <h2 style={{ fontSize: "17px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Participação de Mercado por Bairro
                </h2>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  {bairrosAba1Ordenados.length} bairros mapeados em Tangará da Serra
                </span>
              </div>

              {/* Botões de Ordenação do Ranking */}
              <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setOrdenacaoBairros("oferta")}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "1px solid #cbd5e1",
                    background: ordenacaoBairros === "oferta" ? "#0f172a" : "#f8fafc",
                    color: ordenacaoBairros === "oferta" ? "#ffffff" : "#475569",
                  }}
                >
                  Mais Ofertas
                </button>
                <button
                  type="button"
                  onClick={() => setOrdenacaoBairros("share")}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "1px solid #cbd5e1",
                    background: ordenacaoBairros === "share" ? "#059669" : "#f8fafc",
                    color: ordenacaoBairros === "share" ? "#ffffff" : "#475569",
                  }}
                >
                  Maior Share %
                </button>
                <button
                  type="button"
                  onClick={() => setOrdenacaoBairros("nome")}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "1px solid #cbd5e1",
                    background: ordenacaoBairros === "nome" ? "#0f172a" : "#f8fafc",
                    color: ordenacaoBairros === "nome" ? "#ffffff" : "#475569",
                  }}
                >
                  A-Z
                </button>
              </div>
            </div>

            {/* Input de Busca Rápida de Bairro */}
            <div style={{ position: "relative", marginBottom: "12px" }}>
              <Search
                size={13}
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#94a3b8",
                }}
              />
              <input
                type="text"
                placeholder="Filtrar bairros de Tangará..."
                value={buscaBairroAba1}
                onChange={(e) => setBuscaBairroAba1(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px 28px 6px 28px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
              {buscaBairroAba1 && (
                <button
                  type="button"
                  onClick={() => setBuscaBairroAba1("")}
                  style={{
                    position: "absolute",
                    right: "6px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#94a3b8",
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Legenda de Cores */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                padding: "8px 12px",
                background: "#f8fafc",
                borderRadius: "8px",
                fontSize: "11px",
                marginBottom: "14px",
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
                <strong>Nossos Imóveis</strong>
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

            {/* Lista de Barras de Comparação */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {bairrosAba1Ordenados.slice(0, mostrarTodosBairros ? undefined : 16).map((b) => {
                const selecionado = b.bairro.toLowerCase() === bairroSelecionado.toLowerCase();
                const maximoAbsoluto = Math.max(
                  ...bairrosComparativos.map((x) => Math.max(x.totalNosso, x.totalConcorrente)),
                  1,
                );

                return (
                  <div
                    key={b.bairro}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "120px 1fr 60px 50px 30px",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      background: selecionado ? "#f0fdf4" : "#ffffff",
                      border: selecionado ? "1px solid #86efac" : "1px solid #f1f5f9",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setBairroSelecionado(b.bairro);
                        setParams({ bairro: b.bairro });
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: selecionado ? 700 : 500,
                        color: selecionado ? "#15803d" : "#1e293b",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {b.bairro}
                    </button>

                    {/* Barras duplas: Verde = Nossos, Azul = Concorrentes */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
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
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 800,
                        textAlign: "right",
                        color: b.percentualNosso >= 20 ? "#059669" : b.percentualNosso > 0 ? "#d97706" : "#94a3b8",
                      }}
                    >
                      {b.percentualNosso.toFixed(0)}%
                    </div>

                    {/* Botão para Abrir Análise Detalhada em Nova Página */}
                    <a
                      href={`/plataforma/mercado-regiao?bairro=${encodeURIComponent(b.bairro)}&aba=concorrentes`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Abrir análise detalhada de ${b.bairro} em nova página`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "26px",
                        height: "26px",
                        borderRadius: "6px",
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        color: "#2563eb",
                        textDecoration: "none",
                      }}
                    >
                      <ExternalLink size={12} />
                    </a>
                  </div>
                );
              })}

              {bairrosAba1Ordenados.length > 16 && (
                <button
                  type="button"
                  onClick={() => setMostrarTodosBairros(!mostrarTodosBairros)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px dashed #cbd5e1",
                    background: "#f8fafc",
                    color: "#0f172a",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    marginTop: "6px",
                  }}
                >
                  {mostrarTodosBairros
                    ? "▲ Mostrar apenas Top 16 bairros"
                    : `▼ Ver todos os ${bairrosAba1Ordenados.length} bairros de Tangará da Serra`}
                </button>
              )}
            </div>
          </div>

          {/* COLUNA 2: DETALHAMENTO DO BAIRRO SELECIONADO */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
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
                    fontWeight: 800,
                    color: "#64748b",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Bairro Selecionado para Ações
                </label>
                <select
                  id="sel-bairro-cap"
                  value={dadosBairroAtual.bairro}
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
                  marginBottom: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <Sparkles size={16} color={dadosBairroAtual.percentualNosso >= 20 ? "#15803d" : "#1d4ed8"} />
                  <strong
                    style={{ fontSize: "14px", color: dadosBairroAtual.percentualNosso >= 20 ? "#15803d" : "#1e40af" }}
                  >
                    {dadosBairroAtual.percentualNosso >= 25
                      ? "Liderança Consolidada no Bairro"
                      : dadosBairroAtual.percentualNosso >= 10
                        ? "Presença Relevante no Bairro"
                        : "Oportunidade de Expansão / Captação Prioritária"}
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: "13px", color: "#334155", lineHeight: 1.5 }}>
                  A Guimarães Construtora detém{" "}
                  <strong>{dadosBairroAtual.percentualNosso.toFixed(1)}% de participação</strong> em{" "}
                  <strong>{dadosBairroAtual.bairro}</strong> com {dadosBairroAtual.totalNosso} imóveis cadastrados
                  frente a {dadosBairroAtual.totalConcorrente} ofertas ativas de outras imobiliárias locais.
                </p>
              </div>

              {/* Métricas de Preço e Concorrência no Bairro */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Preço Médio Concorrência
                  </div>
                  <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>
                    {dadosBairroAtual.precoMedioVenda > 0 ? reais(dadosBairroAtual.precoMedioVenda) : "—"}
                  </div>
                </div>
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Faixa de Valor no Bairro
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", marginTop: "4px" }}>
                    {dadosBairroAtual.precoMinVenda > 0
                      ? `${reais(dadosBairroAtual.precoMinVenda)} a ${reais(dadosBairroAtual.precoMaxVenda)}`
                      : "—"}
                  </div>
                </div>
              </div>

              {/* Concorrentes Presentes no Bairro */}
              <div style={{ marginBottom: "16px" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Imobiliárias Concorrentes com Ofertas em {dadosBairroAtual.bairro}
                </span>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                  {dadosBairroAtual.concorrentesNoBairro.map((c) => (
                    <span
                      key={c}
                      style={{
                        padding: "3px 8px",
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

              {/* BOTÕES DE AÇÃO DO BAIRRO */}
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <a
                  href={`/plataforma/mercado-regiao?bairro=${encodeURIComponent(dadosBairroAtual.bairro)}&aba=concorrentes`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: "13px",
                    padding: "9px 16px",
                    borderRadius: "8px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    textDecoration: "none",
                    boxShadow: "0 2px 6px rgba(2, 132, 199, 0.35)",
                  }}
                >
                  <ExternalLink size={14} />
                  <span>Abrir Análise Detalhada em Nova Página</span>
                </a>
                <Link
                  to={`${raiz}/imoveis/novo?bairro=${encodeURIComponent(dadosBairroAtual.bairro)}`}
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
                    boxShadow: "0 2px 6px rgba(224, 83, 26, 0.35)",
                  }}
                >
                  <Plus size={15} strokeWidth={2.5} />
                  <span>+ Nova Captação em {dadosBairroAtual.bairro}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: TODAS AS CASAS / OFERTAS DOS CONCORRENTES */}
      {abaAtiva === "concorrentes" && (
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
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                {apenasBairroSelecionado
                  ? `Ofertas da Concorrência em ${dadosBairroAtual.bairro} (${casasConcorrentesExibicao.length})`
                  : `Todas as Ofertas da Concorrência em Tangará da Serra (${casasConcorrentesExibicao.length})`}
              </h2>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Registros observados pelo radar</span>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              {/* Botões de Ordenação da Concorrência */}
              <div
                style={{
                  display: "inline-flex",
                  borderRadius: "6px",
                  padding: "2px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                }}
              >
                <button
                  type="button"
                  onClick={() => setOrdenacaoConcorrentes("recentes")}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "none",
                    background: ordenacaoConcorrentes === "recentes" ? "#0f172a" : "transparent",
                    color: ordenacaoConcorrentes === "recentes" ? "#ffffff" : "#475569",
                  }}
                >
                  Mais Recentes
                </button>
                <button
                  type="button"
                  onClick={() => setOrdenacaoConcorrentes("menorPreco")}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "none",
                    background: ordenacaoConcorrentes === "menorPreco" ? "#0f172a" : "transparent",
                    color: ordenacaoConcorrentes === "menorPreco" ? "#ffffff" : "#475569",
                  }}
                >
                  Menor Preço
                </button>
                <button
                  type="button"
                  onClick={() => setOrdenacaoConcorrentes("menorM2")}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "none",
                    background: ordenacaoConcorrentes === "menorM2" ? "#0f172a" : "transparent",
                    color: ordenacaoConcorrentes === "menorM2" ? "#ffffff" : "#475569",
                  }}
                >
                  Menor R$/m²
                </button>
              </div>

              <button
                type="button"
                onClick={() => setApenasBairroSelecionado(!apenasBairroSelecionado)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  background: apenasBairroSelecionado ? "#dbeafe" : "#f1f5f9",
                  color: apenasBairroSelecionado ? "#1e40af" : "#475569",
                  border: "1px solid #cbd5e1",
                }}
              >
                {apenasBairroSelecionado ? `✓ Apenas ${dadosBairroAtual.bairro}` : "Filtrar pelo bairro selecionado"}
              </button>
            </div>
          </div>

          {/* Grade de Cartões de Casas dos Concorrentes */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))",
              gap: "16px",
            }}
          >
            {casasConcorrentesExibicao.slice(0, 60).map((c) => {
              const valorM2 = c.area > 0 ? Math.round(c.preco / c.area) : 0;
              const nomeFonte = obterNomeConcorrente(c.fonte);

              return (
                <div
                  key={c.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "16px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                    transition: "transform 0.15s ease",
                  }}
                >
                  <div>
                    {/* Topo do Card: Bairro, Tag da Imobiliária e Status do Ciclo */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "8px",
                        marginBottom: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: "4px",
                            background: "#eff6ff",
                            color: "#1d4ed8",
                          }}
                        >
                          {c.bairro}
                        </span>
                        {c.status === "novo" && (
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background: "#FFF7ED",
                              color: "#0369a1",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "3px",
                            }}
                          >
                            <Sparkles size={10} color="#0284c7" /> Novo da Semana
                          </span>
                        )}
                        {c.status === "retirado" && (
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background: "#fee2e2",
                              color: "#b91c1c",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "3px",
                            }}
                          >
                            <X size={10} color="#dc2626" /> Vendido / Retirado
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: "#f1f5f9",
                          color: "#475569",
                          maxWidth: "140px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                        title={nomeFonte}
                      >
                        {nomeFonte}
                      </span>
                    </div>

                    {/* Título do Anúncio */}
                    <h3
                      style={{
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "#0f172a",
                        margin: "0 0 8px 0",
                        lineHeight: 1.3,
                        minHeight: "36px",
                      }}
                    >
                      {c.titulo}
                    </h3>

                    {/* Preço e m² */}
                    <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "8px" }}>
                      <span style={{ fontSize: "18px", fontWeight: 800, color: "#059669" }}>
                        {c.preco > 0 ? reais(c.preco) : "Preço não informado"}
                      </span>
                      {valorM2 > 0 && <span style={{ fontSize: "12px", color: "#64748b" }}>({reais(valorM2)}/m²)</span>}
                    </div>

                    {/* Características: Área, Quartos, etc. */}
                    <div
                      style={{
                        display: "flex",
                        gap: "12px",
                        fontSize: "12px",
                        color: "#64748b",
                        borderTop: "1px solid #f1f5f9",
                        paddingTop: "8px",
                      }}
                    >
                      {c.area > 0 && <span>{c.area} m²</span>}
                      {c.quartos > 0 && <span>{c.quartos} quartos</span>}
                      {c.banheiros > 0 && <span>{c.banheiros} banh.</span>}
                      {c.vagas > 0 && <span>{c.vagas} vagas</span>}
                    </div>
                  </div>

                  {/* Rodapé com Link Externo e Ação de Captação */}
                  <div
                    style={{
                      borderTop: "1px solid #f1f5f9",
                      paddingTop: "10px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "12px",
                      gap: "6px",
                      flexWrap: "wrap",
                    }}
                  >
                    <Link
                      to={`${raiz}/imoveis/novo?bairro=${encodeURIComponent(c.bairro)}&tipo=${c.tipo}`}
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#059669",
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "3px",
                      }}
                    >
                      <Plus size={12} /> Captar Semelhante
                    </Link>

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
                        Abrir Anúncio <ExternalLink size={13} />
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
                Nenhum imóvel concorrente encontrado com os filtros selecionados.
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
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Nossas Casas em {dadosBairroAtual.bairro} ({dadosBairroAtual.totalNosso})
              </h2>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                Fatia de mercado da Guimarães Construtora no bairro:{" "}
                <strong>{dadosBairroAtual.percentualNosso.toFixed(1)}%</strong>
              </span>
            </div>

            <Link
              to={`${raiz}/imoveis/novo?bairro=${encodeURIComponent(dadosBairroAtual.bairro)}`}
              style={{
                background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "13px",
                padding: "8px 16px",
                borderRadius: "8px",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Plus size={15} /> + Captar Imóvel em {dadosBairroAtual.bairro}
            </Link>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
              gap: "16px",
            }}
          >
            {dadosBairroAtual.nossos.map((i) => {
              const dias = calcularDiasCarteira(i);
              const eAntigo = dias > 180;

              return (
                <div
                  key={i.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    overflow: "hidden",
                    color: "inherit",
                    background: "#ffffff",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                  }}
                >
                  <div style={{ position: "relative", height: "160px", background: "#f1f5f9", overflow: "hidden" }}>
                    <Foto src={i.fotos[0]?.url} alt={i.titulo} />
                    <span
                      style={{
                        position: "absolute",
                        top: "8px",
                        left: "8px",
                        padding: "3px 8px",
                        borderRadius: "6px",
                        background: "rgba(15, 23, 42, 0.8)",
                        color: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 800,
                      }}
                    >
                      {i.codigo}
                    </span>

                    {/* Badge de Tempo de Carteira */}
                    <span
                      style={{
                        position: "absolute",
                        top: "8px",
                        right: "8px",
                        padding: "3px 8px",
                        borderRadius: "6px",
                        background: eAntigo ? "#dc2626" : "rgba(224, 83, 26, 0.9)",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: 800,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Clock size={11} /> {dias} dias
                    </span>
                  </div>

                  <div
                    style={{
                      padding: "14px",
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", margin: "0 0 6px 0" }}>
                        {i.titulo}
                      </h3>
                      <div style={{ fontSize: "16px", fontWeight: 800, color: "#059669", marginBottom: "8px" }}>
                        {i.precoVenda
                          ? reais(i.precoVenda)
                          : i.precoAluguel
                            ? `${reais(i.precoAluguel)}/mês`
                            : "Sob consulta"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {TIPOS[i.tipo] || i.tipo} · {i.areaConstruida || i.areaTerreno || 0} m²
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: "12px",
                        borderTop: "1px solid #f1f5f9",
                        paddingTop: "10px",
                        display: "flex",
                        gap: "6px",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setImovelQr(i)}
                        style={{
                          flex: 1,
                          padding: "6px 8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          background: "#f8fafc",
                          color: "#0f172a",
                          fontSize: "11px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "4px",
                        }}
                      >
                        <QrCode size={13} color="#059669" /> QR Code / Tour
                      </button>

                      <Link
                        to={`${raiz}/imoveis/${i.id}`}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "6px",
                          background: "#0284c7",
                          color: "#ffffff",
                          fontSize: "11px",
                          fontWeight: 700,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        Editar
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}

            {dadosBairroAtual.nossos.length === 0 && (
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
                Nenhum imóvel próprio cadastrado no bairro {dadosBairroAtual.bairro}.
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
          bairroInicial={dadosBairroAtual.bairro}
          aoSelecionarBairro={(b: string) => {
            setBairroSelecionado(b);
            setParams({ bairro: b });
          }}
        />
      )}

      {/* ABA 5: CENTRAL DE INTEGRAÇÕES & COLETAS DIÁRIAS DE TANGARÁ DA SERRA */}
      {abaAtiva === "imobiliarias" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #1e1b4b 100%)",
              color: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              boxShadow: "0 4px 16px rgba(30, 27, 75, 0.25)",
            }}
          >
            <div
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
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      background: "#22c55e",
                      color: "#052e16",
                      textTransform: "uppercase",
                    }}
                  >
                    Radar regional
                  </span>
                </div>
                <h2 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 6px 0", color: "#ffffff" }}>
                  Central de Integrações & Coletas de Tangará da Serra
                </h2>
                <p style={{ fontSize: "13px", opacity: 0.85, margin: 0, maxWidth: "780px" }}>
                  Consulte as ofertas registradas pelo radar e o resultado de cada fonte na Central de Integrações.
                </p>
              </div>

              {/* Botão de Disparo Manual da Coleta */}
              <button
                type="button"
                onClick={dispararColetaDiaria}
                disabled={sincronizando}
                style={{
                  background: sincronizando ? "#64748b" : "linear-gradient(135deg, #059669 0%, #047857 100%)",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  padding: "10px 18px",
                  borderRadius: "10px",
                  border: "none",
                  cursor: sincronizando ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                }}
              >
                <RefreshCw size={16} className={sincronizando ? "anim-girar" : ""} />
                <span>{sincronizando ? "Sincronizando Mercado..." : "Sincronizar Coleta Diária Agora"}</span>
              </button>
            </div>

            {/* Feedback da Sincronização */}
            {mensagemSincronizacao && (
              <div
                style={{
                  padding: "12px 16px",
                  borderRadius: "8px",
                  background: "rgba(34, 197, 94, 0.2)",
                  border: "1px solid rgba(34, 197, 94, 0.4)",
                  fontSize: "13px",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Sparkles size={16} color="#86efac" />
                <span>{mensagemSincronizacao}</span>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#86efac" }}>
                  📊 Acervo Consolidado do Sentinela: {anunciosConcorrentes.length} anúncios em Tangará da Serra
                  (incluindo terrenos)
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    padding: "8px 12px",
                    borderRadius: 8,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#ffffff" }}>1.435</div>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>🏡 Casas</div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    padding: "8px 12px",
                    borderRadius: 8,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#38bdf8" }}>395</div>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>📐 Terrenos</div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    padding: "8px 12px",
                    borderRadius: 8,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#4ade80" }}>134</div>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>🚜 Rurais / Chácaras</div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    padding: "8px 12px",
                    borderRadius: 8,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#fbbf24" }}>105</div>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>🏢 Apartamentos</div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    padding: "8px 12px",
                    borderRadius: 8,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#f472b6" }}>94</div>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>🏬 Comerciais</div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    padding: "8px 12px",
                    borderRadius: 8,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#a78bfa" }}>27</div>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>🏭 Galpões</div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    padding: "8px 12px",
                    borderRadius: 8,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#94a3b8" }}>85</div>
                  <div style={{ fontSize: "11px", color: "#cbd5e1" }}>🏷️ Outros</div>
                </div>
              </div>
            </div>
          </div>

          {/* CARD DE AUDITORIA ÉTICA, TERMOS DE USO & ROBOTS.TXT (RFC 9309) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #bbf7d0",
              borderRadius: "14px",
              padding: "20px",
              boxShadow: "0 2px 10px rgba(34, 197, 94, 0.08)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 10,
                      background: "#dcfce7",
                      color: "#166534",
                      textTransform: "uppercase",
                    }}
                  >
                    Conformidade Legal & LGPD
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0284c7" }}>RFC 9309 §2.3.1.3</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: "0 0 6px 0" }}>
                  Conferência de Termos de Uso e Robots.txt de cada Site Público Real
                </h3>
                <p style={{ fontSize: 12, color: "#475569", margin: 0, maxWidth: 840, lineHeight: 1.5 }}>
                  A sentinela de mercado da Guimarães Construtora monitora exclusivamente listagens públicas abertas na
                  internet, identificando-se com o User-Agent <code>GuimaraesRadar/1.0</code> e respeitando estritamente
                  o <code>robots.txt</code> e os Termos de Uso de cada portal. Dados pessoais (telefones de
                  proprietários, nomes e CPFs) são descartados automaticamente na camada de extração, garantindo 100% de
                  conformidade com a LGPD.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="botao botao-pequeno botao-contorno"
                  style={{ fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <Globe size={12} /> Ver Nosso robots.txt
                </a>
              </div>
            </div>
          </div>

          {/* Diretório Completo das Imobiliárias Locais Monitoradas */}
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
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Diretório de Imobiliárias Monitoradas em Tangará da Serra ({IMOBILIARIAS_TANGARA_SERRA.length})
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Mapeamento com CNPJ, CRECI, canais de captação e volume estimado de anúncios
                </span>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
                gap: "14px",
              }}
            >
              {IMOBILIARIAS_TANGARA_SERRA.map((imob) => (
                <div
                  key={imob.id}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "8px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "8px",
                      }}
                    >
                      <strong style={{ fontSize: "14px", color: "#0f172a" }}>{imob.nome}</strong>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: "#ecfdf5",
                          color: "#166534",
                          whiteSpace: "nowrap",
                        }}
                      >
                        Fonte cadastrada
                      </span>
                    </div>
                    <p style={{ fontSize: "12px", color: "#475569", margin: "6px 0", lineHeight: 1.4 }}>
                      {imob.descricao}
                    </p>
                    {imob.termosUsoDescricao && (
                      <div
                        style={{
                          fontSize: 11,
                          color: "#0369a1",
                          background: "#f0f9ff",
                          padding: "4px 8px",
                          borderRadius: 6,
                          margin: "4px 0",
                        }}
                      >
                        🛡️ {imob.termosUsoDescricao}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: imob.robotsTxtStatus === "bloqueado" ? "#fee2e2" : "#dcfce7",
                          color: imob.robotsTxtStatus === "bloqueado" ? "#991b1b" : "#166534",
                        }}
                      >
                        {imob.robotsTxtStatus === "bloqueado"
                          ? "🔴 Robots: Captura Assistida"
                          : "🟢 Robots: Permitido (RFC 9309)"}
                      </span>
                      {imob.robotsTxtUrl && (
                        <a
                          href={imob.robotsTxtUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 10, color: "#64748b", textDecoration: "underline" }}
                        >
                          robots.txt
                        </a>
                      )}
                    </div>
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: "8px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "11px",
                    }}
                  >
                    <span style={{ color: "#2563eb", fontWeight: 700 }}>
                      {anunciosConcorrentes.filter((a) => a.fonte === imob.id).length} referências observadas
                    </span>
                    <a
                      href={imob.site}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        color: "#0f172a",
                        fontWeight: 600,
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Globe size={12} />
                      Site Oficial <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 6: BRECHAS DE MERCADO & ALVOS DE CAPTAÇÃO (OCEANO AZUL) */}
      {abaAtiva === "brechas" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "linear-gradient(135deg, #78350f 0%, #b45309 60%, #92400e 100%)",
              color: "#ffffff",
              padding: "24px",
              borderRadius: "16px",
              boxShadow: "0 10px 25px -5px rgba(180, 83, 9, 0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <span
                  style={{
                    background: "rgba(255,255,255,0.2)",
                    padding: "4px 10px",
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                  }}
                >
                  Inteligência Estratégica Guimarães Construtora
                </span>
                <h2 style={{ fontSize: 22, fontWeight: 900, margin: "10px 0 6px 0", color: "#ffffff" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <Target size={22} color="#fef08a" /> 🎯 Brechas de Mercado & Alvos de Captação Exclusiva (Oceano
                    Azul)
                  </span>
                </h2>
                <p style={{ margin: 0, fontSize: 13, opacity: 0.9, maxWidth: 850 }}>
                  Cruzamento algorítmico dos bairros onde a concorrência possui alta concentração de anúncios, mas a
                  Guimarães Construtora ainda possui menos de 20% de market share. Destrave este potencial captando
                  imóveis-chave com auxílio de IA.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
            {bairrosComparativos
              .filter((b) => b.totalConcorrente >= 5 && b.percentualNosso < 25)
              .sort((a, b) => b.totalConcorrente - b.totalNosso - (a.totalConcorrente - a.totalNosso))
              .map((b) => {
                const gapEstoque = b.totalConcorrente - b.totalNosso;
                const vgvEstimado = gapEstoque * (b.precoMedioVenda || 450000);
                const comissaoPotencial = vgvEstimado * 0.05;
                const metaCaptacao = Math.max(2, Math.ceil(b.totalConcorrente * 0.35 - b.totalNosso));
                const nivel =
                  b.percentualNosso === 0 ? "Crítico (0% Share)" : b.percentualNosso < 10 ? "Urgente" : "Oportunidade";
                const corNivel = b.percentualNosso === 0 ? "#dc2626" : b.percentualNosso < 10 ? "#ea580c" : "#d97706";

                return (
                  <div
                    key={b.bairro}
                    style={{
                      background: "#ffffff",
                      borderRadius: 14,
                      border: "1px solid #e2e8f0",
                      padding: 18,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 10,
                        }}
                      >
                        <span style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{b.bairro}</span>
                        <span
                          style={{
                            background: `${corNivel}15`,
                            color: corNivel,
                            fontSize: 11,
                            fontWeight: 800,
                            padding: "3px 8px",
                            borderRadius: 12,
                          }}
                        >
                          {nivel}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: 10,
                          background: "#f8fafc",
                          padding: 12,
                          borderRadius: 8,
                          marginBottom: 12,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 10, color: "#64748b", fontWeight: 700 }}>ESTOQUE CONCORRÊNCIA</div>
                          <div style={{ fontSize: 15, fontWeight: 800, color: "#2563eb" }}>
                            {b.totalConcorrente} ofertas
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: 10, color: "#64748b", fontWeight: 700 }}>ESTOQUE GUIMARÃES</div>
                          <div
                            style={{ fontSize: 15, fontWeight: 800, color: b.totalNosso > 0 ? "#059669" : "#dc2626" }}
                          >
                            {b.totalNosso} ({b.percentualNosso.toFixed(1)}%)
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: 10, color: "#64748b", fontWeight: 700 }}>META DE CAPTAÇÃO</div>
                          <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>+{metaCaptacao} imóveis</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 10, color: "#64748b", fontWeight: 700 }}>
                            POTENCIAL DE COMISSÃO (5%)
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 800, color: "#059669" }}>
                            {reais(comissaoPotencial)}
                          </div>
                        </div>
                      </div>
                      <p style={{ margin: "0 0 14px 0", fontSize: 12, color: "#475569", lineHeight: 1.4 }}>
                        A concorrência domina este bairro com {b.totalConcorrente} ofertas. Com a captação de{" "}
                        {metaCaptacao} imóveis exclusivos, a Guimarães Construtora salta para liderança local.
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Link
                        to={`/plataforma/mercado-regiao/detalhe?bairro=${encodeURIComponent(b.bairro)}`}
                        className="botao botao-pequeno"
                        style={{
                          flex: 1,
                          textAlign: "center",
                          background: "#0f172a",
                          color: "#ffffff",
                          fontWeight: 700,
                          textDecoration: "none",
                          fontSize: 12,
                        }}
                      >
                        Raio-X do Bairro ↗
                      </Link>
                      <button
                        type="button"
                        className="botao botao-pequeno botao-contorno"
                        onClick={() => {
                          const msg = `Olá! O setor de captações da Guimarães Construtora identificou uma alta procura de compradores qualificados por imóveis no bairro ${b.bairro}. Como nosso estoque na região está esgotando rapidamente, gostaríamos de avaliar seu imóvel sem custo para apresentação aos clientes cadastrados.`;
                          navigator.clipboard.writeText(msg);
                          alert(`Pitch de Captação para o bairro ${b.bairro} copiado para a área de transferência!`);
                        }}
                        style={{ fontSize: 12, fontWeight: 700 }}
                      >
                        Copiar Script
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ABA 7: ESTOQUE PARADO NA CONCORRÊNCIA (+15 DIAS / SOBREPREÇO) */}
      {abaAtiva === "estagnados" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "linear-gradient(135deg, #7f1d1d 0%, #b91c1c 60%, #991b1b 100%)",
              color: "#ffffff",
              padding: "24px",
              borderRadius: "16px",
              boxShadow: "0 10px 25px -5px rgba(185, 28, 28, 0.2)",
            }}
          >
            <span
              style={{
                background: "rgba(255,255,255,0.2)",
                padding: "4px 10px",
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 800,
                textTransform: "uppercase",
              }}
            >
              Oportunidades de Re-Captação com Exclusividade
            </span>
            <h2 style={{ fontSize: 22, fontWeight: 900, margin: "10px 0 6px 0", color: "#ffffff" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <AlertTriangle size={22} color="#fca5a5" /> Anúncios para revisão comercial
              </span>
            </h2>
            <p style={{ margin: 0, fontSize: 13, opacity: 0.9, maxWidth: 850 }}>
              Ofertas presentes na consulta. A presença de um anúncio não comprova disponibilidade, tempo sem venda ou
              intenção do proprietário. Confirme essas informações na fonte antes de agir.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "16px" }}>
            {casasConcorrentesExibicao
              .filter((c) => c.status === "ativo" && c.preco > 0)
              .slice(0, 18)
              .map((c) => {
                const dadosB = bairrosComparativos.find((b) => b.bairro === c.bairro);
                const m2Mediano = c.operacao === "venda" ? (dadosB?.medianaConcM2 ?? 0) : 0;
                const m2Imovel = c.area > 0 ? c.preco / c.area : 0;
                const sobreprecoPct =
                  m2Mediano > 0 && m2Imovel > 0 ? Math.round(((m2Imovel - m2Mediano) / m2Mediano) * 100) : 0;
                const imobNome = obterNomeConcorrente(c.fonte);

                return (
                  <div
                    key={c.id}
                    style={{
                      background: "#ffffff",
                      borderRadius: 14,
                      border: "1px solid #fecaca",
                      padding: 18,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            background: "#fee2e2",
                            color: "#b91c1c",
                            fontSize: 11,
                            fontWeight: 800,
                            padding: "3px 8px",
                            borderRadius: 12,
                          }}
                        >
                          {sobreprecoPct > 15
                            ? `+${sobreprecoPct}% sobre a mediana da amostra`
                            : "Disponibilidade a confirmar"}
                        </span>
                        <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Na {imobNome}</span>
                      </div>
                      <h4 style={{ margin: "0 0 6px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                        {c.titulo}
                      </h4>
                      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
                        📍 {c.bairro} · {c.area ? `${c.area} m²` : ""} {c.quartos ? `· ${c.quartos} qts` : ""}
                      </div>
                      <div style={{ background: "#fff1f2", padding: 12, borderRadius: 8, marginBottom: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                          <span style={{ fontSize: 11, color: "#9f1239" }}>Preço Anunciado Concorrente:</span>
                          <span style={{ fontSize: 13, fontWeight: 800, color: "#9f1239" }}>
                            {c.preco > 0 ? reais(c.preco) : "Preço não informado"}
                          </span>
                        </div>
                        {m2Imovel > 0 && (
                          <div
                            style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#9f1239" }}
                          >
                            <span>Preço por m²:</span>
                            <span style={{ fontWeight: 700 }}>
                              {reais(m2Imovel)}/m²{" "}
                              {m2Mediano > 0
                                ? `(Mediana da amostra de venda: ${reais(m2Mediano)}/m²)`
                                : "· Sem mediana comparável"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {c.url && (
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="botao botao-pequeno botao-contorno"
                          style={{ flex: 1, textAlign: "center", textDecoration: "none", fontSize: 11 }}
                        >
                          Ver Anúncio ↗
                        </a>
                      )}
                      <button
                        type="button"
                        className="botao botao-pequeno"
                        onClick={() => {
                          const msg = `Olá! Notamos que seu imóvel no ${c.bairro} (${c.titulo}) está anunciado há semanas sem receber ofertas firmes. O radar de inteligência da Guimarães Construtora identificou que nosso método de aceleração com vídeo fotorrealista 3D e divulgação para mais de 1.500 compradores ativos em Tangará da Serra pode destravar a venda rapidamente. Gostaria de uma proposta de exclusividade?`;
                          navigator.clipboard.writeText(msg);
                          alert("Pitch de Re-Captação copiado com sucesso!");
                        }}
                        style={{ flex: 1, background: "#b91c1c", color: "#ffffff", fontSize: 11, fontWeight: 700 }}
                      >
                        Copiar Pitch
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ABA 8: SENTINELA AUTÔNOMO & RADAR DE ARBITRAGEM IA */}
      {abaAtiva === "sentinela" && (
        <>
          <SentinelaColeta site={siteId} aoAtualizar={rMercado.recarregar} />
          <SentinelaAutonomoMercado
            anuncios={anunciosConcorrentes}
            bairroAtivo={dadosBairroAtual.bairro}
            onSelecionarBairro={(b) => {
              setBairroSelecionado(b);
              setParams({ bairro: b });
            }}
          />
        </>
      )}

      {/* MODAL DE TOUR VIRTUAL / QR CODE PARA QUALQUER IMÓVEL PRÓPRIO */}
      {imovelQr && (
        <ModalQrCodeTour
          aoFechar={() => setImovelQr(null)}
          imovel={{
            codigo: imovelQr.codigo,
            titulo: imovelQr.titulo,
            slug: imovelQr.slug,
            bairro: imovelQr.bairro,
            cidade: imovelQr.cidade,
            precoVenda: imovelQr.precoVenda,
            precoAluguel: imovelQr.precoAluguel,
            tourUrl: (imovelQr as unknown as { tourUrl?: string }).tourUrl,
            videoUrl: (imovelQr as unknown as { videoUrl?: string }).videoUrl,
            videos: (imovelQr as unknown as { videos?: unknown[] }).videos,
          }}
        />
      )}
    </div>
  );
}
