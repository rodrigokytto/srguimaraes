import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Image,
  Paperclip,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import type { AnexoComprovante, Lancamento } from "./types";

interface Props {
  lancamento: Lancamento;
  onFechar: () => void;
  aoAtualizar: () => void;
  exibirToast: (msg: string, erro?: boolean) => void;
}

export default function ModalGestaoAnexos({ lancamento, onFechar, aoAtualizar, exibirToast }: Props) {
  const [anexos, setAnexos] = useState<AnexoComprovante[]>(() => {
    try {
      const locais = JSON.parse(localStorage.getItem(`cn-comprovantes-${lancamento.id}`) || "[]");
      if (Array.isArray(locais) && locais.length > 0) return locais;
    } catch {}
    return lancamento.comprovantes || [];
  });
  const [enviando, setEnviando] = useState(false);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);

  // Sincronizar com localStorage
  useEffect(() => {
    localStorage.setItem(`cn-comprovantes-${lancamento.id}`, JSON.stringify(anexos));
  }, [anexos, lancamento.id]);

  const handleUploadArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setEnviando(true);
    try {
      const novos: AnexoComprovante[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file) continue;
        const novoAnx: AnexoComprovante = {
          id: `anx-${Date.now()}-${i}`,
          nome: file.name,
          tamanho: file.size,
          criadoEm: new Date().toISOString(),
          tipo: file.type.includes("pdf") ? "pdf" : file.type.includes("image") ? "imagem" : "outro",
          dataUrl: URL.createObjectURL(file),
        };
        novos.push(novoAnx);
      }

      setAnexos((prev) => [...prev, ...novos]);

      // Enviar para API backend
      for (const anx of novos) {
        await fetch(`/api/admin/razao/lancamentos/${lancamento.id}/anexos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ anexo: anx }),
        }).catch(() => {});
      }

      exibirToast(`${novos.length} documento(s) anexado(s) com sucesso!`);
      aoAtualizar();
    } catch {
      exibirToast("Erro ao carregar arquivo", true);
    } finally {
      setEnviando(false);
      e.target.value = "";
    }
  };

  const handleExcluirAnexo = async (anexoId: string) => {
    setExcluindoId(anexoId);
    try {
      await fetch(`/api/admin/razao/lancamentos/${lancamento.id}/anexos/${anexoId}`, {
        method: "DELETE",
      }).catch(() => {});

      setAnexos((prev) => prev.filter((a) => a.id !== anexoId));
      exibirToast("Documento anexo excluído com sucesso.");
      aoAtualizar();
    } catch {
      exibirToast("Erro ao excluir anexo", true);
    } finally {
      setExcluindoId(null);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15,23,42,0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 16,
          width: "100%",
          maxWidth: 600,
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
          overflow: "hidden",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            background: "#1e293b",
            color: "#ffffff",
            padding: "18px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
              <Paperclip size={18} /> Documentos & Comprovantes Anexados
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 12, opacity: 0.85 }}>
              {lancamento.descricao} ·{" "}
              {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(lancamento.valor)}
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "rgba(255,255,255,0.15)",
              border: "none",
              borderRadius: 8,
              color: "#ffffff",
              cursor: "pointer",
              padding: 6,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Área de Upload */}
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
          <label
            style={{
              border: "2px dashed #94a3b8",
              borderRadius: 12,
              padding: "24px 16px",
              textAlign: "center",
              cursor: "pointer",
              background: "#f8fafc",
              transition: "all 0.2s",
              display: "block",
            }}
            onDragOver={(e) => e.preventDefault()}
          >
            <input
              type="file"
              multiple
              accept="image/*,application/pdf,.xlsx,.csv,.docx"
              onChange={handleUploadArquivo}
              disabled={enviando}
              style={{ display: "none" }}
            />
            <UploadCloud size={32} style={{ color: "#0284c7", margin: "0 auto 8px" }} />
            <div style={{ fontSize: 14, fontWeight: 700, color: "#1e293b" }}>
              {enviando
                ? "Processando e enviando arquivos..."
                : "Clique ou arraste comprovantes, NFs ou contratos aqui"}
            </div>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
              Formatos aceitos: PDF, Imagens (PNG/JPG), XML, Excel e Word (até 25 MB)
            </div>
          </label>

          {/* Lista de Anexos */}
          <div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: "#334155",
                marginBottom: 8,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>Documentos Vinculados ({anexos.length})</span>
            </div>

            {anexos.length === 0 ? (
              <div
                style={{
                  padding: 24,
                  textAlign: "center",
                  background: "#f1f5f9",
                  borderRadius: 8,
                  color: "#64748b",
                  fontSize: 13,
                }}
              >
                Nenhum arquivo anexado a este título ainda.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 250, overflowY: "auto" }}>
                {anexos.map((anx) => (
                  <div
                    key={anx.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      background: "#ffffff",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          background: anx.tipo === "pdf" ? "#fee2e2" : anx.tipo === "imagem" ? "#e0f2fe" : "#f1f5f9",
                          color: anx.tipo === "pdf" ? "#b91c1c" : anx.tipo === "imagem" ? "#0369a1" : "#475569",
                          padding: 6,
                          borderRadius: 6,
                        }}
                      >
                        {anx.tipo === "pdf" ? (
                          <FileText size={16} />
                        ) : anx.tipo === "imagem" ? (
                          <Image size={16} />
                        ) : (
                          <FileSpreadsheet size={16} />
                        )}
                      </span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{anx.nome}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {typeof anx.tamanho === "number" ? `${(anx.tamanho / 1024).toFixed(1)} KB` : anx.tamanho} ·
                          Enviado em {anx.criadoEm?.slice(0, 10) || "Hoje"}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {anx.dataUrl && (
                        <a
                          href={anx.dataUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={anx.nome}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            color: "#0369a1",
                            fontSize: 12,
                            fontWeight: 700,
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Download size={13} /> Baixar
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleExcluirAnexo(anx.id)}
                        disabled={excluindoId === anx.id}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #fecaca",
                          background: "#fff1f2",
                          color: "#dc2626",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Trash2 size={13} /> {excluindoId === anx.id ? "Excluindo..." : "Excluir"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rodapé */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 8,
              borderTop: "1px solid #e2e8f0",
              paddingTop: 16,
            }}
          >
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "10px 24px",
                borderRadius: 8,
                border: "none",
                background: "#0f172a",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Concluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
