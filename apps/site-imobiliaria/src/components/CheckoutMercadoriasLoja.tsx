import { useState } from "react";
import { criarPedidoLojaResolve, type FormaPagamentoLoja, type PedidoLojaCriado } from "../lib/pedidoLojaResolve";

/**
 * Compra das mercadorias do catálogo do ERP pela loja online: o servidor grava o pedido com o preço do catálogo,
 * reserva o estoque e emite a cobrança no Asaas. O número do pedido e o pagamento só aparecem quando o servidor
 * devolve; sem pagamento online configurado, a tela mostra a mensagem do servidor.
 */
export default function CheckoutMercadoriasLoja({
  site,
  itens,
}: {
  site: string;
  itens: Array<{ itemId: string; titulo: string; quantidade: number }>;
}) {
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [forma, setForma] = useState<FormaPagamentoLoja>("PIX");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [criado, setCriado] = useState<PedidoLojaCriado | null>(null);

  const comprar = async () => {
    setEnviando(true);
    setErro(null);
    const r = await criarPedidoLojaResolve(site, {
      itens: itens.map((i) => ({ itemId: i.itemId, quantidade: Math.max(1, Math.round(i.quantidade)) })),
      forma,
      pagador: { nome: nome.trim(), cpfCnpj: documento.replace(/\D/g, "") },
    });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    setCriado({ pedido: r.pedido, pagamento: r.pagamento });
  };

  if (criado)
    return (
      <div
        style={{
          border: "1px solid #bbf7d0",
          background: "#f0fdf4",
          borderRadius: 10,
          padding: 12,
          margin: "0 0 16px",
        }}
      >
        <strong>Pedido {criado.pedido.numero} gravado.</strong> Total{" "}
        {criado.pedido.total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}, aguardando pagamento.
        {criado.pagamento.pixCopiaECola && (
          <p style={{ wordBreak: "break-all", fontSize: 12 }}>Pix copia e cola: {criado.pagamento.pixCopiaECola}</p>
        )}
        {criado.pagamento.linhaDigitavel && (
          <p style={{ fontSize: 12 }}>Linha digitável: {criado.pagamento.linhaDigitavel}</p>
        )}
        {criado.pagamento.invoiceUrl && (
          <p>
            <a href={criado.pagamento.invoiceUrl} target="_blank" rel="noreferrer">
              Abrir a cobrança
            </a>
          </p>
        )}
      </div>
    );

  return (
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, margin: "0 0 16px" }}>
      <strong>Mercadorias do catálogo ({itens.length})</strong>
      <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 8px" }}>
        {itens.map((i) => `${i.titulo} × ${i.quantidade}`).join(" · ")}. As mercadorias são compradas por este pedido,
        com o preço do catálogo e cobrança online; os serviços seguem na ordem de serviço abaixo.
      </p>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
        <label style={{ display: "grid", fontSize: 12 }}>
          Nome do pagador
          <input value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <label style={{ display: "grid", fontSize: 12 }}>
          CPF ou CNPJ
          <input inputMode="numeric" value={documento} onChange={(e) => setDocumento(e.target.value)} />
        </label>
        <label style={{ display: "grid", fontSize: 12 }}>
          Pagamento
          <select value={forma} onChange={(e) => setForma(e.target.value as FormaPagamentoLoja)}>
            <option value="PIX">Pix</option>
            <option value="BOLETO">Boleto</option>
            <option value="CREDIT_CARD">Cartão de crédito</option>
          </select>
        </label>
      </div>
      {erro && <p style={{ color: "#b91c1c", fontSize: 12 }}>{erro}</p>}
      <button
        type="button"
        disabled={enviando || nome.trim().length < 2 || documento.replace(/\D/g, "").length < 11}
        onClick={() => void comprar()}
        style={{ marginTop: 8 }}
      >
        {enviando ? "Gravando pedido…" : "Comprar mercadorias"}
      </button>
    </div>
  );
}
