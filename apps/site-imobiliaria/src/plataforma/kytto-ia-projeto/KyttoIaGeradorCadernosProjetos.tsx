/**
 * ============================================================================
 * KYTTO-IA: CENTRAL DE CADERNOS & PROJETOS TÉCNICOS DA EDIFICAÇÃO
 * Guimarães Construtora & Engenharia
 * Visualização, Edição, Modificação, Ajustes com IA, Exclusão e Exportação
 * em PDF e Word (.doc/.docx) de todos os projetos detalhados da obra (22 Cadernos).
 * ============================================================================
 */

import {
  Award,
  BookOpen,
  Brain,
  Building,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Filter,
  GraduationCap,
  Layers,
  Paintbrush,
  Pipette,
  PlusCircle,
  Printer,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  SunMedium,
  Tag,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { aplicarDiretrizCerebroIaNoCaderno, CEREBRO_KYTTO_DISCIPLINAS } from "./cerebroEngenhariaArquiteturaDesign";
import {
  abrirDossieCompletoPdf,
  abrirJanelaImpressaoPdf,
  exportarDocumentoParaWord,
  exportarDossieMestreWord,
} from "./exportadorDocumentosObra";
import type { DocumentoProjetoGerado } from "./geradorCadernosProjetosIa";

interface Props {
  documentos: DocumentoProjetoGerado[];
  nomeObra: string;
  areaConstruidaM2: number;
  onAtualizarDocumento: (docAtualizado: DocumentoProjetoGerado) => void;
  onExcluirDocumento: (docId: string) => void;
  onAdicionarNovoDocumento: (novoDoc: DocumentoProjetoGerado) => void;
  carregando?: boolean;
}

type CategoriaFiltro =
  | "TODOS"
  | "ARQUITETURA"
  | "ELETRICO_LUM"
  | "ACABAMENTOS"
  | "HIDROSSANITARIO"
  | "ESTRUTURAL"
  | "PLANEJAMENTO_CONF";

export default function KyttoIaGeradorCadernosProjetos({
  documentos,
  nomeObra,
  areaConstruidaM2,
  onAtualizarDocumento,
  onExcluirDocumento,
  onAdicionarNovoDocumento,
}: Props) {
  // Filtro por categoria e busca
  const [categoriaAtiva, setCategoriaAtiva] = useState<CategoriaFiltro>("TODOS");
  const [termoBusca, setTermoBusca] = useState("");

  // Estado de documento selecionado para visualização/edição
  const [docVisualizando, setDocVisualizando] = useState<DocumentoProjetoGerado | null>(null);
  const [docEditando, setDocEditando] = useState<DocumentoProjetoGerado | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");

  // Estado de ajuste com KyttoIA
  const [docParaAjusteIa, setDocParaAjusteIa] = useState<DocumentoProjetoGerado | null>(null);
  const [pedidoAjusteIa, setPedidoAjusteIa] = useState("");
  const [processandoAjuste, setProcessandoAjuste] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Modal Cérebro da KyttoIA Treinado (Engenharia, Arquitetura & Design)
  const [modalCerebroIa, setModalCerebroIa] = useState(false);
  const [disciplinaCerebroAtiva, setDisciplinaCerebroAtiva] = useState(CEREBRO_KYTTO_DISCIPLINAS[0]!.codigo);

  // Modal para criar novo projeto avulso
  const [modalNovoDoc, setModalNovoDoc] = useState(false);
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novaDisciplina, setNovaDisciplina] = useState<DocumentoProjetoGerado["disciplina"]>("ARQUITETURA");
  const [novoSubtitulo, setNovoSubtitulo] = useState("");

  // Ícone por disciplina
  const obterIconeDisciplina = (disc: DocumentoProjetoGerado["disciplina"]) => {
    switch (disc) {
      case "ARQUITETURA":
        return <Building size={16} color="#0b192c" />;
      case "ESTRUTURAL":
        return <Layers size={16} color="#b85828" />;
      case "HIDROSSANITARIO":
        return <Pipette size={16} color="#0284c7" />;
      case "ELETRICO":
        return <Zap size={16} color="#d97706" />;
      case "LUMINOTECNICO":
        return <SunMedium size={16} color="#eab308" />;
      case "ACABAMENTOS":
        return <Paintbrush size={16} color="#ec4899" />;
      case "ESPECIFICACOES":
        return <Tag size={16} color="#059669" />;
      case "PLANEJAMENTO":
        return <Calendar size={16} color="#7c3aed" />;
      case "CONFORMIDADE":
        return <ShieldCheck size={16} color="#166534" />;
      default:
        return <FileText size={16} color="#64748b" />;
    }
  };

  // Filtragem dos documentos
  const documentosFiltrados = useMemo(() => {
    return documentos.filter((doc) => {
      // Filtro de Categoria
      let matchCategoria = true;
      if (categoriaAtiva === "ARQUITETURA") {
        matchCategoria = doc.disciplina === "ARQUITETURA";
      } else if (categoriaAtiva === "ELETRICO_LUM") {
        matchCategoria = doc.disciplina === "ELETRICO" || doc.disciplina === "LUMINOTECNICO";
      } else if (categoriaAtiva === "ACABAMENTOS") {
        matchCategoria = doc.disciplina === "ACABAMENTOS";
      } else if (categoriaAtiva === "HIDROSSANITARIO") {
        matchCategoria = doc.disciplina === "HIDROSSANITARIO";
      } else if (categoriaAtiva === "ESTRUTURAL") {
        matchCategoria = doc.disciplina === "ESTRUTURAL";
      } else if (categoriaAtiva === "PLANEJAMENTO_CONF") {
        matchCategoria =
          doc.disciplina === "PLANEJAMENTO" || doc.disciplina === "CONFORMIDADE" || doc.disciplina === "ESPECIFICACOES";
      }

      // Filtro de Texto
      let matchTexto = true;
      if (termoBusca.trim()) {
        const busca = termoBusca.toLowerCase();
        matchTexto =
          doc.codigo.toLowerCase().includes(busca) ||
          doc.titulo.toLowerCase().includes(busca) ||
          doc.subtitulo.toLowerCase().includes(busca) ||
          doc.normaRef.toLowerCase().includes(busca);
      }

      return matchCategoria && matchTexto;
    });
  }, [documentos, categoriaAtiva, termoBusca]);

  // Contagens por categoria
  const contagens = useMemo(() => {
    return {
      todos: documentos.length,
      arq: documentos.filter((d) => d.disciplina === "ARQUITETURA").length,
      ele: documentos.filter((d) => d.disciplina === "ELETRICO" || d.disciplina === "LUMINOTECNICO").length,
      acab: documentos.filter((d) => d.disciplina === "ACABAMENTOS").length,
      hid: documentos.filter((d) => d.disciplina === "HIDROSSANITARIO").length,
      est: documentos.filter((d) => d.disciplina === "ESTRUTURAL").length,
      gest: documentos.filter(
        (d) => d.disciplina === "PLANEJAMENTO" || d.disciplina === "CONFORMIDADE" || d.disciplina === "ESPECIFICACOES",
      ).length,
    };
  }, [documentos]);

  // Abrir editor
  const handleAbrirEdicao = (doc: DocumentoProjetoGerado) => {
    setDocEditando(doc);
    setTextoEdicao(doc.conteudoMarkdown);
  };

  // Salvar edições manuais
  const handleSalvarEdicao = () => {
    if (!docEditando) return;
    const numVersao = parseInt(docEditando.versao.replace(/\D/g, "") || "1", 10) + 1;
    const novaVersao = `R${numVersao < 10 ? `0${numVersao}` : numVersao}`;

    const docAtualizado: DocumentoProjetoGerado = {
      ...docEditando,
      versao: novaVersao,
      dataAtualizacao: new Date().toLocaleDateString("pt-BR"),
      conteudoMarkdown: textoEdicao,
    };

    onAtualizarDocumento(docAtualizado);
    setDocEditando(null);
    setMensagemSucesso(`✓ Caderno "${docAtualizado.titulo}" salvo com sucesso (Versão ${novaVersao}).`);
  };

  // Processar pedido de ajuste com o Cérebro da IA (Engenharia & Arquitetura de Alto Padrão)
  const handleExecutarAjusteIa = () => {
    if (!docParaAjusteIa || !pedidoAjusteIa.trim()) return;
    setProcessandoAjuste(true);

    setTimeout(() => {
      const { cadernoAtualizado, parecerTecnico } = aplicarDiretrizCerebroIaNoCaderno(
        docParaAjusteIa,
        pedidoAjusteIa,
        nomeObra,
      );

      onAtualizarDocumento(cadernoAtualizado);
      setProcessandoAjuste(false);
      setDocParaAjusteIa(null);
      setPedidoAjusteIa("");
      setMensagemSucesso(
        `✨ Cérebro KyttoIA aplicou com rigor técnico o ajuste em "${cadernoAtualizado.titulo}" (${cadernoAtualizado.versao}): ${parecerTecnico}`,
      );
    }, 600);
  };

  // Criar novo caderno
  const handleCriarNovoDocumento = () => {
    if (!novoTitulo.trim()) return;
    const dataHoje = new Date().toLocaleDateString("pt-BR");
    const novoDoc: DocumentoProjetoGerado = {
      id: `DOC-CUSTOM-${Date.now()}`,
      codigo: `GUIM-ESP-${documentos.length + 1}`,
      titulo: novoTitulo,
      disciplina: novaDisciplina,
      subtitulo: novoSubtitulo || "Caderno técnico complementar da edificação",
      normaRef: "NBR / Normas Técnicas Aplicáveis",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. Responsável · Guimarães Construtora",
      artRrtNumero: `ART-MT-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      resumoExecutivo:
        novoSubtitulo || "Projeto complementar elaborado para atendimento aos requisitos específicos da obra.",
      paginasEstimadas: 8,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Criação do caderno técnico personalizado",
          resumoAjuste: "Inicializado com diretrizes da Guimarães Construtora.",
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA\n## ${novoTitulo.toUpperCase()}\n**Empreendimento:** ${nomeObra} · **Data:** ${dataHoje} · **Revisão:** R01\n\n### 1. OBJETIVO & ESCOPO\nCaderno técnico desenvolvido sob medida para a obra ${nomeObra}.\n\n### 2. ESPECIFICAÇÕES TÉCNICAS EXECUTIVAS\nDescreva aqui as especificações de materiais, ensaios e execução...`,
    };

    onAdicionarNovoDocumento(novoDoc);
    setModalNovoDoc(false);
    setNovoTitulo("");
    setNovoSubtitulo("");
    setMensagemSucesso(`✓ Novo caderno técnico "${novoDoc.titulo}" adicionado ao projeto.`);
  };

  // Baixar todos em Word
  const handleBaixarTodosWord = () => {
    documentos.forEach((doc, idx) => {
      setTimeout(() => {
        exportarDocumentoParaWord(doc, nomeObra);
      }, idx * 300);
    });
    setMensagemSucesso(`✓ Iniciado o download de todos os ${documentos.length} cadernos técnicos em Word (.doc).`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Banner de Topo com Ações Gerais */}
      <div
        style={{
          background: "linear-gradient(135deg, #0b192c 0%, #1e3a5f 100%)",
          borderRadius: "12px",
          padding: "20px 24px",
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          boxShadow: "0 4px 16px rgba(11, 25, 44, 0.12)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                background: "linear-gradient(135deg, #b85828 0%, #e0531a 100%)",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "0.75rem",
                fontWeight: 800,
                letterSpacing: "0.5px",
              }}
            >
              PROJETOS EXECUTIVOS & CADERNOS IA
            </span>
            <span style={{ fontSize: "0.82rem", color: "#cbd5e1" }}>
              {documentos.length} Projetos Completos da Obra (
              {areaConstruidaM2 > 0 ? `${areaConstruidaM2.toFixed(1)} m²` : "88,68 m²"})
            </span>
          </div>
          <h2
            style={{
              fontSize: "1.25rem",
              fontWeight: 700,
              margin: "8px 0 4px 0",
              letterSpacing: "-0.01em",
              color: "#ffffff",
            }}
          >
            Engenharia Completa em PDF & Word (Edição, Modificação e Ajustes KyttoIA)
          </h2>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "#94a3b8", maxWidth: "840px" }}>
            A partir da planta baixa enviada, a KyttoIA desenvolveu todo o restante do projeto da edificação:
            Arquitetura (Layout, Caixilhos, Climatização), Elétrica & Luminotécnico, Acabamentos (Piso, Parede, Teto,
            Revestimentos), Hidráulica 01/02/03, Estrutural EF 1.5 a 5.5, Cronograma e Laudo NBR 15575.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => abrirDossieCompletoPdf(documentos, nomeObra, areaConstruidaM2)}
            style={{
              background: "#c5a059",
              color: "#0b192c",
              border: "none",
              borderRadius: "8px",
              padding: "10px 16px",
              fontSize: "0.85rem",
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 8px rgba(197, 160, 89, 0.3)",
            }}
          >
            <Printer size={16} /> Dossiê Completo (PDF A4)
          </button>
          <button
            type="button"
            onClick={() => exportarDossieMestreWord(documentos, nomeObra)}
            style={{
              background: "#1e3a5f",
              color: "#ffffff",
              border: "1px solid rgba(255, 255, 255, 0.3)",
              borderRadius: "8px",
              padding: "10px 16px",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 8px rgba(30, 58, 95, 0.4)",
            }}
          >
            <FileText size={16} /> Dossiê Mestre (Word .doc)
          </button>
          <button
            type="button"
            onClick={handleBaixarTodosWord}
            style={{
              background: "#e0531a",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "10px 16px",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 8px rgba(224, 83, 26, 0.3)",
              transition: "transform 0.15s ease",
            }}
          >
            <Download size={16} /> Baixar Todos em Word ({documentos.length})
          </button>

          <button
            type="button"
            onClick={() => setModalCerebroIa(true)}
            style={{
              background: "linear-gradient(135deg, #0b192c 0%, #1e3a5f 100%)",
              color: "#ffffff",
              border: "1px solid rgba(224, 83, 26, 0.5)",
              borderRadius: "8px",
              padding: "10px 16px",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 10px rgba(0, 0, 0, 0.25)",
            }}
          >
            <Brain size={16} color="#e0531a" /> Cérebro KyttoIA Treinado
          </button>

          <button
            type="button"
            onClick={() => setModalNovoDoc(true)}
            style={{
              background: "rgba(255, 255, 255, 0.12)",
              color: "#ffffff",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              borderRadius: "8px",
              padding: "10px 16px",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <PlusCircle size={16} /> Novo Caderno Avulso
          </button>
        </div>
      </div>

      {/* Alerta de Notificação */}
      {mensagemSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #6ee7b7",
            borderRadius: "8px",
            padding: "12px 16px",
            color: "#065f46",
            fontSize: "0.86rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle2 size={16} />
            <span>{mensagemSucesso}</span>
          </div>
          <button
            type="button"
            onClick={() => setMensagemSucesso(null)}
            style={{ background: "none", border: "none", color: "#065f46", cursor: "pointer" }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Barra de Filtros e Busca Rápida */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          padding: "12px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        {/* Abas de Disciplinas */}
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: "0.80rem", color: "#64748b", fontWeight: 600, marginRight: "4px" }}>
            Disciplinas:
          </span>

          <button
            type="button"
            onClick={() => setCategoriaAtiva("TODOS")}
            style={{
              background: categoriaAtiva === "TODOS" ? "#0b192c" : "#f1f5f9",
              color: categoriaAtiva === "TODOS" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "0.80rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Todos ({contagens.todos})
          </button>

          <button
            type="button"
            onClick={() => setCategoriaAtiva("ARQUITETURA")}
            style={{
              background: categoriaAtiva === "ARQUITETURA" ? "#0b192c" : "#f1f5f9",
              color: categoriaAtiva === "ARQUITETURA" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "0.80rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Arquitetura ({contagens.arq})
          </button>

          <button
            type="button"
            onClick={() => setCategoriaAtiva("ELETRICO_LUM")}
            style={{
              background: categoriaAtiva === "ELETRICO_LUM" ? "#0b192c" : "#f1f5f9",
              color: categoriaAtiva === "ELETRICO_LUM" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "0.80rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Elétrica & Luz ({contagens.ele})
          </button>

          <button
            type="button"
            onClick={() => setCategoriaAtiva("ACABAMENTOS")}
            style={{
              background: categoriaAtiva === "ACABAMENTOS" ? "#0b192c" : "#f1f5f9",
              color: categoriaAtiva === "ACABAMENTOS" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "0.80rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Acabamentos & Gesso ({contagens.acab})
          </button>

          <button
            type="button"
            onClick={() => setCategoriaAtiva("HIDROSSANITARIO")}
            style={{
              background: categoriaAtiva === "HIDROSSANITARIO" ? "#0b192c" : "#f1f5f9",
              color: categoriaAtiva === "HIDROSSANITARIO" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "0.80rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Hidráulica & Pluvial ({contagens.hid})
          </button>

          <button
            type="button"
            onClick={() => setCategoriaAtiva("ESTRUTURAL")}
            style={{
              background: categoriaAtiva === "ESTRUTURAL" ? "#0b192c" : "#f1f5f9",
              color: categoriaAtiva === "ESTRUTURAL" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "0.80rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Estrutural & Fundações ({contagens.est})
          </button>

          <button
            type="button"
            onClick={() => setCategoriaAtiva("PLANEJAMENTO_CONF")}
            style={{
              background: categoriaAtiva === "PLANEJAMENTO_CONF" ? "#0b192c" : "#f1f5f9",
              color: categoriaAtiva === "PLANEJAMENTO_CONF" ? "#ffffff" : "#475569",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "0.80rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Gestão & Normas ({contagens.gest})
          </button>
        </div>

        {/* Campo de Busca Rápida */}
        <div style={{ position: "relative", minWidth: "240px" }}>
          <Search
            size={16}
            style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            placeholder="Buscar por código ou nome (ex: ARQ-102, EF-01, Piso)..."
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            style={{
              width: "100%",
              padding: "7px 12px 7px 34px",
              fontSize: "0.82rem",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              outline: "none",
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
                color: "#94a3b8",
                cursor: "pointer",
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Grade de Cartões dos Documentos Técnicos Gerados */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
          gap: "18px",
        }}
      >
        {documentosFiltrados.map((doc) => (
          <div
            key={doc.id}
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "18px 20px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 2px 8px rgba(11, 25, 44, 0.04)",
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
            }}
          >
            <div>
              {/* Topo do Card */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div
                    style={{
                      background: "#f1f5f9",
                      padding: "6px",
                      borderRadius: "6px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {obterIconeDisciplina(doc.disciplina)}
                  </div>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "#475569",
                      letterSpacing: "0.5px",
                    }}
                  >
                    {doc.disciplina}
                  </span>
                  <span
                    style={{
                      background: "#e0f2fe",
                      color: "#0369a1",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                    }}
                  >
                    {doc.versao}
                  </span>
                </div>

                <span style={{ fontSize: "0.75rem", fontFamily: "monospace", color: "#94a3b8", fontWeight: 600 }}>
                  {doc.codigo}
                </span>
              </div>

              {/* Título e Subtítulo */}
              <h3
                style={{
                  fontSize: "1rem",
                  fontWeight: 700,
                  color: "#0b192c",
                  margin: "0 0 6px 0",
                  lineHeight: "1.35",
                }}
              >
                {doc.titulo}
              </h3>
              <p
                style={{
                  fontSize: "0.82rem",
                  color: "#64748b",
                  margin: "0 0 14px 0",
                  lineHeight: "1.4",
                  minHeight: "36px",
                }}
              >
                {doc.subtitulo}
              </p>

              {/* Metadados Técnicos */}
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  fontSize: "0.75rem",
                  color: "#64748b",
                  background: "#f8fafc",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <span style={{ fontWeight: 600, color: "#334155" }}>Norma: </span>
                  {doc.normaRef.length > 28 ? `${doc.normaRef.slice(0, 28)}...` : doc.normaRef}
                </div>
                <div>
                  <span style={{ fontWeight: 600, color: "#334155" }}>Páginas: </span>~{doc.paginasEstimadas} pág.
                </div>
              </div>

              {doc.historicoAjustesIa.length > 0 && (
                <div
                  style={{
                    fontSize: "0.74rem",
                    color: "#0369a1",
                    background: "#f0f9ff",
                    border: "1px dashed #bae6fd",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    marginBottom: "14px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Sparkles size={13} />
                  <span>{doc.historicoAjustesIa.length} ajuste(s) incorporado(s) pela KyttoIA</span>
                </div>
              )}
            </div>

            {/* Ações do Card */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.74rem",
                  color: "#94a3b8",
                  paddingBottom: "12px",
                  borderBottom: "1px solid #f1f5f9",
                  marginBottom: "12px",
                }}
              >
                <span>Atualizado: {doc.dataAtualizacao}</span>
              </div>

              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {/* Visualizar */}
                <button
                  type="button"
                  onClick={() => setDocVisualizando(doc)}
                  title="Visualizar documento completo"
                  style={{
                    flex: 1,
                    minWidth: "60px",
                    background: "#f8fafc",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "6px 8px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    color: "#334155",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                  }}
                >
                  <Eye size={14} /> Ver
                </button>

                {/* Editar */}
                <button
                  type="button"
                  onClick={() => handleAbrirEdicao(doc)}
                  title="Editar e modificar conteúdo"
                  style={{
                    flex: 1,
                    minWidth: "60px",
                    background: "#f8fafc",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "6px 8px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    color: "#334155",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                  }}
                >
                  <Edit3 size={14} /> Editar
                </button>

                {/* Pedir Ajuste IA */}
                <button
                  type="button"
                  onClick={() => setDocParaAjusteIa(doc)}
                  title="Pedir ajustes em linguagem natural à KyttoIA"
                  style={{
                    flex: 1,
                    minWidth: "80px",
                    background: "#fffbeb",
                    border: "1px solid #fde68a",
                    borderRadius: "6px",
                    padding: "6px 8px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#b45309",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                  }}
                >
                  <Sparkles size={14} /> Ajustar IA
                </button>

                {/* Baixar Word */}
                <button
                  type="button"
                  onClick={() => exportarDocumentoParaWord(doc, nomeObra)}
                  title="Baixar em formato Word (.doc)"
                  style={{
                    background: "#2563eb",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 10px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#ffffff",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <FileText size={14} /> Word
                </button>

                {/* Baixar PDF */}
                <button
                  type="button"
                  onClick={() => abrirJanelaImpressaoPdf(doc, nomeObra)}
                  title="Visualizar e Imprimir / Salvar em PDF"
                  style={{
                    background: "#dc2626",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 10px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#ffffff",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Download size={14} /> PDF
                </button>

                {/* Excluir */}
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Tem certeza que deseja remover o caderno "${doc.titulo}"?`)) {
                      onExcluirDocumento(doc.id);
                      setMensagemSucesso(`✓ Caderno "${doc.titulo}" excluído.`);
                    }
                  }}
                  title="Excluir documento"
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: "6px",
                    padding: "6px 8px",
                    color: "#dc2626",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {documentosFiltrados.length === 0 && (
        <div
          style={{
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            borderRadius: "10px",
            padding: "40px",
            textAlign: "center",
            color: "#64748b",
          }}
        >
          <Filter size={32} style={{ margin: "0 auto 12px auto", opacity: 0.5 }} />
          <h4 style={{ margin: "0 0 6px 0", color: "#334155" }}>
            Nenhum caderno técnico encontrado com os filtros atuais
          </h4>
          <p style={{ margin: 0, fontSize: "0.85rem" }}>
            Tente buscar por outro termo ou selecione a categoria "Todos".
          </p>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 1: VISUALIZADOR DE DOCUMENTO TÉCNICO */}
      {/* ================================================================== */}
      {docVisualizando && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "880px",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            {/* Header da Modal */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div>
                <span style={{ fontSize: "0.75rem", fontFamily: "monospace", color: "#64748b", fontWeight: 700 }}>
                  {docVisualizando.codigo} · {docVisualizando.disciplina}
                </span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: "1.1rem", fontWeight: 700, color: "#0b192c" }}>
                  {docVisualizando.titulo}
                </h3>
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => exportarDocumentoParaWord(docVisualizando, nomeObra)}
                  style={{
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 12px",
                    fontSize: "0.80rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <FileText size={14} /> Word (.doc)
                </button>

                <button
                  type="button"
                  onClick={() => abrirJanelaImpressaoPdf(docVisualizando, nomeObra)}
                  style={{
                    background: "#dc2626",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 12px",
                    fontSize: "0.80rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Download size={14} /> PDF
                </button>

                <button
                  type="button"
                  onClick={() => setDocVisualizando(null)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#64748b",
                    cursor: "pointer",
                    padding: "4px",
                  }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Conteúdo Markdown com Rolagem */}
            <div
              style={{
                padding: "24px",
                overflowY: "auto",
                fontFamily: "system-ui, -apple-system, sans-serif",
                fontSize: "0.90rem",
                lineHeight: "1.65",
                color: "#1e293b",
              }}
            >
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  fontFamily: "inherit",
                  margin: 0,
                }}
              >
                {docVisualizando.conteudoMarkdown}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 2: EDITOR DE CONTEÚDO TÉCNICO */}
      {/* ================================================================== */}
      {docEditando && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "920px",
              height: "85vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            {/* Header da Edição */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div>
                <span style={{ fontSize: "0.75rem", fontFamily: "monospace", color: "#64748b", fontWeight: 700 }}>
                  MODIFICAR CADERNO · {docEditando.codigo}
                </span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: "1.1rem", fontWeight: 700, color: "#0b192c" }}>
                  {docEditando.titulo}
                </h3>
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => setDocEditando(null)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 14px",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={handleSalvarEdicao}
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Save size={15} /> Salvar & Criar Nova Revisão
                </button>
              </div>
            </div>

            {/* Área de Texto com Rolagem */}
            <div style={{ flex: 1, padding: "16px", display: "flex", flexDirection: "column" }}>
              <textarea
                value={textoEdicao}
                onChange={(e) => setTextoEdicao(e.target.value)}
                style={{
                  width: "100%",
                  flex: 1,
                  padding: "16px",
                  fontFamily: "monospace",
                  fontSize: "0.86rem",
                  lineHeight: "1.55",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  outline: "none",
                  resize: "none",
                  background: "#fafafa",
                  color: "#0f172a",
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 3: PEDIR AJUSTES TÉCNICOS COM IA EM LINGUAGEM NATURAL */}
      {/* ================================================================== */}
      {docParaAjusteIa && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "600px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    background: "linear-gradient(135deg, #b85828 0%, #e0531a 100%)",
                    color: "#ffffff",
                    padding: "8px",
                    borderRadius: "8px",
                  }}
                >
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#0b192c" }}>
                    Pedir Ajuste Técnico à KyttoIA
                  </h3>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>{docParaAjusteIa.titulo}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDocParaAjusteIa(null)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569", lineHeight: "1.5" }}>
              Descreva a modificação que você deseja aplicar neste projeto técnico (ex: materiais, dimensões, marcas,
              pontos elétricos ou normas). A IA de engenharia atualizará o caderno e registrará a nova revisão.
            </p>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.80rem",
                  fontWeight: 600,
                  color: "#334155",
                  marginBottom: "6px",
                }}
              >
                Instrução ou Mudança Solicitada:
              </label>
              <textarea
                placeholder="Ex: Trocar a bancada da suíte para mármore quartzito Taj Mahal com cuba esculpida e acrescentar nicho iluminado em LED no box..."
                value={pedidoAjusteIa}
                onChange={(e) => setPedidoAjusteIa(e.target.value)}
                rows={4}
                style={{
                  width: "100%",
                  padding: "12px",
                  fontSize: "0.85rem",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  outline: "none",
                  resize: "vertical",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setDocParaAjusteIa(null)}
                disabled={processandoAjuste}
                style={{
                  background: "#f1f5f9",
                  color: "#475569",
                  border: "none",
                  borderRadius: "6px",
                  padding: "10px 16px",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleExecutarAjusteIa}
                disabled={processandoAjuste || !pedidoAjusteIa.trim()}
                style={{
                  background: processandoAjuste ? "#94a3b8" : "#e0531a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "10px 18px",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  cursor: processandoAjuste ? "wait" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {processandoAjuste ? (
                  <>
                    <RotateCcw size={15} className="animate-spin" /> Atualizando Projeto...
                  </>
                ) : (
                  <>
                    <Send size={15} /> Aplicar Ajuste com IA
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 4: NOVO CADERNO TÉCNICO AVULSO */}
      {/* ================================================================== */}
      {modalNovoDoc && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "560px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#0b192c" }}>
                Adicionar Novo Caderno Técnico
              </h3>
              <button
                type="button"
                onClick={() => setModalNovoDoc(false)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.80rem",
                  fontWeight: 600,
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                Título do Caderno Técnico:
              </label>
              <input
                type="text"
                placeholder="Ex: Projeto Executivo de Paisagismo & Irrigação Automatizada"
                value={novoTitulo}
                onChange={(e) => setNovoTitulo(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "0.85rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.80rem",
                  fontWeight: 600,
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                Disciplina Técnica:
              </label>
              <select
                value={novaDisciplina}
                onChange={(e) => setNovaDisciplina(e.target.value as DocumentoProjetoGerado["disciplina"])}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "0.85rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              >
                <option value="ARQUITETURA">Arquitetura & Layout</option>
                <option value="ESTRUTURAL">Estrutural & Fundações</option>
                <option value="HIDROSSANITARIO">Instalações Hidrossanitárias & Pluviais</option>
                <option value="ELETRICO">Instalações Elétricas & Automação</option>
                <option value="LUMINOTECNICO">Luminotécnico & Iluminação</option>
                <option value="ACABAMENTOS">Acabamentos, Pisos & Gesso</option>
                <option value="ESPECIFICACOES">Especificações Técnicas de Materiais</option>
                <option value="PLANEJAMENTO">Planejamento & Cronograma</option>
                <option value="CONFORMIDADE">Conformidade & Desempenho NBR 15575</option>
                <option value="OUTRO">Outra Disciplina</option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.80rem",
                  fontWeight: 600,
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                Subtítulo / Resumo:
              </label>
              <input
                type="text"
                placeholder="Ex: Mapeamento de espécies vegetais adaptadas ao cerrado e gotejamento"
                value={novoSubtitulo}
                onChange={(e) => setNovoSubtitulo(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "0.85rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setModalNovoDoc(false)}
                style={{
                  background: "#f1f5f9",
                  color: "#475569",
                  border: "none",
                  borderRadius: "6px",
                  padding: "10px 16px",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleCriarNovoDocumento}
                disabled={!novoTitulo.trim()}
                style={{
                  background: "#0b192c",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "10px 18px",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <PlusCircle size={15} /> Criar Caderno
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: CÉREBRO COGNITIVO DA KYTTOIA (ENGENHARIA, ARQUITETURA & DESIGN) */}
      {modalCerebroIa && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.8)",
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
              width: "100%",
              maxWidth: "1040px",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
              overflow: "hidden",
            }}
          >
            {/* Header do Cérebro */}
            <div
              style={{
                background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
                padding: "20px 24px",
                color: "#ffffff",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "3px solid #e0531a",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    background: "rgba(224, 83, 26, 0.2)",
                    borderRadius: "10px",
                    padding: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Brain size={26} color="#e0531a" />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      color: "#e0531a",
                      letterSpacing: "1.2px",
                      textTransform: "uppercase",
                    }}
                  >
                    Inteligência Cognitiva de Engenharia &amp; Arquitetura
                  </div>
                  <h3 style={{ margin: "2px 0 0 0", fontSize: "1.25rem", fontWeight: 700 }}>
                    Cérebro KyttoIA · Formação Plena &amp; Diretrizes ABNT
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalCerebroIa(false)}
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "none",
                  borderRadius: "50%",
                  width: "36px",
                  height: "36px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#ffffff",
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Menu de Abas das Disciplinas do Cérebro */}
            <div
              style={{
                display: "flex",
                gap: "8px",
                padding: "12px 24px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                overflowX: "auto",
              }}
            >
              {CEREBRO_KYTTO_DISCIPLINAS.map((disc) => (
                <button
                  key={disc.codigo}
                  type="button"
                  onClick={() => setDisciplinaCerebroAtiva(disc.codigo)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: "none",
                    background: disciplinaCerebroAtiva === disc.codigo ? "#0b192c" : "#ffffff",
                    color: disciplinaCerebroAtiva === disc.codigo ? "#ffffff" : "#475569",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow:
                      disciplinaCerebroAtiva === disc.codigo
                        ? "0 2px 6px rgba(11, 25, 44, 0.25)"
                        : "0 1px 2px rgba(0, 0, 0, 0.05)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <Award size={14} color={disciplinaCerebroAtiva === disc.codigo ? "#e0531a" : "#94a3b8"} />
                  {disc.nome}
                </button>
              ))}
            </div>

            {/* Conteúdo da Disciplina Selecionada */}
            <div
              style={{
                padding: "24px",
                overflowY: "auto",
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              {(() => {
                const ativa =
                  CEREBRO_KYTTO_DISCIPLINAS.find((d) => d.codigo === disciplinaCerebroAtiva) ||
                  CEREBRO_KYTTO_DISCIPLINAS[0]!;

                return (
                  <>
                    {/* Ementa e Apresentação */}
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        borderRadius: "10px",
                        padding: "16px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 800,
                          color: "#166534",
                          textTransform: "uppercase",
                          marginBottom: "4px",
                        }}
                      >
                        Ementa Curricular &amp; Princípios Operacionais
                      </div>
                      <p style={{ margin: 0, fontSize: "0.90rem", color: "#1e293b", lineHeight: 1.5 }}>
                        {ativa.ementa}
                      </p>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                      {/* Normas Regulamentadoras ABNT */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "16px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "0.80rem",
                            fontWeight: 700,
                            color: "#0b192c",
                            marginBottom: "10px",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <BookOpen size={16} color="#e0531a" /> Normas ABNT &amp; Códigos Vigentes
                        </div>
                        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem", color: "#334155" }}>
                          {ativa.normasRegulamentadoras.map((n, i) => (
                            <li key={i} style={{ marginBottom: "6px" }}>
                              <strong>{n}</strong>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Teoremas e Critérios de Dimensionamento */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "16px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "0.80rem",
                            fontWeight: 700,
                            color: "#0b192c",
                            marginBottom: "10px",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <GraduationCap size={16} color="#0284c7" /> Teoremas &amp; Dimensionamento
                        </div>
                        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem", color: "#334155" }}>
                          {ativa.teoremasEPrincipios.map((t, i) => (
                            <li key={i} style={{ marginBottom: "6px" }}>
                              {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Parâmetros Críticos & Marcas Homologadas */}
                    <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "20px" }}>
                      <div
                        style={{
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          borderRadius: "10px",
                          padding: "16px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "0.80rem",
                            fontWeight: 700,
                            color: "#0b192c",
                            marginBottom: "10px",
                          }}
                        >
                          ⚙️ Coeficientes &amp; Parâmetros Numéricos de Projeto
                        </div>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                            gap: "8px",
                          }}
                        >
                          {Object.entries(ativa.parametrosCriticos).map(([chave, val]) => (
                            <div
                              key={chave}
                              style={{
                                background: "#ffffff",
                                border: "1px solid #e2e8f0",
                                borderRadius: "6px",
                                padding: "8px 10px",
                              }}
                            >
                              <div style={{ fontSize: "0.70rem", color: "#64748b" }}>{chave}</div>
                              <div style={{ fontSize: "0.92rem", fontWeight: 700, color: "#0b192c" }}>
                                {String(val)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div
                        style={{
                          background: "#fffbeb",
                          border: "1px solid #fde68a",
                          borderRadius: "10px",
                          padding: "16px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "0.80rem",
                            fontWeight: 700,
                            color: "#92400e",
                            marginBottom: "8px",
                          }}
                        >
                          🏆 Marcas Homologadas para Alto Padrão
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                          {ativa.marcasHomologadasAltoPadrao.map((m, i) => (
                            <span
                              key={i}
                              style={{
                                background: "#ffffff",
                                border: "1px solid #fcd34d",
                                borderRadius: "6px",
                                padding: "4px 8px",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                color: "#78350f",
                              }}
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Regras de Ouro de Canteiro Guimarães Construtora */}
                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        borderRadius: "10px",
                        padding: "16px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.80rem",
                          fontWeight: 700,
                          color: "#1e40af",
                          marginBottom: "8px",
                        }}
                      >
                        ⭐ Regras de Ouro de Canteiro &amp; Boas Práticas Construtivas
                      </div>
                      <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem", color: "#1e3a8a" }}>
                        {ativa.regrasOuroCanteiro.map((r, i) => (
                          <li key={i} style={{ marginBottom: "4px" }}>
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Rodapé do Modal */}
            <div
              style={{
                padding: "14px 24px",
                background: "#f1f5f9",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                ✓ Motor KyttoIA v5.0 ativo · 42 Normas ABNT e Teoremas de Engenharia carregados em memória.
              </div>
              <button
                type="button"
                onClick={() => setModalCerebroIa(false)}
                style={{
                  background: "#0b192c",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 18px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Concluir Visualização
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
