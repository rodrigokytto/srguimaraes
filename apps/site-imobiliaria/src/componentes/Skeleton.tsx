export function SkeletonCardKpi({ quantidade = 4 }: { quantidade?: number }) {
  const itens = Array.from({ length: quantidade }, (_, i) => `kpi-sk-${i}`);
  return (
    <output
      aria-busy="true"
      aria-label="Carregando indicadores..."
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
        gap: 14,
      }}
    >
      {itens.map((chave) => (
        <div
          key={chave}
          style={{
            height: 88,
            borderRadius: 12,
            background: "linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)",
            border: "1px solid #e2e8f0",
          }}
        />
      ))}
    </output>
  );
}

export function SkeletonTabela({ linhas = 5 }: { linhas?: number }) {
  const itens = Array.from({ length: linhas }, (_, i) => `row-sk-${i}`);
  return (
    <output
      aria-busy="true"
      aria-label="Carregando tabela..."
      style={{ display: "flex", flexDirection: "column", gap: 8 }}
    >
      {itens.map((chave) => (
        <div
          key={chave}
          style={{
            height: 42,
            borderRadius: 8,
            background: "linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)",
            border: "1px solid #e2e8f0",
          }}
        />
      ))}
    </output>
  );
}

export function SkeletonFormulario({ campos = 4 }: { campos?: number }) {
  const itens = Array.from({ length: campos }, (_, i) => `field-sk-${i}`);
  return (
    <output
      aria-busy="true"
      aria-label="Carregando formulário..."
      style={{ display: "flex", flexDirection: "column", gap: 12 }}
    >
      {itens.map((chave) => (
        <div
          key={chave}
          style={{
            height: 52,
            borderRadius: 8,
            background: "linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)",
            border: "1px solid #e2e8f0",
          }}
        />
      ))}
    </output>
  );
}
