import {
  ArrowLeft,
  Building,
  ChevronDown,
  DollarSign,
  ExternalLink,
  Flame,
  Home,
  Layers,
  MapPin,
  MessageCircle,
  Percent,
  Plus,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type ImovelAdmin, SITE } from "../lib/api";
import { reais } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useRaizGestao } from "../painel/gestao/rotas";
import {
  ANUNCIOS_MERCADO_TGA,
  type AnuncioConcorrente,
  IMOVEIS_NOSSOS_INICIAIS,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";
import GeradorNovosNegociosIA from "./GeradorNovosNegociosIA";

type FocoAnalise = "todos" | "share" | "preco" | "concorrencia" | "oportunidades" | "investidor" | "construir";
type OperacaoFiltro = "venda" | "locacao";
type TipoImovelFiltro = "todos" | "casa" | "terreno" | "apartamento" | "comercial" | "rural";
type FaixaPrecoFiltro = "todas" | "economica" | "medio" | "alto";

export function MercadoRegiaoDetalhe() {
  const raiz = useRaizGestao();
  const [params, setParams] = useSearchParams();

  // Parâmetros de URL
  const bairroUrl = params.get("bairro") || "Jardim Tarumã";
  const focoUrl = (params.get("foco") as FocoAnalise) || "todos";

  const [bairroSelecionado, setBairroSelecionado] = useState(bairroUrl);
  const [focoAtivo, setFocoAtivo] = useState<FocoAnalise>(focoUrl);

  // Filtros de Operação (Venda vs Locação)
  const [operacaoFiltro, setOperacaoFiltro] = useState<OperacaoFiltro>(
    params.get("operacao") === "locacao" ? "locacao" : "venda",
  );
  const [tipoImovelFiltro, setTipoImovelFiltro] = useState<TipoImovelFiltro>("todos");
  const statusUrl = (params.get("status") as "todos" | "ativo" | "novo" | "retirado") || "todos";
  const [statusFiltro, setStatusFiltro] = useState<"todos" | "ativo" | "novo" | "retirado">(statusUrl);

  // Estados dos Níveis 2, 3 e 4
  const [faixaPreco, setFaixaPreco] = useState<FaixaPrecoFiltro>("todas");
  const [quartosFiltro, setQuartosFiltro] = useState<number | "todos">("todos");
  const [concorrenteFoco, setConcorrenteFoco] = useState<string | "todos">("todos");

  const site = !SITE || SITE.includes("localhost") ? "casanova" : SITE;
  const acervo = useCarregar(() => api.imobiliaria.admin.imoveis.listar.query({ site }), [site]);
  const radar = useCarregar(() => api.leiloes.mercado.consultar.query({ site }), [site]);
  const imoveisNossos = useMemo<ImovelAdmin[]>(() => {
    if (acervo.dados && acervo.dados.length > 0) return acervo.dados;
    return IMOVEIS_NOSSOS_INICIAIS;
  }, [acervo.dados]);

  const anuncios = useMemo<AnuncioConcorrente[]>(() => {
    if (radar.dados?.anuncios && radar.dados.anuncios.length > 0) {
      return radar.dados.anuncios.map((anuncio) => {
        const ativo = radar.dados?.analises.some((a) => a.anuncio.id === anuncio.id);
        const novo = ativo && Date.parse(anuncio.primeiraVezEm) >= Date.parse(radar.dados!.consultadoEm) - 7 * 86400000;
        return {
          ...anuncio,
          preco: anuncio.preco ?? 0,
          area: anuncio.area ?? 0,
          quartos: anuncio.quartos ?? 0,
          banheiros: anuncio.banheiros ?? 0,
          vagas: anuncio.vagas ?? 0,
          bairro: normalizarBairroTga(anuncio.bairro),
          status: ativo ? (novo ? "novo" : "ativo") : "retirado",
        };
      });
    }
    return ANUNCIOS_MERCADO_TGA;
  }, [radar.dados]);

  // Sincronizar parâmetro da URL quando o usuário trocar o bairro
  const trocarBairro = (novoBairro: string) => {
    setBairroSelecionado(novoBairro);
    setFaixaPreco("todas");
    setQuartosFiltro("todos");
    setConcorrenteFoco("todos");
    setParams({ bairro: novoBairro, foco: focoAtivo });
  };

  const trocarFoco = (novoFoco: FocoAnalise) => {
    setFocoAtivo(novoFoco);
    setParams({ bairro: bairroSelecionado, foco: novoFoco });
  };

  // Normalização do bairro selecionado
  const bairroNorm = normalizarBairroTga(bairroSelecionado);

  // 1. Nossos imóveis no bairro
  const nossosNoBairro = useMemo(() => {
    return (imoveisNossos ?? [])
      .map((i) => ({ ...i, precoComparacao: operacaoFiltro === "locacao" ? i.precoAluguel : i.precoVenda }))
      .filter((i) => {
        if (i.status !== "publicado") return false;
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
  }, [imoveisNossos, bairroNorm, bairroSelecionado, operacaoFiltro, tipoImovelFiltro]);

  // 2. Concorrentes no bairro
  const concorrentesNoBairro = useMemo(() => {
    const filtrarConcorrente = (c: NonNullable<typeof anuncios>[number]) => {
      if (
        c.fonte === "acervo" ||
        normalizarBairroTga(c.cidade) !== normalizarBairroTga("Tangará da Serra") ||
        c.operacao === "leilao"
      )
        return false;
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

    return (anuncios ?? []).filter(filtrarConcorrente);
  }, [anuncios, bairroNorm, bairroSelecionado, operacaoFiltro, tipoImovelFiltro, statusFiltro]);

  // Totalizadores de Nível 1
  const totalNossas = nossosNoBairro.length;
  const totalConcorrentes = concorrentesNoBairro.length;
  const totalOfertas = totalNossas + totalConcorrentes;
  const shareNosso = totalOfertas > 0 ? (totalNossas / totalOfertas) * 100 : 0;

  // Preço Médio Casa Nova
  const somaPrecoNosso = nossosNoBairro.reduce((acc, i) => acc + (i.precoComparacao || 0), 0);
  const qtdPrecosNossos = nossosNoBairro.filter((i) => (i.precoComparacao ?? 0) > 0).length;
  const precoMedioNosso = qtdPrecosNossos ? Math.round(somaPrecoNosso / qtdPrecosNossos) : 0;

  // Preço Médio Concorrentes
  const somaPrecoConc = concorrentesNoBairro.reduce((acc, c) => acc + (c.preco || 0), 0);
  const precoMedioConc = totalConcorrentes > 0 ? Math.round(somaPrecoConc / totalConcorrentes) : 0;

  // Spread percentual de preço (+/- %)
  const spreadPreco = precoMedioConc > 0 ? ((precoMedioNosso - precoMedioConc) / precoMedioConc) * 100 : 0;

  // Valor do m² Médio
  const m2Nossos = nossosNoBairro.filter((i) => (i.areaConstruida ?? 0) > 0 && (i.precoComparacao ?? 0) > 0);
  const somaM2Nosso = m2Nossos.reduce((acc, i) => acc + i.precoComparacao! / i.areaConstruida!, 0);
  const valorM2MedioNosso = m2Nossos.length ? Math.round(somaM2Nosso / m2Nossos.length) : 0;
  const m2Externos = concorrentesNoBairro.filter(
    (c) =>
      (!("baseArea" in c) || (c as unknown as { baseArea?: string }).baseArea === "construida") && (c.area ?? 0) > 0,
  );
  const somaM2Conc = m2Externos.reduce((acc, c) => acc + c.preco / c.area!, 0);
  const valorM2MedioConc = m2Externos.length ? Math.round(somaM2Conc / m2Externos.length) : 0;

  // VGV Estimado no Bairro
  const vgvTotal = somaPrecoNosso + somaPrecoConc;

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

  // NÍVEL 2: Microsegmentação por Faixa de Preço
  const segmentacaoFaixas = useMemo(() => {
    const calcularSegmento = (min: number, max: number) => {
      const n = nossosNoBairro.filter(
        (i) => (i.precoComparacao ?? 0) > 0 && (i.precoComparacao || 0) >= min && (i.precoComparacao || 0) < max,
      );
      const c = concorrentesNoBairro.filter((item) => (item.preco || 0) >= min && (item.preco || 0) < max);
      const tot = n.length + c.length;
      const sh = tot > 0 ? (n.length / tot) * 100 : 0;
      const pMed =
        tot > 0
          ? Math.round(
              (n.reduce((a, b) => a + (b.precoComparacao || 0), 0) + c.reduce((a, b) => a + (b.preco || 0), 0)) / tot,
            )
          : 0;
      return { nossas: n.length, concorrentes: c.length, total: tot, share: sh, precoMedio: pMed };
    };

    return {
      economica: calcularSegmento(0, 400000),
      medio: calcularSegmento(400000, 800000),
      alto: calcularSegmento(800000, 50000000),
    };
  }, [nossosNoBairro, concorrentesNoBairro]);

  // NÍVEL 3: Agrupamento por Imobiliária no Bairro
  const rankingImobiliariasNoBairro = useMemo(() => {
    const mapa = new Map<string, { total: number; somaPreco: number; somaM2: number; qtdM2: number }>();

    // Adiciona Casa Nova
    if (totalNossas > 0) {
      mapa.set("casanova", {
        total: totalNossas,
        somaPreco: somaPrecoNosso,
        somaM2: somaM2Nosso,
        qtdM2: m2Nossos.length,
      });
    }

    // Adiciona Concorrentes
    for (const c of concorrentesNoBairro) {
      const fonte = c.fonte || "outras";
      const atual = mapa.get(fonte) || { total: 0, somaPreco: 0, somaM2: 0, qtdM2: 0 };
      atual.total += 1;
      atual.somaPreco += c.preco || 0;
      if (c.baseArea === "construida" && c.area) {
        atual.somaM2 += c.preco / c.area;
        atual.qtdM2++;
      }
      mapa.set(fonte, atual);
    }

    return Array.from(mapa.entries())
      .map(([id, dados]) => {
        const nome = id === "casanova" ? "Casa Nova Imóveis (Nossos)" : obterNomeConcorrente(id);
        const qtdPrecos = id === "casanova" ? qtdPrecosNossos : dados.total;
        const precoMed = qtdPrecos > 0 ? Math.round(dados.somaPreco / qtdPrecos) : 0;
        const m2Med = dados.qtdM2 ? Math.round(dados.somaM2 / dados.qtdM2) : 0;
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
  }, [concorrentesNoBairro, totalNossas, somaPrecoNosso, somaM2Nosso, m2Nossos.length, totalOfertas, qtdPrecosNossos]);

  // NÍVEL 4: Lista Filtrada de Imóveis para Raio-X Detalhado
  const imoveisFiltradosRaioX = useMemo(() => {
    // 1. Itens da Casa Nova
    const itensNossosFormatados = nossosNoBairro.map((i) => ({
      id: `nosso-${i.id}`,
      origemId: i.id,
      codigo: i.codigo,
      titulo: i.titulo,
      imobiliaria: "Casa Nova Imóveis",
      ehNosso: true,
      preco: i.precoComparacao || 0,
      area: i.areaConstruida ?? null,
      terrenoArea: i.areaTerreno ?? null,
      quartos: i.quartos ?? null,
      suites: i.suites ?? null,
      vagas: i.vagas ?? null,
      link: `${raiz}/imoveis/${i.id}`,
      status: "ativo",
    }));

    // 2. Itens dos Concorrentes
    const itensConcFormatados = concorrentesNoBairro.map((c) => ({
      id: `conc-${c.id}`,
      origemId: c.id,
      codigo: c.referencia,
      titulo: c.titulo,
      imobiliaria: obterNomeConcorrente(c.fonte),
      ehNosso: false,
      preco: c.preco || 0,
      area: c.baseArea === "construida" ? c.area : null,
      terrenoArea: c.baseArea === "terreno" ? c.area : null,
      quartos: c.quartos ?? null,
      suites: c.suites ?? null,
      vagas: c.vagas ?? null,
      link: c.url || "#",
      status: undefined,
    }));

    let combinados = [...itensNossosFormatados, ...itensConcFormatados];

    // Filtro por Concorrente
    if (concorrenteFoco !== "todos") {
      if (concorrenteFoco === "casanova") {
        combinados = combinados.filter((item) => item.ehNosso);
      } else {
        const nomeAlvo = obterNomeConcorrente(concorrenteFoco).toLowerCase();
        combinados = combinados.filter((item) => item.imobiliaria.toLowerCase().includes(nomeAlvo));
      }
    }

    // Filtro por Faixa de Preço
    if (faixaPreco === "economica") {
      combinados = combinados.filter((item) => item.preco < 400000);
    } else if (faixaPreco === "medio") {
      combinados = combinados.filter((item) => item.preco >= 400000 && item.preco < 800000);
    } else if (faixaPreco === "alto") {
      combinados = combinados.filter((item) => item.preco >= 800000);
    }

    // Filtro por Quartos
    if (quartosFiltro !== "todos") {
      if (quartosFiltro === 4) {
        combinados = combinados.filter((item) => item.quartos !== null && item.quartos >= 4);
      } else {
        combinados = combinados.filter((item) => item.quartos === quartosFiltro);
      }
    }

    return combinados;
  }, [nossosNoBairro, concorrentesNoBairro, concorrenteFoco, faixaPreco, quartosFiltro, raiz]);

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 24px", color: "#1e293b" }}>
      {(acervo.erro || radar.erro) && <p role="status">Parte dos dados do mercado está indisponível.</p>}
      {/* NAVEGAÇÃO E CABEÇALHO SUPERIOR */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 20,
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
              padding: "8px 14px",
              color: "#334155",
              fontWeight: 600,
              fontSize: 13,
              textDecoration: "none",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          >
            <ArrowLeft size={16} />
            <span>Voltar ao Mapa da Região</span>
          </Link>

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  background: "#e0f2fe",
                  color: "#0369a1",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 6,
                }}
              >
                RAIO-X DETALHADO DO BAIRRO
              </span>
              <span style={{ fontSize: 12, color: "#64748b" }}>Tangará da Serra · Mato Grosso</span>
            </div>
            <h1
              style={{
                margin: "4px 0 0 0",
                fontSize: 24,
                fontWeight: 800,
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span>{bairroSelecionado}</span>
              <span
                style={{
                  fontSize: 14,
                  color: "#059669",
                  fontWeight: 700,
                  background: "#ecfdf5",
                  padding: "2px 10px",
                  borderRadius: 12,
                }}
              >
                {shareNosso.toFixed(1)}% da amostra
              </span>
            </h1>
          </div>
        </div>

        {/* SELETOR DE BAIRRO E BOTÃO NOVA CAPTAÇÃO */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {/* Seletor de Operação (Venda vs Locação) */}
          <div style={{ display: "flex", background: "#f1f5f9", padding: 3, borderRadius: 8, gap: 4 }}>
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
            <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Trocar Bairro:</span>
            <select
              value={bairroSelecionado}
              onChange={(e) => trocarBairro(e.target.value)}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 13,
                fontWeight: 600,
                color: "#1e293b",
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

          <Link
            to={`/plataforma/imoveis/novo?bairro=${encodeURIComponent(bairroSelecionado)}`}
            className="botao-captacao-esmeralda"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              padding: "9px 18px",
              borderRadius: 8,
              textDecoration: "none",
              boxShadow: "0 2px 6px rgba(5,150,105,0.35)",
            }}
          >
            <Plus size={16} color="#ffffff" strokeWidth={2.5} />
            <span>+ Nova Captação no {bairroSelecionado}</span>
          </Link>
        </div>
      </div>

      {/* NAVEGAÇÃO POR FOCO ESTRATÉGICO */}
      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 20,
          background: "#f1f5f9",
          padding: 6,
          borderRadius: 10,
          overflowX: "auto",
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
          <span>Visão Completa (Todos os Níveis)</span>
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
          <span>Foco: Share & Penetração</span>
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
          <span>Foco: Preço & m²</span>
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
          <span>Foco: Concorrentes Locais ({rankingImobiliariasNoBairro.length})</span>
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
          <span>Foco: Oportunidades de Captação</span>
        </button>
      </div>

      {/* NÍVEL EXCLUSIVO: ESTUDO DE VIABILIDADE CONSTRUIR VS COMPRAR PRONTO */}
      {(focoAtivo === "construir" || focoAtivo === "todos") && (
        <div style={{ marginTop: 24, marginBottom: 28 }} className="nao-imprimir">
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
              Cenários dependem de custos e premissas conferidos
            </span>
          </div>
          <GeradorNovosNegociosIA bairroPadrao={bairroSelecionado} />
        </div>
      )}
      {/* ========================================================================= */}
      {/* NÍVEL 1: VISÃO MACRO & DIAGNÓSTICO ESTRATÉGICO DO BAIRRO                   */}
      {/* ========================================================================= */}
      <div style={{ marginBottom: 28 }}>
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
              <span>Participação na amostra</span>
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
                {precoMedioNosso ? reais(precoMedioNosso) : "Sem dados"}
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
              Concorrência média: <strong>{precoMedioConc ? reais(precoMedioConc) : "Sem dados"}</strong>
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: "#0284c7", fontWeight: 600 }}>
              {spreadPreco >= 0 ? "✓ Imóveis Casa Nova com acabamento superior" : "✓ Preço altamente competitivo"}
            </div>
          </div>

          {/* Card 3: Valor do m² Construído */}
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
              <span style={{ fontSize: 26, fontWeight: 900, color: "#7c3aed" }}>
                {valorM2MedioNosso ? `${reais(valorM2MedioNosso)}/m²` : "Sem dados"}
              </span>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                Externos: {valorM2MedioConc ? reais(valorM2MedioConc) : "Sem dados"}
              </span>
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: "#7c3aed", fontWeight: 600 }}>
              Área construída confirmada na fonte
            </div>
          </div>

          {/* Card 4: Valor total pedido na amostra */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: "18px 20px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              borderTop: "4px solid #d97706",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Valor total pedido na amostra
              </span>
              <Home size={18} color="#d97706" />
            </div>
            <div style={{ margin: "10px 0 6px 0" }}>
              <span style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(vgvTotal)}</span>
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              Casa Nova: <strong>{reais(somaPrecoNosso)}</strong> ({totalNossas} casas)
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: "#d97706", fontWeight: 600 }}>
              Concorrentes: <strong>{reais(somaPrecoConc)}</strong> ({totalConcorrentes} casas)
            </div>
          </div>
        </div>

        {/* BOX DE DIAGNÓSTICO COMERCIAL E ESTRATÉGIA DE MERCADO */}
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 12,
            padding: "16px 20px",
            display: "flex",
            alignItems: "flex-start",
            gap: 14,
          }}
        >
          <Sparkles size={22} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <h4 style={{ margin: "0 0 4px 0", fontSize: 14, fontWeight: 800, color: "#166534" }}>
              Diagnóstico de Inteligência Comercial Casa Nova em {bairroSelecionado}:
            </h4>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "#14532d" }}>
              {totalOfertas
                ? `${totalNossas} casas da Casa Nova e ${totalConcorrentes} ofertas externas na amostra consultada.`
                : "Sem ofertas confirmadas para este bairro."}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NÍVEL 2: MICROSEGMENTAÇÃO POR FAIXA DE PREÇO & TIPOLOGIA                   */}
      {/* ========================================================================= */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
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

        {/* CARDS DAS 3 FAIXAS DE PREÇO */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 14,
            marginBottom: 14,
          }}
        >
          {/* Faixa 1: Econômica */}
          <button
            type="button"
            onClick={() => setFaixaPreco(faixaPreco === "economica" ? "todas" : "economica")}
            style={{
              cursor: "pointer",
              background: faixaPreco === "economica" ? "#eff6ff" : "#ffffff",
              border: faixaPreco === "economica" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              borderRadius: 10,
              padding: "14px 16px",
              textAlign: "left",
              width: "100%",
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#0284c7" }}>
                1. Econômico & MCMV (até R$ 400 mil)
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: 4,
                  background: faixaPreco === "economica" ? "#0284c7" : "#f1f5f9",
                  color: faixaPreco === "economica" ? "#ffffff" : "#475569",
                }}
              >
                {segmentacaoFaixas.economica.total} casas
              </span>
            </div>
            <div style={{ margin: "8px 0 4px 0", fontSize: 13 }}>
              Casa Nova: <strong>{segmentacaoFaixas.economica.nossas}</strong> · Concorrentes:{" "}
              <strong>{segmentacaoFaixas.economica.concorrentes}</strong>
            </div>
            <div style={{ fontSize: 12, color: "#64748b", display: "flex", justifyContent: "space-between" }}>
              <span>
                Share: <strong>{segmentacaoFaixas.economica.share.toFixed(0)}%</strong>
              </span>
              <span>Médio: {reais(segmentacaoFaixas.economica.precoMedio)}</span>
            </div>
          </button>

          {/* Faixa 2: Médio Padrão */}
          <button
            type="button"
            onClick={() => setFaixaPreco(faixaPreco === "medio" ? "todas" : "medio")}
            style={{
              cursor: "pointer",
              background: faixaPreco === "medio" ? "#ecfdf5" : "#ffffff",
              border: faixaPreco === "medio" ? "2px solid #059669" : "1px solid #cbd5e1",
              borderRadius: 10,
              padding: "14px 16px",
              textAlign: "left",
              width: "100%",
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#059669" }}>
                2. Médio Padrão (R$ 400k a R$ 800k)
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: 4,
                  background: faixaPreco === "medio" ? "#059669" : "#f1f5f9",
                  color: faixaPreco === "medio" ? "#ffffff" : "#475569",
                }}
              >
                {segmentacaoFaixas.medio.total} casas
              </span>
            </div>
            <div style={{ margin: "8px 0 4px 0", fontSize: 13 }}>
              Casa Nova: <strong>{segmentacaoFaixas.medio.nossas}</strong> · Concorrentes:{" "}
              <strong>{segmentacaoFaixas.medio.concorrentes}</strong>
            </div>
            <div style={{ fontSize: 12, color: "#64748b", display: "flex", justifyContent: "space-between" }}>
              <span>
                Share: <strong>{segmentacaoFaixas.medio.share.toFixed(0)}%</strong>
              </span>
              <span>Médio: {reais(segmentacaoFaixas.medio.precoMedio)}</span>
            </div>
          </button>

          {/* Faixa 3: Alto Padrão */}
          <button
            type="button"
            onClick={() => setFaixaPreco(faixaPreco === "alto" ? "todas" : "alto")}
            style={{
              cursor: "pointer",
              background: faixaPreco === "alto" ? "#faf5ff" : "#ffffff",
              border: faixaPreco === "alto" ? "2px solid #7c3aed" : "1px solid #cbd5e1",
              borderRadius: 10,
              padding: "14px 16px",
              textAlign: "left",
              width: "100%",
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#7c3aed" }}>
                3. Alto Padrão (acima de R$ 800 mil)
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: 4,
                  background: faixaPreco === "alto" ? "#7c3aed" : "#f1f5f9",
                  color: faixaPreco === "alto" ? "#ffffff" : "#475569",
                }}
              >
                {segmentacaoFaixas.alto.total} casas
              </span>
            </div>
            <div style={{ margin: "8px 0 4px 0", fontSize: 13 }}>
              Casa Nova: <strong>{segmentacaoFaixas.alto.nossas}</strong> · Concorrentes:{" "}
              <strong>{segmentacaoFaixas.alto.concorrentes}</strong>
            </div>
            <div style={{ fontSize: 12, color: "#64748b", display: "flex", justifyContent: "space-between" }}>
              <span>
                Share: <strong>{segmentacaoFaixas.alto.share.toFixed(0)}%</strong>
              </span>
              <span>Médio: {reais(segmentacaoFaixas.alto.precoMedio)}</span>
            </div>
          </button>
        </div>

        {/* FILTRO DE DORMITÓRIOS */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 13 }}>
          <span style={{ fontWeight: 700, color: "#475569" }}>Filtrar por Quartos:</span>
          {[
            { id: "todos", label: "Todos os Quartos" },
            { id: 2, label: "2 Quartos" },
            { id: 3, label: "3 Quartos (Mais Procurado)" },
            { id: 4, label: "4+ Quartos / Suítes" },
          ].map((q) => (
            <button
              key={String(q.id)}
              type="button"
              onClick={() => setQuartosFiltro(q.id as number | "todos")}
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: quartosFiltro === q.id ? "#0f172a" : "#ffffff",
                color: quartosFiltro === q.id ? "#ffffff" : "#334155",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {q.label}
            </button>
          ))}
          {(faixaPreco !== "todas" || quartosFiltro !== "todos" || concorrenteFoco !== "todos") && (
            <button
              type="button"
              onClick={() => {
                setFaixaPreco("todas");
                setQuartosFiltro("todos");
                setConcorrenteFoco("todos");
              }}
              style={{
                background: "transparent",
                border: "none",
                color: "#dc2626",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              Limpar Filtros
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NÍVEL 3: MAPEAMENTO CONCORRENTE POR CONCORRENTE NO BAIRRO                 */}
      {/* ========================================================================= */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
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

        {/* TABELA DE RANKING POR IMOBILIÁRIA */}
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2.5fr 1fr 1fr 1.2fr 1.2fr 1.4fr",
              padding: "12px 18px",
              background: "#f8fafc",
              borderBottom: "1px solid #e2e8f0",
              fontWeight: 700,
              fontSize: 12,
              color: "#64748b",
              textTransform: "uppercase",
            }}
          >
            <span>Imobiliária / Fonte</span>
            <span>Ofertas no Bairro</span>
            <span>Share no Bairro</span>
            <span>Preço Médio</span>
            <span>Valor do m²</span>
            <span style={{ textAlign: "right" }}>Ação</span>
          </div>

          {rankingImobiliariasNoBairro.map((item) => {
            const estaFocada = concorrenteFoco === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setConcorrenteFoco(estaFocada ? "todos" : item.id)}
                style={{
                  display: "grid",
                  gridTemplateColumns: "2.5fr 1fr 1fr 1.2fr 1.2fr 1.4fr",
                  padding: "14px 18px",
                  borderBottom: "1px solid #f1f5f9",
                  borderLeft: "none",
                  borderRight: "none",
                  borderTop: "none",
                  alignItems: "center",
                  textAlign: "left",
                  width: "100%",
                  background: estaFocada ? "#eff6ff" : item.ehNosso ? "#f0fdf4" : "#ffffff",
                  cursor: "pointer",
                  transition: "background 0.15s ease",
                }}
              >
                {/* Nome / Identificação */}
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      background: item.ehNosso ? "#059669" : "#e2e8f0",
                      color: item.ehNosso ? "#ffffff" : "#475569",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    {item.nome.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13, color: item.ehNosso ? "#059669" : "#0f172a" }}>
                      {item.nome}
                    </div>
                    {item.ehNosso && (
                      <span style={{ fontSize: 11, color: "#166534", fontWeight: 700 }}>
                        ★ Nossa Imobiliária (Líder de Presença)
                      </span>
                    )}
                  </div>
                </div>

                {/* Quantidade de Ofertas */}
                <div>
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: 14,
                      color: item.ehNosso ? "#059669" : "#0f172a",
                      background: item.ehNosso ? "#dcfce7" : "#f1f5f9",
                      padding: "2px 8px",
                      borderRadius: 6,
                    }}
                  >
                    {item.total} casas
                  </span>
                </div>

                {/* Share no Bairro */}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: "#334155" }}>{item.shareLocal.toFixed(1)}%</div>
                  <div style={{ width: 60, height: 4, background: "#e2e8f0", borderRadius: 2, marginTop: 4 }}>
                    <div
                      style={{
                        width: `${Math.min(100, item.shareLocal * 2)}%`,
                        height: "100%",
                        background: item.ehNosso ? "#059669" : "#6366f1",
                        borderRadius: 2,
                      }}
                    />
                  </div>
                </div>

                {/* Preço Médio */}
                <div style={{ fontWeight: 700, fontSize: 13, color: "#1e293b" }}>{reais(item.precoMedio)}</div>

                {/* m² Médio */}
                <div style={{ fontWeight: 600, fontSize: 13, color: "#64748b" }}>
                  {item.m2Medio ? `${reais(item.m2Medio)}/m²` : "Sem dados"}
                </div>

                {/* Botão de Ação / Filtro */}
                <div style={{ textAlign: "right" }}>
                  <span
                    style={{
                      background: estaFocada ? "#0284c7" : "#f1f5f9",
                      color: estaFocada ? "#ffffff" : "#334155",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "6px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <span>{estaFocada ? "Filtrado (Nível 4)" : "Ver Imóveis"}</span>
                    <ChevronDown size={14} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NÍVEL 4: RAIO-X INDIVIDUAL DOS IMÓVEIS & AÇÕES COMERCIAIS                 */}
      {/* ========================================================================= */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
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
          <div style={{ fontSize: 12, color: "#64748b" }}>
            Exibindo casas de:{" "}
            <strong>
              {concorrenteFoco === "todos"
                ? "Todas as Imobiliárias"
                : concorrenteFoco === "casanova"
                  ? "Apenas Casa Nova Imóveis"
                  : obterNomeConcorrente(concorrenteFoco)}
            </strong>
          </div>
        </div>

        {/* GRADE DE CARDS DE IMÓVEIS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
          {imoveisFiltradosRaioX.map((imovel) => {
            const precoM2 = imovel.area && imovel.area > 0 ? Math.round(imovel.preco / imovel.area) : 0;
            const diffM2 =
              precoM2 > 0 && valorM2MedioNosso > 0 ? ((precoM2 - valorM2MedioNosso) / valorM2MedioNosso) * 100 : 0;

            return (
              <div
                key={imovel.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: imovel.ehNosso ? "2px solid #059669" : "1px solid #cbd5e1",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  transition: "box-shadow 0.2s ease",
                }}
              >
                {/* Header do Card com Origem / Imobiliária */}
                <div
                  style={{
                    padding: "10px 14px",
                    background: imovel.ehNosso ? "#f0fdf4" : "#f8fafc",
                    borderBottom: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: imovel.ehNosso ? "#059669" : "#475569",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    {imovel.ehNosso ? "★ CASA NOVA IMÓVEIS" : imovel.imobiliaria}
                  </span>
                  <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{imovel.codigo}</span>
                </div>

                {/* Conteúdo Principal */}
                <div style={{ padding: 16, flex: 1, display: "flex", flexDirection: "column" }}>
                  <h3
                    style={{
                      margin: "0 0 8px 0",
                      fontSize: 15,
                      fontWeight: 800,
                      color: "#0f172a",
                      lineHeight: 1.3,
                    }}
                  >
                    {imovel.titulo}
                  </h3>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 12,
                      color: "#64748b",
                      marginBottom: 12,
                    }}
                  >
                    <MapPin size={14} color="#64748b" />
                    <span>{bairroSelecionado}, Tangará da Serra - MT</span>
                  </div>

                  {/* Ficha Rápida: Quartos, Banheiros, Vagas, m² */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gap: 8,
                      background: "#f8fafc",
                      padding: "8px 10px",
                      borderRadius: 8,
                      marginBottom: 12,
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#334155",
                      textAlign: "center",
                    }}
                  >
                    <div>
                      <span style={{ color: "#64748b", fontSize: 10, display: "block" }}>QUARTOS</span>
                      <strong>
                        {imovel.quartos ?? "Não informado"}
                        {imovel.suites !== null ? ` · ${imovel.suites} suítes` : ""}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", fontSize: 10, display: "block" }}>VAGAS</span>
                      <strong>{imovel.vagas ?? "Não informado"}</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", fontSize: 10, display: "block" }}>ÁREA</span>
                      <strong>{imovel.area ? `${imovel.area} m²` : "Não informada"}</strong>
                    </div>
                  </div>

                  {/* Preço e Valor por m² */}
                  <div style={{ marginTop: "auto", paddingTop: 8, borderTop: "1px solid #f1f5f9" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <span style={{ fontSize: 20, fontWeight: 900, color: "#0f172a" }}>{reais(imovel.preco)}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>
                        {precoM2 ? `${reais(precoM2)}/m²` : "Sem dados de m²"}
                      </span>
                    </div>

                    {/* Badge de Posicionamento Competitivo */}
                    <div style={{ marginTop: 8 }}>
                      {diffM2 < -5 ? (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#166534",
                            background: "#dcfce7",
                            padding: "3px 8px",
                            borderRadius: 6,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <TrendingDown size={13} />
                          Preço pedido: {Math.abs(diffM2).toFixed(1)}% abaixo da média da Casa Nova
                        </span>
                      ) : diffM2 > 8 ? (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#1e40af",
                            background: "#dbeafe",
                            padding: "3px 8px",
                            borderRadius: 6,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <TrendingUp size={13} />
                          Preço pedido: +{diffM2.toFixed(1)}% sobre a média da Casa Nova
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
                          Preço Alinhado à Média do Jardim Tarumã
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Ações Estratégicas do Imóvel */}
                <div
                  style={{
                    padding: "10px 14px",
                    background: "#f8fafc",
                    borderTop: "1px solid #e2e8f0",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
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

                  {imovel.ehNosso ? (
                    <Link
                      to={imovel.link}
                      style={{
                        background: "#0f172a",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 700,
                        padding: "8px 10px",
                        borderRadius: 6,
                        textDecoration: "none",
                        textAlign: "center",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <span>Ver Ficha</span>
                      <ExternalLink size={13} />
                    </Link>
                  ) : (
                    <a
                      href={imovel.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        background: "#ffffff",
                        color: "#334155",
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                        padding: "8px 10px",
                        borderRadius: 6,
                        textDecoration: "none",
                        textAlign: "center",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <span>Anúncio Concorrente</span>
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
