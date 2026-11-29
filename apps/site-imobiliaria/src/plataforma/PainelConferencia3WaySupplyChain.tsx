import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Conferência 3-way gravada (pedido × recebido × nota) pelas compras do ERP (/api/admin/erp/compras/pedidos).
 * O recebimento dá entrada no estoque; com divergência o pagamento fica bloqueado até a administração liberar com
 * justificativa. A situação da nota na SEFAZ não é consultada e a tela diz isso.
 */

interface PainelConferencia3WaySupplyChainProps {
  /** Mantido por compatibilidade: a empresa vem da sessão. */
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface ItemPedidoCompra {
  produtoId: string;
  descricao: string;
  quantidade: number;
  valorUnitarioCentavos: number;
}

export interface RecebimentoCompra {
  id: string;
  em: string;
  itens: Array<{ produtoId: string; quantidadeRecebida: number }>;
  nota: { chave: string; numero: string; serie: string; valorTotalCentavos: number; situacaoSefaz: string };
  conferencia: {
    resultado: "conforme" | "divergente";
    divergencias: Array<{
      produtoId: string | null;
      tipo: string;
      esperado: number | string;
      encontrado: number | string;
    }>;
  };
  pagamento: "titulo_lancado" | "bloqueado" | "liberado" | "razao_indisponivel";
  vencimento: string;
  liberacao: { autor: string; em: string; justificativa: string } | null;
}

export interface PedidoCompraGravado {
  id: string;
  numero: number;
  status: "rascunho" | "aprovado" | "recebido" | "cancelado";
  fornecedor: { nome: string; cnpj: string };
  itens: ItemPedidoCompra[];
  totalCentavos: number;
  localEstoqueId: string;
  previsaoEntrega: string | null;
  criadoEm: string;
  recebimentos: RecebimentoCompra[];
}

export const URL_PEDIDOS_COMPRA = "/api/admin/erp/compras/pedidos";
export const brlCentavos = (c: number | null | undefined) => moeda(typeof c === "number" ? c / 100 : null);
const paraCentavos = (v: string) => Math.round((Number(v.replace(",", ".")) || 0) * 100);

const PAGAMENTO: Record<RecebimentoCompra["pagamento"], string> = {
  titulo_lancado: "Título lançado no contas a pagar",
  bloqueado: "Pagamento bloqueado (divergência)",
  liberado: "Pagamento liberado com justificativa",
  razao_indisponivel: "Razão indisponível: título não lançado",
};

const DIVERGENCIA: Record<string, string> = {
  quantidade_recebida: "Quantidade recebida",
  quantidade_nota: "Quantidade na nota",
  preco: "Preço unitário",
  item_fora_do_pedido: "Item fora do pedido",
  emitente: "CNPJ do emitente",
  total_nota: "Total da nota",
};

interface FormRecebimento {
  pedido: PedidoCompraGravado;
  chave: string;
  emissao: string;
  vencimento: string;
  valorTotal: string;
  linhas: Array<{ produtoId: string; descricao: string; recebida: string; naNota: string; precoNota: string }>;
}

function novoFormulario(p: PedidoCompraGravado): FormRecebimento {
  return {
    pedido: p,
    chave: "",
    emissao: "",
    vencimento: "",
    valorTotal: "",
    linhas: p.itens.map((i) => ({
      produtoId: i.produtoId,
      descricao: i.descricao,
      recebida: "",
      naNota: "",
      precoNota: "",
    })),
  };
}

export default function PainelConferencia3WaySupplyChain({ exibirToast }: PainelConferencia3WaySupplyChainProps) {
  const [pedidos, setPedidos] = useState<PedidoCompraGravado[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [form, setForm] = useState<FormRecebimento | null>(null);
  const [liberacao, setLiberacao] = useState<{
    pedido: PedidoCompraGravado;
    rec: RecebimentoCompra;
    texto: string;
  } | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamar<{ pedidos: PedidoCompraGravado[] }>(URL_PEDIDOS_COMPRA);
    if (r.ok) {
      setPedidos(r.dados.pedidos ?? []);
      setErro(null);
    } else {
      setPedidos(null);
      setErro(r.erro);
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const informar = (m: string) => {
    setAviso(m);
    exibirToast?.(m);
  };

  const receber = async () => {
    if (!form) return;
    const r = await chamar<{ pedido: PedidoCompraGravado }>(`${URL_PEDIDOS_COMPRA}/${form.pedido.id}/recebimentos`, {
      corpo: {
        itens: form.linhas.map((l) => ({ produtoId: l.produtoId, quantidadeRecebida: Number(l.recebida) || 0 })),
        nota: {
          chave: form.chave.replace(/\D/g, ""),
          emissao: form.emissao,
          valorTotalCentavos: paraCentavos(form.valorTotal),
          itens: form.linhas
            .filter((l) => Number(l.naNota) > 0)
            .map((l) => ({
              produtoId: l.produtoId,
              quantidade: Number(l.naNota),
              valorUnitarioCentavos: paraCentavos(l.precoNota),
            })),
        },
        vencimento: form.vencimento,
      },
    });
    if (!r.ok) return setErro(r.erro);
    const ultimo = r.dados.pedido.recebimentos.at(-1);
    informar(
      ultimo?.conferencia.resultado === "conforme"
        ? `Pedido ${r.dados.pedido.numero}: conferência conforme. ${PAGAMENTO[ultimo.pagamento]}.`
        : `Pedido ${r.dados.pedido.numero}: conferência com divergência; pagamento bloqueado até liberação.`,
    );
    setForm(null);
    void carregar();
  };

  const liberar = async () => {
    if (!liberacao) return;
    const r = await chamar<{ pedido: PedidoCompraGravado }>(
      `${URL_PEDIDOS_COMPRA}/${liberacao.pedido.id}/recebimentos/${liberacao.rec.id}/liberar`,
      { corpo: { justificativa: liberacao.texto.trim() } },
    );
    if (!r.ok) return setErro(r.erro);
    informar(`Pagamento do pedido ${liberacao.pedido.numero} liberado com justificativa.`);
    setLiberacao(null);
    void carregar();
  };

  const comConferencia = (pedidos ?? []).filter((p) => p.recebimentos.length > 0);
  const aguardando = (pedidos ?? []).filter((p) => p.status === "aprovado");

  return (
    <div className="op-pagina">
      <section className="op-cartao">
        <h2>Conferência 3-way (pedido × recebido × nota)</h2>
        <p className="op-aviso info">
          A situação da nota na SEFAZ não é consultada (MD-e não integrada): a conferência compara o pedido, o que
          chegou e o que a nota diz.
        </p>
        {erro && <p className="op-aviso erro">{erro}</p>}
        {aviso && <p className="op-aviso ok">{aviso}</p>}
        <div className="op-acoes">
          <button type="button" className="op-botao sec" onClick={() => void carregar()}>
            Atualizar
          </button>
        </div>
      </section>

      <section className="op-cartao">
        <h2>Pedidos aprovados aguardando recebimento</h2>
        {pedidos && aguardando.length === 0 && <p className="op-vazio">Nenhum pedido aprovado aguardando entrega.</p>}
        {aguardando.length > 0 && (
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Fornecedor</th>
                  <th>Previsão</th>
                  <th className="op-num">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {aguardando.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.numero}</td>
                    <td>{p.fornecedor.nome}</td>
                    <td>{dataBr(p.previsaoEntrega)}</td>
                    <td className="op-num">{brlCentavos(p.totalCentavos)}</td>
                    <td>
                      <button type="button" className="op-botao" onClick={() => setForm(novoFormulario(p))}>
                        Registrar recebimento
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {form && (
        <section className="op-cartao">
          <h2>Recebimento do pedido #{form.pedido.numero}</h2>
          <div className="op-form">
            <label className="op-inteiro">
              Chave de acesso da nota (44 dígitos)
              <input value={form.chave} onChange={(e) => setForm({ ...form, chave: e.target.value })} />
            </label>
            <label>
              Emissão da nota
              <input type="date" value={form.emissao} onChange={(e) => setForm({ ...form, emissao: e.target.value })} />
            </label>
            <label>
              Vencimento
              <input
                type="date"
                value={form.vencimento}
                onChange={(e) => setForm({ ...form, vencimento: e.target.value })}
              />
            </label>
            <label>
              Total da nota (R$)
              <input
                inputMode="decimal"
                value={form.valorTotal}
                onChange={(e) => setForm({ ...form, valorTotal: e.target.value })}
              />
            </label>
          </div>
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="op-num">Pedido</th>
                  <th>Recebido (físico)</th>
                  <th>Na nota</th>
                  <th>Preço na nota (R$)</th>
                </tr>
              </thead>
              <tbody>
                {form.linhas.map((l, i) => {
                  const alterar = (campo: "recebida" | "naNota" | "precoNota", v: string) =>
                    setForm({ ...form, linhas: form.linhas.map((x, j) => (j === i ? { ...x, [campo]: v } : x)) });
                  return (
                    <tr key={l.produtoId}>
                      <td>{l.descricao}</td>
                      <td className="op-num">{form.pedido.itens[i]?.quantidade}</td>
                      <td>
                        <input
                          inputMode="decimal"
                          aria-label={`Recebido de ${l.descricao}`}
                          value={l.recebida}
                          onChange={(e) => alterar("recebida", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          inputMode="decimal"
                          aria-label={`Quantidade na nota de ${l.descricao}`}
                          value={l.naNota}
                          onChange={(e) => alterar("naNota", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          inputMode="decimal"
                          aria-label={`Preço na nota de ${l.descricao}`}
                          value={l.precoNota}
                          onChange={(e) => alterar("precoNota", e.target.value)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="op-acoes">
            <button type="button" className="op-botao" onClick={() => void receber()}>
              Gravar recebimento e conferir
            </button>
            <button type="button" className="op-botao sec" onClick={() => setForm(null)}>
              Cancelar
            </button>
          </div>
        </section>
      )}

      <section className="op-cartao">
        <h2>Conferências gravadas</h2>
        {pedidos && comConferencia.length === 0 && <p className="op-vazio">Nenhum recebimento conferido ainda.</p>}
        {comConferencia.map((p) =>
          p.recebimentos.map((rec) => (
            <div key={rec.id} className="op-cartao">
              <h2>
                Pedido #{p.numero} · {p.fornecedor.nome} · nota {rec.nota.numero}/{rec.nota.serie}
              </h2>
              <p>
                <span className={rec.conferencia.resultado === "conforme" ? "op-selo bom" : "op-selo ruim"}>
                  {rec.conferencia.resultado === "conforme" ? "Conforme" : "Divergente"}
                </span>{" "}
                {PAGAMENTO[rec.pagamento]} · recebido em {dataBr(rec.em)} · nota{" "}
                {brlCentavos(rec.nota.valorTotalCentavos)} · SEFAZ não consultada
              </p>
              {rec.conferencia.divergencias.length > 0 && (
                <ul>
                  {rec.conferencia.divergencias.map((d, i) => (
                    <li key={`${d.tipo}-${d.produtoId ?? "nota"}-${i}`}>
                      {DIVERGENCIA[d.tipo] ?? d.tipo}
                      {d.produtoId
                        ? ` (${p.itens.find((x) => x.produtoId === d.produtoId)?.descricao ?? d.produtoId})`
                        : ""}
                      : esperado {String(d.esperado)}, encontrado {String(d.encontrado)}
                    </li>
                  ))}
                </ul>
              )}
              {rec.liberacao && (
                <p>
                  Liberado em {dataBr(rec.liberacao.em)}: {rec.liberacao.justificativa}
                </p>
              )}
              {(rec.pagamento === "bloqueado" || rec.pagamento === "razao_indisponivel") && (
                <button
                  type="button"
                  className="op-botao sec"
                  onClick={() => setLiberacao({ pedido: p, rec, texto: "" })}
                >
                  Liberar pagamento
                </button>
              )}
            </div>
          )),
        )}
      </section>

      {liberacao && (
        <section className="op-cartao">
          <h2>Liberar pagamento do pedido #{liberacao.pedido.numero}</h2>
          <div className="op-form">
            <label className="op-inteiro">
              Justificativa
              <textarea
                value={liberacao.texto}
                onChange={(e) => setLiberacao({ ...liberacao, texto: e.target.value })}
              />
            </label>
            <div className="op-acoes">
              <button type="button" className="op-botao" onClick={() => void liberar()}>
                Liberar
              </button>
              <button type="button" className="op-botao sec" onClick={() => setLiberacao(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
