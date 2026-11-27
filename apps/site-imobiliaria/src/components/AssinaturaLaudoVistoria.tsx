/**
 * Como o laudo de vistoria foi assinado, sem exagero: assinatura eletrônica simples (Lei 14.063/2020) quando não
 * há certificado; selo PAdES com o certificado da empresa quando há, e "ICP-Brasil" só quando o emissor é da
 * ICP-Brasil. O carimbo do tempo (RFC 3161) e as pendências vêm do servidor e aparecem como são.
 */

/** Registro gravado na vistoria (`AssinaturaLaudoVistoria` da API); campos novos são opcionais para registros antigos. */
export interface RegistroAssinaturaLaudo {
  seladoEm: string;
  assinatura?: "pades_certificado" | "eletronica_simples";
  icpBrasil?: boolean;
  titular: string;
  emissor: string;
  numeroSerie?: string;
  padrao: string;
  hashPdf: string;
  carimboTempoRfc3161: boolean;
  pendencias?: string[];
}

/** Rótulo curto e honesto do tipo de assinatura. */
export function rotuloAssinaturaLaudo(a: RegistroAssinaturaLaudo): string {
  if (a.assinatura === "eletronica_simples") return "Assinatura eletrônica simples";
  if (a.assinatura === "pades_certificado")
    return a.icpBrasil ? "PAdES com certificado ICP-Brasil" : "PAdES com certificado fora da ICP-Brasil";
  // Registro antigo sem o campo: não afirma ICP-Brasil.
  return "Selo registrado (tipo não informado)";
}

/** Detalhe da assinatura do laudo: tipo, titular, padrão, carimbo do tempo, SHA-256 e pendências. */
export function DetalheAssinaturaLaudo({ a }: { a: RegistroAssinaturaLaudo }) {
  const pendencias = a.pendencias ?? [];
  return (
    <div
      aria-live="polite"
      style={{
        marginTop: 16,
        padding: 12,
        border: "1px solid #cbd5e1",
        borderRadius: 8,
        background: "#f8fafc",
        fontSize: "0.85rem",
        color: "#0f172a",
      }}
    >
      <div>
        <strong>{rotuloAssinaturaLaudo(a)}</strong> · {a.padrao}
      </div>
      {a.assinatura !== "eletronica_simples" && (
        <div>
          <strong>Titular:</strong> {a.titular} · <strong>Emissor:</strong> {a.emissor}
        </div>
      )}
      <div>
        <strong>Carimbo do tempo (RFC 3161):</strong> {a.carimboTempoRfc3161 ? "aplicado" : "não aplicado"} ·{" "}
        <strong>Registrado em:</strong> {new Date(a.seladoEm).toLocaleString("pt-BR")}
      </div>
      <div style={{ fontFamily: "monospace", fontSize: "0.78rem", marginTop: 4, wordBreak: "break-all" }}>
        SHA-256 do laudo: {a.hashPdf}
      </div>
      {pendencias.length > 0 && (
        <div style={{ marginTop: 6, color: "#92400e" }}>
          <strong>Pendências:</strong>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {pendencias.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
