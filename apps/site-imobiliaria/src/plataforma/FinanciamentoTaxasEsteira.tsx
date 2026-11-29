import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Financiamento e esteira Corban (item 35): a tabela de taxas é mantida pela equipe (com vigência e fonte), a
 * referência do Banco Central aparece com a data da consulta, a simulação usa só a taxa cadastrada e a esteira
 * nunca gera protocolo: o número do banco é digitado pela equipe quando o banco devolve.
 */

const BANCOS = {
  caixa: "Caixa",
  bb: "Banco do Brasil",
  itau: "Itaú",
  bradesco: "Bradesco",
  santander: "Santander",
  sicredi: "Sicredi",
  sicoob: "Sicoob",
} as const;
type Banco = keyof typeof BANCOS;
const LINHAS = ["SBPE", "MCMV_FAIXA1", "MCMV_FAIXA2", "MCMV_FAIXA3"] as const;
const ETAPAS = {
  documentos: "Documentos",
  analise_credito_banco: "Análise de crédito no banco",
  avaliacao_engenharia: "Avaliação de engenharia",
  emissao_contrato: "Emissão do contrato",
  assinatura: "Assinatura",
  registro_cartorio: "Registro em cartório",
  liberacao_recursos: "Liberação dos recursos",
} as const;
type Etapa = keyof typeof ETAPAS;

export interface TaxaCadastrada {
  id: string;
  banco: Banco;
  bancoNome: string;
  linha: string;
  taxaNominalAa: number;
  taxaEfetivaAa: number;
  prazoMaximoMeses: number;
  cotaMaximaPct: number;
  vigenciaInicio: string;
  vigenciaFim?: string;
  fonteOficial: string;
  atualizadoEm: string;
}
export type ReferenciaBcb =
  | { disponivel: false; motivo: string }
  | {
      disponivel: true;
      modalidade: string;
      descricao: string;
      inicio: string;
      fim: string;
      consultadaEm: string;
      fonte: string;
      instituicoes: { instituicao: string; taxaMensal: number; taxaAnual: number }[];
      aviso: string;
    };
interface Simulacao {
  bancoNome: string;
  linha: string;
  valorFinanciadoCentavos: number;
  prazoMeses: number;
  sistemaAmortizacao: string;
  taxaNominalAa: number;
  taxaEfetivaAa: number;
  fonteOficial: string;
  dataVigencia: string;
  parcelaInicialCentavos: number;
  parcelaFinalCentavos: number;
  comprometimentoRendaPct: number;
  aprovadoPolitica30Pct: boolean;
}
interface Proposta {
  id: string;
  nomeProponente: string;
  codigoImovel: string;
  tituloImovel: string;
  bancoEscolhido: Banco;
  linhaEscolhida: string;
  taxaAplicadaAa: number;
  fonteTaxa: string;
  dataVigenciaTaxa: string;
  valorFinanciadoCentavos: number;
  parcelaInicialCentavos: number;
  etapaAtual: Etapa;
  emAtraso: boolean;
  diasAtraso: number;
  protocoloBancoOficial: string | null;
  criadoEm: string;
}

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% a.a.`;
const centavos = (v: string) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100);
const num = (v: string) => Number(v.replace(",", "."));

/** Tabela de taxas da equipe (pura, para teste): vazia diz que não há taxa cadastrada. */
export function TabelaTaxas({ taxas }: { taxas: TaxaCadastrada[] }) {
  if (!taxas.length) return <div className="op-vazio">Nenhuma taxa vigente cadastrada pela equipe.</div>;
  return (
    <table className="op-tabela">
      <thead>
        <tr>
          <th>Banco</th>
          <th>Linha</th>
          <th>Nominal</th>
          <th>Efetiva</th>
          <th>Prazo máx.</th>
          <th>Cota máx.</th>
          <th>Vigência</th>
          <th>Fonte</th>
        </tr>
      </thead>
      <tbody>
        {taxas.map((t) => (
          <tr key={t.id}>
            <td>{t.bancoNome}</td>
            <td>{t.linha}</td>
            <td className="op-num">{pct(t.taxaNominalAa)}</td>
            <td className="op-num">{pct(t.taxaEfetivaAa)}</td>
            <td className="op-num">{t.prazoMaximoMeses} meses</td>
            <td className="op-num">{t.cotaMaximaPct}%</td>
            <td>
              {dataBr(t.vigenciaInicio)}
              {t.vigenciaFim ? ` a ${dataBr(t.vigenciaFim)}` : " em diante"}
            </td>
            <td>{t.fonteOficial}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Referência do BCB com fonte e data (pura): indisponível diz o motivo, sem número inventado. */
export function ReferenciaBancoCentral({ r }: { r: ReferenciaBcb }) {
  if (!r.disponivel) return <div className="op-aviso">Referência do Banco Central indisponível: {r.motivo}</div>;
  return (
    <div>
      <p>
        {r.descricao} · período {dataBr(r.inicio)} a {dataBr(r.fim)} · consultada em{" "}
        {new Date(r.consultadaEm).toLocaleString("pt-BR")} · fonte: {r.fonte}
      </p>
      {r.instituicoes.length === 0 ? (
        <div className="op-vazio">O Banco Central não devolveu instituições para o período.</div>
      ) : (
        <ul>
          {r.instituicoes.slice(0, 10).map((i) => (
            <li key={i.instituicao}>
              {i.instituicao}: {pct(i.taxaAnual)} ({i.taxaMensal.toLocaleString("pt-BR")}% a.m.)
            </li>
          ))}
        </ul>
      )}
      <div className="op-vazio">{r.aviso}</div>
    </div>
  );
}

export function FinanciamentoTaxasEsteira() {
  const [taxas, setTaxas] = useState<TaxaCadastrada[]>([]);
  const [referencia, setReferencia] = useState<ReferenciaBcb | null>(null);
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const [simulacao, setSimulacao] = useState<Simulacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [protocolos, setProtocolos] = useState<Record<string, string>>({});
  const [taxa, setTaxa] = useState({
    banco: "caixa" as Banco,
    linha: "SBPE" as (typeof LINHAS)[number],
    taxaNominalAa: "",
    taxaEfetivaAa: "",
    prazoMaximoMeses: "",
    cotaMaximaPct: "",
    vigenciaInicio: "",
    vigenciaFim: "",
    fonteOficial: "",
  });
  const [sim, setSim] = useState({
    banco: "caixa" as Banco,
    linha: "SBPE" as (typeof LINHAS)[number],
    valorImovel: "",
    entrada: "",
    prazo: "",
    renda: "",
    sistema: "SAC" as "SAC" | "PRICE",
  });

  const carregar = useCallback(async () => {
    const [t, p] = await Promise.all([
      chamar<{ taxas: TaxaCadastrada[]; referenciaBcb: ReferenciaBcb }>("/api/financiamento/taxas"),
      chamar<{ propostas: Proposta[] }>("/api/corban/esteira/propostas"),
    ]);
    if (t.ok) {
      setTaxas(t.dados.taxas);
      setReferencia(t.dados.referenciaBcb);
    } else setErro(t.erro);
    if (p.ok) setPropostas(p.dados.propostas);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const gravarTaxa = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await chamar<{ mensagem: string }>("/api/financiamento/taxas", {
      corpo: {
        banco: taxa.banco,
        bancoNome: BANCOS[taxa.banco],
        linha: taxa.linha,
        taxaNominalAa: num(taxa.taxaNominalAa),
        taxaEfetivaAa: num(taxa.taxaEfetivaAa),
        prazoMaximoMeses: Math.round(num(taxa.prazoMaximoMeses)),
        cotaMaximaPct: Math.round(num(taxa.cotaMaximaPct)),
        vigenciaInicio: taxa.vigenciaInicio,
        ...(taxa.vigenciaFim ? { vigenciaFim: taxa.vigenciaFim } : {}),
        fonteOficial: taxa.fonteOficial,
      },
    });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAviso(r.dados.mensagem);
    await carregar();
  };

  const simular = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await chamar<{ simulacao: Simulacao }>("/api/financiamento/simular", {
      corpo: {
        banco: sim.banco,
        linha: sim.linha,
        valorImovelCentavos: centavos(sim.valorImovel),
        valorEntradaCentavos: centavos(sim.entrada || "0"),
        prazoMeses: Math.round(num(sim.prazo)),
        rendaBrutaMensalCentavos: centavos(sim.renda),
        sistemaAmortizacao: sim.sistema,
      },
    });
    if (!r.ok) {
      setSimulacao(null);
      return setErro(r.erro);
    }
    setErro(null);
    setSimulacao(r.dados.simulacao);
  };

  const registrarProtocolo = async (id: string) => {
    const r = await chamar<{ mensagem: string }>(
      `/api/corban/esteira/propostas/${encodeURIComponent(id)}/protocolo-banco`,
      {
        corpo: { protocoloBanco: protocolos[id] ?? "" },
      },
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAviso(r.dados.mensagem);
    await carregar();
  };

  const avancar = async (p: Proposta, novaEtapa: Etapa) => {
    const r = await chamar<{ mensagem: string }>(`/api/corban/esteira/propostas/${encodeURIComponent(p.id)}/etapa`, {
      corpo: { novaEtapa },
    });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAviso(r.dados.mensagem);
    await carregar();
  };

  const etapas = Object.keys(ETAPAS) as Etapa[];

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Financiamento: taxas e esteira</h1>
          <p>Taxas cadastradas pela equipe, referência do Banco Central e esteira com protocolo digitado.</p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && <div className="op-aviso ok">{aviso}</div>}

      <section className="op-cartao">
        <h2>Tabela de taxas da equipe</h2>
        <TabelaTaxas taxas={taxas} />
        <form className="op-form" onSubmit={gravarTaxa}>
          <label>
            Banco
            <select value={taxa.banco} onChange={(e) => setTaxa({ ...taxa, banco: e.target.value as Banco })}>
              {Object.entries(BANCOS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Linha
            <select
              value={taxa.linha}
              onChange={(e) => setTaxa({ ...taxa, linha: e.target.value as (typeof LINHAS)[number] })}
            >
              {LINHAS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Taxa nominal (% a.a.)
            <input
              required
              inputMode="decimal"
              value={taxa.taxaNominalAa}
              onChange={(e) => setTaxa({ ...taxa, taxaNominalAa: e.target.value })}
            />
          </label>
          <label>
            Taxa efetiva (% a.a.)
            <input
              required
              inputMode="decimal"
              value={taxa.taxaEfetivaAa}
              onChange={(e) => setTaxa({ ...taxa, taxaEfetivaAa: e.target.value })}
            />
          </label>
          <label>
            Prazo máximo (meses)
            <input
              required
              inputMode="numeric"
              value={taxa.prazoMaximoMeses}
              onChange={(e) => setTaxa({ ...taxa, prazoMaximoMeses: e.target.value })}
            />
          </label>
          <label>
            Cota máxima (%)
            <input
              required
              inputMode="numeric"
              value={taxa.cotaMaximaPct}
              onChange={(e) => setTaxa({ ...taxa, cotaMaximaPct: e.target.value })}
            />
          </label>
          <label>
            Vigência a partir de
            <input
              required
              type="date"
              value={taxa.vigenciaInicio}
              onChange={(e) => setTaxa({ ...taxa, vigenciaInicio: e.target.value })}
            />
          </label>
          <label>
            Vigência até (opcional)
            <input
              type="date"
              value={taxa.vigenciaFim}
              onChange={(e) => setTaxa({ ...taxa, vigenciaFim: e.target.value })}
            />
          </label>
          <label>
            Fonte oficial
            <input
              required
              minLength={5}
              placeholder="Tabela publicada pelo banco, com data"
              value={taxa.fonteOficial}
              onChange={(e) => setTaxa({ ...taxa, fonteOficial: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button type="submit" className="op-botao">
              Gravar taxa
            </button>
          </div>
        </form>
      </section>

      <section className="op-cartao">
        <h2>Referência do Banco Central</h2>
        {referencia ? <ReferenciaBancoCentral r={referencia} /> : <div className="op-vazio">Carregando…</div>}
      </section>

      <section className="op-cartao">
        <h2>Simulação com a taxa cadastrada</h2>
        <form className="op-form" onSubmit={simular}>
          <label>
            Banco
            <select value={sim.banco} onChange={(e) => setSim({ ...sim, banco: e.target.value as Banco })}>
              {Object.entries(BANCOS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Linha
            <select
              value={sim.linha}
              onChange={(e) => setSim({ ...sim, linha: e.target.value as (typeof LINHAS)[number] })}
            >
              {LINHAS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Valor do imóvel (R$)
            <input
              required
              inputMode="decimal"
              value={sim.valorImovel}
              onChange={(e) => setSim({ ...sim, valorImovel: e.target.value })}
            />
          </label>
          <label>
            Entrada (R$)
            <input
              inputMode="decimal"
              value={sim.entrada}
              onChange={(e) => setSim({ ...sim, entrada: e.target.value })}
            />
          </label>
          <label>
            Prazo (meses)
            <input
              required
              inputMode="numeric"
              value={sim.prazo}
              onChange={(e) => setSim({ ...sim, prazo: e.target.value })}
            />
          </label>
          <label>
            Renda bruta mensal (R$)
            <input
              required
              inputMode="decimal"
              value={sim.renda}
              onChange={(e) => setSim({ ...sim, renda: e.target.value })}
            />
          </label>
          <label>
            Sistema
            <select
              value={sim.sistema}
              onChange={(e) => setSim({ ...sim, sistema: e.target.value as "SAC" | "PRICE" })}
            >
              <option>SAC</option>
              <option>PRICE</option>
            </select>
          </label>
          <div className="op-acoes">
            <button type="submit" className="op-botao">
              Simular
            </button>
          </div>
        </form>
        {simulacao && (
          <div className="op-aviso">
            {simulacao.bancoNome} · {simulacao.linha} · {simulacao.sistemaAmortizacao} · financiado{" "}
            {reais(simulacao.valorFinanciadoCentavos)} em {simulacao.prazoMeses} meses · primeira parcela{" "}
            {reais(simulacao.parcelaInicialCentavos)} · última {reais(simulacao.parcelaFinalCentavos)} · compromete{" "}
            {simulacao.comprometimentoRendaPct}% da renda{simulacao.aprovadoPolitica30Pct ? "" : " (acima de 30%)"}.
            <br />
            Taxa {pct(simulacao.taxaNominalAa)} (efetiva {pct(simulacao.taxaEfetivaAa)}) · fonte:{" "}
            {simulacao.fonteOficial} · vigente desde {dataBr(simulacao.dataVigencia)}.
          </div>
        )}
      </section>

      <section className="op-cartao">
        <h2>Esteira de propostas</h2>
        {propostas.length === 0 ? (
          <div className="op-vazio">Nenhuma proposta na esteira.</div>
        ) : (
          <table className="op-tabela">
            <thead>
              <tr>
                <th>Proponente</th>
                <th>Imóvel</th>
                <th>Banco</th>
                <th>Taxa</th>
                <th>Etapa</th>
                <th>Protocolo do banco</th>
              </tr>
            </thead>
            <tbody>
              {propostas.map((p) => {
                const proxima = etapas[etapas.indexOf(p.etapaAtual) + 1];
                return (
                  <tr key={p.id}>
                    <td>{p.nomeProponente}</td>
                    <td>
                      {p.codigoImovel} · {p.tituloImovel}
                    </td>
                    <td>
                      {BANCOS[p.bancoEscolhido] ?? p.bancoEscolhido} · {p.linhaEscolhida}
                    </td>
                    <td>
                      {pct(p.taxaAplicadaAa)} · {p.fonteTaxa} ({dataBr(p.dataVigenciaTaxa)})
                    </td>
                    <td>
                      {ETAPAS[p.etapaAtual]}
                      {p.emAtraso ? ` · ${p.diasAtraso} dias de atraso` : ""}
                      {proxima && (
                        <button type="button" className="op-botao sec" onClick={() => void avancar(p, proxima)}>
                          Avançar para {ETAPAS[proxima]}
                        </button>
                      )}
                    </td>
                    <td>
                      {p.protocoloBancoOficial ?? (
                        <span>
                          <input
                            aria-label={`Protocolo do banco para ${p.nomeProponente}`}
                            placeholder="Digite o protocolo devolvido pelo banco"
                            value={protocolos[p.id] ?? ""}
                            onChange={(e) => setProtocolos({ ...protocolos, [p.id]: e.target.value })}
                          />
                          <button
                            type="button"
                            className="op-botao sec"
                            disabled={(protocolos[p.id] ?? "").trim().length < 4}
                            onClick={() => void registrarProtocolo(p.id)}
                          >
                            Registrar
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default FinanciamentoTaxasEsteira;
