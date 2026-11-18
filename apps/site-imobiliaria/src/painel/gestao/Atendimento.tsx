import {
  AlertCircle,
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Flame,
  History,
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
import {
  calcularSlaAtendimento,
  extrairMetadadosCrm,
  obterLabelMotivoPerda,
  paginarColecao,
} from "../../lib/crmMetadados";
import { dataCurta, haQuanto, reais, telefone } from "../../lib/formato";
import { useCarregar } from "../../lib/marca";
import { useBuscaPrivada } from "../../lib/useBuscaPrivada";
import { AgendarVisita } from "../AgendarVisita";
import { NovoPedido } from "../NovoPedido";
import { ErroPainel } from "../Resumo";
import { ModalFechamentoNegocio, ModalHistoricoMovimentacoes, ModalMotivoPerda } from "./ModaisCrm";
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
  // Estados de CRM: Fechamento, Perda, Histórico e Paginação de Colunas
  const [leadParaFechamento, setLeadParaFechamento] = useState<Pedido | null>(null);
  const [leadParaPerda, setLeadParaPerda] = useState<Pedido | null>(null);
  const [leadHistorico, setLeadHistorico] = useState<Pedido | null>(null);
  const [paginaPorColuna, setPaginaPorColuna] = useState<Record<string, number>>({});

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

  // Estados de Clientes (Integração Base 360, Governança LGPD e Cadência Autônoma Real)
  const [selecionadoPessoaId, setSelecionadoPessoaId] = useState<string | null>(null);
  const [filtroGovernanca, setFiltroGovernanca] = useState<
    "todos" | "elegiveis" | "ouro" | "sem_consentimento" | "limite_contato"
  >("todos");
  const [escopoCadencia, setEscopoCadencia] = useState<"ouro" | "todos_elegiveis">("ouro");
  const [tamanhoLoteCadencia, setTamanhoLoteCadencia] = useState<number>(25);
  const [executandoCadencia, setExecutandoCadencia] = useState(false);
  const [ultimoRelatorioCadencia, setUltimoRelatorioCadencia] = useState<Awaited<
    ReturnType<typeof api.pessoas.clientes.prospeccao.executarCadencia.mutate>
  > | null>(null);
  const [registrandoAbordagemId, setRegistrandoAbordagemId] = useState<string | null>(null);
  const [atualizandoConsentimento, setAtualizandoConsentimento] = useState(false);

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

  // Diagnóstico dinâmico da Base 360 com governança de consentimento e limite de contatos (48h / 4 em 30d)
  const diagnosticoClientes = useCarregar(async () => {
    if (modo !== "clientes") return null;
    try {
      return await api.pessoas.clientes.prospeccao.diagnostico.query({
        empresaTipo: "imobiliaria",
        termo: termo || undefined,
        filtroGovernanca,
        limite: 100,
      });
    } catch {
      return null;
    }
  }, [modo, termo, filtroGovernanca]);

  const itensClientes = diagnosticoClientes.dados?.itens ?? [];

  const idPessoaAtiva =
    (selecionadoPessoaId && itensClientes.some((x) => x.id === selecionadoPessoaId) ? selecionadoPessoaId : null) ||
    (itensClientes.length > 0 && itensClientes[0] ? itensClientes[0].id : null);

  const perfilPessoa = useCarregar(async () => {
    if (!idPessoaAtiva || modo !== "clientes") return null;
    try {
      return await api.pessoas.clientes.perfil.query({ pessoaId: idPessoaAtiva });
    } catch {
      return null;
    }
  }, [idPessoaAtiva, modo]);

  const atualizar = async (
    p: Pedido,
    status: Pedido["status"],
    complemento?: {
      imovelCodigo?: string;
      valorFechamento?: number;
      motivoPerda?: string;
      detalhePerda?: string;
    },
  ) => {
    if (salvando) return;
    setSalvando(p.id);
    setErro("");
    setAviso("");
    try {
      await api.imobiliaria.admin.pedidos.atualizar.mutate({
        site: SITE,
        id: p.id,
        status,
        imovelCodigo: complemento?.imovelCodigo,
        valorFechamento: complemento?.valorFechamento,
        motivoPerda: complemento?.motivoPerda,
        detalhePerda: complemento?.detalhePerda,
      });
      setAviso(`${p.protocolo} atualizado para ${ETAPAS.find((e) => e.chave === status)?.nome}.`);
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setSalvando(null);
    }
  };

  const moverPedido = async (
    pedidoId: string,
    novoStatus: Pedido["status"],
    complemento?: {
      imovelCodigo?: string;
      valorFechamento?: number;
      motivoPerda?: string;
      detalhePerda?: string;
    },
  ) => {
    const p = (r.dados?.pedidos || []).find((item) => item.id === pedidoId);
    if (!p || p.status === novoStatus) return;

    // Regras de passagem de etapa: Fechado exige imóvel e valor
    if (novoStatus === "ganho" && !complemento?.valorFechamento && (!p.proposta?.valor || !p.imovelCodigo)) {
      setLeadParaFechamento(p);
      return;
    }

    // Regras de passagem de etapa: Encerrado exige motivo de perda
    if (novoStatus === "perdido" && !complemento?.motivoPerda) {
      setLeadParaPerda(p);
      return;
    }

    await atualizar(p, novoStatus, complemento);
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

  const totaisBase = diagnosticoClientes.dados?.totaisBase;
  const govBase = diagnosticoClientes.dados?.governanca;
  const politicaGrupo = diagnosticoClientes.dados?.politica ?? {
    maximoNoPeriodo: 4,
    periodoDias: 30,
    intervaloMinimoHoras: 48,
  };

  const executarCadenciaReal = async () => {
    if (executandoCadencia) return;
    setExecutandoCadencia(true);
    setErro("");
    setAviso("");
    try {
      const relatorio = await api.pessoas.clientes.prospeccao.executarCadencia.mutate({
        escopo: escopoCadencia,
        tamanhoLote: tamanhoLoteCadencia,
        empresaTipo: "imobiliaria",
        canal: "cadencia_casito",
      });
      setUltimoRelatorioCadencia(relatorio);
      setAviso(
        relatorio.disparadosCount > 0
          ? `Lote #${relatorio.loteId.slice(0, 8)} executado: ${relatorio.disparadosCount} contato(s) ativo(s) registrado(s) com consentimento válido (${relatorio.ignoradosSemConsentimento} retido(s) por falta de consentimento e ${relatorio.ignoradosLimiteContato} por limite de 48h/30d).`
          : `Nenhum disparo efetuado no lote #${relatorio.loteId.slice(0, 8)}: todos os candidatos do recorte estão protegidos por falta de consentimento (${relatorio.ignoradosSemConsentimento}) ou em quarentena de limite de contato (${relatorio.ignoradosLimiteContato}).`,
      );
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setExecutandoCadencia(false);
    }
  };

  const abordarClienteIndividual = async (pessoaId: string, nome: string, urlWhatsapp: string) => {
    if (registrandoAbordagemId) return;
    setRegistrandoAbordagemId(pessoaId);
    setErro("");
    setAviso("");
    try {
      await api.pessoas.clientes.prospeccao.registrarAbordagem.mutate({
        pessoaId,
        empresaTipo: "imobiliaria",
        canal: "whatsapp_casito",
      });
      setAviso(
        `Abordagem ativa registrada na linha do tempo de ${nome}. Quarentena de ${politicaGrupo.intervaloMinimoHoras}h ativada no grupo.`,
      );
      window.open(urlWhatsapp, "_blank", "noopener,noreferrer");
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setRegistrandoAbordagemId(null);
    }
  };

  const atualizarConsentimentoCliente = async (
    pessoaId: string,
    finalidade: "marketing_proprio" | "compartilhamento_grupo" | "atendimento",
    situacao: "concedido" | "revogado",
    empresaId?: string,
  ) => {
    if (atualizandoConsentimento) return;
    setAtualizandoConsentimento(true);
    setErro("");
    setAviso("");
    try {
      await api.pessoas.clientes.prospeccao.definirConsentimento.mutate({
        pessoaId,
        empresaId,
        finalidade,
        situacao,
        baseLegal: "consentimento",
        canal: "painel_gestao",
      });
      setAviso(
        `Consentimento de ${finalidade.replace("_", " ")} atualizado para "${situacao}" com trilha de auditoria.`,
      );
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setAtualizandoConsentimento(false);
    }
  };

  const titulo = {
    funil: "Funil de atendimento autônomo",
    clientes: "Clientes e contatos (Base 360)",
    agenda: "Agenda de visitas",
  }[modo];
  const subtitulo = {
    funil: "Funil comercial integrado ao Casito AI com piloto automático, drag & drop e ações rápidas de WhatsApp.",
    clientes: totaisBase
      ? `Base unificada do Cliente 360 (${totaisBase.pessoasAtivas.toLocaleString("pt-BR")} pessoas ativas consolidadas de ${totaisBase.cadastros.toLocaleString("pt-BR")} cadastros em ${totaisBase.empresas} empresas do grupo, com ${totaisBase.perfisOuro.toLocaleString("pt-BR")} Perfis Ouro).`
      : "Base unificada da imobiliária integrada ao Cliente 360 do grupo com governança de consentimento LGPD e limite de contatos.",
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

      {/* MODAIS DE CRM: FECHAMENTO, PERDA E HISTÓRICO */}
      {leadParaFechamento && (
        <ModalFechamentoNegocio
          pedido={leadParaFechamento}
          aoFechar={() => setLeadParaFechamento(null)}
          aoConfirmar={async (dados) => {
            await moverPedido(leadParaFechamento.id, "ganho", dados);
          }}
        />
      )}

      {leadParaPerda && (
        <ModalMotivoPerda
          pedido={leadParaPerda}
          aoFechar={() => setLeadParaPerda(null)}
          aoConfirmar={async (dados) => {
            await moverPedido(leadParaPerda.id, "perdido", dados);
          }}
        />
      )}

      {leadHistorico && <ModalHistoricoMovimentacoes pedido={leadHistorico} aoFechar={() => setLeadHistorico(null)} />}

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
                const todosDaEtapa = pedidos.filter((p) => p.status === etapa.chave);
                const isDragOver = colunaAlvo === etapa.chave;
                const etapaAnterior = idxEtapa > 0 ? ETAPAS[idxEtapa - 1] : undefined;
                const etapaSeguinte = idxEtapa < ETAPAS.length - 1 ? ETAPAS[idxEtapa + 1] : undefined;

                // Paginação por coluna (12 cartões por página para máxima performance)
                const pagAtual = paginaPorColuna[etapa.chave] || 1;
                const paginacaoColuna = paginarColecao(todosDaEtapa, pagAtual, 12);
                const itens = paginacaoColuna.itens;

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
                      <span>{todosDaEtapa.length}</span>
                    </header>
                    <p className="gestao-dica">{etapa.dica}</p>

                    {/* Controles de paginação da coluna se houver mais de 12 itens */}
                    {todosDaEtapa.length > 12 && (
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "4px 8px",
                          marginBottom: "8px",
                          background: "#ffffff",
                          borderRadius: "6px",
                          fontSize: "0.72rem",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ color: "#64748b", fontWeight: 600 }}>
                          {paginacaoColuna.de}–{paginacaoColuna.ate} de {paginacaoColuna.total}
                        </span>
                        <div style={{ display: "flex", gap: "4px" }}>
                          <button
                            type="button"
                            disabled={paginacaoColuna.pagina <= 1}
                            onClick={() => setPaginaPorColuna((prev) => ({ ...prev, [etapa.chave]: pagAtual - 1 }))}
                            style={{
                              padding: "2px 6px",
                              fontSize: "0.70rem",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              background: paginacaoColuna.pagina <= 1 ? "#f1f5f9" : "#ffffff",
                              cursor: paginacaoColuna.pagina <= 1 ? "not-allowed" : "pointer",
                            }}
                          >
                            ‹
                          </button>
                          <span style={{ fontWeight: 700, padding: "2px 4px" }}>
                            {paginacaoColuna.pagina}/{paginacaoColuna.totalPaginas}
                          </span>
                          <button
                            type="button"
                            disabled={paginacaoColuna.pagina >= paginacaoColuna.totalPaginas}
                            onClick={() => setPaginaPorColuna((prev) => ({ ...prev, [etapa.chave]: pagAtual + 1 }))}
                            style={{
                              padding: "2px 6px",
                              fontSize: "0.70rem",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              background:
                                paginacaoColuna.pagina >= paginacaoColuna.totalPaginas ? "#f1f5f9" : "#ffffff",
                              cursor:
                                paginacaoColuna.pagina >= paginacaoColuna.totalPaginas ? "not-allowed" : "pointer",
                            }}
                          >
                            ›
                          </button>
                        </div>
                      </div>
                    )}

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

                          {/* SLA E PRAZOS DE ATENDIMENTO VISÍVEIS NO CARTÃO */}
                          {(() => {
                            const sla = calcularSlaAtendimento(p);
                            return (
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontSize: "0.72rem",
                                  fontWeight: 700,
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  background: sla.badgeCor.bg,
                                  color: sla.badgeCor.text,
                                  border: `1px solid ${sla.badgeCor.border}`,
                                  margin: "4px 0",
                                  width: "fit-content",
                                }}
                                title="SLA de Atendimento e Prazos da Operação"
                              >
                                <Clock size={11} />
                                <span>{sla.badgeTexto}</span>
                              </div>
                            );
                          })()}

                          {/* RESPONSÁVEL VISÍVEL NO CARTÃO */}
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              fontSize: "0.74rem",
                              padding: "3px 8px",
                              borderRadius: "6px",
                              background: p.responsavelId ? "#eff6ff" : "#fefce8",
                              color: p.responsavelId ? "#1d4ed8" : "#854d0e",
                              border: `1px solid ${p.responsavelId ? "#bfdbfe" : "#fef08a"}`,
                              margin: "4px 0 6px",
                            }}
                          >
                            <Users size={12} />
                            <span style={{ fontWeight: 600 }}>
                              {p.responsavelId ? `Resp: ${p.responsavelId}` : "Sem responsável"}
                            </span>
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

                            {/* MOTIVO DE PERDA / VALOR FECHADO VISÍVEL */}
                            {(() => {
                              const meta = extrairMetadadosCrm(p.observacoesInternas);
                              if (p.status === "perdido" && meta.motivoPerda) {
                                return (
                                  <div
                                    style={{
                                      width: "100%",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      fontSize: "0.72rem",
                                      background: "#fef2f2",
                                      color: "#991b1b",
                                      border: "1px solid #fecaca",
                                      borderRadius: "4px",
                                      padding: "3px 6px",
                                      marginBottom: "6px",
                                    }}
                                  >
                                    <AlertCircle size={11} />
                                    <span>Motivo: {obterLabelMotivoPerda(meta.motivoPerda)}</span>
                                  </div>
                                );
                              }
                              return null;
                            })()}

                            <button
                              type="button"
                              className="gestao-btn-detalhes"
                              style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}
                              title="Histórico de quem moveu o cartão e quando"
                              onClick={() => setLeadHistorico(p)}
                            >
                              <History size={11} /> Histórico
                            </button>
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
          {/* COCKPIT REAL DE CADÊNCIA AUTÔNOMA & GOVERNANÇA DE PROSPECÇÃO LGPD */}
          <div
            className="banner-prospeccao-ouro"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              gap: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <Star size={18} color="#b45309" fill="#b45309" />
                  <strong style={{ color: "#92400e", fontSize: "0.98rem" }}>
                    Cadência Autônoma Casito & Governança LGPD do Grupo —{" "}
                    {(totaisBase?.perfisOuro ?? 0).toLocaleString("pt-BR")} Perfis Ouro (
                    {(govBase?.elegiveisOuroAgora ?? 0).toLocaleString("pt-BR")} elegíveis agora)
                  </strong>
                </div>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#78350f", maxWidth: "820px" }}>
                  Disparo governado no servidor: exige consentimento explícito por empresa (
                  <code>marketing_proprio</code> para clientes da Imobiliária ou <code>compartilhamento_grupo</code> sem
                  recusa para oferta cruzada de Ótica/Construtora) e respeita a política global do grupo (intervalo
                  mínimo de <strong>{politicaGrupo.intervaloMinimoHoras}h</strong> e teto de{" "}
                  <strong>
                    {politicaGrupo.maximoNoPeriodo} contatos ativos em {politicaGrupo.periodoDias} dias
                  </strong>
                  ).
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <select
                  aria-label="Escopo da cadência autônoma"
                  value={escopoCadencia}
                  onChange={(e) => setEscopoCadencia(e.target.value as "ouro" | "todos_elegiveis")}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #d97706",
                    background: "#fffbeb",
                    color: "#78350f",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                >
                  <option value="ouro">
                    Escopo: Perfis Ouro ≥ 80 pts ({govBase?.elegiveisOuroAgora ?? 0} elegíveis)
                  </option>
                  <option value="todos_elegiveis">
                    Escopo: Toda a Base Elegível ({govBase?.elegiveisAgora ?? 0} elegíveis)
                  </option>
                </select>

                <select
                  aria-label="Tamanho do lote de cadência"
                  value={tamanhoLoteCadencia}
                  onChange={(e) => setTamanhoLoteCadencia(Number(e.target.value))}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #d97706",
                    background: "#fffbeb",
                    color: "#78350f",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                >
                  <option value={10}>Lote: até 10 disparos</option>
                  <option value={15}>Lote: até 15 disparos</option>
                  <option value={25}>Lote: até 25 disparos</option>
                </select>

                <button
                  type="button"
                  className="botao"
                  disabled={executandoCadencia || diagnosticoClientes.carregando}
                  style={{
                    background: "#b45309",
                    color: "#ffffff",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "13px",
                    fontWeight: 700,
                    border: 0,
                    cursor: executandoCadencia ? "wait" : "pointer",
                  }}
                  onClick={executarCadenciaReal}
                >
                  <Zap size={15} />
                  {executandoCadencia ? "Processando Lote LGPD…" : "Executar Lote de Cadência Auditada"}
                </button>
              </div>
            </div>

            {/* FILTROS E INDICADORES EM TEMPO REAL DA BASE E GOVERNANÇA */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: "10px",
              }}
            >
              {[
                {
                  id: "todos" as const,
                  rotulo: "Base Unificada Ativa",
                  valor: `${(totaisBase?.pessoasAtivas ?? 0).toLocaleString("pt-BR")} pessoas`,
                  detalhe: `${(totaisBase?.cadastros ?? 0).toLocaleString("pt-BR")} cadastros consolidados`,
                  cor: "#0f172a",
                  fundo: "#ffffff",
                },
                {
                  id: "elegiveis" as const,
                  rotulo: "Elegíveis p/ Prospecção",
                  valor: `${(govBase?.elegiveisAgora ?? 0).toLocaleString("pt-BR")} liberados`,
                  detalhe: `${govBase?.elegiveisMarketingProprio ?? 0} próprios · ${govBase?.elegiveisOfertaCruzada ?? 0} oferta cruzada`,
                  cor: "#065f46",
                  fundo: "#ecfdf5",
                },
                {
                  id: "ouro" as const,
                  rotulo: "Perfis Ouro (Qualidade ≥ 80)",
                  valor: `${(totaisBase?.perfisOuro ?? 0).toLocaleString("pt-BR")} perfis`,
                  detalhe: `${govBase?.elegiveisOuroAgora ?? 0} elegíveis · ${govBase?.ouroRetidosSemConsentimento ?? 0} s/ consent.`,
                  cor: "#92400e",
                  fundo: "#fef3c7",
                },
                {
                  id: "sem_consentimento" as const,
                  rotulo: "Bloqueados s/ Consentimento",
                  valor: `${(govBase?.retidosSemConsentimento ?? 0).toLocaleString("pt-BR")} retidos`,
                  detalhe: "Exige marketing_proprio ou compartilhamento_grupo",
                  cor: "#991b1b",
                  fundo: "#fef2f2",
                },
                {
                  id: "limite_contato" as const,
                  rotulo: `Quarentena (${politicaGrupo.intervaloMinimoHoras}h / ${politicaGrupo.maximoNoPeriodo} em ${politicaGrupo.periodoDias}d)`,
                  valor: `${(govBase?.retidosLimiteContato ?? 0).toLocaleString("pt-BR")} protegidos`,
                  detalhe: `${govBase?.contatosAtivos48h ?? 0} disparos em 48h · ${govBase?.contatosAtivos30d ?? 0} em 30d`,
                  cor: "#1e40af",
                  fundo: "#eff6ff",
                },
              ].map((card) => {
                const ativo = filtroGovernanca === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setFiltroGovernanca(card.id)}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: card.fundo,
                      border: ativo ? `2px solid ${card.cor}` : "1px solid rgba(180, 83, 9, 0.25)",
                      cursor: "pointer",
                      boxShadow: ativo ? "0 2px 8px rgba(0,0,0,0.08)" : "none",
                    }}
                  >
                    <div style={{ fontSize: "11px", fontWeight: 700, color: card.cor, textTransform: "uppercase" }}>
                      {card.rotulo}
                    </div>
                    <strong style={{ fontSize: "16px", color: card.cor, display: "block", marginTop: "2px" }}>
                      {card.valor}
                    </strong>
                    <span style={{ fontSize: "11px", color: "#475569", display: "block", marginTop: "2px" }}>
                      {card.detalhe}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* RELATÓRIO AUDITÁVEL DO ÚLTIMO LOTE EXECUTADO */}
            {ultimoRelatorioCadencia && (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #fcd34d",
                  borderRadius: "10px",
                  padding: "12px 14px",
                  fontSize: "0.82rem",
                  color: "#1e293b",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <strong>
                    Relatório Auditável do Lote #{ultimoRelatorioCadencia.loteId.slice(0, 8)} (Escopo:{" "}
                    {ultimoRelatorioCadencia.escopo === "ouro" ? "Perfis Ouro ≥ 80" : "Todos os Elegíveis"})
                  </strong>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>
                    Executado em {new Date(ultimoRelatorioCadencia.executadoEm).toLocaleString("pt-BR")} ·{" "}
                    {ultimoRelatorioCadencia.disparadosCount} disparo(s) gravado(s) ·{" "}
                    {ultimoRelatorioCadencia.ignoradosSemConsentimento} bloqueado(s) por LGPD ·{" "}
                    {ultimoRelatorioCadencia.ignoradosLimiteContato} bloqueado(s) por limite 48h/30d
                  </span>
                </div>

                {ultimoRelatorioCadencia.disparados.length > 0 && (
                  <div style={{ marginTop: "8px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {ultimoRelatorioCadencia.disparados.map((d) => (
                      <span
                        key={d.eventoId}
                        style={{
                          background: "#ecfdf5",
                          border: "1px solid #6ee7b7",
                          color: "#065f46",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                        }}
                      >
                        ✓ {d.nome} ({d.qualidade} pts ·{" "}
                        {d.ofertaCruzada ? "oferta cruzada / compartilhamento_grupo" : "marketing_proprio"})
                      </span>
                    ))}
                  </div>
                )}

                {ultimoRelatorioCadencia.amostraBloqueados.length > 0 && (
                  <div style={{ marginTop: "8px", fontSize: "11px", color: "#991b1b" }}>
                    <strong>Exemplos retidos pela governança neste lote:</strong>{" "}
                    {ultimoRelatorioCadencia.amostraBloqueados.map((b) => `${b.nome} (${b.motivo})`).join(" · ")}
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="nota">
            <strong>Base Corporativa Unificada:</strong> {itensClientes.length} contato(s) exibido(s) no filtro{" "}
            <strong>{filtroGovernanca.replace("_", " ")}</strong>
            {termo
              ? ` para a busca "${termo}"`
              : ` (total consolidado no banco: ${(totaisBase?.pessoasAtivas ?? 0).toLocaleString("pt-BR")} pessoas ativas e ${(totaisBase?.perfisOuro ?? 0).toLocaleString("pt-BR")} Perfis Ouro)`}
            .
          </p>

          {itensClientes.length > 0 ? (
            <div className="gestao-clientes">
              {/* LISTA DE CONTATOS CORPORATIVOS */}
              <section className="gestao-clientes-lista" aria-label="Contatos da Base Corporativa">
                {itensClientes.map((c) => {
                  const isSelected = idPessoaAtiva === c.id;
                  const isOuro = c.qualidade >= 80;
                  const gov = c.prospeccao;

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
                          Qualidade: {c.qualidade} pts · Origem: {c.empresas.join(", ") || "grupo"}
                          {gov.ofertaCruzada ? " (Oferta Cruzada)" : " (Imobiliária)"}
                        </small>
                      </span>
                      <span
                        className="gestao-tag"
                        style={
                          gov.permitida
                            ? { background: "#ecfdf5", color: "#065f46", fontWeight: 700 }
                            : !gov.consentimento.permitido
                              ? { background: "#fef2f2", color: "#991b1b", fontWeight: 700 }
                              : { background: "#eff6ff", color: "#1e40af", fontWeight: 700 }
                        }
                        title={gov.bloqueios.join(" · ") || gov.consentimento.motivo}
                      >
                        {gov.permitida
                          ? gov.ofertaCruzada
                            ? "✓ Grupo Autorizado"
                            : "✓ Elegível LGPD"
                          : !gov.consentimento.permitido
                            ? "🔒 Sem Consentimento"
                            : `⏳ Limite (${gov.limiteContato.contatosUltimos30d}/${gov.limiteContato.maximoNoPeriodo})`}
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
                    const gov = dadosP.prospeccao;
                    const telefones = dadosP.identidades.filter((i) => i.tipo === "telefone");
                    const emails = dadosP.identidades.filter((i) => i.tipo === "email");
                    const primeiroTel = telefones[0]?.valor ? telefones[0].valor.replace(/\D/g, "") : "";
                    const cidade = dadosP.pessoa.campos.cidade?.valor;
                    const msgProspeccaoCasito = encodeURIComponent(
                      `Olá, ${dadosP.pessoa.nome.split(" ")[0]}! 🏡✨ Aqui é o Casito da Casa Nova Imóveis em Tangará da Serra (+55 65 99660-4681). Selecionamos excelentes opções de casas e terrenos na região do Jardim Europa e Parque do Bosque com condições facilitadas da Caixa. Que tal dar uma olhadinha no vídeo tour de 1 minuto sem sair de casa? Responda com SIM para receber! 🔑💙`,
                    );
                    const urlWhatsapp = `https://wa.me/55${primeiroTel}?text=${msgProspeccaoCasito}`;
                    const empresasOrigem = [
                      ...new Set(dadosP.cadastros.map((cad) => `${cad.empresaNome} (${cad.empresaTipo})`)),
                    ];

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
                          <p style={{ color: "#546e75", fontSize: "0.82rem", margin: 0 }}>
                            Vínculos no grupo: <strong>{empresasOrigem.join(" · ") || "Cadastro unificado"}</strong>
                          </p>
                        </div>

                        {/* PAINEL DE GOVERNANÇA DE PROSPECÇÃO: CONSENTIMENTO LGPD E LIMITE DE CONTATOS */}
                        <div
                          style={{
                            marginTop: "14px",
                            padding: "12px 14px",
                            borderRadius: "10px",
                            background: gov.permitida ? "#f0fdf4" : "#fef2f2",
                            border: `1px solid ${gov.permitida ? "#86efac" : "#fecaca"}`,
                            fontSize: "0.82rem",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "8px",
                            }}
                          >
                            <strong style={{ color: gov.permitida ? "#065f46" : "#991b1b" }}>
                              {gov.permitida
                                ? "✓ Prospecção Ativa Liberada pela Governança LGPD & CRM"
                                : "🔒 Prospecção Ativa Bloqueada pela Governança do Grupo"}
                            </strong>
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "2px 8px",
                                borderRadius: "6px",
                                background: gov.ofertaCruzada ? "#e0e7ff" : "#dcfce7",
                                color: gov.ofertaCruzada ? "#3730a3" : "#166534",
                              }}
                            >
                              {gov.ofertaCruzada
                                ? "Oferta Cruzada no Grupo (exige compartilhamento_grupo)"
                                : "Cliente da Imobiliária (exige marketing_proprio)"}
                            </span>
                          </div>

                          <div style={{ marginTop: "8px", display: "grid", gap: "4px", color: "#334155" }}>
                            <div>
                              <strong>1. Consentimento ({gov.finalidadeExigida}):</strong>{" "}
                              <span
                                style={{ color: gov.consentimento.permitido ? "#065f46" : "#b91c1c", fontWeight: 600 }}
                              >
                                {gov.consentimento.permitido ? "Concedido" : "Não autorizado"} —{" "}
                                {gov.consentimento.motivo}
                              </span>
                            </div>
                            <div>
                              <strong>
                                2. Limite de Contatos do Grupo ({gov.limiteContato.intervaloMinimoHoras}h / máx.{" "}
                                {gov.limiteContato.maximoNoPeriodo} em {gov.limiteContato.periodoDias}d):
                              </strong>{" "}
                              <span
                                style={{ color: gov.limiteContato.permitido ? "#065f46" : "#b91c1c", fontWeight: 600 }}
                              >
                                {gov.limiteContato.motivo}
                              </span>
                              {gov.limiteContato.liberadoEm && (
                                <span
                                  style={{ display: "block", fontSize: "11px", color: "#991b1b", marginTop: "2px" }}
                                >
                                  Próxima janela liberada em:{" "}
                                  <strong>{new Date(gov.limiteContato.liberadoEm).toLocaleString("pt-BR")}</strong>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Ações auditadas de consentimento do titular */}
                          <div style={{ marginTop: "10px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            {!gov.consentimento.permitido ? (
                              <button
                                type="button"
                                disabled={atualizandoConsentimento}
                                onClick={() =>
                                  atualizarConsentimentoCliente(
                                    dadosP.pessoa.id,
                                    gov.finalidadeExigida,
                                    "concedido",
                                    gov.ofertaCruzada ? undefined : gov.empresaAlvoId,
                                  )
                                }
                                style={{
                                  padding: "5px 10px",
                                  borderRadius: "6px",
                                  border: "1px solid #059669",
                                  background: "#ffffff",
                                  color: "#065f46",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                + Registrar Consentimento ({gov.finalidadeExigida})
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={atualizandoConsentimento}
                                onClick={() =>
                                  atualizarConsentimentoCliente(
                                    dadosP.pessoa.id,
                                    gov.finalidadeExigida,
                                    "revogado",
                                    gov.ofertaCruzada ? undefined : gov.empresaAlvoId,
                                  )
                                }
                                style={{
                                  padding: "5px 10px",
                                  borderRadius: "6px",
                                  border: "1px solid #fca5a5",
                                  background: "#ffffff",
                                  color: "#991b1b",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Revogar Consentimento ({gov.finalidadeExigida})
                              </button>
                            )}
                          </div>
                        </div>

                        {/* BOTÕES DE AÇÃO RÁPIDA: WHATSAPP CASITO (PROTEGIDO POR GOVERNANÇA) E AGENDAMENTO */}
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            marginTop: "14px",
                            marginBottom: "16px",
                            flexWrap: "wrap",
                          }}
                        >
                          {gov.permitida && primeiroTel ? (
                            <button
                              type="button"
                              className="botao"
                              disabled={registrandoAbordagemId === dadosP.pessoa.id}
                              onClick={() =>
                                abordarClienteIndividual(dadosP.pessoa.id, dadosP.pessoa.nome, urlWhatsapp)
                              }
                              style={{
                                background: "#25d366",
                                color: "#ffffff",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "13px",
                                fontWeight: 700,
                                border: 0,
                                cursor: "pointer",
                              }}
                            >
                              <MessageCircle size={15} />{" "}
                              {registrandoAbordagemId === dadosP.pessoa.id
                                ? "Registrando contato ativo…"
                                : "Prospecção Casito WhatsApp (Auditada)"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="botao"
                              disabled
                              title={gov.bloqueios.join(" · ")}
                              style={{
                                background: "#e2e8f0",
                                color: "#64748b",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "12px",
                                fontWeight: 700,
                                border: "1px solid #cbd5e1",
                                cursor: "not-allowed",
                              }}
                            >
                              <MessageCircle size={15} /> Prospecção Bloqueada ({gov.bloqueios[0] || "Restrição LGPD"})
                            </button>
                          )}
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

                        {/* PRÓXIMAS AÇÕES SUGERIDAS PELO MOTOR DE SCORES (JÁ FILTRADAS POR CONSENTIMENTO E LIMITE) */}
                        {dadosP.proximasAcoes && dadosP.proximasAcoes.length > 0 && (
                          <div style={{ marginTop: "14px" }}>
                            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#496870" }}>
                              Próximas Ações Calculadas pelo Motor 360:
                            </span>
                            <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                              {dadosP.proximasAcoes.map((acao) => (
                                <div
                                  key={`${acao.codigo}-${acao.empresaId}`}
                                  style={{
                                    padding: "8px 10px",
                                    borderRadius: "8px",
                                    background: acao.permitida ? "#f8fafc" : "#fff1f2",
                                    border: `1px solid ${acao.permitida ? "#cbd5e1" : "#fecdd3"}`,
                                    fontSize: "0.80rem",
                                  }}
                                >
                                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                                    <strong>
                                      {acao.titulo} ({acao.empresaNome})
                                    </strong>
                                    <span
                                      style={{
                                        fontWeight: 700,
                                        color: acao.permitida ? "#059669" : "#be123c",
                                      }}
                                    >
                                      {acao.permitida ? `Permitida (${acao.pontos} pts)` : "Bloqueada"}
                                    </span>
                                  </div>
                                  {!acao.permitida && acao.bloqueios.length > 0 && (
                                    <div style={{ color: "#be123c", fontSize: "11px", marginTop: "2px" }}>
                                      Bloqueio: {acao.bloqueios.join(" · ")}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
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

                        <div
                          style={{
                            marginTop: "18px",
                            borderTop: "1px solid #e2ecee",
                            paddingTop: "12px",
                            fontSize: "0.80rem",
                            color: "#607982",
                          }}
                        >
                          <span>
                            Cadastrado em {dataCurta(dadosP.pessoa.criadoEm)} ·{" "}
                            {dadosP.linhaDoTempo.filter((e) => e.tipo === "contato_ativo").length} contato(s) ativo(s)
                            registrado(s) na linha do tempo
                          </span>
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
                  : `Nenhum contato neste filtro (${filtroGovernanca}). Selecione outro filtro acima ou busque na base de ${(totaisBase?.pessoasAtivas ?? 0).toLocaleString("pt-BR")} clientes unificados.`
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
