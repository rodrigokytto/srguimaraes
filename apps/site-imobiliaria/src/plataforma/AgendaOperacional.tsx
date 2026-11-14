import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import BuscaCadastro from "../componentes/BuscaCadastro";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, SITE } from "../lib/api";
import "./agenda-operacional.css";

const buscarImoveis = async (texto: string) =>
  (await api.imobiliaria.admin.imoveis.listar.query({ site: SITE, texto })).map((i) => ({
    valor: i.id,
    rotulo: `${i.codigo} · ${i.titulo}`,
  }));
const resolverImovel = async (id: string) => {
  const { imovel } = await api.imobiliaria.admin.imoveis.obter.query({ site: SITE, id });
  return { valor: imovel.id, rotulo: `${imovel.codigo} · ${imovel.titulo}` };
};
const resolverPedido = async (id: string) => {
  const pedidos = await api.imobiliaria.admin.pedidos.listar.query({ site: SITE });
  const p = pedidos.find((p) => p.id === id);
  return p ? { valor: p.id, rotulo: `${p.protocolo} · ${p.nome}` } : null;
};
const buscarPedidos = async (termo: string) =>
  (await api.imobiliaria.admin.pedidos.listar.query({ site: SITE }))
    .filter((p) =>
      `${p.protocolo} ${p.nome} ${p.imovelCodigo ?? ""}`
        .toLocaleLowerCase("pt-BR")
        .includes(termo.toLocaleLowerCase("pt-BR")),
    )
    .slice(0, 50)
    .map((p) => ({ valor: p.id, rotulo: `${p.protocolo} · ${p.nome}` }));
const Financeiro = lazy(() => import("../portal/GestaoPortal"));

type Item = Awaited<ReturnType<typeof api.crm.agendaOperacional.listar.query>>[number];
type Dados = Omit<Item, "empresaId" | "criadoEm" | "atualizadoEm" | "historico">;
const estados = {
  agendado: "Agendado",
  confirmado: "Confirmado",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  cancelado: "Cancelado",
};
const tipos = {
  visita: "Visita",
  atendimento: "Atendimento",
  tarefa: "Tarefa",
  reuniao: "Reunião",
  financeiro: "Financeiro",
};
const local = (iso: string) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date(iso))
    .replace(" ", "T");
const data = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short", timeStyle: "short" }).format(
    new Date(iso),
  );
export default function AgendaOperacional() {
  const ambiente = useAmbiente(),
    podeGravar = temPermissao(ambiente, "crm.oportunidade.gravar");
  const [empresas, setEmpresas] = useState<{ id: string; nome: string }[]>([]),
    [empresa, setEmpresa] = useState("");
  const [equipe, setEquipe] = useState<{ id: string; nome: string }[]>([]),
    [itens, setItens] = useState<Item[]>([]);
  const [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [carregando, setCarregando] = useState(true),
    [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState(""),
    [dia, setDia] = useState(""),
    [status, setStatus] = useState(""),
    [responsavel, setResponsavel] = useState("");
  const [edicao, setEdicao] = useState<Dados | null>(null),
    [selecionado, setSelecionado] = useState<Item | null>(null);
  const [mes, setMes] = useState(() => local(new Date().toISOString()).slice(0, 7));
  const [calendario, setCalendario] = useState(true);
  const [operacaoFinanceira, setOperacaoFinanceira] = useState<"cobrancas" | "pagamentos">("cobrancas");
  const inicioMes = new Date(`${mes}-01T12:00:00Z`);
  const diasMes = new Date(Date.UTC(inicioMes.getUTCFullYear(), inicioMes.getUTCMonth() + 1, 0)).getUTCDate();
  function trocarMes(delta: number) {
    const d = new Date(inicioMes);
    d.setUTCMonth(d.getUTCMonth() + delta);
    setMes(d.toISOString().slice(0, 7));
    setDia("");
  }
  function fechar() {
    if (salvando) return;
    if (
      dialogo.current?.querySelector('form[data-alterado="true"]') &&
      !window.confirm("Descartar as alterações financeiras ainda não salvas?")
    )
      return;
    if (
      edicao &&
      edicao !== selecionado &&
      edicao.titulo &&
      !window.confirm("Descartar as alterações ainda não salvas?")
    )
      return;
    setEdicao(null);
  }
  const [financeiro, setFinanceiro] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null),
    sequencia = useRef(0);
  useEffect(() => {
    let vivo = true;
    api.crm.agendaOperacional.empresas.query().then(
      (e) => {
        if (vivo) {
          setEmpresas(e);
          setEmpresa(e[0]?.id ?? "");
          setCarregando(false);
        }
      },
      () => {
        if (vivo) {
          setErro("Não foi possível consultar as empresas. Atualize a página.");
          setCarregando(false);
        }
      },
    );
    return () => {
      vivo = false;
    };
  }, []);
  const carregar = useCallback(async () => {
    if (!empresa) return;
    const seq = ++sequencia.current;
    setCarregando(true);
    setErro("");
    try {
      const [lista, pessoas] = await Promise.all([
        api.crm.agendaOperacional.listar.query({ empresaId: empresa }),
        api.crm.agendaOperacional.responsaveis.query({ empresaId: empresa }),
      ]);
      if (seq === sequencia.current) {
        setItens(lista);
        setEquipe(pessoas);
      }
    } catch (e) {
      if (seq === sequencia.current) {
        setItens([]);
        setErro(e instanceof Error ? e.message : "Agenda indisponível. Tente novamente.");
      }
    } finally {
      if (seq === sequencia.current) setCarregando(false);
    }
  }, [empresa]);
  useEffect(() => {
    setItens([]);
    setEquipe([]);
    void carregar();
    return () => {
      sequencia.current++;
    };
  }, [carregar]);
  useEffect(() => {
    if (edicao && !dialogo.current?.open) dialogo.current?.showModal();
    if (!edicao) dialogo.current?.close();
  }, [edicao]);
  function abrir(item?: Item) {
    setFinanceiro(false);
    setAviso("");
    setSelecionado(item ?? null);
    const inicio = new Date();
    inicio.setSeconds(0, 0);
    setEdicao(
      item ?? {
        id: crypto.randomUUID(),
        versao: 0,
        titulo: "",
        tipo: "visita",
        inicio: inicio.toISOString(),
        fim: new Date(inicio.getTime() + 3600000).toISOString(),
        responsavelId: equipe.find((u) => u.id === ambiente?.usuarioId)?.id ?? "",
        pessoaId: null,
        imovelId: null,
        pedidoId: null,
        status: "agendado",
        local: "",
        observacoes: "",
        motivoCancelamento: "",
      },
    );
  }
  function mudar<K extends keyof Dados>(chave: K, valor: Dados[K]) {
    setEdicao((e) => (e ? { ...e, [chave]: valor } : e));
  }
  async function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!edicao || salvando) return;
    setSalvando(true);
    setAviso("");
    try {
      const {
        id,
        versao,
        titulo,
        tipo,
        inicio,
        fim,
        responsavelId,
        pessoaId,
        status,
        local,
        observacoes,
        motivoCancelamento,
        imovelId,
        pedidoId,
      } = edicao;
      const salvo = await api.crm.agendaOperacional.salvar.mutate({
        empresaId: empresa,
        compromisso: {
          id,
          versao,
          titulo,
          tipo,
          inicio,
          fim,
          responsavelId,
          pessoaId,
          status,
          local,
          observacoes,
          motivoCancelamento,
          imovelId,
          pedidoId,
        },
      });
      setSelecionado(salvo);
      setEdicao(salvo);
      setAviso("Compromisso salvo.");
      await carregar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível salvar. Seus campos foram mantidos.");
    } finally {
      setSalvando(false);
    }
  }
  const nomes = new Map(equipe.map((u) => [u.id, u.nome]));
  const visiveis = itens
    .filter(
      (i) =>
        (!dia || local(i.inicio).startsWith(dia)) &&
        (!status || i.status === status) &&
        (!responsavel || i.responsavelId === responsavel) &&
        `${i.titulo} ${i.local} ${nomes.get(i.responsavelId) ?? ""}`
          .toLocaleLowerCase("pt-BR")
          .includes(busca.toLocaleLowerCase("pt-BR")),
    )
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  return (
    <section className="agenda-real" aria-labelledby="agenda-real-titulo">
      <header>
        <div>
          <h1 id="agenda-real-titulo">Agenda da equipe</h1>
          <p>Compromissos reais, responsáveis e próximos passos. Horários de Cuiabá.</p>
        </div>
        <div className="agenda-acoes">
          <button type="button" disabled={carregando || !empresa} onClick={() => void carregar()}>
            Atualizar
          </button>
          <button type="button" disabled={!podeGravar || !empresa || carregando} onClick={() => abrir()}>
            Novo compromisso
          </button>
        </div>
      </header>
      <div className="agenda-filtros">
        <label>
          Empresa
          <select
            value={empresa}
            onChange={(e) => {
              setEmpresa(e.target.value);
              setResponsavel("");
            }}
          >
            {empresas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Pesquisar
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Título, local ou responsável"
          />
        </label>
        <label>
          Dia
          <input type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(estados).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Responsável
          <select value={responsavel} onChange={(e) => setResponsavel(e.target.value)}>
            <option value="">Todos disponíveis</option>
            {equipe.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="agenda-acoes">
        <button type="button" aria-pressed={calendario} onClick={() => setCalendario((v) => !v)}>
          {calendario ? "Ocultar calendário" : "Mostrar calendário"}
        </button>
        <button
          type="button"
          onClick={() => {
            const hoje = local(new Date().toISOString()).slice(0, 10);
            setMes(hoje.slice(0, 7));
            setDia(hoje);
          }}
        >
          Hoje
        </button>
      </div>
      {calendario && (
        <section className="agenda-calendario" aria-label="Calendário mensal">
          <header>
            <button type="button" aria-label="Mês anterior" onClick={() => trocarMes(-1)}>
              Anterior
            </button>
            <h2>
              {new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(inicioMes)}
            </h2>
            <button type="button" aria-label="Próximo mês" onClick={() => trocarMes(1)}>
              Próximo
            </button>
          </header>
          <div className="agenda-mes">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {["domingo", "segunda", "terca", "quarta", "quinta", "sexta"]
              .slice(0, inicioMes.getUTCDay())
              .map((nome) => (
                <span key={nome} />
              ))}
            {Array.from({ length: diasMes }, (_, n) => {
              const d = `${mes}-${String(n + 1).padStart(2, "0")}`,
                total = itens.filter(
                  (i) =>
                    local(i.inicio).startsWith(d) &&
                    i.status !== "cancelado" &&
                    (!responsavel || i.responsavelId === responsavel),
                ).length;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={dia === d}
                  aria-label={`${n + 1} de ${mes}: ${total} compromissos`}
                  onClick={() => setDia(d)}
                >
                  <strong>{n + 1}</strong>
                  {total > 0 && <small>{total}</small>}
                </button>
              );
            })}
          </div>
        </section>
      )}
      {erro && <p role="alert">{erro}</p>}
      {carregando ? (
        <p role="status">Carregando agenda…</p>
      ) : !empresa ? (
        <p>Nenhuma empresa disponível para este perfil.</p>
      ) : (
        <>
          <p role="status">{visiveis.length} compromisso(s) neste filtro</p>
          {visiveis.length === 0 && !erro ? (
            <div className="agenda-vazia">
              <h2>Nenhum compromisso neste filtro</h2>
              <p>
                Cadastre um compromisso ou ajuste os filtros. Visitas já recebidas continuam na aba “Visitas do CRM”.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBusca("");
                  setDia("");
                  setStatus("");
                  setResponsavel("");
                }}
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <ul className="agenda-lista">
              {visiveis.map((i) => (
                <li key={i.id}>
                  <button type="button" onClick={() => abrir(i)}>
                    <span>
                      {data(i.inicio)} · {tipos[i.tipo]}
                    </span>
                    <strong>{i.titulo}</strong>
                    <span>
                      {nomes.get(i.responsavelId) ?? "Responsável cadastrado"} · {estados[i.status]}
                    </span>
                    {i.local && <span>{i.local}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <dialog
        ref={dialogo}
        aria-labelledby="compromisso-titulo"
        onCancel={(e) => {
          e.preventDefault();
          fechar();
        }}
        onClose={() => setEdicao(null)}
      >
        {edicao && !financeiro && (
          <form onSubmit={salvar}>
            <header>
              <h2 id="compromisso-titulo">{edicao.versao ? "Detalhes do compromisso" : "Novo compromisso"}</h2>
              <button type="button" disabled={salvando} onClick={fechar} aria-label="Fechar compromisso">
                Fechar
              </button>
            </header>
            <fieldset disabled={salvando || !podeGravar}>
              <legend>Agendamento</legend>
              <div className="agenda-form-grid">
                <label className="agenda-largo">
                  Título
                  <input
                    required
                    minLength={3}
                    maxLength={180}
                    value={edicao.titulo}
                    onChange={(e) => mudar("titulo", e.target.value)}
                  />
                </label>
                <label>
                  Tipo
                  <select value={edicao.tipo} onChange={(e) => mudar("tipo", e.target.value as Dados["tipo"])}>
                    {Object.entries(tipos).map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Status
                  <select
                    aria-label="Status"
                    value={edicao.status}
                    onChange={(e) => mudar("status", e.target.value as Dados["status"])}
                  >
                    {Object.entries(estados).map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Início
                  <input
                    required
                    type="datetime-local"
                    value={local(edicao.inicio)}
                    onChange={(e) => {
                      if (e.target.value) mudar("inicio", new Date(`${e.target.value}:00-04:00`).toISOString());
                    }}
                  />
                </label>
                <label>
                  Fim
                  <input
                    required
                    type="datetime-local"
                    value={local(edicao.fim)}
                    onChange={(e) => {
                      if (e.target.value) mudar("fim", new Date(`${e.target.value}:00-04:00`).toISOString());
                    }}
                  />
                </label>
                <label>
                  Funcionário responsável
                  <select
                    required
                    value={edicao.responsavelId}
                    onChange={(e) => mudar("responsavelId", e.target.value)}
                  >
                    <option value="">Selecione a pessoa da equipe</option>
                    {equipe.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <BuscaPessoa
                  nome="pessoaId"
                  rotulo="Cliente vinculado"
                  valor={edicao.pessoaId ?? ""}
                  aoMudar={(id) => mudar("pessoaId", id || null)}
                />
                <BuscaCadastro
                  nome="imovelId"
                  rotulo="Imóvel vinculado"
                  carregar={buscarImoveis}
                  resolver={resolverImovel}
                  valor={edicao.imovelId ?? ""}
                  aoMudar={(id) => mudar("imovelId", id || null)}
                />
                <BuscaCadastro
                  nome="pedidoId"
                  rotulo="Atendimento vinculado"
                  carregar={buscarPedidos}
                  resolver={resolverPedido}
                  valor={edicao.pedidoId ?? ""}
                  aoMudar={(id) => mudar("pedidoId", id || null)}
                />
                <label className="agenda-largo">
                  Local
                  <input maxLength={300} value={edicao.local} onChange={(e) => mudar("local", e.target.value)} />
                </label>
                <label className="agenda-largo">
                  Informações e próximos passos
                  <textarea
                    rows={4}
                    maxLength={6000}
                    value={edicao.observacoes}
                    onChange={(e) => mudar("observacoes", e.target.value)}
                  />
                </label>
                {edicao.status === "cancelado" && (
                  <label className="agenda-largo">
                    Motivo do cancelamento
                    <textarea
                      required
                      minLength={3}
                      maxLength={1000}
                      value={edicao.motivoCancelamento}
                      onChange={(e) => mudar("motivoCancelamento", e.target.value)}
                    />
                  </label>
                )}
              </div>
            </fieldset>
            {edicao.pessoaId && (
              <p>
                <Link to={`/plataforma/cliente-360/${encodeURIComponent(edicao.pessoaId)}`}>
                  Abrir cliente e atendimento
                </Link>
              </p>
            )}
            {edicao.pedidoId && (
              <p>
                <Link to={`/plataforma/pedidos?id=${encodeURIComponent(edicao.pedidoId)}`}>
                  Abrir atendimento vinculado
                </Link>
              </p>
            )}
            <details>
              <summary>Pagamento e cobrança</summary>
              <p>Confirme os dados e a obrigação no financeiro. Concluir este compromisso não confirma pagamento.</p>
              <p>Salve o compromisso antes de abrir as operações financeiras vinculadas.</p>
              {(
                [
                  ["cobrancas", "Receber do cliente"],
                  ["pagamentos", "Pagar fornecedor ou funcionário"],
                ] as const
              ).map(([operacao, rotulo]) => (
                <button
                  key={operacao}
                  type="button"
                  disabled={
                    !selecionado ||
                    edicao !== selecionado ||
                    !(temPermissao(ambiente, "portal.financeiro") || temPermissao(ambiente, "portal.gerenciar"))
                  }
                  onClick={() => {
                    setOperacaoFinanceira(operacao);
                    setFinanceiro(true);
                  }}
                >
                  {rotulo}
                </button>
              ))}
            </details>
            {selecionado && (
              <details>
                <summary>Histórico · {selecionado.historico.length} alterações</summary>
                <ol>
                  {selecionado.historico
                    .slice()
                    .reverse()
                    .map((h) => (
                      <li key={h.id}>
                        {data(h.em)} · {nomes.get(h.ator) ?? "Usuário autorizado"} · {estados[h.status]} · versão{" "}
                        {h.versao}
                      </li>
                    ))}
                </ol>
              </details>
            )}
            {aviso && <p role="status">{aviso}</p>}
            <footer>
              <button type="button" disabled={salvando} onClick={fechar}>
                Fechar
              </button>
              {podeGravar && (
                <button type="submit" disabled={salvando}>
                  {salvando ? "Salvando…" : "Salvar alterações"}
                </button>
              )}
            </footer>
          </form>
        )}
        {financeiro && selecionado && (
          <div className="agenda-financeiro">
            <header>
              <h2 id="compromisso-titulo">Financeiro · {selecionado.titulo}</h2>
              <button
                type="button"
                onClick={() => {
                  if (
                    !dialogo.current?.querySelector('form[data-alterado="true"]') ||
                    window.confirm("Descartar as alterações financeiras ainda não salvas?")
                  )
                    setFinanceiro(false);
                }}
              >
                Voltar ao compromisso
              </button>
            </header>
            <Suspense fallback={<p role="status">Carregando financeiro…</p>}>
              <Financeiro
                agenda={{
                  empresaId: empresa,
                  id: selecionado.id,
                  titulo: selecionado.titulo,
                  pessoaId: selecionado.pessoaId,
                }}
                abaInicial={operacaoFinanceira}
              />
            </Suspense>
          </div>
        )}
      </dialog>
    </section>
  );
}
