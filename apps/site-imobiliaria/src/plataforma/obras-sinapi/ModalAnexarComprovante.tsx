import { CheckCircle2, FileText, Paperclip, Trash2, Upload, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { ComprovanteAnexo, TituloContasPagarObra, TituloContasReceberObra } from "./tiposObrasSinapi";

interface Props {
  titulo: TituloContasPagarObra | TituloContasReceberObra;
  tipo: "pagar" | "receber";
  onSalvarComprovante: (comprovante: ComprovanteAnexo) => void;
  onExcluirComprovante?: (comprovanteId: string) => void;
  onFechar: () => void;
  onExibirToast: (mensagem: string) => void;
}

export default function ModalAnexarComprovante({
  titulo,
  tipo,
  onSalvarComprovante,
  onExcluirComprovante,
  onFechar,
  onExibirToast,
}: Props) {
  const [nomeArquivo, setNomeArquivo] = useState("");
  const [categoria, setCategoria] = useState<ComprovanteAnexo["categoria"]>(
    tipo === "pagar" ? "comprovante_pix" : "comprovante_pix",
  );
  const [arquivoCarregado, setArquivoCarregado] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [arrastando, setArrastando] = useState(false);

  const comprovantesExistentes = titulo.comprovantes || [];
  const favorecidoOuCliente = "favorecido" in titulo ? titulo.favorecido : titulo.clienteSacado;

  const handleArquivoSelecionado = (file: File) => {
    setArquivoCarregado(file);
    setNomeArquivo(file.name);
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeArquivo.trim()) return;

    const tamanhoKb = arquivoCarregado ? Math.round(arquivoCarregado.size / 1024) : 480;
    const novoComprovante: ComprovanteAnexo = {
      id: `cmp-${Date.now()}`,
      nome: nomeArquivo.trim(),
      tamanhoKb,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      tipoMime: arquivoCarregado?.type || "application/pdf",
      urlPreview: previewUrl,
      categoria,
    };

    onSalvarComprovante(novoComprovante);
    onExibirToast(
      `✓ Comprovante "${novoComprovante.nome}" anexado com sucesso ao documento ${titulo.numeroDocumento}!`,
    );
    setNomeArquivo("");
    setArquivoCarregado(null);
    setPreviewUrl("");
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.65)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          maxWidth: 580,
          width: "100%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO */}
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
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: tipo === "pagar" ? "#fff7ed" : "#f0fdf4",
                border: `1px solid ${tipo === "pagar" ? "#fed7aa" : "#bbf7d0"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: tipo === "pagar" ? "#e0531a" : "#16a34a",
              }}
            >
              <Paperclip size={18} />
            </div>
            <div>
              <strong style={{ fontSize: 16, color: "#0f172a", display: "block" }}>
                Anexar Comprovante & Evidência Financeira
              </strong>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                {tipo === "pagar" ? "Contas a Pagar" : "Contas a Receber"} · Título:{" "}
                <strong>{titulo.numeroDocumento}</strong>
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#64748b",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CORPO ROLÁVEL */}
        <div style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
          {/* CARD DE DETALHES DO TÍTULO */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: "12px 16px",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
              fontSize: 12,
            }}
          >
            <div>
              <span style={{ color: "#64748b", display: "block" }}>
                {tipo === "pagar" ? "Favorecido / Fornecedor:" : "Cliente / Sacado:"}
              </span>
              <strong style={{ color: "#0f172a", fontSize: 13 }}>{favorecidoOuCliente}</strong>
            </div>
            <div>
              <span style={{ color: "#64748b", display: "block" }}>Valor Líquido:</span>
              <strong style={{ color: tipo === "pagar" ? "#e0531a" : "#16a34a", fontSize: 14 }}>
                {titulo.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </strong>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <span style={{ color: "#64748b" }}>Descrição: </span>
              <span style={{ color: "#334155" }}>{titulo.descricao}</span>
            </div>
          </div>

          {/* LISTA DE COMPROVANTES JÁ ANEXADOS */}
          {comprovantesExistentes.length > 0 && (
            <div>
              <strong style={{ fontSize: 13, color: "#0f172a", display: "block", marginBottom: 8 }}>
                Comprovantes Anexados ({comprovantesExistentes.length})
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {comprovantesExistentes.map((cmp) => (
                  <div
                    key={cmp.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <CheckCircle2 size={16} color="#16a34a" />
                      <div>
                        <strong style={{ color: "#166534", display: "block" }}>{cmp.nome}</strong>
                        <span style={{ fontSize: 10, color: "#15803d" }}>
                          {cmp.tamanhoKb} KB · {cmp.dataUpload} · {cmp.categoria.replace("_", " ").toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => onExibirToast(`Visualizando arquivo comprovante "${cmp.nome}"`)}
                        style={{
                          padding: "4px 8px",
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                          color: "#334155",
                        }}
                      >
                        Visualizar
                      </button>
                      {onExcluirComprovante && (
                        <button
                          type="button"
                          onClick={() => onExcluirComprovante(cmp.id)}
                          style={{
                            padding: "4px 6px",
                            background: "#fee2e2",
                            border: "1px solid #fecaca",
                            borderRadius: 4,
                            cursor: "pointer",
                            color: "#dc2626",
                          }}
                          title="Remover este comprovante"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FORMULÁRIO DE NOVO ANEXO */}
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <strong style={{ fontSize: 13, color: "#0f172a" }}>Adicionar Novo Arquivo Comprovante</strong>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Tipo do Documento
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as any)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              >
                <option value="comprovante_pix">🏦 Comprovante PIX Autenticado (Banco)</option>
                <option value="comprovante_ted">🏦 Comprovante Transferência TED / TEF</option>
                <option value="comprovante_boleto">📄 Comprovante Quitação de Boleto Bancário</option>
                <option value="nota_fiscal">🧾 Nota Fiscal Eletrônica (NF-e / NFS-e)</option>
                <option value="recibo">📝 Recibo Comercial Assinado / Chaveiro</option>
                <option value="laudo">🧪 Laudo Técnico / Relatório Fotográfico</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Identificação do Arquivo
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Comprovante_PIX_Quitação_Obra_04.pdf"
                value={nomeArquivo}
                onChange={(e) => setNomeArquivo(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            {/* ÁREA DE DRAG AND DROP / INPUT FILE */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setArrastando(true);
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={(e) => {
                e.preventDefault();
                setArrastando(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleArquivoSelecionado(file);
              }}
              style={{
                border: `2px dashed ${arrastando ? "#e0531a" : "#cbd5e1"}`,
                borderRadius: 8,
                padding: "20px 14px",
                textAlign: "center",
                background: arrastando ? "#fff7ed" : "#f8fafc",
                transition: "all 0.2s",
                position: "relative",
              }}
            >
              <Upload size={28} color={arrastando ? "#e0531a" : "#94a3b8"} style={{ margin: "0 auto 8px" }} />
              <div style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>
                Arraste o comprovante bancário ou clique abaixo
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                Suporta PDF, JPG, PNG, WEBP, XML até 20MB
              </div>

              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.xml,.zip"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleArquivoSelecionado(file);
                }}
                style={{ marginTop: 10, fontSize: 12 }}
              />

              {arquivoCarregado && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "8px 12px",
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    borderRadius: 6,
                    fontSize: 12,
                    color: "#065f46",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <FileText size={16} /> Arquivo selecionado: <strong>{arquivoCarregado.name}</strong> (
                  {(arquivoCarregado.size / 1024).toFixed(0)} KB)
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={onFechar}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={!nomeArquivo.trim()}
                style={{
                  padding: "8px 18px",
                  borderRadius: 6,
                  border: "none",
                  background: tipo === "pagar" ? "#e0531a" : "#16a34a",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: nomeArquivo.trim() ? "pointer" : "not-allowed",
                  opacity: nomeArquivo.trim() ? 1 : 0.6,
                }}
              >
                ✓ Salvar & Vincular Comprovante
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
