import { useCallback, useEffect, useMemo, useState } from "react";
import ConsolidacaoMultiEmpresaPanel from "./financeiro/ConsolidacaoMultiEmpresaPanel";
import { chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Fechamento de caixas do PDV do ERP, gravado no servidor por empresa (/api/admin/erp/pdv/caixas): abertura,
 * sangria, suprimento e fechamento cego. A visão mensal soma os caixas gravados do mês. Nenhum caixa, operador ou
 * valor existe só na tela: sem caixa gravado, a lista fica vazia.
 */

interface PainelFechamentoDiarioErpKyttoProps {
  /** Mantido por compatibilidade: a empresa vem da sessão de quem está no painel. */
  empresaAtivaId?: string;
  subAbaAtiva?: string;
  exibirToast?: (msg: string) => void;
}

type Meio = "dinheiro" | "pix" | "debito" | "credito" | "outro";
const MEIOS: Array<{ id: Meio; rotulo: string }> = [
  { id: "dinheiro", rotulo: "Dinheiro" },
  { id: "pix", rotulo: "Pix" },
  { id: "debito", rotulo: "Débito" },
  { id: "credito", rotulo: "Crédito" },
  { id: "outro", rotulo: "Outro" },
];

export interface CaixaPdv {
  id: string;
  lojaId: string;
  terminal: string;
  status: "aberto" | "fechado";
  operador: string;
  abertoEm: string;
  fundoCentavos: number;
  vendasPorMeio: Record<Meio, number>;
  quantidadeVendas: number;
  sangriasCentavos: number;
  suprimentosCentavos: number;
  fechadoEm: string | null;
  contadoCentavos: number | null;
  esperadoDinheiroCentavos?: number | null;
  diferencaCentavos?: number | null;
  justificativa: string | null;
}

interface VendaPdv {
  id: string;
  numero: number;
  totalCentavos: number;
  em: string;
  nfce: { status: string; numero: number | null; mensagem: string | null };
}

interface DetalheCaixa {
  caixa: CaixaPdv;
  vendas: VendaPdv[];
}

const URL_CAIXAS = "/api/admin/erp/pdv/caixas";
const brl = (c: number | null | undefined) => moeda(typeof c === "number" ? c / 100 : null);
const paraCentavos = (v: string) => Math.round((Number(v.replace(",", ".")) || 0) * 100);
const totalVendas = (c: CaixaPdv) => Object.values(c.vendasPorMeio ?? {}).reduce((s, v) => s + v, 0);
const hojeIso = () => new Date().toISOString().slice(0, 10);

/** Totais de um conjunto de caixas gravados (usado no dia e no fechamento mensal). */
export function totaisCaixas(caixas: CaixaPdv[]) {
  const porMeio: Record<Meio, number> = { dinheiro: 0, pix: 0, debito: 0, credito: 0, outro: 0 };
  let vendas = 0;
  let quantidade = 0;
  let sangrias = 0;
  let suprimentos = 0;
  let diferencas = 0;
  let fechados = 0;
  for (const c of caixas) {
    for (const m of MEIOS) porMeio[m.id] += c.vendasPorMeio?.[m.id] ?? 0;
    vendas += totalVendas(c);
    quantidade += c.quantidadeVendas;
    sangrias += c.sangriasCentavos;
    suprimentos += c.suprimentosCentavos;
    if (c.status === "fechado") {
      fechados += 1;
      diferencas += c.diferencaCentavos ?? 0;
    }
  }
  return {
    porMeio,
    vendas,
    quantidade,
    sangrias,
    suprimentos,
    diferencas,
    fechados,
    abertos: caixas.length - fechados,
  };
}

export default function PainelFechamentoDiarioErpKytto({
  subAbaAtiva,
  exibirToast,
}: PainelFechamentoDiarioErpKyttoProps) {
  const [abaInterna, setAbaInterna] = useState<"diario" | "mensal" | "consolidado">(
    subAbaAtiva === "relatorio_fechamento" ? "mensal" : "diario",
  );
  useEffect(() => {
    if (subAbaAtiva === "relatorio_fechamento") setAbaInterna("mensal");
  }, [subAbaAtiva]);

  return (
    <div className="op-pagina">
      <div className="op-acoes" role="tablist">
        {(
          [
            ["diario", "Caixas do dia"],
            ["mensal", "Fechamento mensal"],
            ["consolidado", "Consolidado multiempresa"],
          ] as const
        ).map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={abaInterna === id}
            className={abaInterna === id ? "op-botao" : "op-botao sec"}
            onClick={() => setAbaInterna(id)}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {abaInterna === "diario" && <CaixasDoDia exibirToast={exibirToast} />}
      {abaInterna === "mensal" && <FechamentoMensal />}
      {abaInterna === "consolidado" && <ConsolidacaoMultiEmpresaPanel toast={exibirToast} />}
    </div>
  );
}

function CaixasDoDia({ exibirToast }: { exibirToast?: (msg: string) => void }) {
  const [data, setData] = useState(hojeIso);
  const [caixas, setCaixas] = useState<CaixaPdv[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [abertura, setAbertura] = useState({ lojaId: "", terminal: "", fundo: "" });
  const [movimento, setMovimento] = useState<{
    caixa: CaixaPdv;
    tipo: "sangria" | "suprimento";
    valor: string;
    motivo: string;
  } | null>(null);
  const [fechamento, setFechamento] = useState<{ caixa: CaixaPdv; contado: string; justificativa: string } | null>(
    null,
  );
  const [detalhe, setDetalhe] = useState<DetalheCaixa | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamar<{ caixas: CaixaPdv[] }>(`${URL_CAIXAS}?data=${encodeURIComponent(data)}`);
    if (r.ok) {
      setCaixas(r.dados.caixas ?? []);
      setErro(null);
    } else {
      setCaixas(null);
      setErro(r.erro);
    }
  }, [data]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const informar = (msg: string) => {
    setAviso(msg);
    exibirToast?.(msg);
  };

  const abrir = async () => {
    const r = await chamar<{ caixa: CaixaPdv }>(URL_CAIXAS, {
      corpo: {
        lojaId: abertura.lojaId.trim(),
        terminal: abertura.terminal.trim(),
        fundoCentavos: paraCentavos(abertura.fundo),
      },
    });
    if (!r.ok) return setErro(r.erro);
    informar(`Caixa ${r.dados.caixa.terminal} aberto.`);
    setAbertura({ lojaId: "", terminal: "", fundo: "" });
    void carregar();
  };

  const movimentar = async () => {
    if (!movimento) return;
    const r = await chamar<{ caixa: CaixaPdv }>(`${URL_CAIXAS}/${movimento.caixa.id}/${movimento.tipo}`, {
      corpo: { valorCentavos: paraCentavos(movimento.valor), motivo: movimento.motivo.trim() },
    });
    if (!r.ok) return setErro(r.erro);
    informar(
      `${movimento.tipo === "sangria" ? "Sangria" : "Suprimento"} gravado no caixa ${movimento.caixa.terminal}.`,
    );
    setMovimento(null);
    void carregar();
  };

  const fechar = async () => {
    if (!fechamento) return;
    const r = await chamar<{ caixa: CaixaPdv; diferencaNoRazao: boolean }>(
      `${URL_CAIXAS}/${fechamento.caixa.id}/fechar`,
      {
        corpo: {
          contadoCentavos: paraCentavos(fechamento.contado),
          ...(fechamento.justificativa.trim() ? { justificativa: fechamento.justificativa.trim() } : {}),
        },
      },
    );
    if (!r.ok) return setErro(r.erro);
    const c = r.dados.caixa;
    informar(
      c.diferencaCentavos
        ? `Caixa fechado com diferença de ${brl(c.diferencaCentavos)}${r.dados.diferencaNoRazao ? " (lançada no razão)" : " (não lançada no razão)"}.`
        : "Caixa fechado sem diferença.",
    );
    setFechamento(null);
    void carregar();
  };

  const verDetalhe = async (c: CaixaPdv) => {
    const r = await chamar<DetalheCaixa>(`${URL_CAIXAS}/${c.id}`);
    if (!r.ok) return setErro(r.erro);
    setDetalhe(r.dados);
  };

  const totais = useMemo(() => totaisCaixas(caixas ?? []), [caixas]);

  return (
    <>
      <section className="op-cartao">
        <h2>Caixas do PDV</h2>
        <div className="op-form">
          <label>
            Dia
            <input type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </label>
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={() => void carregar()}>
              Atualizar
            </button>
          </div>
        </div>
        {erro && <p className="op-aviso erro">{erro}</p>}
        {aviso && <p className="op-aviso ok">{aviso}</p>}
        {caixas && caixas.length === 0 && <p className="op-vazio">Nenhum caixa gravado neste dia.</p>}
        {caixas && caixas.length > 0 && (
          <>
            <div className="op-grade">
              <div className="op-indicador">
                <strong>{brl(totais.vendas)}</strong>
                <span>vendas gravadas ({totais.quantidade})</span>
              </div>
              <div className="op-indicador">
                <strong>{totais.abertos}</strong>
                <span>caixas abertos</span>
              </div>
              <div className="op-indicador">
                <strong>{totais.fechados}</strong>
                <span>caixas fechados</span>
              </div>
              <div className="op-indicador">
                <strong>{brl(totais.diferencas)}</strong>
                <span>diferença apurada nos fechados</span>
              </div>
            </div>
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Loja / terminal</th>
                    <th>Abertura</th>
                    <th>Situação</th>
                    <th className="op-num">Fundo</th>
                    <th className="op-num">Vendas</th>
                    <th className="op-num">Sangrias</th>
                    <th className="op-num">Suprimentos</th>
                    <th className="op-num">Contado</th>
                    <th className="op-num">Diferença</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {caixas.map((c) => (
                    <tr key={c.id}>
                      <td>
                        {c.lojaId} · {c.terminal}
                      </td>
                      <td>{dataBr(c.abertoEm)}</td>
                      <td>
                        <span className={c.status === "aberto" ? "op-selo alerta" : "op-selo bom"}>
                          {c.status === "aberto" ? "Aberto" : `Fechado ${dataBr(c.fechadoEm)}`}
                        </span>
                      </td>
                      <td className="op-num">{brl(c.fundoCentavos)}</td>
                      <td className="op-num">{brl(totalVendas(c))}</td>
                      <td className="op-num">{brl(c.sangriasCentavos)}</td>
                      <td className="op-num">{brl(c.suprimentosCentavos)}</td>
                      <td className="op-num">{c.status === "fechado" ? brl(c.contadoCentavos) : "fechamento cego"}</td>
                      <td className="op-num">{c.status === "fechado" ? brl(c.diferencaCentavos) : "—"}</td>
                      <td>
                        <div className="op-acoes">
                          <button type="button" className="op-botao sec" onClick={() => void verDetalhe(c)}>
                            Leitura
                          </button>
                          {c.status === "aberto" && (
                            <>
                              <button
                                type="button"
                                className="op-botao sec"
                                onClick={() => setMovimento({ caixa: c, tipo: "sangria", valor: "", motivo: "" })}
                              >
                                Sangria
                              </button>
                              <button
                                type="button"
                                className="op-botao sec"
                                onClick={() => setMovimento({ caixa: c, tipo: "suprimento", valor: "", motivo: "" })}
                              >
                                Suprimento
                              </button>
                              <button
                                type="button"
                                className="op-botao"
                                onClick={() => setFechamento({ caixa: c, contado: "", justificativa: "" })}
                              >
                                Fechar
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {movimento && (
        <section className="op-cartao">
          <h2>
            {movimento.tipo === "sangria" ? "Sangria" : "Suprimento"} · {movimento.caixa.terminal}
          </h2>
          <div className="op-form">
            <label>
              Valor (R$)
              <input
                inputMode="decimal"
                value={movimento.valor}
                onChange={(e) => setMovimento({ ...movimento, valor: e.target.value })}
              />
            </label>
            <label className="op-inteiro">
              Motivo
              <input
                value={movimento.motivo}
                onChange={(e) => setMovimento({ ...movimento, motivo: e.target.value })}
              />
            </label>
            <div className="op-acoes">
              <button type="button" className="op-botao" onClick={() => void movimentar()}>
                Gravar
              </button>
              <button type="button" className="op-botao sec" onClick={() => setMovimento(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </section>
      )}

      {fechamento && (
        <section className="op-cartao">
          <h2>Fechamento cego · {fechamento.caixa.terminal}</h2>
          <p className="op-aviso info">
            Conte o dinheiro da gaveta. O esperado só aparece depois do fechamento; havendo diferença, informe a
            justificativa.
          </p>
          <div className="op-form">
            <label>
              Dinheiro contado (R$)
              <input
                inputMode="decimal"
                value={fechamento.contado}
                onChange={(e) => setFechamento({ ...fechamento, contado: e.target.value })}
              />
            </label>
            <label className="op-inteiro">
              Justificativa (se houver diferença)
              <textarea
                value={fechamento.justificativa}
                onChange={(e) => setFechamento({ ...fechamento, justificativa: e.target.value })}
              />
            </label>
            <div className="op-acoes">
              <button type="button" className="op-botao" onClick={() => void fechar()}>
                Fechar caixa
              </button>
              <button type="button" className="op-botao sec" onClick={() => setFechamento(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </section>
      )}

      {detalhe && (
        <section className="op-cartao">
          <h2>
            Leitura do caixa {detalhe.caixa.lojaId} · {detalhe.caixa.terminal}
          </h2>
          <div className="op-grade">
            {MEIOS.map((m) => (
              <div key={m.id} className="op-indicador">
                <strong>{brl(detalhe.caixa.vendasPorMeio?.[m.id] ?? 0)}</strong>
                <span>{m.rotulo}</span>
              </div>
            ))}
          </div>
          {detalhe.vendas.length === 0 ? (
            <p className="op-vazio">Nenhuma venda gravada neste caixa.</p>
          ) : (
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Venda</th>
                    <th>Quando</th>
                    <th className="op-num">Total</th>
                    <th>NFC-e</th>
                  </tr>
                </thead>
                <tbody>
                  {detalhe.vendas.map((v) => (
                    <tr key={v.id}>
                      <td>#{v.numero}</td>
                      <td>{dataBr(v.em)}</td>
                      <td className="op-num">{brl(v.totalCentavos)}</td>
                      <td>
                        {v.nfce.status}
                        {v.nfce.numero ? ` nº ${v.nfce.numero}` : ""}
                        {v.nfce.mensagem ? ` · ${v.nfce.mensagem}` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={() => setDetalhe(null)}>
              Fechar leitura
            </button>
          </div>
        </section>
      )}

      <section className="op-cartao">
        <h2>Abrir caixa</h2>
        <div className="op-form">
          <label>
            Loja
            <input value={abertura.lojaId} onChange={(e) => setAbertura({ ...abertura, lojaId: e.target.value })} />
          </label>
          <label>
            Terminal
            <input value={abertura.terminal} onChange={(e) => setAbertura({ ...abertura, terminal: e.target.value })} />
          </label>
          <label>
            Fundo de troco (R$)
            <input
              inputMode="decimal"
              value={abertura.fundo}
              onChange={(e) => setAbertura({ ...abertura, fundo: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={!abertura.lojaId.trim() || !abertura.terminal.trim()}
              onClick={() => void abrir()}
            >
              Abrir caixa
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function FechamentoMensal() {
  const [mes, setMes] = useState(() => hojeIso().slice(0, 7));
  const [caixas, setCaixas] = useState<CaixaPdv[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamar<{ caixas: CaixaPdv[] }>(URL_CAIXAS);
    if (r.ok) {
      setCaixas((r.dados.caixas ?? []).filter((c) => c.abertoEm.slice(0, 7) === mes));
      setErro(null);
    } else {
      setCaixas(null);
      setErro(r.erro);
    }
  }, [mes]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const t = useMemo(() => totaisCaixas(caixas ?? []), [caixas]);
  const porDia = useMemo(() => {
    const m = new Map<string, CaixaPdv[]>();
    for (const c of caixas ?? []) {
      const d = c.abertoEm.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), c]);
    }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [caixas]);

  return (
    <section className="op-cartao">
      <h2>Fechamento mensal dos caixas</h2>
      <div className="op-form">
        <label>
          Mês
          <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        </label>
      </div>
      {erro && <p className="op-aviso erro">{erro}</p>}
      {caixas && caixas.length === 0 && <p className="op-vazio">Nenhum caixa gravado neste mês.</p>}
      {caixas && caixas.length > 0 && (
        <>
          {t.abertos > 0 && (
            <p className="op-aviso erro">
              {t.abertos} caixa(s) do mês ainda aberto(s): o fechamento só fica completo depois de fechá-los.
            </p>
          )}
          <div className="op-grade">
            <div className="op-indicador">
              <strong>{brl(t.vendas)}</strong>
              <span>vendas do mês ({t.quantidade})</span>
            </div>
            {MEIOS.map((m) => (
              <div key={m.id} className="op-indicador">
                <strong>{brl(t.porMeio[m.id])}</strong>
                <span>{m.rotulo}</span>
              </div>
            ))}
            <div className="op-indicador">
              <strong>{brl(t.sangrias)}</strong>
              <span>sangrias</span>
            </div>
            <div className="op-indicador">
              <strong>{brl(t.diferencas)}</strong>
              <span>quebras e sobras ({t.fechados} fechados)</span>
            </div>
          </div>
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Dia</th>
                  <th className="op-num">Caixas</th>
                  <th className="op-num">Vendas</th>
                  <th className="op-num">Diferença</th>
                </tr>
              </thead>
              <tbody>
                {porDia.map(([dia, lista]) => {
                  const d = totaisCaixas(lista);
                  return (
                    <tr key={dia}>
                      <td>{dataBr(dia)}</td>
                      <td className="op-num">{lista.length}</td>
                      <td className="op-num">{brl(d.vendas)}</td>
                      <td className="op-num">{brl(d.diferencas)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
