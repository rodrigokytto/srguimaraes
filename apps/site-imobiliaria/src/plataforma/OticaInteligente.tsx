import {
  AlertTriangle,
  Calculator,
  Camera,
  CheckCircle2,
  Download,
  FileScan,
  Glasses,
  Repeat,
  Send,
  Sparkles,
  Truck,
} from "lucide-react";
import { type FormEvent, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api, fetchPainel, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

/*
 * Telas da ótica inteligente: balcão (recomendação, provador e crediário), estoque inteligente, métricas,
 * laboratórios, ações da OS (remontagem, pedido OMA, aviso) e leitura de receita por foto.
 * Nenhuma delas manda receita para fora do módulo: a foto vai só ao leitor e volta como rascunho.
 */

type Resumo = Awaited<ReturnType<typeof api.otica.resumo.query>>;
type Os = Awaited<ReturnType<typeof api.otica.os.listar.query>>[number];
export type Rascunho = Awaited<ReturnType<typeof api.otica.receitas.ler.mutate>>;

const Provador = lazy(() => import("./ProvadorVirtual"));
const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");
const cliente = (id: string) => `Cliente ${id.slice(0, 8)}`;
const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
const ROTULO: Record<string, string> = {
  retangular: "Retangular",
  quadrado: "Quadrado",
  redondo: "Redondo",
  oval: "Oval",
  gatinho: "Gatinho",
  aviador: "Aviador",
  hexagonal: "Hexagonal",
  geometrico: "Geométrico",
  coracao: "Coração",
  losango: "Losango",
  oblongo: "Alongado",
  acetato: "Acetato",
  metal: "Metal",
  titanio: "Titânio",
  tr90: "TR90",
  misto: "Misto",
  classico: "Clássico",
  moderno: "Moderno",
  esportivo: "Esportivo",
  minimalista: "Minimalista",
  marcante: "Marcante",
  feminino: "Feminino",
  masculino: "Masculino",
  unissex: "Unissex",
  infantil: "Infantil",
};
const rotulo = (v: string) => ROTULO[v] ?? v;

function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const executar = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await fazer();
      setMensagem(sucesso);
      return true;
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const avisos = (
    <>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" className="otica-ok">
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos, setMensagem };
}
function Vazio({ children }: { children: ReactNode }) {
  return <p className="otica-vazio">{children}</p>;
}
function SeletorLoja(props: { resumo: Resumo; valor: string; mudar: (v: string) => void; todas?: boolean }) {
  return (
    <label>
      Loja
      <select value={props.valor} onChange={(e) => props.mudar(e.target.value)}>
        {props.todas && <option value="">Todas as lojas</option>}
        {props.resumo.lojas.map((l) => (
          <option key={l.id} value={l.id}>
            {l.nome}
          </option>
        ))}
      </select>
    </label>
  );
}

// ---------- Balcão ----------

export function Balcao({ resumo }: { resumo: Resumo }) {
  const [loja, setLoja] = useState(resumo.lojas[0]?.id ?? "");
  const [rosto, setRosto] = useState("");
  const [estilo, setEstilo] = useState("");
  const [publico, setPublico] = useState("");
  const [precoMax, setPrecoMax] = useState("");
  const [tipoLente, setTipoLente] = useState("");
  const [base, setBase] = useState<string | null>(null);
  const [provar, setProvar] = useState(false);
  const pedido = {
    lojaId: loja,
    formatoRosto: (rosto || undefined) as never,
    estilo: (estilo || undefined) as never,
    publico: (publico || undefined) as never,
    precoMaxCentavos: precoMax
      ? Math.round(Number(precoMax.replace(/\./g, "").replace(",", ".")) * 100) || undefined
      : undefined,
    tipoLente: (tipoLente || undefined) as never,
    somenteEmEstoque: true,
  };
  const sugestoes = useCarregar(
    async () => (loja ? api.otica.recomendacao.armacoes.query(pedido) : []),
    [loja, rosto, estilo, publico, precoMax, tipoLente],
  );
  const parecidas = useCarregar(
    async () => (base && loja ? api.otica.recomendacao.parecidas.query({ lojaId: loja, produtoId: base }) : null),
    [base, loja],
  );
  const L = resumo.listas;
  const lista = sugestoes.dados ?? [];
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>
            <Sparkles size={18} aria-hidden="true" /> Sugestão de armações
          </h2>
          <button type="button" className="plat-botao sec" onClick={() => setProvar(!provar)} aria-pressed={provar}>
            <Camera aria-hidden="true" /> {provar ? "Fechar provador" : "Provador virtual"}
          </button>
        </div>
        <p className="grupo-ajuda">
          Ordena as armações da loja pelo formato do rosto, estilo, público, preço e altura do aro, e explica o porquê.
          É sugestão de estilo: o cliente e o vendedor decidem. Não indica grau nem tipo de lente.
        </p>
        <div className="grupo-form otica-filtros-balcao">
          <SeletorLoja resumo={resumo} valor={loja} mudar={setLoja} />
          <label>
            Formato do rosto
            <select value={rosto} onChange={(e) => setRosto(e.target.value)}>
              <option value="">Não informado</option>
              {L.formatosRosto.map((f) => (
                <option key={f} value={f}>
                  {rotulo(f)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Estilo
            <select value={estilo} onChange={(e) => setEstilo(e.target.value)}>
              <option value="">Qualquer</option>
              {L.estilos.map((f) => (
                <option key={f} value={f}>
                  {rotulo(f)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Para
            <select value={publico} onChange={(e) => setPublico(e.target.value)}>
              <option value="">Qualquer público</option>
              {L.publicos.map((f) => (
                <option key={f} value={f}>
                  {rotulo(f)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Até (R$)
            <input
              value={precoMax}
              inputMode="decimal"
              placeholder="500,00"
              onChange={(e) => setPrecoMax(e.target.value)}
            />
          </label>
          <label>
            Lente
            <select value={tipoLente} onChange={(e) => setTipoLente(e.target.value)}>
              <option value="">Não informado</option>
              <option value="monofocal">Monofocal</option>
              <option value="multifocal">Com adição (multifocal)</option>
            </select>
          </label>
        </div>
        {provar && (
          <Suspense fallback={<Carregando texto="Abrindo o provador…" />}>
            <Provador armacoes={lista} />
          </Suspense>
        )}
        {sugestoes.erro ? (
          <Erro mensagem={sugestoes.erro} tentar={sugestoes.recarregar} />
        ) : !sugestoes.dados ? (
          <Carregando texto="Buscando armações…" />
        ) : lista.length === 0 ? (
          <Vazio>
            Nenhuma armação com atributos e estoque nesta loja. Cadastre formato, material e estilo em Estoque por loja.
          </Vazio>
        ) : (
          <ol className="otica-sugestoes">
            {lista.map((s) => (
              <li key={s.produtoId}>
                <div className="otica-sugestao-topo">
                  <strong>{s.descricao}</strong>
                  <span>{reais(s.precoVendaCentavos)}</span>
                </div>
                <div className="grupo-ajuda">
                  {s.codigo} · {s.marca} · {s.saldoNaLoja} em estoque
                </div>
                <ul>
                  {s.motivos.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="grupo-link"
                  onClick={() => setBase(base === s.produtoId ? null : s.produtoId)}
                >
                  {base === s.produtoId ? "Fechar parecidas" : "Ver parecidas com esta"}
                </button>
                {base === s.produtoId && parecidas.dados && (
                  <ul className="otica-parecidas">
                    {parecidas.dados.length === 0 && <li>Nenhuma armação parecida cadastrada.</li>}
                    {parecidas.dados.map((p) => (
                      <li key={p.produtoId}>
                        <strong>{p.descricao}</strong> · {reais(p.precoVendaCentavos)} · {p.saldoNaLoja} em estoque
                        <div className="grupo-ajuda">{p.motivos.join(" ")}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
      {resumo.permissoes.vender && <Crediario resumo={resumo} />}
    </div>
  );
}

function Crediario({ resumo }: { resumo: Resumo }) {
  const c = resumo.crediario;
  const [valor, setValor] = useState("");
  const [entrada, setEntrada] = useState("");
  const [parcelas, setParcelas] = useState(Math.min(10, c.parcelasMaximas));
  const paraCentavos = (v: string) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100) || 0;
  const sim = useCarregar(
    async () =>
      paraCentavos(valor) > 0
        ? api.otica.crediario.simular.query({
            valorCentavos: paraCentavos(valor),
            entradaCentavos: paraCentavos(entrada),
            parcelas,
          })
        : null,
    [valor, entrada, parcelas],
  );
  return (
    <div className="grupo-cartao">
      <h2>
        <Calculator size={18} aria-hidden="true" /> Crediário do grupo
      </h2>
      <p className="grupo-ajuda">
        Simulação com o que o Código de Defesa do Consumidor exige (art. 52). Até {c.parcelasSemJuros}x sem juros;
        acima, {pct(c.taxaMensalPercent)} ao mês. A aprovação depende da análise de crédito; receita e saúde nunca
        entram nela.
      </p>
      <div className="grupo-form">
        <label>
          Valor da venda (R$)
          <input value={valor} inputMode="decimal" placeholder="1.280,00" onChange={(e) => setValor(e.target.value)} />
        </label>
        <label>
          Entrada (R$)
          <input value={entrada} inputMode="decimal" placeholder="0,00" onChange={(e) => setEntrada(e.target.value)} />
        </label>
        <label>
          Parcelas
          <select value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
            {Array.from({ length: c.parcelasMaximas }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}x
              </option>
            ))}
          </select>
        </label>
      </div>
      {sim.erro && <Erro mensagem={sim.erro} tentar={sim.recarregar} />}
      {sim.dados && (
        <dl className="otica-cdc">
          <div>
            <dt>Preço à vista</dt>
            <dd>{reais(sim.dados.precoAVistaCentavos)}</dd>
          </div>
          <div>
            <dt>Entrada</dt>
            <dd>{reais(sim.dados.entradaCentavos)}</dd>
          </div>
          <div>
            <dt>Parcelas</dt>
            <dd>
              <strong>
                {sim.dados.parcelas}x de {reais(sim.dados.parcelaCentavos)}
              </strong>
            </dd>
          </div>
          <div>
            <dt>Juros ao mês</dt>
            <dd>{sim.dados.semJuros ? "Sem juros" : pct(sim.dados.jurosMensalPercent)}</dd>
          </div>
          <div>
            <dt>Taxa efetiva anual</dt>
            <dd>{sim.dados.semJuros ? "—" : pct(sim.dados.taxaEfetivaAnualPercent)}</dd>
          </div>
          <div>
            <dt>Juros no total</dt>
            <dd>{reais(sim.dados.jurosTotalCentavos)}</dd>
          </div>
          <div>
            <dt>Total a prazo</dt>
            <dd>{reais(sim.dados.totalAPrazoCentavos)}</dd>
          </div>
        </dl>
      )}
      {sim.dados && <p className="grupo-ajuda">{sim.dados.aviso}</p>}
    </div>
  );
}

// ---------- Estoque inteligente ----------

const SITUACAO: Record<string, string> = {
  falta: "Em falta",
  repor: "Repor",
  parado: "Parado +180 dias",
  excesso: "Excesso",
  sem_giro: "Sem giro",
  ok: "Em dia",
};

export function EstoqueInteligente({ resumo }: { resumo: Resumo }) {
  const [loja, setLoja] = useState("");
  const r = useCarregar(async () => api.otica.estoqueInteligente.query({ lojaId: loja || undefined }), [loja]);
  const acao = useAcao();
  const nomeLoja = (id: string) => resumo.lojas.find((l) => l.id === id)?.nome ?? "—";
  const [soAtencao, setSoAtencao] = useState(true);
  const itens = (r.dados?.itens ?? []).filter((i) => !soAtencao || i.situacao !== "ok");
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>
            <Truck size={18} aria-hidden="true" /> Transferir antes de comprar
          </h2>
          <SeletorLoja resumo={resumo} valor={loja} mudar={setLoja} todas />
        </div>
        <p className="grupo-ajuda">
          Peças paradas ou sobrando numa loja que vendem em outra. A transferência só acontece quando alguém confirma.
        </p>
        {acao.avisos}
        {r.erro ? (
          <Erro mensagem={r.erro} tentar={r.recarregar} />
        ) : !r.dados ? (
          <Carregando texto="Calculando demanda das lojas…" />
        ) : r.dados.transferencias.length === 0 ? (
          <Vazio>Nenhuma transferência sugerida agora.</Vazio>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <caption className="so-leitor">Transferências sugeridas entre lojas</caption>
              <thead>
                <tr>
                  <th scope="col">Produto</th>
                  <th scope="col">De</th>
                  <th scope="col">Para</th>
                  <th scope="col">Qtd.</th>
                  <th scope="col">Por quê</th>
                  {resumo.permissoes.estoque && <th scope="col">Ação</th>}
                </tr>
              </thead>
              <tbody>
                {r.dados.transferencias.map((t) => (
                  <tr key={`${t.produtoId}-${t.origemId}-${t.destinoId}`}>
                    <td>
                      {t.codigo}
                      <div className="grupo-ajuda">{t.descricao}</div>
                    </td>
                    <td>{nomeLoja(t.origemId)}</td>
                    <td>{nomeLoja(t.destinoId)}</td>
                    <td className="num">{t.quantidade}</td>
                    <td>{t.motivo}</td>
                    {resumo.permissoes.estoque && (
                      <td>
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          disabled={acao.ocupado}
                          onClick={() =>
                            void acao
                              .executar(
                                () =>
                                  api.otica.estoque.transferir.mutate({
                                    origemId: t.origemId,
                                    destinoId: t.destinoId,
                                    produtoId: t.produtoId,
                                    quantidade: t.quantidade,
                                    referencia: "Sugestão do estoque inteligente",
                                  }),
                                `${t.quantidade}× ${t.codigo} transferido para ${nomeLoja(t.destinoId)}.`,
                              )
                              .then((ok) => ok && r.recarregar())
                          }
                        >
                          <Repeat aria-hidden="true" /> Transferir
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Demanda, cobertura e reposição</h2>
          <label className="otica-marcar">
            <input type="checkbox" checked={soAtencao} onChange={(e) => setSoAtencao(e.target.checked)} /> Só o que pede
            atenção
          </label>
        </div>
        <p className="grupo-ajuda">
          Previsão pelo método de Croston (SBA), próprio para peças que vendem pouco e de vez em quando. Cobertura =
          dias que o saldo dura no ritmo previsto; ponto de pedido considera o prazo de reposição e uma semana de
          segurança.
        </p>
        {r.dados && itens.length === 0 && <Vazio>Tudo em dia.</Vazio>}
        {r.dados && itens.length > 0 && (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <caption className="so-leitor">Situação do estoque por loja e produto</caption>
              <thead>
                <tr>
                  <th scope="col">Produto</th>
                  <th scope="col">Loja</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Saldo</th>
                  <th scope="col">Vendidos 90 dias</th>
                  <th scope="col">Previsão/semana</th>
                  <th scope="col">Cobertura</th>
                  <th scope="col">Comprar</th>
                  <th scope="col">Última venda</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((i) => (
                  <tr key={`${i.lojaId}-${i.produtoId}`}>
                    <td>
                      {i.codigo}
                      <div className="grupo-ajuda">{i.descricao}</div>
                    </td>
                    <td>{nomeLoja(i.lojaId)}</td>
                    <td>
                      <span className={`otica-status estoque-${i.situacao}`}>{SITUACAO[i.situacao]}</span>
                      {i.parado && <div className="grupo-ajuda">{reais(i.valorParadoCentavos)} parado a custo</div>}
                    </td>
                    <td className="num">{i.saldo}</td>
                    <td className="num">{i.vendidos90Dias}</td>
                    <td className="num">{i.demandaSemanal.toLocaleString("pt-BR")}</td>
                    <td className="num">{i.coberturaDias === null ? "—" : `${i.coberturaDias} dias`}</td>
                    <td className="num">{i.comprarSugerido || "—"}</td>
                    <td>{i.ultimaVenda ? data(i.ultimaVenda) : "Nunca"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Recompra preditiva ----------

const MOMENTO: Record<string, string> = {
  agora: "Momento de trocar",
  em_breve: "Em breve",
  reativar: "Reativar",
  cedo: "Ainda cedo",
};

export function RecompraPreditiva({ resumo }: { resumo: Resumo }) {
  const [loja, setLoja] = useState("");
  const r = useCarregar(async () => api.otica.recompra.previsao.query({ lojaId: loja || undefined }), [loja]);
  const nomeLoja = (id: string) => resumo.lojas.find((l) => l.id === id)?.nome ?? "—";
  return (
    <div className="grupo-cartao">
      <div className="grupo-topo">
        <h2>Quem está na hora de voltar</h2>
        <SeletorLoja resumo={resumo} valor={loja} mudar={setLoja} todas />
      </div>
      <p className="grupo-ajuda">
        Probabilidade pela curva de Weibull ajustada aos intervalos de recompra gravados nesta ótica; com pouca amostra,
        pelo ritmo de cada cliente. Só entra quem tem base para ofertas da própria empresa; o contato segue o limite do
        grupo.
      </p>
      {r.erro ? (
        <Erro mensagem={r.erro} tentar={r.recarregar} />
      ) : !r.dados ? (
        <Carregando texto="Calculando previsão…" />
      ) : (
        <>
          <p className="grupo-ajuda" role="note">
            {r.dados.modelo.origem === "mle" ? "Modelo ajustado: " : "Regra simples: "}
            {r.dados.modelo.descricao}
          </p>
          {r.dados.bloqueadosSemConsentimento > 0 && (
            <p className="grupo-aviso" role="note">
              {r.dados.bloqueadosSemConsentimento} cliente(s) ficaram de fora por não ter consentimento de marketing
              registrado.
            </p>
          )}
          {r.dados.itens.length === 0 ? (
            <Vazio>Nenhum cliente com consentimento na previsão.</Vazio>
          ) : (
            <div className="otica-tabela-rolagem">
              <table className="otica-tabela">
                <caption className="so-leitor">Previsão de recompra por cliente</caption>
                <thead>
                  <tr>
                    <th scope="col">Cliente</th>
                    <th scope="col">Loja</th>
                    <th scope="col">Momento</th>
                    <th scope="col">Chance</th>
                    <th scope="col">Ticket médio</th>
                    <th scope="col">Por quê</th>
                  </tr>
                </thead>
                <tbody>
                  {r.dados.itens.map((i) => (
                    <tr key={i.pessoaId}>
                      <td title={i.pessoaId}>{cliente(i.pessoaId)}</td>
                      <td>{nomeLoja(i.lojaId)}</td>
                      <td>
                        <span className={`otica-status momento-${i.momento}`}>{MOMENTO[i.momento]}</span>
                      </td>
                      <td className="num">{Math.round(i.probabilidade * 100)}%</td>
                      <td className="num">{reais(i.ticketMedioCentavos)}</td>
                      <td>{i.motivos.join(" ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ---------- Métricas ----------

export function Metricas() {
  const [periodo, setPeriodo] = useState(90);
  const r = useCarregar(async () => api.otica.metricas.query({ periodoDias: periodo }), [periodo]);
  const valor = (m: { valor: number | null; unidade: string }) => {
    if (m.valor === null) return "—";
    if (m.unidade === "R$") return (m.valor as number).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    if (m.unidade === "%") return pct(m.valor);
    if (m.unidade === "vezes/ano") return `${m.valor.toLocaleString("pt-BR")}x/ano`;
    return m.valor.toLocaleString("pt-BR");
  };
  return (
    <div className="grupo-cartao">
      <div className="grupo-topo">
        <h2>Indicadores da ótica</h2>
        <label>
          Período
          <select value={periodo} onChange={(e) => setPeriodo(Number(e.target.value))}>
            <option value={30}>30 dias</option>
            <option value={90}>90 dias</option>
            <option value={180}>180 dias</option>
            <option value={365}>12 meses</option>
          </select>
        </label>
      </div>
      <p className="grupo-ajuda">
        Linha de base antes de qualquer IA: cada indicador traz a meta e a referência de mercado. Onde não há referência
        pública no Brasil, a comparação é com a própria base.
      </p>
      {r.erro ? (
        <Erro mensagem={r.erro} tentar={r.recarregar} />
      ) : !r.dados ? (
        <Carregando texto="Calculando indicadores…" />
      ) : (
        <div className="otica-metricas">
          {r.dados.metricas.map((m) => (
            <div key={m.chave} className={`otica-metrica ${m.ok === true ? "ok" : m.ok === false ? "atencao" : ""}`}>
              <span>{m.nome}</span>
              <strong>{valor(m)}</strong>
              <small>
                Meta {m.meta}
                {m.ok === true && <CheckCircle2 size={14} aria-label="dentro da meta" />}
                {m.ok === false && <AlertTriangle size={14} aria-label="fora da meta" />}
              </small>
              <small className="grupo-ajuda">{m.detalhe}</small>
              <small className="grupo-ajuda">Referência: {m.referencia}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Laboratórios ----------

export function Laboratorios({ resumo, aoSalvar }: { resumo: Resumo; aoSalvar: () => void }) {
  const acao = useAcao();
  const salvar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    const ok = await acao.executar(
      () =>
        api.otica.laboratorios.salvar.mutate({
          nome: String(f.get("nome") ?? "").trim(),
          cidade: String(f.get("cidade") ?? "").trim() || undefined,
          prazoMonofocalDias: Number(f.get("mono")),
          prazoMultifocalDias: Number(f.get("multi")),
          aceitaOma: f.get("oma") === "on",
          canalPedido: String(f.get("canal") ?? "").trim() || undefined,
        }),
      "Laboratório cadastrado.",
    );
    if (ok) {
      form.reset();
      aoSalvar();
    }
  };
  return (
    <div className="grupo-cartao">
      <h2>Laboratórios</h2>
      {resumo.laboratorios.length === 0 ? (
        <Vazio>Nenhum laboratório cadastrado: o prazo da OS precisa ser digitado.</Vazio>
      ) : (
        <ul className="otica-labs">
          {resumo.laboratorios.map((l) => (
            <li key={l.id}>
              <strong>{l.nome}</strong>
              {l.cidade ? ` · ${l.cidade}` : ""} · monofocal {l.prazoMonofocalDias} dias úteis · multifocal{" "}
              {l.prazoMultifocalDias} dias úteis {l.aceitaOma ? "· aceita arquivo OMA" : ""}
              {l.aceitaOma && resumo.permissoes.os && (
                <EnvioLaboratorio laboratorioId={l.id} podeEditar={resumo.permissoes.estoque} />
              )}
            </li>
          ))}
        </ul>
      )}
      {resumo.permissoes.os && (
        <details>
          <summary>Cadastrar laboratório</summary>
          <form className="grupo-form" onSubmit={salvar}>
            {acao.avisos}
            <label>
              Nome
              <input name="nome" required minLength={2} maxLength={120} />
            </label>
            <label>
              Cidade
              <input name="cidade" maxLength={80} />
            </label>
            <label>
              Prazo monofocal (dias úteis)
              <input name="mono" type="number" required min={1} max={60} defaultValue={4} />
            </label>
            <label>
              Prazo multifocal (dias úteis)
              <input name="multi" type="number" required min={1} max={60} defaultValue={9} />
            </label>
            <label>
              Como pedir (portal, e-mail comercial)
              <input name="canal" maxLength={200} />
            </label>
            <label className="otica-marcar">
              <input name="oma" type="checkbox" /> Aceita arquivo de pedido OMA/DCS
            </label>
            <div className="inteiro">
              <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                Salvar laboratório
              </button>
            </div>
          </form>
        </details>
      )}
    </div>
  );
}

type ConfigEnvio = {
  protocolo: "http" | "ftp" | "sftp";
  endereco: string;
  porta: number | null;
  pasta: string | null;
  usuario: string | null;
  segredoGuardado: boolean;
  chavePrivadaGuardada: boolean;
  fingerprintHost: string | null;
  aceitaSemCriptografia: boolean;
  aviso: string | null;
  ativo: boolean;
  atualizadoEm: string;
};

/**
 * Envio automático do pedido OMA a um laboratório (HTTPS, SFTP ou FTP). Senha, token e chave privada vão
 * cifrados para o servidor e nunca voltam para a tela: só aparece se já existe um guardado.
 */
export function EnvioLaboratorio({ laboratorioId, podeEditar }: { laboratorioId: string; podeEditar: boolean }) {
  const acao = useAcao();
  const [config, setConfig] = useState<ConfigEnvio | null | undefined>(undefined);
  const [protocolo, setProtocolo] = useState<ConfigEnvio["protocolo"]>("sftp");
  const [erroCarga, setErroCarga] = useState("");
  const caminho = `/api/otica/laboratorios/${laboratorioId}/envio`;
  useEffect(() => {
    let vivo = true;
    fetchPainel<{ configuracao: ConfigEnvio | null }>(caminho)
      .then((r) => {
        if (!vivo) return;
        setConfig(r.configuracao);
        if (r.configuracao) setProtocolo(r.configuracao.protocolo);
      })
      .catch((e) => vivo && setErroCarga(e instanceof Error ? e.message : "Não foi possível ler a configuração."));
    return () => {
      vivo = false;
    };
  }, [caminho]);

  const salvar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const txt = (k: string) => String(f.get(k) ?? "").trim();
    const porta = txt("porta");
    const corpo = {
      protocolo,
      endereco: txt("endereco"),
      ...(porta ? { porta: Number(porta) } : {}),
      ...(txt("pasta") ? { pasta: txt("pasta") } : {}),
      ...(txt("usuario") ? { usuario: txt("usuario") } : {}),
      ...(txt("segredo") ? { segredo: txt("segredo") } : {}),
      ...(protocolo === "sftp" && txt("chave") ? { chavePrivada: String(f.get("chave")) } : {}),
      ...(protocolo === "sftp" ? { fingerprintHost: txt("fingerprint") } : {}),
      ...(protocolo === "ftp" ? { aceitaSemCriptografia: f.get("semCripto") === "on" } : {}),
      ativo: f.get("ativo") === "on",
    };
    const form = e.currentTarget;
    await acao.executar(async () => {
      const r = await fetchPainel<{ configuracao: ConfigEnvio }>(caminho, {
        method: "PUT",
        body: JSON.stringify(corpo),
      });
      setConfig(r.configuracao);
      for (const campo of ["segredo", "chave"]) {
        const el = form.elements.namedItem(campo) as HTMLInputElement | HTMLTextAreaElement | null;
        if (el) el.value = "";
      }
    }, "Envio ao laboratório salvo.");
  };

  if (erroCarga) return <p className="grupo-erro">{erroCarga}</p>;
  if (config === undefined) return <p className="otica-vazio">Lendo a configuração de envio…</p>;
  return (
    <details className="otica-envio-lab">
      <summary>
        Envio automático do pedido:{" "}
        {config ? `${config.protocolo.toUpperCase()} ${config.ativo ? "ligado" : "desligado"}` : "não configurado"}
      </summary>
      {config?.aviso && <p className="grupo-erro">{config.aviso}</p>}
      {!podeEditar ? (
        <p className="otica-vazio">Só quem cuida do estoque da ótica altera o envio.</p>
      ) : (
        <form className="grupo-form" onSubmit={salvar}>
          {acao.avisos}
          <label>
            Protocolo
            <select value={protocolo} onChange={(e) => setProtocolo(e.target.value as ConfigEnvio["protocolo"])}>
              <option value="sftp">SFTP (recomendado)</option>
              <option value="http">HTTPS (API do laboratório)</option>
              <option value="ftp">FTP (sem criptografia)</option>
            </select>
          </label>
          <label>
            {protocolo === "http" ? "Endereço HTTPS" : "Servidor (sem ftp://)"}
            <input name="endereco" required minLength={3} maxLength={300} defaultValue={config?.endereco ?? ""} />
          </label>
          {protocolo !== "http" && (
            <>
              <label>
                Porta
                <input name="porta" type="number" min={1} max={65535} defaultValue={config?.porta ?? ""} />
              </label>
              <label>
                Pasta no servidor
                <input name="pasta" maxLength={200} pattern="[\w./-]*" defaultValue={config?.pasta ?? ""} />
              </label>
              <label>
                Usuário
                <input name="usuario" maxLength={120} autoComplete="off" defaultValue={config?.usuario ?? ""} />
              </label>
            </>
          )}
          <label>
            {protocolo === "http" ? "Token" : "Senha"}
            <input
              name="segredo"
              type="password"
              maxLength={500}
              autoComplete="new-password"
              placeholder={config?.segredoGuardado ? "Guardado: deixe vazio para manter" : ""}
            />
          </label>
          {protocolo === "sftp" && (
            <>
              <label className="inteiro">
                Chave privada (sem frase-senha)
                <textarea
                  name="chave"
                  rows={3}
                  maxLength={16000}
                  placeholder={config?.chavePrivadaGuardada ? "Guardada: deixe vazio para manter" : ""}
                />
              </label>
              <label className="inteiro">
                Impressão digital do servidor (ssh-keygen -lf, SHA256:…)
                <input name="fingerprint" required maxLength={80} defaultValue={config?.fingerprintHost ?? ""} />
              </label>
            </>
          )}
          {protocolo === "ftp" && (
            <label className="otica-marcar inteiro">
              <input name="semCripto" type="checkbox" defaultChecked={config?.aceitaSemCriptografia ?? false} /> Estou
              ciente de que no FTP a senha e o pedido trafegam sem criptografia
            </label>
          )}
          <label className="otica-marcar">
            <input name="ativo" type="checkbox" defaultChecked={config?.ativo ?? true} /> Envio ligado
          </label>
          <div className="inteiro">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Salvar envio
            </button>
          </div>
        </form>
      )}
    </details>
  );
}

/** Ações da OS: avisar cliente, remontagem com motivo e pedido OMA. */
export function AcoesOs({ os, resumo, aoMudar }: { os: Os; resumo: Resumo; aoMudar: () => void }) {
  const acao = useAcao();
  const [remontar, setRemontar] = useState(false);
  const podeRemontar = ["recebida", "conferida", "entregue"].includes(os.status);
  const baixarOma = () =>
    acao.executar(async () => {
      const r = await api.otica.os.arquivoOma.mutate({ id: os.id });
      const url = URL.createObjectURL(new Blob([r.conteudo], { type: "text/plain" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = r.nome;
      a.click();
      URL.revokeObjectURL(url);
    }, "Pedido OMA gerado (o acesso à receita ficou registrado).");
  /** Envia o OMA ao laboratório configurado (HTTP/FTP); sem configuração, o servidor devolve só o arquivo. */
  const enviarOma = () =>
    acao.executar(async () => {
      const r = await fetchPainel<{ enviado: boolean; motivo?: string; envio?: { detalhe: string } }>(
        `/api/otica/os/${os.id}/enviar-oma`,
        { method: "POST" },
      );
      if (!r.enviado) throw new Error(r.motivo ?? r.envio?.detalhe ?? "Pedido não enviado: baixe o arquivo.");
    }, "Pedido OMA enviado ao laboratório (status gravado na OS).");
  const enviarRemontagem = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ok = await acao.executar(
      () =>
        api.otica.os.remontar.mutate({
          id: os.id,
          chave: crypto.randomUUID(),
          motivo: String(f.get("motivo")) as never,
          detalhe: String(f.get("detalhe") ?? "").trim(),
          prazoPrometido: String(f.get("prazo") ?? "") || undefined,
        }),
      "Remontagem aberta como nova OS.",
    );
    if (ok) {
      setRemontar(false);
      aoMudar();
    }
  };
  return (
    <div className="otica-acoes-os">
      {os.status === "conferida" && (
        <button
          type="button"
          className="grupo-link"
          disabled={acao.ocupado}
          onClick={() =>
            void acao
              .executar(() => api.otica.os.avisarCliente.mutate({ id: os.id }), "Aviso processado.")
              .then(aoMudar)
          }
        >
          <Send size={14} aria-hidden="true" /> Avisar cliente
        </button>
      )}
      {resumo.permissoes.receitaLer && os.receitaId && (
        <button type="button" className="grupo-link" disabled={acao.ocupado} onClick={() => void baixarOma()}>
          <Download size={14} aria-hidden="true" /> Pedido OMA
        </button>
      )}
      {resumo.permissoes.receitaLer && os.receitaId && os.laboratorioId && (
        <button type="button" className="grupo-link" disabled={acao.ocupado} onClick={() => void enviarOma()}>
          <Send size={14} aria-hidden="true" /> Enviar ao laboratório
        </button>
      )}
      {podeRemontar && (
        <button type="button" className="grupo-link" onClick={() => setRemontar(!remontar)}>
          <Repeat size={14} aria-hidden="true" /> Remontagem
        </button>
      )}
      {remontar && (
        <form className="grupo-form otica-remontagem" onSubmit={enviarRemontagem}>
          <label>
            Motivo
            <select name="motivo" required>
              {resumo.listas.motivosRemontagem.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Novo prazo (vazio: pelo laboratório)
            <input name="prazo" type="date" min={resumo.hoje} />
          </label>
          <label className="inteiro">
            O que aconteceu
            <input name="detalhe" required minLength={5} maxLength={500} />
          </label>
          <div className="inteiro">
            <button type="submit" className="plat-botao peq" disabled={acao.ocupado}>
              Abrir remontagem
            </button>
          </div>
        </form>
      )}
      {acao.avisos}
    </div>
  );
}

// ---------- Leitura de receita por foto ----------

export function LerReceita({ resumo, aoLer }: { resumo: Resumo; aoLer: (r: Rascunho, pessoaId: string) => void }) {
  const acao = useAcao();
  const [pessoa, setPessoa] = useState("");
  const clienteLeitura = useRef("");
  if (!resumo.leitorReceita.disponivel)
    return (
      <p className="grupo-ajuda">
        <FileScan size={14} aria-hidden="true" /> Leitura automática de receita desligada nesta instalação: digite a
        receita abaixo.
      </p>
    );
  const enviar = async (arquivo: File) => {
    const mime = arquivo.type as "image/jpeg" | "image/png" | "image/webp";
    if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) {
      await acao.executar(async () => {
        throw new Error("Use uma foto JPEG, PNG ou WebP.");
      }, "");
      return;
    }
    const base64 = await new Promise<string>((ok, falha) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(String(leitor.result).split(",")[1] ?? "");
      leitor.onerror = () => falha(new Error("Não consegui abrir a foto."));
      leitor.readAsDataURL(arquivo);
    });
    await acao.executar(async () => {
      const r = await api.otica.receitas.ler.mutate({ pessoaId: pessoa, mime, arquivoBase64: base64 });
      if (clienteLeitura.current !== pessoa)
        throw Error("O cliente mudou durante a leitura. Refaça a coleta para o cadastro correto.");
      aoLer(r, pessoa);
    }, "Receita lida. Confira cada campo com a receita em mãos antes de gravar.");
  };
  return (
    <div className="grupo-cartao otica-leitor">
      <h2>
        <FileScan size={18} aria-hidden="true" /> Ler receita pela foto
      </h2>
      <p className="grupo-ajuda">
        A foto vai só ao leitor ({resumo.leitorReceita.descricao}) e volta preenchendo o formulário. Ela não é guardada
        e nada é gravado sem a sua conferência.
      </p>
      <div className="grupo-acoes">
        <BuscaPessoa
          nome="clienteLeitura"
          rotulo="Cliente da leitura"
          valor={pessoa}
          aoMudar={(id) => {
            setPessoa(id);
            clienteLeitura.current = id;
          }}
        />
        <label className="plat-botao sec otica-arquivo">
          <Camera aria-hidden="true" /> {acao.ocupado ? "Lendo…" : "Tirar ou escolher foto"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            disabled={acao.ocupado || pessoa.length !== 36}
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              e.target.value = "";
              if (arquivo) void enviar(arquivo);
            }}
          />
        </label>
      </div>
      {pessoa.length !== 36 && <p className="grupo-ajuda">Busque e selecione o cliente para liberar a foto.</p>}
      {acao.avisos}
    </div>
  );
}

/** Alertas, pendências e ajustes do rascunho lido, para a conferência. */
export function ConferenciaRascunho({ rascunho }: { rascunho: Rascunho }) {
  return (
    <section className="inteiro otica-conferencia" aria-label="Conferência da leitura">
      {!rascunho.legivel && (
        <p role="alert" className="grupo-erro">
          A foto não ficou legível o bastante: preencha o que faltar com a receita em mãos.
        </p>
      )}
      {rascunho.pendentes.length > 0 && (
        <p className="grupo-aviso">
          <strong>Preencha:</strong> {rascunho.pendentes.join(", ")}.
        </p>
      )}
      {rascunho.ajustes.map((a) => (
        <p key={a} className="grupo-ajuda">
          {a}
        </p>
      ))}
      {rascunho.alertas.map((a) => (
        <p key={a.texto} className={a.nivel === "bloqueio" ? "grupo-erro" : "grupo-aviso"}>
          <AlertTriangle size={14} aria-hidden="true" /> {a.texto}
        </p>
      ))}
    </section>
  );
}

/** Cálculos da receita digitada: forma negativa, equivalente esférico, centragem, prisma e espessura por material. */
export function CalculosReceita({
  entrada,
}: {
  entrada: Parameters<typeof api.otica.calculos.receita.query>[0] | null;
}) {
  const r = useCarregar(
    async () => (entrada ? api.otica.calculos.receita.query(entrada) : null),
    [JSON.stringify(entrada)],
  );
  if (!entrada) return null;
  if (r.erro)
    return <p className="grupo-ajuda">Preencha esférico, cilíndrico e eixo dos dois olhos para ver os cálculos.</p>;
  if (!r.dados) return null;
  const olhos = [
    ["OD", r.dados.olhoDireito],
    ["OE", r.dados.olhoEsquerdo],
  ] as const;
  return (
    <div className="inteiro otica-calculos">
      <h3>
        <Glasses size={16} aria-hidden="true" /> Conferência e cálculos (
        {r.dados.tipoLente === "multifocal" ? "lente com adição" : "monofocal"})
      </h3>
      {r.dados.alertas.map((a) => (
        <p key={a.texto} className={a.nivel === "bloqueio" ? "grupo-erro" : "grupo-aviso"}>
          {a.texto}
        </p>
      ))}
      <div className="otica-tabela-rolagem">
        <table className="otica-tabela">
          <caption className="so-leitor">Cálculos por olho</caption>
          <thead>
            <tr>
              <th scope="col">Olho</th>
              <th scope="col">Forma negativa</th>
              <th scope="col">Equivalente esférico</th>
              <th scope="col">Descentração</th>
              <th scope="col">Prisma induzido</th>
              <th scope="col">Bloco mínimo</th>
            </tr>
          </thead>
          <tbody>
            {olhos.map(([lado, o]) => (
              <tr key={lado}>
                <th scope="row">{lado}</th>
                <td className="num">
                  {o.formaNegativa.esferico.toFixed(2)} {o.formaNegativa.cilindrico.toFixed(2)} × {o.formaNegativa.eixo}
                  °
                </td>
                <td className="num">{o.equivalenteEsferico.noPasso.toFixed(2)}</td>
                <td className="num">{o.centragem ? `${o.centragem.descentracaoMm} mm` : "—"}</td>
                <td className="num">{o.prismaHorizontal === null ? "—" : `${o.prismaHorizontal} Δ`}</td>
                <td className="num">{o.centragem ? `${o.centragem.diametroMinimoMm} mm` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {r.dados.olhoDireito.materiais && (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <caption>
              Espessura estimada do OD por material (estimativa de balcão para comparar, não o cálculo do laboratório)
            </caption>
            <thead>
              <tr>
                <th scope="col">Material</th>
                <th scope="col">Centro</th>
                <th scope="col">Borda</th>
              </tr>
            </thead>
            <tbody>
              {r.dados.olhoDireito.materiais.map((m) => (
                <tr key={m.indice}>
                  <th scope="row">{m.nome}</th>
                  <td className="num">{m.centroMm.toLocaleString("pt-BR")} mm</td>
                  <td className="num">{m.bordaMm.toLocaleString("pt-BR")} mm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** O roteador do core é montado sem tipos finos (definirModulo): descreve só o que esta tela usa. */
const consentimentosCore = () =>
  (
    api as unknown as {
      core: {
        consentimentos: {
          registrar: {
            mutate: (e: {
              pessoaId: string;
              finalidade: string;
              baseLegal: string;
              canal: string;
              textoApresentado: string;
            }) => Promise<unknown>;
          };
        };
      };
    }
  ).core.consentimentos;

/** Consentimento específico para lembrete de revisão da receita (dado de saúde). */
export function ConsentimentoLembrete({ pessoaId }: { pessoaId: string }) {
  const acao = useAcao();
  const TEXTO =
    "Autorizo a ótica a usar a data da minha receita para me lembrar da revisão com o profissional. Posso revogar quando quiser.";
  if (pessoaId.length !== 36) return null;
  return (
    <div className="inteiro otica-consentimento">
      <p className="grupo-ajuda">Leia para o cliente: “{TEXTO}”</p>
      <button
        type="button"
        className="plat-botao sec peq"
        disabled={acao.ocupado}
        onClick={() =>
          void acao.executar(
            () =>
              consentimentosCore().registrar.mutate({
                pessoaId,
                finalidade: "lembrete_saude_visual",
                baseLegal: "consentimento",
                canal: "balcao_otica",
                textoApresentado: TEXTO,
              }),
            "Consentimento registrado.",
          )
        }
      >
        Cliente autorizou o lembrete
      </button>
      {acao.avisos}
    </div>
  );
}
