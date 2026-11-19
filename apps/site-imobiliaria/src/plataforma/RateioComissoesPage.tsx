import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Rateio de comissão: calculado no servidor a partir do valor e do percentual do negócio e da divisão
 * definida pela gestão. Cada pagamento só fica "pago" com o comprovante; o recibo é emitido no fiscal.
 */

interface Linha {
  papel: string;
  nome: string;
  percentual: number;
  valorBruto: number;
  statusPagamento: "pendente" | "pago";
  pagamento?: { em: string; evidencia: string };
  reciboEmitido: boolean;
}
interface Rateio {
  id: string;
  contratoCodigo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoNegocio: string;
  valorNegocio: number;
  comissaoBrutaTotal: number;
  percentualComissaoTotal: number;
  split: Linha[];
  dataFechamento: string;
}
interface Divisao {
  percentualImobiliaria: number;
  percentualCaptador: number;
  percentualVendedor: number;
}
interface Pessoa {
  id: string;
  nome: string;
}

export function RateioComissoesPage() {
  const [rateios, setRateios] = useState<Rateio[]>([]);
  const [divisao, setDivisao] = useState<Divisao>({
    percentualImobiliaria: 0,
    percentualCaptador: 0,
    percentualVendedor: 0,
  });
  const [temDivisao, setTemDivisao] = useState(false);
  const [corretores, setCorretores] = useState<Pessoa[]>([]);
  const [parceiros, setParceiros] = useState<Pessoa[]>([]);
  const [imoveis, setImoveis] = useState<{ codigo: string; titulo: string }[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [form, setForm] = useState({
    imovelCodigo: "",
    valorVenda: "",
    percentualComissao: "",
    tipoNegocio: "venda",
    corretorCaptadorId: "",
    corretorVendedorId: "",
    parceiroId: "",
    percentualParceiro: "",
  });

  const carregar = useCallback(async () => {
    const [r, roleta, parc, cat] = await Promise.all([
      chamar<{ rateios: Rateio[]; regras: Divisao | null }>("/api/contratos/rateio-comissoes"),
      chamar<{ corretores: Pessoa[] }>("/api/crm/roleta-leads"),
      chamar<{ corretores: Pessoa[] }>("/api/mercado/parcerias"),
      chamar<{ imoveis: { codigo: string; titulo: string }[] }>(
        "/api/crm/visitas-roteiro/imoveis-catalogo?status=todos",
      ),
    ]);
    if (!r.ok) return setErro(r.erro);
    setRateios(r.dados.rateios);
    if (r.dados.regras) {
      setDivisao(r.dados.regras);
      setTemDivisao(true);
    }
    if (roleta.ok) setCorretores(roleta.dados.corretores);
    if (parc.ok) setParceiros(parc.dados.corretores);
    if (cat.ok) setImoveis(cat.dados.imoveis);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const resultado = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) {
      setErro(r.erro ?? "Falha.");
      setAviso(null);
    } else {
      setErro(null);
      setAviso(msg);
      await carregar();
    }
  };

  const num = (v: string) => Number(v.replace(",", "."));

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Rateio de comissões</h1>
          <p>Divisão calculada no servidor, em centavos. Pagamento só com comprovante; recibo emitido no Fiscal.</p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      <section className="op-cartao">
        <h2>Divisão padrão da empresa</h2>
        {!temDivisao && (
          <div className="op-aviso info">Defina a divisão padrão antes do primeiro rateio (precisa somar 100%).</div>
        )}
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void resultado(
              chamar("/api/contratos/rateio-comissoes/regras", { corpo: divisao }),
              "Divisão padrão salva.",
            );
          }}
        >
          {(
            [
              ["percentualImobiliaria", "Imobiliária (%)"],
              ["percentualCaptador", "Captador (%)"],
              ["percentualVendedor", "Vendedor (%)"],
            ] as const
          ).map(([campo, rotulo]) => (
            <label key={campo}>
              {rotulo}
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={divisao[campo]}
                onChange={(e) => setDivisao({ ...divisao, [campo]: Number(e.target.value) })}
              />
            </label>
          ))}
          <div className="op-acoes">
            <button type="submit" className="op-botao sec">
              Salvar divisão
            </button>
          </div>
        </form>
      </section>

      <section className="op-cartao">
        <h2>Novo rateio</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void resultado(
              chamar("/api/contratos/rateio-comissoes/calcular", {
                corpo: {
                  imovelCodigo: form.imovelCodigo,
                  valorVenda: num(form.valorVenda),
                  percentualComissao: num(form.percentualComissao),
                  tipoNegocio: form.tipoNegocio,
                  corretorCaptadorId: form.corretorCaptadorId,
                  corretorVendedorId: form.corretorVendedorId,
                  ...(form.parceiroId
                    ? { parceiroId: form.parceiroId, percentualParceiro: num(form.percentualParceiro) }
                    : {}),
                },
              }),
              "Rateio calculado e gravado.",
            );
          }}
        >
          <label>
            Imóvel
            <select
              required
              value={form.imovelCodigo}
              onChange={(e) => setForm({ ...form, imovelCodigo: e.target.value })}
            >
              <option value="">Selecione</option>
              {imoveis.map((i) => (
                <option key={i.codigo} value={i.codigo}>
                  {i.codigo} — {i.titulo}
                </option>
              ))}
            </select>
          </label>
          <label>
            Negócio
            <select value={form.tipoNegocio} onChange={(e) => setForm({ ...form, tipoNegocio: e.target.value })}>
              <option value="venda">Venda</option>
              <option value="locacao">Locação</option>
            </select>
          </label>
          <label>
            Valor do negócio (R$)
            <input
              required
              inputMode="decimal"
              value={form.valorVenda}
              onChange={(e) => setForm({ ...form, valorVenda: e.target.value })}
            />
          </label>
          <label>
            Comissão (%)
            <input
              required
              inputMode="decimal"
              value={form.percentualComissao}
              onChange={(e) => setForm({ ...form, percentualComissao: e.target.value })}
            />
          </label>
          <label>
            Captador
            <select
              required
              value={form.corretorCaptadorId}
              onChange={(e) => setForm({ ...form, corretorCaptadorId: e.target.value })}
            >
              <option value="">Selecione</option>
              {corretores.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Vendedor
            <select
              required
              value={form.corretorVendedorId}
              onChange={(e) => setForm({ ...form, corretorVendedorId: e.target.value })}
            >
              <option value="">Selecione</option>
              {corretores.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Parceiro (co-corretagem)
            <select value={form.parceiroId} onChange={(e) => setForm({ ...form, parceiroId: e.target.value })}>
              <option value="">Sem parceiro</option>
              {parceiros.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </label>
          {form.parceiroId && (
            <label>
              Parte do parceiro (% da comissão, sai da fatia do vendedor)
              <input
                required
                inputMode="decimal"
                value={form.percentualParceiro}
                onChange={(e) => setForm({ ...form, percentualParceiro: e.target.value })}
              />
            </label>
          )}
          <div className="op-acoes">
            <button type="submit" className="op-botao">
              Calcular e gravar
            </button>
          </div>
        </form>
      </section>

      <section className="op-cartao">
        <h2>Rateios</h2>
        {rateios.length === 0 ? (
          <div className="op-vazio">Nenhum rateio registrado.</div>
        ) : (
          rateios.map((r) => (
            <div key={r.id} className="op-cartao">
              <strong>
                {r.contratoCodigo} · {r.imovelCodigo} — {r.imovelTitulo}
              </strong>
              <div>
                {r.tipoNegocio === "venda" ? "Venda" : "Locação"} de {moeda(r.valorNegocio)} · comissão de{" "}
                {r.percentualComissaoTotal}% = {moeda(r.comissaoBrutaTotal)} · {dataBr(r.dataFechamento)}
              </div>
              <div className="op-tabela-rolagem">
                <table className="op-tabela">
                  <thead>
                    <tr>
                      <th>Papel</th>
                      <th>Nome</th>
                      <th className="op-num">%</th>
                      <th className="op-num">Valor</th>
                      <th>Pagamento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.split.map((l, i) => (
                      <tr key={`${r.id}-${l.papel}`}>
                        <td>{l.papel}</td>
                        <td>{l.nome}</td>
                        <td className="op-num">{l.percentual}</td>
                        <td className="op-num">{moeda(l.valorBruto)}</td>
                        <td>
                          {l.statusPagamento === "pago" ? (
                            <span className="op-selo bom" title={l.pagamento?.evidencia}>
                              Pago em {dataBr(l.pagamento?.em)}
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="op-botao sec"
                              onClick={() => {
                                const evidencia = window.prompt(
                                  "Comprovante do pagamento (ex.: identificador do Pix ou da transferência):",
                                );
                                if (!evidencia) return;
                                const data = new Date().toISOString().slice(0, 10);
                                void resultado(
                                  chamar(`/api/contratos/rateio-comissoes/${r.id}/pagamento`, {
                                    corpo: { linha: i, evidencia, data },
                                  }),
                                  "Pagamento registrado.",
                                );
                              }}
                            >
                              Registrar pagamento
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default RateioComissoesPage;
