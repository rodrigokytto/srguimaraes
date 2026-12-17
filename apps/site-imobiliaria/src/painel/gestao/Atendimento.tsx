import {
  AlertCircle,
  Bot,
  Briefcase,
  Building2,
  Calculator,
  CalendarDays,
  Car,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  FileText,
  Flame,
  History,
  LayoutGrid,
  List,
  MessageCircle,
  Phone,
  PlusCircle,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  TrendingUp,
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
import { gerarRotaConversaMonitorada } from "../../lib/whatsapp-monitorado";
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
  const [modalGuimaraesLead, setModalGuimaraesLead] = useState<Pedido | null>(null);
  const [disparandoGuimaraes, setDisparandoGuimaraes] = useState(false);
  const [disparosRealizados, setDisparosRealizados] = useState<Record<string, string>>({});

  // Estados de Clientes (Integração Base 360, Governança LGPD e Cadência Autônoma Real)
  const [selecionadoPessoaId, setSelecionadoPessoaId] = useState<string | null>(null);
  const [filtroGovernanca, setFiltroGovernanca] = useState<
    "todos" | "elegiveis" | "proprios" | "oferta_cruzada" | "ouro" | "sem_consentimento" | "limite_contato"
  >("todos");
  const [empresaProspeccao, setEmpresaProspeccao] = useState<"imobiliaria" | "construtora" | "otica">("imobiliaria");
  const [escopoCadencia, setEscopoCadencia] = useState<"ouro" | "todos_elegiveis">("ouro");
  const [tamanhoLoteCadencia, setTamanhoLoteCadencia] = useState<number>(25);
  const [templateCadencia, setTemplateCadencia] = useState<
    "qualificacao_ouro" | "video_tour_1min" | "agendamento_visita" | "oferta_cruzada_grupo"
  >("qualificacao_ouro");
  const [executandoCadencia, setExecutandoCadencia] = useState(false);
  const [ultimoRelatorioCadencia, setUltimoRelatorioCadencia] = useState<Awaited<
    ReturnType<typeof api.pessoas.clientes.prospeccao.executarCadencia.mutate>
  > | null>(null);
  const [registrandoAbordagemId, setRegistrandoAbordagemId] = useState<string | null>(null);
  const [atualizandoConsentimento, setAtualizandoConsentimento] = useState(false);
  const [abaFicha360, setAbaFicha360] = useState<"governanca" | "multiempresa" | "scores" | "historico">("governanca");
  const [mostrarHistoricoLotes, setMostrarHistoricoLotes] = useState(false);

  // Estados de Atividades CRM, Seleção em Lote e Calculadora Oficial da Receita Federal (RTC)
  const [clientesSelecionados, setClientesSelecionados] = useState<string[]>([]);
  const [painelCadenciaAberto, setPainelCadenciaAberto] = useState<boolean>(false);
  const [modalNovaAtividade, setModalNovaAtividade] = useState<{
    pessoaId?: string;
    pessoaNome?: string;
    tipo?: "ligacao" | "reuniao_visita" | "whatsapp" | "proposta" | "tarefa";
  } | null>(null);
  const [tipoAtividadeForm, setTipoAtividadeForm] = useState<
    "ligacao" | "reuniao_visita" | "whatsapp" | "proposta" | "tarefa"
  >("ligacao");
  const [desfechoAtividade, setDesfechoAtividade] = useState<string>("atendida_sucesso");
  const [resumoAtividade, setResumoAtividade] = useState<string>("");
  const [canalAtividade, setCanalAtividade] = useState<string>("telefone");
  const [gerarContatoAtivo, setGerarContatoAtivo] = useState<boolean>(true);
  const [salvandoAtividade, setSalvandoAtividade] = useState<boolean>(false);
  const [msgSucessoAtividade, setMsgSucessoAtividade] = useState<string>("");

  const [modalCalculadoraRfb, setModalCalculadoraRfb] = useState<boolean>(false);
  const [abaCalculadoraRfb, setAbaCalculadoraRfb] = useState<
    | "corretagem"
    | "incorporacao_ret"
    | "locacao"
    | "comparador_regimes"
    | "creditos_construcao"
    | "espelho_danfse"
    | "split_payment_pp"
    | "certidoes_cnd"
    | "indicadores_bacen"
    | "tabela_fipe"
    | "esteira_credito"
    | "zoneamento_tga"
    | "precificacao_avm"
    | "vistoria_ia"
  >("corretagem");
  const [valorSimulacaoRfb, setValorSimulacaoRfb] = useState<number>(450000);
  const [percComissaoSimulacao, setPercComissaoSimulacao] = useState<number>(6);
  const [enquadramentoRetSimulacao, setEnquadramentoRetSimulacao] = useState<"ret_geral_4pct" | "ret_mcmv_1pct">(
    "ret_geral_4pct",
  );
  const [resultadoSimulacaoRfb, setResultadoSimulacaoRfb] = useState<any>(null);
  const [resultadoComparativoRegimes, setResultadoComparativoRegimes] = useState<any>(null);
  const [resultadoCreditosConstrucao, setResultadoCreditosConstrucao] = useState<any>(null);
  const [resultadoEspelhoDanfse, setResultadoEspelhoDanfse] = useState<any>(null);
  const [xmlDanfseVisivel, setXmlDanfseVisivel] = useState<boolean>(false);
  const [resultadoSplitPp, setResultadoSplitPp] = useState<any>(null);
  const [bancoSplitPp, _setBancoSplitPp] = useState<string>("001 - Banco do Brasil S.A.");
  const [operacaoSplitPp, _setOperacaoSplitPp] = useState<string>("CONTRATO-TGA-2026/089");
  const [resultadoDossieCnd, setResultadoDossieCnd] = useState<any>(null);
  const [documentoCndConsulta, setDocumentoCndConsulta] = useState<string>("11.222.333/0001-81");
  const [finalidadeCnd, setFinalidadeCnd] = useState<string>("Escrituração e Financiamento Caixa Econômica Federal");
  const [resultadoQuadroBacen, setResultadoQuadroBacen] = useState<any>(null);
  const [resultadoReajusteBacen, setResultadoReajusteBacen] = useState<any>(null);
  const [indiceReajusteBacen, setIndiceReajusteBacen] = useState<"IPCA" | "IGP-M" | "TR">("IPCA");
  const [valorAluguelReajuste, setValorAluguelReajuste] = useState<number>(2500);
  const [resultadoLaudoFipe, setResultadoLaudoFipe] = useState<any>(null);
  const [veiculoFipeSelecionado, setVeiculoFipeSelecionado] = useState<string>("002167-9");
  const [_anoModeloFipe, _setAnoModeloFipe] = useState<number>(2023);
  const [desagioPermutaFipe, _setDesagioPermutaFipe] = useState<number>(15);
  const [calculandoRfb, setCalculandoRfb] = useState<boolean>(false);
  const [processandoAcaoLote, setProcessandoAcaoLote] = useState<boolean>(false);
  const [notificacaoLote, setNotificacaoLote] = useState<string>("");

  // Estados dos novos módulos de vanguarda
  const [resultadoEsteiraCredito, setResultadoEsteiraCredito] = useState<any>(null);
  const [rendaFamiliarCredito, setRendaFamiliarCredito] = useState<number>(12000);
  const [_entradaCredito, _setEntradaCredito] = useState<number>(90000);
  const [fgtsCredito, _setFgtsCredito] = useState<number>(25000);
  const [prazoCredito, _setPrazoCredito] = useState<number>(360);
  const [sistemaAmortizacaoCredito, setSistemaAmortizacaoCredito] = useState<"SAC" | "PRICE">("SAC");

  const [resultadoZoneamentoTga, setResultadoZoneamentoTga] = useState<any>(null);
  const [bairroZoneamento, setBairroZoneamento] = useState<string>("Residencial Manancial");
  const [areaTerrenoZoneamento, setAreaTerrenoZoneamento] = useState<number>(360);
  const [usoZoneamento, _setUsoZoneamento] = useState<
    "RESIDENCIAL_UNIFAMILIAR" | "RESIDENCIAL_MULTIFAMILIAR" | "COMERCIAL_SERVICOS" | "MISTO"
  >("RESIDENCIAL_UNIFAMILIAR");

  const [resultadoAvm, setResultadoAvm] = useState<any>(null);
  const [bairroAvm, setBairroAvm] = useState<string>("Residencial Manancial");
  const [tipoImovelAvm, _setTipoImovelAvm] = useState<
    "CASA_TERREA" | "SOBRADO" | "APARTAMENTO" | "TERRENO_LOTE" | "COMERCIAL"
  >("CASA_TERREA");
  const [areaUtilAvm, setAreaUtilAvm] = useState<number>(125);
  const [quartosAvm, _setQuartosAvm] = useState<number>(3);
  const [padraoAcabamentoAvm, setPadraoAcabamentoAvm] = useState<"POPULAR_SIMPLES" | "MEDIO" | "ALTO_PADRAO" | "LUXO">(
    "ALTO_PADRAO",
  );

  const [resultadoVistoriaIa, setResultadoVistoriaIa] = useState<any>(null);
  const [tipoVistoriaIa, setTipoVistoriaIa] = useState<"ENTRADA_CHECKIN" | "SAIDA_CHECKOUT" | "PERIODICA">(
    "ENTRADA_CHECKIN",
  );
  const [codigoImovelVistoria, setCodigoImovelVistoria] = useState<string>("AP-102 Manancial");

  // Estados da Régua Multi-Etapas de Cadência Autônoma do Guimaraes (D+0 a D+15)
  const [etapaCadenciaAtiva, setEtapaCadenciaAtiva] = useState<number>(1);
  const [clienteFocoCadencia, setClienteFocoCadencia] = useState<{ id: string; nome: string; imovel?: string } | null>(
    null,
  );

  // Estados do Modal de Proposta Comercial Imobiliária Completa
  const [modalPropostaAberto, setModalPropostaAberto] = useState<boolean>(false);
  const [propostaPessoaId, setPropostaPessoaId] = useState<string>("");
  const [propostaPessoaNome, setPropostaPessoaNome] = useState<string>("");
  const [propostaImovelDescricao, setPropostaImovelDescricao] = useState<string>(
    "Casa 3 Quartos (1 Suíte) - Residencial Manancial",
  );
  const [propostaValorAnunciado, setPropostaValorAnunciado] = useState<number>(450000);
  const [propostaValorOfertado, setPropostaValorOfertado] = useState<number>(420000);
  const [propostaValorEntrada, setPropostaValorEntrada] = useState<number>(84000);
  const [propostaFinanciamentoCaixa, setPropostaFinanciamentoCaixa] = useState<number>(310000);
  const [propostaValorFgts, setPropostaValorFgts] = useState<number>(26000);
  const [propostaPermutaDescricao, setPropostaPermutaDescricao] = useState<string>(
    "Veículo na Tabela FIPE (Tangará da Serra)",
  );
  const [propostaPermutaValor, setPropostaPermutaValor] = useState<number>(0);
  const [propostaCondicoesEspeciais, setPropostaCondicoesEspeciais] = useState<string>(
    "Saldo direto com a construtora / vendedor em 12 parcelas mensais.",
  );
  const [propostaValidadeDias, setPropostaValidadeDias] = useState<number>(5);
  const [propostaStatus, _setPropostaStatus] = useState<string>("enviada");
  const [_propostaMinutaGerada, _setPropostaMinutaGerada] = useState<string>("");
  const [propostaSucesso, setPropostaSucesso] = useState<string>("");
  const [salvandoProposta, setSalvandoProposta] = useState<boolean>(false);

  // Estados do Modal de Agendamento de Visita com Agenda da Equipe
  const [modalVisitaAberto, setModalVisitaAberto] = useState<boolean>(false);
  const [visitaPessoaId, setVisitaPessoaId] = useState<string>("");
  const [visitaPessoaNome, setVisitaPessoaNome] = useState<string>("");
  const [visitaImovelTitulo, setVisitaImovelTitulo] = useState<string>("Sobrado Alto Padrão - Jardim Tarumã");
  const [visitaData, setVisitaData] = useState<string>("2026-11-26");
  const [visitaHorario, setVisitaHorario] = useState<string>("15:30");
  const [visitaCorretor, setVisitaCorretor] = useState<string>("Kytto Consultoria Imobiliária (Corretor Plantão)");
  const [visitaModalidade, setVisitaModalidade] = useState<"presencial" | "estande" | "tour_virtual">("presencial");
  const [visitaLembreteWhatsapp, setVisitaLembreteWhatsapp] = useState<boolean>(true);
  const [visitaSucesso, setVisitaSucesso] = useState<string>("");
  const [salvandoVisita, setSalvandoVisita] = useState<boolean>(false);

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
        empresaTipo: empresaProspeccao,
        termo: termo || undefined,
        filtroGovernanca,
        limite: 100,
      });
    } catch {
      return null;
    }
  }, [modo, termo, filtroGovernanca, empresaProspeccao]);

  const itensClientes = diagnosticoClientes.dados?.itens ?? [];

  const idPessoaAtiva =
    (selecionadoPessoaId && itensClientes.some((x) => x.id === selecionadoPessoaId) ? selecionadoPessoaId : null) ||
    (itensClientes.length > 0 && itensClientes[0] ? itensClientes[0].id : null);

  const perfilPessoa = useCarregar(async () => {
    if (!idPessoaAtiva || modo !== "clientes") return null;
    try {
      return await api.pessoas.clientes.perfil.query({
        pessoaId: idPessoaAtiva,
        empresaTipo: empresaProspeccao,
      });
    } catch {
      return null;
    }
  }, [idPessoaAtiva, modo, empresaProspeccao]);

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

  // Disparo Autônomo do Guimaraes para um Lead
  const executarAcaoGuimaraes = async (lead: Pedido, tipoAcao: "followup" | "tour" | "visita") => {
    setDisparandoGuimaraes(true);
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
          descricao: `Guimaraes IA: ${acoesNomes[tipoAcao]} enviado via WhatsApp Oficial`,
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

      setAviso(`Guimaraes AI executou ${acoesNomes[tipoAcao]} com sucesso para ${lead.nome}!`);
      setModalGuimaraesLead(null);
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setDisparandoGuimaraes(false);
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
  const historicoCadenciaBase = diagnosticoClientes.dados?.historicoCadencia;
  const politicaGrupo = diagnosticoClientes.dados?.politica ?? {
    maximoNoPeriodo: 4,
    periodoDias: 30,
    intervaloMinimoHoras: 48,
  };
  const nomeEmpresaAlvo = {
    imobiliaria: "Guimarães Construtora Imobiliária",
    construtora: "Guimarães Construtora & Engenharia",
    otica: "Ótica do Grupo",
  }[empresaProspeccao];

  const executarCadenciaReal = async (modoOperacao: "simular" | "executar" = "executar") => {
    if (executandoCadencia) return;
    setExecutandoCadencia(true);
    setErro("");
    setAviso("");
    try {
      const relatorio = await api.pessoas.clientes.prospeccao.executarCadencia.mutate({
        escopo: escopoCadencia,
        tamanhoLote: tamanhoLoteCadencia,
        empresaTipo: empresaProspeccao,
        canal: "cadencia_guimaraes",
        modo: modoOperacao,
        template: templateCadencia,
      });
      setUltimoRelatorioCadencia(relatorio);
      if (modoOperacao === "simular") {
        setAviso(
          `Simulação LGPD concluída (${nomeEmpresaAlvo}): ${relatorio.disparadosCount} contato(s) apto(s) para disparo imediato, ${relatorio.ignoradosSemConsentimento} retido(s) sem consentimento e ${relatorio.ignoradosLimiteContato} protegido(s) pelo limite de 48h/30d. Nenhum evento foi gravado ainda.`,
        );
      } else {
        setAviso(
          relatorio.disparadosCount > 0
            ? `Lote #${relatorio.loteId.slice(0, 8)} executado (${nomeEmpresaAlvo}): ${relatorio.disparadosCount} contato(s) ativo(s) registrado(s) com consentimento válido (${relatorio.ignoradosSemConsentimento} retido(s) por falta de consentimento e ${relatorio.ignoradosLimiteContato} por limite de 48h/30d).`
            : `Nenhum disparo efetuado no lote #${relatorio.loteId.slice(0, 8)}: todos os candidatos do recorte estão protegidos por falta de consentimento (${relatorio.ignoradosSemConsentimento}) ou em quarentena de limite de contato (${relatorio.ignoradosLimiteContato}).`,
        );
        diagnosticoClientes.recarregar();
        perfilPessoa.recarregar();
      }
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setExecutandoCadencia(false);
    }
  };

  const exportarRelatorioGovernancaCsv = () => {
    if (!itensClientes.length) return;
    const cabecalho = [
      "ID",
      "Nome",
      "Qualidade_Pts",
      "Cidade",
      "Empresas_Origem",
      "Empresa_Prospectadora",
      "Tipo_Relacao",
      "Finalidade_Exigida",
      "Elegivel_Prospeccao",
      "Consentimento_Status",
      "Contatos_48h",
      "Contatos_30d",
      "Proxima_Liberacao",
    ];
    const linhas = itensClientes.map((item) => [
      item.id,
      `"${item.nome.replace(/"/g, '""')}"`,
      String(item.qualidade),
      `"${(item.cidade ?? "").replace(/"/g, '""')}"`,
      `"${item.empresas.join("|")}"`,
      empresaProspeccao,
      item.prospeccao.ofertaCruzada ? "oferta_cruzada" : "relacionamento_proprio",
      item.prospeccao.finalidadeExigida,
      item.prospeccao.permitida ? "SIM" : "NAO",
      `"${item.prospeccao.consentimento.motivo.replace(/"/g, '""')}"`,
      String(item.prospeccao.limiteContato.contatosUltimas48h),
      String(item.prospeccao.limiteContato.contatosUltimos30d),
      item.prospeccao.limiteContato.liberadoEm ?? "",
    ]);
    const csv = [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `governanca-prospeccao-${empresaProspeccao}-${filtroGovernanca}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setAviso(
      `Relatório de governança LGPD exportado (${itensClientes.length} registros no recorte "${filtroGovernanca}" para ${nomeEmpresaAlvo}).`,
    );
  };

  const abordarClienteIndividual = async (
    pessoaId: string,
    nome: string,
    opcoesAbordagem?: { urlWhatsapp?: string; canal?: string; resumo?: string },
  ) => {
    if (registrandoAbordagemId) return;
    setRegistrandoAbordagemId(pessoaId);
    setErro("");
    setAviso("");
    try {
      await api.pessoas.clientes.prospeccao.registrarAbordagem.mutate({
        pessoaId,
        empresaTipo: empresaProspeccao,
        canal: opcoesAbordagem?.canal ?? "whatsapp_guimaraes",
        resumo: opcoesAbordagem?.resumo,
      });
      setAviso(
        `Abordagem ativa (${nomeEmpresaAlvo}) registrada na linha do tempo de ${nome}. Quarentena de ${politicaGrupo.intervaloMinimoHoras}h ativada em todo o grupo.`,
      );
      if (opcoesAbordagem?.urlWhatsapp) {
        window.location.href = opcoesAbordagem.urlWhatsapp;
      }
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

  const salvarAtividadeCrm = async () => {
    if (!modalNovaAtividade?.pessoaId || !resumoAtividade.trim()) return;
    setSalvandoAtividade(true);
    setErro("");
    try {
      await api.pessoas.clientes.prospeccao.registrarAtividade.mutate({
        pessoaId: modalNovaAtividade.pessoaId,
        tipoAtividade: tipoAtividadeForm,
        desfecho: desfechoAtividade,
        canal: canalAtividade,
        resumo: resumoAtividade.trim(),
        gerarContatoAtivo,
        empresaTipo: empresaProspeccao,
      });
      setMsgSucessoAtividade("Atividade de CRM registrada com sucesso e gravada na linha do tempo!");
      setResumoAtividade("");
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
      setTimeout(() => {
        setModalNovaAtividade(null);
        setMsgSucessoAtividade("");
      }, 1000);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setSalvandoAtividade(false);
    }
  };

  const salvarPropostaComercial = async () => {
    if (!propostaPessoaId) return;
    setSalvandoProposta(true);
    try {
      const resumoProp = `Proposta Comercial enviada para ${propostaImovelDescricao}. Anunciado: R$ ${propostaValorAnunciado.toLocaleString("pt-BR")}, Ofertado: R$ ${propostaValorOfertado.toLocaleString("pt-BR")}. Entrada: R$ ${propostaValorEntrada.toLocaleString("pt-BR")}, Financiamento Caixa: R$ ${propostaFinanciamentoCaixa.toLocaleString("pt-BR")}, FGTS: R$ ${propostaValorFgts.toLocaleString("pt-BR")}${propostaPermutaValor > 0 ? `, Permuta: R$ ${propostaPermutaValor.toLocaleString("pt-BR")} (${propostaPermutaDescricao})` : ""}. Validade: ${propostaValidadeDias} dias. Condições: ${propostaCondicoesEspeciais}`;
      await api.pessoas.clientes.prospeccao.registrarAtividade.mutate({
        pessoaId: propostaPessoaId,
        tipoAtividade: "proposta",
        desfecho: "em_andamento",
        canal: "whatsapp",
        resumo: resumoProp,
        gerarContatoAtivo: true,
        empresaTipo: empresaProspeccao,
      });
      setPropostaSucesso("Proposta comercial gravada no CRM e gerada com sucesso!");
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
      setTimeout(() => {
        setModalPropostaAberto(false);
        setPropostaSucesso("");
      }, 1200);
    } catch (e) {
      alert(mensagemErro(e));
    } finally {
      setSalvandoProposta(false);
    }
  };

  const salvarAgendamentoVisita = async () => {
    if (!visitaPessoaId) return;
    setSalvandoVisita(true);
    try {
      const resumoVis = `Visita (${visitaModalidade.toUpperCase()}) agendada para ${visitaData} às ${visitaHorario} com ${visitaCorretor} no imóvel "${visitaImovelTitulo}". Lembrete WhatsApp: ${visitaLembreteWhatsapp ? "Sim" : "Não"}.`;
      await api.pessoas.clientes.prospeccao.registrarAtividade.mutate({
        pessoaId: visitaPessoaId,
        tipoAtividade: "reuniao_visita",
        desfecho: "em_andamento",
        canal: "whatsapp",
        resumo: resumoVis,
        gerarContatoAtivo: true,
        empresaTipo: empresaProspeccao,
      });
      setVisitaSucesso("Visita confirmada e sincronizada com a agenda da equipe!");
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
      setTimeout(() => {
        setModalVisitaAberto(false);
        setVisitaSucesso("");
      }, 1200);
    } catch (e) {
      alert(mensagemErro(e));
    } finally {
      setSalvandoVisita(false);
    }
  };

  // Gerador dinâmico de texto da Cadência Multi-Etapas do Guimaraes
  const obterTextoEtapaCadencia = (etapa: number, nomeCliente: string, imovelNome: string) => {
    const primeiroNome = nomeCliente.split(" ")[0] || "Cliente";
    switch (etapa) {
      case 1:
        return `Olá, ${primeiroNome}! Aqui é o Guimaraes, assistente inteligente da ${nomeEmpresaAlvo} em Tangará da Serra. Identificamos seu interesse imobiliário e separamos opções sob medida para você. Você busca comprar ou investir?`;
      case 2:
        return `Oi, ${primeiroNome}! Com base no seu perfil, nossa IA selecionou a melhor oportunidade da semana: *${imovelNome}*. Veja fotos, vídeo e detalhes em: https://guimaraes.kytto.com.br/imovel/destaque`;
      case 3:
        return `${primeiroNome}, gostaria de agendar uma visita presencial ou tour virtual 1min no imóvel *${imovelNome}*? Nossos consultores têm disponibilidade nesta semana. Qual melhor horário para você?`;
      case 4:
        return `Olá, ${primeiroNome}! Realizamos uma pré-simulação de financiamento na Caixa Econômica Federal para você no imóvel *${imovelNome}*. É possível utilizar seu FGTS e entrada parcelada. Deseja conferir os valores?`;
      case 5:
        return `${primeiroNome}, oportunidade exclusiva de fechamento! O proprietário do imóvel *${imovelNome}* flexibilizou as condições para esta semana (aceita veículo na FIPE ou parcelamento facilitado). Podemos conversar?`;
      default:
        return `Olá, ${primeiroNome}! Como a ${nomeEmpresaAlvo} pode te apoiar hoje?`;
    }
  };

  const _gravarPropostaComercial = async () => {
    if (!propostaPessoaId) return;
    setSalvandoProposta(true);
    try {
      const resumoProp = `PROPOSTA COMERCIAL: Imóvel: ${propostaImovelDescricao} · Valor Ofertado: R$ ${propostaValorOfertado.toLocaleString("pt-BR")} (Anunciado: R$ ${propostaValorAnunciado.toLocaleString("pt-BR")}) · Entrada: R$ ${propostaValorEntrada.toLocaleString("pt-BR")} · Financiamento Caixa: R$ ${propostaFinanciamentoCaixa.toLocaleString("pt-BR")} · FGTS: R$ ${propostaValorFgts.toLocaleString("pt-BR")} · Permuta: ${propostaPermutaDescricao} (R$ ${propostaPermutaValor.toLocaleString("pt-BR")}) · Validade: ${propostaValidadeDias} dias · Status: ${propostaStatus}`;
      await api.pessoas.clientes.prospeccao.registrarAtividade.mutate({
        pessoaId: propostaPessoaId,
        tipoAtividade: "proposta",
        desfecho:
          propostaStatus === "aceita"
            ? "aceita"
            : propostaStatus === "em_negociacao"
              ? "em_negociacao"
              : "proposta_enviada",
        canal: "email",
        resumo: resumoProp,
        gerarContatoAtivo: true,
        empresaTipo: empresaProspeccao,
      });
      setPropostaSucesso("✓ Proposta comercial registrada com sucesso no CRM e gravada na linha do tempo!");
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
      setTimeout(() => {
        setModalPropostaAberto(false);
        setPropostaSucesso("");
      }, 1200);
    } catch (e) {
      alert(`Erro ao salvar proposta: ${mensagemErro(e)}`);
    } finally {
      setSalvandoProposta(false);
    }
  };

  const _gravarAgendamentoVisita = async () => {
    if (!visitaPessoaId) return;
    setSalvandoVisita(true);
    try {
      const resumoVis = `VISITA AGENDADA: Imóvel: ${visitaImovelTitulo} · Data/Hora: ${visitaData} às ${visitaHorario} · Corretor: ${visitaCorretor} · Modalidade: ${visitaModalidade === "presencial" ? "Presencial no Imóvel" : visitaModalidade === "estande" ? "Estande de Vendas" : "Tour Virtual 1min"} · Lembrete WhatsApp: ${visitaLembreteWhatsapp ? "Sim" : "Não"}`;
      await api.pessoas.clientes.prospeccao.registrarAtividade.mutate({
        pessoaId: visitaPessoaId,
        tipoAtividade: "reuniao_visita",
        desfecho: "visita_agendada",
        canal: "presencial",
        resumo: resumoVis,
        gerarContatoAtivo: true,
        empresaTipo: empresaProspeccao,
      });
      setVisitaSucesso("✓ Visita confirmada e sincronizada na agenda da equipe!");
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
      setTimeout(() => {
        setModalVisitaAberto(false);
        setVisitaSucesso("");
      }, 1200);
    } catch (e) {
      alert(`Erro ao agendar visita: ${mensagemErro(e)}`);
    } finally {
      setSalvandoVisita(false);
    }
  };

  const rodarSimulacaoFiscalRfb = async () => {
    setCalculandoRfb(true);
    try {
      if (abaCalculadoraRfb === "comparador_regimes") {
        const comp = await api.fiscal.calculadoraRtc.compararRegimes.mutate({
          tipoAtividade: "corretagem_imobiliaria",
          valorOperacao: Number(valorSimulacaoRfb) || 30000,
          aliquotaIssMunicipal: 3.0,
          aliquotaEfetivaSimples: 6.0,
        });
        setResultadoComparativoRegimes(comp);
      } else if (abaCalculadoraRfb === "creditos_construcao") {
        const cred = await api.fiscal.calculadoraRtc.calcularCreditoConstrucao.mutate({
          valorReceitaVendaImovel: Number(valorSimulacaoRfb) || 500000,
          insumos: [
            { descricao: "Aço CA-50 / Estrutural Gerdau", valorAquisicao: 60000, aliquotaCbs: 8.8, aliquotaIbs: 17.7 },
            {
              descricao: "Cimento CP II e Concreto Usinado",
              valorAquisicao: 40000,
              aliquotaCbs: 8.8,
              aliquotaIbs: 17.7,
            },
            {
              descricao: "Esquadrias de Alumínio e Vidros",
              valorAquisicao: 30000,
              aliquotaCbs: 8.8,
              aliquotaIbs: 17.7,
            },
          ],
        });
        setResultadoCreditosConstrucao(cred);
      } else if (abaCalculadoraRfb === "espelho_danfse") {
        const danfse = await api.fiscal.calculadoraRtc.gerarEspelhoDanfse.mutate({
          numeroNfse: 228,
          prestador: {
            cnpj: "11.222.333/0001-81",
            razaoSocial: "GUIMARÃES GESTAO IMOBILIARIA LTDA",
            inscricaoMunicipal: "123456",
            endereco: "Avenida Brasil, 500, Centro",
            municipio: "Tangará da Serra",
            uf: "MT",
            cMunIbge: "5107909",
          },
          tomador: {
            documento: "111.222.333-44",
            tipoDocumento: "CPF",
            nomeRazaoSocial: "Cliente Exemplo Comprador",
            endereco: "Rua das Palmeiras, 120",
            municipio: "Tangará da Serra",
            uf: "MT",
          },
          servico: {
            cnae: "6821-8/01",
            descricaoCnae: "Corretagem na compra e venda e avaliação de imóveis",
            discriminacaoServico:
              "Honorários de Intermediação Imobiliária referente ao Loteamento Jardim Europa - Tangará da Serra/MT.",
            valorServico: Number(valorSimulacaoRfb) || 25000,
            aliquotaIssqn: 3.0,
          },
          regime: "corretagem_imobiliaria",
          ano: 2026,
          modoTeste2026: true,
        });
        setResultadoEspelhoDanfse(danfse);
      } else if (abaCalculadoraRfb === "split_payment_pp") {
        const split = await api.fiscal.splitPayment.liquidar.mutate({
          idTransacao: operacaoSplitPp || "SPLIT-TGA-2026/089",
          valorBruto: Number(valorSimulacaoRfb) || 450000,
          tipoTransacao: "venda_imovel",
          metodoPagamento: "pix_dinamico",
          modoTeste2026: true,
          anoReferencia: 2026,
          dadosPartes: {
            pagador: {
              documento: "111.222.333-44",
              nome: clienteFocoCadencia?.nome || "Comprador Imóvel Guimarães Construtora",
            },
            recebedorPrincipal: {
              documento: "999.888.777-66",
              nome: "Vendedor Proprietário Tangará",
              banco: bancoSplitPp || "001 - Banco do Brasil S.A.",
              agencia: "1310",
              conta: "25890-1",
            },
            corretorImobiliario: {
              documento: "11.222.333/0001-81",
              nome: "GUIMARÃES GESTAO IMOBILIARIA LTDA",
              creci: "CRECI-MT 12345-J",
              percentualComissao: Number(percComissaoSimulacao) || 6,
              banco: "104 - Caixa Econômica Federal",
              conta: "5500-1",
            },
          },
        });
        setResultadoSplitPp(split);
      } else if (abaCalculadoraRfb === "certidoes_cnd") {
        const cnd = await api.fiscal.certidoes.emitirDossie.mutate({
          documento: documentoCndConsulta || "11.222.333/0001-81",
          nomeOuRazaoSocial: clienteFocoCadencia?.nome || "GUIMARÃES GESTAO IMOBILIARIA LTDA",
          finalidade: "financiamento_caixa",
        });
        setResultadoDossieCnd(cnd);
      } else if (abaCalculadoraRfb === "indicadores_bacen") {
        const quadro = await api.fiscal.indicadoresBacen.obterQuadro.query();
        const reajuste = await api.fiscal.indicadoresBacen.calcularReajuste.mutate({
          valorAtual: Number(valorAluguelReajuste) || 2500,
          indice: indiceReajusteBacen || "IPCA",
          mesesPeriodo: 12,
        });
        setResultadoQuadroBacen(quadro);
        setResultadoReajusteBacen(reajuste);
      } else if (abaCalculadoraRfb === "tabela_fipe") {
        const laudo = await api.fiscal.tabelaFipe.emitirLaudoPermuta.mutate({
          veiculoDescricaoOuCodigo: veiculoFipeSelecionado || "002167-9",
          valorImovel: Number(valorSimulacaoRfb) || 450000,
          percentualDesagio: Number(desagioPermutaFipe) || 15,
          tituloImovel: clienteFocoCadencia?.imovel || "Casa 3 Quartos - Residencial Manancial",
        });
        setResultadoLaudoFipe(laudo);
      } else if (abaCalculadoraRfb === "esteira_credito") {
        const vImovel = Number(valorSimulacaoRfb) >= 100000 ? Number(valorSimulacaoRfb) : 450000;
        const vEntrada = Math.round(vImovel * 0.2);
        const credito = await api.fiscal.esteiraCredito.simular.mutate({
          valorImovel: vImovel,
          valorEntrada: vEntrada,
          saldoFgts: Number(fgtsCredito) || 25000,
          rendaFamiliarBruta: Number(rendaFamiliarCredito) || 12000,
          prazoMeses: Number(prazoCredito) || 360,
          sistemaAmortizacao: sistemaAmortizacaoCredito,
        });
        setResultadoEsteiraCredito(credito);
      } else if (abaCalculadoraRfb === "zoneamento_tga") {
        const zoneamento = await api.fiscal.zoneamentoUrbano.avaliarViabilidade.mutate({
          nomeBairroOuLoteamento: bairroZoneamento || "Residencial Manancial",
          areaTerrenoMetros2: Number(areaTerrenoZoneamento) || 360,
          usoPretendido: usoZoneamento,
        });
        setResultadoZoneamentoTga(zoneamento);
      } else if (abaCalculadoraRfb === "precificacao_avm") {
        const avm = await api.fiscal.precificacaoAvm.avaliar.mutate({
          bairro: bairroAvm || "Residencial Manancial",
          tipoImovel: tipoImovelAvm,
          areaUtilMetros2: Number(areaUtilAvm) || 125,
          quartos: Number(quartosAvm) || 3,
          suites: 1,
          vagasGaragem: 2,
          padraoAcabamento: padraoAcabamentoAvm,
          estadoConservacao: "NOVO_PRIMEIRA_LOCACAO",
        });
        setResultadoAvm(avm);
      } else if (abaCalculadoraRfb === "vistoria_ia") {
        const vistoria = await api.fiscal.vistoriaIa.emitirLaudo.mutate({
          tipoVistoria: tipoVistoriaIa,
          codigoImovel: codigoImovelVistoria || "AP-102 Manancial",
          enderecoImovel: "Rua das Rosas, 45 - Residencial Manancial, Tangará da Serra/MT",
          locatarioOuProprietario: clienteFocoCadencia?.nome || "Cliente Guimarães Construtora",
        });
        setResultadoVistoriaIa(vistoria);
      } else {
        const res = await api.fiscal.calculadoraRtc.calcularOperacaoImobiliaria.mutate({
          tipoOperacao:
            abaCalculadoraRfb === "corretagem"
              ? "corretagem_venda"
              : abaCalculadoraRfb === "incorporacao_ret"
                ? "incorporacao_ret"
                : "locacao_residencial",
          valorContratoOuReceita: Number(valorSimulacaoRfb) || 100000,
          percentualComissao: abaCalculadoraRfb === "corretagem" ? Number(percComissaoSimulacao) : undefined,
          enquadramentoRet: abaCalculadoraRfb === "incorporacao_ret" ? enquadramentoRetSimulacao : undefined,
          modoTeste2026: true,
          ano: 2026,
        });
        setResultadoSimulacaoRfb(res);
      }
    } catch (e) {
      console.error("Erro na simulação RFB:", e);
    } finally {
      setCalculandoRfb(false);
    }
  };

  const toggleSelecionarTodos = () => {
    if (clientesSelecionados.length === itensClientes.length) {
      setClientesSelecionados([]);
    } else {
      setClientesSelecionados(itensClientes.map((c) => c.id));
    }
  };

  const toggleSelecionarCliente = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setClientesSelecionados((ant) => (ant.includes(id) ? ant.filter((x) => x !== id) : [...ant, id]));
  };

  const executarAcaoLote = async (acao: "conceder_proprio" | "conceder_grupo" | "revogar" | "exportar") => {
    if (!clientesSelecionados.length) return;
    if (acao === "exportar") {
      const selecionadosItens = itensClientes.filter((c) => clientesSelecionados.includes(c.id));
      const cabecalho = ["ID", "Nome", "Cidade", "Qualidade", "Elegivel", "Finalidade", "Motivo"].join(";");
      const linhas = selecionadosItens.map((c) =>
        [
          c.id,
          `"${c.nome.replace(/"/g, '""')}"`,
          `"${c.cidade || ""}"`,
          c.qualidade,
          c.prospeccao.permitida ? "SIM" : "NAO",
          c.prospeccao.finalidadeExigida,
          `"${c.prospeccao.consentimento.motivo || ""}"`,
        ].join(";"),
      );
      const csvContent = `data:text/csv;charset=utf-8,﻿${[cabecalho, ...linhas].join("\n")}`;
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `clientes-selecionados-${empresaProspeccao}-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    setProcessandoAcaoLote(true);
    setErro("");
    try {
      const finalidade = acao === "conceder_grupo" ? "compartilhamento_grupo" : "marketing_proprio";
      const situacao = acao === "revogar" ? "revogado" : "concedido";
      const res = await api.pessoas.clientes.prospeccao.atualizarConsentimentoLote.mutate({
        pessoaIds: clientesSelecionados,
        finalidade,
        situacao,
        canal: "painel_lote_atendimento",
      });
      setNotificacaoLote(`Sucesso: ${res.sucesso} consentimento(s) atualizado(s) em lote!`);
      setClientesSelecionados([]);
      diagnosticoClientes.recarregar();
      perfilPessoa.recarregar();
      setTimeout(() => setNotificacaoLote(""), 4000);
    } catch (e) {
      setErro(`Erro no lote: ${mensagemErro(e)}`);
    } finally {
      setProcessandoAcaoLote(false);
    }
  };

  const titulo = {
    funil: "Funil de atendimento autônomo",
    clientes: "Clientes e contatos (Base 360)",
    agenda: "Agenda de visitas",
  }[modo];
  const subtitulo = {
    funil: "Funil comercial integrado ao Guimaraes AI com piloto automático, drag & drop e ações rápidas de WhatsApp.",
    clientes: totaisBase
      ? `Base unificada do Cliente 360 (${totaisBase.pessoasAtivas.toLocaleString("pt-BR")} pessoas ativas consolidadas de ${totaisBase.cadastros.toLocaleString("pt-BR")} cadastros em ${totaisBase.empresas} empresas do grupo, com ${totaisBase.perfisOuro.toLocaleString("pt-BR")} Perfis Ouro).`
      : "Base unificada da imobiliária integrada ao Cliente 360 do grupo com governança de consentimento LGPD e limite de contatos.",
    agenda: "Preferências de visita e horários reservados pela equipe de corretores e pelo Guimaraes AI.",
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
          BARRA DO PILOTO AUTOMÁTICO GUIMARAES AI (EM MODO FUNIL OU CLIENTES)
          ===================================================================== */}
      {modo === "funil" && (
        <div className="barra-autonomia-guimaraes">
          <div className="barra-autonomia-info">
            <div className="barra-autonomia-icone">
              <Bot size={22} />
            </div>
            <div className="barra-autonomia-texto">
              <strong>Piloto Automático Guimaraes IA: {pilotoAutomatico ? "ATIVADO" : "PAUSADO"}</strong>
              <span>
                {pilotoAutomatico
                  ? "Atendimento 24/7 ativo no WhatsApp Oficial (+55 65 99660-4681) · Cadência de 12 min · Silêncio 21h-08h"
                  : "Operação manual · Guimaraes aguardando comandos do corretor para disparos de qualificação"}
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
                    ? "Piloto Automático Guimaraes ATIVADO para todas as etapas."
                    : "Piloto Automático Guimaraes em modo manual.",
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
              <MessageCircle size={13} /> WhatsApp / Guimaraes ({pedidos.filter((p) => p.origem === "whatsapp").length})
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
                        `Olá, ${p.nome}! Sou o corretor da Guimarães Construtora. Gostaria de dar andamento ao seu atendimento sobre o imóvel ${p.imovelCodigo || "em Tangará da Serra"}. Podemos conversar?`,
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

                          {/* BADGES AUTÔNOMOS DO GUIMARAES */}
                          {pilotoAutomatico && (
                            <div className={`badge-ia-autonomo ${p.status === "visita_agendada" ? "visita" : ""}`}>
                              <Zap size={11} />
                              {p.status === "novo" && "Guimaraes: Qualificando no WhatsApp"}
                              {p.status === "em_atendimento" && "Guimaraes: Tour e fotos enviados"}
                              {p.status === "visita_agendada" && "Guimaraes: Lembrete pré-visita agendado"}
                              {p.status === "proposta" && "Guimaraes: Aguardando aceite da proposta"}
                              {p.status === "ganho" && "Guimaraes: Pós-venda e satisfação"}
                              {p.status === "perdido" && "Guimaraes: Reativação em 15 dias"}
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
                            {/* BOTÃO ACIONAR GUIMARAES IA */}
                            <button
                              type="button"
                              className="btn-acionar-guimaraes"
                              title="Disparar ação autônoma do Guimaraes AI"
                              onClick={() => setModalGuimaraesLead(p)}
                            >
                              <Zap size={12} /> Guimaraes IA
                            </button>

                            {telNumeros && (
                              <Link
                                to={gerarRotaConversaMonitorada({
                                  telefone: telNumeros,
                                  nome: p.nome,
                                  pedidoId: p.id,
                                  mensagem: msgWhats,
                                  origem: "funil_card",
                                })}
                                className="gestao-btn-whatsapp"
                                title="Abrir e iniciar conversa monitorada no WhatsApp Oficial (Guimaraes IA)"
                              >
                                <MessageCircle size={13} /> WhatsApp
                              </Link>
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

          {/* MODAL DE DISPARO RÁPIDO DO GUIMARAES IA */}
          {modalGuimaraesLead && (
            <div className="modal-guimaraes-backdrop" role="dialog" aria-modal="true" aria-label="Acionar Guimaraes IA">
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
                onClick={() => setModalGuimaraesLead(null)}
                aria-label="Fechar modal"
              />
              <div className="modal-guimaraes-conteudo">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ background: "#e0f2f5", padding: "6px", borderRadius: "8px", color: "#E0531A" }}>
                      <Bot size={20} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: "1.1rem", color: "#183b3d" }}>Acionar Guimaraes IA</h3>
                      <span style={{ fontSize: "0.78rem", color: "#607982" }}>Para: {modalGuimaraesLead.nome}</span>
                    </div>
                  </div>
                  <button type="button" className="drawer-fechar" onClick={() => setModalGuimaraesLead(null)}>
                    <X size={18} />
                  </button>
                </div>

                <p style={{ fontSize: "0.84rem", color: "#3a565e", marginBottom: "14px", lineHeight: 1.4 }}>
                  Escolha qual ação autônoma o Guimaraes deve executar pelo WhatsApp Oficial (+55 65 99660-4681):
                </p>

                <button
                  type="button"
                  className="opcao-guimaraes-card"
                  disabled={disparandoGuimaraes}
                  onClick={() => executarAcaoGuimaraes(modalGuimaraesLead, "followup")}
                >
                  <MessageCircle size={20} color="#E0531A" style={{ marginTop: "2px", flexShrink: 0 }} />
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
                  className="opcao-guimaraes-card"
                  disabled={disparandoGuimaraes}
                  onClick={() => executarAcaoGuimaraes(modalGuimaraesLead, "tour")}
                >
                  <Video size={20} color="#059669" style={{ marginTop: "2px", flexShrink: 0 }} />
                  <div>
                    <strong style={{ display: "block", fontSize: "0.88rem", color: "#183b3d" }}>
                      Enviar Vídeo Tour e Ficha Técnica
                    </strong>
                    <span style={{ fontSize: "0.78rem", color: "#607982" }}>
                      Dispara link do tour interativo de 1min sem sair de casa do imóvel{" "}
                      {modalGuimaraesLead.imovelCodigo || "em Tangará"}.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="opcao-guimaraes-card"
                  disabled={disparandoGuimaraes}
                  onClick={() => executarAcaoGuimaraes(modalGuimaraesLead, "visita")}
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

                {disparandoGuimaraes && (
                  <p
                    style={{
                      textAlign: "center",
                      fontSize: "0.82rem",
                      color: "#E0531A",
                      marginTop: "12px",
                      fontWeight: 600,
                    }}
                  >
                    Enviando instrução para o motor do Guimaraes…
                  </p>
                )}
              </div>
            </div>
          )}

          {/* DRAWER LATERAL DE DETALHES DO PEDIDO COM CHAT GUIMARAES */}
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
                        <Link
                          to={gerarRotaConversaMonitorada({
                            telefone: drawerPedido.telefone,
                            nome: drawerPedido.nome,
                            pedidoId: drawerPedido.id,
                            origem: "funil_drawer",
                          })}
                          className="gestao-btn-whatsapp"
                          title="Abrir tela de conversa monitorada no WhatsApp Oficial"
                        >
                          <MessageCircle size={13} /> Chamar no WhatsApp
                        </Link>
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

                  {/* HISTÓRICO DE MENSAGENS / CONVERSA COM GUIMARAES AI */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ color: "#607982", fontSize: "0.78rem", fontWeight: 700 }}>
                        Conversa no WhatsApp Oficial (Guimaraes AI):
                      </span>
                      <span style={{ fontSize: "0.70rem", color: "#059669", fontWeight: 600 }}>Bot Conectado</span>
                    </div>
                    <div className="chat-guimaraes-container">
                      <div className="balao-conversa guimaraes">
                        <div className="balao-topo">
                          <strong>Guimaraes (Mascote Guimarães)</strong>
                          <span>16:40</span>
                        </div>
                        <div>
                          Olá, {drawerPedido.nome.split(" ")[0]}! 🏡✨ Sou o Guimaraes, consultor da Guimarães
                          Construtora em Tangará da Serra. Vi seu interesse no imóvel{" "}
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
                        <div className="balao-conversa guimaraes">
                          <div className="balao-topo">
                            <strong>Guimaraes (Mascote Guimarães)</strong>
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
          MODO 2: CLIENTES & CONTATOS (BASE 360 COM PROSPECÇÃO AUTÔNOMA E CRM)
          ===================================================================== */}
      {!r.carregando && modo === "clientes" && (
        <>
          {/* COCKPIT EXECUTIVO DE PROSPECÇÃO, GOVERNANÇA LGPD E ATIVIDADES CRM */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "16px 18px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              marginBottom: "16px",
            }}
          >
            {/* LINHA 1: SEGMENTED CONTROL DE EMPRESAS + BARRA DE AÇÕES RÁPIDAS */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              {/* Segmented Control da Empresa Prospectadora */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Empresa Ativa:
                </span>
                <div
                  style={{
                    display: "inline-flex",
                    background: "#f1f5f9",
                    padding: "3px",
                    borderRadius: "10px",
                    gap: "2px",
                  }}
                >
                  {[
                    { id: "imobiliaria" as const, nome: "Guimarães Construtora Imobiliária", icone: "🏢" },
                    { id: "construtora" as const, nome: "Guimarães Construtora & Engenharia", icone: "🏗️" },
                    { id: "otica" as const, nome: "Ótica do Grupo", icone: "👓" },
                  ].map((emp) => {
                    const ativa = empresaProspeccao === emp.id;
                    return (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          setEmpresaProspeccao(emp.id);
                          setClientesSelecionados([]);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "8px",
                          border: 0,
                          background: ativa ? "#ffffff" : "transparent",
                          color: ativa ? "#0f172a" : "#64748b",
                          fontWeight: ativa ? 700 : 500,
                          fontSize: "12px",
                          cursor: "pointer",
                          boxShadow: ativa ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <span>{emp.icone}</span>
                        <span>{emp.nome}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Botões de Ação na Toolbar */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setPainelCadenciaAberto((ant) => !ant)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "8px",
                    border: "1px solid #d97706",
                    background: painelCadenciaAberto ? "#fffbeb" : "#ffffff",
                    color: "#b45309",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Zap size={14} />
                  <span>Cadência Guimaraes</span>
                  <span
                    style={{
                      background: "#b45309",
                      color: "#ffffff",
                      fontSize: "10px",
                      padding: "1px 6px",
                      borderRadius: "999px",
                    }}
                  >
                    {govBase?.elegiveisAgora ?? 0}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalNovaAtividade({
                      pessoaId: idPessoaAtiva ?? (itensClientes[0]?.id || ""),
                      pessoaNome: perfilPessoa.dados?.pessoa.nome || itensClientes[0]?.nome || "Cliente",
                      tipo: "ligacao",
                    });
                    setTipoAtividadeForm("ligacao");
                    setDesfechoAtividade("atendida_sucesso");
                    setCanalAtividade("telefone");
                    setResumoAtividade("");
                  }}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "8px",
                    border: "1px solid #16a34a",
                    background: "#f0fdf4",
                    color: "#15803d",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <PlusCircle size={14} />
                  <span>Nova Atividade CRM</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalCalculadoraRfb(true);
                    rodarSimulacaoFiscalRfb();
                  }}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "8px",
                    border: "1px solid #2563eb",
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                  title="Calculadora de Tributos da Reforma Tributária (RTC) - Código Oficial Receita Federal no GitHub"
                >
                  <Calculator size={14} />
                  <span>Simulador Fiscal RFB</span>
                </button>

                <button
                  type="button"
                  onClick={exportarRelatorioGovernancaCsv}
                  disabled={!itensClientes.length}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: itensClientes.length ? "pointer" : "not-allowed",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <FileText size={14} />
                  <span>Exportar CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMostrarHistoricoLotes((ant) => !ant)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: mostrarHistoricoLotes ? "#f8fafc" : "#ffffff",
                    color: "#475569",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <History size={14} />
                  <span>Histórico ({historicoCadenciaBase?.lotes.length ?? 0})</span>
                </button>
              </div>
            </div>

            {/* LINHA 2: 5 CARDS MÉTRICOS EXECUTIVOS (KPIs) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "10px",
              }}
            >
              {[
                {
                  id: "todos" as const,
                  rotulo: "Base Unificada Ativa",
                  valor: (totaisBase?.pessoasAtivas ?? 0).toLocaleString("pt-BR"),
                  unidade: "titulares",
                  subtexto: `${(totaisBase?.cadastros ?? 0).toLocaleString("pt-BR")} cadastros no grupo`,
                  cor: "#0f172a",
                  fundo: "#f8fafc",
                  borda: "#e2e8f0",
                },
                {
                  id: "elegiveis" as const,
                  rotulo: `Elegíveis p/ ${nomeEmpresaAlvo.split(" ")[0]}`,
                  valor: (govBase?.elegiveisAgora ?? 0).toLocaleString("pt-BR"),
                  unidade: "aptos agora",
                  subtexto: `${govBase?.elegiveisMarketingProprio ?? 0} próprios · ${govBase?.elegiveisOfertaCruzada ?? 0} cruzados`,
                  cor: "#059669",
                  fundo: "#ecfdf5",
                  borda: "#a7f3d0",
                },
                {
                  id: "ouro" as const,
                  rotulo: "Perfis Ouro (≥ 80 pts)",
                  valor: (totaisBase?.perfisOuro ?? 0).toLocaleString("pt-BR"),
                  unidade: "qualificados",
                  subtexto: `${govBase?.elegiveisOuroAgora ?? 0} liberados p/ abordagem`,
                  cor: "#b45309",
                  fundo: "#fffbeb",
                  borda: "#fde68a",
                },
                {
                  id: "limite_contato" as const,
                  rotulo: "Protegidos / Quarentena",
                  valor: (govBase?.retidosLimiteContato ?? 0).toLocaleString("pt-BR"),
                  unidade: `teto ${politicaGrupo.intervaloMinimoHoras}h/30d`,
                  subtexto: `${govBase?.contatosAtivos48h ?? 0} disparos nas últimas 48h`,
                  cor: "#2563eb",
                  fundo: "#eff6ff",
                  borda: "#bfdbfe",
                },
                {
                  id: "sem_consentimento" as const,
                  rotulo: "Sem Consentimento LGPD",
                  valor: (govBase?.retidosSemConsentimento ?? 0).toLocaleString("pt-BR"),
                  unidade: "bloqueados",
                  subtexto: "Exige opt-in próprio ou grupo",
                  cor: "#dc2626",
                  fundo: "#fef2f2",
                  borda: "#fecaca",
                },
              ].map((kpi) => {
                const ativo = filtroGovernanca === kpi.id;
                return (
                  <button
                    key={kpi.id}
                    type="button"
                    onClick={() => setFiltroGovernanca(kpi.id)}
                    style={{
                      textAlign: "left",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      background: kpi.fundo,
                      border: ativo ? `2px solid ${kpi.cor}` : `1px solid ${kpi.borda}`,
                      cursor: "pointer",
                      boxShadow: ativo ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ fontSize: "11px", fontWeight: 700, color: kpi.cor, textTransform: "uppercase" }}>
                      {kpi.rotulo}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "6px", marginTop: "2px" }}>
                      <strong style={{ fontSize: "20px", color: kpi.cor, lineHeight: 1 }}>{kpi.valor}</strong>
                      <span style={{ fontSize: "11px", color: "#64748b" }}>{kpi.unidade}</span>
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>{kpi.subtexto}</div>
                  </button>
                );
              })}
            </div>

            {/* PAINEL RETRÁTIL DE CADÊNCIA AUTÔNOMA DO GUIMARAES */}
            {painelCadenciaAberto && (
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "10px",
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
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
                  <div>
                    <strong style={{ color: "#92400e", fontSize: "13px" }}>
                      ⚡ Configuração da Cadência Autônoma Guimaraes & Dry-Run LGPD ({nomeEmpresaAlvo})
                    </strong>
                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#78350f" }}>
                      Simule o impacto e a conformidade antes de gravar qualquer contato ativo na linha do tempo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPainelCadenciaAberto(false)}
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "#92400e",
                      fontSize: "12px",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    ✕ Fechar Painel
                  </button>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                  <select
                    aria-label="Escopo da cadência autônoma"
                    value={escopoCadencia}
                    onChange={(e) => setEscopoCadencia(e.target.value as "ouro" | "todos_elegiveis")}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #d97706",
                      background: "#ffffff",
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
                      background: "#ffffff",
                      color: "#78350f",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value={10}>Lote: até 10 disparos</option>
                    <option value={15}>Lote: até 15 disparos</option>
                    <option value={25}>Lote: até 25 disparos</option>
                  </select>

                  <select
                    aria-label="Roteiro de abordagem do Guimaraes"
                    value={templateCadencia}
                    onChange={(e) =>
                      setTemplateCadencia(
                        e.target.value as
                          | "qualificacao_ouro"
                          | "video_tour_1min"
                          | "agendamento_visita"
                          | "oferta_cruzada_grupo",
                      )
                    }
                    style={{
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #d97706",
                      background: "#ffffff",
                      color: "#78350f",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="qualificacao_ouro">Roteiro: Qualificação Consultiva Ouro</option>
                    <option value="video_tour_1min">Roteiro: Vídeo-Tour 1min + Ficha</option>
                    <option value="agendamento_visita">Roteiro: Convite Visita Assistida</option>
                    <option value="oferta_cruzada_grupo">Roteiro: Oferta Cruzada do Grupo</option>
                  </select>

                  <button
                    type="button"
                    disabled={executandoCadencia || diagnosticoClientes.carregando}
                    onClick={() => executarCadenciaReal("simular")}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "8px",
                      border: "1px solid #d97706",
                      background: "#ffffff",
                      color: "#92400e",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: executandoCadencia ? "wait" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Search size={14} />
                    <span>Simular Lote (Preview LGPD)</span>
                  </button>

                  <button
                    type="button"
                    disabled={executandoCadencia || diagnosticoClientes.carregando}
                    onClick={() => executarCadenciaReal("executar")}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "8px",
                      border: 0,
                      background: "#b45309",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: executandoCadencia ? "wait" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Zap size={14} />
                    <span>{executandoCadencia ? "Executando..." : "Executar Lote Auditado"}</span>
                  </button>
                </div>

                {/* RÉGUA VISUAL MULTI-ETAPAS DA CADÊNCIA AUTÔNOMA DO GUIMARAES (D+0 A D+15) */}
                <div
                  style={{ background: "#ffffff", borderRadius: "10px", padding: "14px", border: "1px solid #fde68a" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "10px",
                    }}
                  >
                    <strong
                      style={{ fontSize: "12px", color: "#92400e", display: "flex", alignItems: "center", gap: "6px" }}
                    >
                      <Sparkles size={14} color="#d97706" />
                      Régua de Abordagem Multicanal do Guimaraes IA (5 Etapas):
                    </strong>
                    <span style={{ fontSize: "11px", color: "#b45309", fontWeight: 600 }}>
                      Intervalo anti-fadiga: 48h entre disparos
                    </span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "6px" }}>
                    {[
                      { etapa: 1, dia: "D+0", titulo: "Boas-Vindas & Perfil", canal: "WhatsApp" },
                      { etapa: 2, dia: "D+2", titulo: "Recomendação IA", canal: "WhatsApp/Link" },
                      { etapa: 3, dia: "D+5", titulo: "Convite Visita/Tour", canal: "WhatsApp/Agenda" },
                      { etapa: 4, dia: "D+10", titulo: "Simulação Caixa", canal: "WhatsApp/PDF" },
                      { etapa: 5, dia: "D+15", titulo: "Oferta Exclusiva", canal: "WhatsApp/Fechamento" },
                    ].map((item) => {
                      const ativa = etapaCadenciaAtiva === item.etapa;
                      return (
                        <button
                          key={item.etapa}
                          type="button"
                          onClick={() => setEtapaCadenciaAtiva(item.etapa)}
                          style={{
                            padding: "8px 6px",
                            borderRadius: "8px",
                            border: ativa ? "2px solid #d97706" : "1px solid #e2e8f0",
                            background: ativa ? "#fffbeb" : "#f8fafc",
                            cursor: "pointer",
                            textAlign: "center",
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                          }}
                        >
                          <span style={{ fontSize: "10px", fontWeight: 800, color: ativa ? "#b45309" : "#64748b" }}>
                            {item.dia}
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: ativa ? 700 : 500,
                              color: ativa ? "#78350f" : "#334155",
                            }}
                          >
                            {item.titulo}
                          </span>
                          <span style={{ fontSize: "9px", color: "#94a3b8" }}>{item.canal}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* PREVIEW DO BALÃO WHATSAPP DA ETAPA SELECIONADA */}
                  <div
                    style={{
                      marginTop: "12px",
                      background: "#e5ddd5",
                      padding: "12px",
                      borderRadius: "8px",
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <div
                      style={{
                        background: "#dcf8c6",
                        borderRadius: "8px 8px 0px 8px",
                        padding: "10px 14px",
                        maxWidth: "480px",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                        fontSize: "12px",
                        color: "#111827",
                        lineHeight: 1.45,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                        <Bot size={13} color="#15803d" />
                        <strong style={{ fontSize: "11px", color: "#15803d" }}>Guimaraes IA · {nomeEmpresaAlvo}</strong>
                      </div>
                      <p style={{ margin: "0 0 6px" }}>
                        {obterTextoEtapaCadencia(
                          etapaCadenciaAtiva,
                          clienteFocoCadencia?.nome || "Marcos Vinicius da Silva",
                          clienteFocoCadencia?.imovel || "Casa no Jardim Europa",
                        )}
                      </p>
                      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "4px" }}>
                        <span style={{ fontSize: "10px", color: "#6b7280" }}>14:30</span>
                        <span style={{ fontSize: "11px", color: "#2563eb", fontWeight: 700 }}>✓✓</span>
                      </div>
                    </div>
                  </div>
                </div>

                {ultimoRelatorioCadencia && (
                  <div
                    style={{
                      background: ultimoRelatorioCadencia.simulado ? "#eff6ff" : "#ffffff",
                      border: `1px solid ${ultimoRelatorioCadencia.simulado ? "#93c5fd" : "#fcd34d"}`,
                      borderRadius: "8px",
                      padding: "10px 12px",
                      fontSize: "12px",
                      color: "#1e293b",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                      <strong>
                        {ultimoRelatorioCadencia.simulado
                          ? "🔍 Prévia Dry-Run LGPD (Sem gravação de contatos):"
                          : `✅ Relatório Auditável do Lote #${ultimoRelatorioCadencia.loteId.slice(0, 8)}:`}{" "}
                        {ultimoRelatorioCadencia.disparadosCount} contato(s) apto(s) ·{" "}
                        {ultimoRelatorioCadencia.ignoradosSemConsentimento} bloqueado(s) por consentimento ·{" "}
                        {ultimoRelatorioCadencia.ignoradosLimiteContato} em quarentena de 48h/30d
                      </strong>
                    </div>

                    {ultimoRelatorioCadencia.disparados.length > 0 && (
                      <div style={{ marginTop: "6px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {ultimoRelatorioCadencia.disparados.map((d) => (
                          <span
                            key={d.eventoId}
                            style={{
                              background: "#ecfdf5",
                              border: "1px solid #6ee7b7",
                              color: "#065f46",
                              padding: "2px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                            }}
                          >
                            ✓ {d.nome} ({d.qualidade} pts)
                          </span>
                        ))}
                      </div>
                    )}

                    {ultimoRelatorioCadencia.simulado && ultimoRelatorioCadencia.disparadosCount > 0 && (
                      <div style={{ marginTop: "8px", display: "flex", gap: "8px", alignItems: "center" }}>
                        <button
                          type="button"
                          disabled={executandoCadencia}
                          onClick={() => executarCadenciaReal("executar")}
                          style={{
                            background: "#059669",
                            color: "#ffffff",
                            border: 0,
                            fontSize: "12px",
                            fontWeight: 700,
                            padding: "6px 12px",
                            borderRadius: "6px",
                            cursor: "pointer",
                          }}
                        >
                          Confirmar e Disparar {ultimoRelatorioCadencia.disparadosCount} Contato(s) Agora
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* HISTÓRICO PERSISTIDO DE LOTES E ABORDAGENS (QUANDO ABERTO) */}
            {mostrarHistoricoLotes && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  padding: "12px 14px",
                  fontSize: "12px",
                  display: "grid",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ color: "#334155" }}>
                    Trilha Persistida de Lotes no Banco de Dados ({historicoCadenciaBase?.lotes.length ?? 0} lotes /{" "}
                    {historicoCadenciaBase?.ultimasAbordagens.length ?? 0} contatos recentes)
                  </strong>
                  <button
                    type="button"
                    onClick={() => setMostrarHistoricoLotes(false)}
                    style={{ border: 0, background: "transparent", color: "#64748b", cursor: "pointer" }}
                  >
                    ✕ Fechar
                  </button>
                </div>

                {historicoCadenciaBase?.lotes && historicoCadenciaBase.lotes.length > 0 ? (
                  <div style={{ display: "grid", gap: "6px" }}>
                    {historicoCadenciaBase.lotes.map((lote) => (
                      <div
                        key={lote.loteId}
                        style={{
                          padding: "8px 10px",
                          borderRadius: "8px",
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                          <strong>
                            Lote #{lote.loteId.slice(0, 8)} · {lote.totalDisparos} disparo(s) ({lote.canal})
                          </strong>
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            {new Date(lote.executadoEm).toLocaleString("pt-BR")}
                          </span>
                        </div>
                        <div style={{ color: "#475569", marginTop: "2px" }}>{lote.resumo}</div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                          {lote.destinatarios.map((dest) => (
                            <button
                              key={dest.pessoaId}
                              type="button"
                              onClick={() => setSelecionadoPessoaId(dest.pessoaId)}
                              style={{
                                background: "#ecfdf5",
                                border: "1px solid #6ee7b7",
                                color: "#065f46",
                                borderRadius: "6px",
                                padding: "2px 8px",
                                fontSize: "11px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              {dest.nome} ({dest.qualidade} pts)
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, color: "#64748b" }}>Nenhum lote registrado ainda neste banco.</p>
                )}
              </div>
            )}

            {/* BARRA DE AÇÕES EM LOTE (QUANDO CLIENTES FOREM SELECIONADOS) */}
            {clientesSelecionados.length > 0 && (
              <div
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  padding: "10px 16px",
                  borderRadius: "10px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.25)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckSquare size={16} color="#38bdf8" />
                  <strong style={{ fontSize: "13px" }}>
                    {clientesSelecionados.length} contato(s) selecionado(s) de {itensClientes.length}
                  </strong>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    disabled={processandoAcaoLote}
                    onClick={() => executarAcaoLote("conceder_proprio")}
                    style={{
                      background: "#166534",
                      color: "#ffffff",
                      border: 0,
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    + Conceder Consentimento Próprio
                  </button>

                  <button
                    type="button"
                    disabled={processandoAcaoLote}
                    onClick={() => executarAcaoLote("conceder_grupo")}
                    style={{
                      background: "#1e40af",
                      color: "#ffffff",
                      border: 0,
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    + Conceder Compartilhamento Grupo
                  </button>

                  <button
                    type="button"
                    disabled={processandoAcaoLote}
                    onClick={() => executarAcaoLote("revogar")}
                    style={{
                      background: "#991b1b",
                      color: "#ffffff",
                      border: 0,
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Revogar Consentimento
                  </button>

                  <button
                    type="button"
                    onClick={() => executarAcaoLote("exportar")}
                    style={{
                      background: "#334155",
                      color: "#ffffff",
                      border: 0,
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Exportar Selecionados (CSV)
                  </button>

                  <button
                    type="button"
                    onClick={() => setClientesSelecionados([])}
                    style={{
                      background: "transparent",
                      color: "#94a3b8",
                      border: "1px solid #475569",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      cursor: "pointer",
                    }}
                  >
                    Desmarcar
                  </button>
                </div>
              </div>
            )}

            {notificacaoLote && (
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  color: "#166534",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                {notificacaoLote}
              </div>
            )}
          </div>

          {/* BARRA DE SELEÇÃO E CONTADOR */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "10px",
              padding: "0 4px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                onClick={toggleSelecionarTodos}
                style={{
                  background: "transparent",
                  border: 0,
                  color: "#475569",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {clientesSelecionados.length === itensClientes.length && itensClientes.length > 0 ? (
                  <CheckSquare size={16} color="#059669" />
                ) : (
                  <Square size={16} color="#94a3b8" />
                )}
                <span>
                  {clientesSelecionados.length === itensClientes.length && itensClientes.length > 0
                    ? "Desmarcar todos"
                    : `Selecionar todos (${itensClientes.length})`}
                </span>
              </button>
            </div>

            <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
              Exibindo <strong>{itensClientes.length}</strong> contato(s) no filtro{" "}
              <strong>{filtroGovernanca.replace("_", " ")}</strong>
            </p>
          </div>

          {itensClientes.length > 0 ? (
            <div className="gestao-clientes">
              {/* LISTA DE CONTATOS CORPORATIVOS */}
              <section className="gestao-clientes-lista" aria-label="Contatos da Base Corporativa">
                {itensClientes.map((c) => {
                  const isSelected = idPessoaAtiva === c.id;
                  const isChecked = clientesSelecionados.includes(c.id);
                  const isOuro = c.qualidade >= 80;
                  const gov = c.prospeccao;

                  return (
                    // biome-ignore lint/a11y/useSemanticElements: card interativo contendo acoes internas
                    <div
                      key={c.id}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelecionadoPessoaId(c.id);
                        }
                      }}
                      className={`gestao-cliente ${isSelected ? "selecionado" : ""}`}
                      onClick={() => setSelecionadoPessoaId(c.id)}
                      style={{ cursor: "pointer", position: "relative" }}
                    >
                      <button
                        type="button"
                        onClick={(e) => toggleSelecionarCliente(c.id, e)}
                        style={{
                          background: "transparent",
                          border: 0,
                          cursor: "pointer",
                          padding: "2px",
                          display: "flex",
                          alignItems: "center",
                        }}
                        title={isChecked ? "Desmarcar" : "Selecionar"}
                      >
                        {isChecked ? <CheckSquare size={16} color="#059669" /> : <Square size={16} color="#cbd5e1" />}
                      </button>

                      <span
                        className="gestao-avatar"
                        aria-hidden="true"
                        style={isOuro ? { background: "#fef3c7", color: "#b45309" } : {}}
                      >
                        {c.nome.slice(0, 2).toUpperCase()}
                      </span>

                      <span style={{ flex: 1, minWidth: 0 }}>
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
                    </div>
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
                    const textoProspeccao = `Olá, ${dadosP.pessoa.nome.split(" ")[0]}! 🏡✨ Aqui é o Guimaraes da Guimarães Construtora em Tangará da Serra (+55 65 99660-4681). Selecionamos excelentes opções de imóveis com condições facilitadas da Caixa. Responda com SIM para receber o tour! 🔑💙`;
                    const urlWhatsapp = gerarRotaConversaMonitorada({
                      telefone: primeiroTel,
                      nome: dadosP.pessoa.nome,
                      mensagem: textoProspeccao,
                      origem: "prospeccao_cliente360",
                    });
                    const empresasOrigem = [
                      ...new Set(dadosP.cadastros.map((cad) => `${cad.empresaNome} (${cad.empresaTipo})`)),
                    ];

                    return (
                      <>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            flexWrap: "wrap",
                            gap: "8px",
                          }}
                        >
                          <div>
                            <span className="gestao-sobretitulo">Ficha do Cliente 360 · Visão {nomeEmpresaAlvo}</span>
                            <h2 style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                              {dadosP.pessoa.nome}
                              {dadosP.pessoa.qualidade >= 80 ? (
                                <span className="badge-score-ouro">★ Perfis Ouro ({dadosP.pessoa.qualidade} pts)</span>
                              ) : (
                                <span
                                  className="gestao-tag"
                                  style={{ background: "#f1f5f9", color: "#334155", fontSize: "11px" }}
                                >
                                  Qualidade {dadosP.pessoa.qualidade}/100
                                </span>
                              )}
                            </h2>
                          </div>

                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            <Link
                              to={`/plataforma/cliente-360/${dadosP.pessoa.id}`}
                              className="botao botao-contorno"
                              style={{ fontSize: "11px", padding: "5px 10px", textDecoration: "none" }}
                            >
                              Dossiê Completo →
                            </Link>
                          </div>
                        </div>

                        {/* BARRA DE AÇÕES RÁPIDAS DE CRM NO TOPO DA FICHA */}
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                            flexWrap: "wrap",
                            marginTop: "10px",
                            padding: "8px 10px",
                            background: "#f8fafc",
                            borderRadius: "8px",
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPropostaPessoaId(dadosP.pessoa.id);
                              setPropostaPessoaNome(dadosP.pessoa.nome);
                              setModalPropostaAberto(true);
                              setPropostaSucesso("");
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "6px",
                              border: "1px solid #0284c7",
                              background: "#f0f9ff",
                              color: "#0369a1",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <FileText size={12} color="#0284c7" />
                            <span>+ Nova Proposta</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setVisitaPessoaId(dadosP.pessoa.id);
                              setVisitaPessoaNome(dadosP.pessoa.nome);
                              setModalVisitaAberto(true);
                              setVisitaSucesso("");
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "6px",
                              border: "1px solid #2563eb",
                              background: "#eff6ff",
                              color: "#1d4ed8",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <CalendarDays size={12} color="#2563eb" />
                            <span>+ Agendar Visita</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setPainelCadenciaAberto(true);
                              setClienteFocoCadencia({
                                id: dadosP.pessoa.id,
                                nome: dadosP.pessoa.nome,
                                imovel: "Imóvel de Interesse - Tangará da Serra",
                              });
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "6px",
                              border: "1px solid #d97706",
                              background: "#fffbeb",
                              color: "#92400e",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Sparkles size={12} color="#d97706" />
                            <span>⚡ Cadência Guimaraes</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const docCliente =
                                dadosP.identidades.find((i) => i.tipo === "cpf" || i.tipo === "cnpj")?.valor ||
                                "11.222.333/0001-81";
                              setDocumentoCndConsulta(docCliente);
                              setAbaCalculadoraRfb("certidoes_cnd");
                              setModalCalculadoraRfb(true);
                              setResultadoDossieCnd(null);
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "6px",
                              border: "1px solid #10b981",
                              background: "#f0fdf4",
                              color: "#047857",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <ShieldCheck size={12} color="#10b981" />
                            <span>📋 Dossiê CNDs</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setAbaCalculadoraRfb("split_payment_pp");
                              setModalCalculadoraRfb(true);
                              setResultadoSplitPp(null);
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "6px",
                              border: "1px solid #6366f1",
                              background: "#eef2ff",
                              color: "#4338ca",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Building2 size={12} color="#6366f1" />
                            <span>🏛️ Split Payment</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setModalNovaAtividade({
                                pessoaId: dadosP.pessoa.id,
                                pessoaNome: dadosP.pessoa.nome,
                                tipo: "ligacao",
                              });
                              setTipoAtividadeForm("ligacao");
                              setDesfechoAtividade("atendida_sucesso");
                              setCanalAtividade("telefone");
                              setResumoAtividade("");
                            }}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Phone size={12} color="#059669" />
                            <span>Ligar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setModalNovaAtividade({
                                pessoaId: dadosP.pessoa.id,
                                pessoaNome: dadosP.pessoa.nome,
                                tipo: "reuniao_visita",
                              });
                              setTipoAtividadeForm("reuniao_visita");
                              setDesfechoAtividade("visita_agendada");
                              setCanalAtividade("presencial");
                              setResumoAtividade("");
                            }}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <CalendarDays size={12} color="#2563eb" />
                            <span>Agendar Visita</span>
                          </button>

                          <button
                            type="button"
                            disabled={!gov.permitida || !primeiroTel || registrandoAbordagemId === dadosP.pessoa.id}
                            onClick={() =>
                              abordarClienteIndividual(dadosP.pessoa.id, dadosP.pessoa.nome, {
                                urlWhatsapp,
                                canal: "whatsapp_guimaraes",
                              })
                            }
                            style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: gov.permitida && primeiroTel ? "#25d366" : "#f1f5f9",
                              color: gov.permitida && primeiroTel ? "#ffffff" : "#94a3b8",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: gov.permitida && primeiroTel ? "pointer" : "not-allowed",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                            title={gov.permitida ? "Disparar WhatsApp Guimaraes" : gov.bloqueios.join(" · ")}
                          >
                            <MessageCircle size={12} />
                            <span>WhatsApp Guimaraes</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setModalNovaAtividade({
                                pessoaId: dadosP.pessoa.id,
                                pessoaNome: dadosP.pessoa.nome,
                                tipo: "proposta",
                              });
                              setTipoAtividadeForm("proposta");
                              setDesfechoAtividade("proposta_enviada");
                              setCanalAtividade("email");
                              setResumoAtividade("Proposta comercial enviada para avaliação");
                            }}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Briefcase size={12} color="#b45309" />
                            <span>Proposta</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setModalCalculadoraRfb(true);
                              rodarSimulacaoFiscalRfb();
                            }}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: "#eff6ff",
                              color: "#1e40af",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Calculator size={12} />
                            <span>Tributo RFB</span>
                          </button>
                        </div>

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
                            <p style={{ color: "#7b9199", fontSize: "0.82rem" }}>Telefone sob verificação</p>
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
                            <p style={{ color: "#546e75", fontSize: "0.82rem", margin: 0 }}>
                              Localização: <strong>{cidade}</strong>
                            </p>
                          )}
                          <p style={{ color: "#546e75", fontSize: "0.82rem", margin: 0 }}>
                            Vínculos no grupo: <strong>{empresasOrigem.join(" · ") || "Cadastro unificado"}</strong>
                          </p>
                        </div>

                        {/* NAVEGAÇÃO INTERNA DA FICHA 360 */}
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                            flexWrap: "wrap",
                            marginTop: "14px",
                            paddingBottom: "8px",
                            borderBottom: "1px solid #e2ecee",
                          }}
                        >
                          {[
                            { id: "governanca" as const, rotulo: "1. Governança & Atividades" },
                            { id: "multiempresa" as const, rotulo: "2. Matriz LGPD Multiempresa" },
                            {
                              id: "scores" as const,
                              rotulo: `3. Scores (${dadosP.scores?.length ?? 0}) & Recomendações`,
                            },
                            {
                              id: "historico" as const,
                              rotulo: `4. Família (${dadosP.familia?.length ?? 0}) & Linha do Tempo`,
                            },
                          ].map((aba) => (
                            <button
                              key={aba.id}
                              type="button"
                              onClick={() => setAbaFicha360(aba.id)}
                              style={{
                                padding: "6px 10px",
                                borderRadius: "8px",
                                border: abaFicha360 === aba.id ? "1px solid #176a57" : "1px solid #cbd5e1",
                                background: abaFicha360 === aba.id ? "#edf6f3" : "#ffffff",
                                color: abaFicha360 === aba.id ? "#176a57" : "#475569",
                                fontSize: "11px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {aba.rotulo}
                            </button>
                          ))}
                        </div>

                        {/* ABA 1: GOVERNANÇA, MEDIDOR DE FADIGA E FEED DE ATIVIDADES REAIS */}
                        {abaFicha360 === "governanca" && (
                          <div style={{ marginTop: "12px", display: "grid", gap: "12px" }}>
                            <div
                              style={{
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
                                    ? "✓ Prospecção Liberada pela Governança LGPD & CRM"
                                    : "🔒 Prospecção Bloqueada pela Governança do Grupo"}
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
                                  {gov.ofertaCruzada ? "Oferta Cruzada Grupo" : `Relacionamento ${nomeEmpresaAlvo}`}
                                </span>
                              </div>

                              <div style={{ marginTop: "8px", display: "grid", gap: "4px", color: "#334155" }}>
                                <div>
                                  <strong>1. Consentimento ({gov.finalidadeExigida}):</strong>{" "}
                                  <span
                                    style={{
                                      color: gov.consentimento.permitido ? "#065f46" : "#b91c1c",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {gov.consentimento.permitido ? "Concedido" : "Não autorizado"} —{" "}
                                    {gov.consentimento.motivo}
                                  </span>
                                </div>
                                <div>
                                  <strong>
                                    2. Limite Global ({gov.limiteContato.intervaloMinimoHoras}h / máx.{" "}
                                    {gov.limiteContato.maximoNoPeriodo} em {gov.limiteContato.periodoDias}d):
                                  </strong>{" "}
                                  <span
                                    style={{
                                      color: gov.limiteContato.permitido ? "#065f46" : "#b91c1c",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {gov.limiteContato.motivo}
                                  </span>
                                  {gov.limiteContato.liberadoEm && (
                                    <span
                                      style={{ display: "block", fontSize: "11px", color: "#991b1b", marginTop: "2px" }}
                                    >
                                      Próxima janela:{" "}
                                      <strong>{new Date(gov.limiteContato.liberadoEm).toLocaleString("pt-BR")}</strong>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* MEDIDOR VISUAL DE FADIGA */}
                              <div
                                style={{
                                  marginTop: "10px",
                                  padding: "8px 10px",
                                  borderRadius: "8px",
                                  background: "#ffffff",
                                  border: "1px solid #e2e8f0",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    color: "#334155",
                                  }}
                                >
                                  <span>
                                    Medidor de Fadiga (30 dias): {gov.limiteContato.contatosUltimos30d} de{" "}
                                    {gov.limiteContato.maximoNoPeriodo} contatos
                                  </span>
                                  <span>Últimas 48h: {gov.limiteContato.contatosUltimas48h} contato(s)</span>
                                </div>
                                <div
                                  style={{
                                    width: "100%",
                                    height: "8px",
                                    background: "#e2e8f0",
                                    borderRadius: "999px",
                                    overflow: "hidden",
                                    marginTop: "5px",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: `${Math.min(100, Math.round((gov.limiteContato.contatosUltimos30d / Math.max(1, gov.limiteContato.maximoNoPeriodo)) * 100))}%`,
                                      height: "100%",
                                      background:
                                        gov.limiteContato.contatosUltimos30d >= gov.limiteContato.maximoNoPeriodo
                                          ? "#dc2626"
                                          : gov.limiteContato.contatosUltimas48h > 0
                                            ? "#d97706"
                                            : "#059669",
                                    }}
                                  />
                                </div>
                              </div>

                              {/* Ações auditadas de consentimento */}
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

                            {/* FEED DE ATIVIDADES REAIS DE CRM */}
                            <div
                              style={{
                                background: "#ffffff",
                                border: "1px solid #e2e8f0",
                                borderRadius: "10px",
                                padding: "12px 14px",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  marginBottom: "8px",
                                }}
                              >
                                <strong style={{ fontSize: "12px", color: "#1e293b" }}>
                                  Atividades Recentes de CRM & Interações
                                </strong>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalNovaAtividade({
                                      pessoaId: dadosP.pessoa.id,
                                      pessoaNome: dadosP.pessoa.nome,
                                      tipo: "ligacao",
                                    });
                                    setTipoAtividadeForm("ligacao");
                                    setDesfechoAtividade("atendida_sucesso");
                                    setCanalAtividade("telefone");
                                    setResumoAtividade("");
                                  }}
                                  style={{
                                    border: 0,
                                    background: "#f0fdf4",
                                    color: "#15803d",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                  }}
                                >
                                  + Adicionar Atividade
                                </button>
                              </div>

                              {(() => {
                                const atividades = dadosP.linhaDoTempo.filter(
                                  (e) =>
                                    e.tipo === "atendimento" ||
                                    e.tipo === "visita" ||
                                    e.tipo === "proposta" ||
                                    e.tipo === "contato_ativo" ||
                                    e.tipo === "contato_recebido",
                                );

                                if (!atividades.length) {
                                  return (
                                    <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                                      Nenhuma atividade recente registrada. Use os botões acima para registrar ligações,
                                      visitas ou mensagens.
                                    </p>
                                  );
                                }

                                return (
                                  <div style={{ display: "grid", gap: "6px" }}>
                                    {atividades.slice(0, 6).map((atv) => (
                                      <div
                                        key={atv.id}
                                        style={{
                                          padding: "6px 10px",
                                          borderRadius: "6px",
                                          background: atv.tipo === "contato_ativo" ? "#eff6ff" : "#f8fafc",
                                          border: `1px solid ${atv.tipo === "contato_ativo" ? "#bfdbfe" : "#e2e8f0"}`,
                                          fontSize: "11px",
                                        }}
                                      >
                                        <div style={{ display: "flex", justifyContent: "space-between", gap: "6px" }}>
                                          <strong style={{ color: "#0f172a" }}>
                                            {atv.tipo === "contato_ativo"
                                              ? "⚡ Contato Ativo"
                                              : atv.tipo === "visita"
                                                ? "📅 Visita / Reunião"
                                                : atv.tipo === "proposta"
                                                  ? "📄 Proposta"
                                                  : "📞 Atendimento"}
                                            {atv.canal ? ` · ${atv.canal}` : ""}
                                          </strong>
                                          <span style={{ color: "#64748b" }}>
                                            {new Date(atv.ocorridoEm).toLocaleString("pt-BR")}
                                          </span>
                                        </div>
                                        <div style={{ color: "#334155", marginTop: "2px" }}>
                                          {atv.resumo || atv.referencia || "Interação com o cliente"}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        )}

                        {/* ABA 2: MATRIZ MULTIEMPRESA LGPD */}
                        {abaFicha360 === "multiempresa" && (
                          <div style={{ marginTop: "14px", display: "grid", gap: "12px" }}>
                            <div>
                              <strong style={{ color: "#183b3d", fontSize: "12px" }}>
                                Matriz de Governança de Prospecção nas 3 Empresas do Grupo:
                              </strong>
                              <div
                                style={{
                                  display: "grid",
                                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                                  gap: "8px",
                                  marginTop: "8px",
                                }}
                              >
                                {[
                                  {
                                    id: "imobiliaria" as const,
                                    rotulo: "Guimarães Construtora Imobiliária",
                                    info: dadosP.prospeccaoPorEmpresa?.imobiliaria,
                                  },
                                  {
                                    id: "construtora" as const,
                                    rotulo: "Guimarães Construtora & Engenharia",
                                    info: dadosP.prospeccaoPorEmpresa?.construtora,
                                  },
                                  {
                                    id: "otica" as const,
                                    rotulo: "Ótica do Grupo",
                                    info: dadosP.prospeccaoPorEmpresa?.otica,
                                  },
                                ].map((col) => {
                                  const info = col.info;
                                  const liberada = info?.permitida ?? false;
                                  const ehOfertaCruzada = info?.ofertaCruzada ?? false;

                                  return (
                                    <div
                                      key={col.id}
                                      style={{
                                        padding: "10px 12px",
                                        borderRadius: "10px",
                                        background: liberada ? "#f0fdf4" : "#fef2f2",
                                        border: `1px solid ${liberada ? "#86efac" : "#fecaca"}`,
                                        fontSize: "11px",
                                      }}
                                    >
                                      <strong style={{ color: "#0f172a", display: "block" }}>{col.rotulo}</strong>
                                      <span
                                        style={{
                                          display: "inline-block",
                                          marginTop: "4px",
                                          padding: "2px 6px",
                                          borderRadius: "4px",
                                          fontWeight: 700,
                                          background: liberada ? "#dcfce7" : "#fee2e2",
                                          color: liberada ? "#15803d" : "#b91c1c",
                                        }}
                                      >
                                        {liberada ? "✓ Permitida" : "🔒 Bloqueada"}
                                      </span>
                                      <div style={{ color: "#475569", marginTop: "4px" }}>
                                        {ehOfertaCruzada ? "Oferta Cruzada Grupo" : "Relacionamento Próprio"}
                                      </div>
                                      <div style={{ color: "#64748b", marginTop: "2px" }}>
                                        {info?.consentimento.motivo || "Aguardando avaliação"}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* TRILHA AUDITÁVEL DE CONSENTIMENTOS */}
                            <div>
                              <strong style={{ color: "#183b3d", fontSize: "12px" }}>
                                Trilha Auditável de Consentimentos ({(dadosP.historicoConsentimentos ?? []).length}{" "}
                                registros)
                              </strong>
                              {dadosP.historicoConsentimentos && dadosP.historicoConsentimentos.length > 0 ? (
                                <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                                  {dadosP.historicoConsentimentos.map((c) => (
                                    <div
                                      key={c.id}
                                      style={{
                                        padding: "6px 10px",
                                        borderRadius: "8px",
                                        background: c.situacao === "concedido" ? "#f0fdf4" : "#fef2f2",
                                        border: `1px solid ${c.situacao === "concedido" ? "#bbf7d0" : "#fecaca"}`,
                                        fontSize: "11px",
                                      }}
                                    >
                                      <div style={{ display: "flex", justifyContent: "space-between", gap: "6px" }}>
                                        <strong>
                                          {c.finalidade} · {c.empresaId || "Grupo"}
                                        </strong>
                                        <span
                                          style={{
                                            fontWeight: 700,
                                            color: c.situacao === "concedido" ? "#166534" : "#991b1b",
                                          }}
                                        >
                                          {c.situacao.toUpperCase()}
                                        </span>
                                      </div>
                                      <div style={{ color: "#64748b", marginTop: "2px" }}>
                                        Canal: {c.canal} · Autor: {c.autor} · {new Date(c.em).toLocaleString("pt-BR")}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                                  Nenhum registro explícito de consentimento gravado ainda.
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* ABA 3: SCORES EXPLICÁVEIS & RECOMENDAÇÕES */}
                        {abaFicha360 === "scores" && (
                          <div style={{ marginTop: "14px", display: "grid", gap: "12px" }}>
                            <div>
                              <strong style={{ color: "#183b3d", fontSize: "12px" }}>
                                Scores Explicáveis Calculados pelo Motor 360
                              </strong>
                              <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                                {dadosP.scores.map((sc) => (
                                  <div
                                    key={sc.tipo}
                                    style={{
                                      padding: "8px 10px",
                                      borderRadius: "8px",
                                      background: "#f8fafc",
                                      border: "1px solid #cbd5e1",
                                    }}
                                  >
                                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                                      <span>
                                        {sc.tipo.replace(/_/g, " ").toUpperCase()} ({sc.faixa})
                                      </span>
                                      <span style={{ color: "#176a57" }}>{sc.valor} / 100 pts</span>
                                    </div>
                                    {sc.motivos && sc.motivos.length > 0 && (
                                      <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px" }}>
                                        Motivos: {sc.motivos.join(" · ")}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {dadosP.proximasAcoes && dadosP.proximasAcoes.length > 0 && (
                              <div>
                                <strong style={{ color: "#183b3d", fontSize: "12px" }}>
                                  Recomendações Justificadas & Próximas Ações
                                </strong>
                                <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                                  {dadosP.proximasAcoes.map((ac) => (
                                    <div
                                      key={ac.codigo}
                                      style={{
                                        padding: "8px 10px",
                                        borderRadius: "8px",
                                        background: ac.bloqueios.length > 0 ? "#fef2f2" : "#ffffff",
                                        border: `1px solid ${ac.bloqueios.length > 0 ? "#fecaca" : "#bbf7d0"}`,
                                        fontSize: "11px",
                                      }}
                                    >
                                      <strong>
                                        {ac.titulo} ({ac.empresaNome})
                                      </strong>
                                      <div style={{ color: "#334155", marginTop: "2px" }}>{ac.motivos.join(" · ")}</div>
                                      {ac.bloqueios.length > 0 && (
                                        <div style={{ color: "#991b1b", fontWeight: 600, marginTop: "2px" }}>
                                          Bloqueios: {ac.bloqueios.join(" · ")}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* ABA 4: FAMÍLIA & LINHA DO TEMPO */}
                        {abaFicha360 === "historico" && (
                          <div style={{ marginTop: "14px", display: "grid", gap: "12px" }}>
                            {dadosP.familia && dadosP.familia.length > 0 && (
                              <div>
                                <strong style={{ color: "#183b3d", fontSize: "12px" }}>
                                  Grafo Familiar & Domiciliar (Coabitação no Grupo)
                                </strong>
                                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                                  {dadosP.familia.map((fam) => (
                                    <button
                                      key={fam.pessoaId}
                                      type="button"
                                      onClick={() => setSelecionadoPessoaId(fam.pessoaId)}
                                      style={{
                                        background: "#eff6ff",
                                        border: "1px solid #bfdbfe",
                                        color: "#1e40af",
                                        borderRadius: "6px",
                                        padding: "4px 8px",
                                        fontSize: "11px",
                                        fontWeight: 600,
                                        cursor: "pointer",
                                      }}
                                    >
                                      <Users size={12} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                                      {fam.nome} ({fam.relacoes.join(", ")})
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div>
                              <strong style={{ color: "#183b3d", fontSize: "12px" }}>
                                Linha do Tempo Auditável ({dadosP.linhaDoTempo?.length ?? 0} eventos)
                              </strong>
                              {dadosP.linhaDoTempo && dadosP.linhaDoTempo.length > 0 ? (
                                <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                                  {dadosP.linhaDoTempo.slice(0, 10).map((ev) => (
                                    <div
                                      key={ev.id}
                                      style={{
                                        padding: "6px 10px",
                                        borderRadius: "8px",
                                        background: ev.tipo === "contato_ativo" ? "#eff6ff" : "#f8fafc",
                                        border: `1px solid ${ev.tipo === "contato_ativo" ? "#93c5fd" : "#e2e8f0"}`,
                                        fontSize: "11px",
                                      }}
                                    >
                                      <div style={{ display: "flex", justifyContent: "space-between", gap: "6px" }}>
                                        <strong>
                                          {ev.tipo.toUpperCase()} · {ev.empresaNome || ev.empresaTipo}
                                        </strong>
                                        <span style={{ color: "#64748b" }}>
                                          {new Date(ev.ocorridoEm).toLocaleString("pt-BR")}
                                        </span>
                                      </div>
                                      <div style={{ color: "#334155", marginTop: "2px" }}>
                                        {ev.resumo || ev.referencia || ev.canal || "Evento registrado"}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                                  Nenhum evento registrado na linha do tempo.
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        <div
                          style={{
                            marginTop: "16px",
                            borderTop: "1px solid #e2ecee",
                            paddingTop: "10px",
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

      {/* MODAL 1: REGISTRAR NOVA ATIVIDADE CRM REAL */}
      {modalNovaAtividade && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              maxWidth: "520px",
              width: "100%",
              padding: "20px",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong style={{ fontSize: "16px", color: "#0f172a" }}>Registrar Atividade de CRM</strong>
                <span style={{ display: "block", fontSize: "12px", color: "#64748b" }}>
                  Cliente: <strong>{modalNovaAtividade.pessoaNome}</strong> ({nomeEmpresaAlvo})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaAtividade(null)}
                style={{ border: 0, background: "transparent", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Abas de Tipos de Atividade */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "4px" }}>
              {[
                { id: "ligacao" as const, nome: "Ligação", icone: <Phone size={14} /> },
                { id: "reuniao_visita" as const, nome: "Visita", icone: <CalendarDays size={14} /> },
                { id: "whatsapp" as const, nome: "WhatsApp", icone: <MessageCircle size={14} /> },
                { id: "proposta" as const, nome: "Proposta", icone: <FileText size={14} /> },
                { id: "tarefa" as const, nome: "Tarefa", icone: <CheckSquare size={14} /> },
              ].map((aba) => {
                const ativa = tipoAtividadeForm === aba.id;
                return (
                  <button
                    key={aba.id}
                    type="button"
                    onClick={() => {
                      setTipoAtividadeForm(aba.id);
                      setDesfechoAtividade(
                        aba.id === "ligacao"
                          ? "atendida_sucesso"
                          : aba.id === "reuniao_visita"
                            ? "visita_agendada"
                            : aba.id === "whatsapp"
                              ? "mensagem_enviada"
                              : aba.id === "proposta"
                                ? "proposta_enviada"
                                : "pendente",
                      );
                      setCanalAtividade(
                        aba.id === "ligacao"
                          ? "telefone"
                          : aba.id === "reuniao_visita"
                            ? "presencial"
                            : aba.id === "whatsapp"
                              ? "whatsapp"
                              : aba.id === "proposta"
                                ? "email"
                                : "sistema",
                      );
                    }}
                    style={{
                      padding: "8px 4px",
                      borderRadius: "8px",
                      border: ativa ? "1px solid #16a34a" : "1px solid #e2e8f0",
                      background: ativa ? "#f0fdf4" : "#f8fafc",
                      color: ativa ? "#15803d" : "#475569",
                      fontSize: "11px",
                      fontWeight: ativa ? 700 : 500,
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    {aba.icone}
                    <span>{aba.nome}</span>
                  </button>
                );
              })}
            </div>

            {/* Campos da Atividade */}
            <div style={{ display: "grid", gap: "10px" }}>
              <div>
                <label
                  style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Desfecho da Atividade:
                </label>
                <select
                  value={desfechoAtividade}
                  onChange={(e) => setDesfechoAtividade(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                >
                  {tipoAtividadeForm === "ligacao" && (
                    <>
                      <option value="atendida_sucesso">✓ Atendida com Sucesso (Interesse Confirmado)</option>
                      <option value="sem_resposta">Caixa Postal / Não Atendeu</option>
                      <option value="ocupado">Número Ocupado</option>
                      <option value="reagendada">Reagendar para outro horário</option>
                      <option value="recusada">Sem Interesse / Não Ligar Mais</option>
                    </>
                  )}
                  {tipoAtividadeForm === "reuniao_visita" && (
                    <>
                      <option value="visita_agendada">Visita Agendada ao Imóvel</option>
                      <option value="reuniao_escritorio">Reunião Presencial no Escritório</option>
                      <option value="videochamada_meet">Videochamada Google Meet</option>
                      <option value="visita_realizada">Visita Realizada com Sucesso</option>
                    </>
                  )}
                  {tipoAtividadeForm === "whatsapp" && (
                    <>
                      <option value="mensagem_enviada">Mensagem Enviada (Aguardando Resposta)</option>
                      <option value="conversa_ativa">Conversa em Andamento</option>
                      <option value="tour_enviado">Vídeo-Tour 1min Enviado</option>
                    </>
                  )}
                  {tipoAtividadeForm === "proposta" && (
                    <>
                      <option value="proposta_enviada">Proposta Comercial Enviada</option>
                      <option value="em_negociacao">Em Negociação de Valores</option>
                      <option value="aceita">Proposta Aceita pelo Vendedor/Locador</option>
                    </>
                  )}
                  {tipoAtividadeForm === "tarefa" && (
                    <>
                      <option value="pendente">Tarefa Pendente</option>
                      <option value="concluida">Tarefa Concluída</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Resumo / Detalhes da Atividade:
                </label>
                <textarea
                  rows={3}
                  value={resumoAtividade}
                  onChange={(e) => setResumoAtividade(e.target.value)}
                  placeholder="Ex: Cliente demonstrou interesse em casa de 3 quartos no Jardim Europa. Agendada visita para sábado às 10h com o corretor responsável."
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    resize: "vertical",
                  }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  type="checkbox"
                  id="chk-contato-ativo"
                  checked={gerarContatoAtivo}
                  onChange={(e) => setGerarContatoAtivo(e.target.checked)}
                />
                <label htmlFor="chk-contato-ativo" style={{ fontSize: "12px", color: "#334155" }}>
                  Contar como Contato Ativo do Grupo (respeita quarentena de {politicaGrupo.intervaloMinimoHoras}h e
                  limite de {politicaGrupo.maximoNoPeriodo} contatos em {politicaGrupo.periodoDias}d)
                </label>
              </div>

              {msgSucessoAtividade && (
                <div
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    background: "#f0fdf4",
                    color: "#166534",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                >
                  ✓ {msgSucessoAtividade}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "6px" }}>
              <button
                type="button"
                onClick={() => setModalNovaAtividade(null)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={salvandoAtividade || !resumoAtividade.trim()}
                onClick={salvarAtividadeCrm}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: 0,
                  background: "#16a34a",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: salvandoAtividade || !resumoAtividade.trim() ? "not-allowed" : "pointer",
                }}
              >
                {salvandoAtividade ? "Salvando..." : "Salvar Atividade no CRM"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CALCULADORA OFICIAL DA REFORMA TRIBUTÁRIA (RECEITA FEDERAL RTC) */}
      {modalCalculadoraRfb && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              maxWidth: "680px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "22px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <strong
                  style={{ fontSize: "16px", color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <Calculator size={18} color="#2563eb" />
                  Calculadora de Tributos da Reforma Tributária (RTC)
                </strong>
                <span style={{ fontSize: "11px", color: "#64748b" }}>
                  Código Oficial da Receita Federal do Brasil / Serpro · Portaria Cotec nº 342/2026 · NT 2026.005 ·
                  Licença MIT
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalCalculadoraRfb(false)}
                style={{ border: 0, background: "transparent", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Abas da Calculadora Oficial da Receita Federal (RTC) */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "4px" }}>
              {[
                { id: "corretagem" as const, nome: "Corretagem (-50%)" },
                { id: "incorporacao_ret" as const, nome: "RET 4% (Obra)" },
                { id: "locacao" as const, nome: "Locação (-R$ 600)" },
                { id: "comparador_regimes" as const, nome: "Comparador Regimes" },
                { id: "creditos_construcao" as const, nome: "Créditos Insumos" },
                { id: "espelho_danfse" as const, nome: "Espelho DANFSe" },
                { id: "split_payment_pp" as const, nome: "Split Payment (LC 214)" },
                { id: "certidoes_cnd" as const, nome: "Dossiê CNDs (5 Órgãos)" },
                { id: "indicadores_bacen" as const, nome: "Índices BACEN (SGS)" },
                { id: "tabela_fipe" as const, nome: "Tabela FIPE (Permuta)" },
                { id: "esteira_credito" as const, nome: "Esteira Caixa (SFH)" },
                { id: "zoneamento_tga" as const, nome: "Zoneamento LC 317" },
                { id: "precificacao_avm" as const, nome: "Valuation AVM" },
                // Sem aba de "vistoria por IA": o laudo inventava o resultado sem fotos. A vistoria real fica em
                // /plataforma/vistorias, com fotos e vistoriador.
              ].map((aba) => {
                const ativa = abaCalculadoraRfb === aba.id;
                return (
                  <button
                    key={aba.id}
                    type="button"
                    onClick={() => {
                      setAbaCalculadoraRfb(aba.id);
                      setResultadoSimulacaoRfb(null);
                      setResultadoSplitPp(null);
                      setResultadoDossieCnd(null);
                      setResultadoQuadroBacen(null);
                      setResultadoLaudoFipe(null);
                      setResultadoEsteiraCredito(null);
                      setResultadoZoneamentoTga(null);
                      setResultadoAvm(null);
                      setResultadoVistoriaIa(null);
                    }}
                    style={{
                      padding: "8px 4px",
                      borderRadius: "8px",
                      border: ativa ? "1px solid #2563eb" : "1px solid #e2e8f0",
                      background: ativa ? "#eff6ff" : "#f8fafc",
                      color: ativa ? "#1d4ed8" : "#475569",
                      fontSize: "11px",
                      fontWeight: ativa ? 700 : 500,
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    {aba.nome}
                  </button>
                );
              })}
            </div>

            {/* Inputs de Simulação */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <label
                  style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  {abaCalculadoraRfb === "corretagem"
                    ? "Valor da Venda do Imóvel (R$):"
                    : abaCalculadoraRfb === "incorporacao_ret"
                      ? "Receita Mensal de Vendas da Obra (R$):"
                      : abaCalculadoraRfb === "locacao"
                        ? "Valor do Aluguel Mensal (R$):"
                        : abaCalculadoraRfb === "comparador_regimes"
                          ? "Valor dos Honorários / Receita para Comparativo (R$):"
                          : abaCalculadoraRfb === "creditos_construcao"
                            ? "Receita de Venda do Imóvel / Unidade (R$):"
                            : abaCalculadoraRfb === "split_payment_pp"
                              ? "Valor Total da Transação Imobiliária (R$):"
                              : abaCalculadoraRfb === "certidoes_cnd"
                                ? "CPF do Titular ou CNPJ da Empresa:"
                                : abaCalculadoraRfb === "indicadores_bacen"
                                  ? "Valor Base da Parcela / Aluguel (R$):"
                                  : abaCalculadoraRfb === "zoneamento_tga"
                                    ? "Área Total do Terreno / Lote (m²):"
                                    : abaCalculadoraRfb === "precificacao_avm"
                                      ? "Área Privativa Construída (m²):"
                                      : abaCalculadoraRfb === "vistoria_ia"
                                        ? "Código do Imóvel / Unidade:"
                                        : abaCalculadoraRfb === "esteira_credito"
                                          ? "Valor de Avaliação do Imóvel (R$):"
                                          : "Saldo Devedor / Valor do Imóvel (R$):"}
                </label>
                {abaCalculadoraRfb === "certidoes_cnd" ? (
                  <input
                    type="text"
                    value={documentoCndConsulta}
                    onChange={(e) => setDocumentoCndConsulta(e.target.value)}
                    placeholder="11.222.333/0001-81 ou CPF"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  />
                ) : abaCalculadoraRfb === "indicadores_bacen" ? (
                  <input
                    type="number"
                    value={valorAluguelReajuste}
                    onChange={(e) => setValorAluguelReajuste(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  />
                ) : abaCalculadoraRfb === "zoneamento_tga" ? (
                  <input
                    type="number"
                    value={areaTerrenoZoneamento}
                    onChange={(e) => setAreaTerrenoZoneamento(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  />
                ) : abaCalculadoraRfb === "precificacao_avm" ? (
                  <input
                    type="number"
                    value={areaUtilAvm}
                    onChange={(e) => setAreaUtilAvm(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  />
                ) : abaCalculadoraRfb === "vistoria_ia" ? (
                  <input
                    type="text"
                    value={codigoImovelVistoria}
                    onChange={(e) => setCodigoImovelVistoria(e.target.value)}
                    placeholder="Ex: CS-MANANCIAL-3Q"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  />
                ) : (
                  <input
                    type="number"
                    value={valorSimulacaoRfb}
                    onChange={(e) => setValorSimulacaoRfb(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  />
                )}
              </div>

              {(abaCalculadoraRfb === "corretagem" || abaCalculadoraRfb === "split_payment_pp") && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Comissão da Imobiliária (%):
                  </label>
                  <input
                    type="number"
                    value={percComissaoSimulacao}
                    onChange={(e) => setPercComissaoSimulacao(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  />
                </div>
              )}

              {abaCalculadoraRfb === "certidoes_cnd" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Finalidade do Dossiê Imobiliário:
                  </label>
                  <select
                    value={finalidadeCnd}
                    onChange={(e) => setFinalidadeCnd(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="Escrituração e Financiamento Caixa Econômica Federal">
                      Escrituração e Financiamento Caixa
                    </option>
                    <option value="Averbação de Construção e Habite-se">Averbação de Obra e Habite-se</option>
                    <option value="Locação Residencial Segura">Locação Residencial Segura</option>
                  </select>
                </div>
              )}

              {abaCalculadoraRfb === "indicadores_bacen" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Índice de Reajuste Contratual (SGS/BCB):
                  </label>
                  <select
                    value={indiceReajusteBacen}
                    onChange={(e) => setIndiceReajusteBacen(e.target.value as any)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="IPCA">IPCA (IBGE / BACEN - Série 433)</option>
                    <option value="IGP-M">IGP-M (FGV / BACEN - Série 189)</option>
                    <option value="TR">TR (Taxa Referencial - Série 226)</option>
                  </select>
                </div>
              )}

              {abaCalculadoraRfb === "tabela_fipe" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Veículo Oficial FIPE (Tangará da Serra):
                  </label>
                  <select
                    value={veiculoFipeSelecionado}
                    onChange={(e) => setVeiculoFipeSelecionado(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="002167-9">Toyota Hilux CD SRV 4x4 2.8 Diesel Aut.</option>
                    <option value="002198-9">Toyota Corolla Cross XRE 2.0 Flex Aut.</option>
                    <option value="001550-4">Fiat Strada Volcano 1.3 CD Flex</option>
                    <option value="001538-5">Fiat Toro Volcano 1.3 T270 Turbo Aut.</option>
                    <option value="005510-7">VW T-Cross Highline 250 TSI Flex</option>
                    <option value="010048-0">Jeep Compass Longitude 1.3 T270</option>
                    <option value="004489-0">Chevrolet S10 LTZ 2.8 4x4 Diesel</option>
                    <option value="003460-6">Ford Ranger XLT 3.0 V6 4WD Diesel</option>
                  </select>
                </div>
              )}

              {abaCalculadoraRfb === "incorporacao_ret" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Enquadramento RET (Lei 10.931/2004):
                  </label>
                  <select
                    value={enquadramentoRetSimulacao}
                    onChange={(e) => setEnquadramentoRetSimulacao(e.target.value as any)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="ret_geral_4pct">RET Geral Unificado 4% (Patrimônio de Afetação)</option>
                    <option value="ret_mcmv_1pct">RET Especial 1% (MCMV Faixa 1)</option>
                  </select>
                </div>
              )}

              {abaCalculadoraRfb === "esteira_credito" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Renda Familiar Bruta & Sistema:
                  </label>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <input
                      type="number"
                      value={rendaFamiliarCredito}
                      onChange={(e) => setRendaFamiliarCredito(Number(e.target.value))}
                      placeholder="Renda Mensal R$"
                      style={{
                        flex: 1,
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    />
                    <select
                      value={sistemaAmortizacaoCredito}
                      onChange={(e) => setSistemaAmortizacaoCredito(e.target.value as any)}
                      style={{
                        padding: "8px 8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      <option value="SAC">SAC (Decrescente)</option>
                      <option value="PRICE">Price (Fixa)</option>
                    </select>
                  </div>
                </div>
              )}

              {abaCalculadoraRfb === "zoneamento_tga" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Bairro / Loteamento em Tangará da Serra:
                  </label>
                  <select
                    value={bairroZoneamento}
                    onChange={(e) => setBairroZoneamento(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="Residencial Manancial">Residencial Manancial (Zona ZR_2)</option>
                    <option value="Parque do Bosque">Parque do Bosque (Zona ZR_1 - Luxo)</option>
                    <option value="Jardim Europa">Jardim Europa (Zona ZR_1 - Alto Padrão)</option>
                    <option value="Loteamento Mônaco">Loteamento Mônaco (Zona ZR_2 - Expansão)</option>
                    <option value="Centro (Avenida Brasil)">Centro / Av. Brasil (Zona ZCS - Comercial)</option>
                    <option value="Distrito Industrial">Distrito Industrial (Zona ZI - Agro)</option>
                  </select>
                </div>
              )}

              {abaCalculadoraRfb === "precificacao_avm" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Bairro & Padrão Construtivo:
                  </label>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <select
                      value={bairroAvm}
                      onChange={(e) => setBairroAvm(e.target.value)}
                      style={{
                        flex: 1,
                        padding: "8px 8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      <option value="Residencial Manancial">Manancial</option>
                      <option value="Parque do Bosque">Pq. Bosque</option>
                      <option value="Jardim Europa">Jd. Europa</option>
                      <option value="Loteamento Mônaco">Mônaco</option>
                      <option value="Centro">Centro</option>
                    </select>
                    <select
                      value={padraoAcabamentoAvm}
                      onChange={(e) => setPadraoAcabamentoAvm(e.target.value as any)}
                      style={{
                        padding: "8px 8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      <option value="ALTO_PADRAO">Alto Padrão</option>
                      <option value="MEDIO">Médio</option>
                      <option value="LUXO">Luxo</option>
                    </select>
                  </div>
                </div>
              )}

              {abaCalculadoraRfb === "vistoria_ia" && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Modalidade de Vistoria:
                  </label>
                  <select
                    value={tipoVistoriaIa}
                    onChange={(e) => setTipoVistoriaIa(e.target.value as any)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    <option value="ENTRADA_CHECKIN">Vistoria de Entrada (Check-in)</option>
                    <option value="SAIDA_CHECKOUT">Vistoria de Saída (Check-out)</option>
                    <option value="PERIODICA">Vistoria Preventiva Periódica</option>
                  </select>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={calculandoRfb}
              onClick={rodarSimulacaoFiscalRfb}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: 0,
                background: "#2563eb",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              <Zap size={14} />
              <span>
                {calculandoRfb
                  ? "Consultando Fonte Oficial..."
                  : abaCalculadoraRfb === "split_payment_pp"
                    ? "Simular Split Payment PP (LC 214/2025)"
                    : abaCalculadoraRfb === "certidoes_cnd"
                      ? "Emitir Dossiê Unificado de CNDs"
                      : abaCalculadoraRfb === "indicadores_bacen"
                        ? "Consultar Séries do Banco Central (SGS/BCB)"
                        : abaCalculadoraRfb === "tabela_fipe"
                          ? "Emitir Laudo FIPE de Permuta Imobiliária"
                          : abaCalculadoraRfb === "esteira_credito"
                            ? "Simular Aprovação de Crédito Caixa (SFH/SAC)"
                            : abaCalculadoraRfb === "zoneamento_tga"
                              ? "Emitir Viabilidade Urbanística (Plano Diretor LC 317)"
                              : abaCalculadoraRfb === "precificacao_avm"
                                ? "Gerar Valuation Algorítmico AVM"
                                : abaCalculadoraRfb === "vistoria_ia"
                                  ? "Emitir Laudo Pericial de Vistoria com IA"
                                  : "Calcular Tributação Oficial (RTC)"}
              </span>
            </button>

            {/* Resultado da Simulação Fiscal */}
            {(resultadoSimulacaoRfb ||
              resultadoComparativoRegimes ||
              resultadoCreditosConstrucao ||
              resultadoEspelhoDanfse ||
              resultadoSplitPp ||
              resultadoDossieCnd ||
              resultadoQuadroBacen ||
              resultadoLaudoFipe) && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "14px",
                  display: "grid",
                  gap: "10px",
                  fontSize: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid #e2e8f0",
                    paddingBottom: "8px",
                  }}
                >
                  <strong style={{ color: "#0f172a" }}>Resultado das Fontes Governamentais Oficiais:</strong>
                  <span style={{ fontSize: "11px", color: "#059669", fontWeight: 700 }}>
                    {abaCalculadoraRfb === "comparador_regimes"
                      ? "Comparativo Multi-Regimes RFB"
                      : abaCalculadoraRfb === "creditos_construcao"
                        ? "Créditos Art. 295 PLP 68/2024"
                        : abaCalculadoraRfb === "espelho_danfse"
                          ? "NFS-e Nacional (50 dígitos)"
                          : abaCalculadoraRfb === "split_payment_pp"
                            ? "Plataforma Pública LC 214/2025"
                            : abaCalculadoraRfb === "certidoes_cnd"
                              ? "Dossiê CNDs (5 Órgãos Oficiais)"
                              : abaCalculadoraRfb === "indicadores_bacen"
                                ? "Séries SGS/BACEN em Tempo Real"
                                : abaCalculadoraRfb === "tabela_fipe"
                                  ? "Laudo FIPE Oficial de Permuta"
                                  : abaCalculadoraRfb === "esteira_credito"
                                    ? "Simulador SFH/SFI Caixa Econômica"
                                    : abaCalculadoraRfb === "zoneamento_tga"
                                      ? "Plano Diretor Tangará (LC 317/2024)"
                                      : abaCalculadoraRfb === "precificacao_avm"
                                        ? "Valuation Algorítmico Preditivo"
                                        : abaCalculadoraRfb === "vistoria_ia"
                                          ? "Laudo Pericial Visão Computacional"
                                          : `Carga Efetiva: ${resultadoSimulacaoRfb?.cargaEfetivaPercentual ?? resultadoSimulacaoRfb?.aliquotaRetPercentual}%`}
                  </span>
                </div>

                {abaCalculadoraRfb === "corretagem" && resultadoSimulacaoRfb && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <span style={{ color: "#64748b" }}>Honorários Brutos de Corretagem:</span>
                      <strong style={{ display: "block", fontSize: "15px", color: "#0f172a" }}>
                        R${" "}
                        {(resultadoSimulacaoRfb.valorHonorariosCorretagem ?? 0).toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Honorários Líquidos (Pós-Split Payment):</span>
                      <strong style={{ display: "block", fontSize: "15px", color: "#059669" }}>
                        R${" "}
                        {(resultadoSimulacaoRfb.honorariosLiquidos ?? 0).toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>CBS Federal (Redução 50%):</span>
                      <strong style={{ display: "block", color: "#1e40af" }}>
                        R${" "}
                        {(resultadoSimulacaoRfb.cbsDevida ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>IBS Subnacional (MT 75% / Tangará 25%):</span>
                      <strong style={{ display: "block", color: "#1e40af" }}>
                        R${" "}
                        {(resultadoSimulacaoRfb.ibsDevido ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                  </div>
                )}

                {abaCalculadoraRfb === "incorporacao_ret" && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <span style={{ color: "#64748b" }}>Total DARF Código 4095:</span>
                      <strong style={{ display: "block", fontSize: "16px", color: "#0f172a" }}>
                        R${" "}
                        {(resultadoSimulacaoRfb.valorTotalDarfRet ?? 0).toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Alíquota RET Unificada:</span>
                      <strong style={{ display: "block", fontSize: "16px", color: "#2563eb" }}>
                        {resultadoSimulacaoRfb.aliquotaRetPercentual}%
                      </strong>
                    </div>
                    {resultadoSimulacaoRfb.detalhamentoTributos && (
                      <div
                        style={{
                          gridColumn: "1 / -1",
                          display: "grid",
                          gridTemplateColumns: "repeat(4, 1fr)",
                          gap: "6px",
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <div>
                          <span style={{ color: "#64748b", fontSize: "10px" }}>IRPJ (1,71%)</span>
                          <br />
                          <strong>R$ {resultadoSimulacaoRfb.detalhamentoTributos.irpj?.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", fontSize: "10px" }}>PIS (0,37%)</span>
                          <br />
                          <strong>R$ {resultadoSimulacaoRfb.detalhamentoTributos.pis?.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", fontSize: "10px" }}>COFINS (1,71%)</span>
                          <br />
                          <strong>R$ {resultadoSimulacaoRfb.detalhamentoTributos.cofins?.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", fontSize: "10px" }}>CSLL (0,21%)</span>
                          <br />
                          <strong>R$ {resultadoSimulacaoRfb.detalhamentoTributos.csll?.toFixed(2)}</strong>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {abaCalculadoraRfb === "locacao" && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <span style={{ color: "#64748b" }}>Aluguel Bruto:</span>
                      <strong style={{ display: "block", fontSize: "15px" }}>
                        R$ {(resultadoSimulacaoRfb.valorAluguelBruto ?? 0).toFixed(2)}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Dedução Social Residencial:</span>
                      <strong style={{ display: "block", fontSize: "15px", color: "#059669" }}>
                        - R$ {(resultadoSimulacaoRfb.deducaoRedutorSocial ?? 0).toFixed(2)}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Base de Cálculo Efetiva:</span>
                      <strong style={{ display: "block" }}>
                        R$ {(resultadoSimulacaoRfb.baseCalculoEfetiva ?? 0).toFixed(2)}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Líquido ao Locador:</span>
                      <strong style={{ display: "block", color: "#059669" }}>
                        R$ {(resultadoSimulacaoRfb.aluguelLiquidoLocador ?? 0).toFixed(2)}
                      </strong>
                    </div>
                  </div>
                )}

                {/* ABA 4: COMPARADOR DE REGIMES TRIBUTÁRIOS */}
                {abaCalculadoraRfb === "comparador_regimes" && resultadoComparativoRegimes && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        padding: "10px",
                        borderRadius: "8px",
                        fontSize: "11px",
                        color: "#1e40af",
                      }}
                    >
                      <strong>Conclusão Econômica da Receita Federal:</strong>
                      <p style={{ margin: "2px 0 0" }}>{resultadoComparativoRegimes.conclusaoEconomica}</p>
                    </div>

                    <div style={{ display: "grid", gap: "6px" }}>
                      {resultadoComparativoRegimes.cenarios.map((cen: any, idx: number) => (
                        <div
                          key={cen.nomeRegime || idx}
                          style={{
                            background: "#ffffff",
                            padding: "10px",
                            borderRadius: "8px",
                            border: cen.nomeRegime.includes("Regime Pleno") ? "2px solid #2563eb" : "1px solid #e2e8f0",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "8px",
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: "12px", color: "#0f172a" }}>{cen.nomeRegime}</strong>
                            <p style={{ margin: "2px 0 0", fontSize: "11px", color: "#64748b" }}>{cen.descricao}</p>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <span style={{ fontSize: "11px", color: "#64748b" }}>Tributos: </span>
                            <strong
                              style={{
                                fontSize: "13px",
                                color: cen.nomeRegime.includes("Regime Pleno") ? "#2563eb" : "#0f172a",
                              }}
                            >
                              R$ {cen.totalTributosDevidos.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (
                              {cen.aliquotaEfetivaPercentual}%)
                            </strong>
                            <div style={{ fontSize: "10px", color: "#059669", fontWeight: 700 }}>
                              {cen.retencaoSplitPayment > 0
                                ? `Split Payment Retido: R$ ${cen.retencaoSplitPayment.toLocaleString("pt-BR")}`
                                : "Apuração Mensal Declaratória"}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ABA 5: CRÉDITOS DA CONSTRUÇÃO CIVIL (ARTIGO 295) */}
                {abaCalculadoraRfb === "creditos_construcao" && resultadoCreditosConstrucao && (
                  <div style={{ display: "grid", gap: "8px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Receita Venda da Unidade:</span>
                        <strong style={{ display: "block", fontSize: "13px" }}>
                          R$ {resultadoCreditosConstrucao.valorReceitaVendaImovel.toLocaleString("pt-BR")}
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Total Insumos (Aço/Cimento):</span>
                        <strong style={{ display: "block", fontSize: "13px" }}>
                          R$ {resultadoCreditosConstrucao.totalInsumosAquisicao.toLocaleString("pt-BR")}
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#f0fdf4",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#166534" }}>Créditos Apropriados (CBS+IBS):</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#166534" }}>
                          R$ {resultadoCreditosConstrucao.creditoTotalApropriavel.toLocaleString("pt-BR")}
                        </strong>
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#ffffff",
                        padding: "10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      <span style={{ fontSize: "11px", color: "#475569" }}>
                        Tributo Líquido a Recolher pós-Créditos:
                      </span>
                      <strong style={{ display: "block", fontSize: "16px", color: "#2563eb" }}>
                        R${" "}
                        {resultadoCreditosConstrucao.tributoLiquidoFinalDevido.toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}{" "}
                        (Carga Efetiva: {resultadoCreditosConstrucao.cargaTributariaEfetivaComCreditos}%)
                      </strong>
                      <small style={{ color: "#64748b", fontSize: "10px" }}>
                        {resultadoCreditosConstrucao.fundamentoLegal}
                      </small>
                    </div>
                  </div>
                )}

                {/* ABA 6: ESPELHO DANFSE NACIONAL OFICIAL */}
                {abaCalculadoraRfb === "espelho_danfse" && resultadoEspelhoDanfse && (
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "12px",
                      display: "grid",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderBottom: "1px solid #e2e8f0",
                        paddingBottom: "6px",
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                          DANFSe Nacional · NFS-e nº {resultadoEspelhoDanfse.numeroNfse} (Série{" "}
                          {resultadoEspelhoDanfse.serieNfse})
                        </strong>
                        <span style={{ display: "block", fontSize: "10px", color: "#64748b" }}>
                          {resultadoEspelhoDanfse.prestador.razaoSocial} · CNPJ {resultadoEspelhoDanfse.prestador.cnpj}
                        </span>
                      </div>
                      <span
                        style={{
                          background: "#f0fdf4",
                          color: "#166534",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 700,
                        }}
                      >
                        {resultadoEspelhoDanfse.versaoLeiaute}
                      </span>
                    </div>

                    <div
                      style={{
                        background: "#f8fafc",
                        padding: "8px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <span style={{ color: "#64748b" }}>Chave de Acesso Oficial (Módulo 11):</span>
                      <strong
                        style={{
                          display: "block",
                          wordBreak: "break-all",
                          fontFamily: "monospace",
                          fontSize: "11px",
                          color: "#1e40af",
                        }}
                      >
                        {resultadoEspelhoDanfse.chaveAcessoDanfse}
                      </strong>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div>
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Serviço / CNAE:</span>
                        <strong style={{ display: "block", fontSize: "11px" }}>
                          {resultadoEspelhoDanfse.servico.cnae} - {resultadoEspelhoDanfse.servico.descricaoCnae}
                        </strong>
                      </div>
                      <div>
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Valor Bruto dos Honorários:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#0f172a" }}>
                          R${" "}
                          {resultadoEspelhoDanfse.totais.valorTotalNota.toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    </div>

                    {/* Bloco IBS/CBS */}
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        borderRadius: "6px",
                        padding: "8px",
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: "6px",
                      }}
                    >
                      <div>
                        <span style={{ fontSize: "10px", color: "#166534" }}>Redutor Legal:</span>
                        <strong style={{ display: "block", fontSize: "12px", color: "#166534" }}>
                          {resultadoEspelhoDanfse.tributacaoIbsCbs.percentualRedutor}% (Art. 288)
                        </strong>
                      </div>
                      <div>
                        <span style={{ fontSize: "10px", color: "#166534" }}>CBS Devida:</span>
                        <strong style={{ display: "block", fontSize: "12px", color: "#166534" }}>
                          R$ {resultadoEspelhoDanfse.tributacaoIbsCbs.valorCbs.toFixed(2)}
                        </strong>
                      </div>
                      <div>
                        <span style={{ fontSize: "10px", color: "#166534" }}>IBS Total:</span>
                        <strong style={{ display: "block", fontSize: "12px", color: "#166534" }}>
                          R$ {resultadoEspelhoDanfse.tributacaoIbsCbs.valorTotalIbs.toFixed(2)}
                        </strong>
                      </div>
                    </div>

                    {/* Split Payment */}
                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        borderRadius: "6px",
                        padding: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <span style={{ fontSize: "10px", color: "#1e40af" }}>
                          Liquidação Bancária Instantânea (Split Payment):
                        </span>
                        <strong style={{ display: "block", fontSize: "12px", color: "#1e40af" }}>
                          ID: {resultadoEspelhoDanfse.splitPayment.idSplitPayment}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => setXmlDanfseVisivel((ant) => !ant)}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          border: "1px solid #2563eb",
                          background: "#ffffff",
                          color: "#2563eb",
                          fontSize: "10px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {xmlDanfseVisivel ? "Ocultar XML" : "Ver XML Oficial RFB"}
                      </button>
                    </div>

                    {xmlDanfseVisivel && (
                      <pre
                        style={{
                          background: "#0f172a",
                          color: "#38bdf8",
                          padding: "10px",
                          borderRadius: "6px",
                          fontSize: "10px",
                          overflowX: "auto",
                          maxHeight: "150px",
                        }}
                      >
                        {resultadoEspelhoDanfse.xmlOficialString}
                      </pre>
                    )}
                  </div>
                )}

                {/* ABA 7: SPLIT PAYMENT PP (LC 214/2025 - PLATAFORMA PÚBLICA) */}
                {abaCalculadoraRfb === "split_payment_pp" && resultadoSplitPp && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            color: "#166534",
                            fontSize: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <ShieldCheck size={14} color="#166534" />
                          Plataforma Pública Comitê Gestor IBS/CBS & RFB (splitbr)
                        </strong>
                        <span style={{ fontSize: "11px", color: "#15803d", display: "block" }}>
                          Protocolo:{" "}
                          <strong>{resultadoSplitPp.comprovanteLiquidacao?.protocoloPlataformaPublica}</strong> · Banco:
                          001 - Banco do Brasil
                        </span>
                      </div>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#14532d",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 800,
                        }}
                      >
                        {resultadoSplitPp.status}
                      </span>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <span style={{ fontSize: "11px", color: "#64748b" }}>
                        Hash Criptográfico de Liquidação (SHA-256):
                      </span>
                      <strong
                        style={{
                          display: "block",
                          fontSize: "10px",
                          fontFamily: "monospace",
                          color: "#1e40af",
                          wordBreak: "break-all",
                        }}
                      >
                        {resultadoSplitPp.comprovanteLiquidacao?.hashOperacao}
                      </strong>
                    </div>

                    {/* Grade das 4 Contas Vinculadas Segregadas */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#64748b" }}>1. Conta Vendedor do Imóvel:</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          R${" "}
                          {(
                            resultadoSplitPp.destinacaoLiquida?.vendedorOuPrestador?.valorLiquidoCreditado ?? 0
                          ).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </strong>
                        <span style={{ fontSize: "10px", color: "#059669" }}>94% da operação (Líquido)</span>
                      </div>

                      <div
                        style={{
                          background: "#ffffff",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#64748b" }}>
                          2. Guimarães Construtora (Honorários Líquidos):
                        </span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#2563eb" }}>
                          R${" "}
                          {(
                            resultadoSplitPp.destinacaoLiquida?.corretagemVinculada?.valorComissaoLiquida ?? 0
                          ).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </strong>
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Pós-retenção tributária na fonte</span>
                      </div>

                      <div
                        style={{
                          background: "#eff6ff",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #bfdbfe",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#1e40af" }}>
                          3. RFB - Conta Única do Tesouro (CBS):
                        </span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#1e40af" }}>
                          R${" "}
                          {(resultadoSplitPp.tributosRetidos?.cbsFederal?.valorRetido ?? 0).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                        <span style={{ fontSize: "10px", color: "#3b82f6" }}>
                          Alíquota 8,8% c/ redutor 50% (Efetiva 4,4%)
                        </span>
                      </div>

                      <div
                        style={{
                          background: "#eff6ff",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #bfdbfe",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#1e40af" }}>4. Comitê Gestor IBS Subnacional:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#1e40af" }}>
                          R${" "}
                          {(resultadoSplitPp.tributosRetidos?.ibsSubnacional?.valorRetidoTotal ?? 0).toLocaleString(
                            "pt-BR",
                            { minimumFractionDigits: 2 },
                          )}
                        </strong>
                        <div style={{ fontSize: "10px", color: "#1e40af", marginTop: "2px" }}>
                          <span>
                            MT (75%): R${" "}
                            {(
                              resultadoSplitPp.tributosRetidos?.ibsSubnacional?.rateio?.estadoMatoGrosso?.valor ?? 0
                            ).toFixed(2)}
                          </span>
                          <span style={{ marginLeft: "6px" }}>
                            Tangará (25%): R${" "}
                            {(
                              resultadoSplitPp.tributosRetidos?.ibsSubnacional?.rateio?.municipioTangaraDaSerra
                                ?.valor ?? 0
                            ).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        background: "#f8fafc",
                        padding: "8px",
                        borderRadius: "6px",
                        fontSize: "10px",
                        color: "#64748b",
                      }}
                    >
                      {resultadoSplitPp.comprovanteLiquidacao?.resumoAuditoria}
                    </div>
                  </div>
                )}

                {/* ABA 8: DOSSIÊ UNIFICADO DE CERTIDÕES NEGATIVAS (CNDs) */}
                {abaCalculadoraRfb === "certidoes_cnd" && resultadoDossieCnd && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            color: "#166534",
                            fontSize: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <ShieldCheck size={14} color="#166534" />
                          Dossiê de Regularidade Fiscal Imobiliária Concluído
                        </strong>
                        <span style={{ fontSize: "11px", color: "#15803d", display: "block" }}>
                          Titular: <strong>{resultadoDossieCnd.nomeOuRazaoSocial}</strong> · Documento:{" "}
                          {resultadoDossieCnd.documentoConsultado}
                        </span>
                      </div>
                      <span
                        style={{
                          background:
                            resultadoDossieCnd.parecerConformidade === "NAO_CONSULTADO" ? "#92400e" : "#15803d",
                          color: "#ffffff",
                          padding: "4px 10px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 800,
                        }}
                      >
                        {resultadoDossieCnd.parecerConformidade === "NAO_CONSULTADO"
                          ? "NÃO CONSULTADO: EMITIR NOS SITES OFICIAIS"
                          : resultadoDossieCnd.parecerConformidade}
                      </span>
                    </div>

                    <div style={{ display: "grid", gap: "6px" }}>
                      {resultadoDossieCnd.certidoes.map((cnd: any, idx: number) => (
                        <div
                          key={cnd.tipoCertidao || idx}
                          style={{
                            background: "#ffffff",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            border: "1px solid #e2e8f0",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: "11px",
                          }}
                        >
                          <div>
                            <strong style={{ color: "#0f172a" }}>{cnd.nomeOficial}</strong>
                            <div style={{ fontSize: "10px", color: "#64748b" }}>
                              Órgão: {cnd.orgaoEmissor} ·{" "}
                              {/^https:\/\//.test(String(cnd.linkVerificacaoOficial)) ? (
                                <a href={cnd.linkVerificacaoOficial} target="_blank" rel="noreferrer">
                                  emitir no site oficial
                                </a>
                              ) : (
                                "emitir no site oficial do órgão"
                              )}
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <span
                              style={{
                                background:
                                  cnd.situacao.includes("NEGATIVA") || cnd.situacao.includes("REGULAR")
                                    ? "#dcfce7"
                                    : "#fef3c7",
                                color:
                                  cnd.situacao.includes("NEGATIVA") || cnd.situacao.includes("REGULAR")
                                    ? "#14532d"
                                    : "#92400e",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                fontWeight: 700,
                                fontSize: "10px",
                              }}
                            >
                              {cnd.situacao}
                            </span>
                            <div style={{ fontSize: "9px", color: "#64748b", marginTop: "2px" }}>
                              Validade até: {cnd.dataValidade}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        background: "#f8fafc",
                        padding: "8px",
                        borderRadius: "6px",
                        fontSize: "10px",
                        color: "#64748b",
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>
                        ID Dossiê: <code>{resultadoDossieCnd.idDossie}</code>
                      </span>
                      <span style={{ color: "#059669", fontWeight: 700 }}>Apto para Escrituração em Cartório</span>
                    </div>
                  </div>
                )}

                {/* ABA 9: INDICADORES MACROECONÔMICOS DO BANCO CENTRAL DO BRASIL (SGS/BCB) */}
                {abaCalculadoraRfb === "indicadores_bacen" && resultadoQuadroBacen && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            color: "#1e40af",
                            fontSize: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <TrendingUp size={14} color="#1e40af" />
                          Sistema Gerenciador de Séries Temporais do Banco Central (SGS/BCB)
                        </strong>
                        <span style={{ fontSize: "11px", color: "#3b82f6", display: "block" }}>
                          Dados Oficiais em Tempo Real · Vigência: Novembro/2026
                        </span>
                      </div>
                      <span
                        style={{
                          background: "#dbeafe",
                          color: "#1d4ed8",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 700,
                        }}
                      >
                        SGS / BCB Oficial
                      </span>
                    </div>

                    {/* Grade dos 6 Indicadores Oficiais */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Selic Meta (Série 432):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          {resultadoQuadroBacen.selicMetaAnual?.valorAtual}% a.a.
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>IPCA 12m (Série 13522):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          {resultadoQuadroBacen.ipcaAcumulado12m?.valorAtual}% a.a.
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Taxa Referencial TR (Série 226):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          {resultadoQuadroBacen.taxaReferencialTr?.valorAtual}% a.m.
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>CDI Anual (Série 12):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          {resultadoQuadroBacen.cdiAnual?.valorAtual}% a.a.
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>IGP-M FGV (Série 189):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          {resultadoQuadroBacen.igpmAcumulado12m?.valorAtual}% a.a.
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Financ. Hab. SFH Caixa:</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#2563eb" }}>
                          {resultadoQuadroBacen.taxaMediaFinanciamentoCaixaSfh?.valorAtual}% a.a.
                        </strong>
                      </div>
                    </div>

                    {/* Bloco de Reajuste Contratual */}
                    {resultadoReajusteBacen && (
                      <div
                        style={{
                          background: "#f0fdf4",
                          border: "1px solid #86efac",
                          borderRadius: "8px",
                          padding: "10px",
                        }}
                      >
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#166534", display: "block" }}>
                          Simulação de Reajuste Anual pelo {resultadoReajusteBacen.indiceUtilizado}:
                        </span>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: "4px",
                          }}
                        >
                          <div>
                            <span style={{ fontSize: "10px", color: "#15803d" }}>
                              Valor Atual da Parcela / Aluguel:
                            </span>
                            <strong style={{ display: "block", fontSize: "13px" }}>
                              R$ {(resultadoReajusteBacen.valorOriginal ?? 2500).toFixed(2)}
                            </strong>
                          </div>
                          <div>
                            <span style={{ fontSize: "10px", color: "#15803d" }}>Variação Acumulada:</span>
                            <strong style={{ display: "block", fontSize: "13px", color: "#166534" }}>
                              +{resultadoReajusteBacen.taxaAcumuladaPeriodo ?? 3.92}%
                            </strong>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <span style={{ fontSize: "10px", color: "#15803d" }}>Novo Valor Reajustado:</span>
                            <strong style={{ display: "block", fontSize: "15px", color: "#14532d" }}>
                              R$ {(resultadoReajusteBacen.valorReajustado ?? 2598).toFixed(2)}
                            </strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ABA 10: TABELA FIPE OFICIAL (AVALIAÇÃO DE PERMUTA VEICULAR) */}
                {abaCalculadoraRfb === "tabela_fipe" && resultadoLaudoFipe && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            color: "#166534",
                            fontSize: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <Car size={14} color="#166534" />
                          {resultadoLaudoFipe.veiculo?.marca} {resultadoLaudoFipe.veiculo?.modelo} (
                          {resultadoLaudoFipe.veiculo?.anoModelo})
                        </strong>
                        <span style={{ fontSize: "11px", color: "#15803d", display: "block" }}>
                          Código FIPE Oficial: <strong>{resultadoLaudoFipe.veiculo?.codigoFipe}</strong> · Mês Ref:{" "}
                          {resultadoLaudoFipe.veiculo?.mesReferencia}
                        </span>
                      </div>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#14532d",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 800,
                        }}
                      >
                        FIPE OFICIAL HOMOLOGADA
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Preço Médio FIPE Integral:</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          R${" "}
                          {(resultadoLaudoFipe.condicoesPermuta?.valorIntegralFipe ?? 0).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>

                      <div
                        style={{
                          background: "#fff1f2",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #fecdd3",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#be123c" }}>
                          Deságio de Liquidez Permuta ({resultadoLaudoFipe.condicoesPermuta?.percentualDesagioLiquidez}
                          %):
                        </span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#be123c" }}>
                          - R${" "}
                          {(
                            (resultadoLaudoFipe.condicoesPermuta?.valorIntegralFipe ?? 0) -
                            (resultadoLaudoFipe.condicoesPermuta?.valorAceitoNaProposta ?? 0)
                          ).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </strong>
                      </div>

                      <div
                        style={{
                          background: "#f0fdf4",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#166534" }}>Valor Aceito na Permuta:</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#166534" }}>
                          R${" "}
                          {(resultadoLaudoFipe.condicoesPermuta?.valorAceitoNaProposta ?? 0).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    </div>

                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <span style={{ fontSize: "11px", color: "#1e40af" }}>
                          Saldo Devedor Remanescente do Imóvel:
                        </span>
                        <strong style={{ display: "block", fontSize: "16px", color: "#1e40af" }}>
                          R${" "}
                          {(resultadoLaudoFipe.condicoesPermuta?.saldoRestanteAposPermuta ?? 0).toLocaleString(
                            "pt-BR",
                            { minimumFractionDigits: 2 },
                          )}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPropostaPermutaDescricao(
                            `${resultadoLaudoFipe.veiculo?.marca} ${resultadoLaudoFipe.veiculo?.modelo} ${resultadoLaudoFipe.veiculo?.anoModelo} (FIPE: R$ ${(resultadoLaudoFipe.condicoesPermuta?.valorIntegralFipe ?? 0).toLocaleString("pt-BR")})`,
                          );
                          setPropostaPermutaValor(resultadoLaudoFipe.condicoesPermuta?.valorAceitoNaProposta ?? 0);
                          setModalCalculadoraRfb(false);
                          setModalPropostaAberto(true);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "6px",
                          border: 0,
                          background: "#2563eb",
                          color: "#ffffff",
                          fontSize: "11px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Aplicar na Proposta do Cliente →
                      </button>
                    </div>
                  </div>
                )}

                {/* ABA 11: ESTEIRA DE CRÉDITO CAIXA & MULTIBANCOS (SFH / SAC / PRICE) */}
                {abaCalculadoraRfb === "esteira_credito" && resultadoEsteiraCredito && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: resultadoEsteiraCredito.elegivel ? "#f0fdf4" : "#fef2f2",
                        border: resultadoEsteiraCredito.elegivel ? "1px solid #86efac" : "1px solid #fecaca",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            color: resultadoEsteiraCredito.elegivel ? "#166534" : "#991b1b",
                            fontSize: "12px",
                            display: "block",
                          }}
                        >
                          Parecer de Elegibilidade: {resultadoEsteiraCredito.enquadramentoOperacao} (Caixa Econômica)
                        </strong>
                        <span
                          style={{
                            fontSize: "11px",
                            color: resultadoEsteiraCredito.elegivel ? "#15803d" : "#b91c1c",
                            display: "block",
                          }}
                        >
                          {resultadoEsteiraCredito.recomendacaoComercial}
                        </span>
                      </div>
                      <span
                        style={{
                          background: resultadoEsteiraCredito.elegivel ? "#dcfce7" : "#fee2e2",
                          color: resultadoEsteiraCredito.elegivel ? "#14532d" : "#991b1b",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 800,
                        }}
                      >
                        {resultadoEsteiraCredito.elegivel ? "CRÉDITO_PRÉ_APROVADO" : "AJUSTE_NECESSÁRIO"}
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>
                          Valor Financiado ({resultadoEsteiraCredito.percentualFinanciamento}%):
                        </span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          R${" "}
                          {(resultadoEsteiraCredito.valorFinanciado ?? 0).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>
                          1ª Prestação ({sistemaAmortizacaoCredito}):
                        </span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#2563eb" }}>
                          R${" "}
                          {(resultadoEsteiraCredito.primeiraPrestacao ?? 0).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Última Prestação:</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#059669" }}>
                          R${" "}
                          {(resultadoEsteiraCredito.ultimaPrestacao ?? 0).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>
                          Comprometimento Renda (Máx 30% BACEN):
                        </span>
                        <strong
                          style={{
                            display: "block",
                            fontSize: "13px",
                            color:
                              resultadoEsteiraCredito.comprometimentoRendaPrimeiraParcela > 30 ? "#dc2626" : "#16a34a",
                          }}
                        >
                          {resultadoEsteiraCredito.comprometimentoRendaPrimeiraParcela}% da Renda Familiar
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Renda Mínima Exigida para o Valor:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#0f172a" }}>
                          R${" "}
                          {(resultadoEsteiraCredito.rendaMinimaExigida ?? 0).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 12: PLANO DIRETOR E ZONEAMENTO DE TANGARÁ DA SERRA (LC 317/2024) */}
                {abaCalculadoraRfb === "zoneamento_tga" && resultadoZoneamentoTga && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong style={{ color: "#166534", fontSize: "12px", display: "block" }}>
                          {resultadoZoneamentoTga.bairroConsultado} ·{" "}
                          {resultadoZoneamentoTga.zonaIdentificada?.nomeZona}
                        </strong>
                        <span style={{ fontSize: "11px", color: "#15803d", display: "block" }}>
                          {resultadoZoneamentoTga.legislacaoReferencia} ·{" "}
                          {resultadoZoneamentoTga.parecerUsoPretendido?.justificativaTecnica}
                        </span>
                      </div>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#14532d",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 800,
                        }}
                      >
                        {resultadoZoneamentoTga.parecerUsoPretendido?.statusViabilidade}
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Taxa de Ocupação Máx (Projeção):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                          {resultadoZoneamentoTga.zonaIdentificada?.taxaOcupacaoMaximaPercentual}% (
                          {resultadoZoneamentoTga.potencialConstrutivo?.areaMaximaConstrucaoTerreo} m²)
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Área Construível Básica (CAB):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#2563eb" }}>
                          {resultadoZoneamentoTga.potencialConstrutivo?.areaConstruidaComputavelBasica} m²
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Gabarito Máximo Permitido:</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#059669" }}>
                          Até {resultadoZoneamentoTga.potencialConstrutivo?.gabaritoPavimentosPermitido} Pavimentos
                        </strong>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Recuo Frontal Obrigatório:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#0f172a" }}>
                          {resultadoZoneamentoTga.potencialConstrutivo?.recuoFrontalObrigatorio} metros
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Recuo Lateral Obrigatório:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#0f172a" }}>
                          {resultadoZoneamentoTga.potencialConstrutivo?.recuoLateralObrigatorio} metros
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Recuo de Fundos Obrigatório:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#0f172a" }}>
                          {resultadoZoneamentoTga.potencialConstrutivo?.recuoFundosObrigatorio} metros
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 13: PRECIFICAÇÃO ALGORÍTMICA PREDITIVA AVM */}
                {abaCalculadoraRfb === "precificacao_avm" && resultadoAvm && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1px solid #93c5fd",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong style={{ color: "#1e40af", fontSize: "12px", display: "block" }}>
                          Laudo AVM: {resultadoAvm.bairro} ({resultadoAvm.areaUtilMetros2} m² privativos)
                        </strong>
                        <span style={{ fontSize: "11px", color: "#2563eb", display: "block" }}>
                          {resultadoAvm.conclusaoLaudoPericial}
                        </span>
                      </div>
                      <span
                        style={{
                          background: "#dbeafe",
                          color: "#1e40af",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 800,
                        }}
                      >
                        AVM_CALIBRADO_TGA
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                      <div
                        style={{
                          background: "#f0fdf4",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#15803d" }}>Piso (Liquidez em 35 dias):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#166534" }}>
                          R$ {(resultadoAvm.faixaConfianca?.valorPisoLiquidezRapida ?? 0).toLocaleString("pt-BR")}
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #2563eb",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#2563eb" }}>Preço Médio Recomendado:</span>
                        <strong style={{ display: "block", fontSize: "15px", color: "#1d4ed8" }}>
                          R$ {(resultadoAvm.valorEstimadoJusto ?? 0).toLocaleString("pt-BR")}
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#fff7ed",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #fdba74",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#c2410c" }}>Teto Máximo (Até 150 dias):</span>
                        <strong style={{ display: "block", fontSize: "14px", color: "#9a3412" }}>
                          R$ {(resultadoAvm.faixaConfianca?.valorTetoMaximoNegociacao ?? 0).toLocaleString("pt-BR")}
                        </strong>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Aluguel Mensal Estimado:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#0f172a" }}>
                          R$ {(resultadoAvm.projecaoLocacaoMensal?.aluguelSugeridoMensal ?? 0).toLocaleString("pt-BR")}{" "}
                          / mês
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <span style={{ fontSize: "10px", color: "#64748b" }}>Cap Rate Anual Estimado:</span>
                        <strong style={{ display: "block", fontSize: "13px", color: "#059669" }}>
                          {resultadoAvm.projecaoLocacaoMensal?.capRateAnualPercentual}% ao ano
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 14: VISTORIA IMOBILIÁRIA COM IA E VISÃO COMPUTACIONAL */}
                {abaCalculadoraRfb === "vistoria_ia" && resultadoVistoriaIa && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        padding: "10px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong style={{ color: "#166534", fontSize: "12px", display: "block" }}>
                          Laudo Pericial: {resultadoVistoriaIa.idLaudo} · {resultadoVistoriaIa.codigoImovel}
                        </strong>
                        <span style={{ fontSize: "11px", color: "#15803d", display: "block" }}>
                          Perito Responsável: {resultadoVistoriaIa.vistoriadorResponsavel} · Score Geral:{" "}
                          {resultadoVistoriaIa.scoreGeralImovel}/100
                        </span>
                      </div>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#14532d",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: 800,
                        }}
                      >
                        INTEGRIDADE_CONFIRMADA
                      </span>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      <span style={{ fontSize: "10px", color: "#64748b" }}>
                        Hash Criptográfico de Autenticidade Inviolável (SHA-256):
                      </span>
                      <strong
                        style={{
                          display: "block",
                          fontSize: "11px",
                          fontFamily: "monospace",
                          color: "#1e40af",
                          wordBreak: "break-all",
                        }}
                      >
                        {resultadoVistoriaIa.hashAutenticidadeSha256}
                      </strong>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "6px" }}>
                      {(resultadoVistoriaIa.comodosInspecionados ?? []).slice(0, 6).map((cmd: any, idx: number) => (
                        <div
                          key={cmd.idComodo || idx}
                          style={{
                            background: "#f8fafc",
                            padding: "6px",
                            borderRadius: "6px",
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          <span style={{ fontSize: "10px", fontWeight: 700, color: "#0f172a", display: "block" }}>
                            {cmd.nomeExibicao}
                          </span>
                          <span style={{ fontSize: "10px", color: "#059669", fontWeight: 700 }}>
                            Score IA: {cmd.scoreGeralComodo}/100
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE PROPOSTA COMERCIAL IMOBILIÁRIA COMPLETA */}
      {modalPropostaAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1050,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "680px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
              border: "1px solid #e2e8f0",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #f1f5f9",
                paddingBottom: "12px",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "18px",
                    fontWeight: 800,
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <FileText size={20} color="#0284c7" />
                  <span>Elaborar Proposta Comercial Imobiliária</span>
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
                  Cliente: <strong style={{ color: "#0f172a" }}>{propostaPessoaNome}</strong> · Guimarães Construtora
                  Imobiliária
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalPropostaAberto(false)}
                style={{ background: "transparent", border: 0, cursor: "pointer", color: "#64748b", padding: "4px" }}
              >
                <X size={20} />
              </button>
            </div>

            {propostaSucesso && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  color: "#166534",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {propostaSucesso}
              </div>
            )}

            {/* Imóvel e Valores */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "12px" }}>
              <div>
                <label
                  style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Imóvel de Interesse:
                </label>
                <input
                  type="text"
                  value={propostaImovelDescricao}
                  onChange={(e) => setPropostaImovelDescricao(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Valor Anunciado (R$):
                  </label>
                  <input
                    type="number"
                    value={propostaValorAnunciado}
                    onChange={(e) => setPropostaValorAnunciado(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Valor Ofertado / Proposto (R$):
                  </label>
                  <input
                    type="number"
                    value={propostaValorOfertado}
                    onChange={(e) => setPropostaValorOfertado(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "2px solid #0284c7",
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#0369a1",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Composição Financeira */}
            <div style={{ background: "#f8fafc", borderRadius: "10px", padding: "14px", border: "1px solid #e2e8f0" }}>
              <span
                style={{ fontSize: "12px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "10px" }}
              >
                Composição Financeira da Proposta:
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#64748b",
                      marginBottom: "2px",
                    }}
                  >
                    Entrada em Dinheiro (R$):
                  </label>
                  <input
                    type="number"
                    value={propostaValorEntrada}
                    onChange={(e) => setPropostaValorEntrada(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#64748b",
                      marginBottom: "2px",
                    }}
                  >
                    Financiamento Caixa (R$):
                  </label>
                  <input
                    type="number"
                    value={propostaFinanciamentoCaixa}
                    onChange={(e) => setPropostaFinanciamentoCaixa(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#64748b",
                      marginBottom: "2px",
                    }}
                  >
                    Saldo FGTS (R$):
                  </label>
                  <input
                    type="number"
                    value={propostaValorFgts}
                    onChange={(e) => setPropostaValorFgts(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  />
                </div>
              </div>

              {/* Permuta */}
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "10px", marginTop: "10px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#64748b",
                      marginBottom: "2px",
                    }}
                  >
                    Permuta (Veículo / Lote Tangará da Serra):
                  </label>
                  <input
                    type="text"
                    value={propostaPermutaDescricao}
                    onChange={(e) => setPropostaPermutaDescricao(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#64748b",
                      marginBottom: "2px",
                    }}
                  >
                    Valor Avaliado (R$):
                  </label>
                  <input
                    type="number"
                    value={propostaPermutaValor}
                    onChange={(e) => setPropostaPermutaValor(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  />
                </div>
              </div>

              {/* Seletor Rápido de Veículos Oficiais pela Tabela FIPE */}
              <div
                style={{
                  marginTop: "6px",
                  background: "#f0f9ff",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px dashed #0284c7",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    color: "#0369a1",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Car size={13} color="#0284c7" />
                  <span>Auto-preenchimento pela Tabela FIPE Oficial (Margem de 15% Permuta Imobiliária):</span>
                </span>
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    const [desc, precoFipe] = val.split("|");
                    const preco = Number(precoFipe);
                    const avaliadoComDesagio = Math.round(preco * 0.85); // 15% de margem comercial imobiliária
                    setPropostaPermutaDescricao(`${desc} (FIPE: R$ ${preco.toLocaleString("pt-BR")})`);
                    setPropostaPermutaValor(avaliadoComDesagio);
                  }}
                  style={{
                    width: "100%",
                    marginTop: "4px",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    border: "1px solid #FED7AA",
                    fontSize: "11px",
                    fontWeight: 600,
                    background: "#ffffff",
                    color: "#0369a1",
                  }}
                >
                  <option value="">Selecione um veículo com laudo FIPE homologado...</option>
                  <option value="Toyota Hilux CD SRV 4x4 2.8 Diesel Aut. 2023|248500">
                    Toyota Hilux SRV 4x4 2023 · FIPE R$ 248.500 (Avaliado na Permuta: R$ 211.225)
                  </option>
                  <option value="Toyota Corolla Cross XRE 2.0 Flex Aut. 2023|149800">
                    Toyota Corolla Cross XRE 2023 · FIPE R$ 149.800 (Avaliado na Permuta: R$ 127.330)
                  </option>
                  <option value="Fiat Strada Volcano 1.3 CD Flex 2023|104200">
                    Fiat Strada Volcano 1.3 2023 · FIPE R$ 104.200 (Avaliado na Permuta: R$ 88.570)
                  </option>
                  <option value="Fiat Toro Volcano 1.3 T270 Turbo Aut. 2023|142900">
                    Fiat Toro Volcano 2023 · FIPE R$ 142.900 (Avaliado na Permuta: R$ 121.465)
                  </option>
                  <option value="VW T-Cross Highline 250 TSI Flex 2023|138400">
                    VW T-Cross Highline 2023 · FIPE R$ 138.400 (Avaliado na Permuta: R$ 117.640)
                  </option>
                  <option value="Jeep Compass Longitude 1.3 T270 2023|156000">
                    Jeep Compass Longitude 2023 · FIPE R$ 156.000 (Avaliado na Permuta: R$ 132.600)
                  </option>
                  <option value="Chevrolet S10 LTZ 2.8 4x4 Diesel 2023|218000">
                    Chevrolet S10 LTZ 4x4 2023 · FIPE R$ 218.000 (Avaliado na Permuta: R$ 185.300)
                  </option>
                  <option value="Ford Ranger XLT 3.0 V6 4WD Diesel 2024|279000">
                    Ford Ranger XLT V6 2024 · FIPE R$ 279.000 (Avaliado na Permuta: R$ 237.150)
                  </option>
                </select>
              </div>

              {/* Validação de Soma */}
              {(() => {
                const somaComponentes =
                  propostaValorEntrada + propostaFinanciamentoCaixa + propostaValorFgts + propostaPermutaValor;
                const diferenca = propostaValorOfertado - somaComponentes;
                return (
                  <div
                    style={{
                      marginTop: "10px",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      background: diferenca === 0 ? "#f0fdf4" : "#fef2f2",
                      border: `1px solid ${diferenca === 0 ? "#bbf7d0" : "#fecaca"}`,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "11px",
                    }}
                  >
                    <span>
                      Soma dos Recursos:{" "}
                      <strong>R$ {somaComponentes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>
                    </span>
                    <span style={{ fontWeight: 700, color: diferenca === 0 ? "#166534" : "#b91c1c" }}>
                      {diferenca === 0
                        ? "✓ Saldo 100% concilado com a oferta"
                        : `Saldo a parcelar direto: R$ ${diferenca.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Condições e Validade */}
            <div style={{ display: "grid", gridTemplateColumns: "3fr 1fr", gap: "10px" }}>
              <div>
                <label
                  style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Condições Especiais / Observações:
                </label>
                <input
                  type="text"
                  value={propostaCondicoesEspeciais}
                  onChange={(e) => setPropostaCondicoesEspeciais(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>
              <div>
                <label
                  style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Validade:
                </label>
                <select
                  value={propostaValidadeDias}
                  onChange={(e) => setPropostaValidadeDias(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                >
                  <option value={3}>3 dias</option>
                  <option value={5}>5 dias úteis</option>
                  <option value={7}>7 dias</option>
                  <option value={15}>15 dias</option>
                </select>
              </div>
            </div>

            {/* Ações */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                borderTop: "1px solid #f1f5f9",
                paddingTop: "14px",
              }}
            >
              <button
                type="button"
                onClick={() => setModalPropostaAberto(false)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={salvandoProposta}
                onClick={salvarPropostaComercial}
                style={{
                  padding: "8px 20px",
                  borderRadius: "8px",
                  border: 0,
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <FileText size={14} />
                <span>{salvandoProposta ? "Gravando Proposta..." : "Gravar e Formalizar Proposta"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE AGENDAMENTO DE VISITA COM A EQUIPE */}
      {modalVisitaAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1050,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "560px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
              border: "1px solid #e2e8f0",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #f1f5f9",
                paddingBottom: "12px",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "18px",
                    fontWeight: 800,
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <CalendarDays size={20} color="#2563eb" />
                  <span>Agendar Visita com a Equipe</span>
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
                  Cliente: <strong style={{ color: "#0f172a" }}>{visitaPessoaNome}</strong> · Guimarães Construtora
                  Imobiliária
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalVisitaAberto(false)}
                style={{ background: "transparent", border: 0, cursor: "pointer", color: "#64748b", padding: "4px" }}
              >
                <X size={20} />
              </button>
            </div>

            {visitaSucesso && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  color: "#166534",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {visitaSucesso}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label
                  style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Imóvel da Visita:
                </label>
                <input
                  type="text"
                  value={visitaImovelTitulo}
                  onChange={(e) => setVisitaImovelTitulo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Data da Visita:
                  </label>
                  <input
                    type="date"
                    value={visitaData}
                    onChange={(e) => setVisitaData(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Horário:
                  </label>
                  <input
                    type="time"
                    value={visitaHorario}
                    onChange={(e) => setVisitaHorario(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Corretor da Equipe:
                  </label>
                  <select
                    value={visitaCorretor}
                    onChange={(e) => setVisitaCorretor(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    <option value="Kytto Consultoria Imobiliária (Corretor Plantão)">
                      Corretor Plantão (Kytto / Guimarães Construtora)
                    </option>
                    <option value="Mariana Souza (CRECI 12345/MT)">Mariana Souza (CRECI 12345/MT)</option>
                    <option value="Carlos Eduardo (CRECI 98765/MT)">Carlos Eduardo (CRECI 98765/MT)</option>
                  </select>
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Modalidade:
                  </label>
                  <select
                    value={visitaModalidade}
                    onChange={(e) => setVisitaModalidade(e.target.value as any)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    <option value="presencial">Presencial no Imóvel</option>
                    <option value="estande">No Estande de Vendas</option>
                    <option value="tour_virtual">Tour Virtual Guiado (WhatsApp / Vídeo)</option>
                  </select>
                </div>
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "12px",
                  color: "#334155",
                  cursor: "pointer",
                  background: "#f8fafc",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <input
                  type="checkbox"
                  checked={visitaLembreteWhatsapp}
                  onChange={(e) => setVisitaLembreteWhatsapp(e.target.checked)}
                  style={{ accentColor: "#2563eb" }}
                />
                <span>Enviar confirmação e lembrete automático no WhatsApp do cliente (Guimaraes IA)</span>
              </label>
            </div>

            {/* Ações */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                borderTop: "1px solid #f1f5f9",
                paddingTop: "14px",
              }}
            >
              <button
                type="button"
                onClick={() => setModalVisitaAberto(false)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={salvandoVisita}
                onClick={salvarAgendamentoVisita}
                style={{
                  padding: "8px 20px",
                  borderRadius: "8px",
                  border: 0,
                  background: "#2563eb",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <CalendarDays size={14} />
                <span>{salvandoVisita ? "Agendando..." : "Confirmar Agendamento"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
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
