import { ArrowRight, CalendarDays, LayoutGrid, List, MessageCircle, RefreshCw, Search, Users } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { nomeNaAgenda, useEscopoAgenda, VisaoAgenda } from "../../lib/agenda-equipe";
import { api, mensagemErro, type Pedido, SITE } from "../../lib/api";
import { dataCurta, haQuanto, reais, telefone } from "../../lib/formato";
import { useCarregar } from "../../lib/marca";
import { useBuscaPrivada } from "../../lib/useBuscaPrivada";
import { AgendarVisita } from "../AgendarVisita";
import { NovoPedido } from "../NovoPedido";
import { ErroPainel } from "../Resumo";
import {
  agruparClientes,
  ETAPAS,
  filtrarOperacao,
  GRUPOS_FUNIL,
  hojeLocal,
  ORIGENS,
  PERIODOS,
  TIPOS_PEDIDO,
  visitaAtiva,
} from "./operacao";
import { useRaizGestao } from "./rotas";

export default function Atendimento({ modo }: { modo: "funil" | "clientes" | "agenda" }) {
  const raiz = useRaizGestao();
  const local = useLocation();
  const [params, setParams] = useSearchParams();
  const { termo, pesquisar, filtros } = useBuscaPrivada(params, setParams);
  const [visao, setVisao] = useState<"quadro" | "lista">("quadro");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState<string | null>(null);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const agenda = modo === "agenda";
  const visaoAgenda = useEscopoAgenda(agenda);
  const somenteMinhas = agenda && (!visaoAgenda.equipe || params.get("visao") === "minha");
  const r = useCarregar(
    async () => ({
      agenda,
      somenteMinhas,
      pedidos: await api.imobiliaria.admin.pedidos.listar.query({ site: SITE, agenda, somenteMinhas }),
    }),
    [agenda, somenteMinhas],
  );
  const atualizar = async (p: Pedido, status: Pedido["status"]) => {
    if (salvando) return;
    setSalvando(p.id);
    setErro("");
    setAviso("");
    try {
      await api.imobiliaria.admin.pedidos.atualizar.mutate({ site: SITE, id: p.id, status });
      setAviso(`${p.protocolo} atualizado para ${ETAPAS.find((e) => e.chave === status)?.nome}.`);
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setSalvando(null);
    }
  };
  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;
  const dados = r.dados?.agenda === agenda && r.dados?.somenteMinhas === somenteMinhas ? r.dados.pedidos : [];
  const pedidos = filtrarOperacao(dados, filtros);
  const origem = params.get("origem") ?? "";
  const grupo = params.get("grupo") ?? "";
  const alterarFiltro = (chave: string, valor: string) => {
    const proximo = new URLSearchParams(params);
    valor ? proximo.set(chave, valor) : proximo.delete(chave);
    setParams(proximo);
  };
  const clientes = agruparClientes(pedidos);
  const perfil = clientes.find((c) => c.chave === selecionado);
  const hoje = hojeLocal();
  const periodo = params.get("periodo") ?? "proximas";
  const visitas = pedidos
    .filter(visitaAtiva)
    .filter((p) => periodo === "todas" || (periodo === "hoje" ? p.visita!.data === hoje : p.visita!.data >= hoje))
    .sort(
      (a, b) =>
        a.visita!.data.localeCompare(b.visita!.data) ||
        ["manha", "tarde", "noite"].indexOf(a.visita!.periodo) - ["manha", "tarde", "noite"].indexOf(b.visita!.periodo),
    );
  const titulo = { funil: "Funil de atendimento", clientes: "Clientes da imobiliária", agenda: "Agenda de visitas" }[
    modo
  ];
  const subtitulo = {
    funil: "Cada pedido tem uma próxima etapa. Acompanhe do primeiro contato ao fechamento.",
    clientes: "Contatos e histórico dos pedidos recebidos pela imobiliária.",
    agenda:
      "Preferências de visita e horários reservados pela equipe. A confirmação do cliente é acompanhada no atendimento.",
  }[modo];
  return (
    <div className="painel-pagina gestao-pagina">
      <NovoPedido aoSalvar={r.recarregar} />
      <header className="gestao-titulo">
        <div>
          <span className="gestao-sobretitulo">Relacionamento e vendas</span>
          <h1>{titulo}</h1>
          <p>{subtitulo}</p>
        </div>
        <button type="button" className="botao botao-contorno" disabled={r.carregando} onClick={r.recarregar}>
          <RefreshCw size={16} aria-hidden="true" /> Atualizar
        </button>
      </header>
      <div className="gestao-ferramentas">
        {agenda && (
          <VisaoAgenda
            {...visaoAgenda}
            somenteMinhas={somenteMinhas}
            setMinhas={(minhas) => alterarFiltro("visao", minhas ? "minha" : "")}
          />
        )}
        <label className="gestao-busca">
          <Search size={18} aria-hidden="true" />
          <span className="so-leitor">Buscar por nome, telefone, protocolo ou imóvel</span>
          <input
            value={termo}
            onChange={(e) => pesquisar(e.target.value)}
            placeholder="Nome, telefone, protocolo ou imóvel"
          />
        </label>
        <label>
          Origem{" "}
          <select
            value={Object.hasOwn(ORIGENS, origem) ? origem : ""}
            onChange={(e) => alterarFiltro("origem", e.target.value)}
          >
            <option value="">Todos os canais</option>
            {Object.entries(ORIGENS).map(([chave, nome]) => (
              <option key={chave} value={chave}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Recebidos em{" "}
          <select
            value={["7", "30", "90"].includes(params.get("dias") ?? "") ? params.get("dias")! : ""}
            onChange={(e) => alterarFiltro("dias", e.target.value)}
          >
            <option value="">Todo o histórico</option>
            <option value="7">7 dias</option>
            <option value="30">30 dias</option>
            <option value="90">90 dias</option>
          </select>
        </label>
        {modo === "funil" && (
          <fieldset className="pilulas" aria-label="Visualização">
            {(["quadro", "lista"] as const).map((v) => (
              <button
                type="button"
                key={v}
                aria-pressed={v === visao}
                className={v === visao ? "ativo" : ""}
                onClick={() => setVisao(v)}
              >
                {v === "quadro" ? <LayoutGrid size={16} aria-hidden="true" /> : <List size={16} aria-hidden="true" />}
                {v === "quadro" ? "Quadro" : "Lista"}
              </button>
            ))}
          </fieldset>
        )}
        {modo === "agenda" && (
          <label>
            Período{" "}
            <select
              value={periodo}
              onChange={(e) => {
                const prox = new URLSearchParams(params);
                prox.set("periodo", e.target.value);
                setParams(prox);
              }}
            >
              <option value="proximas">Hoje e próximas</option>
              <option value="hoje">Hoje</option>
              <option value="todas">Todas as datas</option>
            </select>
          </label>
        )}
      </div>
      {Object.hasOwn(GRUPOS_FUNIL, grupo) && (
        <p className="gestao-contexto">
          Aberto a partir do funil de Site e portais: {GRUPOS_FUNIL[grupo as keyof typeof GRUPOS_FUNIL]}.{" "}
          <button type="button" className="gestao-limpar" onClick={() => alterarFiltro("grupo", "")}>
            Remover esse filtro
          </button>
        </p>
      )}
      <p role="status" className="gestao-feedback">
        {aviso}
      </p>
      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}
      {r.carregando && <p role="status">Carregando pedidos…</p>}
      {!r.carregando &&
        modo === "funil" &&
        (pedidos.length ? (
          <>
            <div className="gestao-indicadores">
              <span>
                <strong>{pedidos.length}</strong> pedidos
              </span>
              <span>
                <strong>{pedidos.filter((p) => p.status !== "ganho" && p.status !== "perdido").length}</strong> em
                andamento
              </span>
              <span>
                <strong>{pedidos.filter((p) => p.status === "ganho").length}</strong> fechados
              </span>
            </div>
            <div className={visao === "quadro" ? "gestao-kanban" : "gestao-lista-etapas"}>
              {ETAPAS.map((etapa) => {
                const itens = pedidos.filter((p) => p.status === etapa.chave);
                return (
                  <section key={etapa.chave} className={`gestao-coluna etapa-${etapa.chave}`} aria-label={etapa.nome}>
                    <header>
                      <h2>{etapa.nome}</h2>
                      <span>{itens.length}</span>
                    </header>
                    <p className="gestao-dica">{etapa.dica}</p>
                    {itens.map((p) => (
                      <article className="gestao-lead" key={p.id}>
                        <div className="gestao-lead-topo">
                          <span className="gestao-tag">{TIPOS_PEDIDO[p.tipo]}</span>
                          <small>{haQuanto(p.criadoEm)}</small>
                        </div>
                        <h3>
                          <Link to={`${raiz}/pedidos?id=${p.id}`} state={{ voltar: local.pathname + local.search }}>
                            {p.nome}
                          </Link>
                        </h3>
                        <p>{p.imovelCodigo || "Sem imóvel vinculado"}</p>
                        {p.proposta && <strong>{reais(p.proposta.valor)}</strong>}
                        <small>
                          {p.protocolo} · {p.origem}
                        </small>
                        <label>
                          Etapa
                          <select
                            disabled={salvando !== null || r.carregando}
                            value={p.status}
                            onChange={(e) => atualizar(p, e.target.value as Pedido["status"])}
                          >
                            {ETAPAS.map((e) => (
                              <option key={e.chave} value={e.chave}>
                                {e.nome}
                              </option>
                            ))}
                          </select>
                        </label>
                        <Link
                          className="gestao-link"
                          to={`${raiz}/pedidos?id=${p.id}`}
                          state={{ voltar: local.pathname + local.search }}
                        >
                          Abrir pedido <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </article>
                    ))}
                    {!itens.length && <p className="gestao-coluna-vazia">Nenhum pedido nesta etapa.</p>}
                  </section>
                );
              })}
            </div>
          </>
        ) : (
          <Vazio
            icone="clientes"
            texto={
              termo
                ? "Nenhum pedido corresponde à busca."
                : "Os pedidos do site aparecerão aqui, prontos para o primeiro atendimento."
            }
          />
        ))}
      {!r.carregando && modo === "clientes" && (
        <>
          <p className="nota">
            {clientes.length} contatos encontrados. Base de contatos da imobiliária integrada à base corporativa e ao atendimento via WhatsApp.
          </p>
          {clientes.length ? (
            <div className="gestao-clientes">
              <section className="gestao-clientes-lista" aria-label="Contatos">
                {clientes.map((c) => (
                  <button
                    type="button"
                    key={c.chave}
                    className={`gestao-cliente ${selecionado === c.chave ? "selecionado" : ""}`}
                    onClick={() => setSelecionado(c.chave)}
                    aria-pressed={selecionado === c.chave}
                  >
                    <span className="gestao-avatar" aria-hidden="true">
                      {c.nome.slice(0, 2).toUpperCase()}
                    </span>
                    <span>
                      <strong>{c.nome}</strong>
                      <small>{telefone(c.telefone)}</small>
                    </span>
                    <span className="gestao-tag">{c.pedidos.length} pedidos</span>
                  </button>
                ))}
              </section>
              <section className="painel-bloco gestao-perfil" aria-label="Histórico do contato" aria-live="polite">
                {perfil ? (
                  <>
                    <span className="gestao-sobretitulo">Histórico de relacionamento</span>
                    <h2>{perfil.nome}</h2>
                    <p>
                      <a href={`tel:${perfil.telefone}`}>{telefone(perfil.telefone)}</a>
                    </p>
                    {perfil.email && (
                      <p>
                        <a href={`mailto:${perfil.email}`}>{perfil.email}</a>
                      </p>
                    )}
                    <div style={{ display: "flex", gap: "8px", marginTop: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
                      <a
                        href={`https://wa.me/55${perfil.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá ${perfil.nome}! Sou da Casa Nova Imóveis. Como posso ajudar com sua procura de imóvel em Tangará da Serra hoje?`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="botao"
                        style={{
                          background: "#25d366",
                          color: "#ffffff",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          fontSize: "13px",
                          fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        <MessageCircle size={15} /> Conversar no WhatsApp
                      </a>
                      <Link
                        to={`${raiz}/agenda`}
                        className="botao botao-contorno"
                        style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 600 }}
                      >
                        <CalendarDays size={15} /> Agendar Visita
                      </Link>
                    </div>
                    <h3>Pedidos ({perfil.pedidos.length})</h3>
                    <ul className="lista-painel">
                      {perfil.pedidos.map((p) => (
                        <li key={p.id}>
                          <Link to={`${raiz}/pedidos?id=${p.id}`} state={{ voltar: local.pathname + local.search }}>
                            {TIPOS_PEDIDO[p.tipo]} · {p.protocolo}
                          </Link>
                          <small>
                            {ETAPAS.find((e) => e.chave === p.status)?.nome} · {dataCurta(p.criadoEm)}
                          </small>
                          {p.imovelCodigo && <small>Imóvel {p.imovelCodigo}</small>}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>Selecione um contato para consultar seus pedidos.</p>
                )}
              </section>
            </div>
          ) : (
            <Vazio
              icone="clientes"
              texto="Nenhum contato encontrado. Os clientes aparecem a partir dos pedidos recebidos."
            />
          )}
        </>
      )}
      {!r.carregando &&
        modo === "agenda" &&
        (visitas.length ? (
          <div className="gestao-agenda">
            {visitas.map((p) => (
              <article className="gestao-visita" key={p.id}>
                <div className="gestao-data">
                  <CalendarDays aria-hidden="true" />
                  <strong>{dataCurta(`${p.visita!.data}T12:00:00`)}</strong>
                  <span>{PERIODOS[p.visita!.periodo]}</span>
                </div>
                <div>
                  <span className="gestao-tag">
                    {p.visita?.agendamento
                      ? "Horário reservado pela equipe"
                      : "Preferência do cliente; sem horário reservado"}
                  </span>
                  <h2>{p.nome}</h2>
                  {!somenteMinhas && (
                    <p>
                      Responsável:{" "}
                      {nomeNaAgenda(visaoAgenda.responsaveis, p.visita?.agendamento?.responsavelId ?? p.responsavelId)}
                    </p>
                  )}
                  <p>
                    {p.imovelCodigo || "Imóvel a definir"} · {p.protocolo}
                  </p>
                  <Link to={`${raiz}/pedidos?id=${p.id}`} state={{ voltar: local.pathname + local.search }}>
                    Ver pedido e contato
                  </Link>
                </div>
                <AgendarVisita pedido={p} aoMudar={r.recarregar} />
              </article>
            ))}
          </div>
        ) : (
          <Vazio
            icone="agenda"
            texto="Nenhuma visita neste período. Solicitações de visita aparecerão aqui com a data escolhida pelo cliente."
          />
        ))}
    </div>
  );
}
function Vazio({ icone, texto }: { icone: "clientes" | "agenda"; texto: string }) {
  const raiz = useRaizGestao();
  return (
    <div className="gestao-vazio">
      {icone === "agenda" ? <CalendarDays size={34} aria-hidden="true" /> : <Users size={34} aria-hidden="true" />}
      <h2>Nada por aqui ainda</h2>
      <p>{texto}</p>
      <Link className="botao botao-contorno" to={`${raiz}/pedidos`}>
        Consultar todos os pedidos
      </Link>
    </div>
  );
}
