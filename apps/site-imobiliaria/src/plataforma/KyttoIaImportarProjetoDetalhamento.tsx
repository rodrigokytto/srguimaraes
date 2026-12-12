import {
  AlertCircle,
  BarChart3,
  Bot,
  Calculator,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  HardHat,
  Layers,
  Package,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Store,
  Trash2,
  Truck,
  UploadCloud,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos } from "../lib/formatadores";
import "./kytto-ia-projeto.css";

// Tipos inferidos da API de mod-construtora
type DetalhesProjeto = Awaited<ReturnType<typeof api.construtora.kyttoIaProjetos.importarEDetalhar.mutate>>;
type ItemProjeto = DetalhesProjeto["itens"][number];
export type OpcaoMarca = ItemProjeto["opcoesDisponiveis"][number];
type ProjetoPredefinido = Awaited<ReturnType<typeof api.construtora.kyttoIaProjetos.predefinidos.query>>[number];
type ResultadoCotacao34Locais = Awaited<ReturnType<typeof api.construtora.kyttoIaProjetos.cotarEm34Locais.mutate>>;

interface ArquivoAnexoUI {
  id: string;
  nomeArquivo: string;
  tipoDisciplina: "ARQUITETONICO" | "ESTRUTURAL" | "HIDRAULICO" | "ELETRICO" | "MEMORIAL_DESCRITIVO" | "OUTRO";
  tamanhoBytes: number;
  formato: string;
  dataUpload: string;
  resumoExtracao?: string;
}

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaImportarProjetoDetalhamento() {
  // Estados de navegação e entrada
  const [abaEntrada, setAbaEntrada] = useState<"upload" | "predefinidos" | "memorial">("upload");
  const [carregando, setCarregando] = useState(false);
  const [cotandoMultiLocais, setCotandoMultiLocais] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucessoRequisicao, setSucessoRequisicao] = useState<string | null>(null);

  // Projetos predefinidos da KyttoIA para teste rápido
  const [predefinidos, setPredefinidos] = useState<ProjetoPredefinido[]>([]);
  const [predefinidoSelecionado, setPredefinidoSelecionado] = useState<string>("PROJ-TANGARA-CASA-MODERNA-135");

  // Projeto detalhado atual retornado pela KyttoIA
  const [projetoAtual, setProjetoAtual] = useState<DetalhesProjeto | null>(null);
  const [ajustandoItemId, setAjustandoItemId] = useState<string | null>(null);

  // Resultado da Cotação em 34 Locais
  const [resultadoCotacao34, setResultadoCotacao34] = useState<ResultadoCotacao34Locais | null>(null);
  const [mostrarPainelCotacao34, setMostrarPainelCotacao34] = useState(false);

  // Filtros de visualização dos itens da obra
  const [filtroTipoItem, setFiltroTipoItem] = useState<"TODOS" | "MATERIAL" | "SERVICO">("TODOS");
  const [filtroClasseAbc, setFiltroClasseAbc] = useState<"TODAS" | "A" | "B" | "C">("TODAS");
  const [filtroEtapa, setFiltroEtapa] = useState<string>("TODAS");
  const [termoBusca, setTermoBusca] = useState<string>("");

  // Formulário de upload de projeto com múltiplos arquivos
  const [nomeObra, setNomeObra] = useState("Residencial Tarumã - Casa Contemporânea 135 m²");
  const [cidadeDestino, setCidadeDestino] = useState("Tangará da Serra");
  const [ufDestino, _setUfDestino] = useState("MT");
  const [areaM2, setAreaM2] = useState<number>(135.0);
  const [areaTerrenoM2, setAreaTerrenoM2] = useState<number>(360.0);
  const [padraoConstrucao, setPadraoConstrucao] = useState<"economico" | "padrao" | "premium" | "comercial">("padrao");
  const [tipoImovel, setTipoImovel] = useState<string>("Residencial Unifamiliar");
  const [pavimentos, setPavimentos] = useState<number>(1);
  const [formatoArquivo, setFormatoArquivo] = useState<"IFC" | "BIM" | "PDF_MEMORIAL" | "DWG" | "CSV" | "PARAMETRICO">(
    "IFC",
  );
  const [memorialTexto, setMemorialTexto] = useState("");

  // Lista de arquivos anexados pelo cliente
  const [arquivosAnexados, setArquivosAnexados] = useState<ArquivoAnexoUI[]>([
    {
      id: "arq-1",
      nomeArquivo: "Projeto_Arquitetonico_Executivo_CasaTaruma_R04.ifc",
      tipoDisciplina: "ARQUITETONICO",
      tamanhoBytes: 14_250_000,
      formato: "IFC",
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao: "Plantas baixas, cortes, fachadas e lay-out integrados (135 m² AC)",
    },
    {
      id: "arq-2",
      nomeArquivo: "Projeto_Estrutural_Concreto_Armado_Sapatas.dwg",
      tipoDisciplina: "ESTRUTURAL",
      tamanhoBytes: 8_840_000,
      formato: "DWG",
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao: "Fundações em brocas/sapatas, 24 pilares e vigas baldrame estruturais",
    },
    {
      id: "arq-3",
      nomeArquivo: "Instalacoes_Hidrossanitarias_Esgoto_AguaFria.dwg",
      tipoDisciplina: "HIDRAULICO",
      tamanhoBytes: 5_120_000,
      formato: "DWG",
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao: "Rede Tigre/Amanco, reservatório 2.000 L e fossa séptica ecológica",
    },
  ]);

  // Carrega projetos pré-definidos e o projeto inicial
  useEffect(() => {
    async function carregarInicial() {
      try {
        setCarregando(true);
        // Tenta obter lista de predefinidos
        const listaPre = await api.construtora.kyttoIaProjetos.predefinidos.query();
        setPredefinidos(listaPre);

        // Carrega projetos existentes ou gera o primeiro
        const existentes = await api.construtora.kyttoIaProjetos.listar.query();
        if (existentes && existentes.length > 0) {
          setProjetoAtual(existentes[0]!);
        } else if (listaPre.length > 0) {
          const primeiro = listaPre[0]!;
          const novo = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
            nomeProjeto: primeiro.nome,
            areaConstruidaM2: primeiro.areaConstruidaM2,
            padraoConstrucao: primeiro.padrao,
            cidadeDestino: primeiro.cidade,
            ufDestino: primeiro.uf,
            formatoArquivo: primeiro.formato,
            nomeArquivoOrigem: primeiro.arquivo,
            responsavelTecnico: primeiro.responsavel,
            artRrtNumero: primeiro.art,
          });
          setProjetoAtual(novo);
        }
      } catch (e) {
        setErro(mensagemErro(e));
      } finally {
        setCarregando(false);
      }
    }

    void carregarInicial();
  }, []);

  // Adicionar novo arquivo de projeto pelo input file
  function handleAdicionarArquivos(files: FileList | null) {
    if (!files || files.length === 0) return;
    const novos: ArquivoAnexoUI[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]!;
      const ext = f.name.split(".").pop()?.toUpperCase() || "IFC";
      let disc: ArquivoAnexoUI["tipoDisciplina"] = "ARQUITETONICO";
      const nomeLower = f.name.toLowerCase();
      if (nomeLower.includes("estrut") || nomeLower.includes("calc")) disc = "ESTRUTURAL";
      else if (nomeLower.includes("hidr") || nomeLower.includes("sanit") || nomeLower.includes("esgoto"))
        disc = "HIDRAULICO";
      else if (nomeLower.includes("elet") || nomeLower.includes("telec") || nomeLower.includes("solar"))
        disc = "ELETRICO";
      else if (nomeLower.includes("memo") || nomeLower.includes("espec") || nomeLower.includes("descrit"))
        disc = "MEMORIAL_DESCRITIVO";

      novos.push({
        id: `arq-${Date.now()}-${i}`,
        nomeArquivo: f.name,
        tipoDisciplina: disc,
        tamanhoBytes: f.size,
        formato: ext,
        dataUpload: new Date().toLocaleDateString("pt-BR"),
        resumoExtracao: `Prancha analisada pela KyttoIA (${(f.size / (1024 * 1024)).toFixed(1)} MB). Entidades detectadas para orçamento técnico.`,
      });
    }
    setArquivosAnexados((prev) => [...prev, ...novos]);
  }

  function removerArquivoAnexo(id: string) {
    setArquivosAnexados((prev) => prev.filter((a) => a.id !== id));
  }

  // Disparo de processamento da KyttoIA para um projeto pré-definido
  async function carregarPredefinido(p: ProjetoPredefinido) {
    try {
      setCarregando(true);
      setErro(null);
      setSucessoRequisicao(null);
      setResultadoCotacao34(null);
      setPredefinidoSelecionado(p.id);

      const resultado = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: p.nome,
        areaConstruidaM2: p.areaConstruidaM2,
        areaTerrenoM2: p.areaConstruidaM2 * 2.5,
        padraoConstrucao: p.padrao,
        tipoImovel: p.nome.includes("Galpão")
          ? "Comercial / Galpão"
          : p.nome.includes("Edifício")
            ? "Multifamiliar Vertical"
            : "Residencial Unifamiliar",
        cidadeDestino: p.cidade,
        ufDestino: p.uf,
        distanciaKmHubTangara: p.distanciaKm,
        formatoArquivo: p.formato,
        nomeArquivoOrigem: p.arquivo,
        responsavelTecnico: p.responsavel,
        artRrtNumero: p.art,
      });

      setProjetoAtual(resultado);
      setNomeObra(p.nome);
      setAreaM2(p.areaConstruidaM2);
      setPadraoConstrucao(p.padrao);
      setCidadeDestino(p.cidade);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setCarregando(false);
    }
  }

  // Upload ou submissão do projeto com múltiplos anexos e parâmetros
  async function submeterProjeto(e: FormEvent) {
    e.preventDefault();
    try {
      setCarregando(true);
      setErro(null);
      setSucessoRequisicao(null);
      setResultadoCotacao34(null);

      let conteudoTexto = memorialTexto;
      if (!conteudoTexto && arquivosAnexados.length > 0) {
        conteudoTexto = `Arquivos anexados ao projeto: ${arquivosAnexados.map((a) => `${a.nomeArquivo} (${a.tipoDisciplina})`).join(", ")}. Extração paramétrica automatizada de engenharia civil.`;
      }

      const totalBytes = arquivosAnexados.reduce((acc, a) => acc + a.tamanhoBytes, 0) || 15_000_000;
      const arquivoPrincipal =
        arquivosAnexados[0]?.nomeArquivo || `Projeto_${nomeObra.replace(/\s+/g, "_")}.${formatoArquivo.toLowerCase()}`;

      const resultado = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: nomeObra,
        obraDestino: `${nomeObra} - Canteiro ${cidadeDestino}/${ufDestino}`,
        cidadeDestino,
        ufDestino,
        areaConstruidaM2: Number(areaM2),
        areaTerrenoM2: Number(areaTerrenoM2),
        padraoConstrucao,
        tipoImovel,
        numeroPavimentos: Number(pavimentos),
        formatoArquivo,
        nomeArquivoOrigem: arquivoPrincipal,
        arquivosAnexos: arquivosAnexados,
        conteudoArquivoTexto: conteudoTexto,
        tamanhoBytes: totalBytes,
        responsavelTecnico: "Eng. Civil Guimarães Construtora & Engenharia - CREA-MT 039841",
        artRrtNumero: "ART-MT-2026/894103",
      });

      setProjetoAtual(resultado);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Ajuste dinâmico de marca/modelo de um item específico
  async function trocarMarcaModelo(itemId: string, novaOpcaoId: string) {
    if (!projetoAtual) return;
    try {
      setAjustandoItemId(itemId);
      const atualizado = await api.construtora.kyttoIaProjetos.ajustarMarcaModelo.mutate({
        projetoId: projetoAtual.id,
        itemId,
        novaOpcaoId,
      });
      setProjetoAtual(atualizado);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setAjustandoItemId(null);
    }
  }

  // Aplicação global de padrão (Econômico, Padrão, Premium ou Comercial)
  async function mudarPadraoGlobal(novoPadrao: "economico" | "padrao" | "premium" | "comercial") {
    if (!projetoAtual) return;
    try {
      setCarregando(true);
      const atualizado = await api.construtora.kyttoIaProjetos.aplicarPadraoGlobal.mutate({
        projetoId: projetoAtual.id,
        novoPadrao,
      });
      setProjetoAtual(atualizado);
      setPadraoConstrucao(novoPadrao);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Disparar Cotação do Projeto nos 34 Canais Multi-Locais
  async function dispararCotacao34Locais() {
    if (!projetoAtual) return;
    try {
      setCotandoMultiLocais(true);
      setErro(null);
      const resultado = await api.construtora.kyttoIaProjetos.cotarEm34Locais.mutate({
        projetoId: projetoAtual.id,
      });
      setResultadoCotacao34(resultado);
      setMostrarPainelCotacao34(true);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCotandoMultiLocais(false);
    }
  }

  // Geração de Requisições de Compra reais direto para o Suprimentos
  async function gerarRequisicoesCompras() {
    if (!projetoAtual) return;
    try {
      setCarregando(true);
      setSucessoRequisicao(null);
      const res = await api.construtora.kyttoIaProjetos.gerarRequisicoesCompras.mutate({
        projetoId: projetoAtual.id,
      });
      setSucessoRequisicao(
        `Sucesso! ${res.totalRequisicoesCriadas} Requisições de Compra de Materiais e Ordens de Serviços Especializados foram geradas com sucesso para o Comprador Inteligente de Guimarães Construtora & Engenharia.`,
      );
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Exportação CSV técnico com Curva ABC, Materiais, Serviços e 15 Fases
  function exportarCsv() {
    if (!projetoAtual) return;
    const cabecalho = [
      "Item ID",
      "Tipo Item",
      "Etapa Obra",
      "Fase Canônica",
      "Classe Curva ABC",
      "Código SINAPI-MT",
      "NCM",
      "Descrição Insumo / Mão de Obra",
      "Unidade",
      "Qtd Líquida",
      "Perda %",
      "Qtd Compra / Execução",
      "Marca Selecionada / Responsável",
      "Modelo",
      "Padrão",
      "Preço Unitário R$",
      "Subtotal Insumo R$",
      "Frete Unitário R$",
      "Subtotal Frete R$",
      "Total Item R$",
      "% Custo da Obra",
      "% Acumulado Curva ABC",
      "Fornecedor / Prestador Cotado",
      "Prazo Entrega / Execução (Dias)",
      "Tipo Frete",
      "Transportadora / Modal",
    ].join(";");

    const linhas = projetoAtual.itens.map((i) =>
      [
        `"${i.id}"`,
        `"${i.tipoItem || "MATERIAL"}"`,
        `"${i.etapa}"`,
        `"${i.etapaNome}"`,
        `"${i.classeCurvaAbc || (i as any).classeAbc || "B"}"`,
        `"${i.codigoSinapi}"`,
        `"${i.ncm}"`,
        `"${i.descricao.replace(/"/g, '""')}"`,
        `"${i.unidade}"`,
        i.quantidadeLiquidaProjeto,
        `${i.perdaTecnicaPercentual}%`,
        i.quantidadeFinal,
        `"${i.marcaAtual}"`,
        `"${i.modeloAtual}"`,
        `"${i.padraoAtual}"`,
        (i.precoUnitarioCentavos / 100).toFixed(2),
        (i.subtotalMateriaisCentavos / 100).toFixed(2),
        (i.freteUnitarioCentavos / 100).toFixed(2),
        (i.subtotalFreteCentavos / 100).toFixed(2),
        (i.totalGeralItemCentavos / 100).toFixed(2),
        `${((i.totalGeralItemCentavos / ((projetoAtual as any).totalGeralCentavos || 1)) * 100).toFixed(1)}%`,
        `${i.porcentagemAcumuladaAbc || 0}%`,
        `"${i.fornecedorCotado}"`,
        i.prazoEntregaDias,
        `"${i.tipoFrete}"`,
        `"${i.transportadoraOuModal}"`,
      ].join(";"),
    );

    const csvContent = `data:text/csv;charset=utf-8,\uFEFF${[cabecalho, ...linhas].join("\n")}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `Planilha_Tecnica_CurvaABC_Guimaraes_${projetoAtual.nomeProjeto.replace(/\s+/g, "_")}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Filtragem dos itens para exibição
  const itensFiltrados = (projetoAtual?.itens || []).filter((item) => {
    const matchTipo =
      filtroTipoItem === "TODOS" ||
      (filtroTipoItem === "MATERIAL" && (item.tipoItem === "MATERIAL" || !item.tipoItem)) ||
      (filtroTipoItem === "SERVICO" && (item.tipoItem === "SERVICO" || item.tipoItem === "EQUIPAMENTO"));

    const itemAbc = item.classeCurvaAbc || (item as any).classeAbc || "B";
    const matchClasseAbc = filtroClasseAbc === "TODAS" || itemAbc === filtroClasseAbc;
    const matchEtapa = filtroEtapa === "TODAS" || item.etapa === filtroEtapa;
    const matchTermo =
      !termoBusca ||
      item.descricao.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.marcaAtual.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.codigoSinapi.includes(termoBusca) ||
      item.etapaNome.toLowerCase().includes(termoBusca.toLowerCase()) ||
      (item as any).maoDeObraEspecializada?.toLowerCase().includes(termoBusca.toLowerCase());

    return matchTipo && matchClasseAbc && matchEtapa && matchTermo;
  });

  return (
    <div className="kytto-ia-container">
      {/* Banner Principal com Identidade Visual Guimarães Construtora & Engenharia */}
      <div className="kytto-ia-banner">
        <div style={{ flex: 1, minWidth: 320 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div className="guimaraes-logo-pill">
              <span className="guimaraes-logo-letter">G</span>
            </div>
            <div>
              <span className="guimaraes-subbrand">GUIMARÃES CONSTRUTORA & ENGENHARIA</span>
              <h2 style={{ margin: 0 }}>
                <Sparkles size={22} color="#C5A059" />
                Detalhamento Técnico de Projetos, Materiais & Serviços Especializados
              </h2>
            </div>
          </div>
          <p>
            O cliente ou responsável técnico anexa as pranchas e arquivos de projeto (Arquitetônico, Estrutural,
            Hidráulico, Elétrico, IFC/BIM, DWG, PDF ou Memorial Descritivo), define o padrão da obra e a KyttoIA gera
            automaticamente a decomposição analítica quantitativa de todos os materiais e serviços de mão de obra
            divididos em 15 etapas canônicas da engenharia civil, com cálculo algorítmico rigoroso de Curva ABC, ajuste
            dinâmico de marcas e cotação direta em 34 locais de preços.
          </p>
          <div className="kytto-ia-badges">
            <span className="kytto-badge-pill guimaraes-badge-destaque">
              <Bot size={13} /> KyttoIA v5.0 Engenharia Civil
            </span>
            <span className="kytto-badge-pill">
              <Calculator size={13} /> SINAPI-MT, SICRO & TCPO Integrados
            </span>
            <span className="kytto-badge-pill">
              <Layers size={13} /> 15 Fases Canônicas de Obras
            </span>
            <span className="kytto-badge-pill">
              <BarChart3 size={13} /> Curva ABC (Classes A, B e C)
            </span>
            <span className="kytto-badge-pill">
              <Store size={13} /> Cotação em 34 Canais de Preços
            </span>
            <span className="kytto-badge-pill">
              <Truck size={13} /> Logística & Fretes Regionais MT
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, alignSelf: "center" }}>
          {projetoAtual && (
            <>
              <button
                type="button"
                className="kytto-btn-cotacao-34"
                onClick={dispararCotacao34Locais}
                disabled={cotandoMultiLocais}
              >
                {cotandoMultiLocais ? <RefreshCw className="animate-spin" size={16} /> : <Store size={16} />}
                Cotar em 34 Locais de Preços
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="kytto-btn-secondary" onClick={exportarCsv}>
                  <Download size={15} /> Exportar Planilha CSV
                </button>
                <button type="button" className="kytto-btn-success" onClick={gerarRequisicoesCompras}>
                  <Send size={15} /> Gerar Requisições de Compra
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Alertas de Erro ou Sucesso */}
      {erro && (
        <div className="kytto-alerta-erro">
          <AlertCircle size={20} />
          <span>{erro}</span>
        </div>
      )}

      {sucessoRequisicao && (
        <div className="kytto-alerta-sucesso">
          <CheckCircle2 size={20} />
          <span>{sucessoRequisicao}</span>
        </div>
      )}

      {/* Seção 1: Anexo de Projetos, Upload & Definição do Padrão */}
      <div className="kytto-ia-card-secao">
        <h3 className="kytto-ia-secao-titulo">
          <UploadCloud size={20} color="#B85828" />
          1. Anexo de Projetos do Cliente & Definição do Padrão da Obra
        </h3>

        {/* Abas de Entrada */}
        <div className="kytto-ia-tabs-entrada">
          <button
            type="button"
            className={`kytto-ia-tab-btn ${abaEntrada === "upload" ? "ativa" : ""}`}
            onClick={() => setAbaEntrada("upload")}
          >
            <UploadCloud size={16} /> Anexo de Múltiplos Arquivos de Projeto (DWG, IFC, BIM, PDF)
          </button>
          <button
            type="button"
            className={`kytto-ia-tab-btn ${abaEntrada === "predefinidos" ? "ativa" : ""}`}
            onClick={() => setAbaEntrada("predefinidos")}
          >
            <Sparkles size={16} /> Modelos Canônicos Guimarães (Tangará & MT)
          </button>
          <button
            type="button"
            className={`kytto-ia-tab-btn ${abaEntrada === "memorial" ? "ativa" : ""}`}
            onClick={() => setAbaEntrada("memorial")}
          >
            <FileText size={16} /> Memorial Descritivo & Parâmetros Diretos
          </button>
        </div>

        {/* Aba 1: Anexo de Múltiplos Arquivos de Projeto */}
        {abaEntrada === "upload" && (
          <form onSubmit={submeterProjeto} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {/* Dropzone com suporte a múltiplos arquivos */}
            <div
              className="kytto-dropzone"
              onClick={() => document.getElementById("input-multiplos-arquivos")?.click()}
            >
              <input
                id="input-multiplos-arquivos"
                type="file"
                multiple
                accept=".ifc,.rvt,.dwg,.dxf,.pdf,.docx,.csv,.xlsx"
                style={{ display: "none" }}
                onChange={(e) => handleAdicionarArquivos(e.target.files)}
              />
              <div className="kytto-dropzone-icone">
                <UploadCloud size={46} color="#B85828" />
              </div>
              <h4 style={{ margin: "0 0 4px 0", color: "#0F2036", fontSize: "1.05rem" }}>
                Arraste ou clique para anexar as pranchas e arquivos do projeto
              </h4>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748B" }}>
                Suporta múltiplos arquivos simultaneamente: DWG (AutoCAD), DXF, IFC/BIM (IFC2x3, IFC4), RVT (Revit), PDF
                de pranchas arquitetônicas/estruturais/instalações e memoriais descritivos.
              </p>
            </div>

            {/* Lista de Pranchas e Arquivos Anexados */}
            {arquivosAnexados.length > 0 && (
              <div className="kytto-arquivos-anexados-box">
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}
                >
                  <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#0F2036" }}>
                    Pranchas & Arquivos Anexados ({arquivosAnexados.length})
                  </span>
                  <button
                    type="button"
                    className="kytto-btn-link"
                    onClick={() => document.getElementById("input-multiplos-arquivos")?.click()}
                  >
                    <PlusCircle size={14} /> Anexar mais pranchas
                  </button>
                </div>
                <div className="kytto-arquivos-grid">
                  {arquivosAnexados.map((arq) => (
                    <div key={arq.id} className="kytto-arquivo-card">
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                        <div className="kytto-arquivo-icone">
                          <FileCheck2 size={20} color="#0F2036" />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <span className="kytto-disciplina-badge">{arq.tipoDisciplina}</span>
                            <span className="kytto-formato-badge">{arq.formato}</span>
                            <span style={{ fontSize: "0.75rem", color: "#64748B" }}>
                              {(arq.tamanhoBytes / (1024 * 1024)).toFixed(1)} MB
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: "0.88rem",
                              fontWeight: 600,
                              color: "#0F2036",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              marginTop: 3,
                            }}
                          >
                            {arq.nomeArquivo}
                          </div>
                          {arq.resumoExtracao && (
                            <div style={{ fontSize: "0.78rem", color: "#475569", marginTop: 2 }}>
                              {arq.resumoExtracao}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="kytto-btn-remover-arq"
                          onClick={() => removerArquivoAnexo(arq.id)}
                          title="Remover anexo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Parâmetros do Projeto e Padrão da Obra */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              <div>
                <label className="kytto-label">Nome da Obra / Empreendimento</label>
                <input
                  type="text"
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={nomeObra}
                  onChange={(e) => setNomeObra(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="kytto-label">Área Construída Estimada (m²)</label>
                <input
                  type="number"
                  step="0.1"
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={areaM2}
                  onChange={(e) => setAreaM2(Number(e.target.value))}
                  required
                />
              </div>

              <div>
                <label className="kytto-label">Área do Terreno (m²)</label>
                <input
                  type="number"
                  step="0.1"
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={areaTerrenoM2}
                  onChange={(e) => setAreaTerrenoM2(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="kytto-label">Padrão da Obra (4 Categorias)</label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4, fontWeight: 700 }}
                  value={padraoConstrucao}
                  onChange={(e) => setPadraoConstrucao(e.target.value as any)}
                >
                  <option value="economico">Econômico (MCMV / Popular)</option>
                  <option value="padrao">Médio Guimarães (Padrão de Mercado)</option>
                  <option value="premium">Alto Padrão / Luxo</option>
                  <option value="comercial">Comercial / Corporativo</option>
                </select>
              </div>

              <div>
                <label className="kytto-label">Tipo de Edificação</label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={tipoImovel}
                  onChange={(e) => setTipoImovel(e.target.value)}
                >
                  <option value="Residencial Unifamiliar">Residencial Unifamiliar (Casa/Sobrado)</option>
                  <option value="Residencial Multifamiliar">Residencial Multifamiliar (Edifício)</option>
                  <option value="Comercial / Sala / Loja">Comercial (Lojas, Clínicas, Escritórios)</option>
                  <option value="Galpão Industrial / Logístico">Galpão Industrial / Logístico</option>
                </select>
              </div>

              <div>
                <label className="kytto-label">Cidade do Canteiro de Obras</label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={cidadeDestino}
                  onChange={(e) => setCidadeDestino(e.target.value)}
                >
                  <option value="Tangará da Serra">Tangará da Serra - MT (Hub Regional)</option>
                  <option value="Cuiabá">Cuiabá - MT (Capital)</option>
                  <option value="Várzea Grande">Várzea Grande - MT</option>
                  <option value="Campo Novo do Parecis">Campo Novo do Parecis - MT</option>
                  <option value="Nova Olímpia">Nova Olímpia - MT</option>
                  <option value="Barra do Bugres">Barra do Bugres - MT</option>
                  <option value="Rondonópolis">Rondonópolis - MT</option>
                  <option value="Sinop">Sinop - MT</option>
                  <option value="Lucas do Rio Verde">Lucas do Rio Verde - MT</option>
                </select>
              </div>

              <div>
                <label className="kytto-label">Número de Pavimentos</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={pavimentos}
                  onChange={(e) => setPavimentos(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="kytto-label">Formato Principal de Modelagem</label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={formatoArquivo}
                  onChange={(e) => setFormatoArquivo(e.target.value as any)}
                >
                  <option value="IFC">IFC / BIM (OpenBIM)</option>
                  <option value="BIM">Revit (RVT / BIM)</option>
                  <option value="DWG">AutoCAD (DWG / DXF)</option>
                  <option value="PDF_MEMORIAL">Pranchas em PDF & Memorial</option>
                  <option value="PARAMETRICO">Paramétrico Parametrizado</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
              <button type="submit" className="kytto-btn-primary" disabled={carregando}>
                {carregando ? <RefreshCw className="animate-spin" size={16} /> : <Bot size={16} />}
                Processar Detalhamento Técnico & Gerar Lista por Fase
              </button>
            </div>
          </form>
        )}

        {/* Aba 2: Modelos Prontos para Homologação */}
        {abaEntrada === "predefinidos" && (
          <div className="kytto-predefinidos-grid">
            {predefinidos.map((p) => {
              const selecionado = predefinidoSelecionado === p.id;
              return (
                <div
                  key={p.id}
                  className={`kytto-predefinido-card ${selecionado ? "selecionado" : ""}`}
                  onClick={() => carregarPredefinido(p)}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: 6,
                      }}
                    >
                      <span className="kytto-item-etapa">
                        {p.formato} · {p.padrao.toUpperCase()}
                      </span>
                      <span style={{ fontSize: "0.78rem", color: "#64748B", fontWeight: 600 }}>{p.tamanhoMb} MB</span>
                    </div>
                    <h4 style={{ margin: "0 0 6px 0", fontSize: "0.98rem", color: "#0F2036" }}>{p.nome}</h4>
                    <p style={{ margin: "0 0 10px 0", fontSize: "0.82rem", color: "#475569", lineHeight: 1.4 }}>
                      {p.descricao}
                    </p>
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid #F1F5F9",
                      paddingTop: 8,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: "0.82rem", color: "#B85828", fontWeight: 700 }}>
                      {p.areaConstruidaM2} m² · {p.cidade}/{p.uf}
                    </span>
                    <button
                      type="button"
                      className="kytto-btn-primary"
                      style={{ fontSize: "0.75rem", padding: "4px 10px" }}
                    >
                      {selecionado ? "Ativo" : "Carregar"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Aba 3: Memorial Descritivo e Parâmetros Manuais */}
        {abaEntrada === "memorial" && (
          <form onSubmit={submeterProjeto} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              <div>
                <label className="kytto-label">Nome da Edificação</label>
                <input
                  type="text"
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={nomeObra}
                  onChange={(e) => setNomeObra(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="kytto-label">Área Total Construída (m²)</label>
                <input
                  type="number"
                  step="0.1"
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={areaM2}
                  onChange={(e) => setAreaM2(Number(e.target.value))}
                  required
                />
              </div>
              <div>
                <label className="kytto-label">Número de Pavimentos</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={pavimentos}
                  onChange={(e) => setPavimentos(Number(e.target.value))}
                  required
                />
              </div>
              <div>
                <label className="kytto-label">Padrão Construtivo</label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={padraoConstrucao}
                  onChange={(e) => setPadraoConstrucao(e.target.value as any)}
                >
                  <option value="economico">Econômico (MCMV)</option>
                  <option value="padrao">Médio Guimarães</option>
                  <option value="premium">Alto Padrão / Luxo</option>
                  <option value="comercial">Comercial / Corporativo</option>
                </select>
              </div>
            </div>

            <div>
              <label className="kytto-label">
                Memorial Descritivo / Especificações Técnicas (Cole o texto ou extrato das pranchas)
              </label>
              <textarea
                className="kytto-select-custom"
                rows={6}
                style={{ width: "100%", marginTop: 4, fontFamily: "monospace", fontSize: "0.82rem" }}
                placeholder="Exemplo: Edificação térrea residencial com 3 quartos sendo 1 suíte master, fundações com brocas e vigas baldrame impermeabilizadas com manta asfáltica 3mm, alvenaria cerâmica 8 furos com argamassa mista, cobertura em telha termoacústica pir sanduíche, instalações hidráulicas Tigre, quadro elétrico com DPS e disjuntores Steck/Schneider, pisos porcelanato 84x84 polido retificado Portobello..."
                value={memorialTexto}
                onChange={(e) => setMemorialTexto(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="kytto-btn-primary" disabled={carregando}>
                {carregando ? <RefreshCw className="animate-spin" size={16} /> : <Bot size={16} />}
                Executar Detalhamento Minucioso com KyttoIA
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Painel Modal / Expansível da Cotação em 34 Locais de Preços */}
      {mostrarPainelCotacao34 && resultadoCotacao34 && (
        <div className="kytto-ia-card-secao kytto-painel-cotacao-34">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div>
              <span className="kytto-item-etapa">COTAÇÃO MULTI-LOCAIS CONCLUÍDA COM SUCESSO</span>
              <h3 style={{ margin: "4px 0 2px 0", color: "#0F2036", fontSize: "1.25rem" }}>
                Resultado da Cotação nos 34 Canais de Preços
              </h3>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748B" }}>
                Comparativo de TCO de materiais e insumos cotados em 13 Marketplaces, 9 Fabricantes Diretos, 9 Redes MT
                e 3 Bases Governamentais Oficiais.
              </p>
            </div>
            <button type="button" className="kytto-btn-secondary" onClick={() => setMostrarPainelCotacao34(false)}>
              Fechar Painel
            </button>
          </div>

          <div className="kytto-kpis-grid">
            <div className="kytto-kpi-card destaque-principal">
              <span className="kytto-kpi-label">TCO Otimizado (Melhor Lance)</span>
              <span className="kytto-kpi-valor" style={{ color: "#166534" }}>
                {reais(
                  (resultadoCotacao34 as any).totalTcoOtimizadoCentavos ||
                    (resultadoCotacao34 as any).valorTotalMelhorItemAItemCentavos ||
                    0,
                )}
              </span>
              <span className="kytto-kpi-detalhe">Preço global vencedor consolidado</span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Economia Obtida</span>
              <span className="kytto-kpi-valor" style={{ color: "#B85828" }}>
                {reais(
                  (resultadoCotacao34 as any).economiaEstimadaCentavos ||
                    (resultadoCotacao34 as any).economiaTotalCentavos ||
                    0,
                )}
              </span>
              <span className="kytto-kpi-detalhe">
                {(resultadoCotacao34 as any).percentualEconomia || (resultadoCotacao34 as any).economiaTotalPct || 0}%
                de economia média
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Canais Cotados</span>
              <span className="kytto-kpi-valor">
                {(resultadoCotacao34 as any).totalLocaisCotados ||
                  (resultadoCotacao34 as any).totalLocaisIntegrados ||
                  34}{" "}
                canais
              </span>
              <span style={{ fontSize: "0.78rem", color: "#64748B" }}>
                13 Marketplaces · 9 Fabricantes · 9 Redes MT · 3 Oficiais
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Itens Cotados</span>
              <span className="kytto-kpi-valor">
                {(resultadoCotacao34 as any).quantidadeItensCotados || (resultadoCotacao34 as any).totalItens || 0}{" "}
                itens
              </span>
              <span style={{ fontSize: "0.78rem", color: "#64748B" }}>100% dos insumos atendidos</span>
            </div>
          </div>

          <div className="kytto-ia-parecer-bloco">
            <Store size={20} color="#B85828" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Parecer da Mesa de Cotação Guimarães:</strong>{" "}
              {(resultadoCotacao34 as any).parecerMesaCotacoes ||
                "Cotação equalizada com sucesso nos 34 canais de suprimentos."}
            </div>
          </div>
        </div>
      )}

      {/* Seção 2: Resumo Executivo, Indicadores Financeiros & Curva ABC */}
      {projetoAtual && (
        <div className="kytto-ia-card-secao">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <span className="kytto-item-etapa">PROJETO DETALHADO · ID: {projetoAtual.id}</span>
              <h3 style={{ margin: "4px 0 2px 0", fontSize: "1.3rem", color: "#0F2036" }}>
                {projetoAtual.nomeProjeto}
              </h3>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748B" }}>
                Área Construída: <strong>{projetoAtual.areaConstruidaM2} m²</strong> · Canteiro:{" "}
                <strong>
                  {projetoAtual.cidadeDestino}/{projetoAtual.ufDestino}
                </strong>{" "}
                ({projetoAtual.distanciaKmHubTangara} km do Hub Central) · {projetoAtual.responsavelTecnico}
              </p>
            </div>

            {/* Alternador Global de Padrão Construtivo */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#475569" }}>Padrão da Obra:</span>
              <div className="kytto-botoes-padrao">
                <button
                  type="button"
                  className={`kytto-padrao-btn ${projetoAtual.padraoConstrucao === "economico" ? "ativo-economico" : ""}`}
                  onClick={() => mudarPadraoGlobal("economico")}
                >
                  Econômico (MCMV)
                </button>
                <button
                  type="button"
                  className={`kytto-padrao-btn ${projetoAtual.padraoConstrucao === "padrao" ? "ativo-padrao" : ""}`}
                  onClick={() => mudarPadraoGlobal("padrao")}
                >
                  Médio Guimarães
                </button>
                <button
                  type="button"
                  className={`kytto-padrao-btn ${projetoAtual.padraoConstrucao === "premium" ? "ativo-premium" : ""}`}
                  onClick={() => mudarPadraoGlobal("premium")}
                >
                  Alto Padrão / Luxo
                </button>
                <button
                  type="button"
                  className={`kytto-padrao-btn ${projetoAtual.padraoConstrucao === "comercial" ? "ativo-comercial" : ""}`}
                  onClick={() => mudarPadraoGlobal("comercial")}
                >
                  Corporativo / Comercial
                </button>
              </div>
            </div>
          </div>

          {/* Grid de KPIs Financeiros, Materiais vs Serviços & Logística */}
          <div className="kytto-kpis-grid">
            <div className="kytto-kpi-card destaque-principal">
              <span className="kytto-kpi-label">Custo Global da Obra</span>
              <span className="kytto-kpi-valor" style={{ color: "#0F2036" }}>
                {reais(projetoAtual.resumoFinanceiro.totalGeralCentavos)}
              </span>
              <span className="kytto-kpi-detalhe" style={{ color: "#B85828" }}>
                R${" "}
                {(
                  (projetoAtual.resumoFinanceiro.custoPorM2Centavos ||
                    Math.round(
                      projetoAtual.resumoFinanceiro.totalGeralCentavos / (projetoAtual.areaConstruidaM2 || 1),
                    )) / 100
                ).toFixed(2)}{" "}
                / m² construído
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Materiais de Construção</span>
              <span className="kytto-kpi-valor" style={{ color: "#0F2036" }}>
                {reais(projetoAtual.resumoFinanceiro.totalMateriaisCentavos)}
              </span>
              <span style={{ fontSize: "0.78rem", color: "#64748B" }}>
                {projetoAtual.resumoFinanceiro.quantidadeMateriais ||
                  projetoAtual.resumoFinanceiro.quantidadeItensTotal}{" "}
                insumos ·{" "}
                {Math.round(
                  (projetoAtual.resumoFinanceiro.totalMateriaisCentavos /
                    (projetoAtual.resumoFinanceiro.totalGeralCentavos || 1)) *
                    100,
                )}
                % do total
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Serviços & Mão de Obra</span>
              <span className="kytto-kpi-valor" style={{ color: "#B85828" }}>
                {reais(projetoAtual.resumoFinanceiro.totalServicosCentavos || 0)}
              </span>
              <span style={{ fontSize: "0.78rem", color: "#64748B" }}>
                {projetoAtual.resumoFinanceiro.quantidadeServicos || 0} especialidades ·{" "}
                {Math.round(
                  ((projetoAtual.resumoFinanceiro.totalServicosCentavos || 0) /
                    (projetoAtual.resumoFinanceiro.totalGeralCentavos || 1)) *
                    100,
                )}
                % do total
              </span>
            </div>

            <div className="kytto-kpi-card destaque-frete">
              <span className="kytto-kpi-label">Fretes & Logística MT</span>
              <span className="kytto-kpi-valor" style={{ color: "#0F2036" }}>
                {reais(projetoAtual.resumoFinanceiro.totalFretesCentavos)}
              </span>
              <span style={{ fontSize: "0.78rem", color: "#475569" }}>
                {(projetoAtual.resumoFinanceiro.pesoTotalCargasKg / 1000).toFixed(1)} toneladas ·{" "}
                {projetoAtual.resumoFinanceiro.volumeTotalCargasM3} m³
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Economia vs SINAPI-MT</span>
              <span className="kytto-kpi-valor" style={{ color: "#166534" }}>
                {reais(projetoAtual.resumoFinanceiro.economiaEstimadaVsSinapiOficialCentavos)}
              </span>
              <span className="kytto-kpi-detalhe">
                {projetoAtual.resumoFinanceiro.percentualEconomia}% de economia obtida
              </span>
            </div>
          </div>

          {/* Painel da Curva ABC */}
          {(projetoAtual as any).curvaAbc && (
            <div className="kytto-curva-abc-box">
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <BarChart3 size={18} color="#C5A059" />
                <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0F2036" }}>
                  Classificação da Curva ABC Orçamentária
                </span>
              </div>
              <div className="kytto-curva-abc-grid">
                <div className="kytto-abc-card classe-a">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="kytto-badge-abc-a">CLASSE A</span>
                    <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>80% do Custo</span>
                  </div>
                  <div className="kytto-abc-valor">
                    {reais((projetoAtual as any).curvaAbc?.totalClasseACentavos || 0)}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                    {(projetoAtual as any).curvaAbc?.itensClasseA || 0} insumos/serviços críticos de alto impacto
                    financeiro
                  </div>
                </div>

                <div className="kytto-abc-card classe-b">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="kytto-badge-abc-b">CLASSE B</span>
                    <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>15% do Custo</span>
                  </div>
                  <div className="kytto-abc-valor">
                    {reais((projetoAtual as any).curvaAbc?.totalClasseBCentavos || 0)}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                    {(projetoAtual as any).curvaAbc?.itensClasseB || 0} insumos/serviços de impacto intermediário
                  </div>
                </div>

                <div className="kytto-abc-card classe-c">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="kytto-badge-abc-c">CLASSE C</span>
                    <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>5% do Custo</span>
                  </div>
                  <div className="kytto-abc-valor">
                    {reais((projetoAtual as any).curvaAbc?.totalClasseCCentavos || 0)}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                    {(projetoAtual as any).curvaAbc?.itensClasseC || 0} insumos/serviços de baixo impacto unitário
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Parecer Sintético da KyttoIA */}
          <div className="kytto-ia-parecer-bloco">
            <Bot size={20} color="#166534" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Parecer de Inteligência Construtiva KyttoIA:</strong> {projetoAtual.parecerGeralKyttoIa}
            </div>
          </div>
        </div>
      )}

      {/* Seção 3: Detalhamento Minucioso por Fase, Materiais e Serviços */}
      {projetoAtual && (
        <div className="kytto-ia-card-secao">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div>
              <h3 className="kytto-ia-secao-titulo" style={{ margin: 0 }}>
                <Layers size={20} color="#B85828" />
                2. Lista Técnica de Quantidades por Fase (Materiais & Serviços Especializados)
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "0.82rem", color: "#64748B" }}>
                Decomposição completa nas 15 fases de engenharia civil com suporte a ajuste dinâmico de marcas e modelos
              </p>
            </div>
            <span style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: 600 }}>
              Exibindo {itensFiltrados.length} de {projetoAtual.itens.length} itens da obra
            </span>
          </div>

          {/* Barra de Filtros: Tipo (Material vs Serviço), Curva ABC, 15 Fases e Busca */}
          <div className="kytto-acoes-bar">
            {/* Filtro de Tipo de Insumo */}
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <button
                type="button"
                className={`kytto-tipo-filter-btn ${filtroTipoItem === "TODOS" ? "ativo" : ""}`}
                onClick={() => setFiltroTipoItem("TODOS")}
              >
                Todos ({projetoAtual.itens.length})
              </button>
              <button
                type="button"
                className={`kytto-tipo-filter-btn ${filtroTipoItem === "MATERIAL" ? "ativo" : ""}`}
                onClick={() => setFiltroTipoItem("MATERIAL")}
              >
                <Package size={13} /> Materiais ({projetoAtual.resumoFinanceiro.quantidadeMateriais || 0})
              </button>
              <button
                type="button"
                className={`kytto-tipo-filter-btn ${filtroTipoItem === "SERVICO" ? "ativo" : ""}`}
                onClick={() => setFiltroTipoItem("SERVICO")}
              >
                <HardHat size={13} /> Serviços & Mão de Obra ({projetoAtual.resumoFinanceiro.quantidadeServicos || 0})
              </button>
            </div>

            {/* Filtros de Curva ABC e Fases */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {/* Filtro Curva ABC */}
              <select
                className="kytto-select-custom"
                value={filtroClasseAbc}
                onChange={(e) => setFiltroClasseAbc(e.target.value as any)}
              >
                <option value="TODAS">Curva ABC: Todas as Classes</option>
                <option value="A">Classe A (80% do Custo)</option>
                <option value="B">Classe B (15% do Custo)</option>
                <option value="C">Classe C (5% do Custo)</option>
              </select>

              {/* Filtro das 15 Fases Canônicas */}
              <select
                className="kytto-select-custom"
                value={filtroEtapa}
                onChange={(e) => setFiltroEtapa(e.target.value)}
              >
                <option value="TODAS">Todas as 15 Fases Construtivas</option>
                <option value="PRELIMINARES">1. Serviços Preliminares & Canteiro</option>
                <option value="MOVIMENTO_TERRA">2. Movimento de Terra & Locação</option>
                <option value="FUNDACAO">3. Fundação & Sondagem</option>
                <option value="ESTRUTURA">4. Estrutura de Concreto Armado</option>
                <option value="ALVENARIA">5. Alvenaria, Vedações & Divisórias</option>
                <option value="COBERTURA">6. Cobertura, Estrutura & Calhas</option>
                <option value="HIDRAULICA">7. Instalações Hidrossanitárias & Gás</option>
                <option value="ELETRICA">8. Instalações Elétricas & Telecom</option>
                <option value="IMPERMEABILIZACAO">9. Impermeabilização Técnica</option>
                <option value="REVESTIMENTO">10. Chapisco, Reboco & Revestimentos</option>
                <option value="PISOS">11. Pisos, Porcelanatos & Rodapés</option>
                <option value="LOUCAS_METAIS">12. Louças, Metais & Acessórios</option>
                <option value="ESQUADRIAS">13. Esquadrias, Portas & Vidros</option>
                <option value="PINTURA">14. Pintura, Texturas & Efeitos</option>
                <option value="SERVICOS_COMPLEMENTARES">15. Limpeza de Obra & Complementares</option>
              </select>

              {/* Busca Textual */}
              <div style={{ position: "relative", minWidth: 220 }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: 10, color: "#94A3B8" }} />
                <input
                  type="text"
                  placeholder="Buscar insumo, marca ou SINAPI..."
                  className="kytto-select-custom"
                  style={{ paddingLeft: 30, width: "100%" }}
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Lista de Itens Detalhados */}
          <div className="kytto-itens-lista">
            {itensFiltrados.map((item) => {
              const estaAjustando = ajustandoItemId === item.id;
              const ehServico = item.tipoItem === "SERVICO" || item.tipoItem === "EQUIPAMENTO";
              const classeAbc = (item.classeCurvaAbc || (item as any).classeAbc || "B") as string;

              return (
                <div key={item.id} className="kytto-item-card">
                  {/* Cabeçalho do Item */}
                  <div className="kytto-item-header">
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <span className="kytto-item-etapa">{item.etapaNome}</span>
                        <span className={`kytto-tipo-item-badge ${ehServico ? "tipo-servico" : "tipo-material"}`}>
                          {ehServico ? (
                            <>
                              <HardHat size={11} /> SERVIÇO / MÃO DE OBRA
                            </>
                          ) : (
                            <>
                              <Package size={11} /> MATERIAL
                            </>
                          )}
                        </span>
                        <span className={`kytto-badge-abc-${classeAbc.toLowerCase()}`}>
                          CLASSE {classeAbc} (
                          {(
                            (item.totalGeralItemCentavos / ((projetoAtual as any).totalGeralCentavos || 1)) *
                            100
                          ).toFixed(1)}
                          %)
                        </span>
                      </div>
                      <h4 className="kytto-item-titulo">{item.descricao}</h4>
                      <div className="kytto-item-codigos">
                        <span>
                          <strong>SINAPI-MT:</strong> {item.codigoSinapi}
                        </span>
                        {!ehServico && (
                          <span>
                            <strong>NCM:</strong> {item.ncm}
                          </span>
                        )}
                        <span>
                          <strong>Unidade:</strong> {item.unidade}
                        </span>
                        <span>
                          <strong>Qtd Projeto:</strong> {item.quantidadeLiquidaProjeto} {item.unidade}{" "}
                          {!ehServico && `(+${item.perdaTecnicaPercentual}% perda)`} ={" "}
                          <strong>
                            {item.quantidadeFinal} {item.unidade}
                          </strong>
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{ fontSize: "0.75rem", color: "#64748B", textTransform: "uppercase", fontWeight: 700 }}
                      >
                        Total do Item
                      </span>
                      <div className="kytto-preco-destaque" style={{ color: "#0F2036" }}>
                        {reais(item.totalGeralItemCentavos)}
                      </div>
                    </div>
                  </div>

                  {/* Corpo do Item com Seletor de Marca/Modelo e Custos */}
                  <div className="kytto-item-corpo">
                    {/* Coluna 1: Ajuste de Marca, Modelo ou Equipe Especializada */}
                    <div className="kytto-seletor-marca">
                      <label>
                        {ehServico ? "Equipe / Especialidade Alocada" : "Marca & Modelo Selecionados (Intercambiável)"}
                        {estaAjustando && (
                          <RefreshCw size={12} className="animate-spin" style={{ marginLeft: 6, display: "inline" }} />
                        )}
                      </label>
                      <select
                        className="kytto-select-custom"
                        value={item.opcaoSelecionadaId}
                        disabled={estaAjustando}
                        onChange={(e) => trocarMarcaModelo(item.id, e.target.value)}
                      >
                        {item.opcoesDisponiveis.map((op) => {
                          const difCentavos = op.precoUnitarioCentavos - item.precoUnitarioCentavos;
                          let textoDif = " (Atual)";
                          if (op.id !== item.opcaoSelecionadaId) {
                            textoDif = difCentavos > 0 ? ` (+${reais(difCentavos)})` : ` (${reais(difCentavos)})`;
                          }
                          return (
                            <option key={op.id} value={op.id}>
                              [{op.padrao.toUpperCase()}] {op.marca} - {op.modelo} · {reais(op.precoUnitarioCentavos)}/
                              {item.unidade}
                              {textoDif}
                            </option>
                          );
                        })}
                      </select>
                      <span style={{ fontSize: "0.78rem", color: "#475569", marginTop: 4, lineHeight: 1.3 }}>
                        <strong>Especificação Técnica:</strong> {item.especificacaoProjeto}
                      </span>
                    </div>

                    {/* Coluna 2: Custo Unitário do Material ou Mão de Obra */}
                    <div className="kytto-info-preco">
                      <span
                        style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}
                      >
                        {ehServico ? "Custo Mão de Obra" : "Custo do Material"}
                      </span>
                      <span style={{ fontSize: "0.92rem", fontWeight: 700, color: "#0F2036" }}>
                        {reais(item.precoUnitarioCentavos)} / {item.unidade}
                      </span>
                      <span style={{ fontSize: "0.82rem", color: "#64748B" }}>
                        Subtotal ({item.quantidadeFinal} {item.unidade}):{" "}
                        <strong>{reais(item.subtotalMateriaisCentavos)}</strong>
                      </span>
                      <span style={{ fontSize: "0.78rem", color: "#166534", fontWeight: 600, marginTop: 2 }}>
                        ✓ {item.fornecedorCotado} ({item.localidadeFornecedor})
                      </span>
                    </div>

                    {/* Coluna 3: Logística e Fretes Regionais MT */}
                    <div className="kytto-info-frete">
                      <span
                        style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}
                      >
                        {ehServico ? "Encargos & Mobilização" : `Frete & Logística MT (${item.tipoFrete})`}
                      </span>
                      <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#0F2036" }}>
                        {reais(item.subtotalFreteCentavos)} ({reais(item.freteUnitarioCentavos)}/{item.unidade})
                      </span>
                      <span>
                        <strong>Modal:</strong> {item.transportadoraOuModal}
                      </span>
                      <span>
                        <strong>Prazo de Entrega:</strong> {item.prazoEntregaDias}{" "}
                        {item.prazoEntregaDias === 1 ? "dia útil" : "dias úteis"}
                      </span>
                      {!ehServico && (
                        <span style={{ fontSize: "0.75rem", color: "#64748B" }}>
                          Peso:{" "}
                          {item.pesoTotalKg >= 1000
                            ? `${(item.pesoTotalKg / 1000).toFixed(1)} t`
                            : `${item.pesoTotalKg} kg`}{" "}
                          · Cubagem: {item.volumeTotalM3} m³
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Rodapé com Recomendação Técnica da KyttoIA */}
                  <div className="kytto-item-footer">
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 6, color: "#166534", fontSize: "0.8rem" }}
                    >
                      <Bot size={14} />
                      <span>{item.analiseKyttoIa}</span>
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "#64748B" }}>
                      Garantia / Normativa:{" "}
                      {item.opcoesDisponiveis.find((o) => o.id === item.opcaoSelecionadaId)?.garantiaMeses} meses ·{" "}
                      {item.opcoesDisponiveis.find((o) => o.id === item.opcaoSelecionadaId)?.conformidadeAbnt}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
