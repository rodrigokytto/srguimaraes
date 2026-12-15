import { FileSpreadsheet, Sparkles, Upload, X } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { converterLinhasEmServicos, PRESETS_IMPORTACAO_OBRAS, parsearTextoPlanilha } from "./importadorObrasPlanilha";
import type { ObraConstrucao, ServicoTecnicoObra } from "./tiposObrasSinapi";

interface Props {
  aberto: boolean;
  obraAtiva: ObraConstrucao;
  onFechar: () => void;
  onConfirmarImportacao: (
    servicos: ServicoTecnicoObra[],
    modo: "substituir_ativa" | "criar_nova",
    nomeNovaObra?: string,
  ) => void;
}

export default function ModalImportacaoPlanilha({ aberto, obraAtiva, onFechar, onConfirmarImportacao }: Props) {
  const [aba, setAba] = useState<"colar" | "arquivo" | "preset">("colar");
  const [textoColado, setTextoColado] = useState("");
  const [presetSelecionadoId, setPresetSelecionadoId] = useState(PRESETS_IMPORTACAO_OBRAS[0]!.id);
  const [modoDestino, setModoDestino] = useState<"substituir_ativa" | "criar_nova">("substituir_ativa");
  const [nomeNovaObra, setNomeNovaObra] = useState("");
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);

  // Texto efetivo a ser parseado dependendo da aba
  const textoParaParse =
    aba === "colar"
      ? textoColado
      : aba === "preset"
        ? PRESETS_IMPORTACAO_OBRAS.find((p) => p.id === presetSelecionadoId)?.csvExemplo || ""
        : textoColado;

  const linhasParseadas = useMemo(() => {
    return parsearTextoPlanilha(textoParaParse, obraAtiva.id);
  }, [textoParaParse, obraAtiva.id]);

  const totalCustoPrevisto = useMemo(() => {
    return linhasParseadas.reduce((acc, l) => acc + (l.custoTotal || 0), 0);
  }, [linhasParseadas]);

  const etapasDetectadas = useMemo(() => {
    const s = new Set<string>();
    linhasParseadas.forEach((l) => {
      if (l.etapaNome) s.add(l.etapaNome);
    });
    return Array.from(s);
  }, [linhasParseadas]);

  if (!aberto) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErroArquivo(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const conteudo = evt.target?.result as string;
      if (conteudo) {
        setTextoColado(conteudo);
        setAba("colar"); // Mostra no preview
      }
    };
    reader.onerror = () => {
      setErroArquivo("Erro ao ler o arquivo selecionado.");
    };
    reader.readAsText(file, "UTF-8");
  };

  const handleConfirmar = () => {
    if (linhasParseadas.length === 0) return;
    const servicos = converterLinhasEmServicos(linhasParseadas, obraAtiva.id);
    onConfirmarImportacao(servicos, modoDestino, nomeNovaObra || "Obra Importada SINAPI");
    onFechar();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          maxWidth: 780,
          width: "100%",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            background: "#0284c7",
            color: "#ffffff",
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FileSpreadsheet size={22} />
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Importar Dados de Obra & Planilha Técnica</h3>
              <span style={{ fontSize: 12, opacity: 0.9 }}>
                Suporta cópia direta do Excel, CSV, arquivos Caixa Econômica Federal e presets oficiais.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
          >
            <X size={20} />
          </button>
        </div>

        {/* NAVEGAÇÃO DE ABAS INTERNAS */}
        <div
          style={{ display: "flex", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", padding: "8px 20px 0" }}
        >
          <button
            type="button"
            onClick={() => setAba("colar")}
            style={{
              padding: "10px 16px",
              border: "none",
              borderBottom: aba === "colar" ? "2px solid #0284c7" : "2px solid transparent",
              background: "transparent",
              color: aba === "colar" ? "#0284c7" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            📋 Copiar & Colar do Excel
          </button>
          <button
            type="button"
            onClick={() => setAba("preset")}
            style={{
              padding: "10px 16px",
              border: "none",
              borderBottom: aba === "preset" ? "2px solid #0284c7" : "2px solid transparent",
              background: "transparent",
              color: aba === "preset" ? "#0284c7" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            ⚡ Modelos Prontos SINAPI-MT
          </button>
          <button
            type="button"
            onClick={() => setAba("arquivo")}
            style={{
              padding: "10px 16px",
              border: "none",
              borderBottom: aba === "arquivo" ? "2px solid #0284c7" : "2px solid transparent",
              background: "transparent",
              color: aba === "arquivo" ? "#0284c7" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            📁 Carregar Arquivo (CSV / TXT)
          </button>
        </div>

        <div style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
          {/* CONTEÚDO DA ABA COLAR */}
          {aba === "colar" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                  Cole os dados copiados da sua planilha (Excel ou Google Sheets):
                </label>
                <span style={{ fontSize: 11, color: "#64748b" }}>
                  Colunas esperadas: Código · Descrição · Unidade · Quantidade · Preço Unitário
                </span>
              </div>
              <textarea
                rows={6}
                placeholder="Exemplo:\nSINAPI 97901\tDemolição manual de alvenaria\tm³\t45\t142.50\tDemolições\nSINAPI 101964\tReforço estrutural metálico\tkg\t1250\t18.90\tDemolições..."
                value={textoColado}
                onChange={(e) => setTextoColado(e.target.value)}
                style={{
                  width: "100%",
                  padding: 10,
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontFamily: "monospace",
                  fontSize: 11,
                  lineHeight: 1.4,
                }}
              />
            </div>
          )}

          {/* CONTEÚDO DA ABA PRESETS */}
          {aba === "preset" && (
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                Selecione uma planilha oficial modelo para carregar com 1 clique:
              </label>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {PRESETS_IMPORTACAO_OBRAS.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setPresetSelecionadoId(p.id)}
                    style={{
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: presetSelecionadoId === p.id ? "2px solid #0284c7" : "1px solid #e2e8f0",
                      background: presetSelecionadoId === p.id ? "#f0f9ff" : "#ffffff",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{p.titulo}</div>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{p.descricao}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: "#0284c7" }}>
                        {p.custoTotalEstimado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </span>
                      <div style={{ fontSize: 10, color: "#64748b" }}>{p.areaM2} m²</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONTEÚDO DA ABA ARQUIVO */}
          {aba === "arquivo" && (
            <div
              style={{
                border: "2px dashed #cbd5e1",
                borderRadius: 8,
                padding: 30,
                textAlign: "center",
                background: "#f8fafc",
              }}
            >
              <Upload size={36} color="#64748b" style={{ margin: "0 auto 10px" }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                Selecione o arquivo da sua planilha orçamentária
              </div>
              <p style={{ fontSize: 12, color: "#64748b", margin: "4px 0 14px" }}>
                Formatos aceitos: .csv, .txt, .tsv ou exportação de software orçamentário.
              </p>
              <input type="file" accept=".csv,.txt,.tsv" onChange={handleFileUpload} style={{ fontSize: 12 }} />
              {erroArquivo && <div style={{ color: "#dc2626", fontSize: 12, marginTop: 8 }}>{erroArquivo}</div>}
            </div>
          )}

          {/* PREVIEW EM TEMPO REAL DOS ITENS RECONHECIDOS */}
          {linhasParseadas.length > 0 && (
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: "#166534" }}>
                  ✓ {linhasParseadas.length} serviços identificados · {etapasDetectadas.length} macro-etapas
                </span>
                <span style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>
                  Total: {totalCustoPrevisto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
              </div>

              {/* AMOSTRA DE 4 ITENS */}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead>
                    <tr style={{ background: "#e2e8f0", textAlign: "left", color: "#334155" }}>
                      <th style={{ padding: "4px 6px" }}>Cód. SINAPI</th>
                      <th style={{ padding: "4px 6px" }}>Descrição</th>
                      <th style={{ padding: "4px 6px" }}>Etapa</th>
                      <th style={{ padding: "4px 6px", textAlign: "right" }}>Qtd/Unid</th>
                      <th style={{ padding: "4px 6px", textAlign: "right" }}>Total (R$)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {linhasParseadas.slice(0, 4).map((l, i) => (
                      <tr key={i} style={{ borderBottom: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "4px 6px", fontFamily: "monospace" }}>{l.codigoSinapi}</td>
                        <td style={{ padding: "4px 6px" }}>{l.descricao}</td>
                        <td style={{ padding: "4px 6px", color: "#64748b" }}>{l.etapaNome}</td>
                        <td style={{ padding: "4px 6px", textAlign: "right" }}>
                          {l.quantidade} {l.unidade}
                        </td>
                        <td style={{ padding: "4px 6px", textAlign: "right", fontWeight: 700 }}>
                          {l.custoTotal?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {linhasParseadas.length > 4 && (
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 6, textAlign: "center" }}>
                  ... e mais {linhasParseadas.length - 4} serviços técnicos analíticos adicionais.
                </div>
              )}
            </div>
          )}

          {/* DESTINO DA IMPORTAÇÃO */}
          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 12 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Destino dos dados importados:
            </label>
            <div style={{ display: "flex", gap: 16 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="radio"
                  name="destino"
                  checked={modoDestino === "substituir_ativa"}
                  onChange={() => setModoDestino("substituir_ativa")}
                />
                Atualizar serviços da obra ativa: <strong>{obraAtiva.nome}</strong>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="radio"
                  name="destino"
                  checked={modoDestino === "criar_nova"}
                  onChange={() => setModoDestino("criar_nova")}
                />
                Criar uma <strong>Nova Obra</strong> no canteiro
              </label>
            </div>

            {modoDestino === "criar_nova" && (
              <div style={{ marginTop: 8 }}>
                <input
                  type="text"
                  placeholder="Nome da Nova Obra (ex: Comercial Tancredo Neves · Canteiro B)"
                  value={nomeNovaObra}
                  onChange={(e) => setNomeNovaObra(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* BOTÕES DE AÇÃO */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            padding: "14px 20px",
            borderTop: "1px solid #e2e8f0",
            background: "#f8fafc",
          }}
        >
          <button
            type="button"
            onClick={onFechar}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={linhasParseadas.length === 0}
            onClick={handleConfirmar}
            style={{
              padding: "8px 20px",
              borderRadius: 6,
              border: "none",
              background: linhasParseadas.length > 0 ? "#0284c7" : "#94a3b8",
              color: "#ffffff",
              fontWeight: 800,
              fontSize: 13,
              cursor: linhasParseadas.length > 0 ? "pointer" : "not-allowed",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Sparkles size={16} /> Importar & Calcular Prazos via IA
          </button>
        </div>
      </div>
    </div>
  );
}
