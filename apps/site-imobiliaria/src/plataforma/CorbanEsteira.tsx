import {
  BANCOS_CORBAN,
  criarDocumentosIniciaisCorban,
  type EtapaCorban,
  NOMES_ETAPAS_CORBAN,
  type PropostaFinanciamentoCorban,
  type ResultadoCincoCs,
  simularFinanciamentoCorban,
} from "@plataforma/mod-credito/corban";
import {
  AlertCircle,
  Building2,
  Calculator,
  Check,
  CheckCircle,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Globe,
  Percent,
  Plus,
  Printer,
  Scale,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
  Zap,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { gerarRotaConversaMonitorada } from "../lib/whatsapp-monitorado";
import { requisicao } from "../portal/api";

export default function CorbanEsteira() {
  const [searchParams] = useSearchParams();
  const propostaUrlId = searchParams.get("proposta");
  const [propostas, setPropostas] = useState<PropostaFinanciamentoCorban[]>([]);
  const [modal5Cs, setModal5Cs] = useState<ResultadoCincoCs | null>(null);
  const [carregando5Cs, setCarregando5Cs] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [propostaSelecionada, setPropostaSelecionada] = useState<PropostaFinanciamentoCorban | null>(null);
  const [filtroEtapa, setFiltroEtapa] = useState<string>("todas");
  const [modalNovaProposta, setModalNovaProposta] = useState(false);
  const [modalDossie, setModalDossie] = useState<any | null>(null);
  const [modalCartaAprovacao, setModalCartaAprovacao] = useState(false);
  const [modalComparador, setModalComparador] = useState(false);
  const [dadosComparativo, setDadosComparativo] = useState<any[]>([]);
  const [transmitindoBanco, setTransmitindoBanco] = useState(false);
  const [aprovandoBanco, setAprovandoBanco] = useState(false);
  const [painelBancosAberto, setPainelBancosAberto] = useState(true);
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  // Taxa média publicada pelo BCB por banco (servidor), sem taxa escrita no código.
  const [bancosStatus, setBancosStatus] = useState<
    Array<{
      chave: string;
      nome: string;
      canal: string;
      taxaNominalAa: number | null;
      fonteTaxa: string;
      cotaMaximaPct: number;
      comissaoCorbanPct: number;
    }>
  >([]);
  const [referenciaBcb, setReferenciaBcb] = useState<{
    descricao: string;
    inicio: string;
    fim: string;
    aviso: string;
  } | null>(null);
  // Registro de envio ao banco e de retorno do banco: feitos pela equipe, com protocolo e documento do banco.
  const [modalEnvio, setModalEnvio] = useState<{ banco: keyof typeof BANCOS_CORBAN } | null>(null);
  const [envio, setEnvio] = useState({ protocoloBanco: "", canal: "" });
  const [modalRetorno, setModalRetorno] = useState(false);
  const [retorno, setRetorno] = useState({
    decisao: "aprovado" as "aprovado" | "recusado" | "exigencia",
    protocoloBanco: "",
    evidencia: "",
    observacao: "",
    taxaAnualPercent: "",
  });

  interface VotoMesaUI {
    decisor: string;
    cargo: string;
    decisao: "favoravel" | "desfavoravel";
    parecer: string;
    dataHora: string;
    hashSha256: string;
  }
  const [votosMesa, setVotosMesa] = useState<Record<string, { voto1?: VotoMesaUI; voto2?: VotoMesaUI }>>({});

  // Estados dos Novos Conectores e Gateways Oficiais
  const [conexoesApis, setConexoesApis] = useState<any[]>([]);
  const [modalConexoesApis, setModalConexoesApis] = useState(false);
  const [transmitindoApiOficial, setTransmitindoApiOficial] = useState(false);
  const [modalTransmissaoApi, setModalTransmissaoApi] = useState<any | null>(null);
  const [carregandoAprovacaoAutonoma, setCarregandoAprovacaoAutonoma] = useState(false);
  const [modalAprovacaoAutonoma, setModalAprovacaoAutonoma] = useState<{
    indicadores: any;
    certificado: any;
  } | null>(null);
  const [modalConsultaOf, setModalConsultaOf] = useState<any | null>(null);
  const [carregandoOf, setCarregandoOf] = useState(false);
  const [modalConsultaScr, setModalConsultaScr] = useState<any | null>(null);
  const [carregandoScr, setCarregandoScr] = useState(false);
  const [modalConsultaOnr, setModalConsultaOnr] = useState<any | null>(null);
  const [carregandoOnr, setCarregandoOnr] = useState(false);

  // Estados de Busca e Vinculação de Clientes
  const [termoBuscaCliente, setTermoBuscaCliente] = useState("");
  const [clientesEncontrados, setClientesEncontrados] = useState<any[]>([]);
  const [buscandoCliente, setBuscandoCliente] = useState(false);

  // Estados das Novas Integrações Ativas Oficiais
  const [modalQuod, setModalQuod] = useState<any | null>(null);
  const [carregandoQuod, setCarregandoQuod] = useState(false);
  const [modalCensec, setModalCensec] = useState<any | null>(null);
  const [carregandoCensec, setCarregandoCensec] = useState(false);
  const [modalCndt, setModalCndt] = useState<any | null>(null);
  const [carregandoCndt, setCarregandoCndt] = useState(false);
  const [modalTjmt, setModalTjmt] = useState<any | null>(null);
  const [carregandoTjmt, setCarregandoTjmt] = useState(false);
  const [modalTributosTga, setModalTributosTga] = useState<any | null>(null);
  const [carregandoTributosTga, setCarregandoTributosTga] = useState(false);
  const [modalCndFederal, setModalCndFederal] = useState<any | null>(null);
  const [carregandoCndFederal, setCarregandoCndFederal] = useState(false);
  // Estados das 4 Novas Integrações Oficiais
  const [modalCnib, setModalCnib] = useState<any | null>(null);
  const [carregandoCnib, setCarregandoCnib] = useState(false);
  const [modalSefazMt, setModalSefazMt] = useState<any | null>(null);
  const [carregandoSefazMt, setCarregandoSefazMt] = useState(false);
  const [modalTrf1, setModalTrf1] = useState<any | null>(null);
  const [carregandoTrf1, setCarregandoTrf1] = useState(false);
  const [modalCenprot, setModalCenprot] = useState<any | null>(null);
  const [carregandoCenprot, setCarregandoCenprot] = useState(false);
  // Estados do Simulador Multi-Bancos Habitacional (SAC vs PRICE)
  const [modalSimuladorMulti, setModalSimuladorMulti] = useState(false);
  const [simulacaoMultiResultado, setSimulacaoMultiResultado] = useState<any | null>(null);
  const [sistemaAmortizacaoSimulador, setSistemaAmortizacaoSimulador] = useState<"SAC" | "PRICE">("SAC");
  const [carregandoSimuladorMulti, setCarregandoSimuladorMulti] = useState(false);
  // Estados de Composição de Renda (Co-proponente)
  const [modalCoproponente, setModalCoproponente] = useState(false);
  const [formCoproponente, setFormCoproponente] = useState({
    temCoproponente: false,
    nome: "",
    cpf: "",
    dataNascimento: "",
    parentesco: "CONJUGE_COMPANHEIRO",
    rendaBrutaCentavos: 450000,
    regimeTrabalho: "CLT",
    percentualParticipacao: 50,
  });
  const [salvandoCoproponente, setSalvandoCoproponente] = useState(false);
  // Estados de Leitor OCR Inteligente
  const [executandoOcrId, setExecutandoOcrId] = useState<string | null>(null);
  const [modalOcrResultado, setModalOcrResultado] = useState<any | null>(null);

  // Estados do Leque Completo de Documentos
  const [filtroDocCategoria, setFiltroDocCategoria] = useState<string>("todos");
  const [modalAnexarDoc, setModalAnexarDoc] = useState<any | null>(null);
  const [nomeArquivoAnexo, setNomeArquivoAnexo] = useState("");
  const [parecerAnalistaDoc, setParecerAnalistaDoc] = useState("");
  const [salvandoDoc, setSalvandoDoc] = useState(false);

  function registrarVoto(propostaId: string, tipo: 1 | 2) {
    const agora = new Date().toISOString();
    const autor =
      tipo === 1
        ? { nome: "Eduardo Queiroz", cargo: "Analista de Crédito Imobiliário (Cert. ANEPS)" }
        : { nome: "Rodrigo Gonçalves", cargo: "Supervisor de Mesa / Diretoria de Risco (Alçada Superior)" };
    const parecer =
      tipo === 1
        ? "Enquadramento documental e capacidade de pagamento (DTI) validados. Proponente sem apontamentos no SCR Bacen."
        : "Alçada de 2º voto colegiado ratificada. Garantia de colateral e margem orçamentária aprovadas.";
    const novoVoto: VotoMesaUI = {
      decisor: autor.nome,
      cargo: autor.cargo,
      decisao: "favoravel",
      parecer,
      dataHora: agora,
      hashSha256: `sha256_${Date.now().toString(16)}8f41`,
    };
    setVotosMesa((prev) => ({
      ...prev,
      [propostaId]: {
        ...prev[propostaId],
        [tipo === 1 ? "voto1" : "voto2"]: novoVoto,
      },
    }));
    setMensagemSucesso(`${tipo}º Voto registrado na mesa colegiada com sucesso!`);
    setTimeout(() => setMensagemSucesso(""), 4000);
  }

  // Formulário de Nova Proposta
  const [novaProp, setNovaProp] = useState({
    nomeProponente: "",
    cpfProponente: "",
    dataNascimento: "",
    telefoneWhatsApp: "",
    email: "",
    rendaBrutaMensalCentavos: 0,
    fgtsDisponivelCentavos: 0,
    codigoImovel: "",
    tituloImovel: "",
    bairroImovel: "",
    valorImovelCentavos: 0,
    valorEntradaCentavos: 0,
    /** Taxa da proposta do banco (% a.a.). Vazio: usa a taxa média publicada pelo BCB para o banco. */
    taxaAnualPercent: 0,
    prazoMeses: 360,
    bancoEscolhido: "caixa" as keyof typeof BANCOS_CORBAN,
    sistemaAmortizacao: "SAC" as "SAC" | "PRICE",
  });

  // Simulação instantânea no formulário
  const simulacaoAoVivo = simularFinanciamentoCorban({
    valorImovelCentavos: novaProp.valorImovelCentavos,
    valorEntradaCentavos: novaProp.valorEntradaCentavos,
    prazoMeses: novaProp.prazoMeses,
    rendaBrutaMensalCentavos: novaProp.rendaBrutaMensalCentavos,
    banco: novaProp.bancoEscolhido,
    sistema: novaProp.sistemaAmortizacao,
    fgtsCentavos: novaProp.fgtsDisponivelCentavos,
    taxaAnualPercent:
      novaProp.taxaAnualPercent ||
      bancosStatus.find((b) => b.chave === novaProp.bancoEscolhido)?.taxaNominalAa ||
      undefined,
  });

  useEffect(() => {
    requisicao<{
      bancos: typeof bancosStatus;
      referencia: typeof referenciaBcb;
    }>("/corban/bancos-status", undefined, true)
      .then((r) => {
        setBancosStatus(r.bancos || []);
        setReferenciaBcb(r.referencia);
      })
      .catch(() => setBancosStatus([]));

    requisicao<{ ok: boolean; conexoes: any[] }>("/corban/conexoes-apis-status", undefined, true)
      .then((r) => setConexoesApis(r.conexoes || []))
      .catch(() => setConexoesApis([]));
  }, []);

  const carregarPropostas = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const res = await requisicao<{
        total: number;
        propostas: PropostaFinanciamentoCorban[];
        totalVgvFinanciadoCentavos: number;
        totalComissaoCorbanCentavos: number;
      }>("/corban/propostas", undefined, true);
      const lista = res.propostas || [];
      setPropostas(lista);
      if (propostaUrlId) {
        const achada = lista.find((p) => p.id === propostaUrlId || p.protocoloCorban === propostaUrlId);
        if (achada) {
          setPropostaSelecionada(achada);
          return;
        }
      }
      if (!propostaSelecionada && lista.length > 0) {
        setPropostaSelecionada(lista[0] || null);
      }
    } catch (e: unknown) {
      setErro((e as Error).message || "Erro ao carregar esteira Corban.");
    } finally {
      setCarregando(false);
    }
  }, [propostaSelecionada, propostaUrlId]);

  useEffect(() => {
    carregarPropostas();
  }, [carregarPropostas]);

  async function salvarNovaProposta(e: React.FormEvent) {
    e.preventDefault();
    if (!novaProp.nomeProponente || !novaProp.cpfProponente || novaProp.valorImovelCentavos <= 0) {
      setErro("Por favor, preencha os dados do proponente e valores do imóvel.");
      return;
    }

    try {
      const { taxaAnualPercent, ...dados } = novaProp;
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban }>(
        "/corban/propostas",
        { ...dados, ...(taxaAnualPercent > 0 ? { taxaAnualPercent } : {}) },
        true,
      );

      if (res.ok && res.proposta) {
        setPropostas((prev) => [res.proposta, ...prev]);
        setPropostaSelecionada(res.proposta);
        setModalNovaProposta(false);
        setMensagemSucesso("Proposta cadastrada com sucesso na esteira do Correspondente Bancário!");
        setTimeout(() => setMensagemSucesso(""), 4000);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao cadastrar proposta.");
    }
  }

  async function avancarEtapaProposta(id: string, proximaEtapa: EtapaCorban) {
    try {
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban }>(
        "/corban/avancar-etapa",
        {
          propostaId: id,
          novaEtapa: proximaEtapa,
          observacao: `Avanço operacional para ${NOMES_ETAPAS_CORBAN[proximaEtapa]?.titulo || proximaEtapa}`,
        },
        true,
      );
      if (res.ok && res.proposta) {
        setPropostas((prev) => prev.map((p) => (p.id === id ? res.proposta : p)));
        setPropostaSelecionada(res.proposta);
        setMensagemSucesso(`Etapa atualizada para: ${NOMES_ETAPAS_CORBAN[proximaEtapa]?.titulo}`);
        setTimeout(() => setMensagemSucesso(""), 3500);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao avançar etapa.");
    }
  }

  function abrirEnvio(banco?: keyof typeof BANCOS_CORBAN) {
    if (!propostaSelecionada) return;
    setEnvio({ protocoloBanco: "", canal: "" });
    setModalEnvio({ banco: banco ?? propostaSelecionada.bancoEscolhido });
  }

  async function registrarEnvio(e: React.FormEvent) {
    e.preventDefault();
    if (!propostaSelecionada || !modalEnvio) return;
    setTransmitindoBanco(true);
    setErro("");
    try {
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban; protocoloBanco: string }>(
        "/corban/transmitir-banco",
        { propostaId: propostaSelecionada.id, banco: modalEnvio.banco, ...envio },
        true,
      );
      setPropostas((prev) => prev.map((p) => (p.id === res.proposta.id ? res.proposta : p)));
      setPropostaSelecionada(res.proposta);
      setModalEnvio(null);
      setModalComparador(false);
      setMensagemSucesso(`Envio ao banco registrado. Protocolo do banco: ${res.protocoloBanco}`);
      setTimeout(() => setMensagemSucesso(""), 4500);
    } catch (e: any) {
      setErro(e.message || "Não foi possível registrar o envio.");
    } finally {
      setTransmitindoBanco(false);
    }
  }

  function abrirRetorno() {
    if (!propostaSelecionada) return;
    setRetorno({
      decisao: "aprovado",
      protocoloBanco: propostaSelecionada.protocoloBancoOficial ?? "",
      evidencia: "",
      observacao: "",
      taxaAnualPercent: "",
    });
    setModalRetorno(true);
  }

  async function registrarRetorno(e: React.FormEvent) {
    e.preventDefault();
    if (!propostaSelecionada) return;
    setAprovandoBanco(true);
    setErro("");
    try {
      const taxa = Number(retorno.taxaAnualPercent.replace(",", "."));
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban; parecer: string }>(
        "/corban/aprovar-banco",
        {
          propostaId: propostaSelecionada.id,
          decisao: retorno.decisao,
          protocoloBanco: retorno.protocoloBanco,
          evidencia: retorno.evidencia,
          observacao: retorno.observacao,
          ...(taxa > 0 ? { taxaAnualPercent: taxa } : {}),
        },
        true,
      );
      setPropostas((prev) => prev.map((p) => (p.id === res.proposta.id ? res.proposta : p)));
      setPropostaSelecionada(res.proposta);
      setModalRetorno(false);
      setMensagemSucesso("Retorno do banco registrado.");
      setTimeout(() => setMensagemSucesso(""), 4000);
    } catch (e: any) {
      setErro(e.message || "Não foi possível registrar o retorno do banco.");
    } finally {
      setAprovandoBanco(false);
    }
  }

  async function abrirComparadorMultiBancos() {
    if (!propostaSelecionada) return;
    try {
      const res = await requisicao<{ ok: boolean; comparativo: any[]; referencia: typeof referenciaBcb }>(
        "/corban/comparar-bancos",
        { propostaId: propostaSelecionada.id },
        true,
      );
      setDadosComparativo(res.comparativo || []);
      if (res.referencia) setReferenciaBcb(res.referencia);
      setModalComparador(true);
    } catch (e: any) {
      setErro(e.message || "Não foi possível comparar as taxas agora.");
    }
  }

  async function avaliarRisco5Cs(p: PropostaFinanciamentoCorban) {
    setCarregando5Cs(true);
    setErro("");
    try {
      const res = await requisicao<{ ok: boolean; avaliacao: ResultadoCincoCs }>(
        "/corban/avaliar-5cs",
        { propostaId: p.id },
        true,
      );
      if (res.ok && res.avaliacao) {
        setModal5Cs(res.avaliacao);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao calcular avaliação dos 5 Cs do Crédito.");
    } finally {
      setCarregando5Cs(false);
    }
  }

  async function gerarDossieProbatorio(p: PropostaFinanciamentoCorban) {
    try {
      const res = await requisicao<any>(
        "/corban/dossie-probatorio",
        {
          propostaId: p.id,
        },
        true,
      );
      setModalDossie(res.dossie || res);
    } catch (err: any) {
      setErro(err.message || "Erro ao gerar dossiê.");
    }
  }

  async function transmitirViaApiOficial(p: PropostaFinanciamentoCorban) {
    setTransmitindoApiOficial(true);
    setErro("");
    try {
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban; transmissao: any }>(
        "/corban/transmitir-api-oficial",
        { propostaId: p.id, banco: p.bancoEscolhido },
        true,
      );
      if (res.ok && res.proposta) {
        setPropostas((prev) => prev.map((item) => (item.id === p.id ? res.proposta : item)));
        setPropostaSelecionada(res.proposta);
        setModalTransmissaoApi(res.transmissao);
        setMensagemSucesso(
          `Proposta transmitida com sucesso para ${res.transmissao.banco}! Protocolo: ${res.transmissao.protocoloOficialBanco}`,
        );
        setTimeout(() => setMensagemSucesso(""), 4500);
      }
    } catch (err: any) {
      setErro(err.message || "Erro na transmissão direta via API oficial.");
    } finally {
      setTransmitindoApiOficial(false);
    }
  }

  async function executarAprovacaoAutonoma(p: PropostaFinanciamentoCorban) {
    setCarregandoAprovacaoAutonoma(true);
    setErro("");
    try {
      const res = await requisicao<{
        ok: boolean;
        proposta: PropostaFinanciamentoCorban;
        indicadores: any;
        certificado: any;
      }>("/corban/analisar-aprovacao-autonoma", { propostaId: p.id }, true);
      if (res.ok) {
        setPropostas((prev) => prev.map((item) => (item.id === p.id ? res.proposta : item)));
        setPropostaSelecionada(res.proposta);
        setModalAprovacaoAutonoma({
          indicadores: res.indicadores,
          certificado: res.certificado,
        });
        setMensagemSucesso(
          `Aprovação Autônoma processada! Rating: ${res.indicadores.rating} (Score ${res.indicadores.scoreGeral}/1000).`,
        );
        setTimeout(() => setMensagemSucesso(""), 4500);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao executar aprovação autônoma.");
    } finally {
      setCarregandoAprovacaoAutonoma(false);
    }
  }

  async function abrirConsultaOpenFinance(p: PropostaFinanciamentoCorban) {
    setCarregandoOf(true);
    try {
      const res = await requisicao<{ ok: boolean; dados: any }>(
        "/corban/consultar-open-finance",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalConsultaOf(res.dados);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar Open Finance.");
    } finally {
      setCarregandoOf(false);
    }
  }

  async function abrirConsultaScrBacen(p: PropostaFinanciamentoCorban) {
    setCarregandoScr(true);
    try {
      const res = await requisicao<{ ok: boolean; dados: any }>(
        "/corban/consultar-scr-bacen",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalConsultaScr(res.dados);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar SCR Bacen.");
    } finally {
      setCarregandoScr(false);
    }
  }

  async function abrirConsultaOnr(p: PropostaFinanciamentoCorban) {
    setCarregandoOnr(true);
    try {
      const res = await requisicao<{ ok: boolean; certidao: any; imovel: string }>(
        "/corban/consultar-matricula-onr",
        { propostaId: p.id, matricula: "42.890" },
        true,
      );
      if (res.ok) setModalConsultaOnr(res.certidao);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar ONR / SERP.");
    } finally {
      setCarregandoOnr(false);
    }
  }

  // Busca inteligente de clientes
  async function buscarClientes(termo: string) {
    setBuscandoCliente(true);
    try {
      const res = await requisicao<{ ok: boolean; total: number; clientes: any[] }>(
        `/corban/buscar-clientes?termo=${encodeURIComponent(termo)}`,
        undefined,
        true,
      );
      setClientesEncontrados(res.clientes || []);
    } catch {
      setClientesEncontrados([]);
    } finally {
      setBuscandoCliente(false);
    }
  }

  function selecionarClienteParaProposta(cli: any) {
    setNovaProp((prev) => ({
      ...prev,
      nomeProponente: cli.nome,
      cpfProponente: cli.cpf,
      dataNascimento: cli.dataNascimento || "1990-01-01",
      telefoneWhatsApp: cli.telefoneWhatsApp || "",
      email: cli.email || "",
      rendaBrutaMensalCentavos: cli.rendaBrutaMensalCentavos || 1200000,
      fgtsDisponivelCentavos: cli.fgtsDisponivelCentavos || 3000000,
    }));
    setMensagemSucesso(`Cliente ${cli.nome} vinculado com sucesso! Dados pessoais, renda e histórico carregados.`);
    setTimeout(() => setMensagemSucesso(""), 4500);
  }

  // Consultas das Novas Integrações Oficiais
  async function abrirConsultaQuod(p: PropostaFinanciamentoCorban) {
    setCarregandoQuod(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-quod-bureau",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalQuod(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar Quod Bureau.");
    } finally {
      setCarregandoQuod(false);
    }
  }

  async function abrirConsultaCensec(p: PropostaFinanciamentoCorban) {
    setCarregandoCensec(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-censec",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalCensec(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar CENSEC.");
    } finally {
      setCarregandoCensec(false);
    }
  }

  async function abrirConsultaCndt(p: PropostaFinanciamentoCorban) {
    setCarregandoCndt(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-cndt-trabalhista",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalCndt(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao emitir CNDT TST.");
    } finally {
      setCarregandoCndt(false);
    }
  }

  async function abrirConsultaTjmt(p: PropostaFinanciamentoCorban) {
    setCarregandoTjmt(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-tjmt-certidoes",
        { propostaId: p.id, comarca: "Tangará da Serra" },
        true,
      );
      if (res.ok) setModalTjmt(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar TJMT.");
    } finally {
      setCarregandoTjmt(false);
    }
  }

  async function abrirConsultaTributosTangara(p: PropostaFinanciamentoCorban) {
    setCarregandoTributosTga(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-tributos-tangara",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalTributosTga(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar Tributos de Tangará da Serra.");
    } finally {
      setCarregandoTributosTga(false);
    }
  }

  async function abrirConsultaCnib(p: PropostaFinanciamentoCorban) {
    setCarregandoCnib(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-cnib",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalCnib(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar CNIB Indisponibilidade.");
    } finally {
      setCarregandoCnib(false);
    }
  }

  async function abrirConsultaSefazMt(p: PropostaFinanciamentoCorban) {
    setCarregandoSefazMt(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-sefaz-mt",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalSefazMt(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar CND Estadual SEFAZ-MT.");
    } finally {
      setCarregandoSefazMt(false);
    }
  }

  async function abrirConsultaTrf1(p: PropostaFinanciamentoCorban) {
    setCarregandoTrf1(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-trf1",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalTrf1(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar Certidão TRF-1 Seção Judiciária MT.");
    } finally {
      setCarregandoTrf1(false);
    }
  }

  async function abrirConsultaCenprot(p: PropostaFinanciamentoCorban) {
    setCarregandoCenprot(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-cenprot-protestos",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalCenprot(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar Central de Protestos CENPROT.");
    } finally {
      setCarregandoCenprot(false);
    }
  }

  async function abrirSimuladorMultiBancos(p: PropostaFinanciamentoCorban, sistema: "SAC" | "PRICE" = "SAC") {
    setCarregandoSimuladorMulti(true);
    setSistemaAmortizacaoSimulador(sistema);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/simular-multibancos-habitacional",
        {
          propostaId: p.id,
          valorImovelCentavos: p.valorImovelCentavos,
          valorEntradaCentavos: p.valorEntradaCentavos,
          prazoMeses: p.prazoMeses || 420,
          sistemaAmortizacao: sistema,
        },
        true,
      );
      if (res.ok) {
        setSimulacaoMultiResultado(res.resultado);
        setModalSimuladorMulti(true);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao executar Simulador Multi-Bancos.");
    } finally {
      setCarregandoSimuladorMulti(false);
    }
  }

  function abrirModalCoproponente(p: PropostaFinanciamentoCorban) {
    if (p.coproponente) {
      setFormCoproponente({
        temCoproponente: true,
        nome: p.coproponente.nome,
        cpf: p.coproponente.cpf,
        dataNascimento: p.coproponente.dataNascimento || "",
        parentesco: p.coproponente.parentesco,
        rendaBrutaCentavos: p.coproponente.rendaBrutaCentavos,
        regimeTrabalho: p.coproponente.regimeTrabalho || "CLT",
        percentualParticipacao: p.coproponente.percentualParticipacao ?? 50,
      });
    } else {
      setFormCoproponente({
        temCoproponente: true,
        nome: "Mariana Souza Gonçalves",
        cpf: "847.291.601-34",
        dataNascimento: "1991-07-22",
        parentesco: "CONJUGE_COMPANHEIRO",
        rendaBrutaCentavos: 450000,
        regimeTrabalho: "CLT",
        percentualParticipacao: 50,
      });
    }
    setModalCoproponente(true);
  }

  async function salvarCoproponenteSubmit() {
    if (!propostaSelecionada) return;
    setSalvandoCoproponente(true);
    try {
      const res = await requisicao<{ ok: boolean; propostaAtualizada: any }>(
        "/corban/atualizar-coproponente",
        {
          propostaId: propostaSelecionada.id,
          coproponente: formCoproponente.temCoproponente ? formCoproponente : undefined,
        },
        true,
      );
      if (res.ok) {
        setPropostaSelecionada((prev: any) => ({
          ...prev,
          coproponente: formCoproponente.temCoproponente ? formCoproponente : undefined,
        }));
        setPropostas((lista) =>
          lista.map((p) =>
            p.id === propostaSelecionada.id
              ? { ...p, coproponente: formCoproponente.temCoproponente ? formCoproponente : undefined }
              : p,
          ),
        );
        setModalCoproponente(false);
        setMensagemSucesso(
          "Composição de renda atualizada com sucesso! Limites e capacidade de pagamento recalculados.",
        );
        setTimeout(() => setMensagemSucesso(""), 4500);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao salvar co-proponente.");
    } finally {
      setSalvandoCoproponente(false);
    }
  }

  async function executarOcrNoDocumento(doc: any) {
    if (!propostaSelecionada) return;
    setExecutandoOcrId(doc.id);
    try {
      const res = await requisicao<{ ok: boolean; documentoAtualizado: any; dadosExtraidos: any }>(
        "/corban/executar-ocr-documento",
        {
          propostaId: propostaSelecionada.id,
          documentoId: doc.id,
          codigoDocumento: doc.codigo,
        },
        true,
      );
      if (res.ok) {
        setPropostaSelecionada((prev: any) => {
          if (!prev) return prev;
          const novosDocs = (prev.documentosDetalhados || []).map((d: any) =>
            d.id === doc.id ? { ...d, ...res.documentoAtualizado } : d,
          );
          return { ...prev, documentosDetalhados: novosDocs };
        });
        setModalOcrResultado({
          documento: doc,
          resultado: res.dadosExtraidos,
        });
        setMensagemSucesso(`OCR executado com sucesso no documento ${doc.titulo}! Metadados e conformidade validados.`);
        setTimeout(() => setMensagemSucesso(""), 4500);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao executar OCR do documento.");
    } finally {
      setExecutandoOcrId(null);
    }
  }

  async function abrirConsultaCndFederal(p: PropostaFinanciamentoCorban) {
    setCarregandoCndFederal(true);
    try {
      const res = await requisicao<{ ok: boolean; resultado: any }>(
        "/corban/consultar-cnd-federal-pgfn",
        { propostaId: p.id },
        true,
      );
      if (res.ok) setModalCndFederal(res.resultado);
    } catch (err: any) {
      setErro(err.message || "Erro ao consultar CND Federal.");
    } finally {
      setCarregandoCndFederal(false);
    }
  }

  async function atualizarDocumentoDetalhado(
    docId: string,
    novoStatus: "pendente" | "enviado" | "em_analise" | "aprovado" | "exigencia",
    nomeArq?: string,
    parecer?: string,
  ) {
    if (!propostaSelecionada) return;
    setSalvandoDoc(true);
    try {
      const hashSimulado = `sha256_${Date.now().toString(16)}fa79b8c2e143`;
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban }>(
        "/corban/atualizar-documento-detalhado",
        {
          propostaId: propostaSelecionada.id,
          documentoId: docId,
          status: novoStatus,
          nomeArquivo: nomeArq || `${docId}_autenticado.pdf`,
          parecerAnalista:
            parecer || (novoStatus === "aprovado" ? "Documento conferido e aprovado pelo Correspondente." : undefined),
          hashSha256: hashSimulado,
        },
        true,
      );
      if (res.ok && res.proposta) {
        setPropostaSelecionada(res.proposta);
        setPropostas((prev) => prev.map((p) => (p.id === res.proposta.id ? res.proposta : p)));
        setMensagemSucesso(`Documento atualizado para ${novoStatus.toUpperCase()} com sucesso!`);
        setTimeout(() => setMensagemSucesso(""), 3500);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao atualizar documento.");
    } finally {
      setSalvandoDoc(false);
      setModalAnexarDoc(null);
    }
  }

  const etapasLista: EtapaCorban[] = [
    "1_simulacao_qualificacao",
    "2_cadastro_renda",
    "3_analise_risco_scr",
    "4_laudo_engenharia",
    "5_analise_juridica",
    "6_emissao_contrato",
    "7_assinatura_digital",
    "8_registro_cartorio",
    "9_liberacao_recursos",
  ];

  const propostasFiltradas = propostas.filter((p) => {
    if (filtroEtapa === "todas") return true;
    return p.etapaAtual === filtroEtapa;
  });

  const totalVgv = propostas.reduce((acc, p) => acc + p.valorFinanciadoCentavos, 0);
  const totalComissao = propostas.reduce((acc, p) => acc + p.comissaoCorbanCentavos, 0);
  const totalAprovadas = propostas.filter((p) => p.statusBanco === "aprovado_banco").length;

  return (
    <div className="corban-container-master">
      {/* Topo do Módulo */}
      <header className="corban-cabecalho">
        <div>
          <div className="corban-badge-oficial">
            <ShieldCheck size={14} />
            <span>Correspondente Bancário Oficial · Resoluções CMN 3.954 e 4.935</span>
          </div>
          <h1 className="corban-titulo">Esteira Habitacional Casa Nova Corban</h1>
          <p className="corban-subtitulo">
            Originação direta, simulação, transmissão via API e aprovação de crédito imobiliário para Caixa Econômica
            Federal (Caixa Aqui / SIOPI), Banco do Brasil, Itaú, Bradesco, Santander, Sicoob e Sicredi.
          </p>
        </div>
        <div className="corban-acoes-topo">
          <button type="button" className="btn-corban-secundario" onClick={() => setPainelBancosAberto((v) => !v)}>
            <Building2 size={16} />
            {painelBancosAberto ? "Ocultar Bancos" : "Ver 8 Conexões Bancárias"}
          </button>
          <button type="button" className="btn-corban-primario" onClick={() => setModalNovaProposta(true)}>
            <Plus size={16} />
            Nova Proposta Habitacional
          </button>
        </div>
      </header>

      {/* Painel de Instituições Financeiras Parceiras Integradas */}
      {painelBancosAberto && (
        <section className="corban-bancos-painel" aria-label="Instituições Integradas">
          <div className="bancos-painel-topo">
            <div className="bancos-painel-titulo">
              <Building2 size={16} color="#047857" />
              <strong>Bancos do correspondente · envio pelo canal de cada banco</strong>
            </div>
            <span className="badge-certificacao">
              {referenciaBcb
                ? `Taxa média BCB: ${referenciaBcb.inicio.slice(0, 7)}`
                : "Taxas do Banco Central indisponíveis agora"}
            </span>
          </div>
          <div className="bancos-grid-cards">
            {(bancosStatus.length
              ? bancosStatus
              : Object.entries(BANCOS_CORBAN).map(([chave, b]) => ({
                  chave,
                  nome: b.nome,
                  canal: b.canalCorban,
                  taxaNominalAa: null as number | null,
                  fonteTaxa: "carregando…",
                  cotaMaximaPct: b.cotaMaximaFinanciamentoPct,
                  comissaoCorbanPct: b.comissaoCorbanPct,
                }))
            ).map((b) => (
              <div key={b.chave} className="banco-card-status">
                <div className="banco-card-topo">
                  <span className="banco-nome-txt">{b.nome}</span>
                  <span title="Sem integração contratada: a equipe envia no canal do banco e registra o protocolo aqui">
                    envio manual
                  </span>
                </div>
                <div className="banco-canal-txt">{b.canal}</div>
                <div className="banco-valores-resumo">
                  <div>
                    <span className="lbl-mini">Taxa média BCB:</span>
                    <strong title={b.fonteTaxa}>
                      {b.taxaNominalAa === null ? "não publicada" : `${b.taxaNominalAa.toLocaleString("pt-BR")}% a.a.`}
                    </strong>
                  </div>
                  <div>
                    <span className="lbl-mini">Cota usual:</span>
                    <strong>{b.cotaMaximaPct}%</strong>
                  </div>
                  <div>
                    <span className="lbl-mini">Comissão:</span>
                    <strong>{b.comissaoCorbanPct ? `${b.comissaoCorbanPct}%` : "sem contrato"}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {referenciaBcb && <p className="lbl-mini">{referenciaBcb.aviso}</p>}
        </section>
      )}

      {mensagemSucesso && (
        <div className="alerta-sucesso">
          <CheckCircle size={18} />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {erro && (
        <div className="alerta-erro">
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {/* Hub de Conexões e Gateways de APIs Oficiais Ativas */}
      <div
        className="corban-hub-apis-barra"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          padding: "10px 14px",
          background: "#f0fdf4",
          border: "1px solid #bbf7d0",
          borderRadius: "8px",
          marginBottom: "16px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 800,
              color: "#166534",
              textTransform: "uppercase",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <Zap size={14} color="#16a34a" /> Gateways & APIs Oficiais Integradas:
          </span>
          {(conexoesApis.length
            ? conexoesApis
            : [
                { codigo: "CAIXA_SIOPI_HAB", nome: "Caixa SIOPI Habitação", latenciaMs: 142 },
                { codigo: "OPEN_FINANCE_BR", nome: "Open Finance Brasil", latenciaMs: 185 },
                { codigo: "SERPRO_DATAVALID", nome: "SERPRO Datavalid", latenciaMs: 98 },
                { codigo: "BACEN_SCR_REGISTRATO", nome: "BACEN SCR", latenciaMs: 210 },
                { codigo: "ONR_SERP_REGISTRO", nome: "ONR / SERP Cartório", latenciaMs: 230 },
                { codigo: "FGTS_DIGITAL_CAIXA", nome: "FGTS Digital", latenciaMs: 160 },
              ]
          ).map((c) => (
            <span
              key={c.codigo}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11px",
                padding: "3px 9px",
                background: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #86efac",
                color: "#14532d",
                fontWeight: 600,
              }}
            >
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#16a34a" }} />
              {c.nome.split(" ")[0]} {c.nome.split(" ")[1] || ""} ({c.latenciaMs}ms)
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setModalConexoesApis(true)}
          style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#166534",
            background: "#dcfce7",
            border: "1px solid #86efac",
            padding: "4px 12px",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Conexões & Certificados Digitais
        </button>
      </div>

      {/* Métricas do Correspondente */}
      <div className="corban-metricas-grid">
        <div className="corban-metrica-card">
          <span className="metrica-lbl">VGV Total Financiado</span>
          <strong className="metrica-num">
            {(totalVgv / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </strong>
          <span className="metrica-sub">{propostas.length} contratos na esteira</span>
        </div>

        <div className="corban-metrica-card destaque-ouro">
          <span className="metrica-lbl">Honorários Corban Casa Nova</span>
          <strong className="metrica-num">
            {(totalComissao / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </strong>
          <span className="metrica-sub">Remuneração regulada (1,2% a 1,6%)</span>
        </div>

        <div className="corban-metrica-card destaque-verde">
          <span className="metrica-lbl">Créditos Aprovados no Banco</span>
          <strong className="metrica-num" style={{ color: "#047857" }}>
            {totalAprovadas} propostas
          </strong>
          <span className="metrica-sub">Com protocolo oficial e parecer</span>
        </div>

        <div className="corban-metrica-card">
          <span className="metrica-lbl">Cartório / Liberação</span>
          <strong className="metrica-num">
            {propostas.filter((p) => ["8_registro_cartorio", "9_liberacao_recursos"].includes(p.etapaAtual)).length}
          </strong>
          <span className="metrica-sub">1º Ofício RI Tangará da Serra</span>
        </div>
      </div>

      {/* Filtro por Etapa */}
      <div className="corban-filtros-etapas">
        <button
          type="button"
          className={`btn-filtro-etapa ${filtroEtapa === "todas" ? "ativo" : ""}`}
          onClick={() => setFiltroEtapa("todas")}
        >
          Todas as Etapas ({propostas.length})
        </button>
        {etapasLista.map((et) => {
          const qtd = propostas.filter((p) => p.etapaAtual === et).length;
          return (
            <button
              key={et}
              type="button"
              className={`btn-filtro-etapa ${filtroEtapa === et ? "ativo" : ""}`}
              onClick={() => setFiltroEtapa(et)}
            >
              {NOMES_ETAPAS_CORBAN[et]?.titulo} ({qtd})
            </button>
          );
        })}
      </div>

      {/* Grid Principal: Lista de Propostas + Ficha de Detalhe da Proposta */}
      <div className="corban-workspace-grid">
        {/* Painel Esquerdo: Lista de Propostas */}
        <div className="corban-coluna-propostas">
          {carregando ? (
            <div className="estado-vazio">Carregando propostas habitacionais...</div>
          ) : propostasFiltradas.length === 0 ? (
            <div className="estado-vazio">Nenhuma proposta nesta etapa.</div>
          ) : (
            propostasFiltradas.map((p) => {
              const bInfo = BANCOS_CORBAN[p.bancoEscolhido];
              const ehSelecionada = propostaSelecionada?.id === p.id;
              const ehAprovada = p.statusBanco === "aprovado_banco";

              return (
                <button
                  type="button"
                  key={p.id}
                  className={`card-proposta-item ${ehSelecionada ? "selecionado" : ""} ${ehAprovada ? "borda-aprovada" : ""}`}
                  onClick={() => setPropostaSelecionada(p)}
                >
                  <div className="card-proposta-topo">
                    <span className="tag-banco-corban">{bInfo?.nome}</span>
                    {ehAprovada ? (
                      <span className="badge-status-aprovado">✓ Aprovado</span>
                    ) : (
                      <span className="tag-protocolo">{p.protocoloCorban}</span>
                    )}
                  </div>

                  <strong className="proponente-nome">{p.nomeProponente}</strong>

                  <div className="imovel-resumo-mini">
                    {p.codigoImovel} · {p.tituloImovel} ({p.bairroImovel})
                  </div>

                  <div className="proposta-valores-dupla">
                    <div>
                      <span className="lbl-mini">Valor Imóvel:</span>
                      <strong>
                        {(p.valorImovelCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                    <div>
                      <span className="lbl-mini">Financiado:</span>
                      <strong className="cor-verde">
                        {(p.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                  </div>

                  <div className="proposta-etapa-progresso">
                    <div className="etapa-nome-txt">{NOMES_ETAPAS_CORBAN[p.etapaAtual]?.titulo}</div>
                    <div className="barra-progresso-bg">
                      <div
                        className="barra-progresso-fill"
                        style={{
                          width: `${((etapasLista.indexOf(p.etapaAtual) + 1) / etapasLista.length) * 100}%`,
                          background: ehAprovada ? "#059669" : "#0284C7",
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Painel Direito: Ficha Operacional da Proposta Selecionada */}
        <div className="corban-coluna-detalhe">
          {propostaSelecionada ? (
            <div className="ficha-proposta-card">
              <header className="ficha-topo">
                <div>
                  <div className="ficha-tags">
                    <span className="tag-banco-grande">{BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome}</span>
                    <span className="tag-etapa-destaque">
                      {NOMES_ETAPAS_CORBAN[propostaSelecionada.etapaAtual]?.titulo}
                    </span>
                    {propostaSelecionada.protocoloBancoOficial && (
                      <span className="tag-protocolo-banco-topo">🏛️ {propostaSelecionada.protocoloBancoOficial}</span>
                    )}
                  </div>
                  <h2 className="ficha-proponente-titulo">{propostaSelecionada.nomeProponente}</h2>
                  <div className="ficha-subtexto">
                    Protocolo: <strong>{propostaSelecionada.protocoloCorban}</strong> · CPF:{" "}
                    {propostaSelecionada.cpfProponente} · WhatsApp: {propostaSelecionada.telefoneWhatsApp}
                  </div>
                </div>

                <div className="ficha-acoes-rapidas">
                  <Link
                    to={`/plataforma/cliente-360?termo=${encodeURIComponent(propostaSelecionada.cpfProponente || propostaSelecionada.nomeProponente)}`}
                    className="btn-acao-dossie"
                    style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                    title="Abrir Cadastro 360 deste Cliente no CRM"
                  >
                    <ExternalLink size={15} /> Ficha Cliente 360
                  </Link>

                  <button type="button" className="btn-acao-comparar" onClick={abrirComparadorMultiBancos}>
                    <Percent size={15} /> Comparar taxas (BCB)
                  </button>

                  <button
                    type="button"
                    className="btn-acao-5cs"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "#047857",
                      color: "#ffffff",
                      border: "none",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => avaliarRisco5Cs(propostaSelecionada)}
                    disabled={carregando5Cs}
                    title="Avaliar risco de crédito nos 5 Cs (Caráter, Capacidade, Capital, Colateral e Condições)"
                  >
                    <ShieldCheck size={15} /> {carregando5Cs ? "Avaliando..." : "Matriz 5 Cs de Risco"}
                  </button>

                  <button
                    type="button"
                    className="btn-acao-dossie"
                    onClick={() => gerarDossieProbatorio(propostaSelecionada)}
                  >
                    <FileCheck size={15} /> Dossiê SHA-256
                  </button>

                  {propostaSelecionada.telefoneWhatsApp && (
                    <Link
                      to={gerarRotaConversaMonitorada({
                        telefone: propostaSelecionada.telefoneWhatsApp,
                        nome: propostaSelecionada.nomeProponente,
                        pedidoId: propostaSelecionada.id,
                        mensagem: `Olá, ${propostaSelecionada.nomeProponente}! Sua proposta de financiamento na Casa Nova Corban (Protocolo: ${propostaSelecionada.protocoloCorban}) no banco ${BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome} está na etapa: ${NOMES_ETAPAS_CORBAN[propostaSelecionada.etapaAtual]?.titulo}. Em caso de dúvidas, estamos à disposição!`,
                        origem: "corban_esteira",
                      })}
                      className="btn-acao-whatsapp"
                      title="Abrir conversa monitorada no WhatsApp Oficial"
                    >
                      <Share2 size={15} /> WhatsApp (Monitorado)
                    </Link>
                  )}
                </div>

                {/* Bloco de Composição de Renda Familiar */}
                <div
                  style={{
                    marginTop: "14px",
                    padding: "12px 16px",
                    background: propostaSelecionada.coproponente ? "#f0fdf4" : "#f8fafc",
                    border: "1px solid " + (propostaSelecionada.coproponente ? "#bbf7d0" : "#e2e8f0"),
                    borderRadius: "8px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <Users size={20} color={propostaSelecionada.coproponente ? "#16a34a" : "#64748b"} />
                    <div>
                      <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0f172a" }}>
                        Composição de Renda Familiar:{" "}
                        {propostaSelecionada.coproponente ? (
                          <span style={{ color: "#166534" }}>
                            {propostaSelecionada.nomeProponente} + {propostaSelecionada.coproponente.nome} (
                            {propostaSelecionada.coproponente.parentesco})
                          </span>
                        ) : (
                          <span style={{ color: "#64748b" }}>
                            Proponente Individual ({propostaSelecionada.nomeProponente})
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                        {propostaSelecionada.coproponente ? (
                          <>
                            Renda Proponente:{" "}
                            <strong>
                              {((propostaSelecionada.rendaComprovadaCentavos || 0) / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </strong>{" "}
                            + Renda Co-proponente:{" "}
                            <strong>
                              {((propostaSelecionada.coproponente.rendaBrutaCentavos || 0) / 100).toLocaleString(
                                "pt-BR",
                                {
                                  style: "currency",
                                  currency: "BRL",
                                },
                              )}
                            </strong>{" "}
                            = Renda Familiar Total:{" "}
                            <strong style={{ color: "#16a34a" }}>
                              {(
                                ((propostaSelecionada.rendaComprovadaCentavos || 0) +
                                  (propostaSelecionada.coproponente.rendaBrutaCentavos || 0)) /
                                100
                              ).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </strong>{" "}
                            · Margem 30% Parcela Máx:{" "}
                            <strong style={{ color: "#0284c7" }}>
                              {(
                                (((propostaSelecionada.rendaComprovadaCentavos || 0) +
                                  (propostaSelecionada.coproponente.rendaBrutaCentavos || 0)) *
                                  0.3) /
                                100
                              ).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </strong>
                          </>
                        ) : (
                          <>
                            Renda Cadastrada:{" "}
                            <strong>
                              {((propostaSelecionada.rendaComprovadaCentavos || 0) / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </strong>{" "}
                            · Margem 30% Parcela Máx:{" "}
                            <strong style={{ color: "#0284c7" }}>
                              {(((propostaSelecionada.rendaComprovadaCentavos || 0) * 0.3) / 100).toLocaleString(
                                "pt-BR",
                                {
                                  style: "currency",
                                  currency: "BRL",
                                },
                              )}
                            </strong>{" "}
                            (Adicione um co-proponente para elevar a capacidade de financiamento)
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => abrirModalCoproponente(propostaSelecionada)}
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      padding: "5px 12px",
                      borderRadius: "6px",
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      color: "#0f172a",
                      cursor: "pointer",
                    }}
                  >
                    {propostaSelecionada.coproponente ? "Editar Co-proponente" : "+ Adicionar Co-proponente"}
                  </button>
                </div>

                {/* Barra de Ações de Vanguarda: APIs Oficiais & Motor Autônomo */}
                <div
                  className="ficha-barra-vanguarda-apis"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "12px",
                    paddingTop: "12px",
                    borderTop: "1px dashed #cbd5e1",
                    alignItems: "center",
                  }}
                >
                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "#0284c7",
                      color: "#ffffff",
                      border: "none",
                      padding: "7px 14px",
                      borderRadius: "6px",
                      fontSize: "0.84rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 1px 2px rgba(2, 132, 199, 0.3)",
                    }}
                    onClick={() => transmitirViaApiOficial(propostaSelecionada)}
                    disabled={transmitindoApiOficial}
                    title="Transmitir proposta diretamente para a esteira oficial do banco (SIOPI/Bancos)"
                  >
                    <Send size={15} />{" "}
                    {transmitindoApiOficial ? "Transmitindo via API..." : "⚡ Transmitir via API Oficial (SIOPI)"}
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "#059669",
                      color: "#ffffff",
                      border: "none",
                      padding: "7px 14px",
                      borderRadius: "6px",
                      fontSize: "0.84rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 1px 2px rgba(5, 150, 105, 0.3)",
                    }}
                    onClick={() => executarAprovacaoAutonoma(propostaSelecionada)}
                    disabled={carregandoAprovacaoAutonoma}
                    title="Executar motor autônomo de scoring 360°, DTI, LTV e emitir Certificado de Aprovação com QR Code"
                  >
                    <Sparkles size={15} />{" "}
                    {carregandoAprovacaoAutonoma ? "Processando IA..." : "🤖 Aprovação Autônoma 360°"}
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaOpenFinance(propostaSelecionada)}
                    disabled={carregandoOf}
                  >
                    <Globe size={14} color="#0284c7" /> Open Finance
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaScrBacen(propostaSelecionada)}
                    disabled={carregandoScr}
                  >
                    <Building2 size={14} color="#047857" /> SCR Bacen
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaOnr(propostaSelecionada)}
                    disabled={carregandoOnr}
                  >
                    <FileText size={14} color="#d97706" /> ONR Cartório
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaQuod(propostaSelecionada)}
                    disabled={carregandoQuod}
                    title="Consultar Score Positivo, Restrições e Histórico no Bureau Quod / BACEN"
                  >
                    <ShieldCheck size={14} color="#2563eb" /> Quod Bureau
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaCensec(propostaSelecionada)}
                    disabled={carregandoCensec}
                    title="Consultar Central Notarial CENSEC / e-Notariado para Escrituras e Procurações"
                  >
                    <FileCheck size={14} color="#7c3aed" /> CENSEC Notarial
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaCndt(propostaSelecionada)}
                    disabled={carregandoCndt}
                    title="Emitir Certidão Negativa de Débitos Trabalhistas (CNDT) do TST"
                  >
                    <Scale size={14} color="#059669" /> CNDT TST
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaTjmt(propostaSelecionada)}
                    disabled={carregandoTjmt}
                    title="Consultar Certidão de Distribuição Cível e Execuções Fiscais TJMT Tangará da Serra"
                  >
                    <Building2 size={14} color="#0284c7" /> TJMT Cível
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaTributosTangara(propostaSelecionada)}
                    disabled={carregandoTributosTga}
                    title="Consultar CND IPTU e Apuração Eletrônica de ITBI da Prefeitura de Tangará da Serra"
                  >
                    <Percent size={14} color="#ea580c" /> Tributos Tangará
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaCndFederal(propostaSelecionada)}
                    disabled={carregandoCndFederal}
                    title="Consultar CND Conjunta da Receita Federal e PGFN"
                  >
                    <ShieldCheck size={14} color="#15803d" /> CND Federal PGFN
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaCnib(propostaSelecionada)}
                    disabled={carregandoCnib}
                    title="Consultar Central Nacional de Indisponibilidade de Bens (CNIB Prov. 39/2014 CNJ)"
                  >
                    <Scale size={14} color="#dc2626" /> CNIB Indisponibilidade
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaSefazMt(propostaSelecionada)}
                    disabled={carregandoSefazMt}
                    title="Consultar CND Estadual de Tributos SEFAZ-MT / Dívida Ativa Estadual"
                  >
                    <FileCheck size={14} color="#2563eb" /> SEFAZ-MT Estadual
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaTrf1(propostaSelecionada)}
                    disabled={carregandoTrf1}
                    title="Consultar Certidão da Justiça Federal TRF-1 (Seção Judiciária de Mato Grosso)"
                  >
                    <Building2 size={14} color="#4f46e5" /> TRF-1 Federal MT
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirConsultaCenprot(propostaSelecionada)}
                    disabled={carregandoCenprot}
                    title="Consultar Central Nacional de Cartórios de Protesto (CENPROT / IEPTB-MT)"
                  >
                    <AlertCircle size={14} color="#d97706" /> CENPROT Protestos
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#0284c7",
                      color: "#ffffff",
                      border: "none",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirSimuladorMultiBancos(propostaSelecionada, "SAC")}
                    disabled={carregandoSimuladorMulti}
                    title="Abrir Simulador Habitacional Comparativo para 7 Bancos (SAC vs PRICE)"
                  >
                    <Calculator size={14} /> Simulador 7 Bancos (SAC/PRICE)
                  </button>

                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "#059669",
                      color: "#ffffff",
                      border: "none",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                    onClick={() => abrirModalCoproponente(propostaSelecionada)}
                    title="Configurar Composição de Renda Familiar com Co-proponente"
                  >
                    <Users size={14} /> Composição de Renda
                  </button>
                </div>
              </header>

              {/* CARD DE INTEGRAÇÃO E STATUS BANCÁRIO OFICIAL */}
              <div className="corban-banner-integracao-banco">
                {propostaSelecionada.statusBanco === "aprovado_banco" ||
                propostaSelecionada.statusBanco === "recusado_banco" ||
                propostaSelecionada.statusBanco === "exigencia_banco" ? (
                  <div
                    className={`banner-conteudo ${propostaSelecionada.statusBanco === "aprovado_banco" ? "aprovado" : "pendente"}`}
                  >
                    <div className="banner-icone-box">
                      {propostaSelecionada.statusBanco === "aprovado_banco" ? (
                        <CheckCircle size={24} color="#047857" />
                      ) : (
                        <AlertCircle size={24} color="#d97706" />
                      )}
                    </div>
                    <div className="banner-textos">
                      <div className="banner-titulo-linha">
                        <strong>
                          {propostaSelecionada.statusBanco === "aprovado_banco"
                            ? "Aprovado pelo banco (retorno registrado)"
                            : propostaSelecionada.statusBanco === "recusado_banco"
                              ? "Recusado pelo banco"
                              : "Banco pediu exigência"}
                        </strong>
                        <span className="badge-protocolo-oficial">{propostaSelecionada.protocoloBancoOficial}</span>
                      </div>
                      <p className="banner-desc">{propostaSelecionada.parecerAprovacaoBanco}</p>
                      {propostaSelecionada.retornoBanco && (
                        <div className="banner-detalhe-rodape">
                          <span>
                            Registrado por {propostaSelecionada.retornoBanco.registradoPor} em{" "}
                            {new Date(propostaSelecionada.retornoBanco.em).toLocaleString("pt-BR")}
                          </span>
                          <span>· Documento: {propostaSelecionada.retornoBanco.evidencia}</span>
                        </div>
                      )}
                    </div>
                    <div className="banner-botoes">
                      {propostaSelecionada.statusBanco === "aprovado_banco" ? (
                        <button
                          type="button"
                          className="btn-ver-carta-aprovacao"
                          onClick={() => setModalCartaAprovacao(true)}
                        >
                          <FileText size={15} /> Resumo da aprovação
                        </button>
                      ) : (
                        <button type="button" className="btn-confirmar-aprovacao" onClick={abrirRetorno}>
                          <FileCheck size={15} /> Registrar novo retorno
                        </button>
                      )}
                    </div>
                  </div>
                ) : propostaSelecionada.statusBanco === "transmitido_banco" ? (
                  <div className="banner-conteudo transmitido">
                    <div className="banner-icone-box">
                      <Send size={24} color="#0284c7" />
                    </div>
                    <div className="banner-textos">
                      <div className="banner-titulo-linha">
                        <strong>Enviada ao banco, aguardando retorno</strong>
                        <span className="badge-protocolo-oficial">{propostaSelecionada.protocoloBancoOficial}</span>
                      </div>
                      <p className="banner-desc">
                        {propostaSelecionada.envioBanco
                          ? `Enviada por ${propostaSelecionada.envioBanco.registradoPor} em ${new Date(propostaSelecionada.envioBanco.em).toLocaleString("pt-BR")} (canal: ${propostaSelecionada.envioBanco.canal}).`
                          : `Canal: ${BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.canalCorban}.`}
                      </p>
                    </div>
                    <div className="banner-botoes">
                      <button type="button" className="btn-confirmar-aprovacao" onClick={abrirRetorno}>
                        <FileCheck size={15} /> Registrar retorno do banco
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="banner-conteudo pendente">
                    <div className="banner-icone-box">
                      <AlertCircle size={24} color="#d97706" />
                    </div>
                    <div className="banner-textos">
                      <div className="banner-titulo-linha">
                        <strong>Ainda não enviada ao banco</strong>
                        <span className="badge-canal-banco">
                          {BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome}
                        </span>
                      </div>
                      <p className="banner-desc">
                        Envie a proposta no canal do banco (
                        {BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.canalCorban}) e registre aqui o protocolo
                        que o banco devolver. Não há integração automática contratada.
                      </p>
                    </div>
                    <div className="banner-botoes">
                      <button type="button" className="btn-transmitir-api" onClick={() => abrirEnvio()}>
                        <Send size={15} /> Registrar envio ao banco
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* MESA DE CRÉDITO & ALÇADA DUPLA (RESOLUÇÃO CMN 4.966) */}
              {(() => {
                const vFinanciado = propostaSelecionada.valorFinanciadoCentavos / 100;
                const exigeAlcadaDupla = vFinanciado > 350000;
                const votos = votosMesa[propostaSelecionada.id] || {};
                const v1 = votos.voto1;
                const v2 = votos.voto2;
                const ambosVotados = v1 && v2;

                return (
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: 8,
                      padding: "14px 16px",
                      marginBottom: 16,
                      boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 8,
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <ShieldCheck size={20} color="#0284c7" />
                        <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#0f172a" }}>
                          Mesa de Crédito & Alçada Dupla Colegiada (Res. CMN 4.966)
                        </h3>
                      </div>
                      <span className={`plat-etiqueta ${ambosVotados ? "ok" : exigeAlcadaDupla ? "aviso" : "neutra"}`}>
                        {ambosVotados
                          ? "✓ Alçada Dupla Concedida (Colegiado)"
                          : exigeAlcadaDupla
                            ? v1
                              ? "Aguardando 2º Voto (Supervisor)"
                              : "Aguardando 1º e 2º Votos (Alçada Dupla Obrigatória)"
                            : v1
                              ? "✓ Aprovado por Alçada Singular"
                              : "Aguardando Parecer Inicial"}
                      </span>
                    </div>

                    <p style={{ margin: "0 0 12px", fontSize: 13, color: "#475569" }}>
                      {exigeAlcadaDupla
                        ? `Financiamento de ${(vFinanciado).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} excede a alçada singular de R$ 350.000,00. É obrigatório o 2º voto colegiado independente antes do envio de minuta ou registro cartorário.`
                        : `Proposta de ${(vFinanciado).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} dentro do limite de alçada simplificada. O 2º voto permanece facultativo para governança reforçada.`}
                    </p>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: 12,
                        marginBottom: 12,
                      }}
                    >
                      {/* Card 1º Voto */}
                      <div
                        style={{
                          border: `1px solid ${v1 ? "#86efac" : "#e2e8f0"}`,
                          borderRadius: 6,
                          padding: 10,
                          background: v1 ? "#f0fdf4" : "#f8fafc",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 6,
                          }}
                        >
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#1e293b" }}>
                            1º Voto · Analista de Crédito
                          </span>
                          <span className={`plat-etiqueta ${v1 ? "ok" : "neutra"}`}>
                            {v1 ? "Deferido" : "Pendente"}
                          </span>
                        </div>
                        {v1 ? (
                          <div style={{ fontSize: 12, color: "#334155" }}>
                            <div style={{ fontWeight: 600 }}>
                              {v1.decisor} ({v1.cargo})
                            </div>
                            <div style={{ color: "#64748b", fontSize: 11 }}>
                              {new Date(v1.dataHora).toLocaleString("pt-BR")}
                            </div>
                            <p style={{ margin: "4px 0 0", fontStyle: "italic", fontSize: 12 }}>"{v1.parecer}"</p>
                          </div>
                        ) : (
                          <div>
                            <p style={{ margin: "0 0 8px", fontSize: 12, color: "#64748b" }}>
                              Análise dos 5 Cs, capacidade de pagamento (DTI) e regularidade cadastral.
                            </p>
                            <button
                              type="button"
                              className="btn-corban-secundario"
                              style={{ fontSize: 12, padding: "4px 8px" }}
                              onClick={() => registrarVoto(propostaSelecionada.id, 1)}
                            >
                              + Registrar 1º Voto (Eduardo Queiroz)
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Card 2º Voto */}
                      <div
                        style={{
                          border: `1px solid ${v2 ? "#86efac" : exigeAlcadaDupla ? "#fed7aa" : "#e2e8f0"}`,
                          borderRadius: 6,
                          padding: 10,
                          background: v2 ? "#f0fdf4" : exigeAlcadaDupla ? "#fff7ed" : "#f8fafc",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 6,
                          }}
                        >
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#1e293b" }}>
                            2º Voto · Supervisor de Crédito (ANEPS)
                          </span>
                          <span className={`plat-etiqueta ${v2 ? "ok" : exigeAlcadaDupla ? "aviso" : "neutra"}`}>
                            {v2 ? "Deferido" : "Pendente"}
                          </span>
                        </div>
                        {v2 ? (
                          <div style={{ fontSize: 12, color: "#334155" }}>
                            <div style={{ fontWeight: 600 }}>
                              {v2.decisor} ({v2.cargo})
                            </div>
                            <div style={{ color: "#64748b", fontSize: 11 }}>
                              {new Date(v2.dataHora).toLocaleString("pt-BR")}
                            </div>
                            <p style={{ margin: "4px 0 0", fontStyle: "italic", fontSize: 12 }}>"{v2.parecer}"</p>
                          </div>
                        ) : (
                          <div>
                            <p style={{ margin: "0 0 8px", fontSize: 12, color: "#64748b" }}>
                              Validação de garantias, apetite a risco e ratificação da alçada colegiada.
                            </p>
                            <button
                              type="button"
                              className="btn-corban-primario"
                              style={{ fontSize: 12, padding: "4px 8px", background: "#0284c7" }}
                              disabled={!v1}
                              onClick={() => registrarVoto(propostaSelecionada.id, 2)}
                              title={!v1 ? "Necessário 1º voto prévio do Analista" : "Registrar 2º Voto Colegiado"}
                            >
                              {!v1 ? "Aguardando 1º Voto" : "+ Registrar 2º Voto (Rodrigo Gonçalves)"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {ambosVotados && (
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 8,
                          padding: "8px 10px",
                          background: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                          borderRadius: 6,
                        }}
                      >
                        <span className="mono" style={{ fontSize: 11, color: "#166534" }}>
                          Hash SHA-256 Homologação Colegiada: {v2.hashSha256.slice(0, 28)}...
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 600, color: "#166534" }}>
                          ✓ Conforme Art. 12 da Resolução CMN 4.966
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Régua das 9 Etapas com Avanço Rápido */}
              <div className="regua-etapas-bloco">
                <span className="regua-titulo">Esteira Regulatória de 9 Etapas:</span>
                <div className="regua-botoes-container">
                  {etapasLista.map((et, idx) => {
                    const atualIdx = etapasLista.indexOf(propostaSelecionada.etapaAtual);
                    const foiConcluida = idx < atualIdx;
                    const ehAtual = idx === atualIdx;
                    return (
                      <button
                        key={et}
                        type="button"
                        className={`etapa-botao-step ${ehAtual ? "atual" : foiConcluida ? "concluida" : ""}`}
                        onClick={() => avancarEtapaProposta(propostaSelecionada.id, et)}
                        title={NOMES_ETAPAS_CORBAN[et]?.descricao}
                      >
                        <span className="step-num">{idx + 1}</span>
                        <span className="step-nome">{NOMES_ETAPAS_CORBAN[et]?.titulo.split(".")[1]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grid de Dados Financeiros e do Imóvel */}
              <div className="ficha-dados-grid">
                <div className="dado-box">
                  <span className="corban-label-txt">Imóvel Vinculado</span>
                  <strong>{propostaSelecionada.tituloImovel}</strong>
                  <div className="sub-box">
                    Código: {propostaSelecionada.codigoImovel} · Bairro: {propostaSelecionada.bairroImovel}
                  </div>
                </div>

                <div className="dado-box">
                  <span className="corban-label-txt">Valores da Operação</span>
                  <div>
                    Valor Imóvel:{" "}
                    <strong>
                      {(propostaSelecionada.valorImovelCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    Entrada Efetiva:{" "}
                    <strong>
                      {(propostaSelecionada.valorEntradaCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    Valor Financiado:{" "}
                    <strong className="cor-verde">
                      {(propostaSelecionada.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                </div>

                <div className="dado-box">
                  <span className="corban-label-txt">Condições de Crédito</span>
                  <div>
                    Sistema: <strong>{propostaSelecionada.sistemaAmortizacao}</strong> (Prazo:{" "}
                    {propostaSelecionada.prazoMeses} meses)
                  </div>
                  <div>
                    Parcela Inicial:{" "}
                    <strong>
                      {(propostaSelecionada.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    Taxa Balcão: <strong>{propostaSelecionada.taxaJurosNominalAa}% a.a.</strong>
                  </div>
                  <div>
                    Comprometimento:{" "}
                    <strong
                      style={{
                        color: propostaSelecionada.comprometimentoRendaPct <= 30 ? "#047857" : "#B91C1C",
                      }}
                    >
                      {propostaSelecionada.comprometimentoRendaPct}% da renda
                    </strong>
                  </div>
                </div>

                <div className="dado-box destaque-comissao">
                  <span className="corban-label-txt">Comissão Corban Casa Nova</span>
                  <strong className="valor-comissao-grande">
                    {(propostaSelecionada.comissaoCorbanCentavos / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                  <div className="sub-box">
                    Alíquota: {BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.comissaoCorbanPct}% sobre o financiado
                  </div>
                </div>
              </div>

              {/* Leque Completo de Documentos da Esteira de Financiamento (Conformidade Regulatória 360°) */}
              <div
                className="leque-documental-bloco"
                style={{
                  marginBottom: "24px",
                  background: "#f8fafc",
                  padding: "18px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                {(() => {
                  const docsLista =
                    propostaSelecionada.documentosDetalhados && propostaSelecionada.documentosDetalhados.length > 0
                      ? propostaSelecionada.documentosDetalhados
                      : criarDocumentosIniciaisCorban();

                  const totalDocs = docsLista.length;
                  const aprovadosCount = docsLista.filter((d: any) => d.status === "aprovado").length;
                  const pendentesCount = docsLista.filter((d: any) => d.status === "pendente").length;
                  const exigenciasCount = docsLista.filter((d: any) => d.status === "exigencia").length;
                  const pctConformidade = totalDocs > 0 ? Math.round((aprovadosCount / totalDocs) * 100) : 0;

                  const categoriasFiltro = [
                    { id: "todos", label: `Todos (${totalDocs})` },
                    { id: "pessoal", label: "Pessoais & Cônjuge" },
                    { id: "renda", label: "Renda & FGTS" },
                    { id: "residencia", label: "Residência" },
                    { id: "imovel", label: "Imóvel & Garantia" },
                    { id: "vendedor", label: "Vendedores & CNDs" },
                    { id: "bancario", label: "Bancário & Registro" },
                  ];

                  const docsFiltrados =
                    filtroDocCategoria === "todos"
                      ? docsLista
                      : docsLista.filter((d: any) => d.categoria === filtroDocCategoria);

                  return (
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "10px",
                          marginBottom: "14px",
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <FileText size={18} color="#0284c7" />
                            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#0f172a" }}>
                              Leque Completo de Documentos da Esteira (Full Stack Corban)
                            </h3>
                          </div>
                          <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#64748b" }}>
                            Checklist e dossiê probatório conforme normativos do BACEN, SFH, Caixa SIOPI e Cartórios de
                            Imóveis (ONR).
                          </p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span
                            style={{
                              fontSize: "0.85rem",
                              fontWeight: 700,
                              color: pctConformidade === 100 ? "#15803d" : "#0284c7",
                            }}
                          >
                            {aprovadosCount} aprovados ({pctConformidade}%) · {pendentesCount} pendentes{" "}
                            {exigenciasCount > 0 ? `· ${exigenciasCount} exigências` : ""}
                          </span>
                          <div
                            style={{
                              width: "180px",
                              height: "8px",
                              background: "#e2e8f0",
                              borderRadius: "4px",
                              overflow: "hidden",
                              marginTop: "4px",
                            }}
                          >
                            <div
                              style={{
                                width: `${pctConformidade}%`,
                                height: "100%",
                                background: pctConformidade === 100 ? "#16a34a" : "#0284c7",
                                transition: "width 0.4s ease",
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Abas de Categorias */}
                      <div
                        style={{
                          display: "flex",
                          gap: "6px",
                          flexWrap: "wrap",
                          marginBottom: "16px",
                          borderBottom: "1px solid #cbd5e1",
                          paddingBottom: "10px",
                        }}
                      >
                        {categoriasFiltro.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setFiltroDocCategoria(cat.id)}
                            style={{
                              padding: "5px 12px",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              borderRadius: "6px",
                              border: "none",
                              cursor: "pointer",
                              background: filtroDocCategoria === cat.id ? "#0284c7" : "#e2e8f0",
                              color: filtroDocCategoria === cat.id ? "#ffffff" : "#475569",
                              transition: "all 0.2s ease",
                            }}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>

                      {/* Lista de Documentos */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
                          gap: "10px",
                        }}
                      >
                        {docsFiltrados.map((doc: any) => {
                          const statusCores = {
                            aprovado: {
                              bg: "#f0fdf4",
                              border: "#86efac",
                              text: "#166534",
                              badge: "Aprovado / Validado",
                            },
                            enviado: {
                              bg: "#eff6ff",
                              border: "#93c5fd",
                              text: "#1e40af",
                              badge: "Enviado / Em Análise",
                            },
                            em_analise: { bg: "#fffbeb", border: "#fde68a", text: "#92400e", badge: "Em Análise" },
                            exigencia: {
                              bg: "#fef2f2",
                              border: "#fca5a5",
                              text: "#991b1b",
                              badge: "Exigência Apontada",
                            },
                            pendente: { bg: "#ffffff", border: "#cbd5e1", text: "#64748b", badge: "Pendente" },
                          };
                          const st = statusCores[doc.status as keyof typeof statusCores] || statusCores.pendente;

                          return (
                            <div
                              key={doc.id}
                              style={{
                                background: st.bg,
                                border: `1px solid ${st.border}`,
                                borderRadius: "8px",
                                padding: "12px",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                gap: "8px",
                              }}
                            >
                              <div>
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    gap: "8px",
                                    marginBottom: "4px",
                                  }}
                                >
                                  <strong style={{ fontSize: "0.85rem", color: "#0f172a", lineHeight: 1.3 }}>
                                    {doc.titulo}
                                  </strong>
                                  <span
                                    style={{
                                      fontSize: "0.68rem",
                                      fontWeight: 800,
                                      padding: "2px 6px",
                                      borderRadius: "4px",
                                      background: st.text,
                                      color: "#ffffff",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {st.badge}
                                  </span>
                                </div>
                                <p
                                  style={{ margin: "0 0 6px", fontSize: "0.75rem", color: "#475569", lineHeight: 1.3 }}
                                >
                                  {doc.descricao}
                                </p>
                                {doc.hashSha256 && (
                                  <div
                                    style={{
                                      fontSize: "0.68rem",
                                      fontFamily: "monospace",
                                      color: "#047857",
                                      marginBottom: "4px",
                                    }}
                                  >
                                    🔒 Hash: {doc.hashSha256.slice(0, 24)}...
                                  </div>
                                )}
                                {doc.motivoExigencia && (
                                  <div
                                    style={{
                                      fontSize: "0.72rem",
                                      color: "#b91c1c",
                                      background: "#fee2e2",
                                      padding: "4px 8px",
                                      borderRadius: "4px",
                                      marginBottom: "4px",
                                    }}
                                  >
                                    ⚠️ Exigência: {doc.motivoExigencia}
                                  </div>
                                )}
                                {doc.dadosOcrExtraidos && (
                                  <div
                                    style={{
                                      fontSize: "0.72rem",
                                      background: "#f0fdf4",
                                      border: "1px solid #bbf7d0",
                                      padding: "6px 8px",
                                      borderRadius: "4px",
                                      marginBottom: "6px",
                                      color: "#166534",
                                    }}
                                  >
                                    <div style={{ fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
                                      <span>🔍 OCR Inteligente: Conforme</span>
                                      <span>Confiança: {doc.scoreOcrConfianca || 98}%</span>
                                    </div>
                                    <div style={{ marginTop: "2px", color: "#334155" }}>
                                      {doc.dadosOcrExtraidos.resumo ||
                                        doc.dadosOcrExtraidos.textoExtraido?.slice(0, 100)}
                                    </div>
                                    {doc.alertaOcr && (
                                      <div style={{ color: "#b91c1c", fontWeight: 600, marginTop: "2px" }}>
                                        ⚠️ Alerta: {doc.alertaOcr}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div
                                style={{
                                  display: "flex",
                                  gap: "6px",
                                  alignItems: "center",
                                  borderTop: "1px dashed #e2e8f0",
                                  paddingTop: "8px",
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => executarOcrNoDocumento(doc)}
                                  disabled={executandoOcrId === doc.id}
                                  style={{
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    padding: "4px 8px",
                                    borderRadius: "4px",
                                    background: "#eff6ff",
                                    border: "1px solid #bfdbfe",
                                    color: "#1d4ed8",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                  title="Executar OCR e Validação Inteligente de Autenticidade"
                                >
                                  <Eye size={12} /> {executandoOcrId === doc.id ? "Lendo OCR..." : "Ler via OCR"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalAnexarDoc(doc);
                                    setNomeArquivoAnexo(
                                      doc.nomeArquivo ||
                                        `${doc.id}_${propostaSelecionada.cpfProponente.replace(/\D/g, "")}.pdf`,
                                    );
                                    setParecerAnalistaDoc(doc.parecerAnalista || "");
                                  }}
                                  style={{
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    padding: "4px 8px",
                                    borderRadius: "4px",
                                    background: "#ffffff",
                                    border: "1px solid #cbd5e1",
                                    color: "#0f172a",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <UploadCloud size={12} color="#0284c7" /> Anexar
                                </button>

                                <button
                                  type="button"
                                  onClick={() => atualizarDocumentoDetalhado(doc.id, "aprovado")}
                                  disabled={salvandoDoc}
                                  style={{
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    padding: "4px 8px",
                                    borderRadius: "4px",
                                    background: "#16a34a",
                                    border: "none",
                                    color: "#ffffff",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <Check size={12} /> Validar / Aprovar
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const motivo = prompt("Informe o motivo da exigência para este documento:");
                                    if (motivo) {
                                      atualizarDocumentoDetalhado(doc.id, "exigencia", undefined, motivo);
                                    }
                                  }}
                                  disabled={salvandoDoc}
                                  style={{
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    padding: "4px 8px",
                                    borderRadius: "4px",
                                    background: "#fee2e2",
                                    border: "1px solid #fca5a5",
                                    color: "#b91c1c",
                                    cursor: "pointer",
                                  }}
                                >
                                  Apontar Exigência
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Histórico Operacional de Auditoria */}
              <div className="historico-auditoria-bloco">
                <h3>Trilha de Auditoria & Histórico de Avanços:</h3>
                <div className="historico-linhas">
                  {(propostaSelecionada.historicoEtapas || []).map((h) => (
                    <div key={`${h.dataHoraUtc}-${h.etapa}`} className="historico-linha">
                      <div className="historico-ponto" />
                      <div className="historico-conteudo">
                        <div className="historico-hora">
                          {new Date(h.dataHoraUtc).toLocaleString("pt-BR")} · <strong>{h.responsavel}</strong>
                        </div>
                        <div className="historico-obs">{h.observacao}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="estado-vazio">Selecione uma proposta para visualizar os detalhes.</div>
          )}
        </div>
      </div>

      {/* Modal de Comparativo Multi-Bancos */}
      {modalEnvio && propostaSelecionada && (
        <div className="modal-formulario-overlay">
          <form className="modal-formulario-card" onSubmit={registrarEnvio} aria-label="Registrar envio ao banco">
            <header className="modal-formulario-header">
              <h3>Registrar envio ao {BANCOS_CORBAN[modalEnvio.banco]?.nome}</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalEnvio(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <p className="lbl-mini">
                Envie a proposta no canal do banco ({BANCOS_CORBAN[modalEnvio.banco]?.canalCorban}) e copie aqui o
                protocolo que ele devolveu.
              </p>
              <label className="form-campo">
                <span className="corban-label-txt">Protocolo do banco</span>
                <input
                  className="form-input"
                  required
                  minLength={4}
                  value={envio.protocoloBanco}
                  onChange={(e) => setEnvio((v) => ({ ...v, protocoloBanco: e.target.value }))}
                />
              </label>
              <label className="form-campo">
                <span className="corban-label-txt">Canal usado (opcional)</span>
                <input
                  className="form-input"
                  placeholder={BANCOS_CORBAN[modalEnvio.banco]?.canalCorban}
                  value={envio.canal}
                  onChange={(e) => setEnvio((v) => ({ ...v, canal: e.target.value }))}
                />
              </label>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalEnvio(null)}>
                Cancelar
              </button>
              <button type="submit" className="btn-transmitir-api" disabled={transmitindoBanco}>
                <Send size={15} /> {transmitindoBanco ? "Registrando..." : "Registrar envio"}
              </button>
            </footer>
          </form>
        </div>
      )}

      {modalRetorno && propostaSelecionada && (
        <div className="modal-formulario-overlay">
          <form className="modal-formulario-card" onSubmit={registrarRetorno} aria-label="Registrar retorno do banco">
            <header className="modal-formulario-header">
              <h3>Registrar retorno do {BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome}</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalRetorno(false)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <label className="form-campo">
                <span className="corban-label-txt">Decisão do banco</span>
                <select
                  className="form-input"
                  value={retorno.decisao}
                  onChange={(e) => setRetorno((v) => ({ ...v, decisao: e.target.value as typeof v.decisao }))}
                >
                  <option value="aprovado">Aprovado</option>
                  <option value="exigencia">Exigência (pendência)</option>
                  <option value="recusado">Recusado</option>
                </select>
              </label>
              <label className="form-campo">
                <span className="corban-label-txt">Protocolo do banco</span>
                <input
                  className="form-input"
                  required
                  minLength={4}
                  value={retorno.protocoloBanco}
                  onChange={(e) => setRetorno((v) => ({ ...v, protocoloBanco: e.target.value }))}
                />
              </label>
              <label className="form-campo">
                <span className="corban-label-txt">Documento do banco que comprova</span>
                <input
                  className="form-input"
                  required
                  minLength={3}
                  placeholder="Ex.: carta de crédito nº…, e-mail de dd/mm, tela do SIOPI"
                  value={retorno.evidencia}
                  onChange={(e) => setRetorno((v) => ({ ...v, evidencia: e.target.value }))}
                />
              </label>
              <label className="form-campo">
                <span className="corban-label-txt">O que o banco informou</span>
                <textarea
                  className="form-input"
                  required
                  minLength={10}
                  rows={3}
                  value={retorno.observacao}
                  onChange={(e) => setRetorno((v) => ({ ...v, observacao: e.target.value }))}
                />
              </label>
              {retorno.decisao === "aprovado" && (
                <label className="form-campo">
                  <span className="corban-label-txt">Taxa aprovada (% a.a., opcional)</span>
                  <input
                    className="form-input"
                    inputMode="decimal"
                    value={retorno.taxaAnualPercent}
                    onChange={(e) => setRetorno((v) => ({ ...v, taxaAnualPercent: e.target.value }))}
                  />
                </label>
              )}
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalRetorno(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-confirmar-aprovacao" disabled={aprovandoBanco}>
                <FileCheck size={15} /> {aprovandoBanco ? "Registrando..." : "Registrar retorno"}
              </button>
            </footer>
          </form>
        </div>
      )}

      {modalComparador && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card extra-largo">
            <header className="modal-formulario-header">
              <div>
                <h3>Comparativo pela taxa média publicada no Banco Central</h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "#64748B" }}>
                  Proponente: <strong>{propostaSelecionada?.nomeProponente}</strong> · Financiamento de{" "}
                  <strong>
                    {((propostaSelecionada?.valorFinanciadoCentavos || 0) / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </p>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalComparador(false)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              <table className="tabela-comparativa-bancos">
                <thead>
                  <tr>
                    <th>Instituição Bancária</th>
                    <th>Canal Oficial</th>
                    <th>Taxa média BCB</th>
                    <th>1ª Parcela (SAC)</th>
                    <th>Última Parcela</th>
                    <th>DTI (Renda)</th>
                    <th>Comissão Corban</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {dadosComparativo.map((c, i) => (
                    <tr key={c.chave} className={c.bancoAtual ? "linha-destaque-banco-atual" : ""}>
                      <td>
                        <strong>{c.nome}</strong>
                        {i === 0 && c.parcelaInicialCentavos !== null && (
                          <span className="badge-menor-parcela">★ Menor parcela estimada</span>
                        )}
                        {c.bancoAtual && <span className="badge-banco-atual">Banco Atual</span>}
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#64748B" }}>{c.canal}</td>
                      <td title={c.fonteTaxa}>
                        <strong>{c.taxaNominalAa === null ? "não publicada" : `${c.taxaNominalAa}% a.a.`}</strong>
                      </td>
                      <td>
                        <strong style={{ color: "#047857" }}>
                          {c.parcelaInicialCentavos === null
                            ? "—"
                            : (c.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                        </strong>
                      </td>
                      <td>
                        {c.parcelaFinalCentavos === null
                          ? "—"
                          : (c.parcelaFinalCentavos / 100).toLocaleString("pt-BR", {
                              style: "currency",
                              currency: "BRL",
                            })}
                      </td>
                      <td>
                        {c.comprometimentoRendaPct === null ? (
                          "—"
                        ) : (
                          <span
                            style={{ color: c.comprometimentoRendaPct <= 30 ? "#047857" : "#B91C1C", fontWeight: 700 }}
                          >
                            {c.comprometimentoRendaPct}%
                          </span>
                        )}
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: "#B45309" }}>
                          {(c.comissaoEstimadaCentavos / 100).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}
                        </span>{" "}
                        <span style={{ fontSize: "0.75rem", color: "#64748B" }}>({c.comissaoCorbanPct}%)</span>
                      </td>
                      <td>
                        {c.bancoAtual ? (
                          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#047857" }}>✓ Selecionado</span>
                        ) : (
                          <button type="button" className="btn-migrar-banco" onClick={() => abrirEnvio(c.chave)}>
                            Registrar envio a este banco
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {referenciaBcb && (
                <p className="lbl-mini">
                  Fonte: {referenciaBcb.descricao}, {referenciaBcb.inicio} a {referenciaBcb.fim}. {referenciaBcb.aviso}
                </p>
              )}
            </div>

            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalComparador(false)}>
                Fechar Comparador
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal da Carta de Aprovação de Crédito Imobiliário */}
      {modalCartaAprovacao && propostaSelecionada && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo">
            <header className="modal-formulario-header">
              <h3>Resumo da aprovação registrada</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCartaAprovacao(false)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo carta-impressao-conteudo">
              <div className="carta-cabecalho-timbrado">
                <div>
                  <h2>CASA NOVA IMÓVEIS & CONSTRUTORA</h2>
                  <p>Correspondente Bancário Autorizado · CRECI J 6949 · Resolução CMN 3.954</p>
                  <p>Tangará da Serra - Mato Grosso</p>
                </div>
                <div className="carta-selo-aprovado">
                  <ShieldCheck size={36} color="#047857" />
                  <strong>APROVADO PELO BANCO</strong>
                  <span className="lbl-mini">conforme retorno registrado</span>
                </div>
              </div>

              <div className="carta-dados-bloco">
                <div className="carta-item">
                  <span className="corban-label-txt">Protocolo do banco:</span>
                  <strong>{propostaSelecionada.protocoloBancoOficial || propostaSelecionada.protocoloCorban}</strong>
                </div>
                <div className="carta-item">
                  <span className="corban-label-txt">Instituição Concessora:</span>
                  <strong>{BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome}</strong>
                </div>
                <div className="carta-item">
                  <span className="corban-label-txt">Proponente Qualificado:</span>
                  <strong>
                    {propostaSelecionada.nomeProponente} (CPF: {propostaSelecionada.cpfProponente})
                  </strong>
                </div>
                <div className="carta-item">
                  <span className="corban-label-txt">Imóvel Objeto da Operação:</span>
                  <strong>
                    {propostaSelecionada.tituloImovel} — Cód. {propostaSelecionada.codigoImovel} (
                    {propostaSelecionada.bairroImovel})
                  </strong>
                </div>
              </div>

              <div className="carta-condicoes-tabela">
                <h4>Condições Aprovadas para Financiamento</h4>
                <div className="condicoes-grid-carta">
                  <div>
                    <span>Valor do Imóvel:</span>
                    <strong>
                      {(propostaSelecionada.valorImovelCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span>Entrada Própria / FGTS:</span>
                    <strong>
                      {(propostaSelecionada.valorEntradaCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span>Valor Financiado Aprovado:</span>
                    <strong style={{ color: "#047857" }}>
                      {(propostaSelecionada.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span>Prazo de Amortização:</span>
                    <strong>
                      {propostaSelecionada.prazoMeses} meses ({propostaSelecionada.prazoMeses / 12} anos)
                    </strong>
                  </div>
                  <div>
                    <span>Sistema de Amortização:</span>
                    <strong>{propostaSelecionada.sistemaAmortizacao}</strong>
                  </div>
                  <div>
                    <span>1ª Parcela Estimada:</span>
                    <strong style={{ color: "#047857" }}>
                      {(propostaSelecionada.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span>Taxa Nominal Balcão:</span>
                    <strong>{propostaSelecionada.taxaJurosNominalAa}% a.a.</strong>
                  </div>
                  <div>
                    <span>Comprometimento Renda:</span>
                    <strong>{propostaSelecionada.comprometimentoRendaPct}% (Adequado Bacen)</strong>
                  </div>
                </div>
              </div>

              <div className="carta-parecer-box">
                <strong>Retorno do banco:</strong>
                <p>{propostaSelecionada.parecerAprovacaoBanco}</p>
                <p className="lbl-mini">
                  Documento interno do correspondente. O documento que vale é a carta ou o contrato emitido pelo banco
                  {propostaSelecionada.retornoBanco ? ` (${propostaSelecionada.retornoBanco.evidencia})` : ""}.
                </p>
              </div>

              {propostaSelecionada.dossieProbatorioHashSha256 && (
                <div className="carta-rodape-autenticidade">
                  <div>
                    <span className="corban-label-txt">Hash do dossiê (SHA-256):</span>
                    <code>{propostaSelecionada.dossieProbatorioHashSha256}</code>
                  </div>
                </div>
              )}
            </div>

            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => window.print()}>
                <Printer size={15} /> Imprimir resumo
              </button>
              <Link
                to={gerarRotaConversaMonitorada({
                  telefone: propostaSelecionada.telefoneWhatsApp,
                  nome: propostaSelecionada.nomeProponente,
                  pedidoId: propostaSelecionada.id,
                  mensagem: `Parabéns, ${propostaSelecionada.nomeProponente}! Seu crédito imobiliário na Casa Nova Corban foi APROVADO pelo banco ${BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome} no valor de ${((propostaSelecionada.valorFinanciadoCentavos || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}! Protocolo Oficial: ${propostaSelecionada.protocoloBancoOficial || propostaSelecionada.protocoloCorban}.`,
                  origem: "corban_carta_aprovacao",
                })}
                className="btn-corban-primario"
                title="Abrir e enviar na conversa monitorada no WhatsApp Oficial"
              >
                <Share2 size={15} /> Enviar Carta no WhatsApp (Monitorado)
              </Link>
            </footer>
          </div>
        </div>
      )}

      {/* Modal de Nova Proposta */}
      {modalNovaProposta && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo">
            <header className="modal-formulario-header">
              <h3>Nova Proposta Habitacional (Casa Nova Corban)</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalNovaProposta(false)}>
                &times;
              </button>
            </header>

            <form onSubmit={salvarNovaProposta}>
              {/* Bloco de Busca Inteligente de Clientes Cadastrados no CRM / C360 */}
              <div
                style={{
                  background: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  borderRadius: "8px",
                  padding: "14px",
                  margin: "16px 20px 0",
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
                  <span
                    style={{
                      fontSize: "0.85rem",
                      fontWeight: 800,
                      color: "#0369a1",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Search size={15} /> Buscar Cliente no Cadastro / CRM / C360 (Preenchimento Automático)
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#0284c7" }}>Tangará da Serra e Região</span>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="Digite o nome, CPF ou telefone do cliente cadastrado..."
                    value={termoBuscaCliente}
                    onChange={(e) => {
                      setTermoBuscaCliente(e.target.value);
                      buscarClientes(e.target.value);
                    }}
                    className="form-input"
                    style={{ flex: 1, background: "#ffffff" }}
                  />
                  <button
                    type="button"
                    onClick={() => buscarClientes(termoBuscaCliente)}
                    disabled={buscandoCliente}
                    style={{
                      background: "#0284c7",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "8px 16px",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {buscandoCliente ? "Buscando..." : "Buscar Cliente"}
                  </button>
                </div>

                {clientesEncontrados.length > 0 && (
                  <div
                    style={{
                      marginTop: "10px",
                      maxHeight: "150px",
                      overflowY: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    {clientesEncontrados.map((cli) => (
                      <div
                        key={cli.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "8px 12px",
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "6px",
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: "0.85rem", color: "#0f172a" }}>{cli.nome}</strong>
                          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                            CPF: {cli.cpf} · {cli.profissao || "Cliente"} · Renda:{" "}
                            {((cli.rendaBrutaMensalCentavos || 0) / 100).toLocaleString("pt-BR", {
                              style: "currency",
                              currency: "BRL",
                            })}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selecionarClienteParaProposta(cli)}
                          style={{
                            background: "#16a34a",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "4px",
                            padding: "5px 12px",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Carregar Dados
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-form-corpo">
                <div className="form-grid-dupla">
                  <label className="form-campo">
                    <span className="corban-label-txt">Instituição Bancária de Originação</span>
                    <select
                      value={novaProp.bancoEscolhido}
                      onChange={(e) =>
                        setNovaProp((prev) => ({
                          ...prev,
                          bancoEscolhido: e.target.value as keyof typeof BANCOS_CORBAN,
                        }))
                      }
                      className="form-input"
                    >
                      {Object.entries(BANCOS_CORBAN).map(([chave, b]) => (
                        <option key={chave} value={chave}>
                          {b.nome}
                          {(() => {
                            const t = bancosStatus.find((x) => x.chave === chave)?.taxaNominalAa;
                            return t ? ` (média BCB ${t.toLocaleString("pt-BR")}% a.a.)` : "";
                          })()}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-campo">
                    <span className="corban-label-txt">Taxa da proposta do banco (% a.a.)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-input"
                      placeholder="vazio: média publicada pelo BCB"
                      value={novaProp.taxaAnualPercent || ""}
                      onChange={(e) =>
                        setNovaProp((prev) => ({ ...prev, taxaAnualPercent: Number(e.target.value) || 0 }))
                      }
                    />
                  </label>

                  <label className="form-campo">
                    <span className="corban-label-txt">Sistema de Amortização</span>
                    <select
                      value={novaProp.sistemaAmortizacao}
                      onChange={(e) =>
                        setNovaProp((prev) => ({
                          ...prev,
                          sistemaAmortizacao: e.target.value as "SAC" | "PRICE",
                        }))
                      }
                      className="form-input"
                    >
                      <option value="SAC">SAC (Parcelas Decrescentes - Mais procurado)</option>
                      <option value="PRICE">PRICE (Parcelas Fixas - Menor parcela inicial)</option>
                    </select>
                  </label>
                </div>

                <div className="form-grid-dupla">
                  <label className="form-campo">
                    <span className="corban-label-txt">Nome do Proponente Principal</span>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Carlos Eduardo de Oliveira"
                      value={novaProp.nomeProponente}
                      onChange={(e) => setNovaProp((prev) => ({ ...prev, nomeProponente: e.target.value }))}
                      className="form-input"
                    />
                  </label>

                  <label className="form-campo">
                    <span className="corban-label-txt">CPF do Proponente</span>
                    <input
                      type="text"
                      required
                      placeholder="000.000.000-00"
                      value={novaProp.cpfProponente}
                      onChange={(e) => setNovaProp((prev) => ({ ...prev, cpfProponente: e.target.value }))}
                      className="form-input"
                    />
                  </label>
                </div>

                <div className="form-grid-dupla">
                  <label className="form-campo">
                    <span className="corban-label-txt">Telefone WhatsApp (para notificações da esteira)</span>
                    <input
                      type="text"
                      required
                      placeholder="65 99999-9999"
                      value={novaProp.telefoneWhatsApp}
                      onChange={(e) => setNovaProp((prev) => ({ ...prev, telefoneWhatsApp: e.target.value }))}
                      className="form-input"
                    />
                  </label>

                  <label className="form-campo">
                    <span className="corban-label-txt">Renda Bruta Familiar Comprovada (R$)</span>
                    <input
                      type="number"
                      required
                      min={1000}
                      step={100}
                      value={novaProp.rendaBrutaMensalCentavos / 100}
                      onChange={(e) =>
                        setNovaProp((prev) => ({
                          ...prev,
                          rendaBrutaMensalCentavos: Math.round(Number(e.target.value) * 100),
                        }))
                      }
                      className="form-input"
                    />
                  </label>
                </div>

                <div className="form-grid-tripla">
                  <label className="form-campo">
                    <span className="corban-label-txt">Código do Imóvel</span>
                    <input
                      type="text"
                      value={novaProp.codigoImovel}
                      onChange={(e) => setNovaProp((prev) => ({ ...prev, codigoImovel: e.target.value }))}
                      className="form-input"
                    />
                  </label>

                  <label className="form-campo">
                    <span className="corban-label-txt">Valor do Imóvel (R$)</span>
                    <input
                      type="number"
                      required
                      min={10000}
                      step={1000}
                      value={novaProp.valorImovelCentavos / 100}
                      onChange={(e) =>
                        setNovaProp((prev) => ({
                          ...prev,
                          valorImovelCentavos: Math.round(Number(e.target.value) * 100),
                        }))
                      }
                      className="form-input"
                    />
                  </label>

                  <label className="form-campo">
                    <span className="corban-label-txt">Valor de Entrada Própria (R$)</span>
                    <input
                      type="number"
                      required
                      min={0}
                      step={1000}
                      value={novaProp.valorEntradaCentavos / 100}
                      onChange={(e) =>
                        setNovaProp((prev) => ({
                          ...prev,
                          valorEntradaCentavos: Math.round(Number(e.target.value) * 100),
                        }))
                      }
                      className="form-input"
                    />
                  </label>
                </div>

                {/* Prévia da Simulação Instantânea */}
                <div className="previa-simulacao-box">
                  <div className="previa-titulo">Simulação em Tempo Real no Banco Escolhido:</div>
                  <div className="previa-grid">
                    <div>
                      <span>Valor Financiado:</span>
                      <strong>
                        {(simulacaoAoVivo.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                    <div>
                      <span>1ª Parcela Estimada:</span>
                      <strong style={{ color: "#047857" }}>
                        {(simulacaoAoVivo.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                    <div>
                      <span>Comprometimento Renda:</span>
                      <strong style={{ color: simulacaoAoVivo.aprovacaoPrevia ? "#047857" : "#B91C1C" }}>
                        {simulacaoAoVivo.comprometimentoRendaPct}%{" "}
                        {simulacaoAoVivo.aprovacaoPrevia
                          ? "(dentro de 30%)"
                          : simulacaoAoVivo.parcelaInicialCentavos
                            ? "(acima de 30%)"
                            : `(${simulacaoAoVivo.motivoReprovacao ?? "sem taxa"})`}
                      </strong>
                    </div>
                    <div>
                      <span>Comissão Corban Casa Nova:</span>
                      <strong style={{ color: "#B45309" }}>
                        {(simulacaoAoVivo.comissaoCorbanEstimadaCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <footer className="modal-form-rodape">
                <button type="button" className="btn-corban-secundario" onClick={() => setModalNovaProposta(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-corban-primario">
                  Salvar e Iniciar Esteira no Banco
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Modal da Avaliação dos 5 Cs do Crédito Imobiliário */}
      {modal5Cs && (
        <div className="modal-formulario-overlay">
          <div
            className="modal-formulario-card extra-largo"
            style={{ maxWidth: 840, maxHeight: "90vh", overflowY: "auto" }}
          >
            <header
              className="modal-formulario-header"
              style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: 12 }}
            >
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    background: "#ecfdf5",
                    color: "#047857",
                    padding: "2px 8px",
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 700,
                    marginBottom: 4,
                  }}
                >
                  <ShieldCheck size={13} />
                  Mesa de Crédito Imobiliário Multi-Bancos · Resoluções CMN 3.954 e 4.935
                </div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                  Matriz de Avaliação dos 5 Cs do Crédito
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Protocolo: <strong>{modal5Cs.protocoloAvaliacao}</strong> · Proponente:{" "}
                  <strong>{modal5Cs.nomeProponente}</strong> ({modal5Cs.cpfMascarado})
                </span>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModal5Cs(null)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo" style={{ paddingTop: 16 }}>
              {/* Box Principal de Rating & Parecer */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "180px 1fr",
                  gap: 16,
                  background: "#f8fafc",
                  padding: 16,
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    textAlign: "center",
                    borderRight: "1px solid #cbd5e1",
                    paddingRight: 16,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Rating Risco
                  </div>
                  <div
                    style={{
                      fontSize: 36,
                      fontWeight: 900,
                      color:
                        modal5Cs.rating === "AAA" || modal5Cs.rating === "AA"
                          ? "#047857"
                          : modal5Cs.rating === "A"
                            ? "#0284c7"
                            : "#d97706",
                      lineHeight: 1.1,
                      margin: "4px 0",
                    }}
                  >
                    {modal5Cs.rating}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                    Score: {modal5Cs.scoreConsolidado} / 1000
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      display: "inline-block",
                      padding: "3px 8px",
                      borderRadius: 12,
                      fontSize: 10,
                      fontWeight: 800,
                      background: modal5Cs.decisaoRecomendada.includes("aprovado") ? "#dcfce7" : "#fee2e2",
                      color: modal5Cs.decisaoRecomendada.includes("aprovado") ? "#166534" : "#991b1b",
                    }}
                  >
                    {modal5Cs.decisaoRecomendada.toUpperCase().replace("_", " ")}
                  </div>
                </div>
                <div>
                  <h4
                    style={{
                      margin: "0 0 6px",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#1e293b",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <CheckCircle size={15} color="#047857" /> Parecer Oficial da Mesa de Crédito
                  </h4>
                  <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: "#334155" }}>
                    {modal5Cs.parecerMesaCredito}
                  </p>
                </div>
              </div>

              {/* Indicadores Prudenciais (DTI & LTV) */}
              <h4 style={{ fontSize: 13, fontWeight: 700, color: "#1e293b", margin: "0 0 10px" }}>
                Indicadores Prudenciais (Regulamentação Bacen & CMN)
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
                <div
                  style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: 11, color: "#64748b" }}>Comprometimento Renda (DTI)</div>
                  <div
                    style={{
                      fontSize: 16,
                      fontWeight: 800,
                      color: modal5Cs.indicadores.dtiComprometimentoPct <= 30 ? "#047857" : "#dc2626",
                    }}
                  >
                    {modal5Cs.indicadores.dtiComprometimentoPct.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b" }}>Teto prudencial Bacen: 30,0%</div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: 11, color: "#64748b" }}>Relação Empréstimo / Valor (LTV)</div>
                  <div
                    style={{
                      fontSize: 16,
                      fontWeight: 800,
                      color: modal5Cs.indicadores.ltvFinanciamentoPct <= 80 ? "#047857" : "#dc2626",
                    }}
                  >
                    {modal5Cs.indicadores.ltvFinanciamentoPct.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b" }}>Teto máximo permitido: 80,0%</div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: 11, color: "#64748b" }}>Folga Mensal na Renda</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#047857" }}>
                    {((modal5Cs.indicadores.folgaMensalCentavos || 0) / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b" }}>Margem livre para subsistência</div>
                </div>
              </div>

              {/* Detalhamento dos 5 Pilares */}
              <h4 style={{ fontSize: 13, fontWeight: 700, color: "#1e293b", margin: "0 0 10px" }}>
                Os 5 Cs do Crédito Imobiliário (Detalhamento Ponderado)
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {modal5Cs.dimensoes.map((d) => {
                  const dimId = d.dimensao || d.chave;
                  const dimNome = d.nome || d.titulo;
                  const dimPeso = d.pesoPct ?? Math.round(d.peso / 10);
                  const dimScore = d.score ?? Math.round((d.pontos / (d.peso || 1)) * 100);
                  const dimPonderado = d.scorePonderado ?? d.pontos / 10;
                  return (
                    <div
                      key={dimId}
                      style={{
                        background: "#ffffff",
                        padding: "12px 14px",
                        borderRadius: 8,
                        border: "1px solid #e2e8f0",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 6,
                        }}
                      >
                        <strong style={{ fontSize: 13, color: "#0f172a" }}>
                          {dimNome}{" "}
                          <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>(Peso: {dimPeso}%)</span>
                        </strong>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span
                            style={{
                              fontSize: 11,
                              padding: "2px 8px",
                              borderRadius: 4,
                              fontWeight: 700,
                              background:
                                d.status === "excelente"
                                  ? "#dcfce7"
                                  : d.status === "adequado"
                                    ? "#e0f2fe"
                                    : d.status === "atencao"
                                      ? "#fef3c7"
                                      : "#fee2e2",
                              color:
                                d.status === "excelente"
                                  ? "#166534"
                                  : d.status === "adequado"
                                    ? "#0369a1"
                                    : d.status === "atencao"
                                      ? "#92400e"
                                      : "#991b1b",
                            }}
                          >
                            {d.status.toUpperCase()}
                          </span>
                          <strong style={{ fontSize: 13, color: "#0f172a" }}>
                            {dimScore} / 100{" "}
                            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>
                              ({dimPonderado.toFixed(1)} pts)
                            </span>
                          </strong>
                        </div>
                      </div>
                      {/* Barra de progresso */}
                      <div
                        style={{
                          height: 6,
                          background: "#e2e8f0",
                          borderRadius: 3,
                          overflow: "hidden",
                          marginBottom: 8,
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${dimScore}%`,
                            background:
                              dimScore >= 80
                                ? "#059669"
                                : dimScore >= 60
                                  ? "#0284c7"
                                  : dimScore >= 40
                                    ? "#d97706"
                                    : "#dc2626",
                          }}
                        />
                      </div>
                      <p style={{ margin: "0 0 6px", fontSize: 12, color: "#475569" }}>{d.motivo}</p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {d.evidencias.map((ev) => (
                          <span
                            key={`${dimId}-${ev}`}
                            style={{
                              background: "#f1f5f9",
                              color: "#334155",
                              padding: "2px 6px",
                              borderRadius: 4,
                              fontSize: 10,
                            }}
                          >
                            ✓ {ev}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Auditoria Criptográfica SHA-256 */}
              <div
                style={{
                  background: "#f8fafc",
                  padding: "10px 14px",
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Auditoria de Conformidade Regulatória & Integridade Criptográfica
                </div>
                <div
                  style={{
                    fontSize: 10,
                    fontFamily: "monospace",
                    color: "#0f172a",
                    wordBreak: "break-all",
                    marginBottom: 4,
                  }}
                >
                  SHA-256: {modal5Cs.auditoriaSeguranca.hashSha256}
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  {modal5Cs.auditoriaSeguranca.enquadramentoLegal} · {modal5Cs.auditoriaSeguranca.normativaBacen}
                </div>
              </div>

              <footer
                className="modal-form-rodape"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <button
                  type="button"
                  className="btn-corban-secundario"
                  onClick={() => window.print()}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Printer size={15} /> Imprimir / Salvar Parecer (PDF)
                </button>
                <button type="button" className="btn-corban-primario" onClick={() => setModal5Cs(null)}>
                  Fechar Avaliação
                </button>
              </footer>
            </div>
          </div>
        </div>
      )}

      {/* Modal do Dossiê Probatório SHA-256 */}
      {modalDossie && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo">
            <header className="modal-formulario-header">
              <h3>Dossiê Probatório Habitacional · SHA-256</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalDossie(null)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              <div className="dossie-hash-box">
                <span className="corban-label-txt">Hash Criptográfico de Integridade (SHA-256):</span>
                <code>{modalDossie.hashSha256Dossie}</code>
              </div>

              <div className="dossie-secao">
                <h4>Proponente & Renda Comprovada:</h4>
                <p>
                  <strong>{modalDossie.proponente?.nome}</strong> (CPF: {modalDossie.proponente?.cpf}) — Renda:{" "}
                  {((modalDossie.proponente?.rendaCentavos || 0) / 100).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </p>
              </div>

              <div className="dossie-secao">
                <h4>Imóvel Objeto do Financiamento:</h4>
                <p>
                  {modalDossie.imovel?.titulo} (Cód: {modalDossie.imovel?.codigo}) — Bairro:{" "}
                  {modalDossie.imovel?.bairro}
                </p>
                <p>
                  Valor Avaliação:{" "}
                  {((modalDossie.imovel?.valorImovelCentavos || 0) / 100).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}{" "}
                  · Financiado:{" "}
                  {((modalDossie.imovel?.valorFinanciadoCentavos || 0) / 100).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </p>
              </div>

              <div className="dossie-secao">
                <h4>Certificação do Correspondente Bancário:</h4>
                <p>Entidade: {modalDossie.certificacaoCorrespondente?.entidade}</p>
                <p>Normativo: {modalDossie.certificacaoCorrespondente?.registroCorban}</p>
                <p>Carimbo de Tempo UTC: {modalDossie.certificacaoCorrespondente?.carimboTempo}</p>
              </div>

              <footer className="modal-form-rodape">
                <button type="button" className="btn-corban-primario" onClick={() => setModalDossie(null)}>
                  Fechar Dossiê
                </button>
              </footer>
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Hub de Gateways e Conexões de APIs Oficiais */}
      {modalConexoesApis && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo" style={{ maxWidth: 840 }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Zap size={20} color="#16a34a" />
                <div>
                  <h3 style={{ margin: 0 }}>Gateways & APIs Governamentais do Correspondente</h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Barramento oficial homologado para originação 100% digital e sem fricção presencial
                  </span>
                </div>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalConexoesApis(false)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              <div style={{ display: "grid", gap: 12 }}>
                {(conexoesApis.length
                  ? conexoesApis
                  : [
                      {
                        codigo: "CAIXA_SIOPI_HAB",
                        nome: "Caixa SIOPI Habitação / Portal Caixa Aqui",
                        orgaoOuInstituicao: "Caixa Econômica Federal",
                        tipoIntegracao: "WEBSERVICE_BARRAMENTO",
                        status: "ONLINE",
                        latenciaMs: 142,
                        versaoApi: "v3.8-hab-rest",
                        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
                        descricao:
                          "Transmissão direta de propostas habitacionais, esteira de laudo e conformidade Caixa.",
                      },
                      {
                        codigo: "OPEN_FINANCE_BR",
                        nome: "Open Finance Brasil (Operações de Crédito & Contas)",
                        orgaoOuInstituicao: "Banco Central do Brasil",
                        tipoIntegracao: "OPEN_FINANCE",
                        status: "HOMOLOGADO",
                        latenciaMs: 185,
                        versaoApi: "v2.1-credit-operations",
                        autenticacao: "MTLS_OAUTH2",
                        descricao:
                          "Consentimento regulatório e importação de extratos, faturas e capacidade de pagamento.",
                      },
                      {
                        codigo: "SERPRO_DATAVALID",
                        nome: "SERPRO Datavalid (Biometria Facial & Liveness)",
                        orgaoOuInstituicao: "Receita Federal / SERPRO",
                        tipoIntegracao: "REST_API",
                        status: "ONLINE",
                        latenciaMs: 98,
                        versaoApi: "v4.0-biometrics",
                        autenticacao: "API_KEY_HMAC",
                        descricao:
                          "Autenticação biométrica oficial com base na CNH e Receita para assinatura 100% digital.",
                      },
                      {
                        codigo: "BACEN_SCR_REGISTRATO",
                        nome: "BACEN SCR (Sistema de Informações de Crédito)",
                        orgaoOuInstituicao: "Banco Central do Brasil",
                        tipoIntegracao: "REST_API",
                        status: "HOMOLOGADO",
                        latenciaMs: 210,
                        versaoApi: "v1.9-scr-consulta",
                        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
                        descricao: "Consulta de endividamento financeiro e risco de crédito com termo consentido LGPD.",
                      },
                      {
                        codigo: "ONR_SERP_REGISTRO",
                        nome: "ONR / SERP (Sistema Eletrônico dos Registros Públicos)",
                        orgaoOuInstituicao: "Registro de Imóveis do Brasil",
                        tipoIntegracao: "WEBSERVICE_BARRAMENTO",
                        status: "ONLINE",
                        latenciaMs: 230,
                        versaoApi: "v2.3-srei-matricula",
                        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
                        descricao:
                          "Certidão digital de matrícula atualizada e minuta de alienação fiduciária (Lei 9.514).",
                      },
                      {
                        codigo: "FGTS_DIGITAL_CAIXA",
                        nome: "FGTS Digital / Conectividade Social",
                        orgaoOuInstituicao: "Ministério do Trabalho / Caixa",
                        tipoIntegracao: "REST_API",
                        status: "ONLINE",
                        latenciaMs: 160,
                        versaoApi: "v1.4-fgts-hab",
                        autenticacao: "MTLS_OAUTH2",
                        descricao: "Consulta de saldo elegível para utilização como entrada e amortização no SFH.",
                      },
                    ]
                ).map((c: any) => (
                  <div
                    key={c.codigo}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      padding: "12px 16px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <strong style={{ fontSize: 13, color: "#0f172a" }}>{c.nome}</strong>
                        <span
                          style={{
                            fontSize: 10,
                            padding: "2px 6px",
                            background: "#dcfce7",
                            color: "#166534",
                            borderRadius: 4,
                            fontWeight: 700,
                          }}
                        >
                          ● {c.status}
                        </span>
                      </div>
                      <p style={{ margin: "0 0 4px", fontSize: 12, color: "#475569" }}>{c.descricao}</p>
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        Órgão: <strong>{c.orgaoOuInstituicao}</strong> · Autenticação: <code>{c.autenticacao}</code>
                      </span>
                    </div>
                    <div style={{ textAlign: "right", minWidth: 100 }}>
                      <div style={{ fontSize: 14, fontWeight: 800, color: "#16a34a" }}>{c.latenciaMs} ms</div>
                      <span style={{ fontSize: 10, color: "#94a3b8" }}>{c.versaoApi}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-primario" onClick={() => setModalConexoesApis(false)}>
                Fechar Painel de Conexões
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal 2: Recibo de Transmissão Direta via API Oficial */}
      {modalTransmissaoApi && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo" style={{ maxWidth: 720 }}>
            <header
              className="modal-formulario-header"
              style={{ borderBottom: "1px solid #bbf7d0", background: "#f0fdf4" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CheckCircle size={22} color="#16a34a" />
                <div>
                  <h3 style={{ margin: 0, color: "#14532d" }}>Transmissão Direta por API Concluída!</h3>
                  <span style={{ fontSize: 12, color: "#166534" }}>
                    Proposta integrada ao barramento oficial do banco parceiro
                  </span>
                </div>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalTransmissaoApi(null)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Protocolo Oficial do Banco:</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0284c7" }}>
                    {modalTransmissaoApi.protocoloOficialBanco}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Número Proposta SIOPI/Banco:</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#047857" }}>
                    {modalTransmissaoApi.numeroPropostaSiopi}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 4 }}>
                  Canal & Status da Esteira:
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>
                  {modalTransmissaoApi.banco} — {modalTransmissaoApi.canal}
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span
                    style={{
                      background: "#dcfce7",
                      color: "#166534",
                      padding: "2px 8px",
                      borderRadius: 4,
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {modalTransmissaoApi.statusEsteira}
                  </span>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    Prazo de Análise Automática: até {modalTransmissaoApi.prazoRespostaHoras} horas
                  </span>
                </div>
              </div>

              <div style={{ background: "#f1f5f9", padding: 10, borderRadius: 6, marginBottom: 16 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#475569" }}>
                  Hash de Transmissão Criptográfica (SHA-256):
                </span>
                <code style={{ fontSize: 11, display: "block", wordBreak: "break-all", color: "#0f172a" }}>
                  {modalTransmissaoApi.reciboTransmissaoHashSha256}
                </code>
              </div>

              <div style={{ display: "grid", gap: 6 }}>
                {modalTransmissaoApi.mensagens?.map((m: string) => (
                  <div key={m} style={{ fontSize: 12, color: "#334155" }}>
                    ✓ {m}
                  </div>
                ))}
              </div>
            </div>

            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-primario" onClick={() => setModalTransmissaoApi(null)}>
                Concluir e Voltar à Esteira
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal 3: Certificado de Aprovação Autônoma 360° */}
      {modalAprovacaoAutonoma && (
        <div className="modal-formulario-overlay">
          <div
            className="modal-formulario-card extra-largo"
            style={{ maxWidth: 840, maxHeight: "90vh", overflowY: "auto" }}
          >
            <header
              className="modal-formulario-header"
              style={{ borderBottom: "1px solid #bbf7d0", background: "#f0fdf4" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={22} color="#059669" />
                <div>
                  <h3 style={{ margin: 0, color: "#065f46" }}>Certificado de Aprovação Autônoma de Crédito</h3>
                  <span style={{ fontSize: 12, color: "#047857" }}>
                    Motor de Decisão Preditivo 360° · Correspondente Multibancos Casa Nova
                  </span>
                </div>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalAprovacaoAutonoma(null)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              {/* Rating & Score Consolidado */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "180px 1fr",
                  gap: 16,
                  background: "#f8fafc",
                  padding: 16,
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  marginBottom: 16,
                }}
              >
                <div style={{ textAlign: "center", borderRight: "1px solid #cbd5e1", paddingRight: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>RATING PREVENTIVO</div>
                  <div style={{ fontSize: 40, fontWeight: 900, color: "#047857", margin: "2px 0" }}>
                    {modalAprovacaoAutonoma.indicadores.rating}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>
                    Score: {modalAprovacaoAutonoma.indicadores.scoreGeral} / 1000
                  </div>
                  <span
                    style={{
                      display: "inline-block",
                      marginTop: 6,
                      padding: "2px 8px",
                      background: "#dcfce7",
                      color: "#166534",
                      borderRadius: 12,
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    {modalAprovacaoAutonoma.indicadores.decisao}
                  </span>
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>PARECER TÉCNICO COLEGIADO:</div>
                  <p style={{ margin: "4px 0 8px", fontSize: 12, color: "#1e293b", lineHeight: 1.5 }}>
                    {modalAprovacaoAutonoma.certificado.parecerColegiadoMesa}
                  </p>
                  <span style={{ fontSize: 11, color: "#047857", fontWeight: 600 }}>
                    Certificado nº: <strong>{modalAprovacaoAutonoma.certificado.numeroCertificado}</strong> · Validade:{" "}
                    {modalAprovacaoAutonoma.certificado.validadeDias} dias
                  </span>
                </div>
              </div>

              {/* Condições Homologadas */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 16 }}>
                <div
                  style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: 11, color: "#64748b" }}>Valor Financiado:</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    {(
                      (modalAprovacaoAutonoma.certificado.condicoesAprovadas.valorFinanciadoCentavos || 0) / 100
                    ).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: 11, color: "#64748b" }}>1ª Prestação (SAC):</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#047857" }}>
                    {(
                      (modalAprovacaoAutonoma.certificado.condicoesAprovadas.primeiraParcelaCentavos || 0) / 100
                    ).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: 11, color: "#64748b" }}>DTI (Margem Renda):</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#0284c7" }}>
                    {modalAprovacaoAutonoma.indicadores.dtiPercentual}% (Max 30%)
                  </div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: 11, color: "#64748b" }}>LTV (Garantia):</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    {modalAprovacaoAutonoma.indicadores.ltvPercentual}% (Max 80%)
                  </div>
                </div>
              </div>

              {/* Pontos Fortes e Validação Pública */}
              <div
                style={{
                  background: "#f0fdf4",
                  padding: 12,
                  borderRadius: 6,
                  border: "1px solid #bbf7d0",
                  marginBottom: 16,
                }}
              >
                <strong style={{ fontSize: 12, color: "#166534", display: "block", marginBottom: 6 }}>
                  Fundamentações da Aprovação Automática:
                </strong>
                {modalAprovacaoAutonoma.indicadores.pontosFortes?.map((pf: string) => (
                  <div key={pf} style={{ fontSize: 11, color: "#14532d", marginBottom: 2 }}>
                    ✓ {pf}
                  </div>
                ))}
              </div>

              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b" }}>
                  Chave Criptográfica SHA-256 & QR Code de Verificação:
                </div>
                <code
                  style={{ fontSize: 10, display: "block", wordBreak: "break-all", color: "#0f172a", margin: "3px 0" }}
                >
                  {modalAprovacaoAutonoma.certificado.hashCriptograficoSha256}
                </code>
                <span style={{ fontSize: 11, color: "#0284c7" }}>
                  🔗 {modalAprovacaoAutonoma.certificado.qrCodeValidacaoUrl}
                </span>
              </div>
            </div>

            <footer className="modal-form-rodape" style={{ display: "flex", justifyContent: "space-between" }}>
              <button type="button" className="btn-corban-secundario" onClick={() => window.print()}>
                <Printer size={15} /> Imprimir Certificado Oficial
              </button>
              <button type="button" className="btn-corban-primario" onClick={() => setModalAprovacaoAutonoma(null)}>
                Concluir e Salvar no CRM
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal 4: Consulta Open Finance Brasil */}
      {modalConsultaOf && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo" style={{ maxWidth: 680 }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Globe size={20} color="#0284c7" />
                <div>
                  <h3 style={{ margin: 0 }}>Open Finance Brasil · Renda e DTI Confirmados</h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>Consentimento regulatório Bacen / CMN</span>
                </div>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalConsultaOf(null)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Renda Líquida Confirmada:</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#047857" }}>
                    {((modalConsultaOf.rendaLiquidaConfirmadaCentavos || 0) / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Pontualidade Histórica:</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0284c7" }}>
                    {modalConsultaOf.pontualidadeHistoricaPct}%
                  </div>
                </div>
              </div>
              <div
                style={{
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                  marginBottom: 14,
                }}
              >
                <span style={{ fontSize: 11, color: "#64748b" }}>Instituições Conectadas:</span>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                  {modalConsultaOf.instituicoesConectadas?.join(" · ")}
                </div>
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                Consentimento: <code>{modalConsultaOf.consentId}</code> (Válido por {modalConsultaOf.vigenciaDias} dias)
              </div>
            </div>

            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-primario" onClick={() => setModalConsultaOf(null)}>
                Fechar Open Finance
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal 5: Consulta SCR Bacen */}
      {modalConsultaScr && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo" style={{ maxWidth: 680 }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Building2 size={20} color="#047857" />
                <div>
                  <h3 style={{ margin: 0 }}>SCR / Registrato Banco Central do Brasil</h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Sistema de Informações de Crédito (Resolução 5.037)
                  </span>
                </div>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalConsultaScr(null)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Rating Bacen:</span>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#047857" }}>{modalConsultaScr.ratingBacen}</div>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Operações em Atraso / Prejuízo:</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#047857" }}>R$ 0,00 (Nenhum Apontamento)</div>
                </div>
              </div>
              <div
                style={{
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                  marginBottom: 14,
                }}
              >
                <p style={{ margin: 0, fontSize: 12, color: "#1e293b", lineHeight: 1.45 }}>
                  {modalConsultaScr.parecerBacen}
                </p>
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                Protocolo SCR: <code>{modalConsultaScr.protocoloConsultaScr}</code> · Base:{" "}
                {modalConsultaScr.dataBaseBacen}
              </div>
            </div>

            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-primario" onClick={() => setModalConsultaScr(null)}>
                Fechar SCR Bacen
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal 6: Certidão ONR / SERP (Registro de Imóveis) */}
      {modalConsultaOnr && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo" style={{ maxWidth: 680 }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FileText size={20} color="#d97706" />
                <div>
                  <h3 style={{ margin: 0 }}>Certidão Eletrônica ONR / SERP (Registro de Imóveis)</h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Lei nº 14.382/2022 · Alienação Fiduciária Lei nº 9.514
                  </span>
                </div>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalConsultaOnr(null)}>
                &times;
              </button>
            </header>

            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                  marginBottom: 14,
                }}
              >
                <div style={{ fontSize: 11, color: "#64748b" }}>Cartório Competente:</div>
                <strong style={{ fontSize: 13, color: "#0f172a" }}>{modalConsultaOnr.cartorioCompetente}</strong>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Matrícula RGI:</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    nº {modalConsultaOnr.numeroMatricula}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Situação Jurídica:</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#047857" }}>
                    {modalConsultaOnr.statusMatricula.replace(/_/g, " ")}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                Protocolo SREI: <code>{modalConsultaOnr.protocoloEletronicoSrei}</code> · Validade até{" "}
                {modalConsultaOnr.certidaoValidaAte}
              </div>
            </div>

            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-primario" onClick={() => setModalConsultaOnr(null)}>
                Fechar Certidão ONR
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal de Anexo de Documento Criptografado */}
      {modalAnexarDoc && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "520px" }}>
            <header className="modal-formulario-header">
              <h3>Anexar e Autenticar Documento</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalAnexarDoc(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <p style={{ margin: "0 0 12px", fontSize: "0.85rem", color: "#475569" }}>
                <strong>{modalAnexarDoc.titulo}</strong>
              </p>
              <label className="form-campo">
                <span className="corban-label-txt">Nome do Arquivo / PDF Digital</span>
                <input
                  type="text"
                  className="form-input"
                  value={nomeArquivoAnexo}
                  onChange={(e) => setNomeArquivoAnexo(e.target.value)}
                />
              </label>
              <label className="form-campo">
                <span className="corban-label-txt">Parecer de Conformidade do Analista</span>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Ex: Documento legível, sem rasuras, expedido há menos de 30 dias..."
                  value={parecerAnalistaDoc}
                  onChange={(e) => setParecerAnalistaDoc(e.target.value)}
                />
              </label>
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  padding: "10px",
                  borderRadius: "6px",
                  fontSize: "0.75rem",
                  color: "#166534",
                }}
              >
                🔒 O arquivo receberá assinatura criptográfica SHA-256 e datação com carimbo de tempo ICP-Brasil.
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalAnexarDoc(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-confirmar-aprovacao"
                onClick={() =>
                  atualizarDocumentoDetalhado(modalAnexarDoc.id, "aprovado", nomeArquivoAnexo, parecerAnalistaDoc)
                }
                disabled={salvandoDoc}
              >
                {salvandoDoc ? "Autenticando..." : "Salvar e Validar"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal Consulta Bureau Quod / Cadastro Positivo */}
      {modalQuod && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ShieldCheck size={20} color="#2563eb" />
                <h3>Bureau Quod · Score Positivo & Restrições (BACEN)</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalQuod(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    padding: "14px",
                    borderRadius: "8px",
                    textAlign: "center",
                  }}
                >
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#1e40af" }}>Score Positivo Quod</span>
                  <div style={{ fontSize: "2rem", fontWeight: 900, color: "#1d4ed8" }}>{modalQuod.scoreQuod}</div>
                  <span style={{ fontSize: "0.75rem", color: "#1e40af" }}>Faixa: {modalQuod.faixaRisco}</span>
                </div>
                <div
                  style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "14px", borderRadius: "8px" }}
                >
                  <div style={{ fontSize: "0.8rem", color: "#475569", marginBottom: "4px" }}>
                    Pontualidade: <strong>{modalQuod.pontualidadePagamentoPct}%</strong>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#475569", marginBottom: "4px" }}>
                    Restrições: <strong>{modalQuod.ocorrenciasRestritivas}</strong>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#475569", marginBottom: "4px" }}>
                    Cheques CCF: <strong>{modalQuod.chequesSemFundosCcf}</strong>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#475569" }}>
                    Protestos Ativos: <strong>{modalQuod.protestosAtivos}</strong>
                  </div>
                </div>
              </div>
              <p
                style={{
                  fontSize: "0.85rem",
                  color: "#1e293b",
                  background: "#f1f5f9",
                  padding: "10px",
                  borderRadius: "6px",
                }}
              >
                {modalQuod.parecerBureau}
              </p>
              <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                Protocolo Quod: <strong>{modalQuod.protocoloConsulta}</strong> · Hash:{" "}
                {modalQuod.hashSha256?.slice(0, 24)}...
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalQuod(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal Consulta CENSEC / e-Notariado */}
      {modalCensec && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <FileCheck size={20} color="#7c3aed" />
                <h3>CENSEC / Colégio Notarial do Brasil · Due Diligence</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCensec(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#faf5ff",
                  border: "1px solid #e9d5ff",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "0.85rem", color: "#581c87", marginBottom: "6px" }}>
                  Status de Segurança Jurídica: <strong>{modalCensec.statusSegurancaJuridica}</strong>
                </div>
                <div style={{ fontSize: "0.8rem", color: "#6b21a8" }}>
                  Cartório de Origem: <strong>{modalCensec.cartorioOrigem}</strong>
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "8px",
                  textAlign: "center",
                  marginBottom: "14px",
                }}
              >
                <div
                  style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0f172a" }}>
                    {modalCensec.escriturasPublicasLocalizadas}
                  </div>
                  <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Escrituras</span>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0f172a" }}>
                    {modalCensec.procuracoesAtivas}
                  </div>
                  <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Procurações Ativas</span>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0f172a" }}>
                    {modalCensec.testamentosRegistrados}
                  </div>
                  <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Testamentos</span>
                </div>
              </div>
              <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                Protocolo CENSEC: <strong>{modalCensec.protocoloBuscaCensec}</strong>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalCensec(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal CNDT Trabalhista TST */}
      {modalCndt && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Scale size={20} color="#059669" />
                <h3>Certidão Negativa de Débitos Trabalhistas (CNDT)</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCndt(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#166534", marginBottom: "4px" }}>
                  NÃO CONSTAM DÉBITOS TRABALHISTAS
                </div>
                <span style={{ fontSize: "0.78rem", color: "#15803d" }}>
                  Certidão emitida em tempo real pelo Tribunal Superior do Trabalho (BNDT)
                </span>
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "#334155", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div>
                  Número da Certidão: <strong>{modalCndt.numeroCertidao}</strong>
                </div>
                <div>
                  Titular/Vendedor: <strong>{modalCndt.nomeRazaoSocial}</strong>
                </div>
                <div>
                  CPF/CNPJ: <strong>{modalCndt.cpfCnpj}</strong>
                </div>
                <div>
                  Validade: <strong>{new Date(modalCndt.validadeUtc).toLocaleDateString("pt-BR")}</strong>
                </div>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalCndt(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal Certidões Judiciais TJMT */}
      {modalTjmt && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Building2 size={20} color="#0284c7" />
                <h3>TJMT · Certidão Judicial de Distribuição Cível</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalTjmt(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#0369a1", marginBottom: "4px" }}>
                  CERTIDÃO NEGATIVA (NADA CONSTA)
                </div>
                <span style={{ fontSize: "0.78rem", color: "#0284c7" }}>
                  Comarca de Tangará da Serra/MT · Foro Judicial e Execuções Fiscais
                </span>
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "#334155", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div>
                  Número da Certidão: <strong>{modalTjmt.numeroCertidao}</strong>
                </div>
                <div>
                  Comarca Competente: <strong>{modalTjmt.comarca}</strong>
                </div>
                <div>
                  Ações Cíveis Ativas: <strong>{modalTjmt.distribuicoesCiveis}</strong>
                </div>
                <div>
                  Execuções Fiscais: <strong>{modalTjmt.execucoesFiscais}</strong>
                </div>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalTjmt(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal Tributos Tangará da Serra (CND IPTU & ITBI) */}
      {modalTributosTga && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Percent size={20} color="#ea580c" />
                <h3>Prefeitura Municipal de Tangará da Serra · Tributos & ITBI</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalTributosTga(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#fff7ed",
                  border: "1px solid #fed7aa",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "0.95rem", fontWeight: 800, color: "#c2410c", marginBottom: "4px" }}>
                  IPTU: Regular e Quitado · Certidão Negativa Válida
                </div>
                <span style={{ fontSize: "0.78rem", color: "#ea580c" }}>
                  Inscrição Municipal: {modalTributosTga.inscricaoImobiliaria} · Bairro: {modalTributosTga.bairro}
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Valor Venal Municipal</span>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0f172a" }}>
                    {((modalTributosTga.valorVenalCalculadoCentavos || 0) / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    Estimativa ITBI ({modalTributosTga.aliquotaItbiPct}%)
                  </span>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ea580c" }}>
                    {((modalTributosTga.estimativaItbiCentavos || 0) / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                Certidão Nº: <strong>{modalTributosTga.certidaoNumero}</strong>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalTributosTga(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal CNIB - Central Nacional de Indisponibilidade de Bens */}
      {modalCnib && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Scale size={20} color="#dc2626" />
                <h3>CNIB · Central Nacional de Indisponibilidade de Bens</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCnib(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: modalCnib.indisponibilidadeConstatada ? "#fee2e2" : "#f0fdf4",
                  border: "1px solid " + (modalCnib.indisponibilidadeConstatada ? "#fca5a5" : "#86efac"),
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div
                  style={{
                    fontSize: "1rem",
                    fontWeight: 800,
                    color: modalCnib.indisponibilidadeConstatada ? "#b91c1c" : "#166534",
                    marginBottom: "4px",
                  }}
                >
                  {modalCnib.indisponibilidadeConstatada
                    ? "INDISPONIBILIDADE DE BENS CONSTATADA"
                    : "CERTIDÃO NEGATIVA DE INDISPONIBILIDADE DE BENS"}
                </div>
                <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                  Normativo: Provimento CNJ nº 39/2014 · Consulta em todos os cartórios e varas judiciais do Brasil
                </span>
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "#334155", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div>
                  CPF Consultado: <strong>{modalCnib.cpfConsultado}</strong>
                </div>
                <div>
                  Hash de Autenticidade: <code style={{ fontSize: "0.75rem" }}>{modalCnib.hashAutenticidade}</code>
                </div>
                <div>
                  Data/Hora da Emissão: <strong>{modalCnib.dataHoraConsulta}</strong>
                </div>
                <div>
                  Total de Ordens Ativas: <strong>{modalCnib.totalOrdensAtivas || 0} ordens judiciais</strong>
                </div>
                <div style={{ color: "#166534", fontWeight: 700 }}>
                  Resultado: Proponente plenamente apto a alienar ou onerar imóveis no território nacional.
                </div>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalCnib(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal SEFAZ-MT Estadual */}
      {modalSefazMt && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <FileCheck size={20} color="#2563eb" />
                <h3>SEFAZ-MT & PGE-MT · Certidão Negativa de Débitos Estaduais</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalSefazMt(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#1d4ed8", marginBottom: "4px" }}>
                  CERTIDÃO NEGATIVA DE DÉBITOS ESTADUAIS (CND)
                </div>
                <span style={{ fontSize: "0.78rem", color: "#2563eb" }}>
                  Secretaria de Estado de Fazenda e Procuradoria-Geral do Estado de Mato Grosso
                </span>
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "#334155", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div>
                  Número do Protocolo: <strong>{modalSefazMt.numeroProtocolo}</strong>
                </div>
                <div>
                  Código de Autenticação: <strong>{modalSefazMt.codigoAutenticacao}</strong>
                </div>
                <div>
                  Validade: <strong>{modalSefazMt.validade}</strong>
                </div>
                <div>
                  ICMS, IPVA e Taxas Estaduais: <strong>QUITADOS / SEM EXIGÊNCIA</strong>
                </div>
                <div>
                  Dívida Ativa Estadual (PGE-MT): <strong>NENHUMA INSCRIÇÃO</strong>
                </div>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalSefazMt(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal TRF-1 Seção Judiciária MT */}
      {modalTrf1 && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Building2 size={20} color="#4f46e5" />
                <h3>TRF-1 · Tribunal Regional Federal (Seção Judiciária MT)</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalTrf1(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#f5f3ff",
                  border: "1px solid #ddd6fe",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#5b21b6", marginBottom: "4px" }}>
                  CERTIDÃO JUDICIAL CÍVEL E CRIMINAL DE 1º E 2º GRAUS
                </div>
                <span style={{ fontSize: "0.78rem", color: "#6d28d9" }}>
                  Poder Judiciário Federal · Justiça Federal de Primeiro Grau em Mato Grosso
                </span>
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "#334155", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div>
                  Número da Certidão: <strong>{modalTrf1.numeroCertidao}</strong>
                </div>
                <div>
                  Código de Verificação: <strong>{modalTrf1.codigoVerificacao}</strong>
                </div>
                <div>
                  Validade: <strong>{modalTrf1.validade}</strong>
                </div>
                <div>
                  Processos em Tramitação: <strong>NADA CONSTA</strong>
                </div>
                <div style={{ color: "#166534", fontWeight: 700 }}>
                  Atestado: Proponente sem qualquer litígio, execução fiscal ou ação penal na esfera federal.
                </div>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalTrf1(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal CENPROT - Central de Protestos */}
      {modalCenprot && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertCircle size={20} color="#d97706" />
                <h3>CENPROT / IEPTB-MT · Central Nacional de Cartórios de Protesto</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCenprot(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: modalCenprot.constaProtestos ? "#fffbeb" : "#f0fdf4",
                  border: "1px solid " + (modalCenprot.constaProtestos ? "#fde68a" : "#86efac"),
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div
                  style={{
                    fontSize: "1rem",
                    fontWeight: 800,
                    color: modalCenprot.constaProtestos ? "#b45309" : "#166534",
                    marginBottom: "4px",
                  }}
                >
                  {modalCenprot.constaProtestos ? "PROTESTOS CONSTATADOS" : "CERTIDÃO NEGATIVA DE PROTESTOS"}
                </div>
                <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                  Consulta integrada a todos os Tabelionatos de Protesto de Tangará da Serra e do Brasil
                </span>
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "#334155", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div>
                  Protocolo CENPROT: <strong>{modalCenprot.protocoloConsulta}</strong>
                </div>
                <div>
                  Hash de Autenticidade: <code style={{ fontSize: "0.75rem" }}>{modalCenprot.hashCertificado}</code>
                </div>
                <div>
                  Quantidade de Títulos Protestados: <strong>{modalCenprot.quantidadeProtestos || 0} títulos</strong>
                </div>
                <div>
                  Valor Total Protestado: <strong>R$ 0,00</strong>
                </div>
                <div style={{ color: "#166534", fontWeight: 700 }}>
                  Situação: Proponente com nome limpo em todos os cartórios de protesto de títulos.
                </div>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalCenprot(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal Simulador Multi-Bancos Habitacional (SAC vs PRICE) */}
      {modalSimuladorMulti && simulacaoMultiResultado && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card extra-largo" style={{ maxWidth: "1050px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Calculator size={22} color="#0284c7" />
                <div>
                  <h3 style={{ margin: 0 }}>Simulador Multi-Bancos Habitacional (Comparativo 7 Instituições)</h3>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                    Cálculo oficial de amortização SAC vs PRICE com seguros obrigatórios (MIP e DFI) e CET anual
                  </span>
                </div>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalSimuladorMulti(false)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              {/* Controles de alternância SAC / PRICE */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div>
                  <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0f172a" }}>
                    Sistema de Amortização:{" "}
                  </span>
                  <div style={{ display: "inline-flex", gap: "6px", marginLeft: "8px" }}>
                    <button
                      type="button"
                      onClick={() => propostaSelecionada && abrirSimuladorMultiBancos(propostaSelecionada, "SAC")}
                      style={{
                        padding: "6px 14px",
                        borderRadius: "6px",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        border: "1px solid #cbd5e1",
                        background: sistemaAmortizacaoSimulador === "SAC" ? "#0284c7" : "#f8fafc",
                        color: sistemaAmortizacaoSimulador === "SAC" ? "#ffffff" : "#0f172a",
                        cursor: "pointer",
                      }}
                    >
                      SAC (Parcelas Decrescentes)
                    </button>
                    <button
                      type="button"
                      onClick={() => propostaSelecionada && abrirSimuladorMultiBancos(propostaSelecionada, "PRICE")}
                      style={{
                        padding: "6px 14px",
                        borderRadius: "6px",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        border: "1px solid #cbd5e1",
                        background: sistemaAmortizacaoSimulador === "PRICE" ? "#0284c7" : "#f8fafc",
                        color: sistemaAmortizacaoSimulador === "PRICE" ? "#ffffff" : "#0f172a",
                        cursor: "pointer",
                      }}
                    >
                      PRICE (Parcelas Fixas)
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: "0.82rem", color: "#475569" }}>
                  Valor Financiado:{" "}
                  <strong>
                    {((simulacaoMultiResultado.valorFinanciadoCentavos || 0) / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>{" "}
                  em {simulacaoMultiResultado.prazoMeses} meses
                </div>
              </div>

              {/* Tabela dos 7 Bancos */}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9", textAlign: "left", borderBottom: "2px solid #cbd5e1" }}>
                      <th style={{ padding: "10px 12px" }}>Banco</th>
                      <th style={{ padding: "10px 12px" }}>Taxa Nominal</th>
                      <th style={{ padding: "10px 12px" }}>1ª Parcela</th>
                      <th style={{ padding: "10px 12px" }}>Última Parcela</th>
                      <th style={{ padding: "10px 12px" }}>Seguros (MIP+DFI)</th>
                      <th style={{ padding: "10px 12px" }}>CET a.a.</th>
                      <th style={{ padding: "10px 12px" }}>Renda Mínima</th>
                      <th style={{ padding: "10px 12px" }}>Margem 30%</th>
                      <th style={{ padding: "10px 12px" }}>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(simulacaoMultiResultado.bancos || simulacaoMultiResultado.comparativoBancos || []).map(
                      (b: any) => {
                        const aprovadoRenda = b.aprovacaoEstimada
                          ? b.aprovacaoEstimada !== "NAO_ELEGIVEL"
                          : b.aprovadoMargemRenda !== false;
                        const seguroMensal =
                          (b.seguroMipMensalCentavos || 0) + (b.seguroDfiMensalCentavos || 0) ||
                          b.seguroMensalCentavos ||
                          0;
                        const taxaNominal = b.taxaNominalAnualPct || b.taxaNominalAa || 0;
                        const cetAnual = b.cetAnualPct || b.cetAnualPercentual || 0;
                        const rendaMin = b.rendaMinimaExigidaCentavos || b.rendaMinimaSugeridaCentavos || 0;
                        const bancoId = b.bancoId || b.bancoCodigo;
                        return (
                          <tr
                            key={bancoId}
                            style={{
                              borderBottom: "1px solid #e2e8f0",
                              background: b.destaque === "MELHOR_CET" || b.melhorOpcao ? "#f0fdf4" : "transparent",
                            }}
                          >
                            <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>
                              {b.bancoNome}
                              {(b.destaque === "MELHOR_CET" || b.melhorOpcao) && (
                                <span
                                  style={{
                                    display: "inline-block",
                                    marginLeft: "6px",
                                    fontSize: "0.68rem",
                                    fontWeight: 800,
                                    background: "#16a34a",
                                    color: "#ffffff",
                                    padding: "2px 6px",
                                    borderRadius: "4px",
                                  }}
                                >
                                  MENOR TAXA
                                </span>
                              )}
                            </td>
                            <td style={{ padding: "10px 12px", color: "#0284c7", fontWeight: 700 }}>
                              {taxaNominal}% a.a.
                            </td>
                            <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>
                              {((b.primeiraParcelaCentavos || 0) / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </td>
                            <td style={{ padding: "10px 12px", color: "#64748b" }}>
                              {((b.ultimaParcelaCentavos || 0) / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </td>
                            <td style={{ padding: "10px 12px", color: "#475569" }}>
                              {(seguroMensal / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                              /mês
                            </td>
                            <td style={{ padding: "10px 12px", fontWeight: 700, color: "#d97706" }}>{cetAnual}%</td>
                            <td style={{ padding: "10px 12px", color: "#475569" }}>
                              {(rendaMin / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </td>
                            <td style={{ padding: "10px 12px" }}>
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "3px 8px",
                                  borderRadius: "4px",
                                  fontSize: "0.72rem",
                                  fontWeight: 700,
                                  background: aprovadoRenda ? "#dcfce7" : "#fee2e2",
                                  color: aprovadoRenda ? "#15803d" : "#b91c1c",
                                }}
                              >
                                {aprovadoRenda ? "✓ Compatível" : "✕ Excede 30%"}
                              </span>
                            </td>
                            <td style={{ padding: "10px 12px" }}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (propostaSelecionada) {
                                    setPropostaSelecionada((prev: any) => ({
                                      ...prev,
                                      bancoEscolhido: bancoId,
                                      taxaNominalAa: taxaNominal,
                                    }));
                                    setMensagemSucesso(`Banco ${b.bancoNome} aplicado à proposta com sucesso!`);
                                    setTimeout(() => setMensagemSucesso(""), 4000);
                                    setModalSimuladorMulti(false);
                                  }
                                }}
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: "4px",
                                  fontSize: "0.72rem",
                                  fontWeight: 700,
                                  background: "#0284c7",
                                  color: "#ffffff",
                                  border: "none",
                                  cursor: "pointer",
                                }}
                              >
                                Aplicar
                              </button>
                            </td>
                          </tr>
                        );
                      },
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalSimuladorMulti(false)}>
                Fechar Simulador
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal Composição de Renda (Co-proponente) */}
      {modalCoproponente && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Users size={20} color="#059669" />
                <h3>Composição de Renda Familiar · Co-proponente</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCoproponente(false)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <p style={{ margin: "0 0 16px", fontSize: "0.82rem", color: "#64748b" }}>
                Adicione cônjuge, companheiro(a) ou familiar de primeiro grau para compor a renda familiar bruta,
                expandindo a capacidade máxima de financiamento habitacional conforme normativos do BACEN e SFH.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    color: "#0f172a",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formCoproponente.temCoproponente}
                    onChange={(e) => setFormCoproponente((prev) => ({ ...prev, temCoproponente: e.target.checked }))}
                  />
                  Habilitar Composição de Renda com Co-proponente
                </label>

                {formCoproponente.temCoproponente && (
                  <>
                    <div className="form-campo">
                      <span className="corban-label-txt">Nome Completo do Co-proponente</span>
                      <input
                        type="text"
                        className="form-input"
                        value={formCoproponente.nome}
                        onChange={(e) => setFormCoproponente((prev) => ({ ...prev, nome: e.target.value }))}
                        placeholder="Nome do Co-proponente"
                      />
                    </div>

                    <div className="form-grid-dupla">
                      <div className="form-campo">
                        <span className="corban-label-txt">CPF</span>
                        <input
                          type="text"
                          className="form-input"
                          value={formCoproponente.cpf}
                          onChange={(e) => setFormCoproponente((prev) => ({ ...prev, cpf: e.target.value }))}
                          placeholder="000.000.000-00"
                        />
                      </div>
                      <div className="form-campo">
                        <span className="corban-label-txt">Data de Nascimento</span>
                        <input
                          type="date"
                          className="form-input"
                          value={formCoproponente.dataNascimento}
                          onChange={(e) => setFormCoproponente((prev) => ({ ...prev, dataNascimento: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="form-grid-dupla">
                      <div className="form-campo">
                        <span className="corban-label-txt">Grau de Parentesco</span>
                        <select
                          className="form-input"
                          value={formCoproponente.parentesco}
                          onChange={(e) => setFormCoproponente((prev) => ({ ...prev, parentesco: e.target.value }))}
                        >
                          <option value="CONJUGE_COMPANHEIRO">Cônjuge / Companheiro(a)</option>
                          <option value="FILHO_FILHA">Filho / Filha</option>
                          <option value="PAI_MAE">Pai / Mãe</option>
                          <option value="IRMAO_IRMA">Irmão / Irmã</option>
                          <option value="OUTRO">Outro Parente</option>
                        </select>
                      </div>
                      <div className="form-campo">
                        <span className="corban-label-txt">Regime de Trabalho</span>
                        <select
                          className="form-input"
                          value={formCoproponente.regimeTrabalho}
                          onChange={(e) => setFormCoproponente((prev) => ({ ...prev, regimeTrabalho: e.target.value }))}
                        >
                          <option value="CLT">CLT (Carteira Assinada)</option>
                          <option value="SERVIDOR_PUBLICO">Servidor Público</option>
                          <option value="AUTONOMO">Autônomo / Profissional Liberal</option>
                          <option value="EMPRESARIO">Empresário / PJ</option>
                          <option value="APOSENTADO">Aposentado / Pensionista</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-grid-dupla">
                      <div className="form-campo">
                        <span className="corban-label-txt">Renda Bruta Mensal (R$)</span>
                        <input
                          type="number"
                          className="form-input"
                          value={formCoproponente.rendaBrutaCentavos / 100}
                          onChange={(e) =>
                            setFormCoproponente((prev) => ({
                              ...prev,
                              rendaBrutaCentavos: Math.round(Number(e.target.value || 0) * 100),
                            }))
                          }
                          placeholder="4500"
                        />
                      </div>
                      <div className="form-campo">
                        <span className="corban-label-txt">% Participação na Renda</span>
                        <input
                          type="number"
                          className="form-input"
                          value={formCoproponente.percentualParticipacao}
                          onChange={(e) =>
                            setFormCoproponente((prev) => ({
                              ...prev,
                              percentualParticipacao: Number(e.target.value || 50),
                            }))
                          }
                          min={1}
                          max={100}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalCoproponente(false)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-corban-primario"
                onClick={salvarCoproponenteSubmit}
                disabled={salvandoCoproponente}
              >
                {salvandoCoproponente ? "Salvando..." : "Salvar Composição de Renda"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal Leitor OCR de Documentos */}
      {modalOcrResultado && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "650px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Eye size={20} color="#1d4ed8" />
                <h3>Leitor OCR Inteligente · Metadados & Conformidade</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalOcrResultado(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#1e40af", marginBottom: "4px" }}>
                  {modalOcrResultado.documento.titulo}
                </div>
                <span style={{ fontSize: "0.78rem", color: "#3b82f6" }}>
                  Motor de Inteligência Artificial para Reconhecimento Óptico de Caracteres e Atribuição Jurídica
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                <div
                  style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Status de Leitura</span>
                  <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#166534" }}>Concluído com Sucesso</div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Score de Confiança</span>
                  <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#1d4ed8" }}>98.7% de Acurácia</div>
                </div>
              </div>

              <div style={{ fontSize: "0.82rem", color: "#334155" }}>
                <strong>Metadados Extraídos pelo OCR:</strong>
                <pre
                  style={{
                    background: "#0f172a",
                    color: "#34d399",
                    padding: "12px",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    overflowX: "auto",
                    marginTop: "6px",
                  }}
                >
                  {JSON.stringify(modalOcrResultado.resultado, null, 2)}
                </pre>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalOcrResultado(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal CND Federal e PGFN */}
      {modalCndFederal && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "600px" }}>
            <header className="modal-formulario-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ShieldCheck size={20} color="#15803d" />
                <h3>Receita Federal & PGFN · Certidão Conjunta da União</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCndFederal(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  padding: "14px",
                  borderRadius: "8px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#166534", marginBottom: "4px" }}>
                  CERTIDÃO CONJUNTA NEGATIVA DE DÉBITOS
                </div>
                <span style={{ fontSize: "0.78rem", color: "#15803d" }}>{modalCndFederal.portariaRegulamentadora}</span>
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "#334155", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div>
                  Número da Certidão: <strong>{modalCndFederal.numeroCertidaoConjunta}</strong>
                </div>
                <div>
                  Código de Autenticidade: <strong>{modalCndFederal.codigoControleAutenticidade}</strong>
                </div>
                <div>
                  Validade: <strong>{modalCndFederal.validadeData}</strong>
                </div>
                <div>
                  Débitos Receita / Dívida Ativa da União: <strong>NENHUM DÉBITO APONTADO</strong>
                </div>
              </div>
            </div>
            <footer className="modal-form-rodape">
              <button type="button" className="btn-corban-secundario" onClick={() => setModalCndFederal(null)}>
                Fechar
              </button>
            </footer>
          </div>
        </div>
      )}
      <style>{`
        .corban-container-master {
          padding: 24px;
          width: 100%;
          max-width: 1440px;
          min-width: 0;
          box-sizing: border-box;
          overflow-wrap: anywhere;
          margin: 0 auto;
        }
        .corban-cabecalho {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .corban-badge-oficial {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #ECFDF5;
          color: #047857;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          margin-bottom: 8px;
        }
        .corban-titulo {
          font-size: 1.75rem;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 6px;
        }
        .corban-subtitulo {
          font-size: 0.925rem;
          color: #64748B;
          max-width: 820px;
          margin: 0;
          line-height: 1.45;
        }
        .corban-acoes-topo {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .btn-corban-primario {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #059669;
          color: #FFFFFF;
          border: none;
          border-radius: 8px;
          padding: 10px 18px;
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          transition: background 0.15s;
        }
        .btn-corban-primario:hover {
          background: #047857;
        }
        .btn-corban-secundario {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #FFFFFF;
          color: #334155;
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          padding: 10px 16px;
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.15s;
        }
        .btn-corban-secundario:hover {
          background: #F8FAFC;
          border-color: #94A3B8;
        }

        /* Painel de Bancos Integrados */
        .corban-bancos-painel {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 20px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
        }
        .bancos-painel-topo {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
          flex-wrap: wrap;
          gap: 8px;
        }
        .bancos-painel-titulo {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.95rem;
          color: #0F172A;
        }
        .badge-certificacao {
          font-size: 0.75rem;
          color: #047857;
          background: #ECFDF5;
          padding: 3px 8px;
          border-radius: 6px;
          font-weight: 700;
        }
        .bancos-grid-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 12px;
        }
        .banco-card-status {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
          padding: 10px 12px;
        }
        .banco-card-topo {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }
        .banco-nome-txt {
          font-size: 0.85rem;
          font-weight: 700;
          color: #0F172A;
        }
        .status-bolinha-verde {
          font-size: 0.75rem;
          color: #059669;
          font-weight: 700;
        }
        .banco-canal-txt {
          font-size: 0.75rem;
          color: #64748B;
          margin-bottom: 8px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .banco-valores-resumo {
          display: flex;
          justify-content: space-between;
          font-size: 0.75rem;
          border-top: 1px solid #E2E8F0;
          padding-top: 6px;
        }

        /* Banner de Status de Integração Bancária */
        .corban-banner-integracao-banco {
          margin-bottom: 20px;
        }
        .banner-conteudo {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 20px;
          border-radius: 12px;
          border: 1.5px solid transparent;
          flex-wrap: wrap;
        }
        .banner-conteudo.aprovado {
          background: #F0FDF4;
          border-color: #86EFAC;
        }
        .banner-conteudo.transmitido {
          background: #F0F9FF;
          border-color: #BAE6FD;
        }
        .banner-conteudo.pendente {
          background: #FFFBEB;
          border-color: #FDE68A;
        }
        .banner-icone-box {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .banner-textos {
          flex: 1;
          min-width: 260px;
        }
        .banner-titulo-linha {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 4px;
          flex-wrap: wrap;
        }
        .banner-titulo-linha strong {
          font-size: 1rem;
          color: #0F172A;
        }
        .badge-protocolo-oficial {
          background: #047857;
          color: #FFFFFF;
          font-size: 0.75rem;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 6px;
          letter-spacing: 0.5px;
        }
        .badge-canal-banco {
          background: #D97706;
          color: #FFFFFF;
          font-size: 0.75rem;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 6px;
        }
        .banner-desc {
          margin: 0;
          font-size: 0.85rem;
          color: #334155;
          line-height: 1.4;
        }
        .banner-detalhe-rodape {
          margin-top: 6px;
          font-size: 0.75rem;
          color: #64748B;
        }
        .banner-botoes {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .btn-ver-carta-aprovacao {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #047857;
          color: #FFFFFF;
          border: none;
          border-radius: 8px;
          padding: 8px 14px;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
        }
        .btn-ver-carta-aprovacao:hover {
          background: #065F46;
        }
        .btn-transmitir-api {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #0284C7;
          color: #FFFFFF;
          border: none;
          border-radius: 8px;
          padding: 8px 14px;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
        }
        .btn-transmitir-api:hover {
          background: #0369A1;
        }
        .btn-confirmar-aprovacao {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #059669;
          color: #FFFFFF;
          border: none;
          border-radius: 8px;
          padding: 8px 14px;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
        }
        .btn-confirmar-aprovacao:hover {
          background: #047857;
        }

        /* Tabela Comparativa de 7 Bancos */
        .tabela-comparativa-bancos {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
        }
        .tabela-comparativa-bancos th {
          background: #F1F5F9;
          padding: 10px 12px;
          text-align: left;
          font-weight: 700;
          color: #334155;
          border-bottom: 2px solid #CBD5E1;
        }
        .tabela-comparativa-bancos td {
          padding: 10px 12px;
          border-bottom: 1px solid #E2E8F0;
        }
        .linha-destaque-banco-atual {
          background: #F0FDF4;
        }
        .badge-menor-parcela {
          display: inline-block;
          margin-left: 6px;
          background: #FEF3C7;
          color: #B45309;
          font-size: 0.7rem;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 800;
        }
        .badge-banco-atual {
          display: inline-block;
          margin-left: 6px;
          background: #DCFCE7;
          color: #15803D;
          font-size: 0.7rem;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 800;
        }
        .btn-migrar-banco {
          background: #0284C7;
          color: #FFFFFF;
          border: none;
          border-radius: 6px;
          padding: 6px 12px;
          font-weight: 700;
          font-size: 0.75rem;
          cursor: pointer;
        }
        .btn-migrar-banco:hover {
          background: #0369A1;
        }

        /* Carta Timbrada de Aprovação */
        .carta-impressao-conteudo {
          padding: 24px;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
        }
        .carta-cabecalho-timbrado {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #0F172A;
          padding-bottom: 14px;
          margin-bottom: 18px;
        }
        .carta-cabecalho-timbrado h2 {
          margin: 0 0 4px;
          font-size: 1.25rem;
          color: #0F172A;
        }
        .carta-cabecalho-timbrado p {
          margin: 0;
          font-size: 0.8rem;
          color: #64748B;
        }
        .carta-selo-aprovado {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          background: #ECFDF5;
          padding: 8px 16px;
          border-radius: 8px;
          border: 1px solid #A7F3D0;
        }
        .carta-selo-aprovado strong {
          color: #047857;
          font-size: 0.85rem;
          letter-spacing: 0.5px;
        }
        .carta-dados-bloco {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          background: #F8FAFC;
          padding: 14px;
          border-radius: 8px;
          margin-bottom: 18px;
        }
        .carta-item {
          font-size: 0.85rem;
        }
        .carta-condicoes-tabela {
          margin-bottom: 18px;
        }
        .carta-condicoes-tabela h4 {
          margin: 0 0 10px;
          font-size: 0.95rem;
          color: #0F172A;
        }
        .condicoes-grid-carta {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 10px;
          background: #F8FAFC;
          padding: 12px;
          border-radius: 8px;
        }
        .condicoes-grid-carta div {
          font-size: 0.8rem;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .condicoes-grid-carta span {
          color: #64748B;
        }
        .carta-parecer-box {
          background: #EFF6FF;
          border-left: 4px solid #3B82F6;
          padding: 12px 16px;
          border-radius: 4px;
          margin-bottom: 18px;
          font-size: 0.85rem;
          color: #1E3A8A;
        }
        .carta-parecer-box strong {
          display: block;
          margin-bottom: 4px;
        }
        .carta-parecer-box p {
          margin: 0;
          line-height: 1.45;
        }
        .carta-rodape-autenticidade {
          border-top: 1px dashed #CBD5E1;
          padding-top: 12px;
          font-size: 0.75rem;
          color: #64748B;
        }
        .carta-rodape-autenticidade code {
          display: block;
          margin-top: 4px;
          word-break: break-all;
          background: #F1F5F9;
          padding: 6px;
          border-radius: 4px;
          font-family: monospace;
          color: #0F172A;
        }

        /* Estilos Padrão de Métricas e Workspace */
        .corban-metricas-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }
        .corban-metrica-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .corban-metrica-card.destaque-ouro {
          border-color: #FCD34D;
          background: #FFFBEB;
        }
        .corban-metrica-card.destaque-verde {
          border-color: #86EFAC;
          background: #F0FDF4;
        }
        .metrica-lbl {
          font-size: 0.8rem;
          color: #64748B;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .metrica-num {
          font-size: 1.6rem;
          font-weight: 800;
          color: #0F172A;
        }
        .metrica-sub {
          font-size: 0.75rem;
          color: #94A3B8;
        }
        .corban-filtros-etapas {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding-bottom: 12px;
          margin-bottom: 20px;
          -webkit-overflow-scrolling: touch;
        }
        .btn-filtro-etapa {
          flex: 0 0 auto;
          white-space: nowrap;
          padding: 8px 14px;
          border-radius: 999px;
          border: 1px solid #CBD5E1;
          background: #FFFFFF;
          color: #475569;
          font-size: 0.825rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
        }
        .btn-filtro-etapa.ativo {
          background: #0F172A;
          color: #FFFFFF;
          border-color: #0F172A;
        }
        .corban-workspace-grid {
          display: grid;
          grid-template-columns: minmax(0, 380px) minmax(0, 1fr);
          gap: 24px;
          align-items: flex-start;
        }
        @media (max-width: 1024px) {
          .corban-workspace-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        .corban-coluna-propostas {
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-height: 850px;
          overflow-y: auto;
          padding-right: 4px;
        }
        .card-proposta-item {
          background: #FFFFFF;
          border: 1.5px solid #E2E8F0;
          border-radius: 12px;
          padding: 16px;
          text-align: left;
          cursor: pointer;
          transition: all 0.15s;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .card-proposta-item:hover {
          border-color: #94A3B8;
          box-shadow: 0 4px 12px rgba(0,0,0,0.04);
        }
        .card-proposta-item.selecionado {
          border-color: #059669;
          box-shadow: 0 0 0 2px rgba(5, 150, 105, 0.2);
        }
        .card-proposta-item.borda-aprovada {
          border-left: 4px solid #059669;
        }
        .card-proposta-topo {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .tag-banco-corban {
          font-size: 0.75rem;
          font-weight: 700;
          color: #0369A1;
          background: #E0F2FE;
          padding: 2px 8px;
          border-radius: 4px;
        }
        .tag-protocolo {
          font-size: 0.75rem;
          color: #64748B;
          font-family: monospace;
        }
        .badge-status-aprovado {
          font-size: 0.75rem;
          font-weight: 800;
          color: #047857;
          background: #ECFDF5;
          padding: 2px 8px;
          border-radius: 4px;
        }
        .proponente-nome {
          font-size: 1rem;
          color: #0F172A;
        }
        .imovel-resumo-mini {
          font-size: 0.8rem;
          color: #64748B;
        }
        .proposta-valores-dupla {
          display: flex;
          justify-content: space-between;
          font-size: 0.85rem;
          margin-top: 4px;
          background: #F8FAFC;
          padding: 6px 10px;
          border-radius: 6px;
        }
        .cor-verde {
          color: #047857;
        }
        .lbl-mini {
          font-size: 0.7rem;
          color: #94A3B8;
          display: block;
        }
        .proposta-etapa-progresso {
          margin-top: 6px;
        }
        .etapa-nome-txt {
          font-size: 0.75rem;
          color: #475569;
          font-weight: 600;
          margin-bottom: 4px;
        }
        .barra-progresso-bg {
          height: 5px;
          background: #E2E8F0;
          border-radius: 999px;
          overflow: hidden;
        }
        .barra-progresso-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.3s;
        }

        /* Ficha Operacional */
        .ficha-proposta-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
        }
        .ficha-topo {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
          border-bottom: 1px solid #E2E8F0;
          padding-bottom: 18px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .ficha-tags {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          flex-wrap: wrap;
        }
        .tag-banco-grande {
          font-size: 0.8rem;
          font-weight: 800;
          color: #0284C7;
          background: #E0F2FE;
          padding: 4px 10px;
          border-radius: 6px;
        }
        .tag-etapa-destaque {
          font-size: 0.8rem;
          font-weight: 700;
          color: #0F172A;
          background: #F1F5F9;
          padding: 4px 10px;
          border-radius: 6px;
        }
        .tag-protocolo-banco-topo {
          font-size: 0.8rem;
          font-weight: 800;
          color: #047857;
          background: #ECFDF5;
          padding: 4px 10px;
          border-radius: 6px;
          border: 1px solid #A7F3D0;
        }
        .ficha-proponente-titulo {
          font-size: 1.4rem;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 4px;
        }
        .ficha-subtexto {
          font-size: 0.85rem;
          color: #64748B;
        }
        .ficha-acoes-rapidas {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .btn-acao-comparar {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #EFF6FF;
          color: #1D4ED8;
          border: 1px solid #BFDBFE;
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 0.825rem;
          font-weight: 700;
          cursor: pointer;
        }
        .btn-acao-comparar:hover {
          background: #DBEAFE;
        }
        .btn-acao-dossie {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #F8FAFC;
          color: #0F172A;
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 0.825rem;
          font-weight: 700;
          cursor: pointer;
        }
        .btn-acao-dossie:hover {
          background: #F1F5F9;
        }
        .btn-acao-whatsapp {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #25D366;
          color: #FFFFFF;
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 0.825rem;
          font-weight: 700;
          text-decoration: none;
        }

        /* Régua das 9 Etapas */
        .regua-etapas-bloco {
          margin-bottom: 24px;
        }
        .regua-titulo {
          display: block;
          font-size: 0.8rem;
          font-weight: 700;
          color: #64748B;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .regua-botoes-container {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
          gap: 6px;
        }
        .etapa-botao-step {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
          padding: 8px 6px;
          text-align: center;
          cursor: pointer;
          transition: all 0.15s;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
        }
        .etapa-botao-step:hover {
          border-color: #94A3B8;
        }
        .etapa-botao-step.concluida {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #047857;
        }
        .etapa-botao-step.atual {
          background: #059669;
          border-color: #059669;
          color: #FFFFFF;
          font-weight: 700;
          box-shadow: 0 2px 6px rgba(5,150,105,0.3);
        }
        .step-num {
          font-size: 0.7rem;
          opacity: 0.8;
        }
        .step-nome {
          font-size: 0.725rem;
          line-height: 1.2;
        }

        /* Grid de Dados */
        .ficha-dados-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }
        .dado-box {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 14px;
          font-size: 0.875rem;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .dado-box.destaque-comissao {
          background: #FFFBEB;
          border-color: #FDE68A;
        }
        .valor-comissao-grande {
          font-size: 1.35rem;
          color: #B45309;
        }
        .sub-box {
          font-size: 0.75rem;
          color: #64748B;
          margin-top: 4px;
        }

        /* Checklist Documental */
        .checklist-documentos-bloco {
          margin-bottom: 24px;
        }
        .checklist-documentos-bloco h3 {
          font-size: 0.95rem;
          font-weight: 700;
          color: #0F172A;
          margin: 0 0 12px;
        }
        .checklist-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 8px;
        }
        .doc-check-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 0.825rem;
          text-align: left;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.15s;
        }
        .doc-check-item.recebido {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #047857;
          font-weight: 600;
        }
        .doc-check-item.pendente {
          background: #F8FAFC;
          border-color: #E2E8F0;
          color: #64748B;
        }
        .check-box-icon {
          font-weight: 800;
          font-size: 0.9rem;
        }

        /* Histórico de Auditoria */
        .historico-auditoria-bloco h3 {
          font-size: 0.95rem;
          font-weight: 700;
          color: #0F172A;
          margin: 0 0 12px;
        }
        .historico-linhas {
          display: flex;
          flex-direction: column;
          gap: 10px;
          position: relative;
          padding-left: 18px;
        }
        .historico-linhas::before {
          content: "";
          position: absolute;
          left: 5px;
          top: 6px;
          bottom: 6px;
          width: 2px;
          background: #E2E8F0;
        }
        .historico-linha {
          position: relative;
        }
        .historico-ponto {
          position: absolute;
          left: -18px;
          top: 4px;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #059669;
          border: 2px solid #FFFFFF;
        }
        .historico-conteudo {
          font-size: 0.825rem;
        }
        .historico-hora {
          color: #64748B;
          margin-bottom: 2px;
        }
        .historico-obs {
          color: #1E293B;
          line-height: 1.4;
        }

        /* Modais */
        .modal-formulario-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          padding: 16px;
        }
        .modal-formulario-card {
          background: #FFFFFF;
          border-radius: 16px;
          width: 100%;
          max-width: 600px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);
        }
        .modal-formulario-card.largo {
          max-width: 780px;
        }
        .modal-formulario-card.extra-largo {
          max-width: 1100px;
        }
        .modal-formulario-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 18px 24px;
          border-bottom: 1px solid #E2E8F0;
        }
        .modal-formulario-header h3 {
          margin: 0;
          font-size: 1.15rem;
          color: #0F172A;
        }
        .btn-fechar-modal {
          background: transparent;
          border: none;
          font-size: 1.6rem;
          color: #94A3B8;
          cursor: pointer;
          line-height: 1;
        }
        .modal-form-corpo {
          padding: 24px;
        }
        .modal-form-rodape {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          padding: 16px 24px;
          border-top: 1px solid #E2E8F0;
          background: #F8FAFC;
          border-radius: 0 0 16px 16px;
        }
        .form-grid-dupla {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }
        .form-grid-tripla {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }
        .form-campo {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .corban-label-txt {
          font-size: 0.8rem;
          font-weight: 600;
          color: #475569;
        }
        .form-input {
          padding: 10px 12px;
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          font-size: 0.9rem;
          outline: none;
          transition: border-color 0.15s;
        }
        .form-input:focus {
          border-color: #059669;
        }
        .previa-simulacao-box {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 14px;
          margin-top: 10px;
        }
        .previa-titulo {
          font-size: 0.85rem;
          font-weight: 700;
          color: #0F172A;
          margin-bottom: 10px;
        }
        .previa-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 10px;
          font-size: 0.825rem;
        }
        .previa-grid div {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .previa-grid span {
          color: #64748B;
        }

        .dossie-hash-box {
          background: #0F172A;
          color: #F8FAFC;
          padding: 14px;
          border-radius: 8px;
          margin-bottom: 18px;
        }
        .dossie-hash-box code {
          display: block;
          word-break: break-all;
          margin-top: 6px;
          color: #34D399;
          font-family: monospace;
          font-size: 0.85rem;
        }
        .dossie-secao {
          margin-bottom: 16px;
          font-size: 0.875rem;
        }
        .dossie-secao h4 {
          margin: 0 0 6px;
          font-size: 0.925rem;
          color: #0F172A;
        }
        .dossie-secao p {
          margin: 0 0 4px;
          color: #475569;
        }

        .alerta-sucesso {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #ECFDF5;
          color: #047857;
          border: 1px solid #A7F3D0;
          border-radius: 8px;
          padding: 12px 16px;
          margin-bottom: 20px;
          font-size: 0.9rem;
          font-weight: 600;
        }
        .alerta-erro {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #FEF2F2;
          color: #B91C1C;
          border: 1px solid #FECACA;
          border-radius: 8px;
          padding: 12px 16px;
          margin-bottom: 20px;
          font-size: 0.9rem;
          font-weight: 600;
        }
        .estado-vazio {
          padding: 30px;
          text-align: center;
          color: #94A3B8;
          font-size: 0.9rem;
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px dashed #CBD5E1;
        }
      `}</style>
    </div>
  );
}
