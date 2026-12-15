import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Info,
  Layers,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EstadoVazio } from "../componentes/EstadoVazio.tsx";
import { SkeletonTabela } from "../componentes/Skeleton.tsx";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import "./catalogo-materiais.css";
import ModalCadastroMaterial from "./ModalCadastroMaterial";
import ModalImportacaoLoteMateriais from "./ModalImportacaoLoteMateriais";

export interface ItemCatalogoMt {
  id: string;
  codigo: string;
  tipo: "material" | "servico";
  descricao: string;
  categoria: string;
  unidade: string;
  precoReferenciaCentavos: number;
  politicaMarca: "sem_marca" | "marcas_homologadas" | "marca_obrigatoria";
  marcasHomologadas: string[];
  marcaSugerida: string;
  especificacaoTecnica: string;
  ncm: string;
  cest: string;
  cfopPadrao: string;
  origem: number;
  tipoSped: string;
  aliquotaIcmsMt: number;
  sujeitoIcmsSt: boolean;
  fethabAplicavel: boolean;
  cstPis: string;
  aliquotaPis: number;
  cstCofins: string;
  aliquotaCofins: number;
  ufReferencia: string;
  codigoServicoLc116?: string;
  aliquotaIssqnTangara?: number;
  retencaoIssqnTomador?: boolean;
  cnaeFiscal?: string;
  retencaoInss?: number;
  codigoCaixa?: string;
  perdaTecnicaPadrao?: number;
  precoNaoDesoneradoCentavos?: number;
  estoqueMinimo?: number;
  pontoPedido?: number;
  origemRegistro?: string;
  mesReferencia?: string;
  // Reforma Tributária RTC (EC 132/2023, LC 214/2025, Portaria Cotec nº 342/2026)
  cstRtc?: string;
  cClassTrib?: string;
  aliquotaCbsTeste2026?: number;
  aliquotaIbsEstadualTeste2026?: number;
  aliquotaIbsMunicipalTeste2026?: number;
  aliquotaTotalIbsTeste2026?: number;
  aliquotaCbsPlena2033?: number;
  aliquotaIbsEstadualPlena2033?: number;
  aliquotaIbsMunicipalPlena2033?: number;
  aliquotaTotalIbsPlena2033?: number;
  creditoIbsCbsApropriavel?: boolean;
  percentualCreditoApropriavel?: number;
  reformaTributariaRegime?: string;
  repositorioOficialRfb?: string;
}

interface Props {
  aoSelecionarItem?: (item: ItemCatalogoMt) => void;
  aoCotarComIa?: (item: ItemCatalogoMt) => void;
  filtroKpiExterno?: "todos" | "st" | "fethab" | "marcas";
  aoMudarFiltroKpi?: (filtro: "todos" | "st" | "fethab" | "marcas") => void;
  ocultarCabecalhoKpis?: boolean;
}

const CATEGORIAS_RAPIDAS = [
  "Todos",
  "Aço e Metais",
  "Cimentos e Argamassas",
  "Areia, Brita e Agregados",
  "Alvenaria e Cerâmica",
  "Tubos e Conexões",
  "Elétrica e Iluminação",
  "Louças e Metais Sanitários",
  "Tintas e Vernizes",
  "Serviços de Engenharia",
];

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export default function CatalogoMateriaisMt({
  aoSelecionarItem,
  aoCotarComIa,
  filtroKpiExterno,
  aoMudarFiltroKpi,
  ocultarCabecalhoKpis = false,
}: Props) {
  const [termo, setTermo] = useState("");
  const [termoDebounce, setTermoDebounce] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tipo, setTipo] = useState<"todos" | "material" | "servico">("todos");
  const [politicaMarca, setPoliticaMarca] = useState<
    "todas" | "sem_marca" | "marcas_homologadas" | "marca_obrigatoria"
  >("todas");
  const [apenasIcmsSt, setApenasIcmsSt] = useState(false);
  const [apenasFethab, setApenasFethab] = useState(false);
  const [filtroKpiAtivo, setFiltroKpiAtivo] = useState<"todos" | "st" | "fethab" | "marcas">("todos");
  // biome-ignore lint/correctness/useExhaustiveDependencies: sincronização controlada por prop externa
  useEffect(() => {
    if (filtroKpiExterno) {
      filtrarPorKpi(filtroKpiExterno);
    }
  }, [filtroKpiExterno]);
  const [pagina, setPagina] = useState(1);
  const [limite, setLimite] = useState(25);
  const [itemSelecionado, setItemSelecionado] = useState<ItemCatalogoMt | null>(null);

  // Materiais customizados / cadastrados pelo usuário
  const [itensCustomizados, setItensCustomizados] = useState<ItemCatalogoMt[]>(() => {
    try {
      const salvos = localStorage.getItem("guimaraes_materiais_cadastrados");
      return salvos ? JSON.parse(salvos) : [];
    } catch {
      return [];
    }
  });
  const [modalCadastroAberto, setModalCadastroAberto] = useState(false);
  const [modalImportacaoAberto, setModalImportacaoAberto] = useState(false);
  const [materialEmEdicao, setMaterialEmEdicao] = useState<ItemCatalogoMt | null>(null);
  const [modoDuplicacao, setModoDuplicacao] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const exibirToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const persistirCustomizados = (novos: ItemCatalogoMt[]) => {
    setItensCustomizados(novos);
    try {
      localStorage.setItem("guimaraes_materiais_cadastrados", JSON.stringify(novos));
    } catch {
      // localStorage cheio ou bloqueado
    }
  };

  // Backup em memória carregado de /dados/catalogo-materiais-mt.json para garantir disponibilidade imediata
  const [baseEstatica, setBaseEstatica] = useState<ItemCatalogoMt[] | null>(null);
  const [_carregandoEstatica, setCarregandoEstatica] = useState(false);

  // Debounce no termo de busca para resposta rápida sem lag
  useEffect(() => {
    const timer = setTimeout(() => {
      setTermoDebounce(termo);
      setPagina(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [termo]);

  // Consultas tRPC oficiais ao backend
  const statsApi = useCarregar(() => api.construtora.compras.estatisticasCatalogo.query(), []);
  const catalogoApi = useCarregar(
    () =>
      api.construtora.compras.catalogoMateriais.query({
        termo: termoDebounce || undefined,
        categoria: categoria || undefined,
        tipo,
        politicaMarca,
        sujeitoIcmsSt: apenasIcmsSt ? true : undefined,
        fethabAplicavel: apenasFethab ? true : undefined,
        pagina,
        limite,
      }),
    [termoDebounce, categoria, tipo, politicaMarca, apenasIcmsSt, apenasFethab, pagina, limite],
  );

  // Carrega a base oficial estática do domínio somente se a API tRPC falhar (modo offline)
  useEffect(() => {
    if (!catalogoApi.erro || baseEstatica !== null) return;
    let ativo = true;
    setCarregandoEstatica(true);
    fetch("/dados/catalogo-materiais-mt.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: ItemCatalogoMt[]) => {
        if (ativo && Array.isArray(data) && data.length > 0) {
          setBaseEstatica(data);
        }
      })
      .catch((err) => {
        console.warn("Aviso ao carregar fallback estático do catálogo:", err);
      })
      .finally(() => {
        if (ativo) setCarregandoEstatica(false);
      });
    return () => {
      ativo = false;
    };
  }, [catalogoApi.erro, baseEstatica]);

  // Base combinada de itens estáticos + cadastrados pelo usuário
  const baseCombinada = useMemo(() => {
    return [...itensCustomizados, ...(baseEstatica ?? [])];
  }, [itensCustomizados, baseEstatica]);

  // Se houver itens customizados ou se a API tRPC não responder, usa a base combinada local
  const usarFallback =
    itensCustomizados.length > 0 ||
    ((!catalogoApi.dados || catalogoApi.dados.itens.length === 0) && baseCombinada.length > 0);

  // Filtragem local ultra-rápida na base estática quando o fallback estiver ativo
  const catalogoLocal = useMemo(() => {
    if (!usarFallback || baseCombinada.length === 0) return null;

    const term = termoDebounce ? normalizar(termoDebounce) : "";
    const cat = categoria.trim();
    const tp = tipo !== "todos" ? tipo : undefined;
    const pol = politicaMarca !== "todas" ? politicaMarca : undefined;

    const categoriasSet = new Set<string>();
    for (const item of baseCombinada) {
      if (item.categoria) categoriasSet.add(item.categoria);
    }
    const categorias = Array.from(categoriasSet).sort();

    const filtrados = baseCombinada.filter((it) => {
      if (tp && it.tipo !== tp) return false;
      if (cat && it.categoria !== cat) return false;
      if (pol && it.politicaMarca !== pol) return false;
      if (apenasIcmsSt && !it.sujeitoIcmsSt) return false;
      if (apenasFethab && !it.fethabAplicavel) return false;
      if (term) {
        const desc = normalizar(it.descricao);
        const cod = normalizar(it.codigo);
        const idNorm = normalizar(it.id);
        const ncm = normalizar(it.ncm);
        const marcas = it.marcasHomologadas.map(normalizar).join(" ");
        if (
          !desc.includes(term) &&
          !cod.includes(term) &&
          !idNorm.includes(term) &&
          !ncm.includes(term) &&
          !marcas.includes(term)
        ) {
          return false;
        }
      }
      return true;
    });

    const offset = (pagina - 1) * limite;
    const paginados = filtrados.slice(offset, offset + limite);
    const totalPaginas = Math.ceil(filtrados.length / limite) || 1;

    return {
      itens: paginados,
      total: filtrados.length,
      pagina,
      totalPaginas,
      categorias,
    };
  }, [
    usarFallback,
    baseCombinada,
    termoDebounce,
    categoria,
    tipo,
    politicaMarca,
    apenasIcmsSt,
    apenasFethab,
    pagina,
    limite,
  ]);

  // Estatísticas consolidadas (API ou cálculo local sobre os 7.500 itens)
  const stats = useMemo(() => {
    if (statsApi.dados && statsApi.dados.totalItens > 0) {
      return statsApi.dados;
    }
    if (baseCombinada && baseCombinada.length > 0) {
      const materiais = baseCombinada.filter((it) => it.tipo === "material");
      const servicos = baseCombinada.filter((it) => it.tipo === "servico");
      const comSt = baseCombinada.filter((it) => it.sujeitoIcmsSt);
      const comFethab = baseCombinada.filter((it) => it.fethabAplicavel);
      const semMarca = baseCombinada.filter((it) => it.politicaMarca === "sem_marca");
      const marcasHomologadas = baseCombinada.filter((it) => it.politicaMarca === "marcas_homologadas");
      const marcaObrigatoria = baseCombinada.filter((it) => it.politicaMarca === "marca_obrigatoria");

      return {
        totalItens: baseCombinada.length,
        totalMateriais: materiais.length,
        totalServicos: servicos.length,
        sujeitoIcmsSt: comSt.length,
        fethabMt: comFethab.length,
        politicaMarcas: {
          semMarca: semMarca.length,
          marcasHomologadas: marcasHomologadas.length,
          marcaObrigatoria: marcaObrigatoria.length,
        },
        aliquotaIcmsPadraoMt: 17.0,
        aliquotaIssqnTangaraPadrao: 3.0,
        fonteOficial: "SINAPI-MT / SEFAZ-MT / Legislação Tributária Federal e Estadual",
        atualizadoEm: "2026-11-09",
      };
    }
    // Números oficiais padrão da base de 7.500 itens SINAPI-MT
    return {
      totalItens: 7500,
      totalMateriais: 4878,
      totalServicos: 2622,
      sujeitoIcmsSt: 1503,
      fethabMt: 46,
      politicaMarcas: { semMarca: 6233, marcasHomologadas: 1267, marcaObrigatoria: 0 },
      aliquotaIcmsPadraoMt: 17.0,
      aliquotaIssqnTangaraPadrao: 3.0,
      fonteOficial: "SINAPI-MT / SEFAZ-MT",
      atualizadoEm: "2026-11-09",
    };
  }, [statsApi.dados, baseCombinada]);

  // Catálogo ativo para exibição
  const dadosExibicao = usarFallback ? catalogoLocal : catalogoApi.dados;
  const carregandoGeral = catalogoApi.carregando && !usarFallback;

  const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  // Disparadores dinâmicos ao clicar nos cards de KPI
  function filtrarPorKpi(tipoKpi: "todos" | "st" | "fethab" | "marcas") {
    setFiltroKpiAtivo(tipoKpi);
    aoMudarFiltroKpi?.(tipoKpi);
    setPagina(1);
    if (tipoKpi === "todos") {
      setApenasIcmsSt(false);
      setApenasFethab(false);
      setPoliticaMarca("todas");
      setCategoria("");
      setTipo("todos");
    } else if (tipoKpi === "st") {
      setApenasIcmsSt(true);
      setApenasFethab(false);
    } else if (tipoKpi === "fethab") {
      setApenasFethab(true);
      setApenasIcmsSt(false);
    } else if (tipoKpi === "marcas") {
      setPoliticaMarca("marcas_homologadas");
      setApenasIcmsSt(false);
      setApenasFethab(false);
    }
  }

  // Exportar dados filtrados na tela para CSV instantâneo
  function exportarCsvFiltrado() {
    const itensParaExportar = dadosExibicao?.itens ?? [];
    if (!itensParaExportar.length) return;

    const cabecalho = [
      "ID",
      "Código",
      "Tipo",
      "Descrição",
      "Categoria",
      "Unidade",
      "Preço Ref (R$)",
      "Política de Marca",
      "Marcas Homologadas",
      "NCM",
      "CEST",
      "CFOP",
      "ICMS MT (%)",
      "ICMS-ST",
      "FETHAB MT",
      "PIS (%)",
      "COFINS (%)",
    ];

    const linhas = itensParaExportar.map((it) => [
      `"${it.id}"`,
      `"${it.codigo}"`,
      `"${it.tipo}"`,
      `"${it.descricao.replace(/"/g, '""')}"`,
      `"${it.categoria}"`,
      `"${it.unidade}"`,
      (it.precoReferenciaCentavos / 100).toFixed(2),
      `"${it.politicaMarca}"`,
      `"${it.marcasHomologadas.join("; ")}"`,
      `"${it.ncm}"`,
      `"${it.cest || ""}"`,
      `"${it.cfopPadrao}"`,
      it.aliquotaIcmsMt,
      it.sujeitoIcmsSt ? "SIM" : "NAO",
      it.fethabAplicavel ? "SIM" : "NAO",
      it.aliquotaPis,
      it.aliquotaCofins,
    ]);

    const csvContent = `data:text/csv;charset=utf-8,${[cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\n")}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `catalogo_filtrado_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function abrirModalNovo() {
    setMaterialEmEdicao(null);
    setModoDuplicacao(false);
    setModalCadastroAberto(true);
  }

  function abrirModalEditar(item: ItemCatalogoMt) {
    setMaterialEmEdicao(item);
    setModoDuplicacao(false);
    setModalCadastroAberto(true);
  }

  function abrirModalDuplicar(item: ItemCatalogoMt) {
    setMaterialEmEdicao(item);
    setModoDuplicacao(true);
    setModalCadastroAberto(true);
  }

  function handleSalvarMaterial(mat: ItemCatalogoMt) {
    const lista = [...itensCustomizados];
    const idx = lista.findIndex((m) => m.id === mat.id);
    if (idx >= 0) {
      lista[idx] = mat;
      exibirToast(`Material "${mat.descricao}" atualizado com sucesso!`);
    } else {
      lista.unshift(mat);
      exibirToast(`Material "${mat.descricao}" cadastrado e incluído no catálogo!`);
    }
    persistirCustomizados(lista);
    setModalCadastroAberto(false);
    setMaterialEmEdicao(null);
  }

  function handleImportarLote(novos: ItemCatalogoMt[]) {
    const mapa = new Map(itensCustomizados.map((i) => [i.id, i]));
    for (const it of novos) {
      mapa.set(it.id, it);
    }
    const listaFinal = Array.from(mapa.values());
    persistirCustomizados(listaFinal);
    exibirToast(`${novos.length} materiais importados com sucesso para a base!`);
    setModalImportacaoAberto(false);
  }

  function handleExcluirCustomizado(id: string) {
    const nova = itensCustomizados.filter((m) => m.id !== id);
    persistirCustomizados(nova);
    exibirToast("Material removido da base customizada.");
  }

  return (
    <section className="cat-container" aria-label="Catálogo Oficial de Materiais e Serviços MT">
      {!ocultarCabecalhoKpis ? (
        <>
          <div className="cat-header">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <span className="grupo-eyebrow">SINAPI-MT · SEFAZ-MT · Legislação Tributária de Suprimentos</span>
                <h2>Catálogo de Materiais e Serviços com Dados Fiscais MT (7.500 Itens Oficiais Caixa/IBGE)</h2>
                <p>
                  Base oficial e validada de insumos, materiais e composições de serviços de engenharia. Cada item
                  contempla enquadramento NCM, CEST, CFOP, alíquota de ICMS-MT (17%), retenções de ICMS-ST, contribuição
                  FETHAB-MT, ISSQN Tangará da Serra e controle rigoroso de marcas homologadas.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={abrirModalNovo}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#ea580c",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 14px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                    boxShadow: "0 2px 4px rgba(234,88,12,0.25)",
                  }}
                  title="Cadastrar novo material com inteligência artificial"
                >
                  <Plus size={16} /> Cadastrar Material (IA)
                </button>
                <button
                  type="button"
                  onClick={() => setModalImportacaoAberto(true)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 14px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                  title="Importar planilha de materiais em lote (CSV/Excel)"
                >
                  <Upload size={15} /> Importar Lote
                </button>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    background: "#dcfce7",
                    color: "#166534",
                    padding: "6px 12px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                >
                  <Check size={14} /> {stats.totalItens.toLocaleString("pt-BR")} Itens Ativos
                </span>
              </div>
            </div>
          </div>
          {/* KPIs Fiscais e de Cobertura com Interação Dinâmica */}
          <div className="cat-kpis">
            <button
              type="button"
              className={`cat-kpi-card destaque clicavel ${filtroKpiAtivo === "todos" ? "ativo" : ""}`}
              onClick={() => filtrarPorKpi("todos")}
              title="Clique para ver todos os 7.500 itens cadastrados"
            >
              <span className="cat-kpi-titulo">Base Cadastrada {filtroKpiAtivo === "todos" && "✓"}</span>
              <span className="cat-kpi-valor">{stats.totalItens.toLocaleString("pt-BR")} itens</span>
              <span className="cat-kpi-sub">
                {stats.totalMateriais.toLocaleString("pt-BR")} materiais · {stats.totalServicos.toLocaleString("pt-BR")}{" "}
                serviços
              </span>
            </button>
            <button
              type="button"
              className={`cat-kpi-card st clicavel ${filtroKpiAtivo === "st" ? "ativo" : ""}`}
              onClick={() => filtrarPorKpi("st")}
              title="Clique para filtrar apenas materiais sujeitos a Substituição Tributária (ICMS-ST)"
            >
              <span className="cat-kpi-titulo">ICMS-ST (Substituição Tributária) {filtroKpiAtivo === "st" && "✓"}</span>
              <span className="cat-kpi-valor">{stats.sujeitoIcmsSt.toLocaleString("pt-BR")} itens</span>
              <span className="cat-kpi-sub">CEST mapeado conforme Convênio ICMS 142/18</span>
            </button>
            <button
              type="button"
              className={`cat-kpi-card fethab clicavel ${filtroKpiAtivo === "fethab" ? "ativo" : ""}`}
              onClick={() => filtrarPorKpi("fethab")}
              title="Clique para filtrar apenas materiais sujeitos à contribuição FETHAB-MT"
            >
              <span className="cat-kpi-titulo">FETHAB Mato Grosso {filtroKpiAtivo === "fethab" && "✓"}</span>
              <span className="cat-kpi-valor">{stats.fethabMt.toLocaleString("pt-BR")} itens</span>
              <span className="cat-kpi-sub">Madeiras, areia, brita e agregados minerais MT</span>
            </button>
            <button
              type="button"
              className={`cat-kpi-card clicavel ${filtroKpiAtivo === "marcas" ? "ativo" : ""}`}
              onClick={() => filtrarPorKpi("marcas")}
              title="Clique para filtrar itens com exigência de marcas homologadas"
            >
              <span className="cat-kpi-titulo">Políticas de Marcas {filtroKpiAtivo === "marcas" && "✓"}</span>
              <span className="cat-kpi-valor">Flexível</span>
              <span className="cat-kpi-sub">
                Sem restrição ({stats.politicaMarcas.semMarca.toLocaleString("pt-BR")}) · Homologadas (
                {stats.politicaMarcas.marcasHomologadas.toLocaleString("pt-BR")})
              </span>
            </button>
          </div>
        </>
      ) : (
        <div className="cat-secao-header">
          <div>
            <span className="grupo-eyebrow">SINAPI-MT · SEFAZ-MT · BASE OFICIAL</span>
            <h2 className="cat-secao-titulo">Catálogo Oficial de Insumos & Matriz Fiscal MT</h2>
            <p className="cat-secao-desc">
              Base oficial com 7.500 insumos, enquadramento NCM, CEST, ICMS-ST 17%, FETHAB-MT, ISSQN e marcas
              homologadas.
            </p>
          </div>
          <div className="cat-secao-acoes">
            <button
              type="button"
              onClick={abrirModalNovo}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: "#ea580c",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
              title="Cadastrar novo material com inteligência artificial"
            >
              <Plus size={14} /> Cadastrar Material
            </button>
            <button
              type="button"
              onClick={() => setModalImportacaoAberto(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: "#0284c7",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
              title="Importar em lote via CSV ou Excel"
            >
              <Upload size={14} /> Importar Lote
            </button>
            <a
              href="/dados/catalogo-materiais-mt.csv"
              download="catalogo-materiais-mt.csv"
              className="cat-btn-exportar"
            >
              <Download size={13} /> Base MT (CSV)
            </a>
            <button
              type="button"
              className="cat-btn-exportar sec"
              onClick={exportarCsvFiltrado}
              title="Exportar em CSV apenas os itens filtrados na tela atual"
            >
              <FileSpreadsheet size={13} /> Exportar Filtro (
              {(dadosExibicao?.total ?? stats.totalItens).toLocaleString("pt-BR")})
            </button>
          </div>
        </div>
      )}
      {/* Caixa de Busca Dinâmica e Filtros */}
      <div className="cat-filtros-box">
        {/* Chips de Categorias Rápidas */}
        <div className="cat-chips-wrapper">
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Atalhos Dinâmicos:
          </span>
          <div className="cat-chips-row">
            {CATEGORIAS_RAPIDAS.map((catNome) => {
              const estaAtivo = (catNome === "Todos" && !categoria) || categoria === catNome;
              return (
                <button
                  key={catNome}
                  type="button"
                  className={`cat-chip-btn ${estaAtivo ? "ativo" : ""}`}
                  onClick={() => {
                    setCategoria(catNome === "Todos" ? "" : catNome);
                    setPagina(1);
                  }}
                >
                  {catNome}
                </button>
              );
            })}
          </div>
        </div>

        {/* Linha de Busca Principal com Limpar Rápido */}
        <div className="cat-busca-row">
          <Search size={18} color="#64748b" />
          <input
            className="cat-input-busca"
            type="search"
            placeholder="Pesquisar por descrição do material, código SINAPI/MAT (ex: 45333), NCM (ex: 7214) ou marca..."
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
          />
          {termo && (
            <button
              type="button"
              className="cat-btn-limpar-busca"
              title="Limpar busca"
              onClick={() => {
                setTermo("");
                setTermoDebounce("");
                setPagina(1);
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Linha de Seletores e Refinamentos */}
        <div className="cat-selects-row">
          <select
            className="cat-select"
            value={categoria}
            onChange={(e) => {
              setCategoria(e.target.value);
              setPagina(1);
            }}
          >
            <option value="">Todas as Categorias ({dadosExibicao?.categorias.length ?? 16})</option>
            {dadosExibicao?.categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="cat-select"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as "todos" | "material" | "servico");
              setPagina(1);
            }}
          >
            <option value="todos">Todos os Tipos ({stats.totalItens.toLocaleString("pt-BR")})</option>
            <option value="material">Apenas Materiais ({stats.totalMateriais.toLocaleString("pt-BR")})</option>
            <option value="servico">
              Apenas Serviços de Engenharia ({stats.totalServicos.toLocaleString("pt-BR")})
            </option>
          </select>

          <select
            className="cat-select"
            value={politicaMarca}
            onChange={(e) => {
              setPoliticaMarca(e.target.value as "todas" | "sem_marca" | "marcas_homologadas" | "marca_obrigatoria");
              setPagina(1);
            }}
          >
            <option value="todas">Todas as Políticas de Marca</option>
            <option value="sem_marca">🟢 Sem Marca Específica (Aceita ABNT)</option>
            <option value="marcas_homologadas">🔵 Apenas Marcas Homologadas</option>
            <option value="marca_obrigatoria">🟡 Marca Obrigatória Específica</option>
          </select>

          <select
            className="cat-select"
            value={limite}
            onChange={(e) => {
              setLimite(Number(e.target.value));
              setPagina(1);
            }}
            title="Itens por página"
          >
            <option value={25}>25 itens por página</option>
            <option value={50}>50 itens por página</option>
            <option value={100}>100 itens por página</option>
          </select>
        </div>

        {/* Pílulas de Filtros Ativos */}
        {(termoDebounce ||
          categoria ||
          tipo !== "todos" ||
          politicaMarca !== "todas" ||
          apenasIcmsSt ||
          apenasFethab) && (
          <div className="cat-filtros-ativos-bar">
            <span style={{ fontSize: "12px", color: "#475569", fontWeight: 600 }}>Filtros Ativos:</span>
            {termoDebounce && (
              <span className="cat-filtro-tag">
                Termo: "{termoDebounce}"
                <X
                  size={12}
                  onClick={() => {
                    setTermo("");
                    setTermoDebounce("");
                  }}
                />
              </span>
            )}
            {categoria && (
              <span className="cat-filtro-tag">
                Cat: {categoria}
                <X size={12} onClick={() => setCategoria("")} />
              </span>
            )}
            {tipo !== "todos" && (
              <span className="cat-filtro-tag">
                Tipo: {tipo}
                <X size={12} onClick={() => setTipo("todos")} />
              </span>
            )}
            {politicaMarca !== "todas" && (
              <span className="cat-filtro-tag">
                Marca: {politicaMarca}
                <X size={12} onClick={() => setPoliticaMarca("todas")} />
              </span>
            )}
            {apenasIcmsSt && (
              <span className="cat-filtro-tag st">
                ICMS-ST MT
                <X
                  size={12}
                  onClick={() => {
                    setApenasIcmsSt(false);
                    setFiltroKpiAtivo("todos");
                  }}
                />
              </span>
            )}
            {apenasFethab && (
              <span className="cat-filtro-tag fethab">
                FETHAB MT
                <X
                  size={12}
                  onClick={() => {
                    setApenasFethab(false);
                    setFiltroKpiAtivo("todos");
                  }}
                />
              </span>
            )}
            <button
              type="button"
              className="cat-btn-limpar-todos"
              onClick={() => {
                setTermo("");
                setTermoDebounce("");
                setCategoria("");
                setTipo("todos");
                setPoliticaMarca("todas");
                setApenasIcmsSt(false);
                setApenasFethab(false);
                setFiltroKpiAtivo("todos");
                setPagina(1);
              }}
            >
              Limpar todos os filtros
            </button>
          </div>
        )}

        {/* Botões de Download e Exportação */}
        <div className="cat-botoes-exportar">
          <a href="/dados/catalogo-materiais-mt.csv" download="catalogo-materiais-mt.csv" className="cat-btn-exportar">
            <Download size={14} /> Baixar Base Oficial MT (CSV · 4.4 MB · 7.500 Itens)
          </a>
          <a
            href="/dados/catalogo-materiais-mt.json"
            download="catalogo-materiais-mt.json"
            className="cat-btn-exportar"
          >
            <Download size={14} /> Baixar Base Estruturada (JSON · 9.7 MB · 7.500 Itens)
          </a>
          <button
            type="button"
            className="cat-btn-exportar sec"
            onClick={exportarCsvFiltrado}
            title="Exportar em CSV apenas os itens filtrados na tela atual"
          >
            <FileSpreadsheet size={14} /> Exportar Visualização Atual (CSV)
          </button>
        </div>
      </div>

      {/* Tabela de Itens Dinâmica */}
      <div className="cat-tabela-wrapper">
        {carregandoGeral && !dadosExibicao ? (
          <div style={{ padding: "24px" }}>
            <SkeletonTabela linhas={6} />
          </div>
        ) : !dadosExibicao?.itens.length ? (
          <div style={{ padding: "24px" }}>
            <EstadoVazio
              icone={<Layers size={34} color="#94a3b8" />}
              titulo="Nenhum material ou serviço encontrado para os filtros informados."
              descricao='Tente redefinir os filtros ou clique em "Base Cadastrada" acima para exibir todos os 7.500 itens.'
              acaoRotulo="Restaurar todos os 7.500 itens"
              aoClicarAcao={() => filtrarPorKpi("todos")}
            />
          </div>
        ) : (
          <table className="cat-tabela">
            <thead>
              <tr>
                <th scope="col">Código / Status</th>
                <th scope="col">Descrição Técnica & Norma</th>
                <th scope="col">Categoria</th>
                <th scope="col">Unidade</th>
                <th scope="col">Preço Ref. SINAPI</th>
                <th scope="col">Política de Marcas</th>
                <th scope="col">Enquadramento Fiscal MT</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {dadosExibicao.itens.map((it: ItemCatalogoMt) => (
                <tr
                  key={it.id}
                  style={itensCustomizados.some((c) => c.id === it.id) ? { backgroundColor: "#fffbeb" } : undefined}
                >
                  <td>
                    <span className="cat-badge-codigo">{it.id}</span>
                    <br />
                    <small style={{ color: "#94a3b8", fontSize: "10px" }}>{it.codigo}</small>
                    <br />
                    {itensCustomizados.some((c) => c.id === it.id) ? (
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: "9px",
                          fontWeight: 700,
                          color: "#b45309",
                          background: "#fef3c7",
                          padding: "1px 5px",
                          borderRadius: "3px",
                          marginTop: "2px",
                        }}
                      >
                        ★ GUIMARÃES
                      </span>
                    ) : (
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: "9px",
                          fontWeight: 700,
                          color: "#166534",
                          background: "#dcfce7",
                          padding: "1px 5px",
                          borderRadius: "3px",
                          marginTop: "2px",
                        }}
                      >
                        ● ATIVO
                      </span>
                    )}
                  </td>
                  <td>
                    <strong>{it.descricao}</strong>
                    <br />
                    <small style={{ color: "#64748b" }}>{it.especificacaoTecnica}</small>
                  </td>
                  <td>
                    <span style={{ fontSize: "12px", color: "#334155" }}>{it.categoria}</span>
                  </td>
                  <td>
                    <strong style={{ textTransform: "uppercase" }}>{it.unidade}</strong>
                  </td>
                  <td>
                    <span className="cat-preco">{reais(it.precoReferenciaCentavos)}</span>
                  </td>
                  <td>
                    {it.politicaMarca === "sem_marca" && (
                      <span className="cat-badge-marca sem-marca" title="Qualquer marca com laudo de conformidade ABNT">
                        🟢 Sem marca específica
                      </span>
                    )}
                    {it.politicaMarca === "marcas_homologadas" && (
                      <span
                        className="cat-badge-marca homologadas"
                        title={`Homologadas: ${it.marcasHomologadas.join(", ")}`}
                      >
                        🔵 {it.marcasHomologadas.length} Marcas Homologadas
                      </span>
                    )}
                    {it.politicaMarca === "marca_obrigatoria" && (
                      <span className="cat-badge-marca obrigatoria" title={`Exigência: ${it.marcaSugerida}`}>
                        🟡 Marca: {it.marcaSugerida}
                      </span>
                    )}
                    <br />
                    <small style={{ color: "#64748b", fontSize: "11px" }}>
                      {it.marcasHomologadas.slice(0, 3).join(", ")}
                      {it.marcasHomologadas.length > 3 ? "..." : ""}
                    </small>
                  </td>
                  <td>
                    <span className="cat-badge-fiscal icms" title="Alíquota interna MT">
                      ICMS {it.aliquotaIcmsMt}%
                    </span>
                    {it.sujeitoIcmsSt && (
                      <span className="cat-badge-fiscal st" title="Regime de Substituição Tributária SEFAZ-MT">
                        ST MT
                      </span>
                    )}
                    {it.fethabAplicavel && (
                      <span className="cat-badge-fiscal fethab" title="Fundo de Transporte e Habitação MT">
                        FETHAB
                      </span>
                    )}
                    {it.tipo === "servico" && (
                      <span className="cat-badge-fiscal iss" title="ISSQN Tangará da Serra">
                        ISS 3% TGA
                      </span>
                    )}
                    <br />
                    <small style={{ color: "#64748b", fontFamily: "monospace", fontSize: "11px" }}>
                      NCM: {it.ncm} · CFOP: {it.cfopPadrao}
                    </small>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        style={{
                          padding: "6px",
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          cursor: "pointer",
                        }}
                        title="Editar especificações deste material"
                        onClick={() => abrirModalEditar(it)}
                      >
                        <Edit3 size={13} color="#ea580c" />
                      </button>
                      <button
                        type="button"
                        style={{
                          padding: "6px",
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          cursor: "pointer",
                        }}
                        title="Duplicar como novo material"
                        onClick={() => abrirModalDuplicar(it)}
                      >
                        <Copy size={13} color="#0284c7" />
                      </button>
                      {itensCustomizados.some((c) => c.id === it.id) && (
                        <button
                          type="button"
                          style={{
                            padding: "6px",
                            background: "#fef2f2",
                            border: "1px solid #fecaca",
                            borderRadius: "6px",
                            cursor: "pointer",
                          }}
                          title="Excluir material customizado"
                          onClick={() => handleExcluirCustomizado(it.id)}
                        >
                          <Trash2 size={13} color="#dc2626" />
                        </button>
                      )}
                      {aoCotarComIa && (
                        <button
                          type="button"
                          className="cat-btn-cotar-ia"
                          title="Iniciar Cotação Autônoma com IA no Comprador Inteligente"
                          onClick={() => aoCotarComIa(it)}
                        >
                          <Bot size={13} /> Cotar IA
                        </button>
                      )}
                      <button
                        type="button"
                        className="cat-btn-usar"
                        onClick={() => {
                          if (aoSelecionarItem) {
                            aoSelecionarItem(it);
                          } else {
                            setItemSelecionado(it);
                          }
                        }}
                      >
                        Usar
                      </button>
                      <button
                        type="button"
                        style={{
                          padding: "6px",
                          background: "none",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          cursor: "pointer",
                        }}
                        title="Ver ficha fiscal completa"
                        onClick={() => setItemSelecionado(it)}
                      >
                        <Info size={14} color="#64748b" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Paginação Dinâmica */}
        <div className="cat-paginacao">
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Exibindo página <strong>{dadosExibicao?.pagina ?? 1}</strong> de{" "}
            <strong>{dadosExibicao?.totalPaginas ?? Math.ceil(stats.totalItens / limite)}</strong> (Total de{" "}
            <strong>{(dadosExibicao?.total ?? stats.totalItens).toLocaleString("pt-BR")}</strong> itens filtrados de{" "}
            <strong>{stats.totalItens.toLocaleString("pt-BR")}</strong> cadastrados)
          </span>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              disabled={pagina <= 1 || carregandoGeral}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
            >
              Anterior
            </button>
            <span
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                background: "#f8fafc",
                borderRadius: "6px",
                border: "1px solid #e2e8f0",
              }}
            >
              Pág. {dadosExibicao?.pagina ?? 1} / {dadosExibicao?.totalPaginas ?? 1}
            </span>
            <button
              type="button"
              disabled={pagina >= (dadosExibicao?.totalPaginas ?? 1) || carregandoGeral}
              onClick={() => setPagina((p) => p + 1)}
            >
              Próxima
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Detalhes Fiscais Completos */}
      {itemSelecionado && (
        <div className="cat-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cat-modal-titulo">
          <div className="cat-modal-conteudo">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <span className="cat-badge-codigo">{itemSelecionado.id}</span> ·{" "}
                <span style={{ color: "#64748b", fontSize: "12px" }}>{itemSelecionado.codigo}</span>
                <h3 id="cat-modal-titulo" style={{ margin: "6px 0 2px 0", fontSize: "18px" }}>
                  {itemSelecionado.descricao}
                </h3>
                <span style={{ color: "#64748b", fontSize: "13px" }}>{itemSelecionado.categoria}</span>
              </div>
              <button
                type="button"
                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}
                onClick={() => setItemSelecionado(null)}
              >
                ✕
              </button>
            </div>

            <div className="cat-modal-grid">
              <div className="cat-modal-grid-item">
                <strong>Preço Ref. SINAPI-MT</strong>
                <span style={{ fontSize: "16px", fontWeight: "700", color: "#16a34a" }}>
                  {reais(itemSelecionado.precoReferenciaCentavos)} / {itemSelecionado.unidade}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Norma Técnica ABNT</strong>
                <span>{itemSelecionado.especificacaoTecnica}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Política de Marcas</strong>
                <span>
                  {itemSelecionado.politicaMarca === "sem_marca" && "🟢 Sem marca específica (Livre cotação)"}
                  {itemSelecionado.politicaMarca === "marcas_homologadas" && "🔵 Exige marcas homologadas"}
                  {itemSelecionado.politicaMarca === "marca_obrigatoria" && "🟡 Marca específica obrigatória"}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Marcas Homologadas</strong>
                <span>{itemSelecionado.marcasHomologadas.join(", ")}</span>
              </div>
            </div>

            <h4 style={{ margin: "8px 0 4px 0", fontSize: "14px", color: "#1e293b" }}>
              Enquadramento Fiscal e Tributário (Brasil & Mato Grosso)
            </h4>

            <div className="cat-modal-grid">
              <div className="cat-modal-grid-item">
                <strong>NCM (Nomenclatura Comum do Mercosul)</strong>
                <span style={{ fontFamily: "monospace", fontWeight: "600" }}>{itemSelecionado.ncm}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>CEST (Código Especificador da ST)</strong>
                <span style={{ fontFamily: "monospace" }}>{itemSelecionado.cest || "Não sujeito a CEST"}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>CFOP Padrão de Entrada</strong>
                <span style={{ fontFamily: "monospace" }}>{itemSelecionado.cfopPadrao}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Tipo de Item SPED Fiscal</strong>
                <span>{itemSelecionado.tipoSped}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>ICMS Mato Grosso (Alíquota Interna)</strong>
                <span>{itemSelecionado.aliquotaIcmsMt}%</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Regime de ICMS-ST SEFAZ-MT</strong>
                <span style={{ color: itemSelecionado.sujeitoIcmsSt ? "#c2410c" : "#64748b", fontWeight: "600" }}>
                  {itemSelecionado.sujeitoIcmsSt ? "Sim · Sujeito a Substituição Tributária" : "Não sujeito a ST"}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>FETHAB Mato Grosso</strong>
                <span style={{ color: itemSelecionado.fethabAplicavel ? "#0369a1" : "#64748b", fontWeight: "600" }}>
                  {itemSelecionado.fethabAplicavel ? "Sim · Contribuição FETHAB Aplicável" : "Isento / Não aplicável"}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>PIS / COFINS Entrada</strong>
                <span>
                  CST {itemSelecionado.cstPis} (PIS: {itemSelecionado.aliquotaPis}% · COFINS:{" "}
                  {itemSelecionado.aliquotaCofins}%)
                </span>
              </div>

              {itemSelecionado.tipo === "servico" && (
                <>
                  <div className="cat-modal-grid-item">
                    <strong>Código Serviço LC 116/2003</strong>
                    <span>{itemSelecionado.codigoServicoLc116 ?? "07.02 - Execução de Obras"}</span>
                  </div>
                  <div className="cat-modal-grid-item">
                    <strong>ISSQN Tangará da Serra</strong>
                    <span>{itemSelecionado.aliquotaIssqnTangara}% (Retenção na Fonte)</span>
                  </div>
                  <div className="cat-modal-grid-item">
                    <strong>Retenção INSS na Fonte</strong>
                    <span>{itemSelecionado.retencaoInss}% sobre mão de obra</span>
                  </div>
                  <div className="cat-modal-grid-item">
                    <strong>CNAE Fiscal</strong>
                    <span>{itemSelecionado.cnaeFiscal}</span>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
              {aoCotarComIa && (
                <button
                  type="button"
                  className="cat-btn-cotar-ia"
                  onClick={() => {
                    aoCotarComIa(itemSelecionado);
                    setItemSelecionado(null);
                  }}
                >
                  <Bot size={14} /> Cotar com IA no Comprador Inteligente
                </button>
              )}
              {aoSelecionarItem && (
                <button
                  type="button"
                  className="cat-btn-usar"
                  onClick={() => {
                    aoSelecionarItem(itemSelecionado);
                    setItemSelecionado(null);
                  }}
                >
                  Usar no Orçamento
                </button>
              )}
              <button
                type="button"
                style={{
                  padding: "8px 16px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
                onClick={() => setItemSelecionado(null)}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Cadastro Inteligente com IA */}
      <ModalCadastroMaterial
        aberto={modalCadastroAberto}
        onFechar={() => {
          setModalCadastroAberto(false);
          setMaterialEmEdicao(null);
        }}
        onSalvar={handleSalvarMaterial}
        materialEdicao={materialEmEdicao}
        modoDuplicacao={modoDuplicacao}
      />

      {/* Modal de Importação em Lote via Planilha */}
      <ModalImportacaoLoteMateriais
        aberto={modalImportacaoAberto}
        onFechar={() => setModalImportacaoAberto(false)}
        onImportarLote={handleImportarLote}
      />

      {/* Notificação Toast Flutuante */}
      {toastMsg && (
        <div
          role="status"
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: "8px",
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "14px",
            fontWeight: 500,
            zIndex: 9999,
          }}
        >
          <CheckCircle2 size={18} color="#22c55e" />
          <span>{toastMsg}</span>
        </div>
      )}
    </section>
  );
}
