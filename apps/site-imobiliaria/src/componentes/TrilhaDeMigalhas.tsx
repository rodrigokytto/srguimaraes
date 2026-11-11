export interface ItemTrilhaDeMigalhas {
  rotulo: string;
  href?: string;
  aoClicar?: () => void;
}

export function TrilhaDeMigalhas({ itens = [] }: { itens?: ItemTrilhaDeMigalhas[] }) {
  const lista = itens.length > 0 ? itens : [{ rotulo: "Início", href: "/plataforma" }];

  return (
    <nav aria-label="Navegação estrutural" style={{ marginBottom: 12 }}>
      <ol
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 6,
          listStyle: "none",
          margin: 0,
          padding: 0,
          fontSize: 13,
          color: "#64748b",
        }}
      >
        {lista.map((item, idx) => {
          const ultimo = idx === lista.length - 1;
          const chave = `${item.rotulo}-${item.href ?? "atual"}`;
          return (
            <li key={chave} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              {idx > 0 && <span aria-hidden="true">›</span>}
              {!ultimo && (item.href || item.aoClicar) ? (
                <a
                  href={item.href ?? "#"}
                  onClick={(e) => {
                    if (item.aoClicar) {
                      e.preventDefault();
                      item.aoClicar();
                    }
                  }}
                  style={{ color: "#0284c7", textDecoration: "none", fontWeight: 500 }}
                >
                  {item.rotulo}
                </a>
              ) : (
                <span
                  aria-current={ultimo ? "page" : undefined}
                  style={{ fontWeight: ultimo ? 700 : 500, color: ultimo ? "#0f172a" : "#64748b" }}
                >
                  {item.rotulo}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default TrilhaDeMigalhas;
