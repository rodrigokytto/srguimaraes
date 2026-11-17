/**
 * Faixa obrigatória nas telas que ainda mostram dados ilustrativos (sem servidor nem integração). Sai quando a
 * tela passar a ler dados reais do servidor.
 */
export function FaixaDemonstracao({ detalhe }: { detalhe: string }) {
  return (
    <div
      role="note"
      style={{
        margin: "12px 16px 0",
        padding: "10px 14px",
        border: "1px solid #f59e0b",
        background: "#fffbeb",
        color: "#78350f",
        borderRadius: 8,
        fontSize: 13,
        lineHeight: 1.45,
      }}
    >
      <strong>Demonstração: dados ilustrativos, nada é enviado.</strong> {detalhe}
    </div>
  );
}
