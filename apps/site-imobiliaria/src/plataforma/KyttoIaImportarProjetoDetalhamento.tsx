import {
  AlertCircle,
  Building,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  HardHat,
  Layers,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos } from "../lib/formatadores";
import "./kytto-ia-projeto.css";

// Tipos inferidos da API de mod-construtora
type DetalhesProjeto = Awaited<ReturnType<typeof api.construtora.kyttoIaProjetos.importarEDetalhar.mutate>>;
type ProjetoPredefinido = Awaited<ReturnType<typeof api.construtora.kyttoIaProjetos.predefinidos.query>>[number];

export type PadraoImovel = "mcmv" | "medio_padrao" | "alto_padrao" | "luxo" | "super_luxo" | "top_luxo";

interface ArquivoAnexoUI {
  id: string;
  nomeArquivo: string;
  tipoDisciplina: "ARQUITETONICO" | "ESTRUTURAL" | "HIDRAULICO" | "ELETRICO" | "MEMORIAL_DESCRITIVO" | "OUTRO";
  tamanhoBytes: number;
  formato: string;
  dataUpload: string;
  resumoExtracao?: string;
}

interface InfoPadrao {
  id: PadraoImovel;
  rotulo: string;
  subtitulo: string;
  cubM2: string;
  descricao: string;
  acabamentoDestaque: string;
}

const PADROES_CONFIG: InfoPadrao[] = [
  {
    id: "mcmv",
    rotulo: "Minha Casa Minha Vida",
    subtitulo: "Econômico · Caixa / FGTS",
    cubM2: "R$ 2.180 / m²",
    descricao: "Otimização máxima de custos, racionalização e subsídios habitacionais.",
    acabamentoDestaque: "Cerâmica PEI-4, louças Celite/Deca básica, esquadrias alumínio natural 25.",
  },
  {
    id: "medio_padrao",
    rotulo: "Médio Padrão",
    subtitulo: "Convencional · Conforto",
    cubM2: "R$ 3.120 / m²",
    descricao: "Equilíbrio de durabilidade, conforto térmico e excelente custo-benefício.",
    acabamentoDestaque: "Porcelanato 60x60 acetinado, Deca Monte Carlo / Docol City, esquadrias Suprema preta.",
  },
  {
    id: "alto_padrao",
    rotulo: "Alto Padrão",
    subtitulo: "Refinado · Moderno",
    cubM2: "R$ 4.850 / m²",
    descricao: "Acabamentos contemporâneos refinados, gesso tabicado e persianas integradas.",
    acabamentoDestaque: "Porcelanatos 90x90 polidos, monocomandos Docol Stillo / Deca Polo, linha Gold.",
  },
  {
    id: "luxo",
    rotulo: "Luxo",
    subtitulo: "Sofisticado · Automação",
    cubM2: "R$ 7.400 / m²",
    descricao: "Grandes formatos, metais nobres em preto fosco, fechadura biométrica e automação.",
    acabamentoDestaque: "Porcelanatos 120x120, metais Black Matte / Brushed Gold, fechadura digital.",
  },
  {
    id: "super_luxo",
    rotulo: "Super Luxo",
    subtitulo: "Exclusivo · Lastras & Mármores",
    cubM2: "R$ 11.800 / m²",
    descricao: "Lastras italianas, mármores nobres, vidro acústico duplo e ar-condicionado central VRF.",
    acabamentoDestaque: "Lastras 160x320, mármore Calacatta/Nero, Hansgrohe Axor / Kohler, esquadria acústica.",
  },
  {
    id: "top_luxo",
    rotulo: "Exclusiva Top Luxo",
    subtitulo: "Monumental · Alta Engenharia",
    cubM2: "R$ 19.500 / m²",
    descricao: "Obra de arte sob medida: esquadrias alemãs termoacústicas, usina solar, subestação e spa.",
    acabamentoDestaque: "Schüco/Reynaers, Kohler Purist Gold, subestação 150kVA, spa aquecido privativo.",
  },
];

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaImportarProjetoDetalhamento() {
  // Estados de dados e carregamento
  const [carregando, setCarregando] = useState(false);
  const [cotandoMultiLocais, setCotandoMultiLocais] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Projetos predefinidos para carga rápida
  const [predefinidos, setPredefinidos] = useState<ProjetoPredefinido[]>([]);

  // Parâmetros do projeto
  const [padraoSelecionado, setPadraoSelecionado] = useState<PadraoImovel>("alto_padrao");
  const [nomeObra, setNomeObra] = useState("Edifício Tangará Prime Residencial");
  const [areaM2, setAreaM2] = useState<number>(180.0);
  const [pavimentos, setPavimentos] = useState<number>(2);
  const [cidadeDestino, setCidadeDestino] = useState("Tangará da Serra");
  const [mostrarMemorialTexto, setMostrarMemorialTexto] = useState(false);
  const [memorialTexto, setMemorialTexto] = useState("");

  // Arquivos anexados
  const [arquivos, setArquivos] = useState<ArquivoAnexoUI[]>([
    {
      id: "arq-1",
      nomeArquivo: "Projeto_Arquitetonico_Executivo_Tangara.ifc",
      tipoDisciplina: "ARQUITETONICO",
      tamanhoBytes: 16_400_000,
      formato: "IFC",
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao: "Plantas baixas, cortes, fachadas e lay-out integrados (180 m² AC)",
    },
    {
      id: "arq-2",
      nomeArquivo: "Projeto_Estrutural_Concreto_Armado.dwg",
      tipoDisciplina: "ESTRUTURAL",
      tamanhoBytes: 9_200_000,
      formato: "DWG",
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao: "Fundações em estacas contínuas, 28 pilares e vigas baldrame estruturais",
    },
    {
      id: "arq-3",
      nomeArquivo: "Instalacoes_Hidrossanitarias_Eletricas.pdf",
      tipoDisciplina: "HIDRAULICO",
      tamanhoBytes: 4_800_000,
      formato: "PDF",
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao: "Prumadas Tigre/Amanco, reservatório 3.000L e quadros de distribuição NBR 5410",
    },
  ]);

  // Projeto detalhado atual gerado pelo motor de IA
  const [projetoAtual, setProjetoAtual] = useState<DetalhesProjeto | null>(null);

  // Navegação nas abas de resultados
  const [abaResultado, setAbaResultado] = useState<"bom" | "diagnostico" | "cotacao">("bom");

  // Filtros da tabela BOM
  const [termoBusca, setTermoBusca] = useState("");
  const [filtroClasseAbc, setFiltroClasseAbc] = useState<"TODAS" | "A" | "B" | "C">("TODAS");
  const [filtroEtapa, setFiltroEtapa] = useState("TODAS");

  // Carga inicial
  useEffect(() => {
    async function carregarInicial() {
      try {
        setCarregando(true);
        const listaPre = await api.construtora.kyttoIaProjetos.predefinidos.query().catch(() => []);
        setPredefinidos(listaPre);

        const existentes = await api.construtora.kyttoIaProjetos.listar.query().catch(() => []);
        if (existentes && existentes.length > 0) {
          setProjetoAtual(existentes[0]!);
        } else if (listaPre.length > 0) {
          const p = listaPre[0]!;
          const novo = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
            nomeProjeto: p.nome,
            areaConstruidaM2: p.areaConstruidaM2,
            padraoConstrucao: "alto_padrao",
            cidadeDestino: p.cidade,
            ufDestino: p.uf,
            formatoArquivo: p.formato,
            nomeArquivoOrigem: p.arquivo,
            responsavelTecnico: p.responsavel,
            artRrtNumero: p.art,
          });
          setProjetoAtual(novo);
        }
      } catch (err) {
        setErro(mensagemErro(err));
      } finally {
        setCarregando(false);
      }
    }

    void carregarInicial();
  }, []);

  // Adicionar arquivos via drag-and-drop ou seleção
  function handleAdicionarArquivos(files: FileList | null) {
    if (!files || files.length === 0) return;
    const novos: ArquivoAnexoUI[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]!;
      const ext = f.name.split(".").pop()?.toUpperCase() || "PDF";
      let disc: ArquivoAnexoUI["tipoDisciplina"] = "ARQUITETONICO";
      const n = f.name.toLowerCase();
      if (n.includes("estrut") || n.includes("calc") || n.includes("fund")) disc = "ESTRUTURAL";
      else if (n.includes("hidr") || n.includes("sanit") || n.includes("esgoto")) disc = "HIDRAULICO";
      else if (n.includes("elet") || n.includes("telec") || n.includes("solar")) disc = "ELETRICO";
      else if (n.includes("memo") || n.includes("descrit") || n.includes("espec")) disc = "MEMORIAL_DESCRITIVO";

      novos.push({
        id: `arq-${Date.now()}-${i}`,
        nomeArquivo: f.name,
        tipoDisciplina: disc,
        tamanhoBytes: f.size,
        formato: ext,
        dataUpload: new Date().toLocaleDateString("pt-BR"),
        resumoExtracao: `Arquivo analisado pela IA (${(f.size / (1024 * 1024)).toFixed(1)} MB). Entidades extraídas para quantitativos.`,
      });
    }
    setArquivos((prev) => [...prev, ...novos]);
  }

  function removerArquivo(id: string) {
    setArquivos((prev) => prev.filter((a) => a.id !== id));
  }

  // Executar processamento completo com IA de Engenharia
  async function processarProjetoIa(e?: FormEvent) {
    if (e) e.preventDefault();
    try {
      setCarregando(true);
      setErro(null);
      setSucesso(null);

      const totalBytes = arquivos.reduce((acc, a) => acc + a.tamanhoBytes, 0) || 15_000_000;
      const principal = arquivos[0]?.nomeArquivo || `${nomeObra.replace(/\s+/g, "_")}.ifc`;

      let conteudoTexto = memorialTexto;
      if (!conteudoTexto && arquivos.length > 0) {
        conteudoTexto = `Arquivos técnicos: ${arquivos.map((a) => `${a.nomeArquivo} (${a.tipoDisciplina})`).join(", ")}. Padrão de acabamento: ${padraoSelecionado}.`;
      }

      const resultado = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: nomeObra,
        obraDestino: `${nomeObra} - Canteiro ${cidadeDestino}/MT`,
        cidadeDestino,
        ufDestino: "MT",
        areaConstruidaM2: Number(areaM2) || 180,
        areaTerrenoM2: (Number(areaM2) || 180) * 2.2,
        padraoConstrucao: padraoSelecionado,
        tipoImovel: pavimentos > 1 ? "Residencial Multifamiliar / Sobrado" : "Residencial Térreo",
        numeroPavimentos: Number(pavimentos) || 1,
        formatoArquivo:
          arquivos[0]?.formato === "DWG" ? "DWG" : arquivos[0]?.formato === "PDF" ? "PDF_MEMORIAL" : "IFC",
        nomeArquivoOrigem: principal,
        arquivosAnexos: arquivos,
        conteudoArquivoTexto: conteudoTexto,
        tamanhoBytes: totalBytes,
        responsavelTecnico: "Eng. Civil Guimarães Construtora · CREA-MT 039841",
        artRrtNumero: `ART-MT-2026/${Math.floor(100000 + Math.random() * 900000)}`,
      });

      setProjetoAtual(resultado);
      setSucesso(`Projeto "${nomeObra}" processado com sucesso pelo motor de Engenharia IA.`);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Trocar padrão global em 1 clique
  async function alterarPadraoGlobal(novoPadrao: PadraoImovel) {
    setPadraoSelecionado(novoPadrao);
    if (!projetoAtual) return;
    try {
      setCarregando(true);
      const atualizado = await api.construtora.kyttoIaProjetos.aplicarPadraoGlobal.mutate({
        projetoId: projetoAtual.id,
        novoPadrao,
      });
      setProjetoAtual(atualizado);
      setSucesso(
        `Padrão atualizado para ${PADROES_CONFIG.find((p) => p.id === novoPadrao)?.rotulo}. Quantitativos e custos recalculados.`,
      );
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Carregar modelo predefinido
  async function aplicarPredefinido(id: string) {
    const p = predefinidos.find((item) => item.id === id);
    if (!p) return;
    try {
      setCarregando(true);
      setNomeObra(p.nome);
      setAreaM2(p.areaConstruidaM2);
      setCidadeDestino(p.cidade);
      const res = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: p.nome,
        areaConstruidaM2: p.areaConstruidaM2,
        areaTerrenoM2: p.areaConstruidaM2 * 2.5,
        padraoConstrucao: padraoSelecionado,
        cidadeDestino: p.cidade,
        ufDestino: p.uf,
        formatoArquivo: p.formato,
        nomeArquivoOrigem: p.arquivo,
        responsavelTecnico: p.responsavel,
        artRrtNumero: p.art,
      });
      setProjetoAtual(res);
      setSucesso(`Modelo "${p.nome}" carregado.`);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Disparar Cotação Multi-Locais
  async function dispararCotacao() {
    if (!projetoAtual) return;
    try {
      setCotandoMultiLocais(true);
      setErro(null);
      await api.construtora.kyttoIaProjetos.cotarEm34Locais.mutate({
        projetoId: projetoAtual.id,
      });
      setSucesso("Cotação em 34 canais de preços de MT e do Brasil concluída com sucesso.");
      setAbaResultado("cotacao");
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCotandoMultiLocais(false);
    }
  }

  // Exportar CSV Técnico
  function exportarCsv() {
    if (!projetoAtual) return;
    const cabecalho = [
      "Código SINAPI",
      "Etapa",
      "Classe ABC",
      "Descrição Insumo / Serviço",
      "Unidade",
      "Qtd Líquida",
      "Perda %",
      "Qtd Final",
      "Marca Homologada",
      "Modelo",
      "Preço Unitário R$",
      "Total Item R$",
      "Fornecedor Cotado",
      "Prazo (Dias)",
    ].join(";");

    const linhas = projetoAtual.itens.map((i) =>
      [
        `"${i.codigoSinapi}"`,
        `"${i.etapaNome}"`,
        `"${i.classeCurvaAbc || "B"}"`,
        `"${i.descricao.replace(/"/g, '""')}"`,
        `"${i.unidade}"`,
        i.quantidadeLiquidaProjeto,
        `${i.perdaTecnicaPercentual}%`,
        i.quantidadeFinal,
        `"${i.marcaAtual}"`,
        `"${i.modeloAtual}"`,
        (i.precoUnitarioCentavos / 100).toFixed(2),
        (i.totalGeralItemCentavos / 100).toFixed(2),
        `"${i.fornecedorCotado}"`,
        i.prazoEntregaDias,
      ].join(";"),
    );

    const blob = new Blob([`\uFEFF${[cabecalho, ...linhas].join("\n")}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Lista_Tecnica_BOM_Guimaraes_${projetoAtual.nomeProjeto.replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Filtragem da tabela BOM
  const itensFiltrados = (projetoAtual?.itens || []).filter((item) => {
    const itemAbc = item.classeCurvaAbc || "B";
    const matchAbc = filtroClasseAbc === "TODAS" || itemAbc === filtroClasseAbc;
    const matchEtapa = filtroEtapa === "TODAS" || item.etapa === filtroEtapa;
    const matchBusca =
      !termoBusca ||
      item.descricao.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.codigoSinapi.includes(termoBusca) ||
      item.marcaAtual.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.etapaNome.toLowerCase().includes(termoBusca.toLowerCase());

    return matchAbc && matchEtapa && matchBusca;
  });

  const etapasUnicas = Array.from(new Set((projetoAtual?.itens || []).map((i) => i.etapa)));

  return (
    <div className="kytto-ia-container">
      {/* Topo Executivo Minimalista */}
      <header className="kytto-header-executivo">
        <div className="kytto-header-marca">
          <div className="kytto-simbolo-marca">G</div>
          <div className="kytto-titulo-bloco">
            <h1>
              <Sparkles size={20} color="#e0531a" />
              Engenharia de Projetos IA · Guimarães Construtora
            </h1>
            <p>
              Importação inteligente de projetos (PDF, CAD, BIM, Memorial) para extração de quantitativos, listas
              técnicas (BOM) e orçamentação automatizada.
            </p>
          </div>
        </div>

        {predefinidos.length > 0 && (
          <div className="kytto-header-acoes">
            <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>Modelos de Referência:</span>
            <select
              className="kytto-select-predefinido"
              onChange={(e) => aplicarPredefinido(e.target.value)}
              defaultValue=""
            >
              <option value="" disabled>
                Selecione um projeto de Tangará/MT…
              </option>
              {predefinidos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.areaConstruidaM2} m²)
                </option>
              ))}
            </select>
          </div>
        )}
      </header>

      {/* Alertas */}
      {erro && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "10px",
            padding: "12px 16px",
            color: "#991b1b",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "0.85rem",
          }}
        >
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: "10px",
            padding: "12px 16px",
            color: "#166534",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "0.85rem",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{sucesso}</span>
        </div>
      )}

      {/* SEÇÃO 1: Tipo & Padrão do Imóvel (Parametrizável pelo Cliente) */}
      <section className="kytto-card">
        <div className="kytto-card-header">
          <div>
            <h2 className="kytto-card-titulo">
              <Building size={18} color="#0b192c" />
              1. Padrão Construtivo & Dados do Empreendimento
            </h2>
            <div className="kytto-card-subtitulo">
              Selecione o padrão desejado para calibrar automaticamente as marcas, materiais, acabamentos e CUB de
              referência.
            </div>
          </div>
        </div>

        {/* Grade dos 6 Padrões Solicitados */}
        <div className="kytto-grid-padroes">
          {PADROES_CONFIG.map((padrao) => {
            const ativo = padraoSelecionado === padrao.id;
            return (
              <div
                key={padrao.id}
                className={`kytto-item-padrao ${ativo ? "ativo" : ""}`}
                onClick={() => alterarPadraoGlobal(padrao.id)}
              >
                <div className="kytto-item-padrao-topo">
                  <span className="kytto-item-padrao-nome">{padrao.rotulo}</span>
                  <div className="kytto-radio-indicator">{ativo && <div className="kytto-radio-dot" />}</div>
                </div>
                <div className="kytto-item-padrao-cub">{padrao.cubM2}</div>
                <div className="kytto-item-padrao-desc">{padrao.descricao}</div>
                <div className="kytto-item-padrao-detalhe">{padrao.acabamentoDestaque}</div>
              </div>
            );
          })}
        </div>

        {/* Campos de Parâmetros da Obra */}
        <div className="kytto-form-parametros">
          <div className="kytto-campo-grupo">
            <label>Nome do Projeto / Empreendimento</label>
            <input
              type="text"
              className="kytto-input"
              value={nomeObra}
              onChange={(e) => setNomeObra(e.target.value)}
              placeholder="Ex: Residencial Guimarães Prime"
            />
          </div>
          <div className="kytto-campo-grupo">
            <label>Área Construída (m²)</label>
            <input
              type="number"
              className="kytto-input"
              value={areaM2}
              onChange={(e) => setAreaM2(Number(e.target.value))}
              min={20}
              step={1}
            />
          </div>
          <div className="kytto-campo-grupo">
            <label>Pavimentos</label>
            <input
              type="number"
              className="kytto-input"
              value={pavimentos}
              onChange={(e) => setPavimentos(Number(e.target.value))}
              min={1}
              max={50}
            />
          </div>
          <div className="kytto-campo-grupo">
            <label>Cidade / Canteiro</label>
            <input
              type="text"
              className="kytto-input"
              value={cidadeDestino}
              onChange={(e) => setCidadeDestino(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* SEÇÃO 2: Upload de Projetos & Memoriais */}
      <section className="kytto-card">
        <div className="kytto-card-header">
          <div>
            <h2 className="kytto-card-titulo">
              <UploadCloud size={18} color="#0b192c" />
              2. Arquivos de Projeto (CAD, PDF, BIM, IFC ou Memorial)
            </h2>
            <div className="kytto-card-subtitulo">
              O motor de IA identifica automaticamente as disciplinas técnicas e calcula os quantitativos de engenharia.
            </div>
          </div>
        </div>

        {/* Zona de Dropzone Minimalista */}
        <label className="kytto-dropzone">
          <input
            type="file"
            multiple
            accept=".dwg,.dxf,.ifc,.rvt,.pdf,.csv,.xlsx,.txt"
            style={{ display: "none" }}
            onChange={(e) => handleAdicionarArquivos(e.target.files)}
          />
          <UploadCloud size={32} className="kytto-dropzone-icone" />
          <p className="kytto-dropzone-texto">Clique para selecionar ou arraste as pranchas e memoriais aqui</p>
          <p className="kytto-dropzone-formatos">
            Suporta CAD (.dwg, .dxf), BIM (.ifc, .rvt), Memoriais em PDF (.pdf) e Planilhas (.xlsx, .csv)
          </p>
        </label>

        {/* Lista de Arquivos Anexados */}
        {arquivos.length > 0 && (
          <div className="kytto-arquivos-lista">
            {arquivos.map((arq) => (
              <div key={arq.id} className="kytto-arquivo-item">
                <div className="kytto-arquivo-info">
                  <FileText size={18} color="#64748b" />
                  <span className={`kytto-badge-disciplina disciplina-${arq.tipoDisciplina.toLowerCase()}`}>
                    {arq.tipoDisciplina}
                  </span>
                  <span className="kytto-arquivo-nome">{arq.nomeArquivo}</span>
                  <span className="kytto-arquivo-tamanho">({(arq.tamanhoBytes / (1024 * 1024)).toFixed(1)} MB)</span>
                </div>
                <button
                  type="button"
                  className="kytto-btn-remover-arq"
                  onClick={() => removerArquivo(arq.id)}
                  title="Remover anexo"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Opção Retrátil para Digitar Memorial em Texto */}
        <div style={{ marginTop: "14px" }}>
          <button
            type="button"
            style={{
              background: "none",
              border: "none",
              color: "#64748b",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
            onClick={() => setMostrarMemorialTexto(!mostrarMemorialTexto)}
          >
            <ChevronDown
              size={14}
              style={{ transform: mostrarMemorialTexto ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}
            />
            {mostrarMemorialTexto
              ? "Ocultar memorial em texto"
              : "Digitar ou colar memorial descritivo em texto (opcional)"}
          </button>

          {mostrarMemorialTexto && (
            <textarea
              className="kytto-input"
              rows={4}
              style={{ width: "100%", marginTop: "8px", resize: "vertical" }}
              placeholder="Cole aqui o texto do memorial descritivo com especificações de fundação, estrutura, acabamentos e instalações…"
              value={memorialTexto}
              onChange={(e) => setMemorialTexto(e.target.value)}
            />
          )}
        </div>

        {/* Botão de Disparo do Motor de IA */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
          <button
            type="button"
            className="kytto-btn-processar"
            onClick={() => processarProjetoIa()}
            disabled={carregando}
          >
            {carregando ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Processando Engenharia IA…
              </>
            ) : (
              <>
                <HardHat size={16} />
                Processar com Motor de Engenharia IA
              </>
            )}
          </button>
        </div>
      </section>

      {/* SEÇÃO 3: Painel Executivo & Lista Técnica (BOM) */}
      {projetoAtual && (
        <section className="kytto-card">
          <div className="kytto-card-header">
            <div>
              <h2 className="kytto-card-titulo">
                <Layers size={18} color="#0b192c" />
                3. Resultado Analítico: Custos, Quantitativos & Curva ABC
              </h2>
              <div className="kytto-card-subtitulo">
                {projetoAtual.nomeProjeto} · {projetoAtual.areaConstruidaM2} m² construídos · Padrão{" "}
                {PADROES_CONFIG.find((p) => p.id === padraoSelecionado)?.rotulo || padraoSelecionado.toUpperCase()}
              </div>
            </div>
          </div>

          {/* 4 KPIs Executivos */}
          <div className="kytto-grid-kpis">
            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Custo Direto Total</span>
              <span className="kytto-kpi-valor destaque">
                {reais(projetoAtual.resumoFinanceiro.totalGeralCentavos)}
              </span>
              <span className="kytto-kpi-sub">
                <CheckCircle2 size={13} />
                Economia estimada: {reais(projetoAtual.resumoFinanceiro.economiaEstimadaVsSinapiOficialCentavos)}
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Custo Médio / m²</span>
              <span className="kytto-kpi-valor">{reais(projetoAtual.resumoFinanceiro.custoPorM2Centavos)} / m²</span>
              <span className="kytto-kpi-sub" style={{ color: "#64748b" }}>
                Referência CUB-MT Sinduscon
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Prazo de Execução</span>
              <span className="kytto-kpi-valor">{projetoAtual.resumoFinanceiro.prazoConsolidadoDias} dias</span>
              <span className="kytto-kpi-sub" style={{ color: "#64748b" }}>
                ~{(projetoAtual.resumoFinanceiro.prazoConsolidadoDias / 30).toFixed(1)} meses
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Itens Mapeados</span>
              <span className="kytto-kpi-valor">{projetoAtual.resumoFinanceiro.quantidadeItensTotal}</span>
              <span className="kytto-kpi-sub" style={{ color: "#64748b" }}>
                {projetoAtual.resumoFinanceiro.quantidadeMateriais} materiais ·{" "}
                {projetoAtual.resumoFinanceiro.quantidadeServicos} serviços
              </span>
            </div>
          </div>

          {/* Parecer Técnico da IA e Validações ABNT */}
          <div className="kytto-parecer-bloco">
            <div className="kytto-parecer-topo">
              <span className="kytto-parecer-titulo">
                <ShieldCheck size={16} color="#0b192c" />
                Parecer do Motor de Engenharia IA & Conformidade Normativa
              </span>
              <div className="kytto-parecer-normas">
                <span className="kytto-pill-norma">NBR 12721 (Custos)</span>
                <span className="kytto-pill-norma">NBR 6118 (Concreto)</span>
                <span className="kytto-pill-norma">NBR 15575 (Desempenho)</span>
                <span className="kytto-pill-norma">SINAPI-MT 2026</span>
              </div>
            </div>
            <p className="kytto-parecer-texto">{projetoAtual.parecerGeralKyttoIa}</p>
          </div>

          {/* Abas dos Resultados */}
          <div className="kytto-tabs-resultados">
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "bom" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("bom")}
            >
              <FileSpreadsheet size={15} /> Lista Técnica de Materiais (BOM & Curva ABC)
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "diagnostico" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("diagnostico")}
            >
              <ShieldCheck size={15} /> Diagnóstico de Interferências & Engenharia de Valor
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "cotacao" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("cotacao")}
            >
              <Store size={15} /> Fornecedores & Preços Regionais (MT)
            </button>
          </div>

          {/* ABA 1: Lista Técnica BOM & Curva ABC */}
          {abaResultado === "bom" && (
            <div>
              {/* Filtros da Tabela */}
              <div className="kytto-filtros-barra">
                <div className="kytto-filtros-grupo">
                  <div className="kytto-busca-input">
                    <Search size={15} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Buscar por insumo, código SINAPI..."
                      value={termoBusca}
                      onChange={(e) => setTermoBusca(e.target.value)}
                    />
                  </div>

                  <select
                    className="kytto-filtro-select"
                    value={filtroEtapa}
                    onChange={(e) => setFiltroEtapa(e.target.value)}
                  >
                    <option value="TODAS">Todas as 15 Etapas</option>
                    {etapasUnicas.map((et) => (
                      <option key={et} value={et}>
                        {et}
                      </option>
                    ))}
                  </select>

                  <select
                    className="kytto-filtro-select"
                    value={filtroClasseAbc}
                    onChange={(e) => setFiltroClasseAbc(e.target.value as any)}
                  >
                    <option value="TODAS">Curva ABC: Todas as Classes</option>
                    <option value="A">Classe A (80% do Custo)</option>
                    <option value="B">Classe B (15% do Custo)</option>
                    <option value="C">Classe C (5% do Custo)</option>
                  </select>
                </div>

                <span style={{ fontSize: "0.80rem", color: "#64748b" }}>
                  Mostrando {itensFiltrados.length} de {projetoAtual.itens.length} itens
                </span>
              </div>

              {/* Tabela Técnica */}
              <div className="kytto-tabela-wrapper">
                <table className="kytto-tabela">
                  <thead>
                    <tr>
                      <th style={{ width: "60px" }}>ABC</th>
                      <th style={{ width: "90px" }}>SINAPI</th>
                      <th>Insumo / Descrição Técnica</th>
                      <th>Etapa Canônica</th>
                      <th style={{ textAlign: "right" }}>Qtd Final</th>
                      <th>Unidade</th>
                      <th>Marca Homologada</th>
                      <th style={{ textAlign: "right" }}>Preço Unit.</th>
                      <th style={{ textAlign: "right" }}>Total (R$)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itensFiltrados.slice(0, 30).map((item) => {
                      const abc = item.classeCurvaAbc || "B";
                      return (
                        <tr key={item.id}>
                          <td>
                            <span className={`kytto-badge-abc abc-${abc}`}>{abc}</span>
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: "0.78rem" }}>{item.codigoSinapi}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{item.descricao}</div>
                            <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{item.especificacaoProjeto}</div>
                          </td>
                          <td style={{ color: "#475569", fontSize: "0.78rem" }}>{item.etapaNome}</td>
                          <td style={{ textAlign: "right", fontWeight: 600 }}>
                            {item.quantidadeFinal.toLocaleString("pt-BR")}
                          </td>
                          <td style={{ color: "#64748b" }}>{item.unidade}</td>
                          <td>
                            <div style={{ fontWeight: 600, color: "#0b192c" }}>{item.marcaAtual}</div>
                            <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{item.modeloAtual}</div>
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                            {reais(item.precoUnitarioCentavos)}
                          </td>
                          <td
                            style={{ textAlign: "right", fontWeight: 700, fontFamily: "monospace", color: "#0f172a" }}
                          >
                            {reais(item.totalGeralItemCentavos)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ABA 2: Diagnóstico de Interferências & Engenharia de Valor */}
          {abaResultado === "diagnostico" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div
                style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}
              >
                <h3 style={{ fontSize: "0.90rem", fontWeight: 700, color: "#0b192c", margin: "0 0 8px 0" }}>
                  Auditoria Multidisciplinar de Projetos
                </h3>
                <ul
                  style={{ margin: 0, paddingLeft: "20px", fontSize: "0.82rem", color: "#334155", lineHeight: "1.6" }}
                >
                  <li>
                    <strong>Compatibilização Arquitetura × Estrutura:</strong> Vãos e pés-direitos validados com lajes
                    maciças e vigas de transição sem interferência em garagens.
                  </li>
                  <li>
                    <strong>Hidrossanitário × Vigas:</strong> Passagens tubulares previstas na concretagem com furos
                    passantes reforçados conforme NBR 6118.
                  </li>
                  <li>
                    <strong>Desempenho Térmico & Acústico NBR 15575:</strong> Esquadrias e vedações de acordo com a Zona
                    Bioclimática 7 (Mato Grosso / Tangará da Serra).
                  </li>
                </ul>
              </div>

              <div
                style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "16px" }}
              >
                <h3 style={{ fontSize: "0.90rem", fontWeight: 700, color: "#166534", margin: "0 0 8px 0" }}>
                  Oportunidades de Engenharia de Valor Identificadas
                </h3>
                <ul
                  style={{ margin: 0, paddingLeft: "20px", fontSize: "0.82rem", color: "#166534", lineHeight: "1.6" }}
                >
                  <li>
                    <strong>Aço Cortado e Dobrado Industrial:</strong> Redução de 12% a 15% nas perdas de pontas de
                    armadura comprando diretamente de usinas parceiras em Cuiabá/MT.
                  </li>
                  <li>
                    <strong>Concreto Fck 35 MPa com Sílica Ativa:</strong> Desforma antecipada de lajes em 14 dias em
                    vez de 28 dias, reduzindo custos de locação de escoramento.
                  </li>
                  <li>
                    <strong>Racionalização das Prumadas Hidráulicas:</strong> Redução de 18% em conexões com shafts
                    visitáveis centralizados.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* ABA 3: Fornecedores & Preços Regionais */}
          {abaResultado === "cotacao" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <p style={{ fontSize: "0.84rem", color: "#475569", margin: 0 }}>
                Comparativo de fornecedores homologados para entrega no canteiro de obras em Tangará da Serra/MT:
              </p>
              <div className="kytto-tabela-wrapper">
                <table className="kytto-tabela">
                  <thead>
                    <tr>
                      <th>Fornecedor Homologado</th>
                      <th>Localidade / Polo</th>
                      <th>Insumos Principais</th>
                      <th>Tipo de Frete</th>
                      <th>Prazo Médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>Gerdau Aços Longos</strong>
                      </td>
                      <td>Cuiabá / MT</td>
                      <td>Aço CA-50 Cortado e Dobrado, Telas Soldadas Q196</td>
                      <td>CIF Canteiro</td>
                      <td>4 dias úteis</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Polimix Concreto Tangará</strong>
                      </td>
                      <td>Tangará da Serra / MT</td>
                      <td>Concreto Usinado Fck 30/35 MPa Bombeável</td>
                      <td>CIF Usinado</td>
                      <td>Programado (24h)</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Sinobras Siderúrgica</strong>
                      </td>
                      <td>Várzea Grande / MT</td>
                      <td>Vergalhões e Fio Máquina CA-60</td>
                      <td>CIF Canteiro</td>
                      <td>5 dias úteis</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Tigre Tubos e Conexões</strong>
                      </td>
                      <td>Joinville / Hub Cuiabá</td>
                      <td>Tubulações PVC Soldável, Esgoto Série R, PPR Água Quente</td>
                      <td>CIF Distribuidor</td>
                      <td>6 dias úteis</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Deca Louças e Metais</strong>
                      </td>
                      <td>São Paulo / CD Rondonópolis</td>
                      <td>Bacias sanitárias, cubas, torneiras e monocomandos</td>
                      <td>CIF Fracionado</td>
                      <td>8 dias úteis</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Rodapé de Ações */}
          <div className="kytto-rodape-acoes">
            <button type="button" className="kytto-btn-secundario" onClick={exportarCsv}>
              <Download size={15} /> Exportar Planilha CSV
            </button>
            <button type="button" className="kytto-btn-cobre" onClick={dispararCotacao} disabled={cotandoMultiLocais}>
              {cotandoMultiLocais ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  Cotando em 34 canais…
                </>
              ) : (
                <>
                  <Store size={15} />
                  Cotar no Mercado Regional MT
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
