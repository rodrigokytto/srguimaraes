export type StatusCertidaoCnd = "regular" | "vencendo" | "irregular" | "nao_consultada";

export interface CertidaoFornecedor {
  orgao: "RFB/PGFN" | "SEFAZ-MT" | "FGTS/CRF" | "TST/CNDT";
  status: StatusCertidaoCnd;
  validade?: string;
}

export interface PropriedadesScoreRiscoFornecedor {
  fornecedorNome: string;
  fornecedorCnpj: string;
  score: number;
  certidoes: CertidaoFornecedor[];
}

const CORES_STATUS: Record<StatusCertidaoCnd, { bg: string; fg: string; rotulo: string }> = {
  regular: { bg: "#dcfce7", fg: "#166534", rotulo: "Regular" },
  vencendo: { bg: "#fef3c7", fg: "#92400e", rotulo: "Vencendo (<15d)" },
  irregular: { bg: "#fee2e2", fg: "#991b1b", rotulo: "Irregular" },
  nao_consultada: { bg: "#f1f5f9", fg: "#475569", rotulo: "Não consultada" },
};

export function ScoreRiscoFornecedor({
  fornecedorNome,
  fornecedorCnpj,
  score,
  certidoes,
}: PropriedadesScoreRiscoFornecedor) {
  const nota = Math.max(0, Math.min(100, Math.round(score)));
  const corNota = nota >= 80 ? "#166534" : nota >= 60 ? "#92400e" : "#991b1b";

  return (
    <div
      style={{
        borderRadius: 12,
        border: "1px solid #e2e8f0",
        background: "#ffffff",
        padding: 16,
      }}
    >
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}
      >
        <div>
          <strong style={{ fontSize: 14.5, color: "#0f172a" }}>{fornecedorNome}</strong>
          <div style={{ fontSize: 12, color: "#64748b" }}>CNPJ: {fornecedorCnpj}</div>
        </div>
        <div
          style={{
            padding: "4px 10px",
            borderRadius: 999,
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
            fontWeight: 700,
            fontSize: 12.5,
            color: corNota,
          }}
        >
          Score Compliance: {nota}/100
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 8,
          marginTop: 12,
        }}
      >
        {certidoes.map((c) => {
          const estilo = CORES_STATUS[c.status] ?? CORES_STATUS.nao_consultada;
          return (
            <div
              key={c.orgao}
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                background: estilo.bg,
                color: estilo.fg,
                fontSize: 12,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <span style={{ fontWeight: 700 }}>{c.orgao}</span>
              <span>{estilo.rotulo}</span>
              {c.validade && <span style={{ fontSize: 11, opacity: 0.85 }}>Val: {c.validade}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ScoreRiscoFornecedor;
