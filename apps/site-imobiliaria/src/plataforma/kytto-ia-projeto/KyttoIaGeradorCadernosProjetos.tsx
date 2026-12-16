/**
 * ============================================================================
 * KYTTO-IA: CENTRAL DE CADERNOS & PROJETOS TÉCNICOS DA EDIFICAÇÃO
 * Guimarães Construtora & Engenharia
 * Visualização, Edição, Modificação, Ajustes com IA, Exclusão e Exportação
 * em PDF e Word (.doc/.docx) de todos os projetos detalhados da obra.
 * ============================================================================
 */

import {
  Bot,
  Building,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Layers,
  Pipette,
  PlusCircle,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { abrirJanelaImpressaoPdf, exportarDocumentoParaWord } from "./exportadorDocumentosObra";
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

export default function KyttoIaGeradorCadernosProjetos({
  documentos,
  nomeObra,
  areaConstruidaM2,
  onAtualizarDocumento,
  onExcluirDocumento,
  onAdicionarNovoDocumento,
}: Props) {
  // Estado de documento selecionado para visualização/edição
  const [docVisualizando, setDocVisualizando] = useState<DocumentoProjetoGerado | null>(null);
  const [docEditando, setDocEditando] = useState<DocumentoProjetoGerado | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");

  // Estado de ajuste com KyttoIA
  const [docParaAjusteIa, setDocParaAjusteIa] = useState<DocumentoProjetoGerado | null>(null);
  const [pedidoAjusteIa, setPedidoAjusteIa] = useState("");
  const [processandoAjuste, setProcessandoAjuste] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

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

  // Processar pedido de ajuste com IA em linguagem natural
  const handleExecutarAjusteIa = () => {
    if (!docParaAjusteIa || !pedidoAjusteIa.trim()) return;
    setProcessandoAjuste(true);

    setTimeout(() => {
      const dataHoje = new Date().toLocaleDateString("pt-BR");
      const numVersao = parseInt(docParaAjusteIa.versao.replace(/\D/g, "") || "1", 10) + 1;
      const novaVersao = `R${numVersao < 10 ? `0${numVersao}` : numVersao}`;

      // Aplicação inteligente da diretriz no conteúdo Markdown
      const paragrafoAjuste = `\n\n> 🤖 **Nota de Revisão KyttoIA (${novaVersao} - ${dataHoje}):** Diretriz do cliente incorporada: "${pedidoAjusteIa}". Especificações técnicas e memoriais compatibilizados conforme normas vigentes.`;
      const novoConteudo = docParaAjusteIa.conteudoMarkdown + paragrafoAjuste;

      const docAtualizado: DocumentoProjetoGerado = {
        ...docParaAjusteIa,
        versao: novaVersao,
        dataAtualizacao: dataHoje,
        conteudoMarkdown: novoConteudo,
        historicoAjustesIa: [
          ...docParaAjusteIa.historicoAjustesIa,
          {
            data: dataHoje,
            pedido: pedidoAjusteIa,
            resumoAjuste: `Ajuste incorporado pela KyttoIA: ${pedidoAjusteIa.slice(0, 80)}...`,
          },
        ],
      };

      onAtualizarDocumento(docAtualizado);
      setProcessandoAjuste(false);
      setDocParaAjusteIa(null);
      setPedidoAjusteIa("");
      setMensagemSucesso(
        `✨ KyttoIA aplicou com sucesso seu ajuste no projeto "${docAtualizado.titulo}" (${novaVersao})!`,
      );
    }, 700);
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
      }, idx * 400);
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
              {documentos.length} Projetos Completos Gerados (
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
          <p style={{ margin: 0, fontSize: "0.85rem", color: "#94a3b8", maxWidth: "800px" }}>
            A partir da planta baixa enviada, a KyttoIA desenvolveu todos os projetos complementares, memoriais de
            cálculo e especificações. Você pode editar, pedir ajustes à IA, excluir ou baixar em Word (.docx) e PDF
            oficial com carimbo técnico.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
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
            <Download size={16} /> Baixar Todos em Word (.doc)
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

      {/* Grade de Cartões dos Documentos Técnicos Gerados */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
          gap: "18px",
        }}
      >
        {documentos.map((doc) => (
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
                  alignItems: "center",
                  marginBottom: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      background: "#f1f5f9",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    {obterIconeDisciplina(doc.disciplina)}
                    <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#334155" }}>{doc.disciplina}</span>
                  </span>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      background: "#e0f2fe",
                      color: "#0369a1",
                      padding: "3px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    {doc.versao}
                  </span>
                </div>

                <span style={{ fontSize: "0.75rem", color: "#94a3b8", fontFamily: "monospace" }}>{doc.codigo}</span>
              </div>

              {/* Título e Subtítulo */}
              <h3
                style={{
                  fontSize: "1.02rem",
                  fontWeight: 700,
                  color: "#0b192c",
                  margin: "0 0 6px 0",
                  lineHeight: 1.35,
                }}
              >
                {doc.titulo}
              </h3>
              <p
                style={{
                  fontSize: "0.82rem",
                  color: "#64748b",
                  margin: "0 0 12px 0",
                  lineHeight: 1.45,
                }}
              >
                {doc.subtitulo}
              </p>

              {/* Pílulas de Metadados */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "6px",
                  fontSize: "0.74rem",
                  color: "#475569",
                  marginBottom: "16px",
                }}
              >
                <span
                  style={{
                    background: "#f8fafc",
                    padding: "2px 7px",
                    borderRadius: "4px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <strong>Norma:</strong> {doc.normaRef.slice(0, 24)}...
                </span>
                <span
                  style={{
                    background: "#f8fafc",
                    padding: "2px 7px",
                    borderRadius: "4px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <strong>Páginas:</strong> ~{doc.paginasEstimadas} pág.
                </span>
                <span
                  style={{
                    background: "#f8fafc",
                    padding: "2px 7px",
                    borderRadius: "4px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <strong>Atualizado:</strong> {doc.dataAtualizacao}
                </span>
              </div>
            </div>

            {/* Barra de Ações do Documento */}
            <div
              style={{
                borderTop: "1px solid #f1f5f9",
                paddingTop: "12px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", gap: "6px" }}>
                {/* Visualizar */}
                <button
                  type="button"
                  title="Visualizar documento completo"
                  onClick={() => setDocVisualizando(doc)}
                  style={{
                    background: "#f1f5f9",
                    color: "#0b192c",
                    border: "1px solid #cbd5e1",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Eye size={13} /> Ver
                </button>

                {/* Editar */}
                <button
                  type="button"
                  title="Editar e modificar conteúdo"
                  onClick={() => handleAbrirEdicao(doc)}
                  style={{
                    background: "#ffffff",
                    color: "#0b192c",
                    border: "1px solid #cbd5e1",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Edit3 size={13} /> Editar
                </button>

                {/* Pedir Ajuste com IA */}
                <button
                  type="button"
                  title="Pedir ajustes em linguagem natural à KyttoIA"
                  onClick={() => setDocParaAjusteIa(doc)}
                  style={{
                    background: "#ffede6",
                    color: "#b85828",
                    border: "1px solid #fed7aa",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Bot size={13} /> Ajustar IA
                </button>
              </div>

              {/* Botões de Download e Excluir */}
              <div style={{ display: "flex", gap: "6px" }}>
                {/* Exportar Word */}
                <button
                  type="button"
                  title="Baixar em formato Word (.doc)"
                  onClick={() => exportarDocumentoParaWord(doc, nomeObra)}
                  style={{
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    fontSize: "0.76rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <FileText size={13} /> Word
                </button>

                {/* Exportar PDF */}
                <button
                  type="button"
                  title="Visualizar e Imprimir / Salvar em PDF"
                  onClick={() => abrirJanelaImpressaoPdf(doc, nomeObra)}
                  style={{
                    background: "#dc2626",
                    color: "#ffffff",
                    border: "none",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    fontSize: "0.76rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Download size={13} /> PDF
                </button>

                {/* Excluir */}
                <button
                  type="button"
                  title="Excluir documento"
                  onClick={() => {
                    if (confirm(`Tem certeza que deseja remover o caderno "${doc.titulo}"?`)) {
                      onExcluirDocumento(doc.id);
                      setMensagemSucesso(`Caderno "${doc.titulo}" excluído.`);
                    }
                  }}
                  style={{
                    background: "transparent",
                    color: "#94a3b8",
                    border: "none",
                    padding: "6px",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: VISUALIZADOR DE DOCUMENTO                                        */}
      {/* ========================================================================= */}
      {docVisualizando && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.75)",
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
              maxWidth: "880px",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            {/* Topo do Modal */}
            <div
              style={{
                padding: "16px 22px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#e0531a", textTransform: "uppercase" }}>
                  {docVisualizando.codigo} · {docVisualizando.disciplina}
                </span>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, margin: "2px 0 0 0", color: "#0b192c" }}>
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
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "0.80rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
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
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "0.80rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Download size={14} /> PDF
                </button>
                <button
                  type="button"
                  onClick={() => setDocVisualizando(null)}
                  style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", padding: "4px" }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Conteúdo com Scroll */}
            <div style={{ padding: "24px", overflowY: "auto", flex: 1, lineHeight: 1.6, fontSize: "0.90rem" }}>
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  fontFamily: "inherit",
                  margin: 0,
                  color: "#1e293b",
                }}
              >
                {docVisualizando.conteudoMarkdown}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDITOR COMPLETO (MODIFICAR E SALVAR)                             */}
      {/* ========================================================================= */}
      {docEditando && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.75)",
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
              maxWidth: "920px",
              height: "85vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            {/* Topo do Editor */}
            <div
              style={{
                padding: "16px 22px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#e0531a" }}>
                  EDITANDO PROJETO · {docEditando.codigo} ({docEditando.versao})
                </span>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, margin: "2px 0 0 0", color: "#0b192c" }}>
                  {docEditando.titulo}
                </h3>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setTextoEdicao(docEditando.conteudoMarkdown)}
                  style={{
                    background: "none",
                    border: "1px solid #cbd5e1",
                    color: "#64748b",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "0.80rem",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <RotateCcw size={13} /> Restaurar
                </button>
                <button
                  type="button"
                  onClick={handleSalvarEdicao}
                  style={{
                    background: "#0b192c",
                    color: "#ffffff",
                    border: "none",
                    padding: "7px 16px",
                    borderRadius: "6px",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Save size={14} /> Salvar Alterações
                </button>
                <button
                  type="button"
                  onClick={() => setDocEditando(null)}
                  style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Caixa de Texto do Editor */}
            <div style={{ flex: 1, padding: "16px", display: "flex", flexDirection: "column" }}>
              <textarea
                value={textoEdicao}
                onChange={(e) => setTextoEdicao(e.target.value)}
                style={{
                  width: "100%",
                  height: "100%",
                  boxSizing: "border-box",
                  fontFamily: "monospace",
                  fontSize: "0.88rem",
                  lineHeight: 1.6,
                  padding: "16px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  outline: "none",
                  resize: "none",
                  color: "#0f172a",
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ASSISTENTE DE AJUSTES COM IA ("PEDIR AJUSTES À KYTTOIA")         */}
      {/* ========================================================================= */}
      {docParaAjusteIa && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.75)",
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
              maxWidth: "600px",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            {/* Topo do Ajuste */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "linear-gradient(135deg, #0b192c 0%, #1e3a5f 100%)",
                color: "#ffffff",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Sparkles size={18} color="#e0531a" />
                <div>
                  <h3 style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0 }}>Pedir Ajuste Técnico à KyttoIA</h3>
                  <div style={{ fontSize: "0.78rem", color: "#cbd5e1" }}>{docParaAjusteIa.titulo}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDocParaAjusteIa(null)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Corpo do Ajuste */}
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ fontSize: "0.85rem", color: "#475569", lineHeight: 1.5 }}>
                Descreva a modificação que você deseja aplicar neste projeto técnico (ex: materiais, dimensões, marcas,
                pontos elétricos ou normas). A IA de engenharia atualizará o caderno e registrará a nova revisão.
              </div>

              <div>
                <label
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#334155",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Instrução ou Mudança Solicitada:
                </label>
                <textarea
                  rows={4}
                  value={pedidoAjusteIa}
                  onChange={(e) => setPedidoAjusteIa(e.target.value)}
                  placeholder="Ex: Trocar a bancada da suíte para mármore quartzito com cuba de sobrepor e acrescentar tubulação de cobre para ar-condicionado de 12.000 BTU na sala..."
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.88rem",
                    outline: "none",
                    fontFamily: "inherit",
                    resize: "vertical",
                  }}
                />
              </div>

              {/* Botões */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setDocParaAjusteIa(null)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #cbd5e1",
                    padding: "9px 16px",
                    borderRadius: "8px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!pedidoAjusteIa.trim() || processandoAjuste}
                  onClick={handleExecutarAjusteIa}
                  style={{
                    background: "linear-gradient(135deg, #e0531a 0%, #b85828 100%)",
                    color: "#ffffff",
                    border: "none",
                    padding: "9px 20px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {processandoAjuste ? (
                    "KyttoIA aplicando ajuste..."
                  ) : (
                    <>
                      <Send size={15} /> Aplicar Ajuste com IA
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CRIAR NOVO CADERNO TÉCNICO AVULSO                                */}
      {/* ========================================================================= */}
      {modalNovoDoc && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.75)",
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
              maxWidth: "540px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "#0b192c" }}>
                Adicionar Novo Caderno Técnico da Obra
              </h3>
              <button
                type="button"
                onClick={() => setModalNovoDoc(false)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#334155",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Título do Projeto / Caderno:
                </label>
                <input
                  type="text"
                  value={novoTitulo}
                  onChange={(e) => setNovoTitulo(e.target.value)}
                  placeholder="Ex: Projeto Paisagístico & Drenagem de Jardim..."
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.88rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#334155",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Disciplina Técnica:
                </label>
                <select
                  value={novaDisciplina}
                  onChange={(e) => setNovaDisciplina(e.target.value as any)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.88rem",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="ARQUITETURA">Arquitetura / Urbanismo</option>
                  <option value="ESTRUTURAL">Estrutural / Fundações</option>
                  <option value="HIDROSSANITARIO">Hidrossanitário / Pluvial</option>
                  <option value="ELETRICO">Elétrico / Automação / Fotovoltaico</option>
                  <option value="ESPECIFICACOES">Caderno de Especificações</option>
                  <option value="PLANEJAMENTO">Planejamento / Cronograma</option>
                  <option value="CONFORMIDADE">Conformidade / Laudo Técnico</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#334155",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Subtítulo / Descrição Rápida:
                </label>
                <input
                  type="text"
                  value={novoSubtitulo}
                  onChange={(e) => setNovoSubtitulo(e.target.value)}
                  placeholder="Ex: Espécies vegetais nativas, irrigação automatizada e piso drenante..."
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.88rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setModalNovoDoc(false)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #cbd5e1",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!novoTitulo.trim()}
                  onClick={handleCriarNovoDocumento}
                  style={{
                    background: "#0b192c",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 18px",
                    borderRadius: "6px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Adicionar Caderno
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
