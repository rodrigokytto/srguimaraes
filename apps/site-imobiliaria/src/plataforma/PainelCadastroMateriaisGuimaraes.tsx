import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import type { ItemCatalogoMt } from "./CatalogoMateriaisMt";
import ModalCadastroMaterial, { CATEGORIAS_OFICIAIS, UNIDADES_MEDIDA } from "./ModalCadastroMaterial";
import ModalImportacaoLoteMateriais from "./ModalImportacaoLoteMateriais";

export default function PainelCadastroMateriaisGuimaraes() {
  const [abaPrincipal, setAbaPrincipal] = useState<"cadastro" | "importacao" | "gerenciador">("cadastro");
  const [baseEstatica, setBaseEstatica] = useState<ItemCatalogoMt[]>([]);
  const [itensCustomizados, setItensCustomizados] = useState<ItemCatalogoMt[]>([]);
  const [_carregando, setCarregando] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modais
  const [modalCadastroAberto, setModalCadastroAberto] = useState(false);
  const [modalImportacaoAberto, setModalImportacaoAberto] = useState(false);
  const [materialEmEdicao, setMaterialEmEdicao] = useState<ItemCatalogoMt | null>(null);
  const [modoDuplicacao, setModoDuplicacao] = useState(false);
  const [_materialDetalhe, _setMaterialDetalhe] = useState<ItemCatalogoMt | null>(null);

  // Busca e Filtros na aba de Gerenciador
  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroOrigem, setFiltroOrigem] = useState<"todos" | "customizados" | "sinapi">("todos");
  const [pagina, setPagina] = useState(1);
  const ITENS_POR_PAGINA = 20;

  // Formulário Inline de Cadastro Rápido com IA
  const [termoIa, setTermoIa] = useState("");
  const [analisandoIa, setAnalisandoIa] = useState(false);
  const [codigoForm, setCodigoForm] = useState(`GUIM-${Date.now().toString().slice(-5)}`);
  const [descricaoForm, setDescricaoForm] = useState("");
  const [categoriaForm, setCategoriaForm] = useState("Pisos e Revestimentos");
  const [unidadeForm, setUnidadeForm] = useState("UN");
  const [precoForm, setPrecoForm] = useState<number>(0);
  const [marcaSugeridaForm, setMarcaSugeridaForm] = useState("");
  const [marcasHomologadasForm, setMarcasHomologadasForm] = useState<string[]>([]);
  const [_novaMarcaInput, _setNovaMarcaInput] = useState("");
  const [ncmForm, setNcmForm] = useState("6907.21.00");
  const [cestForm, setCestForm] = useState("10.034.00");
  const [stForm, setStForm] = useState(true);
  const [fethabForm, setFethabForm] = useState(false);
  const [perdaForm, setPerdaForm] = useState(5);
  const [especificacaoForm, setEspecificacaoForm] = useState("");

  const exibirToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Carregar dados salvos no localStorage e arquivo estático JSON
  useEffect(() => {
    // 1. Carrega customizados do localStorage
    try {
      const salvos = localStorage.getItem("guimaraes_materiais_cadastrados");
      if (salvos) {
        const parsed = JSON.parse(salvos);
        if (Array.isArray(parsed)) {
          setItensCustomizados(parsed);
        }
      }
    } catch {
      // Ignora erro de storage
    }

    // 2. Carrega base estática JSON de 7.600+ materiais
    fetch("/dados/catalogo-materiais-mt.json")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setBaseEstatica(data);
        }
      })
      .catch((err) => {
        console.warn("Aviso ao carregar catalogo-materiais-mt.json:", err);
      })
      .finally(() => {
        setCarregando(false);
      });
  }, []);

  // Salvar no localStorage sempre que itensCustomizados mudar
  const persistirCustomizados = (novos: ItemCatalogoMt[]) => {
    setItensCustomizados(novos);
    try {
      localStorage.setItem("guimaraes_materiais_cadastrados", JSON.stringify(novos));
    } catch {
      // LocalStorage cheio ou bloqueado
    }
  };

  // Base consolidada
  const baseTotal = useMemo(() => {
    return [...itensCustomizados, ...baseEstatica];
  }, [itensCustomizados, baseEstatica]);

  // Estatísticas
  const estatisticas = useMemo(() => {
    const total = baseTotal.length;
    const custom = itensCustomizados.length;
    const comSt = baseTotal.filter((x) => x.sujeitoIcmsSt).length;
    const comFethab = baseTotal.filter((x) => x.fethabAplicavel).length;
    const categorias = new Set(baseTotal.map((x) => x.categoria)).size;
    return { total, custom, comSt, comFethab, categorias };
  }, [baseTotal, itensCustomizados]);

  // Ação de IA no formulário inline
  const dispararIaInline = () => {
    const texto = (termoIa || descricaoForm).trim().toLowerCase();
    if (!texto) return;

    setAnalisandoIa(true);
    setTimeout(() => {
      if (
        texto.includes("tubo") ||
        texto.includes("conex") ||
        texto.includes("esgoto") ||
        texto.includes("joelho") ||
        texto.includes("ppr")
      ) {
        setCategoriaForm("Instalações Hidráulicas e Esgoto");
        setUnidadeForm(texto.includes("tubo") || texto.includes("barra") ? "M" : "UN");
        setNcmForm("3917.23.00");
        setCestForm("10.007.00");
        setStForm(true);
        setFethabForm(false);
        setMarcasHomologadasForm(["Tigre", "Amanco Wavin", "Krona", "Fortlev"]);
        setMarcaSugeridaForm("Tigre");
        setPerdaForm(5);
        if (precoForm === 0) setPrecoForm(45.5);
      } else if (
        texto.includes("cabo") ||
        texto.includes("fio") ||
        texto.includes("disjuntor") ||
        texto.includes("quadro") ||
        texto.includes("dps")
      ) {
        setCategoriaForm("Instalações Elétricas");
        setUnidadeForm(texto.includes("cabo") || texto.includes("fio") ? "M" : "UN");
        setNcmForm("8544.49.00");
        setCestForm("10.021.00");
        setStForm(true);
        setFethabForm(false);
        setMarcasHomologadasForm(["Sil Fios", "Prysmian", "Schneider Electric", "Siemens", "Cobrecom"]);
        setMarcaSugeridaForm("Sil Fios");
        setPerdaForm(3);
        if (precoForm === 0) setPrecoForm(32.0);
      } else if (
        texto.includes("porcelanato") ||
        texto.includes("piso") ||
        texto.includes("revestimento") ||
        texto.includes("ceramica")
      ) {
        setCategoriaForm("Pisos e Revestimentos");
        setUnidadeForm("M2");
        setNcmForm("6907.21.00");
        setCestForm("10.034.00");
        setStForm(true);
        setFethabForm(false);
        setMarcasHomologadasForm(["Portobello", "Biancogres", "Eliane", "Portinari", "Santa Luzia", "Ceusa"]);
        setMarcaSugeridaForm("Portobello");
        setPerdaForm(10);
        if (precoForm === 0) setPrecoForm(119.9);
      } else if (
        texto.includes("cimento") ||
        texto.includes("argamassa") ||
        texto.includes("rejunte") ||
        texto.includes("concreto")
      ) {
        setCategoriaForm("Cimentos e Argamassas");
        setUnidadeForm(texto.includes("concreto") ? "M3" : texto.includes("rejunte") ? "KG" : "SC");
        setNcmForm(texto.includes("cimento") ? "2523.29.10" : "3824.50.00");
        setCestForm(texto.includes("cimento") ? "05.001.00" : "10.046.00");
        setStForm(true);
        setFethabForm(false);
        setMarcasHomologadasForm(["Votoran", "Quartzolit", "Votomassa", "Sika", "Ciplan"]);
        setMarcaSugeridaForm("Votoran");
        setPerdaForm(8);
        if (precoForm === 0) setPrecoForm(39.9);
      } else if (texto.includes("areia") || texto.includes("brita") || texto.includes("rachao")) {
        setCategoriaForm("Agregados Minerais");
        setUnidadeForm("M3");
        setNcmForm(texto.includes("areia") ? "2505.10.00" : "2517.10.00");
        setCestForm("05.002.00");
        setStForm(false);
        setFethabForm(true);
        setMarcasHomologadasForm(["Pedreira Tangará MT", "Areais Tangará MT", "Mineração Parecis"]);
        setMarcaSugeridaForm("Pedreira Tangará MT");
        setPerdaForm(12);
        if (precoForm === 0) setPrecoForm(88.0);
      } else if (
        texto.includes("manta") ||
        texto.includes("impermeabiliz") ||
        texto.includes("viaplus") ||
        texto.includes("sikatop")
      ) {
        setCategoriaForm("Impermeabilização e Drenagem");
        setUnidadeForm(texto.includes("manta") ? "M2" : "CJ");
        setNcmForm("6807.10.00");
        setCestForm("10.045.00");
        setStForm(true);
        setFethabForm(false);
        setMarcasHomologadasForm(["Vedacit", "Viapol", "Sika", "Denver", "Dryko"]);
        setMarcaSugeridaForm("Vedacit");
        setPerdaForm(7);
        if (precoForm === 0) setPrecoForm(65.0);
      } else if (texto.includes("tinta") || texto.includes("verniz") || texto.includes("massa corrida")) {
        setCategoriaForm("Pinturas e Acabamentos");
        setUnidadeForm(texto.includes("massa") ? "UN" : "L");
        setNcmForm("3209.10.10");
        setCestForm("10.040.00");
        setStForm(true);
        setFethabForm(false);
        setMarcasHomologadasForm(["Suvinil", "Coral", "Sherwin-Williams", "Terracor"]);
        setMarcaSugeridaForm("Suvinil");
        setPerdaForm(5);
        if (precoForm === 0) setPrecoForm(380.0);
      } else if (texto.includes("aco") || texto.includes("vergalhao") || texto.includes("ca-50")) {
        setCategoriaForm("Estrutural e Aço");
        setUnidadeForm("KG");
        setNcmForm("7214.20.00");
        setCestForm("10.001.00");
        setStForm(true);
        setFethabForm(false);
        setMarcasHomologadasForm(["Gerdau", "ArcelorMittal", "CSN", "Simec"]);
        setMarcaSugeridaForm("Gerdau");
        setPerdaForm(7);
        if (precoForm === 0) setPrecoForm(8.5);
      }

      if (!descricaoForm.trim()) {
        setDescricaoForm(termoIa.toUpperCase());
      }
      if (!especificacaoForm.trim()) {
        setEspecificacaoForm(
          `Insumo especificado para obras da Guimarães Construtora conforme normas ABNT NBR aplicáveis. Armazenamento adequado em canteiro e controle tecnológico de recebimento de suprimentos.`,
        );
      }

      setAnalisandoIa(false);
      exibirToast("Sugestões técnicas e fiscais preenchidas com IA!");
    }, 400);
  };

  const salvarFormInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricaoForm.trim()) {
      alert("Por favor, preencha a descrição do material.");
      return;
    }

    const novoItem: ItemCatalogoMt = {
      id: `MAT-USR-${Date.now().toString().slice(-6)}`,
      codigo: codigoForm || `GUIM-${Date.now().toString().slice(-5)}`,
      tipo: "material",
      categoria: categoriaForm,
      descricao: descricaoForm.trim().toUpperCase(),
      unidade: unidadeForm.toUpperCase(),
      especificacaoTecnica: especificacaoForm.trim() || "Insumo cadastrado para obras civis Guimarães Construtora.",
      ncm: ncmForm || "0000.00.00",
      cest: cestForm || "00.000.00",
      cfopPadrao: stForm ? "1.405" : "1.102",
      origem: 0,
      tipoSped: "00",
      aliquotaIcmsMt: 17,
      sujeitoIcmsSt: stForm,
      fethabAplicavel: fethabForm,
      cstPis: "01",
      aliquotaPis: 1.65,
      cstCofins: "01",
      aliquotaCofins: 7.6,
      ufReferencia: "MT",
      precoReferenciaCentavos: Math.round(Number(precoForm || 0) * 100),
      precoNaoDesoneradoCentavos: Math.round(Number(precoForm || 0) * 100),
      politicaMarca: "marcas_homologadas",
      marcaSugerida: marcaSugeridaForm || (marcasHomologadasForm[0] ?? "Guimarães"),
      marcasHomologadas: marcasHomologadasForm.length > 0 ? marcasHomologadasForm : ["Guimarães Construtora Padrão"],
      origemRegistro: "USUARIO_GUIMARAES_CONSTRUTORA",
      mesReferencia: "12/2026",
      perdaTecnicaPadrao: Number(perdaForm || 0),
    };

    const atualizados = [novoItem, ...itensCustomizados];
    persistirCustomizados(atualizados);
    exibirToast(`Material "${novoItem.descricao}" cadastrado com sucesso!`);

    // Limpar formulário
    setDescricaoForm("");
    setTermoIa("");
    setPrecoForm(0);
    setCodigoForm(`GUIM-${Date.now().toString().slice(-5)}`);
    setAbaPrincipal("gerenciador");
  };

  // Salvar do modal de edição/criação
  const salvarMaterialModal = (material: ItemCatalogoMt) => {
    const existeIndex = itensCustomizados.findIndex((x) => x.id === material.id);
    let atualizados: ItemCatalogoMt[] = [];
    if (existeIndex >= 0) {
      atualizados = [...itensCustomizados];
      atualizados[existeIndex] = material;
      exibirToast(`Material "${material.descricao}" atualizado com sucesso!`);
    } else {
      atualizados = [material, ...itensCustomizados];
      exibirToast(`Material "${material.descricao}" cadastrado e adicionado ao topo do catálogo!`);
    }
    persistirCustomizados(atualizados);
    setModalCadastroAberto(false);
    setMaterialEmEdicao(null);
  };

  // Importar lote de materiais
  const importarLote = (materiaisNovos: ItemCatalogoMt[]) => {
    const atualizados = [...materiaisNovos, ...itensCustomizados];
    persistirCustomizados(atualizados);
    setModalImportacaoAberto(false);
    exibirToast(`${materiaisNovos.length} materiais importados com sucesso para o catálogo!`);
    setAbaPrincipal("gerenciador");
  };

  // Excluir material customizado
  const excluirCustomizado = (idItem: string) => {
    if (window.confirm("Deseja realmente remover este material customizado do catálogo?")) {
      const filtrados = itensCustomizados.filter((x) => x.id !== idItem);
      persistirCustomizados(filtrados);
      exibirToast("Material removido do catálogo com sucesso.");
    }
  };

  // Duplicar item
  const abrirDuplicar = (item: ItemCatalogoMt) => {
    setMaterialEmEdicao(item);
    setModoDuplicacao(true);
    setModalCadastroAberto(true);
  };

  // Editar item
  const abrirEditar = (item: ItemCatalogoMt) => {
    setMaterialEmEdicao(item);
    setModoDuplicacao(false);
    setModalCadastroAberto(true);
  };

  // Filtragem no Gerenciador
  const itensFiltrados = useMemo(() => {
    let lista = baseTotal;

    if (filtroOrigem === "customizados") {
      lista = itensCustomizados;
    } else if (filtroOrigem === "sinapi") {
      lista = baseEstatica;
    }

    if (filtroCategoria) {
      lista = lista.filter((x) => x.categoria === filtroCategoria);
    }

    if (busca.trim()) {
      const termo = busca.toLowerCase().trim();
      lista = lista.filter(
        (x) =>
          x.descricao.toLowerCase().includes(termo) ||
          x.codigo.toLowerCase().includes(termo) ||
          x.id.toLowerCase().includes(termo) ||
          x.ncm.includes(termo) ||
          x.marcaSugerida.toLowerCase().includes(termo),
      );
    }

    return lista;
  }, [baseTotal, itensCustomizados, baseEstatica, filtroOrigem, filtroCategoria, busca]);

  const totalPaginas = Math.ceil(itensFiltrados.length / ITENS_POR_PAGINA) || 1;
  const itensPaginados = useMemo(() => {
    const inicio = (pagina - 1) * ITENS_POR_PAGINA;
    return itensFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);
  }, [itensFiltrados, pagina]);

  const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div
      style={{
        maxWidth: "1400px",
        margin: "0 auto",
        padding: "24px 16px 60px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Toast flutuante */}
      {toastMsg && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: "10px",
            fontSize: "13.5px",
            fontWeight: 700,
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            zIndex: 10000,
            borderLeft: "4px solid #E0531A",
          }}
        >
          <CheckCircle2 size={18} color="#22c55e" />
          {toastMsg}
        </div>
      )}

      {/* Banner Principal */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          borderRadius: "16px",
          padding: "28px 32px",
          color: "#ffffff",
          marginBottom: "24px",
          boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.15)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "20px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                textTransform: "uppercase",
                background: "#E0531A",
                color: "#ffffff",
                padding: "3px 10px",
                borderRadius: "20px",
                letterSpacing: "0.05em",
              }}
            >
              Módulo de Suprimentos & Engenharia
            </span>
            <span style={{ fontSize: "12px", color: "#94a3b8" }}>· SEFAZ-MT / SINAPI-MT</span>
          </div>
          <h1 style={{ margin: "0 0 6px 0", fontSize: "24px", fontWeight: 800 }}>
            Central de Cadastro & Gestão de Materiais de Obra
          </h1>
          <p style={{ margin: 0, fontSize: "13.5px", color: "#cbd5e1", maxWidth: "680px", lineHeight: "1.5" }}>
            Cadastre novos insumos de engenharia com enriquecimento automático por IA, importe planilhas de fornecedores
            e mantenha o catálogo integrado com alíquotas fiscais de Mato Grosso, NCM, CEST e políticas de marcas.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setModalImportacaoAberto(true)}
            style={{
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#ffffff",
              padding: "10px 18px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Upload size={16} /> Importar Planilha CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setMaterialEmEdicao(null);
              setModoDuplicacao(false);
              setModalCadastroAberto(true);
            }}
            style={{
              background: "#E0531A",
              border: "none",
              color: "#ffffff",
              padding: "10px 22px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 12px rgba(224, 83, 26, 0.3)",
            }}
          >
            <Plus size={16} /> Novo Material com IA
          </button>
        </div>
      </div>

      {/* Cards de Métricas em Tempo Real */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            padding: "16px 20px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Total de Itens Ativos
          </span>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {estatisticas.total.toLocaleString("pt-BR")}
          </div>
          <span style={{ fontSize: "11.5px", color: "#166534" }}>Base SINAPI-MT + Itens Próprios</span>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            padding: "16px 20px",
            border: "1px solid #fed7aa",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#c2410c", textTransform: "uppercase" }}>
            Cadastrados pela Construtora
          </span>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#E0531A", marginTop: "4px" }}>
            {estatisticas.custom.toLocaleString("pt-BR")}
          </div>
          <span style={{ fontSize: "11.5px", color: "#9a3412" }}>Insumos prioritários em canteiro</span>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            padding: "16px 20px",
            border: "1px solid #bfdbfe",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#1e40af", textTransform: "uppercase" }}>
            Sujeitos a ICMS-ST MT
          </span>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#1e3a8a", marginTop: "4px" }}>
            {estatisticas.comSt.toLocaleString("pt-BR")}
          </div>
          <span style={{ fontSize: "11.5px", color: "#2563eb" }}>Com CEST e retenção antecipada</span>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            padding: "16px 20px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Famílias e Categorias
          </span>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {estatisticas.categorias}
          </div>
          <span style={{ fontSize: "11.5px", color: "#64748b" }}>Da fundação ao acabamento fino</span>
        </div>
      </div>

      {/* Navegação entre Abas Principais */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid #e2e8f0",
          marginBottom: "20px",
          gap: "8px",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaPrincipal("cadastro")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontSize: "14px",
            fontWeight: 800,
            cursor: "pointer",
            color: abaPrincipal === "cadastro" ? "#E0531A" : "#64748b",
            borderBottom: abaPrincipal === "cadastro" ? "3px solid #E0531A" : "3px solid transparent",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Sparkles size={16} /> 1. Cadastro Rápido com IA
        </button>
        <button
          type="button"
          onClick={() => setAbaPrincipal("importacao")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontSize: "14px",
            fontWeight: 800,
            cursor: "pointer",
            color: abaPrincipal === "importacao" ? "#E0531A" : "#64748b",
            borderBottom: abaPrincipal === "importacao" ? "3px solid #E0531A" : "3px solid transparent",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Upload size={16} /> 2. Importação em Lote (CSV/Excel)
        </button>
        <button
          type="button"
          onClick={() => setAbaPrincipal("gerenciador")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontSize: "14px",
            fontWeight: 800,
            cursor: "pointer",
            color: abaPrincipal === "gerenciador" ? "#E0531A" : "#64748b",
            borderBottom: abaPrincipal === "gerenciador" ? "3px solid #E0531A" : "3px solid transparent",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Package size={16} /> 3. Gerenciador de Materiais ({baseTotal.length.toLocaleString("pt-BR")})
        </button>
      </div>

      {/* CONTEÚDO DA ABA 1: FORMULÁRIO DE CADASTRO RÁPIDO COM IA */}
      {abaPrincipal === "cadastro" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            padding: "24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              background: "#fff7ed",
              border: "1px solid #fed7aa",
              borderRadius: "10px",
              padding: "16px 20px",
              marginBottom: "24px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <Sparkles size={18} color="#E0531A" />
              <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: "#9a3412" }}>
                Assistente de Engenharia & Enquadramento Fiscal Inteligente
              </h3>
            </div>
            <p style={{ margin: "0 0 12px 0", fontSize: "12.5px", color: "#475569" }}>
              Digite o nome do material exatamente como você fala ou copie da descrição da NF-e. O orquestrador de IA
              irá sugerir a categoria, NCM, CEST, se tem ICMS-ST em MT, marcas homologadas e preço de referência.
            </p>
            <div style={{ display: "flex", gap: "10px" }}>
              <input
                type="text"
                value={termoIa}
                onChange={(e) => setTermoIa(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    dispararIaInline();
                  }
                }}
                placeholder="Ex: Porcelanato Biancogres 90x90 Calacata, Tubo PVC Tigre 100mm, Concreto fck 30 MPa brita 1..."
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #fdba74",
                  fontSize: "13.5px",
                  outline: "none",
                  background: "#ffffff",
                }}
              />
              <button
                type="button"
                onClick={dispararIaInline}
                disabled={analisandoIa}
                style={{
                  background: "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  padding: "0 22px",
                  borderRadius: "8px",
                  fontSize: "13.5px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {analisandoIa ? (
                  <>
                    <RefreshCw size={15} className="animar-giro" /> Analisando...
                  </>
                ) : (
                  <>
                    <Sparkles size={15} /> Preencher com IA
                  </>
                )}
              </button>
            </div>
          </div>

          <form onSubmit={salvarFormInline} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "16px" }}>
              <div style={{ gridColumn: "span 3" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Código do Material *
                </label>
                <input
                  type="text"
                  required
                  value={codigoForm}
                  onChange={(e) => setCodigoForm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    fontWeight: 700,
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Descrição Completa do Material (Padrão de Engenharia) *
                </label>
                <input
                  type="text"
                  required
                  value={descricaoForm}
                  onChange={(e) => setDescricaoForm(e.target.value)}
                  placeholder="Ex: PORCELANATO ESMALTADO POLIDO RETIFICADO 90X90CM BORDA RETA CLASSE A"
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    fontWeight: 600,
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 3" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Unidade de Medida *
                </label>
                <select
                  value={unidadeForm}
                  onChange={(e) => setUnidadeForm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  {UNIDADES_MEDIDA.map((u) => (
                    <option key={u.sigla} value={u.sigla}>
                      {u.sigla} — {u.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Categoria de Engenharia *
                </label>
                <select
                  value={categoriaForm}
                  onChange={(e) => setCategoriaForm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  {CATEGORIAS_OFICIAIS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Preço de Referência Unitário (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={precoForm}
                  onChange={(e) => setPrecoForm(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#0f172a",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Marca Sugerida / Preferencial
                </label>
                <input
                  type="text"
                  value={marcaSugeridaForm}
                  onChange={(e) => setMarcaSugeridaForm(e.target.value)}
                  placeholder="Ex: Tigre, Portobello, Votoran"
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 3" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  NCM (8 dígitos) *
                </label>
                <input
                  type="text"
                  required
                  value={ncmForm}
                  onChange={(e) => setNcmForm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 3" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  CEST (Substituição Tributária)
                </label>
                <input
                  type="text"
                  value={cestForm}
                  onChange={(e) => setCestForm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 3" }}>
                <div
                  style={{
                    background: stForm ? "#eff6ff" : "#f8fafc",
                    border: `1px solid ${stForm ? "#bfdbfe" : "#e2e8f0"}`,
                    borderRadius: "6px",
                    padding: "10px 12px",
                    marginTop: "22px",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#1e3a8a",
                    }}
                  >
                    <input type="checkbox" checked={stForm} onChange={(e) => setStForm(e.target.checked)} />
                    Sujeito a ICMS-ST MT
                  </label>
                </div>
              </div>

              <div style={{ gridColumn: "span 3" }}>
                <div
                  style={{
                    background: fethabForm ? "#fff7ed" : "#f8fafc",
                    border: `1px solid ${fethabForm ? "#fed7aa" : "#e2e8f0"}`,
                    borderRadius: "6px",
                    padding: "10px 12px",
                    marginTop: "22px",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#9a3412",
                    }}
                  >
                    <input type="checkbox" checked={fethabForm} onChange={(e) => setFethabForm(e.target.checked)} />
                    FETHAB-MT Aplicável
                  </label>
                </div>
              </div>

              <div style={{ gridColumn: "span 12" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Especificação Técnica e Normas ABNT NBR
                </label>
                <textarea
                  rows={3}
                  value={especificacaoForm}
                  onChange={(e) => setEspecificacaoForm(e.target.value)}
                  placeholder="Detalhamento técnico para memorial descritivo da obra..."
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    resize: "vertical",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
              <button
                type="submit"
                style={{
                  background: "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  padding: "12px 28px",
                  borderRadius: "8px",
                  fontSize: "14px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 4px 10px rgba(224, 83, 26, 0.25)",
                }}
              >
                <Check size={18} /> Cadastrar e Homologar no Catálogo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONTEÚDO DA ABA 2: IMPORTAÇÃO EM LOTE */}
      {abaPrincipal === "importacao" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            padding: "24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ maxWidth: "720px", margin: "0 auto", textAlign: "center", padding: "20px 0" }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: "16px",
                background: "#fff7ed",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#E0531A",
                marginBottom: "16px",
              }}
            >
              <FileSpreadsheet size={32} />
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px 0" }}>
              Importação Massiva de Materiais de Construção
            </h2>
            <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 24px 0", lineHeight: 1.5 }}>
              Adicione dezenas ou centenas de insumos a partir de planilhas de compras, tabelas SINAPI ou cotações de
              fornecedores parceiros. O assistente valida todas as colunas antes da gravação.
            </p>

            <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setModalImportacaoAberto(true)}
                style={{
                  background: "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  fontSize: "14px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Upload size={18} /> Abrir Assistente de Importação
              </button>
              <a
                href="/dados/catalogo-materiais-mt.csv"
                download="catalogo-materiais-mt.csv"
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  color: "#334155",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  fontSize: "14px",
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Download size={18} /> Baixar Base Vigente (CSV)
              </a>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 3: GERENCIADOR COMPLETO */}
      {abaPrincipal === "gerenciador" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          {/* Filtros da Tabela */}
          <div
            style={{
              padding: "18px 24px",
              borderBottom: "1px solid #e2e8f0",
              background: "#f8fafc",
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: "10px", flex: 1, minWidth: "300px" }}>
              <div
                style={{
                  position: "relative",
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <Search size={16} color="#64748b" style={{ position: "absolute", left: 12 }} />
                <input
                  type="search"
                  value={busca}
                  onChange={(e) => {
                    setBusca(e.target.value);
                    setPagina(1);
                  }}
                  placeholder="Buscar por descrição, código, NCM ou marca..."
                  style={{
                    width: "100%",
                    padding: "9px 12px 9px 36px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    outline: "none",
                    background: "#ffffff",
                  }}
                />
              </div>

              <select
                value={filtroCategoria}
                onChange={(e) => {
                  setFiltroCategoria(e.target.value);
                  setPagina(1);
                }}
                style={{
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  background: "#ffffff",
                  maxWidth: "220px",
                }}
              >
                <option value="">Todas as Categorias</option>
                {CATEGORIAS_OFICIAIS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={filtroOrigem}
                onChange={(e) => {
                  setFiltroOrigem(e.target.value as "todos" | "customizados" | "sinapi");
                  setPagina(1);
                }}
                style={{
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  background: "#ffffff",
                }}
              >
                <option value="todos">Todos ({baseTotal.length})</option>
                <option value="customizados">Cadastrados pela Construtora ({itensCustomizados.length})</option>
                <option value="sinapi">Base Oficial SINAPI-MT ({baseEstatica.length})</option>
              </select>
            </div>

            <div style={{ fontSize: "12.5px", color: "#64748b" }}>
              Exibindo <strong>{itensFiltrados.length.toLocaleString("pt-BR")}</strong> material(is)
            </div>
          </div>

          {/* Tabela */}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
              <thead style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                <tr>
                  <th style={{ padding: "10px 16px", textAlign: "left", color: "#475569" }}>Código / Origem</th>
                  <th style={{ padding: "10px 16px", textAlign: "left", color: "#475569" }}>Descrição Técnica</th>
                  <th style={{ padding: "10px 16px", textAlign: "left", color: "#475569" }}>Categoria</th>
                  <th style={{ padding: "10px 16px", textAlign: "center", color: "#475569" }}>Un</th>
                  <th style={{ padding: "10px 16px", textAlign: "right", color: "#475569" }}>Preço Ref.</th>
                  <th style={{ padding: "10px 16px", textAlign: "left", color: "#475569" }}>Marca Homologada</th>
                  <th style={{ padding: "10px 16px", textAlign: "center", color: "#475569" }}>Fiscal MT</th>
                  <th style={{ padding: "10px 16px", textAlign: "center", color: "#475569" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {itensPaginados.map((item) => {
                  const ehCustom = item.origemRegistro?.includes("USUARIO") || item.id.startsWith("MAT-USR");
                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        background: ehCustom ? "#fffbf7" : "transparent",
                      }}
                    >
                      <td style={{ padding: "10px 16px" }}>
                        <span
                          style={{
                            fontFamily: "monospace",
                            fontWeight: 700,
                            color: ehCustom ? "#E0531A" : "#0f172a",
                          }}
                        >
                          {item.id}
                        </span>
                        <br />
                        <span style={{ fontSize: "10.5px", color: "#64748b" }}>{item.codigo}</span>
                        {ehCustom && (
                          <span
                            style={{
                              display: "inline-block",
                              marginLeft: "6px",
                              fontSize: "9px",
                              fontWeight: 800,
                              background: "#ffedd5",
                              color: "#c2410c",
                              padding: "1px 6px",
                              borderRadius: "4px",
                            }}
                          >
                            CUSTOM
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "10px 16px", maxWidth: "340px" }}>
                        <div style={{ fontWeight: 700, color: "#1e293b", lineHeight: 1.3 }}>{item.descricao}</div>
                        <div
                          style={{
                            fontSize: "11px",
                            color: "#64748b",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            maxWidth: "340px",
                          }}
                        >
                          {item.especificacaoTecnica}
                        </div>
                      </td>
                      <td style={{ padding: "10px 16px", color: "#475569" }}>{item.categoria}</td>
                      <td style={{ padding: "10px 16px", textAlign: "center", fontWeight: 800 }}>{item.unidade}</td>
                      <td
                        style={{
                          padding: "10px 16px",
                          textAlign: "right",
                          fontWeight: 800,
                          color: "#E0531A",
                          fontSize: "13px",
                        }}
                      >
                        {reais(item.precoReferenciaCentavos)}
                      </td>
                      <td style={{ padding: "10px 16px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>
                          {item.marcaSugerida || (item.marcasHomologadas[0] ?? "—")}
                        </div>
                        {item.marcasHomologadas.length > 1 && (
                          <span style={{ fontSize: "10.5px", color: "#64748b" }}>
                            +{item.marcasHomologadas.length - 1} marcas
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "10px 16px", textAlign: "center" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontSize: "10.5px",
                            fontWeight: 700,
                            background: item.sujeitoIcmsSt ? "#dbeafe" : "#f1f5f9",
                            color: item.sujeitoIcmsSt ? "#1e40af" : "#64748b",
                          }}
                        >
                          {item.sujeitoIcmsSt ? "ICMS-ST" : "ICMS 17%"}
                        </span>
                        {item.fethabAplicavel && (
                          <span
                            style={{
                              display: "inline-block",
                              marginLeft: 4,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              fontSize: "10.5px",
                              fontWeight: 700,
                              background: "#ffedd5",
                              color: "#9a3412",
                            }}
                          >
                            FETHAB
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "10px 16px", textAlign: "center" }}>
                        <div style={{ display: "flex", gap: "6px", justifyContent: "center" }}>
                          <button
                            type="button"
                            onClick={() => abrirEditar(item)}
                            title="Editar Material"
                            style={{
                              padding: "5px 8px",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              cursor: "pointer",
                            }}
                          >
                            <Edit3 size={13} color="#475569" />
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirDuplicar(item)}
                            title="Duplicar como Novo"
                            style={{
                              padding: "5px 8px",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              cursor: "pointer",
                            }}
                          >
                            <Copy size={13} color="#475569" />
                          </button>
                          {ehCustom && (
                            <button
                              type="button"
                              onClick={() => excluirCustomizado(item.id)}
                              title="Remover do Catálogo"
                              style={{
                                padding: "5px 8px",
                                borderRadius: "4px",
                                border: "1px solid #fecaca",
                                background: "#fff5f5",
                                cursor: "pointer",
                              }}
                            >
                              <Trash2 size={13} color="#dc2626" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Paginação */}
          <div
            style={{
              padding: "14px 24px",
              borderTop: "1px solid #e2e8f0",
              background: "#f8fafc",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: "12.5px", color: "#64748b" }}>
              Página <strong>{pagina}</strong> de <strong>{totalPaginas}</strong>
            </span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: pagina <= 1 ? "#f1f5f9" : "#ffffff",
                  cursor: pagina <= 1 ? "not-allowed" : "pointer",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={pagina >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: pagina >= totalPaginas ? "#f1f5f9" : "#ffffff",
                  cursor: pagina >= totalPaginas ? "not-allowed" : "pointer",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                Próxima
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modais Globais */}
      <ModalCadastroMaterial
        aberto={modalCadastroAberto}
        onFechar={() => {
          setModalCadastroAberto(false);
          setMaterialEmEdicao(null);
        }}
        onSalvar={salvarMaterialModal}
        materialEdicao={materialEmEdicao}
        modoDuplicacao={modoDuplicacao}
      />

      <ModalImportacaoLoteMateriais
        aberto={modalImportacaoAberto}
        onFechar={() => setModalImportacaoAberto(false)}
        onImportarLote={importarLote}
      />
    </div>
  );
}
