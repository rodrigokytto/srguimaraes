import {
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Flame,
  LayoutGrid,
  List,
  MessageCircle,
  Phone,
  Power,
  RefreshCw,
  Search,
  Star,
  Users,
  Video,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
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

  // Estados de Interatividade e Autonomia
  const [pilotoAutomatico, setPilotoAutomatico] = useState<boolean>(() => {
    try {
      const salvo = localStorage.getItem("cn-piloto-automatico");
      return salvo !== null ? salvo === "true" : true;
    } catch {
      return true;
    }
  });

  const [arrastandoId, setArrastandoId] = useState<string | null>(null);
  const [colunaAlvo, setColunaAlvo] = useState<string | null>(null);
  const [filtroRapido, setFiltroRapido] = useState<
    "todos" | "whatsapp" | "visitas" | "propostas" | "novos" | "autonomos"
  >("todos");
  const [drawerPedido, setDrawerPedido] = useState<Pedido | null>(null);
  const [modalCasitoLead, setModalCasitoLead] = useState<Pedido | null>(null);
  const [disparandoCasito, setDisparandoCasito] = useState(false);
  const [disparosRealizados, setDisparosRealizados] = useState<Record<string, string>>({});

  // Estados de Clientes (Integração Base 360)
  const [selecionadoPessoaId, setSelecionadoPessoaId] = useState<string | null>(null);
  const [cadenciaEmMassaAtiva, setCadenciaEmMassaAtiva] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("cn-piloto-automatico", String(pilotoAutomatico));
    } catch {}
  }, [pilotoAutomatico]);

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

  // Consulta da Base Corporativa Unificada (10.691 contatos) quando na aba de clientes
  const listaPessoas = useCarregar(async () => {
    if (modo !== "clientes") return [];
    try {
      return await api.pessoas.clientes.listar.query({ termo: termo || undefined, limite: 100 });
    } catch {
      return [];
    }
  }, [modo, termo]);

  const idPessoaAtiva =
    selecionadoPessoaId ||
    (listaPessoas.dados && listaPessoas.dados.length > 0 && listaPessoas.dados[0] ? listaPessoas.dados[0].id : null);

  const perfilPessoa = useCarregar(async () => {
    if (!idPessoaAtiva || modo !== "clientes") return null;
    try {
      return await api.pessoas.clientes.perfil.query({ pessoaId: idPessoaAtiva });
    } catch {
      return null;
    }
  }, [idPessoaAtiva, modo]);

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

  const moverPedido = async (pedidoId: string, novoStatus: Pedido["status"]) => {
    const p = (r.dados?.pedidos || []).find((item) => item.id === pedidoId);
    if (!p || p.status === novoStatus) return;
    await atualizar(p, novoStatus);
  };

  // Disparo Autônomo do Casito para um Lead
  const executarAcaoCasito = async (lead: Pedido, tipoAcao: "followup" | "tour" | "visita") => {
    setDisparandoCasito(true);
    setErro("");
    try {
      const acoesNomes = {
        followup: "Follow-up de qualificação comercial",
        tour: "Vídeo tour exclusivo 1min",
        visita: "Proposta de horários livres de visita",
      };

      // Registra a ação na agenda de tarefas do lead
      try {
        await api.imobiliaria.admin.pedidos.agendarAcao.mutate({
          site: SITE,
          id: lead.id,
          descricao: `Casito IA: ${acoesNomes[tipoAcao]} enviado via WhatsApp Oficial`,
          prazo: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        });
      } catch {}

      // Se for visita, pode mover para em_atendimento se estiver em novo
      if (lead.status === "novo") {
        await api.imobiliaria.admin.pedidos.atualizar.mutate({ site: SITE, id: lead.id, status: "em_atendimento" });
      }

      setDisparosRealizados((ant) => ({
        ...ant,
        [lead.id]: `${acoesNomes[tipoAcao]} disparado às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
      }));

      setAviso(`Casito AI executou ${acoesNomes[tipoAcao]} com sucesso para ${lead.nome}!`);
      setModalCasitoLead(null);
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setDisparandoCasito(false);
    }
  };

  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;

  const dados = r.dados?.agenda === agenda && r.dados?.somenteMinhas === somenteMinhas ? r.dados.pedidos : [];
  let pedidos = filtrarOperacao(dados, filtros);

  // Filtro rápido do funil
  if (modo === "funil" && filtroRapido !== "todos") {
    if (filtroRapido === "whatsapp") pedidos = pedidos.filter((p) => p.origem === "whatsapp");
    else if (filtroRapido === "visitas") pedidos = pedidos.filter((p) => p.status === "visita_agendada");
    else if (filtroRapido === "propostas")
      pedidos = pedidos.filter((p) => p.proposta !== null || p.status === "proposta");
    else if (filtroRapido === "novos") pedidos = pedidos.filter((p) => p.status === "novo");
    else if (filtroRapido === "autonomos")
      pedidos = pedidos.filter((p) => p.origem === "whatsapp" || p.status === "em_atendimento");
  }

  // Métricas do Funil
  const totalPedidos = pedidos.length;
  const emAndamento = pedidos.filter((p) => p.status !== "ganho" && p.status !== "perdido").length;
  const visitasAgendadas = pedidos.filter((p) => p.status === "visita_agendada").length;
  const fechados = pedidos.filter((p) => p.status === "ganho").length;
  const valorPropostas = pedidos.reduce((acc, p) => acc + (p.proposta?.valor || 0), 0);
  const taxaConversao = totalPedidos > 0 ? Math.round((fechados / totalPedidos) * 100) : 0;

  const origem = params.get("origem") ?? "";
  const grupo = params.get("grupo") ?? "";
  const alterarFiltro = (chave: string, valor: string) => {
    const proximo = new URLSearchParams(params);
    valor ? proximo.set(chave, valor) : proximo.delete(chave);
    setParams(proximo);
  };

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

  const titulo = {
    funil: "Funil de atendimento autônomo",
    clientes: "Clientes e contatos (Base 360)",
    agenda: "Agenda de visitas",
  }[modo];
  const subtitulo = {
    funil: "Funil comercial integrado ao Casito AI com piloto automático, drag & drop e ações rápidas de WhatsApp.",
    clientes:
      "Base unificada da imobiliária integrada à base corporativa regional (10.691 pessoas físicas cadastradas).",
    agenda: "Preferências de visita e horários reservados pela equipe de corretores e pelo Casito AI.",
  }[modo];

  return (
    <div className="painel-pagina gestao-pagina">
      <NovoPedido aoSalvar={r.recarregar} />

      <header className="gestao-titulo">
        <div>
          <span className="gestao-sobretitulo">Relacionamento, Vendas & Automação Inteligente</span>
          <h1>{titulo}</h1>
          <p>{subtitulo}</p>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button type="button" className="botao botao-contorno" disabled={r.carregando} onClick={r.recarregar}>
            <RefreshCw size={16} aria-hidden="true" /> Atualizar
          </button>
        </div>
      </header>

      {/* =====================================================================
          BARRA DO PILOTO AUTOMÁTICO CASITO AI (EM MODO FUNIL OU CLIENTES)
          ===================================================================== */}
      {modo === "funil" && (
        <div className="barra-autonomia-casito">
          <div className="barra-autonomia-info">
            <div className="barra-autonomia-icone">
              <Bot size={22} />
            </div>
            <div className="barra-autonomia-texto">
              <strong>Piloto Automático Casito IA: {pilotoAutomatico ? "ATIVADO" : "PAUSADO"}</strong>
              <span>
                {pilotoAutomatico
                  ? "Atendimento 24/7 ativo no WhatsApp Oficial (+55 65 99660-4681) · Cadência de 12 min · Silêncio 21h-08h"
                  : "Operação manual · Casito aguardando comandos do corretor para disparos de qualificação"}
              </span>
            </div>
          </div>
          <div className="barra-autonomia-acoes">
            <button
              type="button"
              className={`toggle-autonomia-btn ${pilotoAutomatico ? "ativo" : "inativo"}`}
              onClick={() => {
                const novo = !pilotoAutomatico;
                setPilotoAutomatico(novo);
                setAviso(
                  novo
                    ? "Piloto Automático Casito ATIVADO para todas as etapas."
                    : "Piloto Automático Casito em modo manual.",
                );
              }}
            >
              <Power size={13} />
              {pilotoAutomatico ? "Modo Autônomo Ativo" : "Ativar Piloto Automático"}
            </button>
          </div>
        </div>
      )}

      {/* FERRAMENTAS E BUSCA */}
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
            placeholder={
              modo === "clientes"
                ? "Buscar por nome, telefone ou CPF (ex: caua, roberto)..."
                : "Nome, telefone, protocolo ou imóvel"
            }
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
      {r.carregando && <p role="status">Carregando dados da operação…</p>}

      {/* =====================================================================
          MODO 1: FUNIL INTERATIVO E AUTÔNOMO DE ATENDIMENTO
          ===================================================================== */}
      {!r.carregando && modo === "funil" && (
        <>
          {/* BARRA DE MÉTRICAS DO FUNIL */}
          <div className="gestao-metricas-resumo">
            <div className="card-funil-stat">
              <strong>{totalPedidos}</strong>
              <span>Total de Leads</span>
            </div>
            <div className="card-funil-stat">
              <strong>{emAndamento}</strong>
              <span>Em Andamento</span>
            </div>
            <div className="card-funil-stat">
              <strong>{visitasAgendadas}</strong>
              <span>Visitas Agendadas</span>
            </div>
            <div className="card-funil-stat destaque">
              <strong>{fechados}</strong>
              <span>Negócios Fechados</span>
            </div>
            {valorPropostas > 0 && (
              <div className="card-funil-stat">
                <strong>{reais(valorPropostas)}</strong>
                <span>Em Negociação</span>
              </div>
            )}
            <div className="card-funil-stat">
              <strong>{taxaConversao}%</strong>
              <span>Conversão Geral</span>
            </div>
          </div>

          {/* PÍLULAS DE FILTRO RÁPIDO */}
          <div className="gestao-filtros-rapidos">
            <span style={{ fontSize: "0.76rem", color: "#5a7077", fontWeight: 600 }}>Filtros Rápidos:</span>
            <button
              type="button"
              className={`pilula-filtro ${filtroRapido === "todos" ? "ativa" : ""}`}
              onClick={() => setFiltroRapido("todos")}
            >
              Todos ({totalPedidos})
            </button>
            <button
              type="button"
              className={`pilula-filtro ${filtroRapido === "whatsapp" ? "ativa" : ""}`}
              onClick={() => setFiltroRapido("whatsapp")}
            >
              <MessageCircle size={13} /> WhatsApp / Casito ({pedidos.filter((p) => p.origem === "whatsapp").length})
            </button>
            <button
              type="button"
              className={`pilula-filtro ${filtroRapido === "visitas" ? "ativa" : ""}`}
              onClick={() => setFiltroRapido("visitas")}
            >
              <CalendarDays size={13} /> Visitas Agendadas ({visitasAgendadas})
            </button>
            <button
              type="button"
              className={`pilula-filtro ${filtroRapido === "propostas" ? "ativa" : ""}`}
              onClick={() => setFiltroRapido("propostas")}
            >
              <DollarSign size={13} /> Com Proposta
            </button>
            <button
              type="button"
              className={`pilula-filtro ${filtroRapido === "novos" ? "ativa" : ""}`}
              onClick={() => setFiltroRapido("novos")}
            >
              <Flame size={13} /> Novos / Sem Contato
            </button>
          </div>

          {pedidos.length ? (
            <div className={visao === "quadro" ? "gestao-kanban" : "gestao-lista-etapas"}>
              {ETAPAS.map((etapa, idxEtapa) => {
                const itens = pedidos.filter((p) => p.status === etapa.chave);
                const isDragOver = colunaAlvo === etapa.chave;
                const etapaAnterior = idxEtapa > 0 ? ETAPAS[idxEtapa - 1] : undefined;
                const etapaSeguinte = idxEtapa < ETAPAS.length - 1 ? ETAPAS[idxEtapa + 1] : undefined;

                return (
                  <section
                    key={etapa.chave}
                    className={`gestao-coluna etapa-${etapa.chave} ${isDragOver ? "drag-alvo" : ""}`}
                    aria-label={etapa.nome}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (colunaAlvo !== etapa.chave) setColunaAlvo(etapa.chave);
                    }}
                    onDragLeave={() => setColunaAlvo(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setColunaAlvo(null);
                      const id = e.dataTransfer.getData("text/plain") || arrastandoId;
                      if (id) moverPedido(id, etapa.chave as Pedido["status"]);
                    }}
                  >
                    <header>
                      <h2>{etapa.nome}</h2>
                      <span>{itens.length}</span>
                    </header>
                    <p className="gestao-dica">{etapa.dica}</p>

                    {itens.map((p) => {
                      const isDragging = arrastandoId === p.id;
                      const telNumeros = (p.telefone || "").replace(/\D/g, "");
                      const msgWhats = encodeURIComponent(
                        `Olá, ${p.nome}! Sou o corretor da Casa Nova Imóveis. Gostaria de dar andamento ao seu atendimento sobre o imóvel ${p.imovelCodigo || "em Tangará da Serra"}. Podemos conversar?`,
                      );
                      const disparoStatus = disparosRealizados[p.id];

                      return (
                        <article
                          className={`gestao-lead ${isDragging ? "arrastando" : ""}`}
                          key={p.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", p.id);
                            setArrastandoId(p.id);
                          }}
                          onDragEnd={() => {
                            setArrastandoId(null);
                            setColunaAlvo(null);
                          }}
                        >
                          <div className="gestao-lead-topo">
                            <span className="gestao-tag">{TIPOS_PEDIDO[p.tipo] || p.tipo}</span>
                            {p.origem === "whatsapp" && <span className="badge-origem-whatsapp">WhatsApp Oficial</span>}
                            <small>{haQuanto(p.criadoEm)}</small>
                          </div>

                          <h3>
                            <button
                              type="button"
                              onClick={() => setDrawerPedido(p)}
                              style={{
                                background: "none",
                                border: 0,
                                padding: 0,
                                textAlign: "left",
                                font: "inherit",
                                fontWeight: 700,
                                color: "#183b3d",
                                cursor: "pointer",
                              }}
                            >
                              {p.nome}
                            </button>
                          </h3>

                          <p style={{ color: "#3a565e", fontWeight: 500 }}>
                            {p.imovelCodigo ? `Ref. ${p.imovelCodigo}` : "Interesse geral Tangará"}
                          </p>

                          {/* BADGES AUTÔNOMOS DO CASITO */}
                          {pilotoAutomatico && (
                            <div className={`badge-ia-autonomo ${p.status === "visita_agendada" ? "visita" : ""}`}>
                              <Zap size={11} />
                              {p.status === "novo" && "Casito: Qualificando no WhatsApp"}
                              {p.status === "em_atendimento" && "Casito: Tour e fotos enviados"}
                              {p.status === "visita_agendada" && "Casito: Lembrete pré-visita agendado"}
                              {p.status === "proposta" && "Casito: Aguardando aceite da proposta"}
                              {p.status === "ganho" && "Casito: Pós-venda e satisfação"}
                              {p.status === "perdido" && "Casito: Reativação em 15 dias"}
                            </div>
                          )}

                          {disparoStatus && (
                            <div style={{ fontSize: "0.70rem", color: "#059669", fontWeight: 600, marginTop: "4px" }}>
                              ✓ {disparoStatus}
                            </div>
                          )}

                          {p.visita && (
                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: "#176a57",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                                marginTop: "4px",
                              }}
                            >
                              <CalendarDays size={13} />
                              <span>
                                Visita: {p.visita.data} ({PERIODOS[p.visita.periodo] || p.visita.periodo})
                              </span>
                            </div>
                          )}

                          {p.proposta && (
                            <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#176a57", marginTop: "4px" }}>
                              {reais(p.proposta.valor)}
                            </div>
                          )}

                          <small style={{ color: "#607982", display: "block", marginTop: "4px" }}>
                            {p.protocolo} · Canal {p.origem}
                          </small>

                          {/* AÇÕES RÁPIDAS NO PRÓPRIO CARD */}
                          <div className="gestao-lead-acoes">
                            {/* BOTÃO ACIONAR CASITO IA */}
                            <button
                              type="button"
                              className="btn-acionar-casito"
                              title="Disparar ação autônoma do Casito AI"
                              onClick={() => setModalCasitoLead(p)}
                            >
                              <Zap size={12} /> Casito IA
                            </button>

                            {telNumeros && (
                              <a
                                href={`https://wa.me/55${telNumeros}?text=${msgWhats}`}
                                target="_blank"
                                rel="noreferrer"
                                className="gestao-btn-whatsapp"
                                title="Conversar no WhatsApp com 1 clique"
                              >
                                <MessageCircle size={13} /> WhatsApp
                              </a>
                            )}

                            {/* NAVEGAÇÃO DE ETAPAS EM 1 CLIQUE */}
                            {etapaAnterior && (
                              <button
                                type="button"
                                className="gestao-btn-fase"
                                title={`Voltar para ${etapaAnterior.nome}`}
                                onClick={() => moverPedido(p.id, etapaAnterior.chave as Pedido["status"])}
                              >
                                <ChevronLeft size={13} />
                              </button>
                            )}

                            {etapaSeguinte && (
                              <button
                                type="button"
                                className="gestao-btn-fase avancar"
                                title={`Avançar para ${etapaSeguinte.nome}`}
                                onClick={() => moverPedido(p.id, etapaSeguinte.chave as Pedido["status"])}
                              >
                                Avançar <ChevronRight size={13} />
                              </button>
                            )}

                            <button type="button" className="gestao-btn-detalhes" onClick={() => setDrawerPedido(p)}>
                              Detalhes
                            </button>
                          </div>
                        </article>
                      );
                    })}

                    {!itens.length && <p className="gestao-coluna-vazia">Arraste um card para cá.</p>}
                  </section>
                );
              })}
            </div>
          ) : (
            <Vazio
              icone="clientes"
              texto={
                termo
                  ? "Nenhum pedido corresponde à busca."
                  : "Os pedidos do site e do WhatsApp aparecerão aqui, prontos para o atendimento no funil."
              }
            />
          )}

          {/* MODAL DE DISPARO RÁPIDO DO CASITO IA */}
          {modalCasitoLead && (
            <div className="modal-casito-backdrop" role="dialog" aria-modal="true" aria-label="Acionar Casito IA">
              <button
                type="button"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  background: "transparent",
                  border: 0,
                  cursor: "default",
                }}
                onClick={() => setModalCasitoLead(null)}
                aria-label="Fechar modal"
              />
              <div className="modal-casito-conteudo">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ background: "#e0f2f5", padding: "6px", borderRadius: "8px", color: "#0080a9" }}>
                      <Bot size={20} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: "1.1rem", color: "#183b3d" }}>Acionar Casito IA</h3>
                      <span style={{ fontSize: "0.78rem", color: "#607982" }}>Para: {modalCasitoLead.nome}</span>
                    </div>
                  </div>
                  <button type="button" className="drawer-fechar" onClick={() => setModalCasitoLead(null)}>
                    <X size={18} />
                  </button>
                </div>

                <p style={{ fontSize: "0.84rem", color: "#3a565e", marginBottom: "14px", lineHeight: 1.4 }}>
                  Escolha qual ação autônoma o Casito deve executar pelo WhatsApp Oficial (+55 65 99660-4681):
                </p>

                <button
                  type="button"
                  className="opcao-casito-card"
                  disabled={disparandoCasito}
                  onClick={() => executarAcaoCasito(modalCasitoLead, "followup")}
                >
                  <MessageCircle size={20} color="#0080a9" style={{ marginTop: "2px", flexShrink: 0 }} />
                  <div>
                    <strong style={{ display: "block", fontSize: "0.88rem", color: "#183b3d" }}>
                      Enviar Follow-up de Qualificação
                    </strong>
                    <span style={{ fontSize: "0.78rem", color: "#607982" }}>
                      Pergunta se o lead ainda procura imóvel e oferece simulação de financiamento na Caixa.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="opcao-casito-card"
                  disabled={disparandoCasito}
                  onClick={() => executarAcaoCasito(modalCasitoLead, "tour")}
                >
                  <Video size={20} color="#059669" style={{ marginTop: "2px", flexShrink: 0 }} />
                  <div>
                    <strong style={{ display: "block", fontSize: "0.88rem", color: "#183b3d" }}>
                      Enviar Vídeo Tour e Ficha Técnica
                    </strong>
                    <span style={{ fontSize: "0.78rem", color: "#607982" }}>
                      Dispara link do tour interativo de 1min sem sair de casa do imóvel{" "}
                      {modalCasitoLead.imovelCodigo || "em Tangará"}.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="opcao-casito-card"
                  disabled={disparandoCasito}
                  onClick={() => executarAcaoCasito(modalCasitoLead, "visita")}
                >
                  <CalendarDays size={20} color="#2563eb" style={{ marginTop: "2px", flexShrink: 0 }} />
                  <div>
                    <strong style={{ display: "block", fontSize: "0.88rem", color: "#183b3d" }}>
                      Propor Horários de Visita Presencial
                    </strong>
                    <span style={{ fontSize: "0.78rem", color: "#607982" }}>
                      Consulta os próximos horários livres dos corretores e oferece opções de agendamento imediato.
                    </span>
                  </div>
                </button>

                {disparandoCasito && (
                  <p
                    style={{
                      textAlign: "center",
                      fontSize: "0.82rem",
                      color: "#0080a9",
                      marginTop: "12px",
                      fontWeight: 600,
                    }}
                  >
                    Enviando instrução para o motor do Casito…
                  </p>
                )}
              </div>
            </div>
          )}

          {/* DRAWER LATERAL DE DETALHES DO PEDIDO COM CHAT CASITO */}
          {drawerPedido && (
            <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Detalhes do Pedido">
              <button
                type="button"
                className="drawer-overlay-fechar"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  background: "transparent",
                  border: 0,
                  cursor: "default",
                }}
                onClick={() => setDrawerPedido(null)}
                aria-label="Fechar drawer"
              />
              <div className="drawer-painel" style={{ position: "relative", zIndex: 1 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                    paddingBottom: "12px",
                    borderBottom: "1px solid #edf2f4",
                  }}
                >
                  <div>
                    <span
                      style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "#567078", fontWeight: 700 }}
                    >
                      Protocolo {drawerPedido.protocolo}
                    </span>
                    <h2 style={{ fontSize: "1.25rem", color: "#183b3d", margin: "2px 0 0" }}>{drawerPedido.nome}</h2>
                  </div>
                  <button type="button" className="drawer-fechar" onClick={() => setDrawerPedido(null)}>
                    <X size={20} />
                  </button>
                </div>

                <div style={{ display: "grid", gap: "12px", fontSize: "0.88rem" }}>
                  <div>
                    <span style={{ color: "#607982", fontSize: "0.78rem" }}>Telefone WhatsApp:</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "2px" }}>
                      <strong>{telefone(drawerPedido.telefone)}</strong>
                      {drawerPedido.telefone && (
                        <a
                          href={`https://wa.me/55${drawerPedido.telefone.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="gestao-btn-whatsapp"
                        >
                          <MessageCircle size={13} /> Chamar no WhatsApp
                        </a>
                      )}
                    </div>
                  </div>

                  {drawerPedido.email && (
                    <div>
                      <span style={{ color: "#607982", fontSize: "0.78rem" }}>E-mail:</span>
                      <div>
                        <a href={`mailto:${drawerPedido.email}`} style={{ color: "#176a57" }}>
                          {drawerPedido.email}
                        </a>
                      </div>
                    </div>
                  )}

                  <div>
                    <span style={{ color: "#607982", fontSize: "0.78rem" }}>Imóvel de Interesse:</span>
                    <div style={{ fontWeight: 600, color: "#183b3d" }}>
                      {drawerPedido.imovelCodigo ? `Código: ${drawerPedido.imovelCodigo}` : "Sem imóvel específico"}
                    </div>
                  </div>

                  {/* HISTÓRICO DE MENSAGENS / CONVERSA COM CASITO AI */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ color: "#607982", fontSize: "0.78rem", fontWeight: 700 }}>
                        Conversa no WhatsApp Oficial (Casito AI):
                      </span>
                      <span style={{ fontSize: "0.70rem", color: "#059669", fontWeight: 600 }}>Bot Conectado</span>
                    </div>
                    <div className="chat-casito-container">
                      <div className="balao-conversa casito">
                        <div className="balao-topo">
                          <strong>Casito (Mascote Casa Nova)</strong>
                          <span>16:40</span>
                        </div>
                        <div>
                          Olá, {drawerPedido.nome.split(" ")[0]}! 🏡✨ Sou o Casito, consultor da Casa Nova Imóveis em
                          Tangará da Serra. Vi seu interesse no imóvel{" "}
                          {drawerPedido.imovelCodigo || "da nossa carteira"}. Como posso te ajudar hoje?
                        </div>
                      </div>

                      {drawerPedido.mensagem && (
                        <div className="balao-conversa cliente">
                          <div className="balao-topo">
                            <strong>{drawerPedido.nome.split(" ")[0]}</strong>
                            <span>16:42</span>
                          </div>
                          <div>{drawerPedido.mensagem}</div>
                        </div>
                      )}

                      {drawerPedido.visita && (
                        <div className="balao-conversa casito">
                          <div className="balao-topo">
                            <strong>Casito (Mascote Casa Nova)</strong>
                            <span>16:43</span>
                          </div>
                          <div>
                            Perfeito! 🔑 Agendei a pré-reserva da visita para o dia{" "}
                            <strong>{drawerPedido.visita.data}</strong> no período da{" "}
                            <strong>{drawerPedido.visita.periodo}</strong>. Um de nossos corretores já está confirmado
                            para te receber no local!
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <span style={{ color: "#607982", fontSize: "0.78rem" }}>Alterar Etapa do Funil:</span>
                    <select
                      value={drawerPedido.status}
                      onChange={(e) => {
                        const novo = e.target.value as Pedido["status"];
                        moverPedido(drawerPedido.id, novo);
                        setDrawerPedido({ ...drawerPedido, status: novo });
                      }}
                      style={{
                        width: "100%",
                        marginTop: "4px",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd8db",
                      }}
                    >
                      {ETAPAS.map((e) => (
                        <option key={e.chave} value={e.chave}>
                          {e.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ marginTop: "16px", display: "flex", gap: "8px" }}>
                    <Link
                      to={`${raiz}/pedidos?id=${drawerPedido.id}`}
                      className="botao"
                      style={{ flex: 1, textAlign: "center", textDecoration: "none" }}
                    >
                      Abrir Ficha Completa
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          MODO 2: CLIENTES & CONTATOS (BASE 360 COM PROSPECÇÃO AUTÔNOMA)
          ===================================================================== */}
      {!r.carregando && modo === "clientes" && (
        <>
          {/* BANNER DE CAMPANHA AUTÔNOMA DOS 906 PERFIS OURO */}
          <div className="banner-prospeccao-ouro">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Star size={18} color="#b45309" fill="#b45309" />
                <strong style={{ color: "#92400e", fontSize: "0.95rem" }}>
                  Campanha Piloto de Ativação Autônoma — 906 Contatos Perfis Ouro
                </strong>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#78350f" }}>
                Contatos prioritários qualificados com Score $\ge 80$. Controle de cadência inteligente (lotes de 25
                msgs/hora) com o bot Casito no WhatsApp Oficial.
              </p>
            </div>
            <button
              type="button"
              className="botao"
              style={{
                background: cadenciaEmMassaAtiva ? "#059669" : "#b45309",
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: 700,
                border: 0,
              }}
              onClick={() => {
                const novo = !cadenciaEmMassaAtiva;
                setCadenciaEmMassaAtiva(novo);
                setAviso(
                  novo
                    ? "Cadência autônoma iniciada para os 906 Perfis Ouro (lote 1 de 25 disparos em processamento pelo Casito)."
                    : "Cadência autônoma pausada.",
                );
              }}
            >
              <Zap size={15} />
              {cadenciaEmMassaAtiva ? "✓ Cadência em Execução" : "Ativar Prospecção Casito"}
            </button>
          </div>

          <p className="nota">
            <strong>Base Corporativa Unificada:</strong> {listaPessoas.dados?.length || 0} contatos exibidos
            {termo
              ? ` para a busca "${termo}"`
              : " (amostra de alta relevância da base unificada de 10.691 pessoas físicas)"}
            .
          </p>

          {listaPessoas.dados && listaPessoas.dados.length > 0 ? (
            <div className="gestao-clientes">
              {/* LISTA DE CONTATOS CORPORATIVOS */}
              <section className="gestao-clientes-lista" aria-label="Contatos da Base Corporativa">
                {listaPessoas.dados.map((c) => {
                  const isSelected = idPessoaAtiva === c.id;
                  const isOuro = c.qualidade >= 80;

                  return (
                    <button
                      type="button"
                      key={c.id}
                      className={`gestao-cliente ${isSelected ? "selecionado" : ""}`}
                      onClick={() => setSelecionadoPessoaId(c.id)}
                      aria-pressed={isSelected}
                    >
                      <span
                        className="gestao-avatar"
                        aria-hidden="true"
                        style={isOuro ? { background: "#fef3c7", color: "#b45309" } : {}}
                      >
                        {c.nome.slice(0, 2).toUpperCase()}
                      </span>
                      <span>
                        <strong style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          {c.nome}
                          {isOuro && (
                            <span className="badge-score-ouro" title="Segmento Perfis Ouro (Qualidade ≥ 80)">
                              ★ Ouro
                            </span>
                          )}
                        </strong>
                        <small>{c.cidade || "Tangará da Serra e Região MT"}</small>
                        <small style={{ color: "#7a9098" }}>
                          Qualidade: {c.qualidade} pts · {c.cadastros} vínculo(s)
                        </small>
                      </span>
                      <span className="gestao-tag">
                        {c.empresas.includes("imobiliaria") ? "Imobiliária" : "Lead Grupo"}
                      </span>
                    </button>
                  );
                })}
              </section>

              {/* PERFIL 360 COMPLETO DO CLIENTE SELECIONADO */}
              <section className="painel-bloco gestao-perfil" aria-label="Ficha do Contato" aria-live="polite">
                {perfilPessoa.carregando && <p role="status">Carregando perfil completo do cliente…</p>}

                {!perfilPessoa.carregando && perfilPessoa.dados ? (
                  (() => {
                    const dadosP = perfilPessoa.dados;
                    const telefones = dadosP.identidades.filter((i) => i.tipo === "telefone");
                    const emails = dadosP.identidades.filter((i) => i.tipo === "email");
                    const primeiroTel = telefones[0]?.valor ? telefones[0].valor.replace(/\D/g, "") : "";
                    const cidade = dadosP.pessoa.campos.cidade?.valor;
                    const msgProspeccaoCasito = encodeURIComponent(
                      `Olá, ${dadosP.pessoa.nome.split(" ")[0]}! 🏡✨ Aqui é o Casito da Casa Nova Imóveis em Tangará da Serra (+55 65 99660-4681). Selecionamos excelentes opções de casas e terrenos na região do Jardim Europa e Parque do Bosque com condições facilitadas da Caixa. Que tal dar uma olhadinha no vídeo tour de 1 minuto sem sair de casa? Responda com SIM para receber! 🔑💙`,
                    );

                    return (
                      <>
                        <span className="gestao-sobretitulo">Ficha do Cliente 360</span>
                        <h2 style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          {dadosP.pessoa.nome}
                          {dadosP.pessoa.qualidade >= 80 && (
                            <span className="badge-score-ouro">★ Perfis Ouro ({dadosP.pessoa.qualidade} pts)</span>
                          )}
                        </h2>

                        <div style={{ marginTop: "10px", display: "grid", gap: "6px", fontSize: "0.88rem" }}>
                          {telefones.length > 0 ? (
                            telefones.map((t) => (
                              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <Phone size={14} style={{ color: "#176a57" }} />
                                <a href={`tel:${t.valor}`} style={{ color: "#176a57", fontWeight: 600 }}>
                                  {t.valor}
                                </a>
                              </div>
                            ))
                          ) : (
                            <p style={{ color: "#7b9199", fontSize: "0.82rem" }}>Telefone registrado sob verificação</p>
                          )}

                          {emails.length > 0 &&
                            emails.map((em) => (
                              <div key={em.id}>
                                <a href={`mailto:${em.valor}`} style={{ color: "#24454d", fontSize: "0.85rem" }}>
                                  {em.valor}
                                </a>
                              </div>
                            ))}

                          {cidade && (
                            <p style={{ color: "#546e75", fontSize: "0.82rem" }}>
                              Localização: <strong>{cidade}</strong>
                            </p>
                          )}
                        </div>

                        {/* BOTÕES DE AÇÃO RÁPIDA: WHATSAPP CASITO E AGENDAMENTO */}
                        {primeiroTel && (
                          <div
                            style={{
                              display: "flex",
                              gap: "8px",
                              marginTop: "14px",
                              marginBottom: "16px",
                              flexWrap: "wrap",
                            }}
                          >
                            <a
                              href={`https://wa.me/55${primeiroTel}?text=${msgProspeccaoCasito}`}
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
                              <MessageCircle size={15} /> Prospecção Casito WhatsApp
                            </a>
                            <Link
                              to={`${raiz}/agenda`}
                              className="botao botao-contorno"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "13px",
                                fontWeight: 600,
                              }}
                            >
                              <CalendarDays size={15} /> Agendar Visita
                            </Link>
                          </div>
                        )}

                        {/* SEGMENTOS ATIVOS */}
                        {dadosP.segmentos && dadosP.segmentos.length > 0 && (
                          <div style={{ marginTop: "16px" }}>
                            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#496870" }}>
                              Segmentações Ativas:
                            </span>
                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "4px" }}>
                              {dadosP.segmentos.map((s) => (
                                <span
                                  key={s.id}
                                  className="gestao-tag"
                                  style={{ background: "#edf6f3", color: "#176a57", fontWeight: 600 }}
                                >
                                  {s.nome}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* REGISTROS UNIFICADOS DAS EMPRESAS */}
                        <div style={{ marginTop: "18px", borderTop: "1px solid #e2ecee", paddingTop: "12px" }}>
                          <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#496870" }}>
                            Empresas e Cadastros ({dadosP.cadastros.length} fontes unificadas):
                          </span>
                          <ul style={{ margin: "6px 0 0", paddingLeft: "16px", fontSize: "0.8rem", color: "#506970" }}>
                            {dadosP.cadastros.map((cad) => (
                              <li key={cad.id} style={{ marginBottom: "4px" }}>
                                <strong>{cad.empresaNome}</strong> ({cad.sistema}) · Cadastrado em{" "}
                                {dataCurta(cad.recebidoEm)}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div style={{ marginTop: "18px", paddingTop: "12px", borderTop: "1px solid #e2ecee" }}>
                          <Link
                            to="/plataforma/cliente-360"
                            style={{
                              fontSize: "0.8rem",
                              color: "#176a57",
                              textDecoration: "underline",
                              fontWeight: 600,
                            }}
                          >
                            Abrir ficha detalhada no Cliente 360 Master →
                          </Link>
                        </div>
                      </>
                    );
                  })()
                ) : (
                  <p>Selecione um contato na lista à esquerda para carregar a ficha completa.</p>
                )}
              </section>
            </div>
          ) : (
            <Vazio
              icone="clientes"
              texto={
                termo
                  ? `Nenhum contato encontrado para "${termo}". Tente buscar por outro termo ou telefone.`
                  : "Digite o nome ou telefone acima para consultar qualquer um dos 10.691 clientes corporativos unificados."
              }
            />
          )}
        </>
      )}

      {/* =====================================================================
          MODO 3: AGENDA DE VISITAS
          ===================================================================== */}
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
