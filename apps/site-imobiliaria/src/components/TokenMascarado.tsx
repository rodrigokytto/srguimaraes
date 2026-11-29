/**
 * Token (ou link com token) mascarado na tela: mostra só o começo e o fim e copia o valor inteiro para a área de
 * transferência. Evita que o segredo fique legível em tela compartilhada ou print.
 */
import { useState } from "react";

/** "https://x/aceitar/AbCdEf…" → mantém o que vem antes do token e mascara o meio do token. */
export function mascararToken(valor: string): string {
  const barra = valor.lastIndexOf("/");
  const [prefixo, resto] = barra >= 0 ? [valor.slice(0, barra + 1), valor.slice(barra + 1)] : ["", valor];
  const q = resto.indexOf("?");
  const [token, sufixo] = q >= 0 ? [resto.slice(0, q), resto.slice(q)] : [resto, ""];
  if (token.length <= 8) return `${prefixo}${"•".repeat(token.length)}${sufixo}`;
  return `${prefixo}${token.slice(0, 4)}${"•".repeat(Math.min(16, token.length - 8))}${token.slice(-4)}${sufixo}`;
}

export function TokenMascarado({ valor, rotulo }: { valor: string; rotulo: string }) {
  const [copiado, setCopiado] = useState<"ok" | "erro" | null>(null);
  return (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <code title={`${rotulo} mascarado`} style={{ wordBreak: "break-all" }}>
        {mascararToken(valor)}
      </code>
      <button
        type="button"
        onClick={() => {
          const escrever = navigator.clipboard?.writeText(valor);
          if (!escrever) return setCopiado("erro");
          escrever.then(
            () => setCopiado("ok"),
            () => setCopiado("erro"),
          );
          setTimeout(() => setCopiado(null), 3000);
        }}
      >
        {copiado === "ok" ? "Copiado" : copiado === "erro" ? "Não foi possível copiar" : `Copiar ${rotulo}`}
      </button>
    </span>
  );
}
