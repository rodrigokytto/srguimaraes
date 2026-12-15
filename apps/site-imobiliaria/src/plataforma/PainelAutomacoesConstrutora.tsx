import {
  AlertOctagon,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  CircleDashed,
  Clock,
  CloudRain,
  FileBarChart,
  FlaskConical,
  History,
  Play,
  RefreshCw,
  ShieldAlert,
  Workflow,
} from "lucide-react";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { fetchPainel, mensagemErro } from "../lib/api";
import { Carregando, Erro } from "./comum";
import { SecaoClimaObrasConstrutora } from "./SecaoClimaObrasConstrutora.tsx";
import "./PainelAutomacoesConstrutora.css";

type Severidade = "info" | "atencao" | "critica";
type StatusExecucao = "ok" | "erro" | "simulado" | "ignorada" | "bloqueada";
type Modo = "ativo" | "simulado";

interface EstadoRotina {
  ultimaExecucao: string | null;
  ultimoStatus: StatusExecucao | null;
  ultimoResumo: string | null;
  proximaExecucao: string | null;
  falhasConsecutivas: number;
  breakerAbertoAte: string | null;
  totalExecucoes: number;
  totalFalhas: number;
}
interface Execucao {
  id: string;
  rotinaId: string;
  terminadaEm: string;
  duracaoMs: number;
  status: StatusExecucao;
  origem: string;
  ator: string | null;
  tentativas: number;
  modo: Modo;
  pendencias: number;
  criticas: number;
  pendenciasAbertas: number;
  pendenciasResolvidas: number;
  resumo: string;
  erro: string | null;
}
interface Rotina {
  id: string;
  nome: string;
  area: string;
  descricao: string;
  permissao: string;
  risco: "leitura" | "escrita";
  intervaloMin: number;
  intervaloMinimoMin: number;
  habilitada: boolean;
  modo: Modo;
  atualizadoPor: string | null;
  estado: EstadoRotina;
  ultimaExecucao: Execucao | null;
  pendencias: { total: number; critica: number; atencao: number; info: number };
  saude: "ok" | "erro" | "breaker" | "nunca_executada";
}
interface StatusAutomacoes {
  geradoEm: string;
  rotinas: Rotina[];
  resumo: {
    total: number;
    habilitadas: number;
    simuladas: number;
    execucoes24h: number;
    ok24h: number;
    erros24h: number;
    taxaSucesso24h: number | null;
    breakersAbertos: number;
    pendencias: { total: number; critica: number; atencao: number; info: number; valorExpostoCentavos: number };
  };
  proximas: { id: string; nome: string; proximaExecucao: string | null }[];
}
interface Pendencia {
  id: string;
  rotinaId: string;
  chave: string;
  titulo: string;
  detalhe: string;
  severidade: Severidade;
  obraId: string | null;
  obraNome: string | null;
  entidade: string | null;
  prazoEm: string | null;
  valorCentavos: number | null;
  status: "aberta" | "resolvida";
  primeiraVezEm: string;
  ultimaVezEm: string;
  vezes: number;
  resolvidaEm: string | null;
}

const brl = (c: number | null | undefined) =>
  (Number(c ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const quando = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};
export const rotuloIntervalo = (min: number) => {
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.round(min / 60)} h`;
  if (min % 10080 === 0) return `${min / 10080} semana(s)`;
  return `${Math.round((min / 1440) * 10) / 10} dia(s)`;
};
const AREA: Record<string, string> = {
  cronograma: "Cronograma",
  orcamento: "Orçamento",
  medicoes: "Medições",
  diario: "Diário",
  suprimentos: "Suprimentos",
  almoxarifado: "Almoxarifado",
  financeiro: "Financeiro",
  integracoes: "Integrações",
  indicadores: "Indicadores",
};
const SAUDE: Record<Rotina["saude"], { texto: string; classe: string }> = {
  ok: { texto: "Operando", classe: "saude-ok" },
  erro: { texto: "Com falha", classe: "saude-erro" },
  breaker: { texto: "Pausada (breaker)", classe: "saude-breaker" },
  nunca_executada: { texto: "Aguardando 1ª execução", classe: "saude-neutra" },
};
const OPCOES_INTERVALO = [60, 360, 720, 1440, 4320, 10080];
type Aba = "rotinas" | "pendencias" | "clima" | "historico" | "boletins";

async function pedir<T>(caminho: string, init?: RequestInit): Promise<T> {
  return fetchPainel<T>(`/api/construtora/automacoes${caminho}`, init);
}

export function PainelAutomacoesConstrutora() {
  const [status, setStatus] = useState<StatusAutomacoes | null>(null);
  const [pendencias, setPendencias] = useState<Pendencia[]>([]);
  const [historico, setHistorico] = useState<Execucao[]>([]);
  const [boletins, setBoletins] = useState<Record<string, unknown>[]>([]);
  const [aba, setAba] = useState<Aba>("rotinas");
  const [sevPend, setSevPend] = useState<Severidade | "todas">("todas");
  const [pendResolvidas, setPendResolvidas] = useState(false);
  const [rotinaFiltro, setRotinaFiltro] = useState<string>("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const qs = new URLSearchParams({ limite: "100" });
      if (sevPend !== "todas") qs.set("severidade", sevPend);
      if (rotinaFiltro) qs.set("rotinaId", rotinaFiltro);
      if (pendResolvidas) qs.set("status", "resolvida");
      const [s, p, h, b] = await Promise.all([
        pedir<StatusAutomacoes>(""),
        pedir<{ pendencias: Pendencia[] }>(`/pendencias?${qs.toString()}`),
        pedir<{ execucoes: Execucao[] }>(`/historico?limite=80${rotinaFiltro ? `&rotinaId=${rotinaFiltro}` : ""}`),
        pedir<{ boletins: Record<string, unknown>[] }>("/boletins?limite=12"),
      ]);
      if (!s || !Array.isArray(s.rotinas) || !s.resumo) {
        throw new Error("Resposta incompleta do servidor. Entre novamente e tente outra vez.");
      }
      setStatus(s);
      setPendencias(p?.pendencias ?? []);
      setHistorico(h?.execucoes ?? []);
      setBoletins(b?.boletins ?? []);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setCarregando(false);
    }
  }, [sevPend, rotinaFiltro, pendResolvidas]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const acao = async (chave: string, fn: () => Promise<string>) => {
    setOcupado(chave);
    setAviso(null);
    try {
      setAviso(await fn());
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };

  const executar = (rotina: Rotina, modo?: Modo) =>
    acao(`${rotina.id}:${modo ?? "ativo"}`, async () => {
      const r = await pedir<{ status: StatusExecucao; motivo: string | null; pendencias: number; criticas: number }>(
        `/${rotina.id}/executar`,
        { method: "POST", body: JSON.stringify(modo ? { modo } : {}) },
      );
      if (r.status === "erro") throw new Error(r.motivo ?? "Falha na execução.");
      return `${rotina.nome}: ${r.status === "simulado" ? "simulação concluída" : "executada"} — ${r.pendencias} pendência(s), ${r.criticas} crítica(s).`;
    });
  const configurar = (rotina: Rotina, corpo: { habilitada?: boolean; modo?: Modo; intervaloMin?: number }) =>
    acao(`${rotina.id}:cfg`, async () => {
      await pedir(`/${rotina.id}`, { method: "PATCH", body: JSON.stringify(corpo) });
      return `${rotina.nome}: configuração atualizada.`;
    });
  const rodarTodas = () =>
    acao("tick", async () => {
      const r = await pedir<{ executadas: number }>("/tick", { method: "POST", body: "{}" });
      return `Ciclo do agendador concluído: ${r.executadas} rotina(s) executada(s).`;
    });

  const nomeRotina = useMemo(() => new Map((status?.rotinas ?? []).map((r) => [r.id, r.nome])), [status]);

  if (carregando && !status) return <Carregando texto="Carregando automações da Construtora…" />;
  if (erro && !status) return <Erro mensagem={erro} tentar={() => void carregar()} />;
  if (!status) return <Erro mensagem={erro ?? "Sem dados."} tentar={() => void carregar()} />;

  const { resumo } = status;
  return (
    <div className="auto-constr">
      <header className="auto-constr-topo">
        <div>
          <h1>
            <Workflow size={22} aria-hidden="true" /> Automações da Construtora
          </h1>
          <p>
            Rotinas agendadas que vigiam prazos, RDO, medições, orçamentos, estoque, compras, recebíveis, certidões,
            sincronizações, ART/CNO e índices SINAPI/CUB/INCC/IGP-M/IPCA — sem duplicar pendências e com retentativa,
            circuit breaker e modo simulação.
          </p>
          <p className="auto-constr-sub">
            Gerado em {quando(status.geradoEm)} · MCP: <code>POST /api/construtora/mcp</code> (somente leitura por
            padrão)
          </p>
        </div>
        <div className="auto-constr-acoes">
          <button type="button" className="plat-botao sec peq" onClick={() => void carregar()} disabled={carregando}>
            <RefreshCw size={14} aria-hidden="true" /> Atualizar
          </button>
          <button
            type="button"
            className="plat-botao peq"
            onClick={() => void rodarTodas()}
            disabled={ocupado !== null}
          >
            <Play size={14} aria-hidden="true" /> Rodar ciclo agora
          </button>
        </div>
      </header>

      {aviso && <div className="aviso-sucesso auto-constr-aviso">{aviso}</div>}
      {erro && status && <div className="aviso-erro auto-constr-aviso">{erro}</div>}

      <section className="auto-constr-kpis" aria-label="Indicadores das automações">
        <div className="auto-constr-kpi">
          <span className="rotulo">Rotinas ativas</span>
          <strong>
            {resumo.habilitadas}/{resumo.total}
          </strong>
          <span className="sub">{resumo.simuladas} em simulação</span>
        </div>
        <div className="auto-constr-kpi">
          <span className="rotulo">Sucesso 24h</span>
          <strong>{resumo.taxaSucesso24h === null ? "—" : `${resumo.taxaSucesso24h}%`}</strong>
          <span className="sub">
            {resumo.ok24h} ok · {resumo.erros24h} com erro
          </span>
        </div>
        <div className={`auto-constr-kpi ${resumo.pendencias.critica ? "alerta" : ""}`}>
          <span className="rotulo">Pendências críticas</span>
          <strong>{resumo.pendencias.critica}</strong>
          <span className="sub">
            {resumo.pendencias.atencao} atenção · {resumo.pendencias.total} abertas
          </span>
        </div>
        <div className="auto-constr-kpi">
          <span className="rotulo">Valor exposto</span>
          <strong>{brl(resumo.pendencias.valorExpostoCentavos)}</strong>
          <span className="sub">medições, recebíveis, compras e estoque</span>
        </div>
        <div className={`auto-constr-kpi ${resumo.breakersAbertos ? "alerta" : ""}`}>
          <span className="rotulo">Circuit breakers</span>
          <strong>{resumo.breakersAbertos}</strong>
          <span className="sub">abertos agora</span>
        </div>
      </section>

      {status.proximas.length > 0 && (
        <p className="auto-constr-proximas">
          <Clock size={14} aria-hidden="true" /> Próximas:{" "}
          {status.proximas
            .slice(0, 4)
            .map((p) => `${p.nome} (${quando(p.proximaExecucao)})`)
            .join(" · ")}
        </p>
      )}

      <nav className="auto-constr-abas" aria-label="Seções">
        {(
          [
            ["rotinas", <Workflow key="r" size={14} aria-hidden="true" />, `Rotinas (${status.rotinas.length})`],
            [
              "pendencias",
              <BellRing key="p" size={14} aria-hidden="true" />,
              `Pendências (${resumo.pendencias.total})`,
            ],
            ["clima", <CloudRain key="c" size={14} aria-hidden="true" />, "Clima das obras"],
            ["historico", <History key="h" size={14} aria-hidden="true" />, "Histórico"],
            ["boletins", <FileBarChart key="b" size={14} aria-hidden="true" />, "Boletins"],
          ] as [Aba, ReactNode, string][]
        ).map(([id, icone, texto]) => (
          <button
            key={id}
            type="button"
            aria-current={aba === id ? "page" : undefined}
            className={`auto-constr-aba ${aba === id ? "ativa" : ""}`}
            onClick={() => setAba(id)}
          >
            {icone} {texto}
          </button>
        ))}
        <label className="auto-constr-filtro">
          Rotina
          <select value={rotinaFiltro} onChange={(e) => setRotinaFiltro(e.target.value)}>
            <option value="">Todas</option>
            {status.rotinas.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome}
              </option>
            ))}
          </select>
        </label>
      </nav>

      {aba === "rotinas" && (
        <div className="auto-constr-lista">
          {status.rotinas.map((r) => {
            const saude = SAUDE[r.saude];
            return (
              <article key={r.id} className={`auto-constr-rotina ${r.habilitada ? "" : "desligada"}`}>
                <div className="linha">
                  <div>
                    <h3>{r.nome}</h3>
                    <p>{r.descricao}</p>
                  </div>
                  <span className={`auto-constr-saude ${saude.classe}`}>
                    {r.saude === "ok" ? (
                      <CheckCircle2 size={13} aria-hidden="true" />
                    ) : (
                      <CircleDashed size={13} aria-hidden="true" />
                    )}
                    {saude.texto}
                  </span>
                </div>
                <dl className="dados">
                  <div>
                    <dt>Área</dt>
                    <dd>{AREA[r.area] ?? r.area}</dd>
                  </div>
                  <div>
                    <dt>Intervalo</dt>
                    <dd>{rotuloIntervalo(r.intervaloMin)}</dd>
                  </div>
                  <div>
                    <dt>Modo</dt>
                    <dd>{r.modo === "ativo" ? "Ativo" : "Simulação"}</dd>
                  </div>
                  <div>
                    <dt>Última execução</dt>
                    <dd>
                      {r.estado.ultimaExecucao
                        ? `${quando(r.estado.ultimaExecucao)} (${r.estado.ultimoStatus})`
                        : "nunca"}
                    </dd>
                  </div>
                  <div>
                    <dt>Próxima</dt>
                    <dd>{quando(r.estado.proximaExecucao)}</dd>
                  </div>
                  <div>
                    <dt>Pendências</dt>
                    <dd>
                      {r.pendencias.critica > 0 && (
                        <span className="tag critica">
                          <AlertOctagon size={12} aria-hidden="true" /> {r.pendencias.critica}
                        </span>
                      )}{" "}
                      {r.pendencias.atencao > 0 && (
                        <span className="tag atencao">
                          <AlertTriangle size={12} aria-hidden="true" /> {r.pendencias.atencao}
                        </span>
                      )}{" "}
                      {r.pendencias.total === 0 && <span className="tag neutra">em dia</span>}
                    </dd>
                  </div>
                  <div>
                    <dt>Permissão</dt>
                    <dd>
                      <code>{r.permissao}</code> · {r.risco}
                    </dd>
                  </div>
                </dl>
                <div className="acoes">
                  <label className="interruptor">
                    <input
                      type="checkbox"
                      checked={r.habilitada}
                      disabled={ocupado !== null}
                      onChange={(e) => void configurar(r, { habilitada: e.target.checked })}
                    />
                    {r.habilitada ? "Habilitada" : "Desabilitada"}
                  </label>
                  <label>
                    Modo{" "}
                    <select
                      value={r.modo}
                      disabled={ocupado !== null}
                      onChange={(e) => void configurar(r, { modo: e.target.value as Modo })}
                    >
                      <option value="ativo">Ativo</option>
                      <option value="simulado">Simulação</option>
                    </select>
                  </label>
                  <label>
                    Intervalo{" "}
                    <select
                      value={r.intervaloMin}
                      disabled={ocupado !== null}
                      onChange={(e) => void configurar(r, { intervaloMin: Number(e.target.value) })}
                    >
                      {[...new Set([...OPCOES_INTERVALO, r.intervaloMin])]
                        .filter((m) => m >= r.intervaloMinimoMin)
                        .sort((a, b) => a - b)
                        .map((m) => (
                          <option key={m} value={m}>
                            {rotuloIntervalo(m)}
                          </option>
                        ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    disabled={ocupado !== null}
                    onClick={() => void executar(r, "simulado")}
                  >
                    <FlaskConical size={14} aria-hidden="true" /> Simular
                  </button>
                  <button
                    type="button"
                    className="plat-botao peq"
                    disabled={ocupado !== null}
                    onClick={() => void executar(r)}
                  >
                    <Play size={14} aria-hidden="true" />{" "}
                    {ocupado === `${r.id}:ativo` ? "Executando…" : "Executar agora"}
                  </button>
                </div>
                {r.estado.ultimoResumo && <p className="resumo">{r.estado.ultimoResumo}</p>}
              </article>
            );
          })}
        </div>
      )}

      {aba === "pendencias" && (
        <section className="auto-constr-pendencias">
          <div className="auto-constr-filtros">
            {(["todas", "critica", "atencao", "info"] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`auto-constr-chip ${sevPend === s ? "ativa" : ""}`}
                onClick={() => setSevPend(s)}
              >
                {s === "todas" ? "Todas" : s === "critica" ? "Críticas" : s === "atencao" ? "Atenção" : "Info"}
              </button>
            ))}
            <label className="interruptor">
              <input type="checkbox" checked={pendResolvidas} onChange={(e) => setPendResolvidas(e.target.checked)} />
              Mostrar resolvidas
            </label>
          </div>
          {carregando ? (
            <Carregando texto="Carregando pendências…" />
          ) : pendencias.length === 0 ? (
            <div className="auto-constr-vazio">
              <ShieldAlert size={28} aria-hidden="true" />
              <strong>{pendResolvidas ? "Nenhuma pendência resolvida ainda." : "Nenhuma pendência aberta."}</strong>
              <span>Obras, compras e financeiro estão em conformidade com as regras das rotinas.</span>
            </div>
          ) : (
            <ul className="auto-constr-pend-lista">
              {pendencias.map((p) => (
                <li key={p.id} className={`auto-constr-pend ${p.severidade}`}>
                  <div className="cab">
                    <span className={`tag ${p.severidade}`}>{p.severidade}</span>
                    <strong>{p.titulo}</strong>
                    {p.valorCentavos ? <span className="valor">{brl(p.valorCentavos)}</span> : null}
                  </div>
                  <p>{p.detalhe}</p>
                  <div className="meta">
                    <span>{nomeRotina.get(p.rotinaId) ?? p.rotinaId}</span>
                    {p.obraNome && <span>Obra: {p.obraNome}</span>}
                    {p.entidade && <span>{p.entidade}</span>}
                    <span>1ª vez {quando(p.primeiraVezEm)}</span>
                    <span>
                      {p.status === "resolvida"
                        ? `Resolvida ${quando(p.resolvidaEm)}`
                        : `Vista ${p.vezes}× · última ${quando(p.ultimaVezEm)}`}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {aba === "historico" && (
        <section className="auto-constr-historico">
          {historico.length === 0 ? (
            <div className="auto-constr-vazio">
              <History size={28} aria-hidden="true" />
              <strong>Nenhuma execução registrada.</strong>
              <span>Use “Rodar ciclo agora” ou aguarde o agendador (a cada 5 minutos).</span>
            </div>
          ) : (
            <div className="auto-constr-tabela-rolagem">
              <table>
                <thead>
                  <tr>
                    <th>Quando</th>
                    <th>Rotina</th>
                    <th>Status</th>
                    <th>Origem</th>
                    <th>Tentativas</th>
                    <th>Pendências</th>
                    <th>Resumo</th>
                  </tr>
                </thead>
                <tbody>
                  {historico.map((e) => (
                    <tr key={e.id}>
                      <td>{quando(e.terminadaEm)}</td>
                      <td>{nomeRotina.get(e.rotinaId) ?? e.rotinaId}</td>
                      <td>
                        <span
                          className={`tag ${e.status === "erro" ? "critica" : e.status === "simulado" ? "info" : "ok"}`}
                        >
                          {e.status}
                        </span>
                      </td>
                      <td>
                        {e.origem}
                        {e.ator && e.origem === "manual" ? ` · ${e.ator}` : ""}
                      </td>
                      <td>{e.tentativas}</td>
                      <td>
                        {e.pendencias} ({e.criticas} crít.) {e.pendenciasAbertas ? `+${e.pendenciasAbertas}` : ""}
                        {e.pendenciasResolvidas ? ` −${e.pendenciasResolvidas}` : ""}
                      </td>
                      <td>{e.erro ?? e.resumo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {aba === "clima" && <SecaoClimaObrasConstrutora />}

      {aba === "boletins" && (
        <section className="auto-constr-boletins">
          {boletins.length === 0 ? (
            <div className="auto-constr-vazio">
              <FileBarChart size={28} aria-hidden="true" />
              <strong>Nenhum boletim gerado ainda.</strong>
              <span>O boletim executivo é gravado semanalmente pela rotina de indicadores.</span>
            </div>
          ) : (
            boletins.map((b) => {
              const pend = (b.pendencias ?? {}) as Record<string, number>;
              return (
                <article key={String(b.semana ?? b.geradoEm)} className="auto-constr-boletim">
                  <header>
                    <strong>Semana de {quando(String(b.semana ?? b.geradoEm))}</strong>
                    <span>{quando(String(b.geradoEm))}</span>
                  </header>
                  <dl>
                    <div>
                      <dt>Obras</dt>
                      <dd>{String(b.obras ?? 0)}</dd>
                    </div>
                    <div>
                      <dt>Prazo vencido</dt>
                      <dd>{String(b.obrasPrazoVencido ?? 0)}</dd>
                    </div>
                    <div>
                      <dt>Medições aguardando</dt>
                      <dd>{String(b.medicoesAguardando ?? 0)}</dd>
                    </div>
                    <div>
                      <dt>Valor aguardando</dt>
                      <dd>{brl(Number(b.valorMedicoesAguardandoCentavos ?? 0))}</dd>
                    </div>
                    <div>
                      <dt>Pendências</dt>
                      <dd>
                        {pend.critica ?? 0} crít · {pend.atencao ?? 0} atn
                      </dd>
                    </div>
                    <div>
                      <dt>Valor exposto</dt>
                      <dd>{brl(Number(b.valorExpostoCentavos ?? 0))}</dd>
                    </div>
                  </dl>
                </article>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}

export default PainelAutomacoesConstrutora;
