import { formatarDataHoraCuiaba } from "../lib/formatadores.ts";

export interface ColunaExportacao<T = Record<string, unknown>> {
  chave: string;
  rotulo: string;
  formatar?: (valor: unknown, linha: T) => string;
}

export interface PropriedadesExportadorRelatorio<T = Record<string, unknown>> {
  titulo?: string;
  empresaNome?: string;
  empresaCnpj?: string;
  usuarioNome?: string;
  colunas: Array<ColunaExportacao<T>>;
  linhas: T[];
}

async function calcularHashCurto(conteudo: string): Promise<string> {
  try {
    if (typeof window !== "undefined" && window.crypto?.subtle) {
      const bytes = new TextEncoder().encode(conteudo);
      const digest = await window.crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 16)
        .toUpperCase();
    }
  } catch {}
  return `AUDIT-${Date.now().toString(16).toUpperCase()}`;
}

export function ExportadorRelatorio<T extends Record<string, unknown>>({
  titulo = "Relatorio_Operacional",
  empresaNome = "Construtora Guimarães Construtora",
  empresaCnpj = "",
  usuarioNome = "Operador Autenticado",
  colunas,
  linhas,
}: PropriedadesExportadorRelatorio<T>) {
  const exportarCsv = async () => {
    const cabecalho = colunas.map((c) => `"${String(c.rotulo || c.chave).replace(/"/g, '""')}"`).join(";");
    const corpo = linhas
      .map((linha) =>
        colunas
          .map((c) => {
            const val = c.formatar ? c.formatar(linha[c.chave], linha) : linha[c.chave];
            return `"${String(val ?? "").replace(/"/g, '""')}"`;
          })
          .join(";"),
      )
      .join("\r\n");
    const carimbo = formatarDataHoraCuiaba(new Date());
    const hash = await calcularHashCurto(`${titulo}:${carimbo}:${linhas.length}`);
    const rodape = `\r\n"Emitido por";"Empresa: ${empresaNome} ${empresaCnpj ? `(${empresaCnpj})` : ""}";"Usuário: ${usuarioNome}";"Data/Hora (America/Cuiaba): ${carimbo}";"Hash SHA-256: ${hash}"`;
    const csvComBom = `\uFEFF${cabecalho}\r\n${corpo}${rodape}`;
    const blob = new Blob([csvComBom], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${titulo.toLowerCase().replace(/[^a-z0-9_-]+/gi, "_")}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "inline-flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <button
        type="button"
        onClick={() => void exportarCsv()}
        style={{
          padding: "7px 13px",
          borderRadius: 8,
          border: "1px solid #cbd5e1",
          background: "#ffffff",
          color: "#0f172a",
          fontSize: 12.5,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Exportar CSV (UTF-8)
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        style={{
          padding: "7px 13px",
          borderRadius: 8,
          border: "1px solid #0284c7",
          background: "#0284c7",
          color: "#ffffff",
          fontSize: 12.5,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Imprimir / Salvar PDF (A4)
      </button>
    </div>
  );
}

export default ExportadorRelatorio;
