import {
  AlertCircle,
  Bot,
  Calculator,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Store,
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

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaImportarProjetoDetalhamento() {
  // Estados de navegação e entrada
  const [abaEntrada, setAbaEntrada] = useState<"upload" | "predefinidos" | "memorial">("predefinidos");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucessoRequisicao, setSucessoRequisicao] = useState<string | null>(null);

  // Projetos predefinidos da KyttoIA para teste rápido
  const [predefinidos, setPredefinidos] = useState<ProjetoPredefinido[]>([]);
  const [predefinidoSelecionado, setPredefinidoSelecionado] = useState<string>("PROJ-TANGARA-CASA-MODERNA-135");

  // Projeto detalhado atual retornado pela KyttoIA
  const [projetoAtual, setProjetoAtual] = useState<DetalhesProjeto | null>(null);
  const [ajustandoItemId, setAjustandoItemId] = useState<string | null>(null);

  // Filtros de visualização
  const [filtroEtapa, setFiltroEtapa] = useState<string>("TODAS");
  const [termoBusca, setTermoBusca] = useState<string>("");

  // Formulário de upload manual ou parâmetros
  const [nomeObra, setNomeObra] = useState("Residencial Tarumã - Casa 12");
  const [cidadeDestino, setCidadeDestino] = useState("Tangará da Serra");
  const [ufDestino, _setUfDestino] = useState("MT");
  const [areaM2, setAreaM2] = useState<number>(135.0);
  const [padraoConstrucao, setPadraoConstrucao] = useState<"economico" | "padrao" | "premium">("padrao");
  const [pavimentos, setPavimentos] = useState<number>(1);
  const [formatoArquivo, _setFormatoArquivo] = useState<"IFC" | "BIM" | "PDF_MEMORIAL" | "DWG" | "CSV">("IFC");
  const [memorialTexto, setMemorialTexto] = useState("");
  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null);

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

  // Disparo de processamento da KyttoIA para um projeto pré-definido
  async function carregarPredefinido(p: ProjetoPredefinido) {
    try {
      setCarregando(true);
      setErro(null);
      setSucessoRequisicao(null);
      setPredefinidoSelecionado(p.id);

      const resultado = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: p.nome,
        areaConstruidaM2: p.areaConstruidaM2,
        padraoConstrucao: p.padrao,
        cidadeDestino: p.cidade,
        ufDestino: p.uf,
        distanciaKmHubTangara: p.distanciaKm,
        formatoArquivo: p.formato,
        nomeArquivoOrigem: p.arquivo,
        responsavelTecnico: p.responsavel,
        artRrtNumero: p.art,
      });

      setProjetoAtual(resultado);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setCarregando(false);
    }
  }

  // Upload ou submissão do projeto manual
  async function submeterProjeto(e: FormEvent) {
    e.preventDefault();
    try {
      setCarregando(true);
      setErro(null);
      setSucessoRequisicao(null);

      let conteudoTexto = memorialTexto;
      const nomeArq = arquivoSelecionado
        ? arquivoSelecionado.name
        : `Projeto_${nomeObra.replace(/\s+/g, "_")}.${formatoArquivo.toLowerCase()}`;
      const tamanho = arquivoSelecionado ? arquivoSelecionado.size : 12_500_000;

      if (arquivoSelecionado && !conteudoTexto) {
        conteudoTexto = `Arquivo ${arquivoSelecionado.name} carregado via interface web (${Math.round(arquivoSelecionado.size / 1024)} KB). Entidades IFC: IFCWALL, IFCSLAB, IFCBEAM, IFCCOLUMN.`;
      }

      const resultado = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: nomeObra,
        obraDestino: `${nomeObra} - Canteiro ${cidadeDestino}/${ufDestino}`,
        cidadeDestino,
        ufDestino,
        areaConstruidaM2: Number(areaM2),
        padraoConstrucao,
        numeroPavimentos: Number(pavimentos),
        formatoArquivo,
        nomeArquivoOrigem: nomeArq,
        conteudoArquivoTexto: conteudoTexto,
        tamanhoBytes: tamanho,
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

  // Aplicação global de padrão (Econômico, Padrão ou Premium)
  async function mudarPadraoGlobal(novoPadrao: "economico" | "padrao" | "premium") {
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
        `Sucesso! ${res.totalRequisicoesCriadas} Requisições de Compra reais foram geradas e enviadas para o Comprador Inteligente de Guimarães Construtora & Engenharia.`,
      );
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Exportação CSV dos materiais e fretes
  function exportarCsv() {
    if (!projetoAtual) return;
    const cabecalho = [
      "Item ID",
      "Etapa Obra",
      "Código SINAPI-MT",
      "NCM",
      "Descrição Material",
      "Unidade",
      "Qtd Líquida",
      "Perda %",
      "Qtd Compra",
      "Marca Selecionada",
      "Modelo",
      "Padrão",
      "Preço Unitário R$",
      "Subtotal Material R$",
      "Frete Unitário R$",
      "Subtotal Frete R$",
      "Total Item R$",
      "Fornecedor Vencedor",
      "Prazo Entrega (Dias)",
      "Tipo Frete",
      "Transportadora / Modal",
    ].join(";");

    const linhas = projetoAtual.itens.map((i) =>
      [
        `"${i.id}"`,
        `"${i.etapaNome}"`,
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
    link.setAttribute("download", `Orcamento_KyttoIA_${projetoAtual.nomeProjeto.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Filtragem dos itens para exibição
  const itensFiltrados = (projetoAtual?.itens || []).filter((item) => {
    const matchEtapa = filtroEtapa === "TODAS" || item.etapa === filtroEtapa;
    const matchTermo =
      !termoBusca ||
      item.descricao.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.marcaAtual.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.codigoSinapi.includes(termoBusca) ||
      item.etapaNome.toLowerCase().includes(termoBusca.toLowerCase());
    return matchEtapa && matchTermo;
  });

  return (
    <div className="kytto-ia-container">
      {/* Banner de Apresentação e Identidade Visual KyttoIA */}
      <div className="kytto-ia-banner">
        <div>
          <h2>
            <Sparkles size={24} color="#38bdf8" />
            KyttoIA Engenharia: Importação de Projetos, Detalhamento & Cotações
          </h2>
          <p>
            Importação inteligente de pranchas arquitetônicas e estruturais (IFC, BIM, PDF, DWG ou memoriais
            descritivos). A KyttoIA realiza a decomposição quantitativa exaustiva por 12 disciplinas de obras civis,
            busca as cotações dos materiais e calcula o frete rodoviário detalhado para canteiros de Mato Grosso
            (Tangará da Serra e Cuiabá), permitindo o ajuste interativo de marcas e modelos com recálculo instantâneo.
          </p>
          <div className="kytto-ia-badges">
            <span className="kytto-badge-pill destaque">
              <Bot size={13} /> KyttoIA Engenharia Civil v4.2
            </span>
            <span className="kytto-badge-pill">
              <Calculator size={13} /> SINAPI-MT & TCPO Integrados
            </span>
            <span className="kytto-badge-pill">
              <Store size={13} /> Fornecedores Regionais de Tangará & Cuiabá
            </span>
            <span className="kytto-badge-pill">
              <Truck size={13} /> Fretes por Distância, Cubagem e Peso
            </span>
            <span className="kytto-badge-pill">
              <Layers size={13} /> 12 Disciplinas Construtivas
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignSelf: "center" }}>
          {projetoAtual && (
            <>
              <button type="button" className="kytto-btn-secondary" onClick={exportarCsv}>
                <Download size={15} /> Exportar Planilha CSV
              </button>
              <button type="button" className="kytto-btn-success" onClick={gerarRequisicoesCompras}>
                <Send size={15} /> Gerar Requisições de Compra
              </button>
            </>
          )}
        </div>
      </div>

      {/* Alertas de Erro ou Sucesso */}
      {erro && (
        <div
          style={{
            background: "#fef2f2",
            borderLeft: "4px solid #ef4444",
            padding: 12,
            borderRadius: 6,
            color: "#991b1b",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {sucessoRequisicao && (
        <div
          style={{
            background: "#f0fdf4",
            borderLeft: "4px solid #16a34a",
            padding: 12,
            borderRadius: 6,
            color: "#166534",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{sucessoRequisicao}</span>
        </div>
      )}

      {/* Seção 1: Área de Importação e Seleção de Projetos */}
      <div className="kytto-ia-card-secao">
        <h3 className="kytto-ia-secao-titulo">
          <UploadCloud size={20} color="#0284c7" />
          1. Importar Projeto de Obra ou Selecionar Modelo para Homologação
        </h3>

        {/* Abas de Entrada */}
        <div className="kytto-ia-tabs-entrada">
          <button
            type="button"
            className={`kytto-ia-tab-btn ${abaEntrada === "predefinidos" ? "ativa" : ""}`}
            onClick={() => setAbaEntrada("predefinidos")}
          >
            <Sparkles size={16} /> Projetos Prontos de Tangará & Cuiabá
          </button>
          <button
            type="button"
            className={`kytto-ia-tab-btn ${abaEntrada === "upload" ? "ativa" : ""}`}
            onClick={() => setAbaEntrada("upload")}
          >
            <UploadCloud size={16} /> Upload de Arquivo (IFC, BIM, PDF, DWG)
          </button>
          <button
            type="button"
            className={`kytto-ia-tab-btn ${abaEntrada === "memorial" ? "ativa" : ""}`}
            onClick={() => setAbaEntrada("memorial")}
          >
            <FileText size={16} /> Memorial Descritivo & Parâmetros Diretos
          </button>
        </div>

        {/* Aba 1: Projetos Prontos para Homologação */}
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
                      <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>{p.tamanhoMb} MB</span>
                    </div>
                    <h4 style={{ margin: "0 0 6px 0", fontSize: "0.98rem", color: "#0f172a" }}>{p.nome}</h4>
                    <p style={{ margin: "0 0 10px 0", fontSize: "0.82rem", color: "#475569", lineHeight: 1.4 }}>
                      {p.descricao}
                    </p>
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid #f1f5f9",
                      paddingTop: 8,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: "0.8rem", color: "#0284c7", fontWeight: 700 }}>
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

        {/* Aba 2: Upload de Arquivo */}
        {abaEntrada === "upload" && (
          <form onSubmit={submeterProjeto} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="kytto-dropzone" onClick={() => document.getElementById("input-arquivo-projeto")?.click()}>
              <input
                id="input-arquivo-projeto"
                type="file"
                accept=".ifc,.rvt,.dwg,.dxf,.pdf,.docx,.csv,.xlsx"
                style={{ display: "none" }}
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    setArquivoSelecionado(e.target.files[0]);
                    setNomeObra(e.target.files[0].name.replace(/\.[^/.]+$/, ""));
                  }
                }}
              />
              <div className="kytto-dropzone-icone">
                <UploadCloud size={44} />
              </div>
              <h4 style={{ margin: "0 0 4px 0", color: "#0f172a" }}>
                {arquivoSelecionado ? arquivoSelecionado.name : "Clique ou arraste o arquivo do projeto aqui"}
              </h4>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                Suporta modelos BIM IFC (IFC2x3, IFC4), Revit (RVT), AutoCAD (DWG, DXF), Memoriais em PDF e Planilhas
                CSV/XLSX
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              <div>
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>Nome da Obra / Projeto</label>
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
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>
                  Área Construída Estimada (m²)
                </label>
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
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>
                  Cidade do Canteiro de Obras
                </label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={cidadeDestino}
                  onChange={(e) => setCidadeDestino(e.target.value)}
                >
                  <option value="Tangará da Serra">Tangará da Serra - MT</option>
                  <option value="Cuiabá">Cuiabá - MT</option>
                  <option value="Várzea Grande">Várzea Grande - MT</option>
                  <option value="Campo Novo do Parecis">Campo Novo do Parecis - MT</option>
                  <option value="Rondonópolis">Rondonópolis - MT</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>Padrão Construtivo</label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={padraoConstrucao}
                  onChange={(e) => setPadraoConstrucao(e.target.value as any)}
                >
                  <option value="economico">Econômico (MCMV / Popular)</option>
                  <option value="padrao">Padrão de Mercado (Médio Padrão)</option>
                  <option value="premium">Premium (Alto Padrão / Luxo)</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="kytto-btn-primary" disabled={carregando}>
                {carregando ? <RefreshCw className="animate-spin" size={16} /> : <Sparkles size={16} />}
                Processar com KyttoIA & Cotar Suprimentos
              </button>
            </div>
          </form>
        )}

        {/* Aba 3: Memorial Descritivo e Parâmetros Manuais */}
        {abaEntrada === "memorial" && (
          <form onSubmit={submeterProjeto} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              <div>
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>Nome da Edificação</label>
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
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>
                  Área Total Construída (m²)
                </label>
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
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>Número de Pavimentos</label>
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
                <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>Padrão Construtivo</label>
                <select
                  className="kytto-select-custom"
                  style={{ width: "100%", marginTop: 4 }}
                  value={padraoConstrucao}
                  onChange={(e) => setPadraoConstrucao(e.target.value as any)}
                >
                  <option value="economico">Econômico</option>
                  <option value="padrao">Padrão de Mercado</option>
                  <option value="premium">Premium Alto Padrão</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569" }}>
                Memorial Descritivo / Especificações Técnicas (Cole o texto ou especificações)
              </label>
              <textarea
                className="kytto-select-custom"
                rows={5}
                style={{ width: "100%", marginTop: 4, fontFamily: "monospace", fontSize: "0.82rem" }}
                placeholder="Exemplo: Edificação residencial térrea com 3 dormitórios sendo 1 suíte, fundação em estacas broca e vigas baldrame impermeabilizadas, alvenaria de tijolos cerâmicos 8 furos, cobertura com telhas termoacústicas tipo sanduíche, instalações hidráulicas Tigre/Amanco, pisos em porcelanato 84x84 polido retificado..."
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

      {/* Seção 2: Resumo Executivo e Indicadores Financeiros da Cotação */}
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
              <span className="kytto-item-etapa">PROJETO ORÇADO COM SUCESSO · ID: {projetoAtual.id}</span>
              <h3 style={{ margin: "4px 0 2px 0", fontSize: "1.25rem", color: "#0f172a" }}>
                {projetoAtual.nomeProjeto}
              </h3>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                {projetoAtual.areaConstruidaM2} m² · Destino: {projetoAtual.cidadeDestino}/{projetoAtual.ufDestino} (
                {projetoAtual.distanciaKmHubTangara} km) · {projetoAtual.responsavelTecnico} ·{" "}
                {projetoAtual.artRrtNumero}
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#475569" }}>Padrão da Obra:</span>
              <div className="kytto-botoes-padrao">
                <button
                  type="button"
                  className={`kytto-padrao-btn ${projetoAtual.padraoConstrucao === "economico" ? "ativo-economico" : ""}`}
                  onClick={() => mudarPadraoGlobal("economico")}
                >
                  Econômico
                </button>
                <button
                  type="button"
                  className={`kytto-padrao-btn ${projetoAtual.padraoConstrucao === "padrao" ? "ativo-padrao" : ""}`}
                  onClick={() => mudarPadraoGlobal("padrao")}
                >
                  Padrão Mercado
                </button>
                <button
                  type="button"
                  className={`kytto-padrao-btn ${projetoAtual.padraoConstrucao === "premium" ? "ativo-premium" : ""}`}
                  onClick={() => mudarPadraoGlobal("premium")}
                >
                  Premium Luxo
                </button>
              </div>
            </div>
          </div>

          {/* Grid de KPIs Financeiros e Logísticos */}
          <div className="kytto-kpis-grid">
            <div className="kytto-kpi-card destaque-principal">
              <span className="kytto-kpi-label">Custo Global da Obra</span>
              <span className="kytto-kpi-valor" style={{ color: "#166534" }}>
                {reais(projetoAtual.resumoFinanceiro.totalGeralCentavos)}
              </span>
              <span className="kytto-kpi-detalhe">Materiais + Fretes Regionais MT</span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Total em Materiais</span>
              <span className="kytto-kpi-valor">{reais(projetoAtual.resumoFinanceiro.totalMateriaisCentavos)}</span>
              <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                {projetoAtual.resumoFinanceiro.quantidadeItensTotal} insumos cotados
              </span>
            </div>

            <div className="kytto-kpi-card destaque-frete">
              <span className="kytto-kpi-label">Fretes & Logística MT</span>
              <span className="kytto-kpi-valor" style={{ color: "#1e40af" }}>
                {reais(projetoAtual.resumoFinanceiro.totalFretesCentavos)}
              </span>
              <span style={{ fontSize: "0.78rem", color: "#1e40af" }}>
                {(projetoAtual.resumoFinanceiro.pesoTotalCargasKg / 1000).toFixed(1)} toneladas ·{" "}
                {projetoAtual.resumoFinanceiro.volumeTotalCargasM3} m³
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Economia vs SINAPI-MT</span>
              <span className="kytto-kpi-valor" style={{ color: "#059669" }}>
                {reais(projetoAtual.resumoFinanceiro.economiaEstimadaVsSinapiOficialCentavos)}
              </span>
              <span className="kytto-kpi-detalhe">
                {projetoAtual.resumoFinanceiro.percentualEconomia}% de economia obtida
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-label">Prazo Consolidado</span>
              <span className="kytto-kpi-valor">{projetoAtual.resumoFinanceiro.prazoConsolidadoDias} dias úteis</span>
              <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                {projetoAtual.resumoFinanceiro.quantidadeFornecedoresEnvolvidos} fornecedores regionais
              </span>
            </div>
          </div>

          {/* Parecer Sintético da KyttoIA */}
          <div className="kytto-ia-parecer-bloco">
            <Bot size={20} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Parecer de Inteligência Construtiva KyttoIA:</strong> {projetoAtual.parecerGeralKyttoIa}
            </div>
          </div>
        </div>
      )}

      {/* Seção 3: Detalhamento Minucioso dos Materiais com Ajuste de Marcas e Modelos */}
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
            <h3 className="kytto-ia-secao-titulo" style={{ margin: 0 }}>
              <Layers size={20} color="#0284c7" />
              2. Detalhamento de Insumos & Cotação Completa com Ajuste de Marcas e Modelos
            </h3>
            <span style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600 }}>
              Exibindo {itensFiltrados.length} de {projetoAtual.itens.length} insumos da obra
            </span>
          </div>

          {/* Barra de Filtros e Busca */}
          <div className="kytto-acoes-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", flex: 1 }}>
              <div style={{ position: "relative", minWidth: 260 }}>
                <Search size={15} style={{ position: "absolute", left: 10, top: 11, color: "#94a3b8" }} />
                <input
                  type="text"
                  placeholder="Buscar material, marca, SINAPI ou NCM..."
                  className="kytto-select-custom"
                  style={{ paddingLeft: 32, width: "100%" }}
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                />
              </div>

              <select
                className="kytto-select-custom"
                value={filtroEtapa}
                onChange={(e) => setFiltroEtapa(e.target.value)}
              >
                <option value="TODAS">Todas as 12 Etapas Construtivas</option>
                <option value="PRELIMINARES">1. Serviços Preliminares & Canteiro</option>
                <option value="FUNDACAO">2. Movimento de Terra & Fundação</option>
                <option value="ESTRUTURA">3. Superestrutura de Concreto Armado</option>
                <option value="ALVENARIA">4. Alvenaria, Vedações & Divisórias</option>
                <option value="COBERTURA">5. Cobertura, Estrutura & Calhas</option>
                <option value="HIDRAULICA">6. Instalações Hidrossanitárias & Gás</option>
                <option value="ELETRICA">7. Instalações Elétricas & Telecom</option>
                <option value="REVESTIMENTO">8. Chapisco, Reboco & Revestimentos</option>
                <option value="PISOS">9. Pisos, Porcelanatos & Rodapés</option>
                <option value="LOUCAS_METAIS">10. Louças, Metais & Acessórios</option>
                <option value="ESQUADRIAS">11. Esquadrias, Portas & Vidros</option>
                <option value="PINTURA">12. Pintura, Texturas & Impermeabilização</option>
              </select>
            </div>
          </div>

          {/* Lista de Itens Detalhados */}
          <div className="kytto-itens-lista">
            {itensFiltrados.map((item) => {
              const estaAjustando = ajustandoItemId === item.id;
              return (
                <div key={item.id} className="kytto-item-card">
                  {/* Cabeçalho do Item */}
                  <div className="kytto-item-header">
                    <div>
                      <span className="kytto-item-etapa">{item.etapaNome}</span>
                      <h4 className="kytto-item-titulo">{item.descricao}</h4>
                      <div className="kytto-item-codigos">
                        <span>
                          <strong>SINAPI-MT:</strong> {item.codigoSinapi}
                        </span>
                        <span>
                          <strong>NCM:</strong> {item.ncm}
                        </span>
                        <span>
                          <strong>Unidade:</strong> {item.unidade}
                        </span>
                        <span>
                          <strong>Qtd:</strong> {item.quantidadeLiquidaProjeto} (líquida) +{" "}
                          {item.perdaTecnicaPercentual}% perda ={" "}
                          <strong>
                            {item.quantidadeFinal} {item.unidade}
                          </strong>
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{ fontSize: "0.75rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}
                      >
                        Total do Item
                      </span>
                      <div className="kytto-preco-destaque" style={{ color: "#0284c7" }}>
                        {reais(item.totalGeralItemCentavos)}
                      </div>
                    </div>
                  </div>

                  {/* Corpo do Item com Seletor Interativo de Marca/Modelo e Cotação de Frete */}
                  <div className="kytto-item-corpo">
                    {/* Coluna 1: Ajuste de Marca e Modelo */}
                    <div className="kytto-seletor-marca">
                      <label>
                        Marca & Modelo Selecionados (Intercambiável)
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
                        <strong>Especificação:</strong> {item.especificacaoProjeto}
                      </span>
                    </div>

                    {/* Coluna 2: Cotação de Materiais */}
                    <div className="kytto-info-preco">
                      <span
                        style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}
                      >
                        Cotação do Material
                      </span>
                      <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f172a" }}>
                        {reais(item.precoUnitarioCentavos)} / {item.unidade}
                      </span>
                      <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
                        Subtotal ({item.quantidadeFinal} {item.unidade}):{" "}
                        <strong>{reais(item.subtotalMateriaisCentavos)}</strong>
                      </span>
                      <span style={{ fontSize: "0.78rem", color: "#059669", fontWeight: 600, marginTop: 2 }}>
                        ✓ {item.fornecedorCotado} ({item.localidadeFornecedor})
                      </span>
                    </div>

                    {/* Coluna 3: Cotação de Frete Regional Detalhado */}
                    <div className="kytto-info-frete">
                      <span
                        style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}
                      >
                        Frete & Logística MT ({item.tipoFrete})
                      </span>
                      <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#1e40af" }}>
                        {reais(item.subtotalFreteCentavos)} ({reais(item.freteUnitarioCentavos)}/{item.unidade})
                      </span>
                      <span>
                        <strong>Modal:</strong> {item.transportadoraOuModal}
                      </span>
                      <span>
                        <strong>Prazo de Entrega:</strong> {item.prazoEntregaDias}{" "}
                        {item.prazoEntregaDias === 1 ? "dia útil" : "dias úteis"}
                      </span>
                      <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                        Peso:{" "}
                        {item.pesoTotalKg >= 1000
                          ? `${(item.pesoTotalKg / 1000).toFixed(1)} t`
                          : `${item.pesoTotalKg} kg`}{" "}
                        · Cubagem: {item.volumeTotalM3} m³
                      </span>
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
                    <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                      Garantia de Fábrica:{" "}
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
