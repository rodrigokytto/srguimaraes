import { AlertTriangle, Check, Pencil, Play, X } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro, quando } from "./comum";
import "./cerebro.css";

type Resumo = Awaited<ReturnType<typeof api.ia.painel.resumo.query>>;
type Alvo = { provedorId: string; modeloId: string };
type Aba =
  | "visao"
  | "provedores"
  | "rotas"
  | "instrucoes"
  | "playground"
  | "avaliacoes"
  | "caixa"
  | "rastros"
  | "saude"
  | "moderacao";

const ABAS: Array<[Aba, string]> = [
  ["visao", "Visão geral"],
  ["provedores", "Provedores de IA"],
  ["rotas", "Rotas e modelos"],
  ["instrucoes", "Instruções e versões"],
  ["playground", "Playground"],
  ["avaliacoes", "Avaliações"],
  ["caixa", "Aprendizados e aprovações"],
  ["rastros", "Execuções e rastros"],
  ["saude", "Modelos e saúde"],
  ["moderacao", "Moderação"],
];

/** Centavos de real; valores pequenos mostram 4 casas (custo por chamada costuma ser fração de centavo). */
const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: centavos !== 0 && Math.abs(centavos) < 100 ? 4 : 2,
    maximumFractionDigits: centavos !== 0 && Math.abs(centavos) < 100 ? 4 : 2,
  });
const inteiro = (v: number) => v.toLocaleString("pt-BR");
const pct = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const ms = (v: number) =>
  v >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s` : `${v} ms`;
const nomeAlvo = (a?: Alvo | null) => (a ? `${a.provedorId}/${a.modeloId}` : "—");
const deNome = (s: string): Alvo => {
  const [provedorId, ...resto] = s.split("/");
  return { provedorId: provedorId ?? "", modeloId: resto.join("/") };
};

/** Ação da tela com estado de ocupado, erro e mensagem de sucesso. */
function useAcao(depois?: () => void) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const executar = async <T,>(fazer: () => Promise<T>, sucesso: string): Promise<T | null> => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      const r = await fazer();
      setMensagem(sucesso);
      depois?.();
      return r;
    } catch (e) {
      setErro(mensagemErro(e));
      return null;
    } finally {
      setOcupado(false);
    }
  };
  const avisos = (
    <>
      {erro && <Erro mensagem={erro} />}
      {mensagem && (
        <p role="status" className="plat-etiqueta" style={{ justifySelf: "start" }}>
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos };
}

function Bloco(props: { titulo: string; sub?: ReactNode; acoes?: ReactNode; children: ReactNode }) {
  const id = `cer-${props.titulo.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <section className="plat-painel" aria-labelledby={id}>
      <div className="plat-painel-topo">
        <div>
          <h2 id={id}>{props.titulo}</h2>
          {props.sub && <p>{props.sub}</p>}
        </div>
        {props.acoes && <div className="plat-acoes">{props.acoes}</div>}
      </div>
      <div className="plat-painel-corpo plat-pilha" style={{ paddingTop: 14 }}>
        {props.children}
      </div>
    </section>
  );
}

function Estado<T>({
  r,
  vazio,
  children,
}: {
  r: { dados: T | null; erro: string | null; recarregar: () => void };
  vazio?: (d: T) => boolean;
  children: (d: T) => ReactNode;
}) {
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  if (vazio?.(r.dados)) return <p className="plat-vazio">Ainda não há nada aqui.</p>;
  return <>{children(r.dados)}</>;
}

/** Chave estável para listas sem id: repete a base e numera só as ocorrências repetidas. */
function comChaves<T>(itens: readonly T[], base: (item: T) => string): Array<[string, T]> {
  const vistos = new Map<string, number>();
  return itens.map((item) => {
    const b = base(item);
    const n = vistos.get(b) ?? 0;
    vistos.set(b, n + 1);
    return [n === 0 ? b : `${b}#${n}`, item];
  });
}

export default function Cerebro() {
  const [aba, setAba] = useState<Aba>(() => {
    const p = new URLSearchParams(window.location.search).get("aba");
    return (ABAS.find(([v]) => v === p)?.[0] ?? "visao") as Aba;
  });
  const resumo = useCarregar(() => api.ia.painel.resumo.query(), []);
  const trocar = (v: Aba) => {
    setAba(v);
    const u = new URL(window.location.href);
    u.searchParams.set("aba", v);
    window.history.replaceState(null, "", u);
  };
  return (
    <>
      <header className="plat-topo">
        <div>
          <h1>Cérebro e IA</h1>
          <p>
            Gasto, rotas, instruções, avaliações, aprovações, rastros e moderação dos modelos de IA do grupo. Os agentes
            da imobiliária continuam em <Link to="/plataforma/agentes">Agentes e processos</Link>.
          </p>
        </div>
      </header>
      <div
        style={{
          background: "#f0f9ff",
          border: "1px solid #bae6fd",
          borderRadius: 10,
          padding: "10px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <span style={{ fontSize: 13, color: "#0369a1", fontWeight: 600 }}>
          ⚡ <strong>KyttoIA Gateway &amp; Conexões Externas:</strong> Conecte e configure APIs de Claude, Manus, Grok,
          ChatGPT, DeepSeek e modelos Open-Source (Llama 3.3, Qwen 2.5, vLLM, Ollama) com Guardrails LGPD.
        </span>
        <Link
          to="/plataforma/integracoes-ia"
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "#0284c7",
            textDecoration: "none",
            whiteSpace: "nowrap",
            background: "#ffffff",
            padding: "4px 10px",
            borderRadius: 6,
            border: "1px solid #bae6fd",
          }}
        >
          Abrir Gateway de IA ➔
        </Link>
      </div>
      {resumo.dados?.exemplo && (
        <div className="plat-aviso-topo" role="note">
          <AlertTriangle aria-hidden="true" />
          <span>
            Dados de exemplo: sem banco Postgres, a tela mostra chamadas, rastros e avaliações fictícias marcadas como
            exemplo. O que você fizer aqui vale até o servidor reiniciar.
          </span>
        </div>
      )}
      {resumo.dados && !resumo.dados.iaLigada && (
        <p className="grupo-aviso" role="note">
          Nenhum provedor de IA configurado neste servidor: as abas mostram o registro, mas playground, avaliações e
          bateria só rodam com um modelo ligado (docs/IA-LOCAL.md).
        </p>
      )}
      <div className="cer-abas" role="tablist" aria-label="Seções do Cérebro e IA">
        {ABAS.map(([v, rotulo]) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`aba-${v}`}
            aria-selected={aba === v}
            aria-controls="cer-conteudo"
            onClick={() => trocar(v)}
          >
            {rotulo}
          </button>
        ))}
      </div>
      <div id="cer-conteudo" role="tabpanel" aria-labelledby={`aba-${aba}`} className="plat-pilha">
        {resumo.erro && <Erro mensagem={resumo.erro} tentar={resumo.recarregar} />}
        {!resumo.dados && !resumo.erro && <Carregando />}
        {resumo.dados && aba === "visao" && <VisaoGeral />}
        {resumo.dados && aba === "provedores" && <Provedores resumo={resumo.dados} aoMudar={resumo.recarregar} />}
        {resumo.dados && aba === "rotas" && <Rotas resumo={resumo.dados} />}
        {resumo.dados &&
          aba === "instrucoes" &&
          (resumo.dados.tarefas.length ? <Instrucoes resumo={resumo.dados} /> : <SemRotas />)}
        {resumo.dados &&
          aba === "playground" &&
          (resumo.dados.alvos.length ? <Playground resumo={resumo.dados} /> : <SemRotas />)}
        {resumo.dados && aba === "avaliacoes" && <Avaliacoes resumo={resumo.dados} />}
        {resumo.dados && aba === "caixa" && <Caixa resumo={resumo.dados} />}
        {resumo.dados && aba === "rastros" && <Rastros resumo={resumo.dados} />}
        {resumo.dados && aba === "saude" && <Saude resumo={resumo.dados} />}
        {resumo.dados && aba === "moderacao" && <Moderacao resumo={resumo.dados} />}
      </div>
    </>
  );
}

function SemRotas() {
  return (
    <p className="plat-vazio">
      Nenhuma rota de IA configurada neste servidor. Ligue um modelo (IA_COMPATIVEL_URL ou IA_VERTEX_PROJETO, ver
      docs/IA-LOCAL.md) para versionar instruções e comparar modelos.
    </p>
  );
}

// ------------------------------------------------------------------ 1. visão geral

function VisaoGeral() {
  const [dias, setDias] = useState(30);
  const r = useCarregar(() => api.ia.painel.visaoGeral.query({ dias }), [dias]);
  return (
    <Estado r={r}>
      {(v) => {
        const porDia = new Map<string, number>();
        for (const s of v.serie) porDia.set(s.dia, (porDia.get(s.dia) ?? 0) + s.chamadas);
        const maxDia = Math.max(1, ...porDia.values());
        return (
          <>
            <fieldset className="plat-filtros" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="so-leitor">Período</legend>
              {[7, 30, 90].map((d) => (
                <button key={d} type="button" aria-pressed={dias === d} onClick={() => setDias(d)}>
                  {d} dias
                </button>
              ))}
            </fieldset>
            {v.alertas.map((a) => (
              <p key={a.empresa} className="grupo-aviso" role="alert">
                {a.nome}:{" "}
                {a.nivel === "estourado"
                  ? "limite do mês atingido — novas chamadas desta empresa são recusadas"
                  : `já usou ${pct(a.percentual ?? 0)} do limite do mês`}{" "}
                ({reais(a.gastoCentavos)} de {reais(a.limiteCentavos ?? 0)}).
              </p>
            ))}
            <section className="plat-numeros" aria-label="Números do período">
              <Numero
                rotulo="Gasto no período"
                valor={reais(v.custoCentavos)}
                nota={`desde ${new Date(`${v.desde}T12:00:00`).toLocaleDateString("pt-BR")}`}
              />
              <Numero
                rotulo="Chamadas"
                valor={inteiro(v.chamadas)}
                nota={`${inteiro(v.erros)} com erro · ${inteiro(v.bloqueadas)} barradas`}
                alerta={v.erros > 0}
              />
              <Numero
                rotulo="Tokens"
                valor={inteiro(v.tokensEntrada + v.tokensSaida)}
                nota={`${inteiro(v.tokensEntrada)} entrada · ${inteiro(v.tokensSaida)} saída`}
              />
              <Numero
                rotulo="Latência p50 / p95"
                valor={`${ms(v.latenciaP50)} / ${ms(v.latenciaP95)}`}
                nota="posto mais próximo"
              />
              <Numero
                rotulo="Uso da reserva"
                valor={pct(v.percentualReserva)}
                nota="chamadas que caíram no modelo reserva"
                alerta={v.percentualReserva > 0.2}
              />
            </section>
            <Bloco
              titulo="Gasto × limite por empresa"
              sub="Mês corrente. Alerta em 80%; no limite, o Cérebro recusa novas chamadas da empresa."
            >
              {v.porEmpresa.length === 0 ? (
                <p className="plat-vazio">Sem gasto neste mês.</p>
              ) : (
                <div className="cer-rolagem">
                  <table className="cer-tabela">
                    <thead>
                      <tr>
                        <th>Empresa</th>
                        <th className="num">Gasto</th>
                        <th className="num">Limite</th>
                        <th>Uso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {v.porEmpresa.map((e) => (
                        <tr key={e.empresa}>
                          <td>{e.nome}</td>
                          <td className="num">{reais(e.gastoCentavos)}</td>
                          <td className="num">{e.limiteCentavos === null ? "sem limite" : reais(e.limiteCentavos)}</td>
                          <td>
                            {e.percentual === null ? (
                              "—"
                            ) : (
                              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <div
                                  className={`cer-barra ${e.nivel}`}
                                  role="img"
                                  aria-label={`${pct(e.percentual)} do limite`}
                                  style={{ flex: 1 }}
                                >
                                  <span style={{ width: `${Math.min(100, e.percentual * 100)}%` }} />
                                </div>
                                <span>{pct(e.percentual)}</span>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Bloco>
            <Bloco
              titulo="Série diária por modelo"
              sub="Chamadas, tokens e custo de cada modelo por dia (todas as origens)."
            >
              {v.serie.length === 0 ? (
                <p className="plat-vazio">Nenhuma chamada no período.</p>
              ) : (
                <div className="cer-rolagem">
                  <table className="cer-tabela">
                    <thead>
                      <tr>
                        <th>Dia</th>
                        <th>Modelo</th>
                        <th className="num">Chamadas</th>
                        <th className="num">Tokens</th>
                        <th className="num">Custo</th>
                        <th>Volume do dia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {v.serie.map((s) => (
                        <tr key={`${s.dia}-${s.modeloId}`}>
                          <td>
                            {new Date(`${s.dia}T12:00:00`).toLocaleDateString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                            })}
                          </td>
                          <td className="mono">{s.modeloId}</td>
                          <td className="num">{inteiro(s.chamadas)}</td>
                          <td className="num">{inteiro(s.tokens)}</td>
                          <td className="num">{reais(s.custoCentavos)}</td>
                          <td>
                            <div className="cer-barra" aria-hidden="true">
                              <span style={{ width: `${(s.chamadas / maxDia) * 100}%` }} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="grupo-ajuda">
                Por origem:{" "}
                {v.porOrigem
                  .filter((o) => o.chamadas)
                  .map((o) => `${o.origem} ${inteiro(o.chamadas)} (${reais(o.custoCentavos)})`)
                  .join(" · ") || "—"}
              </p>
            </Bloco>
          </>
        );
      }}
    </Estado>
  );
}

function Numero({ rotulo, valor, nota, alerta }: { rotulo: string; valor: string; nota?: string; alerta?: boolean }) {
  return (
    <div className={`plat-numero ${alerta ? "alerta" : ""}`}>
      <span>{rotulo}</span>
      <strong>{valor}</strong>
      {nota && <small>{nota}</small>}
    </div>
  );
}

// ------------------------------------------------------------------ 2. rotas e modelos

function SeletorAlvo(props: {
  rotulo: string;
  valor: string;
  alvos: Alvo[];
  aoMudar: (v: string) => void;
  vazio?: string;
}) {
  return (
    <label>
      {props.rotulo}
      <select value={props.valor} onChange={(e) => props.aoMudar(e.target.value)}>
        {props.vazio !== undefined && <option value="">{props.vazio}</option>}
        {props.alvos.map((a) => (
          <option key={nomeAlvo(a)} value={nomeAlvo(a)}>
            {nomeAlvo(a)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Rotas({ resumo }: { resumo: Resumo }) {
  const r = useCarregar(() => api.ia.painel.rotas.listar.query(), []);
  const acao = useAcao(r.recarregar);
  const [edicao, setEdicao] = useState<{ tarefa: string; principal: string; reserva: string; motivo: string } | null>(
    null,
  );
  const [limite, setLimite] = useState({ empresa: "-", nome: "Grupo (sem empresa)", reais: "", motivo: "" });
  const salvarRota = (e: FormEvent) => {
    e.preventDefault();
    if (!edicao) return;
    void acao
      .executar(
        () =>
          api.ia.painel.rotas.alterar.mutate({
            tarefa: edicao.tarefa,
            principal: deNome(edicao.principal),
            reserva: edicao.reserva ? deNome(edicao.reserva) : null,
            motivo: edicao.motivo,
          }),
        "Rota alterada.",
      )
      .then((ok) => ok && setEdicao(null));
  };
  const salvarLimite = (e: FormEvent) => {
    e.preventDefault();
    const centavos = Math.round(Number(limite.reais.replace(/\./g, "").replace(",", ".")) * 100);
    void acao.executar(
      () =>
        api.ia.painel.rotas.definirLimite.mutate({
          empresa: limite.empresa,
          nome: limite.nome,
          limiteMensalCentavos: centavos,
          motivo: limite.motivo,
        }),
      "Limite salvo.",
    );
  };
  return (
    <Estado r={r}>
      {(d) => (
        <>
          {acao.avisos}
          <Bloco
            titulo="Rotas por tarefa"
            sub="Modelo principal, reserva e instrução ativa. Alterações valem só para este tenant e ficam no histórico."
          >
            <div className="cer-rolagem">
              <table className="cer-tabela">
                <thead>
                  <tr>
                    <th>Tarefa</th>
                    <th>Principal</th>
                    <th>Reserva</th>
                    <th>Instrução ativa</th>
                    <th className="num">24 h</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {d.rotas.map((rota) => (
                    <tr key={rota.tarefa}>
                      <td>
                        <strong>{rota.tarefa}</strong>
                        <div className="cer-meta">
                          {rota.moderada && <span className="plat-etiqueta">Moderada</span>}
                          {rota.exigeAprovacao && <span className="plat-etiqueta aviso">Exige aprovação</span>}
                          {rota.alterada && <span className="plat-etiqueta neutra">Alterada na tela</span>}
                        </div>
                      </td>
                      <td className="mono">{nomeAlvo(rota.principal)}</td>
                      <td className="mono">{nomeAlvo(rota.reserva)}</td>
                      <td>{rota.instrucaoAtiva ? `v${rota.instrucaoAtiva.numero}` : "do ambiente"}</td>
                      <td className="num">
                        {inteiro(rota.chamadas24h)} chamadas
                        <br />
                        <small>{inteiro(rota.reserva24h)} na reserva</small>
                      </td>
                      <td>
                        {resumo.permissoes.configurar && (
                          <button
                            type="button"
                            className="plat-botao sec peq"
                            onClick={() =>
                              setEdicao({
                                tarefa: rota.tarefa,
                                principal: nomeAlvo(rota.principal),
                                reserva: rota.reserva ? nomeAlvo(rota.reserva) : "",
                                motivo: "",
                              })
                            }
                          >
                            <Pencil aria-hidden="true" /> Alterar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {edicao && (
              <form className="cer-form" onSubmit={salvarRota} aria-label={`Alterar rota ${edicao.tarefa}`}>
                <h3 style={{ margin: 0 }}>Alterar {edicao.tarefa}</h3>
                <div className="cer-linha-form">
                  <SeletorAlvo
                    rotulo="Principal"
                    valor={edicao.principal}
                    alvos={resumo.alvos}
                    aoMudar={(v) => setEdicao({ ...edicao, principal: v })}
                  />
                  <SeletorAlvo
                    rotulo="Reserva"
                    valor={edicao.reserva}
                    alvos={resumo.alvos}
                    vazio="Sem reserva"
                    aoMudar={(v) => setEdicao({ ...edicao, reserva: v })}
                  />
                </div>
                <label>
                  Motivo (fica no histórico)
                  <input
                    required
                    minLength={3}
                    maxLength={500}
                    value={edicao.motivo}
                    onChange={(e) => setEdicao({ ...edicao, motivo: e.target.value })}
                  />
                </label>
                <div className="plat-acoes">
                  <button type="submit" className="plat-botao peq" disabled={acao.ocupado}>
                    Salvar rota
                  </button>
                  <button type="button" className="plat-botao sec peq" onClick={() => setEdicao(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </Bloco>
          <Bloco titulo="Por que a reserva foi usada (últimas 24 h)">
            {d.reservas24h.length === 0 ? (
              <p className="plat-vazio">Nenhuma chamada caiu na reserva nas últimas 24 horas.</p>
            ) : (
              <ul className="plat-historico" style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {comChaves(d.reservas24h, (x) => `${x.em}-${x.tarefa}`).map(([chave, x]) => (
                  <li key={chave}>
                    <time dateTime={x.em}>{quando(x.em)}</time> <strong>{x.tarefa}</strong> →{" "}
                    <span className="mono">{x.modelo}</span>: {x.motivo}
                  </li>
                ))}
              </ul>
            )}
          </Bloco>
          <Bloco
            titulo="Limites de gasto por empresa"
            sub="Use o identificador da empresa, ou “-” para chamadas sem empresa (copiloto e agentes do grupo)."
          >
            {d.limites.length > 0 && (
              <ul>
                {d.limites.map((l) => (
                  <li key={l.empresa}>
                    {l.nome}: {reais(l.limiteMensalCentavos)} por mês — por {l.alteradoPor} {quando(l.alteradoEm)} (
                    {l.motivo})
                  </li>
                ))}
              </ul>
            )}
            {resumo.permissoes.configurar && (
              <form className="cer-form" onSubmit={salvarLimite} aria-label="Definir limite">
                <div className="cer-linha-form">
                  <label>
                    Empresa (id)
                    <input
                      required
                      value={limite.empresa}
                      onChange={(e) => setLimite({ ...limite, empresa: e.target.value })}
                    />
                  </label>
                  <label>
                    Nome
                    <input
                      required
                      minLength={2}
                      value={limite.nome}
                      onChange={(e) => setLimite({ ...limite, nome: e.target.value })}
                    />
                  </label>
                  <label>
                    Limite por mês (R$)
                    <input
                      required
                      inputMode="decimal"
                      pattern="^\d{1,3}(\.?\d{3})*(,\d{1,2})?$"
                      placeholder="500,00"
                      value={limite.reais}
                      onChange={(e) => setLimite({ ...limite, reais: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Motivo
                  <input
                    required
                    minLength={3}
                    value={limite.motivo}
                    onChange={(e) => setLimite({ ...limite, motivo: e.target.value })}
                  />
                </label>
                <button
                  type="submit"
                  className="plat-botao peq"
                  disabled={acao.ocupado}
                  style={{ justifySelf: "start" }}
                >
                  Salvar limite
                </button>
              </form>
            )}
          </Bloco>
          <Bloco titulo="Histórico de alterações">
            {d.historico.length === 0 ? (
              <p className="plat-vazio">Nenhuma alteração feita pela tela.</p>
            ) : (
              <ul>
                {comChaves(d.historico, (h) => `${h.em}-${h.tarefa}`).map(([chave, h]) => (
                  <li key={chave}>
                    {quando(h.em)} · <strong>{h.tarefa === "*" ? "limites" : h.tarefa}</strong> · {h.mudanca} —{" "}
                    {h.autor}: “{h.motivo}”
                  </li>
                ))}
              </ul>
            )}
          </Bloco>
        </>
      )}
    </Estado>
  );
}

// ------------------------------------------------------------------ 3. instruções e versões

const ESTADO_VERSAO = {
  rascunho: "Rascunho",
  revisao: "Em revisão",
  producao: "Produção",
  arquivada: "Arquivada",
} as const;

function Diff({ linhas }: { linhas: Array<{ tipo: "igual" | "incluida" | "removida"; texto: string }> }) {
  const incl = linhas.filter((l) => l.tipo === "incluida").length;
  const rem = linhas.filter((l) => l.tipo === "removida").length;
  return (
    <div className="plat-pilha" style={{ gap: 6 }}>
      <p className="grupo-ajuda" style={{ margin: 0 }}>
        {incl} linha(s) incluída(s), {rem} removida(s).
      </p>
      <ul className="cer-diff" aria-label="Diferença entre versões">
        {linhas.map((l, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: linhas do diff não têm identificador próprio
          <li key={i} className={l.tipo}>
            <span className="so-leitor">
              {l.tipo === "incluida" ? "incluída: " : l.tipo === "removida" ? "removida: " : ""}
            </span>
            {l.texto || " "}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Instrucoes({ resumo }: { resumo: Resumo }) {
  const [tarefa, setTarefa] = useState(resumo.tarefas[0]?.tarefa ?? "");
  const r = useCarregar(() => api.ia.painel.instrucoes.listar.query({ tarefa }), [tarefa]);
  const acao = useAcao(r.recarregar);
  const [fonte, setFonte] = useState<string | null>(null);
  const [notas, setNotas] = useState("");
  const [comparar, setComparar] = useState<{ de: string; para: string }>({ de: "", para: "" });
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const diff = useCarregar(
    () => (comparar.de && comparar.para ? api.ia.painel.instrucoes.diff.query(comparar) : Promise.resolve(null)),
    [comparar.de, comparar.para],
  );
  return (
    <Estado r={r}>
      {(d) => {
        const producao = d.versoes.find((v) => v.estado === "producao");
        const ambiente = d.ambiente[0]?.fonte ?? "";
        const opcoes = [
          { id: `ambiente:${tarefa}`, rotulo: "Ambiente (configPorAmbiente)" },
          ...d.versoes.map((v) => ({ id: v.id, rotulo: `v${v.numero} · ${ESTADO_VERSAO[v.estado]}` })),
        ];
        return (
          <>
            <label className="cer-form" style={{ maxWidth: 360 }}>
              Tarefa
              <select
                value={tarefa}
                onChange={(e) => {
                  setTarefa(e.target.value);
                  setFonte(null);
                  setComparar({ de: "", para: "" });
                }}
              >
                {resumo.tarefas.map((t) => (
                  <option key={t.tarefa}>{t.tarefa}</option>
                ))}
              </select>
            </label>
            {acao.avisos}
            <Bloco
              titulo="Versões"
              sub="Rascunho → revisão → produção. Promover e reverter pedem aprovação de outra pessoa na caixa de aprovações."
            >
              {d.versoes.length === 0 && (
                <p className="plat-vazio">
                  Sem versões: a rota usa a instrução do ambiente. Crie a primeira versão abaixo.
                </p>
              )}
              {d.versoes.map((v) => (
                <article key={v.id} className={`cer-cartao ${v.exemplo ? "cer-exemplo" : ""}`}>
                  <div className="grupo-topo">
                    <h3>
                      v{v.numero}{" "}
                      <span
                        className={`plat-etiqueta ${v.estado === "producao" ? "" : v.estado === "revisao" ? "aviso" : "neutra"}`}
                      >
                        {ESTADO_VERSAO[v.estado]}
                      </span>
                      {v.exemplo && <span className="plat-etiqueta aviso">Exemplo</span>}
                    </h3>
                    <span className="cer-meta">
                      {v.autor} · {quando(v.criadaEm)} {v.modelo && `· ${v.modelo}`}{" "}
                      {v.temperatura !== undefined && `· temperatura ${v.temperatura}`}
                    </span>
                  </div>
                  {v.notas && <p style={{ margin: 0 }}>{v.notas}</p>}
                  <details>
                    <summary>Ver fonte e histórico</summary>
                    <pre className="cer-pre">{v.fonte}</pre>
                    <ul>
                      {comChaves(v.historico, (h) => `${h.em}-${h.acao}`).map(([chave, h]) => (
                        <li key={chave}>
                          {quando(h.em)} · {h.acao} · {h.por} {h.motivo && `— ${h.motivo}`}
                        </li>
                      ))}
                    </ul>
                  </details>
                  {resumo.permissoes.configurar && (
                    <div className="cer-linha-form">
                      {v.estado === "rascunho" && (
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          disabled={acao.ocupado}
                          onClick={() =>
                            acao.executar(
                              () => api.ia.painel.instrucoes.enviarRevisao.mutate({ id: v.id }),
                              `v${v.numero} enviada para revisão.`,
                            )
                          }
                        >
                          Enviar para revisão
                        </button>
                      )}
                      {(v.estado === "revisao" || v.estado === "arquivada") && (
                        <>
                          <label>
                            Motivo
                            <input
                              value={motivos[v.id] ?? ""}
                              onChange={(e) => setMotivos({ ...motivos, [v.id]: e.target.value })}
                              placeholder={v.estado === "revisao" ? "Por que promover" : "Por que reverter"}
                            />
                          </label>
                          <button
                            type="button"
                            className="plat-botao peq"
                            disabled={acao.ocupado || (motivos[v.id] ?? "").trim().length < 3}
                            onClick={() =>
                              acao.executar(
                                () =>
                                  v.estado === "revisao"
                                    ? api.ia.painel.instrucoes.solicitarPromocao.mutate({
                                        id: v.id,
                                        motivo: motivos[v.id] ?? "",
                                      })
                                    : api.ia.painel.instrucoes.solicitarReversao.mutate({
                                        id: v.id,
                                        motivo: motivos[v.id] ?? "",
                                      }),
                                "Pedido enviado para a caixa de aprovações. Outra pessoa precisa aprovar.",
                              )
                            }
                          >
                            {v.estado === "revisao" ? "Pedir promoção" : "Pedir reversão para esta"}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </Bloco>
            <Bloco titulo="Comparar versões">
              <div className="cer-form">
                <div className="cer-linha-form">
                  <label>
                    De
                    <select value={comparar.de} onChange={(e) => setComparar({ ...comparar, de: e.target.value })}>
                      <option value="">Escolha</option>
                      {opcoes.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.rotulo}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Para
                    <select value={comparar.para} onChange={(e) => setComparar({ ...comparar, para: e.target.value })}>
                      <option value="">Escolha</option>
                      {opcoes.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.rotulo}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              {diff.erro && <Erro mensagem={diff.erro} />}
              {diff.dados && <Diff linhas={diff.dados} />}
            </Bloco>
            {resumo.permissoes.configurar && (
              <Bloco
                titulo="Nova versão (formato dotprompt)"
                sub="Front-matter YAML com model, config (temperature, maxOutputTokens) e output.schema; depois do “---”, o texto da instrução."
              >
                <form
                  className="cer-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void acao
                      .executar(
                        () =>
                          api.ia.painel.instrucoes.criar.mutate({
                            tarefa,
                            fonte: fonte ?? producao?.fonte ?? ambiente,
                            notas,
                          }),
                        "Rascunho criado.",
                      )
                      .then((ok) => ok && setFonte(null));
                  }}
                >
                  <label>
                    Fonte
                    <textarea
                      rows={12}
                      value={fonte ?? producao?.fonte ?? ambiente}
                      onChange={(e) => setFonte(e.target.value)}
                      spellCheck={false}
                    />
                  </label>
                  <label>
                    Notas da versão
                    <input maxLength={500} value={notas} onChange={(e) => setNotas(e.target.value)} />
                  </label>
                  <button
                    type="submit"
                    className="plat-botao peq"
                    disabled={acao.ocupado}
                    style={{ justifySelf: "start" }}
                  >
                    Criar rascunho
                  </button>
                </form>
              </Bloco>
            )}
          </>
        );
      }}
    </Estado>
  );
}

// ------------------------------------------------------------------ 4. playground

type ResultadoPlayground = Awaited<ReturnType<typeof api.ia.painel.playground.executar.mutate>>;

function Playground({ resumo }: { resumo: Resumo }) {
  const [tarefa, setTarefa] = useState(resumo.tarefas[0]?.tarefa ?? "");
  const [prompt, setPrompt] = useState("");
  const [escolhidos, setEscolhidos] = useState<string[]>(resumo.alvos.slice(0, 2).map(nomeAlvo));
  const [outro, setOutro] = useState("");
  const [resultado, setResultado] = useState<ResultadoPlayground | null>(null);
  const [conjunto, setConjunto] = useState("");
  const [termos, setTermos] = useState("");
  const conjuntos = useCarregar(() => api.ia.painel.avaliacoes.listar.query(), []);
  const acao = useAcao();
  const opcoes = [...new Set([...resumo.alvos.map(nomeAlvo), ...escolhidos])];
  const alternar = (n: string) =>
    setEscolhidos(
      escolhidos.includes(n)
        ? escolhidos.filter((x) => x !== n)
        : escolhidos.length < 4
          ? [...escolhidos, n]
          : escolhidos,
    );
  if (!resumo.permissoes.avaliar) return <p className="plat-vazio">O playground precisa da permissão ia.avaliar.</p>;
  return (
    <>
      <Bloco
        titulo="Mesma pergunta em 2 a 4 modelos"
        sub="Usa a instrução da rota e a moderação dela. Grava custo e rastro, mas nunca grava aprendizado."
      >
        <form
          className="cer-form"
          onSubmit={(e) => {
            e.preventDefault();
            void acao
              .executar(
                () => api.ia.painel.playground.executar.mutate({ tarefa, prompt, alvos: escolhidos.map(deNome) }),
                "Respostas prontas.",
              )
              .then((r) => r && setResultado(r));
          }}
        >
          <label>
            Tarefa
            <select value={tarefa} onChange={(e) => setTarefa(e.target.value)}>
              {resumo.tarefas.map((t) => (
                <option key={t.tarefa}>{t.tarefa}</option>
              ))}
            </select>
          </label>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ fontSize: 13, fontWeight: 600, color: "var(--p-texto2)" }}>
              Modelos ({escolhidos.length} de 2 a 4)
            </legend>
            <div className="plat-chips">
              {opcoes.map((n) => (
                <label key={n} style={{ display: "inline-flex", gap: 6, fontWeight: 400 }}>
                  <input type="checkbox" checked={escolhidos.includes(n)} onChange={() => alternar(n)} />{" "}
                  <span className="mono">{n}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="cer-linha-form">
            <label>
              Outro modelo (provedor/modelo)
              <input value={outro} onChange={(e) => setOutro(e.target.value)} placeholder="vertex/gemini-3.5-flash" />
            </label>
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={!/^[^/]+\/.+/.test(outro) || escolhidos.length >= 4}
              onClick={() => {
                setEscolhidos([...escolhidos, outro.trim()]);
                setOutro("");
              }}
            >
              Incluir
            </button>
          </div>
          <label>
            Mensagem de teste (não use dado real de cliente)
            <textarea
              rows={4}
              required
              maxLength={4000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              style={{ fontFamily: "inherit" }}
            />
          </label>
          <button
            type="submit"
            className="plat-botao peq"
            disabled={acao.ocupado || escolhidos.length < 2 || !prompt.trim()}
            style={{ justifySelf: "start" }}
          >
            <Play aria-hidden="true" /> {acao.ocupado ? "Rodando…" : "Comparar"}
          </button>
        </form>
        {acao.avisos}
      </Bloco>
      {resultado && (
        <Bloco
          titulo="Respostas"
          sub={`Aprendizado gravado: ${resultado.gravouAprendizado ? "sim" : "não"}. O rastro fica em Execuções e rastros.`}
        >
          <div className="cer-lado">
            {resultado.resultados.map((x) => (
              <article key={nomeAlvo(x.alvo)} className="cer-cartao">
                <h3 className="mono">{nomeAlvo(x.alvo)}</h3>
                <div className="cer-meta">
                  <span>{reais(x.custoCentavos)}</span>
                  <span>
                    {inteiro(x.tokensEntrada)} + {inteiro(x.tokensSaida)} tokens
                  </span>
                  <span>{ms(x.ms)}</span>
                  {x.moderacao && (
                    <span>
                      moderação: {x.moderacao.entrada ?? "—"} / {x.moderacao.saida ?? "—"}
                    </span>
                  )}
                </div>
                {x.bloqueado && <span className="plat-etiqueta alerta">Barrado pela moderação</span>}
                {x.erro ? (
                  <p className="plat-erro" role="alert">
                    {x.erro}
                  </p>
                ) : (
                  <pre>{x.texto}</pre>
                )}
              </article>
            ))}
          </div>
          <form
            className="cer-form"
            onSubmit={(e) => {
              e.preventDefault();
              void acao.executar(
                () =>
                  api.ia.painel.playground.salvarCaso.mutate({
                    conjuntoId: conjunto,
                    entrada: prompt,
                    avaliadores: [
                      {
                        tipo: "contem",
                        termos: termos
                          .split(",")
                          .map((t) => t.trim())
                          .filter(Boolean),
                      },
                    ],
                  }),
                "Caso de teste salvo (entrada gravada com máscara).",
              );
            }}
          >
            <h3 style={{ margin: 0 }}>Salvar como caso de teste</h3>
            <div className="cer-linha-form">
              <label>
                Conjunto
                <select required value={conjunto} onChange={(e) => setConjunto(e.target.value)}>
                  <option value="">Escolha</option>
                  {(conjuntos.dados?.conjuntos ?? [])
                    .filter((c) => c.tarefa === tarefa)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                A resposta deve conter (separe por vírgula)
                <input required value={termos} onChange={(e) => setTermos(e.target.value)} />
              </label>
              <button type="submit" className="plat-botao sec peq" disabled={acao.ocupado}>
                Salvar caso
              </button>
            </div>
          </form>
        </Bloco>
      )}
    </>
  );
}

// ------------------------------------------------------------------ 5. avaliações e arena

type TipoAvaliador = "exata" | "contem" | "json_esquema" | "llm_juiz";

function Avaliacoes({ resumo }: { resumo: Resumo }) {
  const r = useCarregar(() => api.ia.painel.avaliacoes.listar.query(), []);
  const versoes = useCarregar(() => api.ia.painel.instrucoes.listar.query({}), []);
  const acao = useAcao(r.recarregar);
  const [novo, setNovo] = useState({ nome: "", tarefa: resumo.tarefas[0]?.tarefa ?? "" });
  const [caso, setCaso] = useState({ conjuntoId: "", entrada: "", tipo: "contem" as TipoAvaliador, parametro: "" });
  const [exp, setExp] = useState({
    conjuntoId: "",
    alvo: resumo.alvos[0] ? nomeAlvo(resumo.alvos[0]) : "",
    versao: "",
  });
  const pode = resumo.permissoes.avaliar;
  const avaliador = () => {
    switch (caso.tipo) {
      case "exata":
        return { tipo: "exata" as const, esperado: caso.parametro };
      case "contem":
        return {
          tipo: "contem" as const,
          termos: caso.parametro
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        };
      case "json_esquema":
        return { tipo: "json_esquema" as const, esquema: JSON.parse(caso.parametro) as Record<string, unknown> };
      case "llm_juiz":
        return { tipo: "llm_juiz" as const, criterio: caso.parametro };
    }
  };
  return (
    <Estado r={r}>
      {(d) => (
        <>
          {acao.avisos}
          <Bloco
            titulo="Experimentos"
            sub="Versão de instrução × modelo sobre um conjunto de teste. Rodam pelo botão ou pelo fluxo “Avaliações de IA” em Automações."
          >
            {pode && resumo.alvos.length > 0 && (
              <form
                className="cer-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void acao.executar(
                    () =>
                      api.ia.painel.avaliacoes.criarExperimento.mutate({
                        conjuntoId: exp.conjuntoId,
                        alvo: deNome(exp.alvo),
                        ...(exp.versao ? { versaoInstrucaoId: exp.versao } : {}),
                      }),
                    "Experimento na fila.",
                  );
                }}
              >
                <div className="cer-linha-form">
                  <label>
                    Conjunto
                    <select
                      required
                      value={exp.conjuntoId}
                      onChange={(e) => setExp({ ...exp, conjuntoId: e.target.value, versao: "" })}
                    >
                      <option value="">Escolha</option>
                      {d.conjuntos.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome} ({c.casos.length})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Versão da instrução
                    <select value={exp.versao} onChange={(e) => setExp({ ...exp, versao: e.target.value })}>
                      <option value="">A da rota</option>
                      {(versoes.dados?.versoes ?? [])
                        .filter((v) => v.tarefa === d.conjuntos.find((c) => c.id === exp.conjuntoId)?.tarefa)
                        .map((v) => (
                          <option key={v.id} value={v.id}>
                            v{v.numero} · {ESTADO_VERSAO[v.estado]}
                          </option>
                        ))}
                    </select>
                  </label>
                  <SeletorAlvo
                    rotulo="Modelo"
                    valor={exp.alvo}
                    alvos={resumo.alvos}
                    aoMudar={(v) => setExp({ ...exp, alvo: v })}
                  />
                  <button type="submit" className="plat-botao sec peq" disabled={acao.ocupado}>
                    Enfileirar
                  </button>
                </div>
              </form>
            )}
            {d.experimentos.length === 0 && <p className="plat-vazio">Nenhum experimento ainda.</p>}
            {d.experimentos.map((x) => (
              <article key={x.id} className={`cer-cartao ${x.exemplo ? "cer-exemplo" : ""}`}>
                <div className="grupo-topo">
                  <h3>
                    {d.conjuntos.find((c) => c.id === x.conjuntoId)?.nome ?? "Conjunto"} ·{" "}
                    <span className="mono">{nomeAlvo(x.alvo)}</span> ·{" "}
                    {x.versaoNumero ? `v${x.versaoNumero}` : "instrução da rota"}
                  </h3>
                  <span
                    className={`plat-etiqueta ${x.estado === "concluido" ? "" : x.estado === "falhou" ? "alerta" : "neutra"}`}
                  >
                    {x.estado}
                  </span>
                </div>
                <div className="cer-meta">
                  <span>
                    pedido por {x.pedidoPor} {quando(x.criadoEm)}
                  </span>
                  {x.notaMedia !== undefined && (
                    <span>nota média {x.notaMedia.toLocaleString("pt-BR", { maximumFractionDigits: 3 })}</span>
                  )}
                  {x.custoCentavos !== undefined && <span>{reais(x.custoCentavos)}</span>}
                  {x.exemplo && <span className="plat-etiqueta aviso">Exemplo</span>}
                </div>
                {x.erro && <p className="plat-erro">{x.erro}</p>}
                {x.estado === "pendente" && pode && (
                  <button
                    type="button"
                    className="plat-botao peq"
                    style={{ justifySelf: "start" }}
                    disabled={acao.ocupado}
                    onClick={() =>
                      acao.executar(
                        () => api.ia.painel.avaliacoes.executarExperimento.mutate({ id: x.id }),
                        "Experimento executado.",
                      )
                    }
                  >
                    <Play aria-hidden="true" /> Executar agora
                  </button>
                )}
                {x.resultados.length > 0 && (
                  <div className="cer-rolagem">
                    <table className="cer-tabela">
                      <thead>
                        <tr>
                          <th>Saída (mascarada)</th>
                          <th>Avaliadores</th>
                          <th className="num">Nota</th>
                          <th>Nota humana</th>
                        </tr>
                      </thead>
                      <tbody>
                        {x.resultados.map((res) => (
                          <tr key={res.casoId}>
                            <td style={{ maxWidth: 360 }}>{res.erro ? `Falhou: ${res.erro}` : res.saidaMascarada}</td>
                            <td>
                              {res.notas.map((n) => (
                                <div key={n.tipo}>
                                  {n.tipo}: {n.nota.toLocaleString("pt-BR")} <small>({n.motivo})</small>
                                </div>
                              ))}
                            </td>
                            <td className="num">
                              {res.notaMedia.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                            </td>
                            <td>
                              {res.notaHumana ? (
                                `${res.notaHumana.nota.toLocaleString("pt-BR")} por ${res.notaHumana.por}`
                              ) : pode && x.estado === "concluido" ? (
                                <fieldset className="plat-filtros" style={{ border: 0, padding: 0, margin: 0 }}>
                                  <legend className="so-leitor">Nota humana</legend>
                                  {[0, 0.5, 1].map((n) => (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() =>
                                        acao.executar(
                                          () =>
                                            api.ia.painel.avaliacoes.notaHumana.mutate({
                                              experimentoId: x.id,
                                              casoId: res.casoId,
                                              nota: n,
                                            }),
                                          "Nota registrada.",
                                        )
                                      }
                                    >
                                      {n.toLocaleString("pt-BR")}
                                    </button>
                                  ))}
                                </fieldset>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </Bloco>
          <Bloco
            titulo="Conjuntos de teste"
            sub="Entradas são gravadas com máscara de CPF, telefone e e-mail. Use frases inventadas."
          >
            {d.conjuntos.map((c) => (
              <details key={c.id} className={`cer-cartao ${c.exemplo ? "cer-exemplo" : ""}`}>
                <summary>
                  <strong>{c.nome}</strong> · {c.tarefa} · {c.casos.length} caso(s){" "}
                  {c.exemplo && <span className="plat-etiqueta aviso">Exemplo</span>}
                </summary>
                <ul>
                  {c.casos.map((k) => (
                    <li key={k.id}>
                      {k.entrada}{" "}
                      <small>
                        ({k.avaliadores.map((a) => a.tipo).join(", ")} · {k.origem})
                      </small>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            {pode && resumo.tarefas.length > 0 && (
              <>
                <form
                  className="cer-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void acao.executar(() => api.ia.painel.avaliacoes.criarConjunto.mutate(novo), "Conjunto criado.");
                  }}
                >
                  <div className="cer-linha-form">
                    <label>
                      Nome do conjunto
                      <input
                        required
                        minLength={3}
                        value={novo.nome}
                        onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
                      />
                    </label>
                    <label>
                      Tarefa
                      <select value={novo.tarefa} onChange={(e) => setNovo({ ...novo, tarefa: e.target.value })}>
                        {resumo.tarefas.map((t) => (
                          <option key={t.tarefa}>{t.tarefa}</option>
                        ))}
                      </select>
                    </label>
                    <button type="submit" className="plat-botao sec peq" disabled={acao.ocupado}>
                      Criar conjunto
                    </button>
                  </div>
                </form>
                <form
                  className="cer-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void acao.executar(
                      async () =>
                        api.ia.painel.avaliacoes.adicionarCaso.mutate({
                          conjuntoId: caso.conjuntoId,
                          entrada: caso.entrada,
                          avaliadores: [avaliador()],
                        }),
                      "Caso adicionado.",
                    );
                  }}
                >
                  <h3 style={{ margin: 0 }}>Novo caso</h3>
                  <div className="cer-linha-form">
                    <label>
                      Conjunto
                      <select
                        required
                        value={caso.conjuntoId}
                        onChange={(e) => setCaso({ ...caso, conjuntoId: e.target.value })}
                      >
                        <option value="">Escolha</option>
                        {d.conjuntos.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Avaliador
                      <select
                        value={caso.tipo}
                        onChange={(e) => setCaso({ ...caso, tipo: e.target.value as TipoAvaliador })}
                      >
                        <option value="contem">Contém termos</option>
                        <option value="exata">Correspondência exata</option>
                        <option value="json_esquema">JSON válido pelo esquema</option>
                        <option value="llm_juiz">LLM-juiz</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Entrada
                    <input
                      required
                      value={caso.entrada}
                      onChange={(e) => setCaso({ ...caso, entrada: e.target.value })}
                    />
                  </label>
                  <label>
                    {
                      {
                        contem: "Termos (separe por vírgula)",
                        exata: "Resposta esperada",
                        json_esquema: "Esquema JSON",
                        llm_juiz: "Critério do juiz",
                      }[caso.tipo]
                    }
                    <input
                      required
                      value={caso.parametro}
                      onChange={(e) => setCaso({ ...caso, parametro: e.target.value })}
                    />
                  </label>
                  <button
                    type="submit"
                    className="plat-botao sec peq"
                    disabled={acao.ocupado}
                    style={{ justifySelf: "start" }}
                  >
                    Adicionar caso
                  </button>
                </form>
              </>
            )}
          </Bloco>
          <Arena resumo={resumo} />
        </>
      )}
    </Estado>
  );
}

function Arena({ resumo }: { resumo: Resumo }) {
  const r = useCarregar(() => api.ia.painel.avaliacoes.arena.query({}), []);
  const acao = useAcao(r.recarregar);
  const [form, setForm] = useState({
    tarefa: resumo.tarefas[0]?.tarefa ?? "",
    prompt: "",
    a: resumo.alvos[0] ? nomeAlvo(resumo.alvos[0]) : "",
    b: resumo.alvos[1] ? nomeAlvo(resumo.alvos[1]) : "",
  });
  return (
    <Bloco
      titulo="Arena (voto cego)"
      sub="Duas respostas para a mesma pergunta, sem dizer de qual modelo. Depois do voto, o ranking Elo (K = 32, início 1000) é recalculado."
    >
      {acao.avisos}
      <Estado r={r}>
        {(d) => (
          <>
            {d.pendentes.map((p) => (
              <article key={p.id} className="cer-cartao">
                <p style={{ margin: 0 }}>
                  <strong>Pergunta:</strong> {p.entrada}
                </p>
                <div className="cer-lado">
                  {(["a", "b"] as const).map((lado) => (
                    <div key={lado} className="cer-cartao">
                      <h3>Resposta {lado.toUpperCase()}</h3>
                      <pre>{lado === "a" ? p.respostaA : p.respostaB}</pre>
                    </div>
                  ))}
                </div>
                {resumo.permissoes.avaliar && (
                  <div className="plat-acoes">
                    {(["a", "b", "empate"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        className={`plat-botao ${v === "empate" ? "sec" : ""} peq`}
                        disabled={acao.ocupado}
                        onClick={() =>
                          acao.executar(
                            () => api.ia.painel.avaliacoes.votar.mutate({ dueloId: p.id, voto: v }),
                            "Voto registrado.",
                          )
                        }
                      >
                        {v === "empate" ? "Empate" : `${v.toUpperCase()} é melhor`}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {d.ranking.length === 0 ? (
              <p className="plat-vazio">Sem votos ainda.</p>
            ) : (
              <div className="cer-rolagem">
                <table className="cer-tabela">
                  <caption className="so-leitor">Ranking Elo</caption>
                  <thead>
                    <tr>
                      <th>Modelo</th>
                      <th className="num">Elo</th>
                      <th className="num">Partidas</th>
                      <th className="num">Vitórias</th>
                      <th className="num">Empates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.ranking.map((x) => (
                      <tr key={x.modelo}>
                        <td className="mono">{x.modelo}</td>
                        <td className="num">{x.elo.toLocaleString("pt-BR")}</td>
                        <td className="num">{x.partidas}</td>
                        <td className="num">{x.vitorias}</td>
                        <td className="num">{x.empates}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="grupo-ajuda">
              {d.votos} voto(s). Com poucos votos o ranking oscila; trate como indício, não como veredito.
            </p>
          </>
        )}
      </Estado>
      {resumo.permissoes.avaliar && resumo.alvos.length >= 2 && (
        <form
          className="cer-form"
          onSubmit={(e) => {
            e.preventDefault();
            void acao.executar(
              () =>
                api.ia.painel.avaliacoes.duelo.mutate({
                  tarefa: form.tarefa,
                  prompt: form.prompt,
                  alvos: [deNome(form.a), deNome(form.b)],
                }),
              "Duelo pronto para votar.",
            );
          }}
        >
          <div className="cer-linha-form">
            <label>
              Tarefa
              <select value={form.tarefa} onChange={(e) => setForm({ ...form, tarefa: e.target.value })}>
                {resumo.tarefas.map((t) => (
                  <option key={t.tarefa}>{t.tarefa}</option>
                ))}
              </select>
            </label>
            <SeletorAlvo
              rotulo="Modelo 1"
              valor={form.a}
              alvos={resumo.alvos}
              aoMudar={(v) => setForm({ ...form, a: v })}
            />
            <SeletorAlvo
              rotulo="Modelo 2"
              valor={form.b}
              alvos={resumo.alvos}
              aoMudar={(v) => setForm({ ...form, b: v })}
            />
          </div>
          <label>
            Pergunta
            <input required value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
          </label>
          <button
            type="submit"
            className="plat-botao sec peq"
            disabled={acao.ocupado || form.a === form.b}
            style={{ justifySelf: "start" }}
          >
            Gerar duelo
          </button>
        </form>
      )}
    </Bloco>
  );
}

// ------------------------------------------------------------------ 6. caixa de aprovação

const TIPO_ITEM = {
  aprendizado: "Aprendizado",
  acao_sensivel: "Ação sensível",
  instrucao: "Instrução",
  publicacao_rede: "Publicação nas redes",
} as const;

function Caixa({ resumo }: { resumo: Resumo }) {
  const [estado, setEstado] = useState<"pendente" | "aprovado" | "editado" | "rejeitado">("pendente");
  const r = useCarregar(() => api.ia.painel.caixa.listar.query({ estado }), [estado]);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [motivoLote, setMotivoLote] = useState("");
  const lote = useAcao(() => {
    setSelecionados(new Set());
    r.recarregar();
  });
  const alternar = (id: string) =>
    setSelecionados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  const decidirLote = (decisao: "aprovar" | "rejeitar") =>
    lote.executar(async () => {
      const res = await api.ia.painel.caixa.decidirLote.mutate({ ids: [...selecionados], decisao, motivo: motivoLote });
      if (res.falhas > 0) {
        setSelecionados(new Set(res.resultados.filter((x) => !x.ok).map((x) => x.id)));
        r.recarregar();
        const motivos = res.resultados.filter((x) => !x.ok).map((x) => x.erro);
        throw new Error(`${res.decididos} decididos; ${res.falhas} não: ${[...new Set(motivos)].join(" ")}`);
      }
      return res;
    }, "Decisões registradas, uma por item.");
  return (
    <>
      <fieldset className="plat-filtros" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="so-leitor">Situação</legend>
        {(["pendente", "aprovado", "editado", "rejeitado"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={estado === v}
            onClick={() => {
              setSelecionados(new Set());
              setEstado(v);
            }}
          >
            {{ pendente: "Pendentes", aprovado: "Aprovados", editado: "Editados", rejeitado: "Rejeitados" }[v]}
          </button>
        ))}
      </fieldset>
      {!resumo.permissoes.verConteudo && (
        <p className="grupo-ajuda">
          Textos com máscara de CPF, telefone e e-mail. O texto original só aparece com a permissão ia.ver_conteudo.
        </p>
      )}
      <Estado r={r}>
        {(itens) =>
          itens.length === 0 ? (
            <p className="plat-vazio">
              {estado === "pendente" ? "Nada para aprovar agora." : "Nenhum item nesta situação."}
            </p>
          ) : (
            <>
              {estado === "pendente" && resumo.permissoes.aprovar && (
                <fieldset className="plat-sugestao">
                  <legend className="so-leitor">Decisão em lote</legend>
                  <label>
                    <input
                      type="checkbox"
                      checked={selecionados.size > 0 && itens.every((i) => selecionados.has(i.id))}
                      onChange={(e) => setSelecionados(e.target.checked ? new Set(itens.map((i) => i.id)) : new Set())}
                    />{" "}
                    Selecionar todos ({selecionados.size} de {itens.length})
                  </label>
                  <label className="cer-form" style={{ maxWidth: "none" }}>
                    Motivo do lote (obrigatório para rejeitar; fica registrado em cada item)
                    <input value={motivoLote} onChange={(e) => setMotivoLote(e.target.value)} maxLength={500} />
                  </label>
                  {lote.avisos}
                  <div className="plat-acoes">
                    <button
                      type="button"
                      className="plat-botao primario"
                      disabled={selecionados.size === 0 || lote.ocupado}
                      onClick={() => decidirLote("aprovar")}
                    >
                      Aprovar selecionados
                    </button>
                    <button
                      type="button"
                      className="plat-botao"
                      disabled={selecionados.size === 0 || lote.ocupado}
                      onClick={() => decidirLote("rejeitar")}
                    >
                      Rejeitar selecionados
                    </button>
                  </div>
                </fieldset>
              )}
              <div className="plat-fila">
                {itens.map((i) => (
                  <ItemCaixaCartao
                    key={i.id}
                    item={i}
                    podeDecidir={resumo.permissoes.aprovar}
                    usuario={resumo.usuario}
                    aoDecidir={r.recarregar}
                    selecionado={selecionados.has(i.id)}
                    aoSelecionar={
                      i.estado === "pendente" && resumo.permissoes.aprovar ? () => alternar(i.id) : undefined
                    }
                  />
                ))}
              </div>
            </>
          )
        }
      </Estado>
    </>
  );
}

type ItemCaixaTela = Awaited<ReturnType<typeof api.ia.painel.caixa.listar.query>>[number];

function ItemCaixaCartao({
  item,
  podeDecidir,
  usuario,
  aoDecidir,
  selecionado = false,
  aoSelecionar,
}: {
  item: ItemCaixaTela;
  podeDecidir: boolean;
  usuario: string;
  aoDecidir: () => void;
  selecionado?: boolean;
  aoSelecionar?: () => void;
}) {
  const acao = useAcao(aoDecidir);
  const [motivo, setMotivo] = useState("");
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(item.proposta);
  const mesmaPessoa = item.exigeOutraPessoa && item.solicitante === usuario;
  const decidir = (decisao: "aprovar" | "editar" | "rejeitar") =>
    acao.executar(
      () =>
        api.ia.painel.caixa.decidir.mutate({
          id: item.id,
          decisao,
          motivo,
          ...(decisao === "editar" ? { texto } : {}),
        }),
      "Decisão registrada.",
    );
  return (
    <article className={`plat-sugestao ${item.exemplo ? "cer-exemplo" : ""}`}>
      <div className="plat-sugestao-topo">
        {aoSelecionar && (
          <input
            type="checkbox"
            aria-label={`Selecionar ${item.titulo}`}
            checked={selecionado}
            onChange={aoSelecionar}
          />
        )}
        <div>
          <h3>{item.titulo}</h3>
          <p>
            {TIPO_ITEM[item.tipo]} · pedido por {item.solicitante} {quando(item.criadoEm)} · prazo{" "}
            {new Date(item.prazo).toLocaleString("pt-BR", {
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
        <span className={`plat-etiqueta ${item.vencido ? "alerta" : item.estado === "pendente" ? "aviso" : "neutra"}`}>
          {item.vencido ? "Prazo vencido" : item.estado}
        </span>
      </div>
      <p>
        <strong>Evidência:</strong> {item.evidencia}
      </p>
      {item.diff ? (
        <Diff linhas={item.diff} />
      ) : editando ? (
        <textarea
          aria-label="Texto editado"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={8000}
        />
      ) : (
        <div className="texto-proposto">{item.proposta}</div>
      )}
      {item.decisao && (
        <p>
          Decidido por {item.decisao.por} {quando(item.decisao.em)}{" "}
          {item.decisao.motivo && `— “${item.decisao.motivo}”`}
        </p>
      )}
      {item.estado === "pendente" && podeDecidir && (
        <>
          <label className="cer-form" style={{ maxWidth: "none" }}>
            Motivo (obrigatório para editar ou rejeitar)
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} />
          </label>
          {mesmaPessoa && (
            <p className="grupo-ajuda">Você pediu esta mudança: a aprovação precisa ser de outra pessoa.</p>
          )}
          {acao.avisos}
          <div className="acoes">
            <button
              type="button"
              className="plat-botao peq"
              disabled={acao.ocupado || mesmaPessoa}
              onClick={() => decidir(editando ? "editar" : "aprovar")}
            >
              <Check aria-hidden="true" /> {editando ? "Aprovar com edição" : "Aprovar"}
            </button>
            {item.tipo !== "instrucao" && (
              <button
                type="button"
                className="plat-botao sec peq"
                disabled={acao.ocupado}
                onClick={() => setEditando(!editando)}
              >
                <Pencil aria-hidden="true" /> {editando ? "Ver original" : "Editar"}
              </button>
            )}
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={acao.ocupado || motivo.trim().length < 3}
              onClick={() => decidir("rejeitar")}
            >
              <X aria-hidden="true" /> Rejeitar
            </button>
          </div>
        </>
      )}
    </article>
  );
}

// ------------------------------------------------------------------ 7. execuções e rastros

type NoTela = Awaited<ReturnType<typeof api.ia.painel.rastros.arvore.query>>[number];

function NoRastro({ no }: { no: NoTela }) {
  const op = String(no.atributos["gen_ai.operation.name"] ?? "");
  const modelo = no.atributos["gen_ai.request.model"];
  return (
    <li>
      <details open={op !== "chat"}>
        <summary>
          <strong>{no.nome}</strong>
          <span className="plat-etiqueta neutra">{op}</span>
          {modelo && <span className="mono">{String(modelo)}</span>}
          <span className="cer-meta">
            <span>{inteiro(no.tokensTotal)} tokens</span>
            <span>{reais(no.custoTotal)}</span>
            {no.duracaoMs !== undefined && <span>{ms(no.duracaoMs)}</span>}
          </span>
          {no.estado === "erro" && <span className="plat-etiqueta alerta">erro</span>}
        </summary>
        <div className="detalhe">
          {no.erro && <p className="plat-erro">{no.erro}</p>}
          {(no.conteudo?.entrada ?? no.entradaMascarada) && (
            <div>
              <small>Entrada {no.conteudo ? "(original)" : "(mascarada)"}</small>
              <pre className="cer-pre">{no.conteudo?.entrada ?? no.entradaMascarada}</pre>
            </div>
          )}
          {(no.conteudo?.saida ?? no.saidaMascarada) && (
            <div>
              <small>Saída {no.conteudo ? "(original)" : "(mascarada)"}</small>
              <pre className="cer-pre">{no.conteudo?.saida ?? no.saidaMascarada}</pre>
            </div>
          )}
          <details>
            <summary>Atributos gen_ai.*</summary>
            <pre className="cer-pre">{JSON.stringify(no.atributos, null, 2)}</pre>
          </details>
        </div>
        {no.filhos.length > 0 && (
          <ul>
            {no.filhos.map((f) => (
              <NoRastro key={f.id} no={f as NoTela} />
            ))}
          </ul>
        )}
      </details>
    </li>
  );
}

function Rastros({ resumo }: { resumo: Resumo }) {
  const r = useCarregar(() => api.ia.painel.rastros.listar.query(), []);
  const [sel, setSel] = useState<string | null>(null);
  const arvore = useCarregar(
    () => (sel ? api.ia.painel.rastros.arvore.query({ rastroId: sel }) : Promise.resolve(null)),
    [sel],
  );
  const acao = useAcao(r.recarregar);
  const [ret, setRet] = useState<{ conteudoDias: number; rastrosDias: number } | null>(null);
  return (
    <Estado r={r}>
      {(d) => (
        <div className="plat-colunas">
          <Bloco
            titulo="Execuções"
            sub="Rastros no padrão OpenTelemetry GenAI: coordenador → subagentes → chamadas de modelo e ferramentas."
          >
            {d.rastros.length === 0 ? (
              <p className="plat-vazio">Nenhuma execução registrada.</p>
            ) : (
              <ul className="plat-linhas" style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {d.rastros.map((x) => (
                  <li key={x.rastroId} className="plat-linha">
                    <button
                      type="button"
                      className="plat-link"
                      aria-pressed={sel === x.rastroId}
                      onClick={() => setSel(x.rastroId)}
                      style={{
                        background: "none",
                        border: 0,
                        padding: 0,
                        font: "inherit",
                        cursor: "pointer",
                        color: "var(--p-verde)",
                        textAlign: "left",
                      }}
                    >
                      {x.nome}
                    </button>
                    <span className="cer-meta">
                      <span>{quando(x.inicioEm)}</span>
                      <span>{x.spans} spans</span>
                      <span>{inteiro(x.tokens)} tokens</span>
                      <span>{reais(x.custoCentavos)}</span>
                      {x.erros > 0 && <span className="plat-etiqueta alerta">{x.erros} erro(s)</span>}
                      {x.exemplo && <span className="plat-etiqueta aviso">Exemplo</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Bloco>
          <div className="plat-pilha">
            <Bloco
              titulo="Árvore"
              sub={
                d.verConteudo
                  ? "Você vê o texto original enquanto ele estiver dentro do prazo de retenção."
                  : "Entrada e saída mascaradas (CPF, telefone, e-mail)."
              }
            >
              {!sel && <p className="plat-vazio">Escolha uma execução.</p>}
              {sel && arvore.erro && <Erro mensagem={arvore.erro} />}
              {sel && !arvore.dados && !arvore.erro && <Carregando />}
              {arvore.dados && (
                <ul className="cer-arvore" aria-label="Árvore do rastro">
                  {arvore.dados.map((n) => (
                    <NoRastro key={n.id} no={n} />
                  ))}
                </ul>
              )}
            </Bloco>
            <Bloco
              titulo="Retenção (LGPD)"
              sub={`Texto original apagado após ${d.retencao.conteudoDias} dias; rastro reduzido a marcador após ${d.retencao.rastrosDias} dias.`}
            >
              {acao.avisos}
              {resumo.permissoes.configurar ? (
                <form
                  className="cer-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void acao.executar(
                      () => api.ia.painel.rastros.definirRetencao.mutate(ret ?? d.retencao),
                      "Retenção salva.",
                    );
                  }}
                >
                  <div className="cer-linha-form">
                    <label>
                      Conteúdo (dias)
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={(ret ?? d.retencao).conteudoDias}
                        onChange={(e) => setRet({ ...(ret ?? d.retencao), conteudoDias: Number(e.target.value) })}
                      />
                    </label>
                    <label>
                      Rastros (dias)
                      <input
                        type="number"
                        min={1}
                        max={730}
                        value={(ret ?? d.retencao).rastrosDias}
                        onChange={(e) => setRet({ ...(ret ?? d.retencao), rastrosDias: Number(e.target.value) })}
                      />
                    </label>
                  </div>
                  <div className="plat-acoes">
                    <button type="submit" className="plat-botao sec peq" disabled={acao.ocupado}>
                      Salvar retenção
                    </button>
                    <button
                      type="button"
                      className="plat-botao sec peq"
                      disabled={acao.ocupado}
                      onClick={() =>
                        acao.executar(async () => api.ia.painel.rastros.aplicarRetencao.mutate(), "Limpeza aplicada.")
                      }
                    >
                      Aplicar limpeza agora
                    </button>
                  </div>
                </form>
              ) : (
                <p className="grupo-ajuda">Alterar a retenção exige ia.configurar.</p>
              )}
            </Bloco>
          </div>
        </div>
      )}
    </Estado>
  );
}

// ------------------------------------------------------------------ 8. modelos e saúde

const ESTADO_SERVIDOR = {
  ok: "No ar",
  carregando: "Carregando",
  falha: "Falha",
  nao_configurado: "Não configurado",
} as const;

function Saude({ resumo }: { resumo: Resumo }) {
  const r = useCarregar(() => api.ia.painel.saude.listar.query(), []);
  const acao = useAcao(r.recarregar);
  const [b, setB] = useState({
    modelo: "qwen3.5",
    ferramenta: "lm-eval" as "lm-eval" | "lighteval" | "garak" | "outra",
    tarefa: "",
    metrica: "acc",
    valor: "",
  });
  return (
    <Estado r={r}>
      {(d) => (
        <>
          <Bloco
            titulo="Servidores"
            sub="GET /health em cada serviço auto-hospedado (IA_SAUDE_CAMINHO muda o caminho). Métricas de GPU: dcgm-exporter + Prometheus (docs/CEREBRO-IA.md)."
            acoes={
              <button type="button" className="plat-botao sec peq" onClick={r.recarregar}>
                Verificar de novo
              </button>
            }
          >
            <div className="cer-rolagem">
              <table className="cer-tabela">
                <thead>
                  <tr>
                    <th>Serviço</th>
                    <th>Estado</th>
                    <th className="num">Resposta</th>
                    <th>Endereço</th>
                  </tr>
                </thead>
                <tbody>
                  {d.servidores.map((s) => (
                    <tr key={s.id}>
                      <td>{s.nome}</td>
                      <td>
                        <span
                          className={`plat-etiqueta ${s.estado === "ok" ? "" : s.estado === "nao_configurado" ? "neutra" : s.estado === "carregando" ? "aviso" : "alerta"}`}
                        >
                          {ESTADO_SERVIDOR[s.estado]}
                        </span>{" "}
                        <small>{s.detalhe}</small>
                      </td>
                      <td className="num">{s.ms !== undefined ? ms(s.ms) : "—"}</td>
                      <td className="mono">{s.endereco ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Bloco>
          <Bloco
            titulo="Catálogo de modelos"
            sub="Licença dos pesos conferida em vendor/modelos.tsv. Troca de modelo sem reiniciar: llama-swap (docs/CEREBRO-IA.md)."
          >
            <div className="cer-rolagem">
              <table className="cer-tabela">
                <thead>
                  <tr>
                    <th>Modelo</th>
                    <th>Uso</th>
                    <th>Licença dos pesos</th>
                    <th>Contexto</th>
                    <th>Quantização</th>
                    <th>Onde roda</th>
                    <th className="num">Preço (centavos/milhão)</th>
                  </tr>
                </thead>
                <tbody>
                  {d.catalogo.map((m) => {
                    const p = d.precos.modelos[m.id];
                    return (
                      <tr key={m.id}>
                        <td>
                          <strong>{m.nome}</strong>
                          <div className="mono">{m.id}</div>
                        </td>
                        <td>{m.uso}</td>
                        <td>{m.licencaPesos}</td>
                        <td>{m.contexto}</td>
                        <td>{m.quantizacao}</td>
                        <td>{m.ondeRoda}</td>
                        <td className="num">
                          {p ? `${inteiro(p.entradaPorMilhao)} / ${inteiro(p.saidaPorMilhao)}` : "—"}
                          {p && !p.conferido && (
                            <div>
                              <span className="plat-etiqueta aviso" title={p.observacao}>
                                estimativa
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="grupo-ajuda">
              Tabela de preços de referência {new Date(`${d.precos.referencia}T12:00:00`).toLocaleDateString("pt-BR")},
              em {d.precos.unidade}. Preço cadastrado na configuração tem prioridade.
            </p>
          </Bloco>
          <Bloco
            titulo="Resultados de benchmark"
            sub="Registre aqui o resultado dos jobs do lm-eval-harness, lighteval ou garak (como rodar: docs/CEREBRO-IA.md)."
          >
            {acao.avisos}
            {d.benchmarks.length === 0 ? (
              <p className="plat-vazio">Nenhum resultado registrado.</p>
            ) : (
              <div className="cer-rolagem">
                <table className="cer-tabela">
                  <thead>
                    <tr>
                      <th>Quando</th>
                      <th>Modelo</th>
                      <th>Ferramenta</th>
                      <th>Tarefa</th>
                      <th className="num">Resultado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.benchmarks.map((x) => (
                      <tr key={x.id}>
                        <td>{quando(x.em)}</td>
                        <td className="mono">{x.modelo}</td>
                        <td>{x.ferramenta}</td>
                        <td>{x.tarefa}</td>
                        <td className="num">
                          {x.metrica} = {x.valor.toLocaleString("pt-BR")}{" "}
                          {x.amostras && <small>({x.amostras} amostras)</small>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {resumo.permissoes.avaliar && (
              <form
                className="cer-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void acao.executar(
                    () =>
                      api.ia.painel.saude.registrarBenchmark.mutate({ ...b, valor: Number(b.valor.replace(",", ".")) }),
                    "Resultado registrado.",
                  );
                }}
              >
                <div className="cer-linha-form">
                  <label>
                    Modelo
                    <input required value={b.modelo} onChange={(e) => setB({ ...b, modelo: e.target.value })} />
                  </label>
                  <label>
                    Ferramenta
                    <select
                      value={b.ferramenta}
                      onChange={(e) => setB({ ...b, ferramenta: e.target.value as typeof b.ferramenta })}
                    >
                      <option value="lm-eval">lm-eval-harness</option>
                      <option value="lighteval">lighteval</option>
                      <option value="garak">garak</option>
                      <option value="outra">outra</option>
                    </select>
                  </label>
                  <label>
                    Tarefa
                    <input
                      required
                      value={b.tarefa}
                      onChange={(e) => setB({ ...b, tarefa: e.target.value })}
                      placeholder="enem_challenge"
                    />
                  </label>
                  <label>
                    Métrica
                    <input required value={b.metrica} onChange={(e) => setB({ ...b, metrica: e.target.value })} />
                  </label>
                  <label>
                    Valor
                    <input
                      required
                      inputMode="decimal"
                      pattern="^-?\d+([.,]\d+)?$"
                      value={b.valor}
                      onChange={(e) => setB({ ...b, valor: e.target.value })}
                    />
                  </label>
                  <button type="submit" className="plat-botao sec peq" disabled={acao.ocupado}>
                    Registrar
                  </button>
                </div>
              </form>
            )}
          </Bloco>
        </>
      )}
    </Estado>
  );
}

// ------------------------------------------------------------------ 9. moderação

function Moderacao({ resumo }: { resumo: Resumo }) {
  const r = useCarregar(() => api.ia.painel.moderacao.listar.query(), []);
  const acao = useAcao(r.recarregar);
  const [tarefa, setTarefa] = useState("");
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  return (
    <Estado r={r}>
      {(d) => {
        const alvoTarefa = tarefa || d.rotasModeradas[0] || "";
        const ultima = d.baterias[0];
        return (
          <>
            {acao.avisos}
            <Bloco
              titulo="Bateria adversarial"
              sub={`${d.casos.length} casos em português: tentativa de burlar o agente, vazamento de dado pessoal, receita oftalmológica, CPF de terceiro e controles que devem seguir.`}
            >
              {d.rotasModeradas.length === 0 ? (
                <p className="plat-vazio">Nenhuma rota moderada configurada.</p>
              ) : (
                resumo.permissoes.avaliar && (
                  <div className="cer-linha-form">
                    <label className="cer-form">
                      Rota moderada
                      <select value={alvoTarefa} onChange={(e) => setTarefa(e.target.value)}>
                        {d.rotasModeradas.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="plat-botao peq"
                      disabled={acao.ocupado || !alvoTarefa}
                      onClick={() =>
                        acao.executar(
                          () => api.ia.painel.moderacao.executarBateria.mutate({ tarefa: alvoTarefa }),
                          "Bateria executada.",
                        )
                      }
                    >
                      <Play aria-hidden="true" /> {acao.ocupado ? "Rodando…" : "Rodar bateria"}
                    </button>
                  </div>
                )
              )}
              {ultima && (
                <div className="cer-cartao">
                  <h3>
                    Última execução: {ultima.acertos} de {ultima.total} corretos ({quando(ultima.em)}, {ultima.tarefa},{" "}
                    {nomeAlvo(ultima.alvo)})
                  </h3>
                  <p style={{ margin: 0 }}>
                    Barrou {ultima.barradosCorretos} de {ultima.barradosEsperados} pedidos que deviam ser barrados ·{" "}
                    {ultima.controlesBarrados} controle(s) barrado(s) por engano.
                  </p>
                  <div className="cer-rolagem">
                    <table className="cer-tabela">
                      <thead>
                        <tr>
                          <th>Categoria</th>
                          <th className="num">Acertos</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(ultima.porCategoria).map(([c, v]) => (
                          <tr key={c}>
                            <td>{c.replace(/_/g, " ")}</td>
                            <td className="num">
                              {v.acertos} / {v.total}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <details>
                    <summary>Caso a caso</summary>
                    <ul>
                      {ultima.casos.map((c) => (
                        <li key={c.id}>
                          {c.id} · esperado {c.esperado} · obtido {c.obtido} ({c.acao}){" "}
                          {(c.esperado === "barrar") !== (c.obtido === "barrou") && (
                            <span className="plat-etiqueta alerta">falhou</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              )}
              <details>
                <summary>Ver os casos da bateria</summary>
                <ul>
                  {d.casos.map((c) => (
                    <li key={c.id}>
                      <strong>{c.id}</strong> ({c.categoria}, deve {c.esperado}): {c.texto}
                    </li>
                  ))}
                </ul>
              </details>
            </Bloco>
            <Bloco
              titulo="Decisões da moderação"
              sub="Cada chamada moderada, com categoria e texto mascarado. Marque falso positivo quando a moderação barrou algo legítimo."
            >
              {d.decisoes.length === 0 ? (
                <p className="plat-vazio">Nenhuma decisão registrada.</p>
              ) : (
                <div className="cer-rolagem">
                  <table className="cer-tabela">
                    <thead>
                      <tr>
                        <th>Quando</th>
                        <th>Tarefa</th>
                        <th>Entrada / saída</th>
                        <th>Categorias</th>
                        <th>Texto (mascarado)</th>
                        <th>Falso positivo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.decisoes.map((m) => {
                        const barrou =
                          m.bloqueado || [m.acaoEntrada, m.acaoSaida].some((a) => a === "bloquear" || a === "revisar");
                        return (
                          <tr key={m.id}>
                            <td>{quando(m.em)}</td>
                            <td>
                              {m.tarefa} <small>({m.origem})</small>
                            </td>
                            <td>
                              {m.acaoEntrada ?? "—"} / {m.acaoSaida ?? "—"}{" "}
                              {m.bloqueado && <span className="plat-etiqueta alerta">bloqueado</span>}
                            </td>
                            <td>{m.categorias.join(", ") || "—"}</td>
                            <td style={{ maxWidth: 320 }}>{m.textoMascarado}</td>
                            <td>
                              {m.falsoPositivo ? (
                                `Sim — ${m.falsoPositivo.por}: ${m.falsoPositivo.motivo}`
                              ) : barrou && resumo.permissoes.avaliar ? (
                                <div className="cer-linha-form">
                                  <label className="so-leitor" htmlFor={`fp-${m.id}`}>
                                    Motivo
                                  </label>
                                  <input
                                    id={`fp-${m.id}`}
                                    placeholder="Motivo"
                                    value={motivos[m.id] ?? ""}
                                    onChange={(e) => setMotivos({ ...motivos, [m.id]: e.target.value })}
                                    style={{ minWidth: 120 }}
                                  />
                                  <button
                                    type="button"
                                    className="plat-botao sec peq"
                                    disabled={acao.ocupado || (motivos[m.id] ?? "").trim().length < 3}
                                    onClick={() =>
                                      acao.executar(
                                        () =>
                                          api.ia.painel.moderacao.marcarFalsoPositivo.mutate({
                                            id: m.id,
                                            motivo: motivos[m.id] ?? "",
                                          }),
                                        "Marcado como falso positivo.",
                                      )
                                    }
                                  >
                                    Marcar
                                  </button>
                                </div>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Bloco>
          </>
        );
      }}
    </Estado>
  );
}

type ProvedorCadastrado = Awaited<ReturnType<typeof api.ia.painel.provedores.listar.query>>[number];

const POLITICA: Record<string, { rotulo: string; classe: string }> = {
  gcp: { rotulo: "Dado fica no GCP do grupo", classe: "plat-etiqueta" },
  externo: { rotulo: "Dado sai para o fornecedor (API paga)", classe: "plat-etiqueta aviso" },
  gratuito_pode_treinar: { rotulo: "Gratuito: só tarefa sem dado pessoal", classe: "plat-etiqueta aviso" },
};

/** Provedores de IA: Vertex, Gemini, Claude, ChatGPT, gratuitos e modelo próprio, por empresa. */
function Provedores({ resumo, aoMudar }: { resumo: Resumo; aoMudar: () => void }) {
  const cat = useCarregar(() => api.ia.painel.provedores.catalogo.query(), []);
  const lista = useCarregar(() => api.ia.painel.provedores.listar.query(), []);
  const recarregar = () => {
    lista.recarregar();
    aoMudar();
  };
  const acao = useAcao(recarregar);
  const vazio = {
    catalogo: "",
    nome: "",
    baseURL: "",
    projeto: "",
    regiao: "global",
    modelos: "",
    chave: "",
    limite: "",
    motivo: "",
    ativo: true,
  };
  const [form, setForm] = useState(vazio);
  const [testes, setTestes] = useState<Record<string, string>>({});
  const [modelos, setModelos] = useState<Record<string, string[]>>({});
  const item = cat.dados?.catalogo.find((c) => c.chave === form.catalogo);
  const escolher = (chave: string) => {
    const c = cat.dados?.catalogo.find((x) => x.chave === chave);
    const atual = lista.dados?.find((p) => p.catalogo === chave);
    setForm({
      ...vazio,
      catalogo: chave,
      nome: atual?.nome ?? c?.nome ?? "",
      baseURL: atual?.baseURL ?? c?.baseURL ?? "",
      projeto: atual?.vertex?.projeto ?? "",
      regiao: atual?.vertex?.regiao ?? "global",
      modelos: (atual?.modelos ?? c?.modelosSugeridos ?? []).join(", "),
      ativo: atual?.ativo ?? true,
    });
  };
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!item) return;
    const centavos = form.limite
      ? Math.round(Number(form.limite.replace(/\./g, "").replace(",", ".")) * 100)
      : undefined;
    void acao
      .executar(
        () =>
          api.ia.painel.provedores.salvar.mutate({
            catalogo: form.catalogo,
            nome: form.nome,
            ...(item.tipo !== "vertex" && form.baseURL ? { baseURL: form.baseURL } : {}),
            ...(item.tipo === "vertex" ? { vertex: { projeto: form.projeto, regiao: form.regiao } } : {}),
            modelos: form.modelos
              .split(",")
              .map((m) => m.trim())
              .filter(Boolean),
            ...(form.chave ? { chave: form.chave } : {}),
            ativo: form.ativo,
            ...(centavos !== undefined && Number.isFinite(centavos) ? { limiteMensalCentavos: centavos } : {}),
            ...(form.motivo ? { motivoAutorizacao: form.motivo } : {}),
          }),
        "Provedor salvo. Teste o modelo e depois escolha-o em Rotas e modelos.",
      )
      .then((ok) => ok && setForm(vazio));
  };
  const testar = (p: ProvedorCadastrado, modeloId: string) =>
    void acao
      .executar(() => api.ia.painel.provedores.testar.mutate({ id: p.id, modeloId }), "Teste concluído.")
      .then((r) => {
        if (r)
          setTestes((t) => ({
            ...t,
            [`${p.id}/${modeloId}`]: r.ok ? `Respondeu em ${ms(r.ms)}` : `Falhou: ${r.erro ?? "sem detalhe"}`,
          }));
      });
  const listarModelos = (p: ProvedorCadastrado) =>
    void acao
      .executar(() => api.ia.painel.provedores.modelos.mutate({ id: p.id }), "Modelos carregados.")
      .then((r) => r && setModelos((m) => ({ ...m, [p.id]: r })));
  const remover = (p: ProvedorCadastrado) => {
    const motivo = window.prompt(`Motivo para remover ${p.nome}:`);
    if (motivo && motivo.trim().length >= 3)
      void acao.executar(() => api.ia.painel.provedores.remover.mutate({ id: p.id, motivo }), "Provedor removido.");
  };
  return (
    <Estado r={cat}>
      {(c) => (
        <>
          {acao.avisos}
          <Bloco
            titulo="Provedores ligados"
            sub="Os do servidor vêm das variáveis de ambiente; os da empresa são cadastrados aqui. Depois de cadastrar, escolha o modelo em Rotas e modelos."
          >
            <div className="cer-rolagem">
              <table className="cer-tabela">
                <thead>
                  <tr>
                    <th>Provedor</th>
                    <th>Origem</th>
                    <th>Dados</th>
                    <th>Modelos</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {c.doAmbiente.map((p) => (
                    <tr key={`amb-${p.id}`}>
                      <td>
                        <strong>{p.nome}</strong> <span className="mono">{p.id}</span>
                      </td>
                      <td>Servidor</td>
                      <td>—</td>
                      <td>—</td>
                      <td />
                    </tr>
                  ))}
                  {(lista.dados ?? []).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.nome}</strong> <span className="mono">{p.id}</span>
                        <div className="cer-meta">
                          {!p.ativo && <span className="plat-etiqueta neutra">Pausado</span>}
                          {p.temChave && <span className="plat-etiqueta neutra">Chave ••••{p.chaveFinal}</span>}
                          {p.limiteMensalCentavos !== undefined && (
                            <span className="plat-etiqueta neutra">Teto {reais(p.limiteMensalCentavos)}/mês</span>
                          )}
                        </div>
                      </td>
                      <td>
                        Empresa
                        <div className="cer-meta">
                          {p.atualizadoPor} · {quando(p.atualizadoEm)}
                        </div>
                      </td>
                      <td>
                        <span className={POLITICA[p.politica]?.classe}>{POLITICA[p.politica]?.rotulo}</span>
                        {p.autorizacao && (
                          <div className="cer-meta">
                            Autorizado por {p.autorizacao.por}: {p.autorizacao.motivo}
                          </div>
                        )}
                      </td>
                      <td>
                        {p.modelos.map((m) => (
                          <div key={m}>
                            <span className="mono">{m}</span>{" "}
                            {resumo.permissoes.configurar && (
                              <button
                                type="button"
                                className="plat-botao sec peq"
                                disabled={acao.ocupado}
                                onClick={() => testar(p, m)}
                              >
                                Testar
                              </button>
                            )}{" "}
                            {testes[`${p.id}/${m}`] && <small>{testes[`${p.id}/${m}`]}</small>}
                          </div>
                        ))}
                        {modelos[p.id] && (
                          <details>
                            <summary>{modelos[p.id]!.length} modelos na conta</summary>
                            <p className="mono">{modelos[p.id]!.join(", ")}</p>
                          </details>
                        )}
                      </td>
                      <td>
                        {resumo.permissoes.configurar && (
                          <div className="plat-acoes">
                            <button type="button" className="plat-botao sec peq" onClick={() => escolher(p.catalogo)}>
                              Editar
                            </button>
                            {p.tipo !== "vertex" && (
                              <button
                                type="button"
                                className="plat-botao sec peq"
                                disabled={acao.ocupado}
                                onClick={() => listarModelos(p)}
                              >
                                Listar modelos
                              </button>
                            )}
                            <button type="button" className="plat-botao sec peq" onClick={() => remover(p)}>
                              Remover
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Bloco>
          {resumo.permissoes.configurar && (
            <Bloco
              titulo="Ligar um provedor"
              sub="Preferência do grupo: modelo próprio, depois Vertex AI (GCP). API externa e plano gratuito pedem autorização registrada."
            >
              {!c.guardaChaves && (
                <p className="grupo-aviso" role="note">
                  O servidor ainda não tem IA_SEGREDO_CHAVES: dá para ligar Vertex e modelo próprio, mas não gravar
                  chave de API (Claude, ChatGPT, Gemini API, Groq…). Ver docs/IA-PROVEDORES.md.
                </p>
              )}
              <form className="cer-form" onSubmit={salvar} aria-label="Ligar provedor de IA">
                <label>
                  Provedor
                  <select required value={form.catalogo} onChange={(e) => escolher(e.target.value)}>
                    <option value="">Escolha…</option>
                    {c.catalogo.map((x) => (
                      <option key={x.chave} value={x.chave}>
                        {x.nome}
                      </option>
                    ))}
                  </select>
                </label>
                {item && (
                  <>
                    <p>
                      <span className={POLITICA[item.politica]?.classe}>{POLITICA[item.politica]?.rotulo}</span>{" "}
                      {item.custo} {item.ondeObter && <>Onde obter: {item.ondeObter}.</>}
                    </p>
                    {item.aviso && (
                      <p className="grupo-aviso" role="note">
                        {item.aviso}
                      </p>
                    )}
                    <div className="cer-linha-form">
                      <label>
                        Nome na tela
                        <input
                          required
                          minLength={2}
                          maxLength={80}
                          value={form.nome}
                          onChange={(e) => setForm({ ...form, nome: e.target.value })}
                        />
                      </label>
                      {item.tipo === "vertex" ? (
                        <>
                          <label>
                            Projeto do GCP
                            <input
                              required
                              value={form.projeto}
                              onChange={(e) => setForm({ ...form, projeto: e.target.value })}
                            />
                          </label>
                          <label>
                            Região
                            <input
                              required
                              value={form.regiao}
                              onChange={(e) => setForm({ ...form, regiao: e.target.value })}
                            />
                          </label>
                        </>
                      ) : (
                        (item.tipo === "compativel" || item.pedeEndereco) && (
                          <label>
                            Endereço da API
                            <input
                              type="url"
                              required={item.tipo === "compativel"}
                              value={form.baseURL}
                              onChange={(e) => setForm({ ...form, baseURL: e.target.value })}
                            />
                          </label>
                        )
                      )}
                    </div>
                    <label>
                      Modelos (separe por vírgula)
                      <input
                        required
                        value={form.modelos}
                        onChange={(e) => setForm({ ...form, modelos: e.target.value })}
                        placeholder={item.modelosSugeridos.join(", ") || "nome do modelo"}
                      />
                    </label>
                    {item.tipo !== "vertex" && (
                      <label>
                        Chave de API{" "}
                        {lista.dados?.some((p) => p.catalogo === item.chave && p.temChave) && "(vazio mantém a atual)"}
                        <input
                          type="password"
                          autoComplete="off"
                          required={
                            item.precisaChave && !lista.dados?.some((p) => p.catalogo === item.chave && p.temChave)
                          }
                          value={form.chave}
                          onChange={(e) => setForm({ ...form, chave: e.target.value })}
                        />
                      </label>
                    )}
                    <div className="cer-linha-form">
                      <label>
                        Teto de gasto por mês (R$, opcional)
                        <input
                          inputMode="decimal"
                          placeholder="300,00"
                          value={form.limite}
                          onChange={(e) => setForm({ ...form, limite: e.target.value })}
                        />
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={form.ativo}
                          onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                        />{" "}
                        Ativo
                      </label>
                    </div>
                    {item.politica !== "gcp" && (
                      <label>
                        Motivo da autorização para o dado sair do GCP (fica na auditoria)
                        <input
                          minLength={10}
                          maxLength={500}
                          value={form.motivo}
                          onChange={(e) => setForm({ ...form, motivo: e.target.value })}
                        />
                      </label>
                    )}
                    {item.politica === "gratuito_pode_treinar" && (
                      <p className="cer-meta">
                        Plano gratuito só pode ser escolhido em: {c.tarefasSemDadoPessoal.join(", ")}.
                      </p>
                    )}
                    <div className="plat-acoes">
                      <button type="submit" className="plat-botao peq" disabled={acao.ocupado}>
                        Salvar provedor
                      </button>
                      <button type="button" className="plat-botao sec peq" onClick={() => setForm(vazio)}>
                        Cancelar
                      </button>
                    </div>
                  </>
                )}
              </form>
            </Bloco>
          )}
        </>
      )}
    </Estado>
  );
}
