import { Check, Download, FileSpreadsheet, Upload, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { ItemCatalogoMt } from "./tiposCatalogoMateriaisMt";

export interface ModalImportacaoLoteMateriaisProps {
  aberto: boolean;
  onFechar: () => void;
  onImportarLote: (materiais: ItemCatalogoMt[]) => void;
}

export default function ModalImportacaoLoteMateriais({
  aberto,
  onFechar,
  onImportarLote,
}: ModalImportacaoLoteMateriaisProps) {
  const [textoColado, setTextoColado] = useState("");
  const [itensPrevia, setItensPrevia] = useState<ItemCatalogoMt[]>([]);
  const [errosLinha, setErrosLinha] = useState<string[]>([]);
  const [analisado, setAnalisado] = useState(false);

  if (!aberto) return null;

  // Processar texto CSV ou colado
  const processarTexto = (conteudo: string) => {
    const linhas = conteudo
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (linhas.length === 0) {
      setItensPrevia([]);
      setErrosLinha([]);
      setAnalisado(false);
      return;
    }

    const novos: ItemCatalogoMt[] = [];
    const erros: string[] = [];

    // Ignora cabeçalho se houver
    const primeiraLinha = (linhas[0] || "").toLowerCase();
    const temCabecalho =
      primeiraLinha.includes("codigo") ||
      primeiraLinha.includes("descri") ||
      primeiraLinha.includes("preco") ||
      primeiraLinha.includes("unidade");

    const inicio = temCabecalho ? 1 : 0;

    for (let i = inicio; i < linhas.length; i++) {
      const linha = linhas[i];
      if (!linha) continue;
      // Delimitador ; ou ,
      const sep = linha.includes(";") ? ";" : ",";
      const cols = linha.split(sep).map((c) => c.replace(/^["']|["']$/g, "").trim());

      if (cols.length < 2) {
        erros.push(`Linha ${i + 1}: Poucas colunas (${cols.length})`);
        continue;
      }

      // Colunas esperadas:
      // [0] Código (ex: MAT-001)
      // [1] Descrição (ex: TUBO PVC 100MM)
      // [2] Categoria (ex: Instalações Hidráulicas)
      // [3] Unidade (ex: M)
      // [4] Preço (ex: 25.50)
      // [5] Marca (ex: Tigre)
      // [6] NCM (opcional)
      // [7] ST (opcional: SIM/NAO)

      const codigo = cols[0] || `GUIM-IMP-${(i + 1).toString().padStart(4, "0")}`;
      const descricao = cols[1] || "";
      if (!descricao) {
        erros.push(`Linha ${i + 1}: Descrição vazia`);
        continue;
      }

      const categoria = cols[2] || "Outros Materiais de Construção";
      const unidade = (cols[3] || "UN").toUpperCase();
      const precoStr = cols[4] ? cols[4].replace("R$", "").replace(".", "").replace(",", ".").trim() : "0";
      const precoNum = Number.parseFloat(precoStr) || 0;
      const precoCentavos = Math.round(precoNum * 100);
      const marcaSugerida = cols[5] || "Guimarães Construtora Padrão";
      const ncm = cols[6] || "0000.00.00";
      const st = cols[7] ? cols[7].toLowerCase().includes("s") : true;

      novos.push({
        id: `MAT-LOTE-${Date.now().toString().slice(-5)}-${i + 1}`,
        codigo,
        tipo: "material",
        categoria,
        descricao: descricao.toUpperCase(),
        unidade,
        especificacaoTecnica: `Importado em lote via planilha para obras da Guimarães Construtora.`,
        ncm,
        cest: "00.000.00",
        cfopPadrao: st ? "1.405" : "1.102",
        origem: 0,
        tipoSped: "00",
        aliquotaIcmsMt: 17,
        sujeitoIcmsSt: st,
        fethabAplicavel: false,
        cstPis: "01",
        aliquotaPis: 1.65,
        cstCofins: "01",
        aliquotaCofins: 7.6,
        ufReferencia: "MT",
        precoReferenciaCentavos: precoCentavos,
        precoNaoDesoneradoCentavos: precoCentavos,
        politicaMarca: "marcas_homologadas",
        marcaSugerida,
        marcasHomologadas: [marcaSugerida],
        origemRegistro: "IMPORTACAO_LOTE_PLANILHA",
        mesReferencia: "12/2026",
      });
    }

    setItensPrevia(novos);
    setErrosLinha(erros);
    setAnalisado(true);
  };

  const carregarArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const conteudo = ev.target?.result as string;
      setTextoColado(conteudo);
      processarTexto(conteudo);
    };
    reader.readAsText(file, "UTF-8");
  };

  const baixarModeloCsv = () => {
    const cabecalho = "Codigo;Descricao;Categoria;Unidade;Preco;Marca;NCM;ST";
    const linhasExemplo = [
      "MAT-EX-001;TUBO PVC ESGOTO SERIE NORMAL 100MM BARRA 6M;Instalações Hidráulicas e Esgoto;M;14.50;Tigre;3917.23.00;SIM",
      "MAT-EX-002;CABO COBRE FLEXIVEL 2.5MM2 750V ROLO 100M AZUL;Instalações Elétricas;M;2.35;Sil Fios;8544.49.00;SIM",
      "MAT-EX-003;PORCELANATO POLIDO RETIFICADO 90X90 BIANCOGRES;Pisos e Revestimentos;M2;98.00;Biancogres;6907.21.00;SIM",
      "MAT-EX-004;CIMENTO PORTLAND CP II-F-32 SACO 50KG;Cimentos e Argamassas;SC;39.90;Votoran;2523.29.10;SIM",
      "MAT-EX-005;AREIA MEDIA LAVADA NATURAL DE RIO;Agregados Minerais;M3;85.00;Areais Tangará MT;2505.10.00;NAO",
    ];
    const csvContent = `data:text/csv;charset=utf-8,${[cabecalho, ...linhasExemplo].join("\n")}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "modelo_importacao_materiais_guimaraes.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const confirmarImportacao = () => {
    if (itensPrevia.length === 0) return;
    onImportarLote(itensPrevia);
  };

  const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "840px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Topo */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
            color: "#ffffff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "10px",
                background: "#E0531A",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#ffffff" }}>
                Importação em Lote de Materiais (Planilha CSV / Excel)
              </h2>
              <span style={{ fontSize: "12px", color: "#cbd5e1" }}>
                Suba ou cole centenas de itens para alimentar a base de suprimentos
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              border: "none",
              color: "#ffffff",
              width: 32,
              height: 32,
              borderRadius: "50%",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Corpo com Scroll */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          {/* Instruções e Download de Modelo */}
          <div
            style={{
              background: "#fff7ed",
              border: "1px solid #fed7aa",
              borderRadius: "10px",
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h4 style={{ margin: 0, fontSize: "13px", fontWeight: 800, color: "#9a3412" }}>
                Estrutura de Colunas Homologada
              </h4>
              <p style={{ margin: "3px 0 0 0", fontSize: "12px", color: "#475569" }}>
                <code>Codigo;Descricao;Categoria;Unidade;Preco;Marca;NCM;ST</code> (separado por ponto e vírgula)
              </p>
            </div>
            <button
              type="button"
              onClick={baixarModeloCsv}
              style={{
                background: "#ffffff",
                border: "1px solid #fdba74",
                color: "#c2410c",
                padding: "8px 14px",
                borderRadius: "6px",
                fontSize: "12.5px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Download size={14} /> Baixar Planilha Modelo (.csv)
            </button>
          </div>

          {/* Upload de Arquivo ou Área de Texto */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <label style={{ fontSize: "12.5px", fontWeight: 700, color: "#334155" }}>
              Selecione o arquivo CSV ou cole os dados abaixo:
            </label>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <label
                style={{
                  background: "#f1f5f9",
                  border: "1px dashed #cbd5e1",
                  borderRadius: "8px",
                  padding: "10px 16px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#1e293b",
                }}
              >
                <Upload size={16} /> Carregar Arquivo CSV
                <input type="file" accept=".csv,.txt" onChange={carregarArquivo} style={{ display: "none" }} />
              </label>
              <span style={{ fontSize: "12px", color: "#64748b" }}>ou cole diretamente na caixa de texto</span>
            </div>

            <textarea
              rows={5}
              value={textoColado}
              onChange={(e) => {
                setTextoColado(e.target.value);
                processarTexto(e.target.value);
              }}
              placeholder="Cole aqui o conteúdo copiado do Excel ou Bloco de Notas...
MAT-01;TUBO PVC ESGOTO 100MM;Instalações Hidráulicas e Esgoto;M;14.50;Tigre;3917.23.00;SIM
MAT-02;CABO FLEXIVEL 2.5MM;Instalações Elétricas;M;2.35;Sil Fios;8544.49.00;SIM"
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontFamily: "monospace",
                fontSize: "12px",
                boxSizing: "border-box",
                resize: "vertical",
              }}
            />
          </div>

          {/* Pré-visualização da Importação */}
          {analisado && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>
                  Pré-visualização: {itensPrevia.length} material(is) identificado(s)
                </span>
                {errosLinha.length > 0 && (
                  <span style={{ fontSize: "12px", color: "#dc2626", fontWeight: 600 }}>
                    {errosLinha.length} linha(s) com avisos/erros
                  </span>
                )}
              </div>

              <div
                style={{
                  maxHeight: "220px",
                  overflowY: "auto",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
              >
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead style={{ background: "#f8fafc", position: "sticky", top: 0 }}>
                    <tr>
                      <th style={{ padding: "8px", textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>Código</th>
                      <th style={{ padding: "8px", textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
                        Descrição
                      </th>
                      <th style={{ padding: "8px", textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
                        Categoria
                      </th>
                      <th style={{ padding: "8px", textAlign: "center", borderBottom: "1px solid #e2e8f0" }}>Un</th>
                      <th style={{ padding: "8px", textAlign: "right", borderBottom: "1px solid #e2e8f0" }}>Preço</th>
                      <th style={{ padding: "8px", textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>Marca</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itensPrevia.map((it) => (
                      <tr key={it.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px", fontFamily: "monospace", fontWeight: 700 }}>{it.codigo}</td>
                        <td style={{ padding: "8px", maxWidth: "260px" }}>{it.descricao}</td>
                        <td style={{ padding: "8px", color: "#64748b" }}>{it.categoria}</td>
                        <td style={{ padding: "8px", textAlign: "center", fontWeight: 700 }}>{it.unidade}</td>
                        <td style={{ padding: "8px", textAlign: "right", fontWeight: 700, color: "#E0531A" }}>
                          {reais(it.precoReferenciaCentavos)}
                        </td>
                        <td style={{ padding: "8px", color: "#475569" }}>{it.marcaSugerida}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé de Ações */}
        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
          }}
        >
          <button
            type="button"
            onClick={onFechar}
            style={{
              padding: "9px 16px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#475569",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={itensPrevia.length === 0}
            onClick={confirmarImportacao}
            style={{
              padding: "9px 22px",
              borderRadius: 6,
              border: "none",
              background: itensPrevia.length === 0 ? "#cbd5e1" : "#E0531A",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 800,
              cursor: itensPrevia.length === 0 ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Check size={16} /> Importar {itensPrevia.length} Itens para o Catálogo
          </button>
        </div>
      </div>
    </div>
  );
}
