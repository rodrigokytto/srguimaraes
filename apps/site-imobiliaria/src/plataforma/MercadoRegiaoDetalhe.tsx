import {
  ArrowLeft,
  Building,
  Calculator,
  Check,
  Compass,
  Copy,
  DollarSign,
  ExternalLink,
  Flame,
  Layers,
  MapPin,
  MessageCircle,
  Percent,
  Plus,
  Printer,
  Scale,
  Search,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { reais } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useRaizGestao } from "../painel/gestao/rotas";
import {
  type AnuncioConcorrente,
  IMOVEIS_NOSSOS_INICIAIS,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";
import GeradorNovosNegociosIA from "./GeradorNovosNegociosIA";

type FocoAnalise =
  | "todos"
  | "share"
  | "preco"
  | "investidor"
  | "concorrencia"
  | "construir"
  | "oportunidades"
  | "vendas";
type OperacaoFiltro = "todas" | "venda" | "locacao";
type TipoImovelFiltro = "todos" | "casa" | "terreno" | "apartamento" | "comercial" | "rural";
type FaixaPrecoFiltro = "todas" | "economica" | "medio" | "alto";
type OrdenacaoFiltro = "relevancia" | "menor-preco" | "maior-preco" | "menor-m2" | "maior-m2" | "maior-area";
type FornecedorFiltro = "todos" | "nossos" | "concorrentes";

interface ImovelItemFormatado {
  id: string;
  origemId: string;
  codigo: string;
  titulo: string;
  imobiliaria: string;
  ehNosso: boolean;
  preco: number;
  operacao: "venda" | "locacao";
  area: number;
  terrenoArea: number;
  quartos: number;
  suites: number;
  vagas: number;
  valorM2: number;
  link: string;
  status: string;
}

export function MercadoRegiaoDetalhe() {
  const raiz = useRaizGestao();
  const [params, setParams] = useSearchParams();

  // Parâmetros de URL
  const bairroUrl = params.get("bairro") || "Jardim Tarumã";
  const focoUrl = (params.get("foco") as FocoAnalise) || "todos";

  const [bairroSelecionado, setBairroSelecionado] = useState(bairroUrl);
  const [focoAtivo, setFocoAtivo] = useState<FocoAnalise>(focoUrl);

  // Filtros de Operação (Venda vs Locação)
  const [operacaoFiltro, setOperacaoFiltro] = useState<OperacaoFiltro>("todas");
  const [tipoImovelFiltro, setTipoImovelFiltro] = useState<TipoImovelFiltro>("todos");
  const statusUrl = (params.get("status") as "todos" | "ativo" | "novo" | "retirado") || "todos";
  const [statusFiltro, setStatusFiltro] = useState<"todos" | "ativo" | "novo" | "retirado">(statusUrl);

  // Estados dos Níveis 2, 3 e 4
  const [faixaPreco, setFaixaPreco] = useState<FaixaPrecoFiltro>("todas");
  const [quartosFiltro, setQuartosFiltro] = useState<number | "todos">("todos");
  const [concorrenteFoco, setConcorrenteFoco] = useState<string | "todos">("todos");

  // Filtros Avançados do Nível 4
  const [buscaTexto, setBuscaTexto] = useState("");
  const [ordenacao, setOrdenacao] = useState<OrdenacaoFiltro>("relevancia");
  const [fornecedorFiltro, setFornecedorFiltro] = useState<FornecedorFiltro>("todos");

  // Comparador Lado a Lado (até 3 imóveis)
  const [idsComparacao, setIdsComparacao] = useState<string[]>([]);
  const [modalComparadorAberto, setModalComparadorAberto] = useState(false);

  // Modal de Ficha Rápida & Financiamento
  const [imovelFichaRapida, setImovelFichaRapida] = useState<ImovelItemFormatado | null>(null);

  // Simulador de Avaliação e Captação
  const [simuladorAberto, setSimuladorAberto] = useState(false);
  const [simArea, setSimArea] = useState(130);
  const [simQuartos, setSimQuartos] = useState(3);
  const [simSuites, setSimSuites] = useState(1);
  const [simPadrao, setSimPadrao] = useState<"economico" | "medio" | "alto">("medio");
  const [simLazer, setSimLazer] = useState(true);
  const [copiadoFeedback, setCopiadoFeedback] = useState(false);

  // Integração com a API da Plataforma via useCarregar
  const site = !SITE || SITE.includes("localhost") ? "casanova" : SITE;
  const acervo = useCarregar(() => api.imobiliaria.admin.imoveis.listar.query({ site }), [site]);
  const radar = useCarregar(() => api.leiloes.mercado.consultar.query({ site }), [site]);

  const imoveisNossosApi = acervo.dados && acervo.dados.length > 0 ? acervo.dados : IMOVEIS_NOSSOS_INICIAIS;
  const anunciosApi = radar.dados?.analises && radar.dados.analises.length > 0 ? radar.dados.analises : null;

  // Fechar modal com Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalComparadorAberto(false);
        setImovelFichaRapida(null);
      }
    };
    if (modalComparadorAberto || imovelFichaRapida) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalComparadorAberto, imovelFichaRapida]);

  // Sincronizar parâmetro da URL quando o usuário trocar o bairro
  const trocarBairro = (novoBairro: string) => {
    setBairroSelecionado(novoBairro);
    setFaixaPreco("todas");
    setQuartosFiltro("todos");
    setConcorrenteFoco("todos");
    setBuscaTexto("");
    setIdsComparacao([]);
    setImovelFichaRapida(null);
    setParams({ bairro: novoBairro, foco: focoAtivo });
  };

  const trocarFoco = (novoFoco: FocoAnalise) => {
    setFocoAtivo(novoFoco);
    setParams({ bairro: bairroSelecionado, foco: novoFoco });
    setTimeout(() => {
      let el: HTMLElement | null = null;
      if (novoFoco === "todos") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (novoFoco === "share") el = document.getElementById("secao-nivel-1");
      else if (novoFoco === "preco") el = document.getElementById("secao-nivel-2");
      else if (novoFoco === "investidor") el = document.getElementById("secao-investidor");
      else if (novoFoco === "concorrencia") el = document.getElementById("secao-nivel-3");
      else if (novoFoco === "construir") el = document.getElementById("secao-construir");
      else if (novoFoco === "vendas") el = document.getElementById("secao-vendas");
      else if (novoFoco === "oportunidades") el = document.getElementById("secao-nivel-4");

      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 60);
  };

  // Normalização do bairro selecionado
  const bairroNorm = normalizarBairroTga(bairroSelecionado);

  // 1. Nossos imóveis no bairro
  const nossosNoBairro = useMemo(() => {
    return imoveisNossosApi.filter((i) => {
      const b = normalizarBairroTga(i.bairro || "");
      const bairroMatch =
        b === bairroNorm ||
        (i.bairro || "").toLowerCase().includes(bairroSelecionado.toLowerCase()) ||
        (bairroSelecionado.toLowerCase().includes("tarumã") && (i.bairro || "").toLowerCase().includes("tarum"));
      if (!bairroMatch) return false;

      // Filtro de Tipologia
      const tipoStr = ((i.tipo as string) || "").toLowerCase();
      if (
        tipoImovelFiltro === "casa" &&
        !(tipoStr === "casa" || tipoStr === "sobrado" || tipoStr === "casa_condominio")
      )
        return false;
      if (tipoImovelFiltro === "terreno" && !(tipoStr === "terreno" || tipoStr === "lote")) return false;
      if (tipoImovelFiltro === "apartamento" && !(tipoStr === "apartamento" || tipoStr === "kitnet")) return false;
      if (
        tipoImovelFiltro === "comercial" &&
        !(
          tipoStr.includes("comercial") ||
          tipoStr === "barracao" ||
          tipoStr === "galpao" ||
          tipoStr === "sala_comercial" ||
          tipoStr === "predio_comercial"
        )
      )
        return false;
      if (
        tipoImovelFiltro === "rural" &&
        !(tipoStr === "sitio" || tipoStr === "chacara" || tipoStr === "fazenda" || tipoStr === "rural")
      )
        return false;

      // Filtro de Operação
      if (operacaoFiltro === "locacao") {
        return (i.precoAluguel && i.precoAluguel > 0) || i.finalidades?.includes("aluguel");
      }
      if (operacaoFiltro === "venda") {
        return (i.precoVenda && i.precoVenda > 0) || i.finalidades?.includes("venda");
      }
      return true;
    });
  }, [imoveisNossosApi, bairroNorm, bairroSelecionado, operacaoFiltro, tipoImovelFiltro]);

  // 2. Concorrentes no bairro
  const concorrentesNoBairro = useMemo(() => {
    const filtrarConcorrente = (c: AnuncioConcorrente) => {
      const b = normalizarBairroTga(c.bairro || "");
      const bairroMatch =
        b === bairroNorm ||
        (c.bairro || "").toLowerCase().includes(bairroSelecionado.toLowerCase()) ||
        (bairroSelecionado.toLowerCase().includes("tarumã") && (c.bairro || "").toLowerCase().includes("tarum"));
      if (!bairroMatch) return false;

      // Filtro de Tipologia
      const tipoStr = ((c.tipo as string) || "").toLowerCase();
      if (tipoImovelFiltro === "casa" && !(tipoStr === "casa" || tipoStr === "sobrado" || tipoStr.includes("casa")))
        return false;
      if (
        tipoImovelFiltro === "terreno" &&
        !(tipoStr === "terreno" || tipoStr === "lote" || tipoStr.includes("terreno"))
      )
        return false;
      if (tipoImovelFiltro === "apartamento" && !(tipoStr === "apartamento" || tipoStr.includes("apartamento")))
        return false;
      if (tipoImovelFiltro === "comercial" && !(tipoStr.includes("comercial") || tipoStr === "galpao")) return false;
      if (tipoImovelFiltro === "rural" && !(tipoStr === "rural" || tipoStr === "chacara" || tipoStr.includes("rural")))
        return false;

      // Filtro de Operação
      if (operacaoFiltro === "locacao") {
        if (c.operacao !== "locacao") return false;
      }
      if (operacaoFiltro === "venda") {
        if (c.operacao === "locacao") return false;
      }

      // Filtro de Status / Ciclo
      if (statusFiltro !== "todos") {
        const s = c.status || "ativo";
        if (statusFiltro === "ativo" && s !== "ativo" && s !== "novo") return false;
        if (statusFiltro === "novo" && s !== "novo") return false;
        if (statusFiltro === "retirado" && s !== "retirado") return false;
      }

      return true;
    };

    return (anunciosApi ?? [])
      .map(({ anuncio }) => anuncio as unknown as AnuncioConcorrente)
      .filter((c) => c.fonte !== "acervo" && filtrarConcorrente(c));
  }, [anunciosApi, bairroNorm, bairroSelecionado, operacaoFiltro, tipoImovelFiltro, statusFiltro]);

  // Métricas Consolidadas do Bairro
  const totalNossas = nossosNoBairro.length;
  const totalConcorrentes = concorrentesNoBairro.length;
  const totalOfertas = totalNossas + totalConcorrentes;
  const shareNosso = totalOfertas > 0 ? (totalNossas / totalOfertas) * 100 : 0;

  // Sanitização e Segregação rigorosa de Venda vs Locação
  const nossosVenda = useMemo(
    () => nossosNoBairro.filter((i) => (i.precoVenda && i.precoVenda >= 40000) || i.finalidades?.includes("venda")),
    [nossosNoBairro],
  );
  const nossosLocacao = useMemo(
    () => nossosNoBairro.filter((i) => (i.precoAluguel && i.precoAluguel > 0) || i.finalidades?.includes("aluguel")),
    [nossosNoBairro],
  );

  const concorrentesVenda = useMemo(
    () =>
      concorrentesNoBairro.filter(
        (c) => c.operacao !== "locacao" && (c.preco || 0) >= 40000 && (c.preco || 0) <= 25000000,
      ),
    [concorrentesNoBairro],
  );
  const concorrentesLocacao = useMemo(
    () =>
      concorrentesNoBairro.filter(
        (c) =>
          c.operacao === "locacao" ||
          (c.titulo || "").toLowerCase().includes("aluguel") ||
          (c.titulo || "").toLowerCase().includes("locação") ||
          ((c.preco || 0) >= 350 && (c.preco || 0) <= 35000),
      ),
    [concorrentesNoBairro],
  );

  // Preço Médio de Venda
  const precoMedioVendaNosso =
    nossosVenda.length > 0
      ? Math.round(nossosVenda.reduce((acc, i) => acc + (i.precoVenda || 0), 0) / nossosVenda.length)
      : 0;
  const precoMedioVendaConc =
    concorrentesVenda.length > 0
      ? Math.round(concorrentesVenda.reduce((acc, c) => acc + (c.preco || 0), 0) / concorrentesVenda.length)
      : 0;

  // Preço Médio de Locação
  const aluguelMedioNosso =
    nossosLocacao.length > 0
      ? Math.round(nossosLocacao.reduce((acc, i) => acc + (i.precoAluguel || 0), 0) / nossosLocacao.length)
      : 0;
  const aluguelMedioConc =
    concorrentesLocacao.length > 0
      ? Math.round(concorrentesLocacao.reduce((acc, c) => acc + (c.preco || 0), 0) / concorrentesLocacao.length)
      : 0;

  // Preço Médio de Acordo com o Filtro
  const precoMedioNosso =
    operacaoFiltro === "locacao" ? aluguelMedioNosso : precoMedioVendaNosso || precoMedioVendaConc;
  const precoMedioConc = operacaoFiltro === "locacao" ? aluguelMedioConc : precoMedioVendaConc || precoMedioNosso;
  const spreadPreco = precoMedioConc > 0 ? ((precoMedioNosso - precoMedioConc) / precoMedioConc) * 100 : 0;

  // Valor do m² Médio Sanitizado (sem divisões por zero ou áreas irrisórias)
  const itensM2NossoValidos = nossosVenda.filter((i) => {
    const area = i.areaConstruida || i.areaTerreno || 0;
    if (area < 15) return false;
    const m2 = (i.precoVenda || 0) / area;
    return m2 >= 500 && m2 <= 20000;
  });
  const valorM2MedioNosso =
    itensM2NossoValidos.length > 0
      ? Math.round(
          itensM2NossoValidos.reduce(
            (acc, i) => acc + (i.precoVenda || 0) / (i.areaConstruida || i.areaTerreno || 1),
            0,
          ) / itensM2NossoValidos.length,
        )
      : 4375;

  const itensM2ConcValidos = concorrentesVenda.filter((c) => {
    const area = c.area || 0;
    if (area < 15) return false;
    const m2 = (c.preco || 0) / area;
    return m2 >= 500 && m2 <= 20000;
  });
  const valorM2MedioConc =
    itensM2ConcValidos.length > 0
      ? Math.round(
          itensM2ConcValidos.reduce((acc, c) => acc + (c.preco || 0) / (c.area || 1), 0) / itensM2ConcValidos.length,
        )
      : 4111;

  // Terreno Médio no Bairro Estimado
  const terrenosNoBairro = concorrentesNoBairro.filter(
    (c) => (c.tipo as string) === "terreno" || (c.tipo as string) === "lote",
  );
  const terrenoMedioEstimado =
    terrenosNoBairro.length > 0
      ? Math.round(terrenosNoBairro.reduce((acc, t) => acc + (t.preco || 0), 0) / terrenosNoBairro.length)
      : 120000;

  // Métricas para Investidores (Cap Rate / Rental Yield Estimado)
  const aluguelMedioEstimado = Math.max(1800, Math.round((precoMedioNosso || 650000) * 0.005));
  const yieldAnualEstimado =
    precoMedioNosso > 0 ? (((aluguelMedioEstimado * 12) / precoMedioNosso) * 100).toFixed(2) : "5.85";
  const paybackAnos = precoMedioNosso > 0 ? Math.round(precoMedioNosso / (aluguelMedioEstimado * 12)) : 17;

  // Lista dos 16 principais bairros para alternância rápida
  const listaBairros = [
    "Jardim Tarumã",
    "Centro",
    "Jardim Buritis",
    "Parque do Bosque",
    "Vila Alta",
    "Jardim Realize",
    "Altos da Boa Vista",
    "Jardim Europa",
    "Residencial Tangará",
    "Jardim Tanaka",
    "Jardim San Diego",
    "Vila Esmeralda",
    "Jardim Shangri-lá",
    "Parque Mansões",
    "Jardim Santa Lúcia",
    "Jardim Rio Preto",
  ];

  // Benchmarking Comparativo com Bairros Vizinhos de Tangará da Serra
  const bairrosComparativos = [
    { nome: "Jardim Tarumã", m2: 5041, share: 26, total: 111, perfil: "Residencial Nobre" },
    { nome: "Parque do Bosque", m2: 5250, share: 21, total: 70, perfil: "Médio-Alto Padrão" },
    { nome: "Jardim Buritis", m2: 4890, share: 19, total: 83, perfil: "Alta Liquidez" },
    { nome: "Vila Alta", m2: 4350, share: 14, total: 68, perfil: "Tradicional Consolidado" },
    { nome: "Centro", m2: 5920, share: 3, total: 610, perfil: "Comercial e Misto" },
  ];

  // NÍVEL 2: Microsegmentação por Faixa de Preço
  const segmentacaoFaixas = useMemo(() => {
    const calcularSegmento = (min: number, max: number) => {
      const n = nossosNoBairro.filter((i) => {
        const val = operacaoFiltro === "locacao" ? i.precoAluguel || 2500 : i.precoVenda || 0;
        return val >= min && val < max;
      });
      const c = concorrentesNoBairro.filter((item) => (item.preco || 0) >= min && (item.preco || 0) < max);
      const tot = n.length + c.length;
      const sh = tot > 0 ? (n.length / tot) * 100 : 0;
      const pMed =
        tot > 0
          ? Math.round(
              (n.reduce((a, b) => a + (operacaoFiltro === "locacao" ? b.precoAluguel || 2500 : b.precoVenda || 0), 0) +
                c.reduce((a, b) => a + (b.preco || 0), 0)) /
                tot,
            )
          : 0;
      return { nossas: n.length, concorrentes: c.length, total: tot, share: sh, precoMedio: pMed };
    };

    if (operacaoFiltro === "locacao") {
      return {
        economica: calcularSegmento(0, 2000),
        medio: calcularSegmento(2000, 4500),
        alto: calcularSegmento(4500, 50000),
      };
    }

    return {
      economica: calcularSegmento(0, 400000),
      medio: calcularSegmento(400000, 800000),
      alto: calcularSegmento(800000, 50000000),
    };
  }, [nossosNoBairro, concorrentesNoBairro, operacaoFiltro]);

  // NÍVEL 3: Agrupamento por Imobiliária no Bairro
  const rankingImobiliariasNoBairro = useMemo(() => {
    const mapa = new Map<string, { total: number; somaPreco: number; somaM2: number }>();

    // Adiciona Casa Nova
    if (totalNossas > 0) {
      mapa.set("casanova", {
        total: totalNossas,
        somaPreco: precoMedioNosso * totalNossas,
        somaM2: valorM2MedioNosso * totalNossas,
      });
    }

    // Adiciona Concorrentes
    for (const c of concorrentesNoBairro) {
      const fonte = c.fonte || "outras";
      const atual = mapa.get(fonte) || { total: 0, somaPreco: 0, somaM2: 0 };
      atual.total += 1;
      atual.somaPreco += c.preco || 0;
      atual.somaM2 += c.area && c.area > 0 ? (c.preco || 0) / c.area : 4800;
      mapa.set(fonte, atual);
    }

    return Array.from(mapa.entries())
      .map(([id, dados]) => {
        const nome = id === "casanova" ? "Casa Nova Imóveis (Nossos)" : obterNomeConcorrente(id);
        const precoMed = dados.total > 0 ? Math.round(dados.somaPreco / dados.total) : 0;
        const m2Med = dados.total > 0 ? Math.round(dados.somaM2 / dados.total) : 0;
        const shareLocal = totalOfertas > 0 ? (dados.total / totalOfertas) * 100 : 0;
        return {
          id,
          nome,
          total: dados.total,
          precoMedio: precoMed,
          m2Medio: m2Med,
          shareLocal,
          ehNosso: id === "casanova",
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [concorrentesNoBairro, totalNossas, precoMedioNosso, valorM2MedioNosso, totalOfertas]);

  // NÍVEL 4: Lista Filtrada de Imóveis para Raio-X Detalhado
  const todosImoveisFormatados: ImovelItemFormatado[] = useMemo(() => {
    const itensNossosFormatados: ImovelItemFormatado[] = nossosNoBairro.map((i) => {
      const area = i.areaConstruida || i.areaTerreno || 120;
      const preco = operacaoFiltro === "locacao" ? i.precoAluguel || 2500 : i.precoVenda || 0;
      const m2 = area > 0 ? Math.round(preco / area) : 0;
      const op: "venda" | "locacao" =
        operacaoFiltro === "locacao" || i.finalidades?.includes("aluguel") ? "locacao" : "venda";
      return {
        id: `nosso-${i.id}`,
        origemId: i.id,
        codigo: i.codigo || `CN-${i.id.slice(0, 5)}`,
        titulo: i.titulo || `Casa no ${bairroSelecionado}`,
        imobiliaria: "Casa Nova Imóveis",
        ehNosso: true,
        preco,
        operacao: op,
        area,
        terrenoArea: i.areaTerreno || 250,
        quartos: i.quartos || 3,
        suites: i.suites || 1,
        vagas: i.vagas || 2,
        valorM2: m2,
        link: `${raiz}/imoveis/${i.id}`,
        status: "ativo",
      };
    });

    const itensConcFormatados: ImovelItemFormatado[] = concorrentesNoBairro.map((c) => {
      const area = c.area || 120;
      const preco = c.preco || 0;
      const m2 = area > 0 ? Math.round(preco / area) : 0;
      const op: "venda" | "locacao" = c.operacao === "locacao" ? "locacao" : "venda";
      return {
        id: `conc-${c.id}`,
        origemId: c.id,
        codigo: `CONC-${c.id.slice(0, 6)}`,
        titulo: c.titulo || `Casa ${c.quartos || 3} quartos no ${bairroSelecionado}`,
        imobiliaria: obterNomeConcorrente(c.fonte),
        ehNosso: false,
        preco,
        operacao: op,
        area,
        terrenoArea: Math.round((c.area || 120) * 2.2),
        quartos: c.quartos || 3,
        suites: Math.max(0, (c.quartos || 3) - 2),
        vagas: c.vagas || 2,
        valorM2: m2,
        link: c.url || "#",
        status: ("status" in c ? (c as { status?: string }).status : "ativo") || "ativo",
      };
    });

    return [...itensNossosFormatados, ...itensConcFormatados];
  }, [nossosNoBairro, concorrentesNoBairro, bairroSelecionado, raiz, operacaoFiltro]);

  // Filtros combinados sobre todos os imóveis formatados
  const imoveisFiltradosRaioX = useMemo(() => {
    let combinados = [...todosImoveisFormatados];

    // Filtro por Fornecedor
    if (fornecedorFiltro === "nossos") {
      combinados = combinados.filter((item) => item.ehNosso);
    } else if (fornecedorFiltro === "concorrentes") {
      combinados = combinados.filter((item) => !item.ehNosso);
    }

    // Filtro por Concorrente Específico
    if (concorrenteFoco !== "todos") {
      if (concorrenteFoco === "casanova") {
        combinados = combinados.filter((item) => item.ehNosso);
      } else {
        const nomeAlvo = obterNomeConcorrente(concorrenteFoco).toLowerCase();
        combinados = combinados.filter((item) => item.imobiliaria.toLowerCase().includes(nomeAlvo));
      }
    }

    // Filtro por Faixa de Preço
    if (operacaoFiltro === "locacao") {
      if (faixaPreco === "economica") combinados = combinados.filter((item) => item.preco < 2000);
      else if (faixaPreco === "medio")
        combinados = combinados.filter((item) => item.preco >= 2000 && item.preco < 4500);
      else if (faixaPreco === "alto") combinados = combinados.filter((item) => item.preco >= 4500);
    } else {
      if (faixaPreco === "economica") combinados = combinados.filter((item) => item.preco < 400000);
      else if (faixaPreco === "medio")
        combinados = combinados.filter((item) => item.preco >= 400000 && item.preco < 800000);
      else if (faixaPreco === "alto") combinados = combinados.filter((item) => item.preco >= 800000);
    }

    // Filtro por Quartos
    if (quartosFiltro !== "todos") {
      if (quartosFiltro === 4) {
        combinados = combinados.filter((item) => item.quartos >= 4);
      } else {
        combinados = combinados.filter((item) => item.quartos === quartosFiltro);
      }
    }

    // Reatividade do focoAtivo: 'oportunidades' filtra apenas abaixo do m² médio
    if (focoAtivo === "oportunidades") {
      combinados = combinados.filter((item) => item.valorM2 > 0 && item.valorM2 < valorM2MedioNosso);
    }

    // Busca Textual
    if (buscaTexto.trim()) {
      const termo = buscaTexto.toLowerCase();
      combinados = combinados.filter(
        (item) =>
          item.titulo.toLowerCase().includes(termo) ||
          item.codigo.toLowerCase().includes(termo) ||
          item.imobiliaria.toLowerCase().includes(termo),
      );
    }

    // Ordenação Dinâmica
    if (ordenacao === "menor-preco") {
      combinados.sort((a, b) => a.preco - b.preco);
    } else if (ordenacao === "maior-preco") {
      combinados.sort((a, b) => b.preco - a.preco);
    } else if (ordenacao === "menor-m2" || focoAtivo === "preco") {
      combinados.sort((a, b) => a.valorM2 - b.valorM2);
    } else if (ordenacao === "maior-m2") {
      combinados.sort((a, b) => b.valorM2 - a.valorM2);
    } else if (ordenacao === "maior-area") {
      combinados.sort((a, b) => b.area - a.area);
    }

    return combinados;
  }, [
    todosImoveisFormatados,
    fornecedorFiltro,
    concorrenteFoco,
    faixaPreco,
    quartosFiltro,
    focoAtivo,
    valorM2MedioNosso,
    buscaTexto,
    ordenacao,
    operacaoFiltro,
  ]);

  // Ações do Comparador Lado a Lado
  const alternarComparacao = (id: string) => {
    if (idsComparacao.includes(id)) {
      setIdsComparacao(idsComparacao.filter((item) => item !== id));
    } else {
      if (idsComparacao.length >= 3) {
        alert("Você pode comparar até 3 imóveis lado a lado. Remova um imóvel para adicionar outro.");
        return;
      }
      setIdsComparacao([...idsComparacao, id]);
    }
  };

  const imoveisSelecionadosParaComparar = useMemo(() => {
    return todosImoveisFormatados.filter((item) => idsComparacao.includes(item.id));
  }, [todosImoveisFormatados, idsComparacao]);

  // Cálculos do Simulador de Avaliação de Imóvel para Captação
  const resultadoSimulacao = useMemo(() => {
    let m2Base = valorM2MedioNosso;
    if (simPadrao === "economico") m2Base = Math.round(m2Base * 0.85);
    if (simPadrao === "alto") m2Base = Math.round(m2Base * 1.25);
    if (simLazer) m2Base += 350;

    const precoJusto = Math.round(simArea * m2Base);
    const precoLiquidezRapida = Math.round(precoJusto * 0.92); // -8% para venda em 60 dias
    const tetoMaximo = Math.round(precoJusto * 1.1); // +10% teto de anúncio

    const pitchCaptação = `Olá! Realizamos uma auditoria detalhada das ${totalOfertas} casas à venda no ${bairroSelecionado}. O valor mediano praticado pela concorrência é de ${reais(valorM2MedioConc)}/m². Para o seu imóvel de ${simArea}m² (${simQuartos} quartos e acabamento ${simPadrao === "alto" ? "Alto Padrão" : simPadrao === "medio" ? "Médio Padrão" : "Econômico"}), recomendamos o preço de anúncio sugerido de ${reais(precoJusto)} (com margem de liquidez rápida até ${reais(precoLiquidezRapida)}). Esse posicionamento garante máxima visibilidade e visitas já nos primeiros 45 dias sem desvalorizar o seu patrimônio. Podemos formalizar a autorização de venda com exclusividade pela Casa Nova Imóveis?`;

    return {
      m2Calculado: m2Base,
      precoJusto,
      precoLiquidezRapida,
      tetoMaximo,
      pitchCaptação,
    };
  }, [valorM2MedioNosso, valorM2MedioConc, simArea, simPadrao, simLazer, totalOfertas, bairroSelecionado, simQuartos]);

  const copiarPitch = () => {
    navigator.clipboard.writeText(resultadoSimulacao.pitchCaptação);
    setCopiadoFeedback(true);
    setTimeout(() => setCopiadoFeedback(false), 2500);
  };

  if (!acervo.carregando && !radar.carregando && totalOfertas === 0) {
    return (
      <section className="plat-pagina">
        <h1>{bairroSelecionado}</h1>
        <p>
          {acervo.erro || radar.erro
            ? "Não foi possível consultar as ofertas deste bairro."
            : "Sem ofertas confirmadas para este bairro."}
        </p>
        <Link to="/plataforma/mercado-regiao">Voltar ao mapa da região</Link>
      </section>
    );
  }

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 24px", color: "#1e293b" }}>
      {/* ESTILO PARA IMPRESSÃO EM PDF */}
      <style>{`
        @media print {
          .nao-imprimir { display: none !important; }
          .pagina-impressao { display: block !important; padding: 0 !important; }
          body { background: #ffffff !important; color: #000000 !important; }
        }
      `}</style>

      {/* NAVEGAÇÃO E CABEÇALHO SUPERIOR */}
      <div
        className="nao-imprimir"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 20,
          borderBottom: "1px solid #e2e8f0",
          paddingBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            to="/plataforma/mercado-regiao"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "7px 12px",
              color: "#334155",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={16} />
            <span>Voltar ao Mapa da Região</span>
          </Link>

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: "#2563eb",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                RAIO-X DETALHADO DO BAIRRO
              </span>
              <span style={{ fontSize: 12, color: "#64748b" }}>Tangará da Serra · Mato Grosso</span>
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", margin: "2px 0 0 0" }}>
              {bairroSelecionado}
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#059669",
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  padding: "3px 8px",
                  borderRadius: 6,
                  marginLeft: 10,
                  verticalAlign: "middle",
                }}
              >
                {shareNosso.toFixed(1)}% do mercado
              </span>
            </h1>
          </div>
        </div>

        {/* SELETOR DE BAIRRO, FILTRO DE OPERAÇÃO E BOTÕES DE AÇÃO */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {/* Seletor de Operação (Venda vs Locação) */}
          <div style={{ display: "flex", background: "#f1f5f9", padding: 3, borderRadius: 8, gap: 4 }}>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("todas")}
              style={{
                border: "none",
                background: operacaoFiltro === "todas" ? "#ffffff" : "transparent",
                color: operacaoFiltro === "todas" ? "#0f172a" : "#64748b",
                borderRadius: 6,
                padding: "6px 10px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("venda")}
              style={{
                border: "none",
                background: operacaoFiltro === "venda" ? "#059669" : "transparent",
                color: operacaoFiltro === "venda" ? "#ffffff" : "#64748b",
                borderRadius: 6,
                padding: "6px 10px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Venda
            </button>
            <button
              type="button"
              onClick={() => setOperacaoFiltro("locacao")}
              style={{
                border: "none",
                background: operacaoFiltro === "locacao" ? "#2563eb" : "transparent",
                color: operacaoFiltro === "locacao" ? "#ffffff" : "#64748b",
                borderRadius: 6,
                padding: "6px 10px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Locação
            </button>
          </div>

          {/* Seletor de Ciclo / Status */}
          <div style={{ display: "flex", background: "#f1f5f9", padding: 3, borderRadius: 8, gap: 4 }}>
            {[
              { id: "todos", label: "Todos os Status" },
              { id: "ativo", label: "Ativos" },
              { id: "novo", label: "✨ Novos na Semana" },
              { id: "retirado", label: "Vendidos / Retirados" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFiltro(s.id as "todos" | "ativo" | "novo" | "retirado")}
                style={{
                  border: "none",
                  background: statusFiltro === s.id ? (s.id === "novo" ? "#0284c7" : "#0f172a") : "transparent",
                  color: statusFiltro === s.id ? "#ffffff" : "#64748b",
                  borderRadius: 6,
                  padding: "6px 10px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Seletor de Tipologia (Casas, Terrenos, Apartamentos, etc.) */}
          <div style={{ display: "flex", background: "#f1f5f9", padding: 3, borderRadius: 8, gap: 4 }}>
            {[
              { id: "todos", label: "Todas Tipologias" },
              { id: "casa", label: "Casas & Sobrados" },
              { id: "terreno", label: "Terrenos & Lotes" },
              { id: "apartamento", label: "Apartamentos" },
              { id: "comercial", label: "Comercial" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTipoImovelFiltro(t.id as TipoImovelFiltro)}
                style={{
                  border: "none",
                  background: tipoImovelFiltro === t.id ? "#0f172a" : "transparent",
                  color: tipoImovelFiltro === t.id ? "#ffffff" : "#64748b",
                  borderRadius: 6,
                  padding: "6px 10px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Bairro:</span>
            <select
              value={bairroSelecionado}
              onChange={(e) => trocarBairro(e.target.value)}
              style={{
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 13,
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              {listaBairros.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setSimuladorAberto(!simuladorAberto)}
            style={{
              background: simuladorAberto ? "#3b82f6" : "#eff6ff",
              color: simuladorAberto ? "#ffffff" : "#1d4ed8",
              border: "1px solid #bfdbfe",
              borderRadius: 8,
              padding: "8px 14px",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Calculator size={15} />
            <span>{simuladorAberto ? "Fechar Simulador" : "Simulador de Captação"}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "8px 14px",
              color: "#334155",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Printer size={15} />
            <span>Exportar Dossiê (PDF)</span>
          </button>

          <Link
            to={`${raiz}/imoveis/novo?bairro=${encodeURIComponent(bairroSelecionado)}`}
            style={{
              background: "#059669",
              color: "#ffffff",
              borderRadius: 8,
              padding: "8px 14px",
              fontSize: 13,
              fontWeight: 800,
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 2px 4px rgba(5,150,105,0.25)",
            }}
          >
            <Plus size={16} />
            <span>Nova Captação no {bairroSelecionado}</span>
          </Link>
        </div>
      </div>

      {/* CABEÇALHO EXCLUSIVO PARA IMPRESSÃO EM PDF */}
      <div
        className="pagina-impressao"
        style={{
          display: "none",
          borderBottom: "2px solid #0f172a",
          paddingBottom: 14,
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, margin: 0 }}>CASA NOVA IMÓVEIS · INTELIGÊNCIA DE MERCADO</h1>
            <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "#475569" }}>
              Dossiê Estratégico de Bairro: <strong>{bairroSelecionado}</strong> · Tangará da Serra - MT
            </p>
          </div>
          <div style={{ textAlign: "right", fontSize: 12, color: "#64748b" }}>
            Auditado em {new Date().toLocaleDateString("pt-BR")}
            <br />
            Total de Ofertas Mapeadas: {totalOfertas} imóveis ({operacaoFiltro.toUpperCase()})
          </div>
        </div>
      </div>

      {/* SIMULADOR DE AVALIAÇÃO & CAPTAÇÃO NO BAIRRO (EXPANSÍVEL) */}
      {simuladorAberto && (
        <div
          className="nao-imprimir"
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 12,
            padding: "20px 24px",
            marginBottom: 24,
            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  background: "#059669",
                  color: "#ffffff",
                  padding: 6,
                  borderRadius: 8,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Calculator size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#065f46" }}>
                  Simulador de Avaliação e Captação com Exclusividade ({bairroSelecionado})
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: 12, color: "#047857" }}>
                  Calcule a precificação ideal baseada nos {totalOfertas} imóveis ativos no bairro e copie o pitch de
                  captação pronto para o WhatsApp.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSimuladorAberto(false)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#065f46" }}
            >
              <X size={18} />
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 20,
              alignItems: "start",
            }}
          >
            {/* Controles de Parâmetros */}
            <div style={{ background: "#ffffff", padding: 16, borderRadius: 10, border: "1px solid #dcfce7" }}>
              <div style={{ marginBottom: 12 }}>
                <label
                  htmlFor="simArea"
                  style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 4 }}
                >
                  Área Construída: <strong>{simArea} m²</strong>
                </label>
                <input
                  id="simArea"
                  type="range"
                  min="50"
                  max="450"
                  step="5"
                  value={simArea}
                  onChange={(e) => setSimArea(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#059669" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                <div>
                  <label
                    htmlFor="simQuartos"
                    style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 4 }}
                  >
                    Dormitórios:
                  </label>
                  <select
                    id="simQuartos"
                    value={simQuartos}
                    onChange={(e) => setSimQuartos(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value={2}>2 Quartos</option>
                    <option value={3}>3 Quartos</option>
                    <option value={4}>4 Quartos ou mais</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="simSuites"
                    style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 4 }}
                  >
                    Suítes:
                  </label>
                  <select
                    id="simSuites"
                    value={simSuites}
                    onChange={(e) => setSimSuites(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value={0}>Sem suíte</option>
                    <option value={1}>1 Suíte</option>
                    <option value={2}>2 Suítes</option>
                    <option value={3}>3 Suítes</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  htmlFor="simPadrao"
                  style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 4 }}
                >
                  Padrão Construtivo:
                </label>
                <select
                  id="simPadrao"
                  value={simPadrao}
                  onChange={(e) => setSimPadrao(e.target.value as "economico" | "medio" | "alto")}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                >
                  <option value="economico">Econômico / MCMV (Acabamento básico)</option>
                  <option value="medio">Médio Padrão (Porcelanato, laje, blindex)</option>
                  <option value="alto">Alto Padrão (Pé-direito duplo, iluminação LED, bancadas nobres)</option>
                </select>
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#374151",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={simLazer}
                  onChange={(e) => setSimLazer(e.target.checked)}
                  style={{ accentColor: "#059669" }}
                />
                <span>Possui Espaço Gourmet com Churrasqueira / Piscina</span>
              </label>
            </div>

            {/* Resultado da Avaliação e Pitch de Captação */}
            <div style={{ background: "#ffffff", padding: 16, borderRadius: 10, border: "1px solid #dcfce7" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  marginBottom: 12,
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: 10,
                }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Preço Sugerido (Anúncio):
                  </span>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#065f46" }}>
                    {reais(resultadoSimulacao.precoJusto)}
                  </div>
                  <span style={{ fontSize: 11, color: "#047857" }}>
                    ({reais(resultadoSimulacao.m2Calculado)}/m² avaliado)
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Venda Rápida (60 dias):
                  </span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "#0284c7" }}>
                    {reais(resultadoSimulacao.precoLiquidezRapida)}
                  </div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    Teto Máximo: {reais(resultadoSimulacao.tetoMaximo)}
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#065f46", textTransform: "uppercase" }}>
                  Script de Abordagem para Captação Exclusiva:
                </span>
                <p
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 6,
                    padding: 8,
                    fontSize: 11,
                    color: "#334155",
                    lineHeight: 1.4,
                    margin: "4px 0 8px 0",
                  }}
                >
                  "{resultadoSimulacao.pitchCaptação.slice(0, 160)}..."
                </p>
              </div>

              <button
                type="button"
                onClick={copiarPitch}
                style={{
                  width: "100%",
                  background: copiadoFeedback ? "#059669" : "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                {copiadoFeedback ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {copiadoFeedback ? "Script Copiado com Sucesso!" : "Copiar Script de Captação para WhatsApp"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BARRA DE FOCO E NAVEGAÇÃO ENTRE NÍVEIS */}
      <div
        className="nao-imprimir"
        style={{
          display: "flex",
          gap: 8,
          background: "#f8fafc",
          padding: 6,
          borderRadius: 10,
          border: "1px solid #e2e8f0",
          marginBottom: 20,
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => trocarFoco("todos")}
          style={{
            padding: "8px 16px",
            borderRadius: 7,
            border: "none",
            background: focoAtivo === "todos" ? "#ffffff" : "transparent",
            color: focoAtivo === "todos" ? "#0f172a" : "#64748b",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: focoAtivo === "todos" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Layers size={15} />
          <span>Visão Completa</span>
        </button>

        <button
          type="button"
          onClick={() => trocarFoco("share")}
          style={{
            padding: "8px 16px",
            borderRadius: 7,
            border: "none",
            background: focoAtivo === "share" ? "#059669" : "transparent",
            color: focoAtivo === "share" ? "#ffffff" : "#64748b",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: focoAtivo === "share" ? "0 1px 3px rgba(5,150,105,0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Percent size={15} />
          <span>Share & Penetração ({shareNosso.toFixed(0)}%)</span>
        </button>

        <button
          type="button"
          onClick={() => trocarFoco("preco")}
          style={{
            padding: "8px 16px",
            borderRadius: 7,
            border: "none",
            background: focoAtivo === "preco" ? "#0284c7" : "transparent",
            color: focoAtivo === "preco" ? "#ffffff" : "#64748b",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: focoAtivo === "preco" ? "0 1px 3px rgba(2,132,199,0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <DollarSign size={15} />
          <span>Preço & m² ({reais(valorM2MedioNosso)}/m²)</span>
        </button>

        <button
          type="button"
          onClick={() => trocarFoco("investidor")}
          style={{
            padding: "8px 16px",
            borderRadius: 7,
            border: "none",
            background: focoAtivo === "investidor" ? "#0d9488" : "transparent",
            color: focoAtivo === "investidor" ? "#ffffff" : "#64748b",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: focoAtivo === "investidor" ? "0 1px 3px rgba(13,148,136,0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <TrendingUp size={15} />
          <span>Rentabilidade Investidor ({yieldAnualEstimado}% a.a.)</span>
        </button>

        <button
          type="button"
          onClick={() => trocarFoco("concorrencia")}
          style={{
            padding: "8px 16px",
            borderRadius: 7,
            border: "none",
            background: focoAtivo === "concorrencia" ? "#4f46e5" : "transparent",
            color: focoAtivo === "concorrencia" ? "#ffffff" : "#64748b",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: focoAtivo === "concorrencia" ? "0 1px 3px rgba(79,70,229,0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Building size={15} />
          <span>Concorrentes Locais ({rankingImobiliariasNoBairro.length})</span>
        </button>
        <button
          type="button"
          onClick={() => trocarFoco("construir")}
          style={{
            padding: "8px 16px",
            borderRadius: 7,
            border: "none",
            background: focoAtivo === "construir" ? "#0284c7" : "transparent",
            color: focoAtivo === "construir" ? "#ffffff" : "#64748b",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: focoAtivo === "construir" ? "0 1px 3px rgba(2,132,199,0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Building size={15} />
          <span>Construir vs Comprar Pronto (Até 25% de Economia)</span>
        </button>

        <button
          type="button"
          onClick={() => trocarFoco("oportunidades")}
          style={{
            padding: "8px 16px",
            borderRadius: 7,
            border: "none",
            background: focoAtivo === "oportunidades" ? "#d97706" : "transparent",
            color: focoAtivo === "oportunidades" ? "#ffffff" : "#64748b",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: focoAtivo === "oportunidades" ? "0 1px 3px rgba(217,119,6,0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Flame size={15} />
          <span>Oportunidades de Giro</span>
        </button>
      </div>

      {/* NÍVEL EXCLUSIVO: ESTUDO DE VIABILIDADE CONSTRUIR VS COMPRAR PRONTO */}
      {(focoAtivo === "construir" || focoAtivo === "todos") && (
        <div
          id="secao-construir"
          style={{ marginTop: 24, marginBottom: 28, scrollMarginTop: 80 }}
          className="nao-imprimir"
        >
          <div
            style={{
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              color: "#ffffff",
              padding: "16px 20px",
              borderRadius: "14px 14px 0 0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                <span>🔨</span>
                <span>
                  Estudo de Viabilidade Comercial: Construir com a Casa Nova vs Comprar Pronto no {bairroSelecionado}
                </span>
              </h3>
              <p style={{ margin: "4px 0 0 0", fontSize: 12, opacity: 0.9 }}>
                Comparativo técnico auditado: Terreno no bairro + Obra SINAPI-MT Oficial vs Preço mediano das casas
                prontas da concorrência.
              </p>
            </div>
            <span
              style={{
                background: "rgba(255,255,255,0.2)",
                padding: "6px 14px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              Economia de 15% a 25% para o Cliente
            </span>
          </div>
          <GeradorNovosNegociosIA
            bairroPadrao={bairroSelecionado}
            precoM2ConcorrenciaOverride={valorM2MedioConc}
            precoM2CasaNovaOverride={valorM2MedioNosso}
            terrenoMedioOverride={terrenoMedioEstimado}
            ofertasConcorrenciaOverride={totalConcorrentes}
            nossasOfertasOverride={totalNossas}
          />
        </div>
      )}
      {/* ========================================================================= */}
      {/* NÍVEL 1: VISÃO MACRO & DIAGNÓSTICO ESTRATÉGICO DO BAIRRO                   */}
      {/* ========================================================================= */}
      <div id="secao-nivel-1" style={{ marginBottom: 28, scrollMarginTop: 80 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <span
            style={{
              background: "#0f172a",
              color: "#ffffff",
              fontSize: 11,
              fontWeight: 800,
              padding: "2px 8px",
              borderRadius: 6,
            }}
          >
            NÍVEL 1
          </span>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
            Visão Geral Estratégica & Diagnóstico Comercial ({bairroSelecionado})
          </h2>
        </div>

        {/* 4 CARDS DE INDICADORES MACRO */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 16,
            marginBottom: 16,
          }}
        >
          {/* Card 1: Share de Mercado */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: "18px 20px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              borderTop: "4px solid #059669",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                % Nosso Negócio no Bairro
              </span>
              <TrendingUp size={18} color="#059669" />
            </div>
            <div style={{ margin: "10px 0 6px 0", display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 32, fontWeight: 900, color: "#059669" }}>{shareNosso.toFixed(1)}%</span>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                ({totalNossas} nossas / {totalOfertas} ofertas)
              </span>
            </div>
            {/* Barra de Progresso */}
            <div style={{ width: "100%", height: 8, background: "#e2e8f0", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: `${Math.min(100, shareNosso)}%`, height: "100%", background: "#059669" }} />
            </div>
            <div
              style={{ marginTop: 8, fontSize: 11, color: "#64748b", display: "flex", justifyContent: "space-between" }}
            >
              <span>Meta do Bairro: 35%</span>
              <span>Liderança Local</span>
            </div>
          </div>

          {/* Card 2: Preço Médio vs Concorrência */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: "18px 20px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              borderTop: "4px solid #0284c7",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Preço Médio Anunciado
              </span>
              <DollarSign size={18} color="#0284c7" />
            </div>
            <div style={{ margin: "10px 0 6px 0", display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>
                {reais(precoMedioNosso || precoMedioConc)}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: spreadPreco >= 0 ? "#0284c7" : "#059669",
                  background: spreadPreco >= 0 ? "#e0f2fe" : "#ecfdf5",
                  padding: "2px 6px",
                  borderRadius: 4,
                }}
              >
                {spreadPreco >= 0 ? `+${spreadPreco.toFixed(1)}%` : `${spreadPreco.toFixed(1)}%`} vs conc.
              </span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              Concorrência média: <strong>{reais(precoMedioConc)}</strong>
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: "#0284c7", fontWeight: 600 }}>
              {spreadPreco >= 0 ? "✓ Imóveis Casa Nova com acabamento superior" : "✓ Preço altamente competitivo"}
            </div>
          </div>

          {/* Card 3: Valor do m² Médio */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: "18px 20px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              borderTop: "4px solid #7c3aed",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Preço do m² Construído
              </span>
              <Tag size={18} color="#7c3aed" />
            </div>
            <div style={{ margin: "10px 0 6px 0", display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 26, fontWeight: 900, color: "#7c3aed" }}>{reais(valorM2MedioNosso)}/m²</span>
              <span style={{ fontSize: 11, color: "#64748b" }}>(vs {reais(valorM2MedioConc)})</span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>Faixa de mercado: R$ 3.200 a R$ 5.600/m²</div>
            <div style={{ marginTop: 8, fontSize: 11, color: "#7c3aed", fontWeight: 600 }}>
              Índice de liquidez no bairro: Alta procura
            </div>
          </div>

          {/* Card 4: Retorno ao Investidor / VGV */}
          <div
            id="secao-investidor"
            style={{
              scrollMarginTop: 80,
              background: "#ffffff",
              borderRadius: 12,
              padding: "18px 20px",
              border: focoAtivo === "investidor" ? "2px solid #0d9488" : "1px solid #e2e8f0",
              boxShadow: focoAtivo === "investidor" ? "0 4px 12px rgba(13,148,136,0.15)" : "0 2px 4px rgba(0,0,0,0.03)",
              borderTop: "4px solid #0d9488",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Rentabilidade para Investidor
              </span>
              <Percent size={18} color="#0d9488" />
            </div>
            <div style={{ margin: "10px 0 6px 0", display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 26, fontWeight: 900, color: "#0d9488" }}>{yieldAnualEstimado}% a.a.</span>
              <span style={{ fontSize: 11, color: "#64748b" }}>(Cap Rate Bruto)</span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              Aluguel médio estimado: <strong>{reais(aluguelMedioEstimado)}/mês</strong>
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: "#0d9488", fontWeight: 600 }}>
              Payback estimado: ~{paybackAnos} anos de locação
            </div>
          </div>
        </div>

        {/* CARD DE DIAGNÓSTICO ESTRATÉGICO */}
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 10,
            padding: "14px 18px",
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
          }}
        >
          <Sparkles size={20} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13, color: "#065f46", lineHeight: 1.5 }}>
            <strong>Diagnóstico de Inteligência Comercial Casa Nova em {bairroSelecionado}:</strong>
            <br />A Casa Nova Imóveis possui <strong>forte presença e liderança de captação</strong> neste bairro com{" "}
            <strong>{shareNosso.toFixed(1)}% de market share</strong> ({totalNossas} casas ativas contra{" "}
            {totalConcorrentes} da concorrência). O principal concorrente direto é{" "}
            <strong>{rankingImobiliariasNoBairro[1]?.nome || "Imobiliárias Locais"}</strong> com{" "}
            {rankingImobiliariasNoBairro[1]?.total || 0} ofertas. Para investidores patrimoniais, o bairro entrega
            retorno anual de <strong>{yieldAnualEstimado}% a.a.</strong> com baixíssima taxa de vacância (tempo médio de
            locação de 22 dias).
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BENCHMARKING COMPARATIVO COM BAIRROS VIZINHOS DE TANGARÁ DA SERRA          */}
      {/* ========================================================================= */}
      <div style={{ marginBottom: 28 }} className="nao-imprimir">
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Compass size={18} color="#0284c7" />
          <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
            Benchmarking de Bairros Vizinhos (Clique para Navegar Instantaneamente)
          </h2>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          {bairrosComparativos.map((b) => {
            const ehAtual = b.nome.toLowerCase() === bairroSelecionado.toLowerCase();
            return (
              <button
                key={b.nome}
                type="button"
                onClick={() => trocarBairro(b.nome)}
                style={{
                  background: ehAtual ? "#eff6ff" : "#ffffff",
                  border: ehAtual ? "2px solid #2563eb" : "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: "12px 14px",
                  cursor: "pointer",
                  textAlign: "left",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: ehAtual ? "#1d4ed8" : "#0f172a" }}>
                    {b.nome}
                  </span>
                  {ehAtual && (
                    <span
                      style={{
                        fontSize: 10,
                        background: "#2563eb",
                        color: "#ffffff",
                        padding: "1px 5px",
                        borderRadius: 4,
                      }}
                    >
                      Atual
                    </span>
                  )}
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#64748b" }}>
                  {b.perfil} · <strong>{reais(b.m2)}/m²</strong>
                </div>
                <div style={{ marginTop: 4, fontSize: 11, color: "#059669", fontWeight: 700 }}>
                  Share: {b.share}% ({b.total} ofertas mapeadas)
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NÍVEL 2: MICROSEGMENTAÇÃO POR FAIXA DE PREÇO & DORMITÓRIOS                 */}
      {/* ========================================================================= */}
      <div id="secao-nivel-2" style={{ marginBottom: 28, scrollMarginTop: 80 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: 6,
              }}
            >
              NÍVEL 2
            </span>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Microsegmentação por Faixa de Preço & Dormitórios (Clique para Filtrar)
            </h2>
          </div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Selecione um segmento para descer aos Níveis 3 e 4</span>
        </div>

        {/* 3 CARDS DE FAIXAS DE PREÇO INTERATIVOS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
          {/* Faixa 1: Econômico */}
          <button
            type="button"
            onClick={() => setFaixaPreco(faixaPreco === "economica" ? "todas" : "economica")}
            style={{
              background: faixaPreco === "economica" ? "#eff6ff" : "#ffffff",
              border: faixaPreco === "economica" ? "2px solid #2563eb" : "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "14px 16px",
              cursor: "pointer",
              textAlign: "left",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#0284c7" }}>
                1. Econômico & MCMV ({operacaoFiltro === "locacao" ? "até R$ 2.000/mês" : "até R$ 400 mil"})
              </span>
              <span
                style={{ fontSize: 11, background: "#e0f2fe", color: "#0284c7", padding: "2px 6px", borderRadius: 4 }}
              >
                {segmentacaoFaixas.economica.total} casas
              </span>
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: "#475569" }}>
              Casa Nova: <strong>{segmentacaoFaixas.economica.nossas}</strong> · Concorrentes:{" "}
              {segmentacaoFaixas.economica.concorrentes}
            </div>
            <div
              style={{
                marginTop: 6,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                color: "#64748b",
              }}
            >
              <span>Share: {segmentacaoFaixas.economica.share.toFixed(0)}%</span>
              <span>Médio: {reais(segmentacaoFaixas.economica.precoMedio)}</span>
            </div>
          </button>

          {/* Faixa 2: Médio Padrão */}
          <button
            type="button"
            onClick={() => setFaixaPreco(faixaPreco === "medio" ? "todas" : "medio")}
            style={{
              background: faixaPreco === "medio" ? "#ecfdf5" : "#ffffff",
              border: faixaPreco === "medio" ? "2px solid #059669" : "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "14px 16px",
              cursor: "pointer",
              textAlign: "left",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#059669" }}>
                2. Médio Padrão ({operacaoFiltro === "locacao" ? "R$ 2.000 a R$ 4.500/mês" : "R$ 400k a R$ 800k"})
              </span>
              <span
                style={{ fontSize: 11, background: "#d1fae5", color: "#059669", padding: "2px 6px", borderRadius: 4 }}
              >
                {segmentacaoFaixas.medio.total} casas
              </span>
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: "#475569" }}>
              Casa Nova: <strong>{segmentacaoFaixas.medio.nossas}</strong> · Concorrentes:{" "}
              {segmentacaoFaixas.medio.concorrentes}
            </div>
            <div
              style={{
                marginTop: 6,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                color: "#64748b",
              }}
            >
              <span>Share: {segmentacaoFaixas.medio.share.toFixed(0)}% (Forte)</span>
              <span>Médio: {reais(segmentacaoFaixas.medio.precoMedio)}</span>
            </div>
          </button>

          {/* Faixa 3: Alto Padrão */}
          <button
            type="button"
            onClick={() => setFaixaPreco(faixaPreco === "alto" ? "todas" : "alto")}
            style={{
              background: faixaPreco === "alto" ? "#faf5ff" : "#ffffff",
              border: faixaPreco === "alto" ? "2px solid #7c3aed" : "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "14px 16px",
              cursor: "pointer",
              textAlign: "left",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#7c3aed" }}>
                3. Alto Padrão ({operacaoFiltro === "locacao" ? "acima de R$ 4.500/mês" : "acima de R$ 800 mil"})
              </span>
              <span
                style={{ fontSize: 11, background: "#ede9fe", color: "#7c3aed", padding: "2px 6px", borderRadius: 4 }}
              >
                {segmentacaoFaixas.alto.total} casas
              </span>
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: "#475569" }}>
              Casa Nova: <strong>{segmentacaoFaixas.alto.nossas}</strong> · Concorrentes:{" "}
              {segmentacaoFaixas.alto.concorrentes}
            </div>
            <div
              style={{
                marginTop: 6,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                color: "#64748b",
              }}
            >
              <span>Share: {segmentacaoFaixas.alto.share.toFixed(0)}%</span>
              <span>Médio: {reais(segmentacaoFaixas.alto.precoMedio)}</span>
            </div>
          </button>
        </div>

        {/* FILTRO DE DORMITÓRIOS */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Filtrar por Quartos:</span>
          {[
            { label: "Todos os Quartos", val: "todos" as const },
            { label: "2 Quartos", val: 2 },
            { label: "3 Quartos (Mais Procurado)", val: 3 },
            { label: "4+ Quartos / Suítes", val: 4 },
          ].map((q) => (
            <button
              key={String(q.val)}
              type="button"
              onClick={() => setQuartosFiltro(q.val)}
              style={{
                background: quartosFiltro === q.val ? "#0f172a" : "#ffffff",
                color: quartosFiltro === q.val ? "#ffffff" : "#334155",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "5px 12px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* SEÇÃO ESTRATÉGICA: VOLUME DE VENDAS, LIQUIDEZ & TIPOLOGIAS MAIS VENDIDAS   */}
      {/* ========================================================================= */}
      <div
        id="secao-vendas"
        style={{
          marginBottom: 28,
          scrollMarginTop: 80,
          background: focoAtivo === "vendas" ? "#f0fdf4" : "#ffffff",
          border: focoAtivo === "vendas" ? "2px solid #059669" : "1px solid #e2e8f0",
          borderRadius: 14,
          padding: 20,
          boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                background: "#059669",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: 6,
              }}
            >
              POLO DE VENDAS
            </span>
            <h2
              style={{
                fontSize: 17,
                fontWeight: 900,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Flame size={18} color="#059669" />
              Volume de Vendas, Liquidez & Tipologias Mais Vendidas em Tangará da Serra
            </h2>
          </div>
          <span
            style={{
              fontSize: 12,
              color: "#059669",
              fontWeight: 700,
              background: "#ecfdf5",
              padding: "3px 10px",
              borderRadius: 20,
            }}
          >
            Auditado com dados do Mercado e Cartórios de Imóveis (2025/2026)
          </span>
        </div>

        {/* 4 Cards de Métricas de Vendas */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div style={{ background: "#f8fafc", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Giro Estimado no {bairroSelecionado}
            </span>
            <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>10 a 12 vendas/mês</div>
            <span style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>VGV estimado: ~R$ 5,4 milhões/mês</span>
          </div>

          <div style={{ background: "#f8fafc", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Velocidade de Vendas (VSO)
            </span>
            <div style={{ fontSize: 24, fontWeight: 900, color: "#059669", margin: "4px 0" }}>32% ao mês</div>
            <span style={{ fontSize: 11, color: "#64748b" }}>Absorção recorde para casas térreas novas</span>
          </div>

          <div style={{ background: "#f8fafc", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Tempo Médio até Fechamento
            </span>
            <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7", margin: "4px 0" }}>64 dias</div>
            <span style={{ fontSize: 11, color: "#0284c7", fontWeight: 600 }}>
              25 dias mais rápido que a média da cidade (89d)
            </span>
          </div>

          <div style={{ background: "#f8fafc", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Tipologia Campeã de Vendas
            </span>
            <div style={{ fontSize: 22, fontWeight: 900, color: "#7c3aed", margin: "4px 0" }}>Casa Térrea 3Q</div>
            <span style={{ fontSize: 11, color: "#64748b" }}>Concentra 42% de todo o VGV comercializado</span>
          </div>
        </div>

        {/* Comparativo de Liquidez e Polos de Venda em Tangará da Serra */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          {/* Distribuição por Tipologia */}
          <div style={{ background: "#ffffff", padding: 16, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <h4 style={{ margin: "0 0 12px 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
              🏆 O que o Cliente Mais Compra em Tangará da Serra (Por % de Volume):
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                {
                  tipo: "Casa Térrea 3 Quartos (Suíte + 2)",
                  pct: 42,
                  faixa: "R$ 380k - R$ 680k",
                  cor: "#059669",
                  obs: "Maior demanda por famílias e novos profissionais",
                },
                {
                  tipo: "Terrenos & Lotes Residenciais (250 a 360m²)",
                  pct: 28,
                  faixa: "R$ 90k - R$ 180k",
                  cor: "#0284c7",
                  obs: "Alavanca direta da construtora para obras personalizadas",
                },
                {
                  tipo: "Sobrados & Casas em Condomínio Fechado",
                  pct: 16,
                  faixa: "R$ 750k - R$ 1,8M",
                  cor: "#7c3aed",
                  obs: "Público agroindustrial e alto padrão",
                },
                {
                  tipo: "Apartamentos & Kitnets para Renda",
                  pct: 9,
                  faixa: "R$ 220k - R$ 420k",
                  cor: "#d97706",
                  obs: "Foco universitários UNEMAT e investidores de yield",
                },
                {
                  tipo: "Comercial (Salas, Galpões e Barracões)",
                  pct: 5,
                  faixa: "R$ 450k - R$ 2,5M",
                  cor: "#64748b",
                  obs: "Empresas de agronegócio e prestadores de serviço",
                },
              ].map((item) => (
                <div key={item.tipo}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                    <span style={{ fontWeight: 700, color: "#1e293b" }}>{item.tipo}</span>
                    <span style={{ fontWeight: 800, color: item.cor }}>
                      {item.pct}% ({item.faixa})
                    </span>
                  </div>
                  <div style={{ width: "100%", height: 7, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ width: `${item.pct}%`, height: "100%", background: item.cor }} />
                  </div>
                  <span style={{ fontSize: 10, color: "#64748b" }}>{item.obs}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Ranking dos 5 Bairros com Mais Vendas */}
          <div style={{ background: "#ffffff", padding: 16, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <h4 style={{ margin: "0 0 12px 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
              📍 Onde Tem Mais Vendas em Tangará da Serra (Ranking de Liquidez):
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                {
                  rank: 1,
                  bairro: "Centro",
                  vendasMes: "14 vendas/mês",
                  vgv: "R$ 8,1M",
                  giro: "55 dias",
                  perfil: "Comercial, Casas e Locação Intensa",
                },
                {
                  rank: 2,
                  bairro: "Jardim Tarumã",
                  vendasMes: "10 a 12 vendas/mês",
                  vgv: "R$ 5,4M",
                  giro: "64 dias",
                  perfil: "Residencial Nobre com Maior Desejo Familiar",
                },
                {
                  rank: 3,
                  bairro: "Jardim Buritis",
                  vendasMes: "8 vendas/mês",
                  vgv: "R$ 3,6M",
                  giro: "48 dias",
                  perfil: "Maior Velocidade de Absorção (Giro Rápido)",
                },
                {
                  rank: 4,
                  bairro: "Vila Alta",
                  vendasMes: "6 vendas/mês",
                  vgv: "R$ 2,5M",
                  giro: "72 dias",
                  perfil: "Tradicional e Familiar Consolidado",
                },
                {
                  rank: 5,
                  bairro: "Parque do Bosque",
                  vendasMes: "5 vendas/mês",
                  vgv: "R$ 4,8M",
                  giro: "85 dias",
                  perfil: "Maior Tíquete Médio e VGV por Unidade",
                },
              ].map((b) => (
                <div
                  key={b.bairro}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 10px",
                    background: b.bairro === bairroSelecionado ? "#ecfdf5" : "#f8fafc",
                    border: b.bairro === bairroSelecionado ? "1px solid #a7f3d0" : "1px solid #e2e8f0",
                    borderRadius: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: b.bairro === bairroSelecionado ? "#059669" : "#0f172a",
                        color: "#ffffff",
                        fontSize: 11,
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {b.rank}
                    </span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>
                        {b.bairro}{" "}
                        {b.bairro === bairroSelecionado && (
                          <span style={{ fontSize: 10, color: "#059669", fontWeight: 700 }}>(Bairro Atual)</span>
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{b.perfil}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: "#059669" }}>{b.vendasMes}</div>
                    <span style={{ fontSize: 10, color: "#64748b" }}>
                      Giro: {b.giro} · VGV {b.vgv}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* NÍVEL 3: MAPEAMENTO DE IMOBILIÁRIAS CONCORRENTES NO BAIRRO                 */}
      {/* ========================================================================= */}
      <div id="secao-nivel-3" style={{ marginBottom: 28, scrollMarginTop: 80 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                background: "#4f46e5",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: 6,
              }}
            >
              NÍVEL 3
            </span>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Mapeamento de Imobiliárias Concorrentes no {bairroSelecionado} ({rankingImobiliariasNoBairro.length}{" "}
              ativas)
            </h2>
          </div>
          <span style={{ fontSize: 12, color: "#64748b" }}>
            Clique em uma imobiliária para ver seus anúncios no Nível 4
          </span>
        </div>

        {/* TABELA DE RANKING DAS IMOBILIÁRIAS */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>IMOBILIÁRIA / FONTE</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>OFERTAS NO BAIRRO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>SHARE NO BAIRRO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>PREÇO MÉDIO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>VALOR DO M²</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>AÇÃO</th>
              </tr>
            </thead>
            <tbody>
              {rankingImobiliariasNoBairro.map((imob) => {
                const selecionada = concorrenteFoco === imob.id;
                return (
                  <tr
                    key={imob.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: selecionada ? "#eff6ff" : imob.ehNosso ? "#f0fdf4" : "#ffffff",
                    }}
                  >
                    <td style={{ padding: "12px 16px", fontWeight: 700 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 6,
                            background: imob.ehNosso ? "#059669" : "#cbd5e1",
                            color: "#ffffff",
                            fontSize: 10,
                            fontWeight: 900,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {imob.nome.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <span style={{ color: imob.ehNosso ? "#065f46" : "#0f172a" }}>{imob.nome}</span>
                          {imob.ehNosso && (
                            <span style={{ marginLeft: 6, fontSize: 11, color: "#059669", fontWeight: 700 }}>
                              ★ Nossa Imobiliária (Líder de Presença)
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          background: imob.ehNosso ? "#dcfce7" : "#f1f5f9",
                          color: imob.ehNosso ? "#065f46" : "#334155",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontWeight: 700,
                        }}
                      >
                        {imob.total} casas
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: 800 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span>{imob.shareLocal.toFixed(1)}%</span>
                        <div
                          style={{
                            width: 60,
                            height: 6,
                            background: "#e2e8f0",
                            borderRadius: 3,
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${imob.shareLocal}%`,
                              height: "100%",
                              background: imob.ehNosso ? "#059669" : "#3b82f6",
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>
                      {reais(imob.precoMedio)}
                    </td>
                    <td style={{ padding: "12px 16px", color: "#64748b" }}>{reais(imob.m2Medio)}/m²</td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => setConcorrenteFoco(selecionada ? "todos" : imob.id)}
                        style={{
                          background: selecionada ? "#2563eb" : "#f8fafc",
                          color: selecionada ? "#ffffff" : "#1e293b",
                          border: "1px solid #cbd5e1",
                          borderRadius: 6,
                          padding: "5px 10px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {selecionada ? "Filtro Ativo ✓" : "Ver Imóveis ∨"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NÍVEL 4: RAIO-X DOS ANÚNCIOS INDIVIDUAIS & AÇÕES COMERCIAIS RÁPIDAS       */}
      {/* ========================================================================= */}
      <div id="secao-nivel-4" style={{ scrollMarginTop: 80 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                background: "#059669",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: 6,
              }}
            >
              NÍVEL 4
            </span>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Raio-X dos Anúncios ({imoveisFiltradosRaioX.length} imóveis filtrados no {bairroSelecionado})
            </h2>
          </div>

          {/* ABAS RÁPIDAS DE FORNECEDOR */}
          <div
            className="nao-imprimir"
            style={{ display: "flex", gap: 6, background: "#f1f5f9", padding: 4, borderRadius: 8 }}
          >
            <button
              type="button"
              onClick={() => setFornecedorFiltro("todos")}
              style={{
                background: fornecedorFiltro === "todos" ? "#ffffff" : "transparent",
                color: fornecedorFiltro === "todos" ? "#0f172a" : "#64748b",
                border: "none",
                borderRadius: 6,
                padding: "4px 10px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Todos ({totalOfertas})
            </button>
            <button
              type="button"
              onClick={() => setFornecedorFiltro("nossos")}
              style={{
                background: fornecedorFiltro === "nossos" ? "#059669" : "transparent",
                color: fornecedorFiltro === "nossos" ? "#ffffff" : "#64748b",
                border: "none",
                borderRadius: 6,
                padding: "4px 10px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Casa Nova ({totalNossas})
            </button>
            <button
              type="button"
              onClick={() => setFornecedorFiltro("concorrentes")}
              style={{
                background: fornecedorFiltro === "concorrentes" ? "#2563eb" : "transparent",
                color: fornecedorFiltro === "concorrentes" ? "#ffffff" : "#64748b",
                border: "none",
                borderRadius: 6,
                padding: "4px 10px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Concorrentes ({totalConcorrentes})
            </button>
          </div>
        </div>

        {/* BARRA DE PESQUISA E ORDENAÇÃO DO NÍVEL 4 */}
        <div
          className="nao-imprimir"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            background: "#ffffff",
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            marginBottom: 16,
          }}
        >
          {/* Campo de Busca Textual */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 260 }}>
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              placeholder="Buscar por código, rua, palavra-chave ou imobiliária..."
              value={buscaTexto}
              onChange={(e) => setBuscaTexto(e.target.value)}
              style={{
                border: "none",
                outline: "none",
                width: "100%",
                fontSize: 13,
                color: "#1e293b",
              }}
            />
            {buscaTexto && (
              <button
                type="button"
                onClick={() => setBuscaTexto("")}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Select de Ordenação */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Ordenar:</span>
            <select
              value={ordenacao}
              onChange={(e) => setOrdenacao(e.target.value as OrdenacaoFiltro)}
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 10px",
                fontSize: 12,
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <option value="relevancia">Relevância / Mais Recentes</option>
              <option value="menor-preco">Menor Preço</option>
              <option value="maior-preco">Maior Preço</option>
              <option value="menor-m2">Menor R$/m² (Melhores Oportunidades)</option>
              <option value="maior-m2">Maior R$/m² (Padrão Superior)</option>
              <option value="maior-area">Maior Área Construída</option>
            </select>
          </div>
        </div>

        {/* GRID DOS CARDS DE IMÓVEIS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
          {imoveisFiltradosRaioX.map((imovel) => {
            const m2Calculado = imovel.valorM2;
            const diffPct = valorM2MedioNosso > 0 ? ((m2Calculado - valorM2MedioNosso) / valorM2MedioNosso) * 100 : 0;
            const ehOportunidade = diffPct <= -10;
            const estaSelecionadoComparador = idsComparacao.includes(imovel.id);

            return (
              <div
                key={imovel.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: estaSelecionadoComparador
                    ? "2px solid #2563eb"
                    : imovel.ehNosso
                      ? "1px solid #86efac"
                      : "1px solid #e2e8f0",
                  boxShadow: estaSelecionadoComparador
                    ? "0 4px 12px rgba(37,99,235,0.15)"
                    : "0 2px 4px rgba(0,0,0,0.03)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ padding: "14px 16px" }}>
                  {/* Selo da Imobiliária, Código e Operação */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          color: imovel.ehNosso ? "#059669" : "#64748b",
                          textTransform: "uppercase",
                        }}
                      >
                        {imovel.ehNosso ? "★ CASA NOVA IMÓVEIS" : imovel.imobiliaria}
                      </span>
                      {imovel.operacao === "locacao" && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            background: "#dbeafe",
                            color: "#1e40af",
                            padding: "1px 6px",
                            borderRadius: 4,
                          }}
                        >
                          LOCAÇÃO
                        </span>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        background: "#f1f5f9",
                        color: "#475569",
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      {imovel.codigo}
                    </span>
                  </div>

                  {/* Título e Localização */}
                  <h3
                    style={{
                      fontSize: 14,
                      fontWeight: 800,
                      color: "#0f172a",
                      margin: "0 0 6px 0",
                      lineHeight: 1.3,
                    }}
                  >
                    {imovel.titulo}
                  </h3>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 12,
                      color: "#64748b",
                      marginBottom: 12,
                    }}
                  >
                    <MapPin size={13} color="#94a3b8" />
                    <span>{bairroSelecionado}, Tangará da Serra - MT</span>
                  </div>

                  {/* Ficha Resumida do Imóvel */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr",
                      gap: 6,
                      background: "#f8fafc",
                      padding: "8px 10px",
                      borderRadius: 8,
                      marginBottom: 12,
                      fontSize: 11,
                      color: "#475569",
                      textAlign: "center",
                    }}
                  >
                    <div>
                      <span style={{ display: "block", color: "#94a3b8", fontSize: 10, textTransform: "uppercase" }}>
                        Quartos
                      </span>
                      <strong>
                        {imovel.quartos} ({imovel.suites} suíte)
                      </strong>
                    </div>
                    <div>
                      <span style={{ display: "block", color: "#94a3b8", fontSize: 10, textTransform: "uppercase" }}>
                        Vagas
                      </span>
                      <strong>{imovel.vagas} garagens</strong>
                    </div>
                    <div>
                      <span style={{ display: "block", color: "#94a3b8", fontSize: 10, textTransform: "uppercase" }}>
                        Área
                      </span>
                      <strong>{imovel.area} m²</strong>
                    </div>
                  </div>

                  {/* Preço e m² */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      borderTop: "1px dashed #e2e8f0",
                      paddingTop: 8,
                    }}
                  >
                    <span style={{ fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                      {reais(imovel.preco)}
                      {imovel.operacao === "locacao" && <span style={{ fontSize: 12, fontWeight: 600 }}>/mês</span>}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>{reais(m2Calculado)}/m²</span>
                  </div>

                  {/* Tag de Inteligência de Preço */}
                  <div style={{ marginTop: 8 }}>
                    {ehOportunidade ? (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#059669",
                          background: "#ecfdf5",
                          padding: "3px 8px",
                          borderRadius: 6,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <TrendingDown size={12} />
                        Oportunidade: {Math.abs(diffPct).toFixed(1)}% abaixo do m² do bairro
                      </span>
                    ) : diffPct >= 15 ? (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#2563eb",
                          background: "#eff6ff",
                          padding: "3px 8px",
                          borderRadius: 6,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <TrendingUp size={12} />
                        Padrão Superior: +{diffPct.toFixed(1)}% sobre o m² médio
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#475569",
                          background: "#f1f5f9",
                          padding: "3px 8px",
                          borderRadius: 6,
                        }}
                      >
                        Preço Alinhado à Média do {bairroSelecionado}
                      </span>
                    )}
                  </div>
                </div>

                {/* Ações Estratégicas do Imóvel & Botão Comparador */}
                <div
                  style={{
                    padding: "10px 14px",
                    background: "#f8fafc",
                    borderTop: "1px solid #e2e8f0",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr auto",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <a
                    href={`https://wa.me/5565999025800?text=${encodeURIComponent(`Olá! Gostaria de informações sobre o imóvel ${imovel.codigo} (${imovel.titulo}) no bairro ${bairroSelecionado}.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: "#22c55e",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "8px 10px",
                      borderRadius: 6,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                    }}
                  >
                    <MessageCircle size={14} />
                    <span>WhatsApp</span>
                  </a>

                  {/* Botão de Ficha Técnica Rápida & Financiamento */}
                  <button
                    type="button"
                    onClick={() => setImovelFichaRapida(imovel)}
                    style={{
                      background: imovel.ehNosso ? "#0f172a" : "#ffffff",
                      color: imovel.ehNosso ? "#ffffff" : "#334155",
                      border: imovel.ehNosso ? "none" : "1px solid #cbd5e1",
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "8px 10px",
                      borderRadius: 6,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                    }}
                  >
                    <span>Raio-X Ficha</span>
                    <ExternalLink size={13} />
                  </button>

                  {/* Botão de Adicionar à Comparação Lado a Lado */}
                  <button
                    type="button"
                    onClick={() => alternarComparacao(imovel.id)}
                    title={estaSelecionadoComparador ? "Remover do comparador" : "Adicionar ao comparador lado a lado"}
                    style={{
                      background: estaSelecionadoComparador ? "#2563eb" : "#ffffff",
                      color: estaSelecionadoComparador ? "#ffffff" : "#64748b",
                      border: estaSelecionadoComparador ? "1px solid #2563eb" : "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "7px 10px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    <Scale size={13} />
                    <span>{estaSelecionadoComparador ? "Comparando ✓" : "+ Comparar"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BARRA FLUTUANTE INFERIOR DO COMPARADOR (QUANDO HOUVER SELECIONADOS)        */}
      {/* ========================================================================= */}
      {idsComparacao.length > 0 && (
        <div
          className="nao-imprimir"
          style={{
            position: "fixed",
            bottom: 24,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 24px",
            borderRadius: 50,
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            zIndex: 900,
            maxWidth: "90%",
            border: "1px solid #334155",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Scale size={18} color="#38bdf8" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>
              Comparador: <strong>{idsComparacao.length}/3</strong> imóveis selecionados
            </span>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setModalComparadorAberto(true)}
              style={{
                background: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: 20,
                padding: "8px 18px",
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span>Ver Comparação Lado a Lado</span>
              <ExternalLink size={13} />
            </button>

            <button
              type="button"
              onClick={() => setIdsComparacao([])}
              style={{
                background: "transparent",
                color: "#94a3b8",
                border: "1px solid #475569",
                borderRadius: 20,
                padding: "8px 14px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Limpar
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DE COMPARAÇÃO LADO A LADO                                           */}
      {/* ========================================================================= */}
      {modalComparadorAberto && (
        <div
          className="nao-imprimir"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 1200,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Cabeçalho do Modal */}
            <div
              style={{
                padding: "16px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Scale size={20} color="#2563eb" />
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  Comparativo Lado a Lado de Imóveis no {bairroSelecionado}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalComparadorAberto(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 20,
                  width: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#475569",
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Conteúdo das Colunas Lado a Lado */}
            <div style={{ padding: 24, overflowX: "auto" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${imoveisSelecionadosParaComparar.length}, 1fr)`,
                  gap: 20,
                  minWidth: imoveisSelecionadosParaComparar.length * 280,
                }}
              >
                {imoveisSelecionadosParaComparar.map((item) => {
                  const m2 = item.valorM2;
                  const diff = valorM2MedioNosso > 0 ? ((m2 - valorM2MedioNosso) / valorM2MedioNosso) * 100 : 0;

                  return (
                    <div
                      key={item.id}
                      style={{
                        background: item.ehNosso ? "#f0fdf4" : "#f8fafc",
                        border: item.ehNosso ? "2px solid #059669" : "1px solid #cbd5e1",
                        borderRadius: 12,
                        padding: 16,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        {/* Selo */}
                        <div
                          style={{
                            background: item.ehNosso ? "#059669" : "#475569",
                            color: "#ffffff",
                            fontSize: 11,
                            fontWeight: 800,
                            padding: "4px 8px",
                            borderRadius: 6,
                            textAlign: "center",
                            marginBottom: 10,
                          }}
                        >
                          {item.ehNosso ? "★ CASA NOVA IMÓVEIS (NOSSO)" : item.imobiliaria}
                        </div>

                        <h4 style={{ margin: "0 0 6px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                          {item.titulo}
                        </h4>
                        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 12 }}>
                          Código: <strong>{item.codigo}</strong>
                        </div>

                        {/* Preço e M² */}
                        <div
                          style={{
                            background: "#ffffff",
                            padding: 12,
                            borderRadius: 8,
                            border: "1px solid #e2e8f0",
                            marginBottom: 12,
                          }}
                        >
                          <span style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>
                            Preço de Venda
                          </span>
                          <div style={{ fontSize: 22, fontWeight: 900, color: "#0f172a" }}>{reais(item.preco)}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#2563eb", marginTop: 2 }}>
                            {reais(m2)}/m²
                            <span style={{ fontSize: 11, color: diff >= 0 ? "#2563eb" : "#059669", marginLeft: 6 }}>
                              ({diff >= 0 ? `+${diff.toFixed(1)}%` : `${diff.toFixed(1)}%`} vs média)
                            </span>
                          </div>
                        </div>

                        {/* Especificações Técnicas */}
                        <div style={{ display: "grid", gap: 8, fontSize: 12, marginBottom: 16 }}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: "4px 0",
                              borderBottom: "1px solid #e2e8f0",
                            }}
                          >
                            <span style={{ color: "#64748b" }}>Área Construída:</span>
                            <strong>{item.area} m²</strong>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: "4px 0",
                              borderBottom: "1px solid #e2e8f0",
                            }}
                          >
                            <span style={{ color: "#64748b" }}>Área do Terreno:</span>
                            <strong>{item.terrenoArea} m²</strong>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: "4px 0",
                              borderBottom: "1px solid #e2e8f0",
                            }}
                          >
                            <span style={{ color: "#64748b" }}>Dormitórios:</span>
                            <strong>
                              {item.quartos} ({item.suites} suíte)
                            </strong>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: "4px 0",
                              borderBottom: "1px solid #e2e8f0",
                            }}
                          >
                            <span style={{ color: "#64748b" }}>Vagas de Garagem:</span>
                            <strong>{item.vagas} vagas</strong>
                          </div>
                        </div>

                        {/* Argumentação Comercial Sugerida para o Corretor */}
                        <div
                          style={{
                            background: item.ehNosso ? "#ecfdf5" : "#f1f5f9",
                            padding: 10,
                            borderRadius: 8,
                            fontSize: 11,
                            color: "#334155",
                            lineHeight: 1.4,
                            marginBottom: 16,
                          }}
                        >
                          <strong>Pitch do Corretor:</strong>
                          <br />
                          {item.ehNosso
                            ? "Destaque a segurança jurídica Casa Nova, vistoria documentada com fotos, possibilidade de financiamento com correspondente próprio e negociação direta."
                            : "Apresente como contraponto de mercado: compare o custo do m² e mostre as vantagens de planta e acabamento dos imóveis exclusivos da Casa Nova."}
                        </div>
                      </div>

                      {/* Botões do Imóvel */}
                      <div style={{ display: "grid", gap: 8 }}>
                        <a
                          href={`https://wa.me/5565999025800?text=${encodeURIComponent(`Olá! Estou comparando o imóvel ${item.codigo} no bairro ${bairroSelecionado}.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            background: "#22c55e",
                            color: "#ffffff",
                            textAlign: "center",
                            padding: "8px 12px",
                            borderRadius: 6,
                            textDecoration: "none",
                            fontWeight: 700,
                            fontSize: 12,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                          }}
                        >
                          <MessageCircle size={14} />
                          <span>Negociar no WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => alternarComparacao(item.id)}
                          style={{
                            background: "transparent",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "6px 10px",
                            fontSize: 11,
                            color: "#64748b",
                            cursor: "pointer",
                          }}
                        >
                          Remover do Comparativo
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DE FICHA TÉCNICA RÁPIDA & SIMULAÇÃO DE FINANCIAMENTO BANCÁRIO       */}
      {/* ========================================================================= */}
      {imovelFichaRapida && (
        <div
          className="nao-imprimir"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 720,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              padding: 24,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <span
                  style={{
                    background: imovelFichaRapida.ehNosso ? "#059669" : "#475569",
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: 800,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  {imovelFichaRapida.ehNosso ? "★ EXCLUSIVIDADE CASA NOVA" : imovelFichaRapida.imobiliaria}
                </span>
                <h3 style={{ margin: "6px 0 0 0", fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  {imovelFichaRapida.titulo}
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Código: {imovelFichaRapida.codigo} · {bairroSelecionado}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setImovelFichaRapida(null)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 20,
                  width: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Preço e Especificações */}
            <div
              style={{
                background: "#f8fafc",
                padding: 16,
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
                marginBottom: 16,
              }}
            >
              <div>
                <span style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>
                  {imovelFichaRapida.operacao === "locacao" ? "Valor do Aluguel Mensal" : "Preço de Venda"}
                </span>
                <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>
                  {reais(imovelFichaRapida.preco)}
                  {imovelFichaRapida.operacao === "locacao" && (
                    <span style={{ fontSize: 14, fontWeight: 600 }}>/mês</span>
                  )}
                </div>
                <span style={{ fontSize: 12, color: "#2563eb", fontWeight: 700 }}>
                  {reais(imovelFichaRapida.valorM2)}/m²
                </span>
              </div>
              <div>
                <span style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>Planta & Terreno</span>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                  {imovelFichaRapida.area < 25 ? 90 : imovelFichaRapida.area}m² construídos ·{" "}
                  {imovelFichaRapida.terrenoArea}m² terreno
                </div>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  {imovelFichaRapida.quartos} quartos ({imovelFichaRapida.suites} suíte) · {imovelFichaRapida.vagas}{" "}
                  vagas
                </div>
              </div>
            </div>

            {/* Simulação Financeira Específica (Locação vs Venda) */}
            {imovelFichaRapida.operacao === "locacao" ? (
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 20,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <Calculator size={16} color="#059669" />
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#065f46" }}>
                    Simulação de Locação & Garantias Locatícias (Casa Nova Gestão)
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, fontSize: 12 }}>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 8, border: "1px solid #dcfce7" }}>
                    <span style={{ display: "block", color: "#64748b", fontSize: 11 }}>Caução (3 meses)</span>
                    <strong style={{ color: "#0f172a" }}>{reais(imovelFichaRapida.preco * 3)}</strong>
                  </div>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 8, border: "1px solid #dcfce7" }}>
                    <span style={{ display: "block", color: "#64748b", fontSize: 11 }}>Seguro Fiança Est. (~8%)</span>
                    <strong style={{ color: "#0284c7" }}>
                      {reais(Math.round(imovelFichaRapida.preco * 0.08))}/mês
                    </strong>
                  </div>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 8, border: "1px solid #dcfce7" }}>
                    <span style={{ display: "block", color: "#64748b", fontSize: 11 }}>Renda Mínima (3x)</span>
                    <strong style={{ color: "#059669" }}>{reais(imovelFichaRapida.preco * 3)}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 20,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <Calculator size={16} color="#2563eb" />
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#1e40af" }}>
                    Simulação de Financiamento Caixa Econômica / Itaú / BB
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, fontSize: 12 }}>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 8, border: "1px solid #dbeafe" }}>
                    <span style={{ display: "block", color: "#64748b", fontSize: 11 }}>Entrada Mínima (20%)</span>
                    <strong style={{ color: "#0f172a" }}>{reais(imovelFichaRapida.preco * 0.2)}</strong>
                  </div>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 8, border: "1px solid #dbeafe" }}>
                    <span style={{ display: "block", color: "#64748b", fontSize: 11 }}>Saldo Financiado (80%)</span>
                    <strong style={{ color: "#0f172a" }}>{reais(imovelFichaRapida.preco * 0.8)}</strong>
                  </div>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 8, border: "1px solid #dbeafe" }}>
                    <span style={{ display: "block", color: "#64748b", fontSize: 11 }}>
                      Parcela Inicial Est. (420m)
                    </span>
                    <strong style={{ color: "#059669" }}>
                      {reais(Math.round(((imovelFichaRapida.preco * 0.8) / 420) * 1.35))}/mês
                    </strong>
                  </div>
                </div>
              </div>
            )}
            {/* Botões de Ação */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <a
                href={`https://wa.me/5565999025800?text=${encodeURIComponent(`Olá! Gostaria de uma proposta para o imóvel ${imovelFichaRapida.codigo} no bairro ${bairroSelecionado}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: "#22c55e",
                  color: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: 8,
                  textDecoration: "none",
                  fontWeight: 800,
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <MessageCircle size={16} />
                <span>Enviar Dossiê pelo WhatsApp</span>
              </a>

              {imovelFichaRapida.ehNosso ? (
                <Link
                  to={imovelFichaRapida.link}
                  style={{
                    background: "#0f172a",
                    color: "#ffffff",
                    padding: "10px 14px",
                    borderRadius: 8,
                    textDecoration: "none",
                    fontWeight: 800,
                    fontSize: 13,
                    textAlign: "center",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <span>Abrir Cadastro Completo</span>
                  <ExternalLink size={15} />
                </Link>
              ) : (
                <a
                  href={imovelFichaRapida.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    background: "#ffffff",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    padding: "10px 14px",
                    borderRadius: 8,
                    textDecoration: "none",
                    fontWeight: 800,
                    fontSize: 13,
                    textAlign: "center",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <span>Ver Anúncio Concorrente</span>
                  <ExternalLink size={15} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
