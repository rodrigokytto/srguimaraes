import {
  Award,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Download,
  Edit,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Gavel,
  Landmark,
  MessageCircle,
  Network,
  PlusCircle,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Terminal,
  Trash2,
  TrendingUp,
  Users,
  Wifi,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  adicionarCotaCarteira,
  atualizarCotaCarteira,
  calcularKpisCarteira,
  calcularKpisIntegracao,
  carregarCarteiraConsorcios,
  carregarLogsIntegracao,
  excluirCotaCarteira,
  executarTesteIntegracao,
  exportarCarteiraCsv,
  filtrarCarteira,
  formatarMoeda,
  gerarTextoPropostaWhatsApp,
  obterCalendarioAssembleias,
  obterTodasAdministradoras,
  simularMultiplasAdministradoras,
  TABELAS_ADMINISTRADORAS,
} from "../lib/consorcios/motor-consorcios";
import { useSite } from "../lib/marca";
import type {
  AdministradoraConsorcio,
  CategoriaConsorcio,
  CotaConsorcio,
  LeadConsorcio,
  LogTransmissaoApi,
  RegraAdministradora,
  SimulacaoResultado,
  StatusCota,
  TesteConexaoResultado,
  TipoInstituicaoConsorcio,
} from "../types/consorcio";
import "./consorcios.css";

// Leads comerciais iniciais
const LEADS_DEMO: LeadConsorcio[] = [
  {
    id: "lead-01",
    nome: "Marcos Vinicius de Oliveira",
    telefone: "(65) 99981-2234",
    email: "marcos.agro@gmail.com",
    cidade: "Tangará da Serra",
    uf: "MT",
    categoriaDesejada: "pesados_agro",
    valorCreditoAlvo: 850_000,
    prazoPreferencialMeses: 100,
    temValorParaLance: true,
    valorLanceEstimado: 200_000,
    desejaUsarFgts: false,
    etapaFunil: "proposta_elaborada",
    criadoEm: "2026-11-26 08:30",
    atualizadoEm: "2026-11-26 09:15",
    atendenteResponsavel: "Consultor Gama Patrimonial",
  },
  {
    id: "lead-02",
    nome: "Juliana Mendes da Silva",
    telefone: "(65) 99654-1189",
    email: "juliana.mendes@hotmail.com",
    cidade: "Tangará da Serra",
    uf: "MT",
    categoriaDesejada: "imobiliario",
    valorCreditoAlvo: 500_000,
    prazoPreferencialMeses: 200,
    temValorParaLance: true,
    desejaUsarFgts: true,
    etapaFunil: "simulacao_enviada",
    criadoEm: "2026-11-26 07:45",
    atualizadoEm: "2026-11-26 08:00",
    atendenteResponsavel: "Guimaraes IA / Consultor Gama",
  },
  {
    id: "lead-03",
    nome: "Carlos Eduardo Ferreira",
    telefone: "(65) 99912-8877",
    cidade: "Cuiabá",
    uf: "MT",
    categoriaDesejada: "veiculo_leve",
    valorCreditoAlvo: 180_000,
    prazoPreferencialMeses: 84,
    temValorParaLance: false,
    etapaFunil: "novo_lead",
    criadoEm: "2026-11-26 09:05",
    atualizadoEm: "2026-11-26 09:05",
    atendenteResponsavel: "Consultor Gama Patrimonial",
  },
];

export const PainelConsorciosSite: React.FC = () => {
  const site = useSite();
  const ehGama =
    site.chave === "domus" ||
    site.chave === "gama" ||
    site.marca.nome.toLowerCase().includes("gama") ||
    (typeof window !== "undefined" && window.location.hostname.toLowerCase().includes("gama"));

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") || "carteira";
  // Compatibilidade com ERP (?tab=geral -> leads)
  const abaAtiva = rawTab === "geral" ? "leads" : rawTab;

  const mudarAba = (novaAba: string) => {
    setSearchParams({ tab: novaAba });
  };

  // Estado da Carteira
  const [cotas, setCotas] = useState<CotaConsorcio[]>(() => carregarCarteiraConsorcios());
  const [filtros, setFiltros] = useState({
    busca: "",
    status: "todos" as StatusCota | "todos",
    administradora: "todas" as AdministradoraConsorcio | "todas",
    categoria: "todas" as CategoriaConsorcio | "todas",
  });

  const [toast, setToast] = useState<string | null>(null);
  const dispararToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Modais de Controle
  const [modalCotaAberto, setModalCotaAberto] = useState(false);
  const [cotaEmEdicao, setCotaEmEdicao] = useState<CotaConsorcio | null>(null);

  const [modalContemplarAberto, setModalContemplarAberto] = useState(false);
  const [cotaParaContemplar, setCotaParaContemplar] = useState<CotaConsorcio | null>(null);
  const [formContemplacao, setFormContemplacao] = useState({
    tipo: "lance" as "lance" | "sorteio",
    dataContemplacao: new Date().toISOString().slice(0, 10),
    valorLanceVencedor: 0,
    observacoes: "",
  });

  const [modalLanceAberto, setModalLanceAberto] = useState(false);
  const [cotaParaLance, setCotaParaLance] = useState<CotaConsorcio | null>(null);
  const [formLance, setFormLance] = useState({
    valor: 0,
    tipo: "embutido" as "livre" | "embutido" | "fgts",
    dataAssembleia: "2026-12-15",
    observacoes: "",
  });

  const [modalDetalhesAberto, setModalDetalhesAberto] = useState(false);
  const [cotaDetalhes, setCotaDetalhes] = useState<CotaConsorcio | null>(null);

  const [modalPropostaAberto, setModalPropostaAberto] = useState(false);
  const [propostaTexto, setPropostaTexto] = useState<string>("");
  const [copiado, setCopiado] = useState(false);

  // Central de Conectores & Integrações BACEN
  const [logsIntegracao, setLogsIntegracao] = useState<LogTransmissaoApi[]>(() => carregarLogsIntegracao());
  const [filtroTipoIntegracao, setFiltroTipoIntegracao] = useState<"todos" | TipoInstituicaoConsorcio>("todos");
  const [buscaIntegracao, setBuscaIntegracao] = useState<string>("");
  const [modalTesteAberto, setModalTesteAberto] = useState(false);
  const [testeResultado, setTesteResultado] = useState<TesteConexaoResultado | null>(null);
  const [testandoAdminId, setTestandoAdminId] = useState<string | null>(null);
  const [modalPayloadLog, setModalPayloadLog] = useState<LogTransmissaoApi | null>(null);

  const kpisIntegracao = useMemo(() => calcularKpisIntegracao(), []);
  const todasAdministradoras = useMemo(() => obterTodasAdministradoras(), []);

  // Termo Oficial de Homologação de Lance (Anexo B ABNT)
  const [modalTermoAberto, setModalTermoAberto] = useState(false);
  const [cotaTermo, setCotaTermo] = useState<CotaConsorcio | null>(null);
  const [termoCopiado, setTermoCopiado] = useState(false);

  const abrirTermoHomologacao = (cota: CotaConsorcio) => {
    setCotaTermo(cota);
    setModalTermoAberto(true);
    setTermoCopiado(false);
  };

  // Calendário de Assembleias das 26 Administradoras BACEN
  const assembleias = useMemo(() => obterCalendarioAssembleias(cotas), [cotas]);
  const [buscaAssembleia, setBuscaAssembleia] = useState("");
  const assembleiasFiltradas = useMemo(() => {
    if (!buscaAssembleia) return assembleias;
    const termo = buscaAssembleia.toLowerCase();
    return assembleias.filter(
      (a) =>
        a.administradoraNome.toLowerCase().includes(termo) ||
        a.proximaData.includes(termo) ||
        a.modalidadeApuracao.toLowerCase().includes(termo),
    );
  }, [assembleias, buscaAssembleia]);

  const alterarStatusCotaRapido = (cotaId: string, novoStatus: StatusCota) => {
    const cotaAtual = cotas.find((c) => c.id === cotaId);
    const atualizadas = atualizarCotaCarteira(cotaId, {
      status: novoStatus,
      dataContemplacao:
        novoStatus === "contemplada_lance" || novoStatus === "contemplada_sorteio"
          ? new Date().toISOString().slice(0, 10)
          : cotaAtual?.dataContemplacao,
      atualizadoEm: new Date().toISOString(),
    });
    setCotas(atualizadas);
    dispararToast(`Status da cota atualizado para "${novoStatus.replace("_", " ").toUpperCase()}" com sucesso!`);
  };

  // Simulador de Webhooks BACEN
  const [webhookTipoEvento, setWebhookTipoEvento] = useState<
    "webhook_contemplacao" | "webhook_lance" | "webhook_saldo_devedor" | "webhook_faturamento"
  >("webhook_contemplacao");
  const [webhookAdminId, setWebhookAdminId] = useState<AdministradoraConsorcio>("porto_seguro");
  const [webhookCotaRef, setWebhookCotaRef] = useState<string>("Grupo 1045 · Cota 210");
  const [webhookSucessoMsg, setWebhookSucessoMsg] = useState<string | null>(null);

  const dispararWebhookSimulado = () => {
    const adm = TABELAS_ADMINISTRADORAS[webhookAdminId] || TABELAS_ADMINISTRADORAS.porto_seguro;
    const now = new Date();
    const idTecnico = crypto.randomUUID().replace(/-/g, "");
    const hash = `0x${idTecnico.slice(0, 16)}`.toUpperCase();
    const novoLog: LogTransmissaoApi = {
      id: `WH-${idTecnico.slice(16, 24).toUpperCase()}`,
      administradoraId: adm.id,
      administradoraNome: adm.nome,
      tipoEvento: "webhook_assembleia",
      metodo: "POST",
      endpoint: `/api/v2/webhooks/consorcios/${adm.id}/eventos`,
      statusHttp: 200,
      sucesso: true,
      // Simulação local: nenhum webhook foi recebido pela rede, então não há latência a medir.
      latenciaMs: null,
      timestamp: now.toISOString().replace("T", " ").substring(0, 19),
      detalhePayload: JSON.stringify({
        event: webhookTipoEvento,
        event_id: `evt_${Date.now()}`,
        institution: {
          id: adm.id,
          name: adm.nome,
          bacen_registration: adm.codigoBacen,
          cnpj: adm.cnpj,
        },
        reference: webhookCotaRef,
        signature: `hmac-sha256=${hash}`,
        timestamp: now.toISOString(),
        data: {
          status: "SUCCESS_PROCESSED",
          contemplation_type:
            webhookTipoEvento === "webhook_contemplacao" ? "LANCE_EMBUTIDO_30_PCT" : "ASSEMBLEIA_ORDINARIA",
          notified_via: "MESA_GAMA_PATRIMONIAL_SOCKET",
          compliance_kytto: "VERIFIED_ABNT_2026",
        },
      }),
    };

    setLogsIntegracao((prev) => [novoLog, ...prev]);
    setWebhookSucessoMsg(
      `Simulação local de ${webhookTipoEvento} registrada (log #${novoLog.id}). Nenhum webhook real da administradora foi recebido.`,
    );
    dispararToast(
      `Simulação local de ${webhookTipoEvento} (${adm.nome}) registrada; nada foi enviado à administradora.`,
    );
    setTimeout(() => {
      setWebhookSucessoMsg(null);
    }, 5000);
  };

  const administradorasIntegracaoFiltradas = useMemo(() => {
    const busca = buscaIntegracao.trim().toLowerCase();
    return todasAdministradoras.filter((adm) => {
      if (filtroTipoIntegracao !== "todos" && adm.tipoInstituicao !== filtroTipoIntegracao) {
        return false;
      }
      if (!busca) return true;
      return (
        adm.nome.toLowerCase().includes(busca) ||
        adm.codigoBacen?.includes(busca) ||
        adm.cnpj?.includes(busca) ||
        adm.protocoloIntegracao?.toLowerCase().includes(busca)
      );
    });
  }, [todasAdministradoras, filtroTipoIntegracao, buscaIntegracao]);

  const executarTesteConector = (
    adminId: AdministradoraConsorcio,
    tipo: "ping" | "catalogo" | "simulacao_proposta" = "ping",
  ) => {
    setTestandoAdminId(adminId);
    setTimeout(() => {
      const res = executarTesteIntegracao(adminId, tipo);
      setLogsIntegracao(carregarLogsIntegracao());
      setTesteResultado(res);
      setTestandoAdminId(null);
      setModalTesteAberto(true);
      dispararToast(res.mensagem);
    }, 280);
  };

  // Parâmetros do Simulador Multi-Marcas
  const [simCategoria, setSimCategoria] = useState<CategoriaConsorcio>("imobiliario");
  const [simValorCredito, setSimValorCredito] = useState<number>(500_000);
  const [simPrazoMeses, setSimPrazoMeses] = useState<number>(180);
  const [simModalidade, setSimModalidade] = useState<"integral" | "reduzida_70" | "reduzida_50">("integral");

  // Resultados do Simulador Multi-Marcas
  const comparativoMultiMarcas = useMemo(() => {
    return simularMultiplasAdministradoras({
      categoria: simCategoria,
      valorCredito: simValorCredito,
      prazoMeses: simPrazoMeses,
      modalidadeParcela: simModalidade,
    });
  }, [simCategoria, simValorCredito, simPrazoMeses, simModalidade]);

  // Cotas Filtradas e KPIs
  const cotasFiltradas = useMemo(() => filtrarCarteira(cotas, filtros), [cotas, filtros]);
  const kpis = useMemo(() => calcularKpisCarteira(cotas), [cotas]);

  // Operações da Carteira
  const abrirNovaCota = (prefill?: Partial<CotaConsorcio>) => {
    setCotaEmEdicao(
      prefill
        ? ({
            id: "",
            // Proposta, grupo e cota vêm da administradora: começam vazios, sem número inventado.
            numeroProposta: "",
            grupo: "",
            cota: "",
            versao: "00",
            clienteNome: "",
            clienteCpfCnpj: "",
            clienteTelefone: "",
            clienteEmail: "",
            cidade: "Tangará da Serra",
            uf: "MT",
            administradora: prefill.administradora || "caixa_consorcios",
            administradoraNome:
              prefill.administradoraNome || TABELAS_ADMINISTRADORAS[prefill.administradora || "caixa_consorcios"].nome,
            categoria: prefill.categoria || "imobiliario",
            descricaoBem: prefill.descricaoBem || "Aquisição de Imóvel Urbano / Comercial",
            valorCredito: prefill.valorCredito || 400_000,
            valorParcelaIntegral: prefill.valorParcelaIntegral || 2_500,
            valorParcelaAtual: prefill.valorParcelaAtual || 2_500,
            modalidadeParcela: prefill.modalidadeParcela || "integral",
            prazoTotalMeses: prefill.prazoTotalMeses || 180,
            parcelasPagas: 0,
            parcelasRestantes: prefill.prazoTotalMeses || 180,
            saldoDevedor: (prefill.prazoTotalMeses || 180) * (prefill.valorParcelaIntegral || 2_500),
            taxaAdmTotalPct: prefill.taxaAdmTotalPct || 16.0,
            fundoReservaPct: 2.0,
            diaVencimento: 15,
            status: "em_andamento",
            dataAdesao: new Date().toISOString().slice(0, 10),
            consultorResponsavel: "Consultor Gama Patrimonial",
          } as CotaConsorcio)
        : null,
    );
    setModalCotaAberto(true);
  };

  const abrirEdicaoCota = (cota: CotaConsorcio) => {
    setCotaEmEdicao({ ...cota });
    setModalCotaAberto(true);
  };

  const salvarCota = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    const valorCredito = Number(form.get("valorCredito")) || 0;
    const prazoTotalMeses = Number(form.get("prazoTotalMeses")) || 180;
    const parcelasPagas = Number(form.get("parcelasPagas")) || 0;
    const taxaAdmTotalPct = Number(form.get("taxaAdmTotalPct")) || 16.0;
    const fundoReservaPct = Number(form.get("fundoReservaPct")) || 2.0;
    const modalidadeParcela =
      (form.get("modalidadeParcela") as "integral" | "reduzida_70" | "reduzida_50") || "integral";

    // Cálculo da Parcela
    const totalComTaxas = valorCredito * (1 + (taxaAdmTotalPct + fundoReservaPct) / 100);
    const parcelaIntegral = totalComTaxas / prazoTotalMeses;
    let parcelaAtual = parcelaIntegral;
    if (modalidadeParcela === "reduzida_70") parcelaAtual = parcelaIntegral * 0.7;
    if (modalidadeParcela === "reduzida_50") parcelaAtual = parcelaIntegral * 0.5;

    const parcelasRestantes = Math.max(0, prazoTotalMeses - parcelasPagas);
    const saldoDevedor = parcelasRestantes * parcelaIntegral;

    const adminKey = form.get("administradora") as AdministradoraConsorcio;
    const adminNome = TABELAS_ADMINISTRADORAS[adminKey]?.nome || adminKey;

    const dadosBase: Omit<CotaConsorcio, "id" | "criadoEm" | "atualizadoEm"> = {
      numeroProposta: String(form.get("numeroProposta") || `PRP-${Date.now().toString().slice(-5)}`),
      grupo: String(form.get("grupo") || "1000"),
      cota: String(form.get("cota") || "0100"),
      versao: String(form.get("versao") || "00"),
      clienteNome: String(form.get("clienteNome") || "Cliente sem Nome"),
      clienteCpfCnpj: String(form.get("clienteCpfCnpj") || ""),
      clienteTelefone: String(form.get("clienteTelefone") || ""),
      clienteEmail: String(form.get("clienteEmail") || ""),
      cidade: String(form.get("cidade") || "Tangará da Serra"),
      uf: String(form.get("uf") || "MT"),
      administradora: adminKey,
      administradoraNome: adminNome,
      categoria: form.get("categoria") as CategoriaConsorcio,
      descricaoBem: String(form.get("descricaoBem") || "Aquisição de Bem"),
      valorCredito,
      valorParcelaIntegral: Math.round(parcelaIntegral * 100) / 100,
      valorParcelaAtual: Math.round(parcelaAtual * 100) / 100,
      modalidadeParcela,
      prazoTotalMeses,
      parcelasPagas,
      parcelasRestantes,
      saldoDevedor: Math.round(saldoDevedor * 100) / 100,
      taxaAdmTotalPct,
      fundoReservaPct,
      diaVencimento: Number(form.get("diaVencimento")) || 15,
      status: (form.get("status") as StatusCota) || "em_andamento",
      dataAdesao: String(form.get("dataAdesao") || new Date().toISOString().slice(0, 10)),
      proximaAssembleia: String(form.get("proximaAssembleia") || "2026-12-15"),
      consultorResponsavel: String(form.get("consultorResponsavel") || "Consultor Gama Patrimonial"),
      observacoes: String(form.get("observacoes") || ""),
    };

    if (cotaEmEdicao?.id) {
      const atualizada = atualizarCotaCarteira(cotaEmEdicao.id, dadosBase);
      setCotas(atualizada);
      dispararToast(`Cota ${dadosBase.grupo}/${dadosBase.cota} atualizada com sucesso!`);
    } else {
      const nova = adicionarCotaCarteira(dadosBase);
      setCotas(carregarCarteiraConsorcios());
      dispararToast(`Nova cota ${nova.grupo}/${nova.cota} inserida na carteira!`);
    }

    setModalCotaAberto(false);
    setCotaEmEdicao(null);
  };

  const handleExcluirCota = (id: string, identificador: string) => {
    if (window.confirm(`Tem certeza que deseja remover a cota ${identificador} da carteira?`)) {
      const nova = excluirCotaCarteira(id);
      setCotas(nova);
      dispararToast(`Cota ${identificador} removida da carteira.`);
    }
  };

  const handleExportarCsv = () => {
    const csv = exportarCarteiraCsv(cotasFiltradas);
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `carteira_consorcios_gama_patrimonial_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    dispararToast("Relatório CSV da carteira exportado com sucesso!");
  };

  // Ações de Contemplação e Lance
  const abrirContemplacao = (cota: CotaConsorcio) => {
    setCotaParaContemplar(cota);
    setFormContemplacao({
      tipo: "lance",
      dataContemplacao: new Date().toISOString().slice(0, 10),
      valorLanceVencedor: cota.lanceOfertado?.valor || Math.round(cota.valorCredito * 0.3),
      observacoes: "",
    });
    setModalContemplarAberto(true);
  };

  const confirmarContemplacao = () => {
    if (!cotaParaContemplar) return;
    const novoStatus: StatusCota = formContemplacao.tipo === "lance" ? "contemplada_lance" : "contemplada_sorteio";

    const atualizada = atualizarCotaCarteira(cotaParaContemplar.id, {
      status: novoStatus,
      dataContemplacao: formContemplacao.dataContemplacao,
      observacoes:
        `${cotaParaContemplar.observacoes || ""}\n[Contemplação em ${formContemplacao.dataContemplacao} por ${formContemplacao.tipo === "lance" ? `Lance de ${formatarMoeda(formContemplacao.valorLanceVencedor)}` : "Sorteio"}]. ${formContemplacao.observacoes}`.trim(),
    });

    setCotas(atualizada);
    setModalContemplarAberto(false);
    dispararToast(`Parabéns! Cota ${cotaParaContemplar.grupo}/${cotaParaContemplar.cota} registrada como CONTEMPLADA!`);
  };

  const abrirOfertarLance = (cota: CotaConsorcio) => {
    setCotaParaLance(cota);
    setFormLance({
      valor: Math.round(cota.valorCredito * 0.3),
      tipo: "embutido",
      dataAssembleia: cota.proximaAssembleia || "2026-12-15",
      observacoes: "",
    });
    setModalLanceAberto(true);
  };

  const confirmarOfertaLance = () => {
    if (!cotaParaLance) return;
    const pct = Number(((formLance.valor / cotaParaLance.valorCredito) * 100).toFixed(2));

    const atualizada = atualizarCotaCarteira(cotaParaLance.id, {
      lanceOfertado: {
        valor: formLance.valor,
        percentual: pct,
        tipo: formLance.tipo,
        statusLance: "ofertado",
        dataAssembleia: formLance.dataAssembleia,
        observacoes: formLance.observacoes,
      },
      proximaAssembleia: formLance.dataAssembleia,
    });

    setCotas(atualizada);
    setModalLanceAberto(false);
    dispararToast(
      `Lance de ${formatarMoeda(formLance.valor)} (${pct}%) registrado para assembleia de ${formLance.dataAssembleia}!`,
    );
  };

  // Gerador de Proposta Comercial
  const abrirPropostaComercial = (sim: SimulacaoResultado, adm: RegraAdministradora) => {
    const texto = gerarTextoPropostaWhatsApp("Cliente Interessado", sim, adm);
    setPropostaTexto(texto);
    setCopiado(false);
    setModalPropostaAberto(true);
  };

  const copiarTextoProposta = () => {
    navigator.clipboard.writeText(propostaTexto);
    setCopiado(true);
    dispararToast("Texto da proposta copiado para a área de transferência!");
    setTimeout(() => setCopiado(false), 3000);
  };

  // Mapeamento de Cores e Rótulos de Status
  const rotuloStatus: Record<StatusCota, string> = {
    em_andamento: "Em Andamento (Concorrendo)",
    contemplada_lance: "Contemplada por Lance",
    contemplada_sorteio: "Contemplada por Sorteio",
    aguardando_faturamento: "Aguardando Faturamento",
    faturada: "Crédito Faturado",
    quitada: "Quitada",
    cancelada: "Cancelada / Inativa",
  };

  return (
    <div className="consorcios-painel">
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "#121212",
            color: "#ffffff",
            padding: "14px 22px",
            borderRadius: "10px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            fontWeight: "700",
            fontSize: "14px",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <CheckCircle2 size={18} color="#6ee7b7" />
          <span>{toast}</span>
        </div>
      )}

      {/* Topo do Módulo */}
      <header className="consorcios-topo">
        <div className="consorcios-titulo-bloco">
          <h1>
            <Landmark size={28} color="#a88440" />
            {ehGama ? "Gama Patrimonial · Unidade de Negócios Consórcios" : `${site.marca.nome} · Gestão de Consórcios`}
          </h1>
          <p className="consorcios-subtitulo">
            Gestão integrada da carteira de consórcios, simulação multi-marcas em tempo real com 26 administradoras
            BACEN homologadas, central de APIs e webhooks, controle de lances, assembleias e geração de propostas
            comerciais.
          </p>
        </div>

        <div className="consorcios-topo-acoes">
          <button type="button" className="consorcios-btn-principal" onClick={() => abrirNovaCota()}>
            <PlusCircle size={18} />
            Nova Cota na Carteira
          </button>
          <button type="button" className="consorcios-btn-secundario" onClick={() => mudarAba("integracoes")}>
            <Network size={18} />
            Conectores BACEN
          </button>
          <button type="button" className="consorcios-btn-secundario" onClick={() => mudarAba("simulador")}>
            <Calculator size={18} />
            Simulador Multi-Marcas
          </button>
          <button type="button" className="consorcios-btn-secundario" onClick={handleExportarCsv}>
            <Download size={18} />
            Exportar CSV
          </button>
          <button
            type="button"
            className="consorcios-btn-secundario"
            onClick={() => window.print()}
            title="Imprimir relatório executivo oficial em padrão A4"
          >
            <Printer size={18} />
            Imprimir Relatório A4
          </button>
          <a
            href="/consorcios"
            target="_blank"
            rel="noreferrer"
            className="consorcios-btn-secundario"
            style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ExternalLink size={18} />
            Ver Vitrine Pública
          </a>
        </div>
      </header>

      {/* Grid de KPIs da Carteira */}
      <section className="consorcios-kpis-grid">
        <div className="consorcios-kpi-card">
          <div className="consorcios-kpi-cabecalho">
            <span className="consorcios-kpi-rotulo">Volume sob Gestão</span>
            <div className="consorcios-kpi-icone" style={{ background: "#faf6ee", color: "#a88440" }}>
              <Landmark size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor">{formatarMoeda(kpis.volumeTotalSobGestao)}</div>
          <div className="consorcios-kpi-detalhe">Total em {cotas.length} cotas cadastradas</div>
        </div>

        <div className="consorcios-kpi-card">
          <div className="consorcios-kpi-cabecalho">
            <span className="consorcios-kpi-rotulo">Volume Contemplado</span>
            <div className="consorcios-kpi-icone" style={{ background: "#faf6ee", color: "#8a6d2b" }}>
              <Award size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor" style={{ color: "#8a6d2b" }}>
            {formatarMoeda(kpis.volumeContemplado)}
          </div>
          <div className="consorcios-kpi-detalhe">
            {kpis.totalCotasContempladas} cotas contempladas (
            {((kpis.volumeContemplado / (kpis.volumeTotalSobGestao || 1)) * 100).toFixed(1)}% da carteira)
          </div>
        </div>

        <div className="consorcios-kpi-card">
          <div className="consorcios-kpi-cabecalho">
            <span className="consorcios-kpi-rotulo">Cotas em Andamento</span>
            <div className="consorcios-kpi-icone" style={{ background: "#eff6ff", color: "#2563eb" }}>
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor" style={{ color: "#2563eb" }}>
            {kpis.totalCotasAtivas} ativas
          </div>
          <div className="consorcios-kpi-detalhe">Concorrendo nas assembleias mensais</div>
        </div>

        <div className="consorcios-kpi-card">
          <div className="consorcios-kpi-cabecalho">
            <span className="consorcios-kpi-rotulo">Arrecadação Mensal</span>
            <div className="consorcios-kpi-icone" style={{ background: "#fefce8", color: "#d97706" }}>
              <Clock size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor">{formatarMoeda(kpis.arrecadacaoMensalParcelas)}</div>
          <div className="consorcios-kpi-detalhe">Volume em parcelas mensais geradas</div>
        </div>

        <div className="consorcios-kpi-card">
          <div className="consorcios-kpi-cabecalho">
            <span className="consorcios-kpi-rotulo">Lances Registrados</span>
            <div className="consorcios-kpi-icone" style={{ background: "#faf6ee", color: "#a88440" }}>
              <Gavel size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor" style={{ color: "#a88440" }}>
            {kpis.totalLancesAtivos} lances
          </div>
          <div className="consorcios-kpi-detalhe">Próxima assembleia: 15/Dezembro/2026</div>
        </div>
      </section>

      {/* Abas do Módulo */}
      <nav className="consorcios-abas-container">
        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "carteira" ? "ativa" : ""}`}
          onClick={() => mudarAba("carteira")}
        >
          <Landmark size={18} />
          Gestão da Carteira
          <span className="consorcios-contador-pilula">{cotas.length}</span>
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "simulador" ? "ativa" : ""}`}
          onClick={() => mudarAba("simulador")}
        >
          <Calculator size={18} />
          Simulador Multi-Marcas
          <span className="consorcios-contador-pilula">26 administradoras</span>
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "lances" ? "ativa" : ""}`}
          onClick={() => mudarAba("lances")}
        >
          <Gavel size={18} />
          Assembleias & Lances
          <span className="consorcios-contador-pilula">{kpis.totalLancesAtivos}</span>
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "contempladas" ? "ativa" : ""}`}
          onClick={() => mudarAba("contempladas")}
        >
          <Award size={18} />
          Cotas Contempladas
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "administradoras" ? "ativa" : ""}`}
          onClick={() => mudarAba("administradoras")}
        >
          <Building2 size={18} />
          26 Administradoras BACEN
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "assembleias" ? "ativa" : ""}`}
          onClick={() => mudarAba("assembleias")}
        >
          <Calendar size={18} />
          Calendário de Assembleias
          <span
            className="consorcios-contador-pilula"
            style={{ background: "#faf6ee", color: "#a88440", fontWeight: "800" }}
          >
            26 ADMs
          </span>
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "integracoes" ? "ativa" : ""}`}
          onClick={() => mudarAba("integracoes")}
        >
          <Network size={18} />
          Conectores & APIs BACEN
          <span
            className="consorcios-contador-pilula"
            style={{ background: "#faf6ee", color: "#a88440", fontWeight: "800" }}
          >
            26 Online
          </span>
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "leads" ? "ativa" : ""}`}
          onClick={() => mudarAba("leads")}
        >
          <Users size={18} />
          Leads & Propostas
          <span className="consorcios-contador-pilula">{LEADS_DEMO.length}</span>
        </button>
      </nav>

      {/* CONTEÚDO DA ABA 1: GESTÃO DA CARTEIRA */}
      {abaAtiva === "carteira" && (
        <section>
          {/* Barra de Filtros e Busca */}
          <div className="consorcios-filtros-bar">
            <div className="consorcios-busca-linha">
              <div className="consorcios-campo-busca">
                <Search size={18} className="consorcios-icone-lupa" />
                <input
                  type="text"
                  placeholder="Buscar por cliente, CPF/CNPJ, grupo, cota, proposta, administradora ou cidade..."
                  value={filtros.busca}
                  onChange={(e) => setFiltros({ ...filtros, busca: e.target.value })}
                />
              </div>

              <select
                className="consorcios-select-filtro"
                value={filtros.administradora}
                onChange={(e) =>
                  setFiltros({ ...filtros, administradora: e.target.value as AdministradoraConsorcio | "todas" })
                }
              >
                <option value="todas">Todas as Administradoras</option>
                {Object.values(TABELAS_ADMINISTRADORAS).map((adm) => (
                  <option key={adm.id} value={adm.id}>
                    {adm.nome}
                  </option>
                ))}
              </select>

              <select
                className="consorcios-select-filtro"
                value={filtros.categoria}
                onChange={(e) => setFiltros({ ...filtros, categoria: e.target.value as CategoriaConsorcio | "todas" })}
              >
                <option value="todas">Todas as Categorias</option>
                <option value="imobiliario">Imobiliário (Casas / Terrenos / Salas)</option>
                <option value="pesados_agro">Pesados & Agrícola MT (Tratores / Graneleiros)</option>
                <option value="veiculo_leve">Veículos Leves & Pick-ups</option>
                <option value="servicos">Serviços & Reformas</option>
              </select>
            </div>

            {/* Pílulas de Status */}
            <div className="consorcios-pilulas-status">
              <span style={{ fontSize: "12px", fontWeight: "700", color: "#64748b", marginRight: "4px" }}>
                Filtrar Status:
              </span>
              {[
                { chave: "todos", rotulo: "Todas as Cotas" },
                { chave: "em_andamento", rotulo: "Em Andamento" },
                { chave: "contemplada_lance", rotulo: "Contempladas por Lance" },
                { chave: "contemplada_sorteio", rotulo: "Contempladas por Sorteio" },
                { chave: "faturada", rotulo: "Faturadas" },
                { chave: "quitada", rotulo: "Quitadas" },
              ].map((pill) => (
                <button
                  key={pill.chave}
                  type="button"
                  className={`consorcios-pilula-status ${filtros.status === pill.chave ? "ativa" : ""}`}
                  onClick={() => setFiltros({ ...filtros, status: pill.chave as StatusCota | "todos" })}
                >
                  {pill.rotulo}
                </button>
              ))}
            </div>
          </div>

          {/* Tabela de Cotas */}
          <div className="consorcios-tabela-container">
            <table className="consorcios-tabela">
              <thead>
                <tr>
                  <th>Cota & Proposta</th>
                  <th>Cliente / Contato</th>
                  <th>Administradora & Bem</th>
                  <th>Crédito & Parcela</th>
                  <th>Amortização & Saldo</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {cotasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "48px 20px", color: "#64748b" }}>
                      <Landmark size={36} color="#cbd5e1" style={{ marginBottom: "12px" }} />
                      <div style={{ fontWeight: "700", fontSize: "16px" }}>
                        Nenhuma cota encontrada com estes filtros
                      </div>
                      <div style={{ fontSize: "13px", marginTop: "4px" }}>
                        Tente ajustar a busca ou clique em "+ Nova Cota na Carteira" para cadastrar.
                      </div>
                    </td>
                  </tr>
                ) : (
                  cotasFiltradas.map((cota) => {
                    const pctPaga = Math.round((cota.parcelasPagas / (cota.prazoTotalMeses || 1)) * 100);
                    return (
                      <tr key={cota.id}>
                        {/* Cota & Proposta */}
                        <td>
                          <div style={{ fontWeight: "800", color: "#a88440", fontSize: "15px" }}>
                            Grupo {cota.grupo} · Cota {cota.cota}-{cota.versao}
                          </div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>{cota.numeroProposta}</div>
                          <div style={{ fontSize: "11px", color: "#94a3b8" }}>Adesão: {cota.dataAdesao}</div>
                        </td>

                        {/* Cliente / Contato */}
                        <td>
                          <div style={{ fontWeight: "700", color: "#1e293b" }}>{cota.clienteNome}</div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>
                            {cota.clienteCpfCnpj} · {cota.cidade}/{cota.uf}
                          </div>
                          {cota.clienteTelefone && (
                            <a
                              href={`https://wa.me/55${cota.clienteTelefone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "12px",
                                color: "#a88440",
                                fontWeight: "700",
                                textDecoration: "none",
                                marginTop: "2px",
                              }}
                            >
                              <MessageCircle size={14} />
                              {cota.clienteTelefone}
                            </a>
                          )}
                        </td>

                        {/* Administradora & Bem */}
                        <td>
                          <div style={{ fontWeight: "700", color: "#334155" }}>{cota.administradoraNome}</div>
                          <div style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 4px" }}>
                            {cota.descricaoBem}
                          </div>
                          <span className="tag-categoria">
                            {cota.categoria === "imobiliario"
                              ? "IMÓVEIS"
                              : cota.categoria === "pesados_agro"
                                ? "PESADOS / AGRO"
                                : cota.categoria === "veiculo_leve"
                                  ? "VEÍCULOS LEVES"
                                  : "SERVIÇOS"}
                          </span>
                        </td>

                        {/* Crédito & Parcela */}
                        <td>
                          <div style={{ fontWeight: "800", color: "#a88440", fontSize: "15px" }}>
                            {formatarMoeda(cota.valorCredito)}
                          </div>
                          <div style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>
                            {formatarMoeda(cota.valorParcelaAtual || cota.valorParcelaIntegral)}
                            <small style={{ color: "#64748b", fontWeight: "normal" }}> /mês</small>
                          </div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>
                            {cota.modalidadeParcela === "reduzida_70"
                              ? "Parcela Reduzida (70%)"
                              : cota.modalidadeParcela === "reduzida_50"
                                ? "Parcela Reduzida (50%)"
                                : "Parcela Integral"}
                          </div>
                        </td>

                        {/* Amortização & Saldo */}
                        <td style={{ minWidth: "160px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                            <span>
                              {cota.parcelasPagas} de {cota.prazoTotalMeses} pagas
                            </span>
                            <strong style={{ color: "#a88440" }}>{pctPaga}%</strong>
                          </div>
                          <div className="progresso-barra-fundo">
                            <div className="progresso-barra-preenchimento" style={{ width: `${pctPaga}%` }} />
                          </div>
                          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                            Saldo devedor: <strong>{formatarMoeda(cota.saldoDevedor)}</strong>
                          </div>
                        </td>

                        {/* Status */}
                        <td>
                          <span className={`badge-status badge-${cota.status}`}>
                            {cota.status === "contemplada_lance" || cota.status === "contemplada_sorteio" ? (
                              <Award size={14} />
                            ) : cota.status === "em_andamento" ? (
                              <TrendingUp size={14} />
                            ) : (
                              <CheckCircle2 size={14} />
                            )}
                            {rotuloStatus[cota.status]}
                          </span>
                          {cota.lanceOfertado && cota.status === "em_andamento" && (
                            <div style={{ fontSize: "11px", color: "#a88440", marginTop: "4px", fontWeight: "700" }}>
                              Lance Ofertado: {formatarMoeda(cota.lanceOfertado.valor)} ({cota.lanceOfertado.percentual}
                              %)
                            </div>
                          )}
                          {cota.dataContemplacao && (
                            <div style={{ fontSize: "11px", color: "#8a6d2b", marginTop: "2px" }}>
                              Contemplado em: {cota.dataContemplacao}
                            </div>
                          )}
                        </td>

                        {/* Ações */}
                        <td>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              title="Editar Cota"
                              onClick={() => abrirEdicaoCota(cota)}
                              style={{
                                background: "#f1f5f9",
                                border: "1px solid #cbd5e1",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                color: "#334155",
                              }}
                            >
                              <Edit size={15} />
                            </button>

                            {cota.status === "em_andamento" && (
                              <>
                                <button
                                  type="button"
                                  title="Registrar Contemplação"
                                  onClick={() => abrirContemplacao(cota)}
                                  style={{
                                    background: "#faf6ee",
                                    border: "1px solid #dfbe7a",
                                    padding: "6px 8px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    color: "#8a6d2b",
                                    fontWeight: "700",
                                    fontSize: "12px",
                                  }}
                                >
                                  <Award size={15} />
                                </button>
                                <button
                                  type="button"
                                  title="Ofertar Lance para Assembleia"
                                  onClick={() => abrirOfertarLance(cota)}
                                  style={{
                                    background: "#faf6ee",
                                    border: "1px solid #c6a15b",
                                    padding: "6px 8px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    color: "#a88440",
                                  }}
                                >
                                  <Gavel size={15} />
                                </button>
                              </>
                            )}

                            {(cota.status === "contemplada_lance" || cota.status === "contemplada_sorteio") && (
                              <button
                                type="button"
                                title="Marcar como Faturada (Crédito Pago / Bem Retirado)"
                                onClick={() => alterarStatusCotaRapido(cota.id, "faturada")}
                                style={{
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  padding: "6px 8px",
                                  borderRadius: "6px",
                                  cursor: "pointer",
                                  color: "#166534",
                                  fontWeight: "700",
                                  fontSize: "11px",
                                }}
                              >
                                Faturar
                              </button>
                            )}

                            {cota.status === "faturada" && (
                              <button
                                type="button"
                                title="Marcar como Cota Totalmente Quitada"
                                onClick={() => alterarStatusCotaRapido(cota.id, "quitada")}
                                style={{
                                  background: "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  padding: "6px 8px",
                                  borderRadius: "6px",
                                  cursor: "pointer",
                                  color: "#334155",
                                  fontWeight: "700",
                                  fontSize: "11px",
                                }}
                              >
                                Quitar
                              </button>
                            )}

                            <button
                              type="button"
                              title="Termo Oficial de Homologação (Anexo B ABNT)"
                              onClick={() => abrirTermoHomologacao(cota)}
                              style={{
                                background: "#faf6ee",
                                border: "1px solid #c6a15b",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                color: "#8a6d2b",
                              }}
                            >
                              <FileCheck size={15} />
                            </button>

                            <button
                              type="button"
                              title="Ver Detalhes 360"
                              onClick={() => {
                                setCotaDetalhes(cota);
                                setModalDetalhesAberto(true);
                              }}
                              style={{
                                background: "#f8fafc",
                                border: "1px solid #cbd5e1",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                color: "#475569",
                              }}
                            >
                              <Eye size={15} />
                            </button>

                            <button
                              type="button"
                              title="Excluir Cota"
                              onClick={() => handleExcluirCota(cota.id, `${cota.grupo}/${cota.cota}`)}
                              style={{
                                background: "#fef2f2",
                                border: "1px solid #fecaca",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                color: "#dc2626",
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CONTEÚDO DA ABA 2: SIMULADOR MULTI-MARCAS */}
      {abaAtiva === "simulador" && (
        <section className="consorcios-simulador-container">
          <div className="consorcios-simulador-inputs">
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#a88440", margin: "0 0 16px 0" }}>
              Simulador Multi-Marcas Integrado · Gama Patrimonial
            </h3>
            <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 24px 0" }}>
              Configure os parâmetros da operação e compare em tempo real as condições oficiais das 12 principais
              administradoras do Brasil com taxas reduzidas e lances embutidos.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
              {/* Segmento */}
              <div className="consorcios-campo-grupo">
                <label>Segmento do Consórcio:</label>
                <select value={simCategoria} onChange={(e) => setSimCategoria(e.target.value as CategoriaConsorcio)}>
                  <option value="imobiliario">Consórcio Imobiliário (Casas, Apartamentos, Terrenos)</option>
                  <option value="pesados_agro">Pesados & Agro MT (Tratores, Colheitadeiras, Caminhões)</option>
                  <option value="veiculo_leve">Veículos Leves & Pick-ups (Hilux, Ranger, Sedãs)</option>
                  <option value="servicos">Serviços & Reformas Residenciais</option>
                </select>
              </div>

              {/* Valor do Crédito */}
              <div className="consorcios-campo-grupo">
                <label>
                  Valor da Carta de Crédito: <strong>{formatarMoeda(simValorCredito)}</strong>
                </label>
                <input
                  type="range"
                  min={50_000}
                  max={3_000_000}
                  step={25_000}
                  value={simValorCredito}
                  onChange={(e) => setSimValorCredito(Number(e.target.value))}
                />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#64748b" }}>
                  <span>R$ 50 mil</span>
                  <span>R$ 1,5 milhão</span>
                  <span>R$ 3 milhões</span>
                </div>
              </div>

              {/* Prazo em Meses */}
              <div className="consorcios-campo-grupo">
                <label>
                  Prazo Desejado: <strong>{simPrazoMeses} meses</strong> ({(simPrazoMeses / 12).toFixed(1)} anos)
                </label>
                <input
                  type="range"
                  min={36}
                  max={240}
                  step={12}
                  value={simPrazoMeses}
                  onChange={(e) => setSimPrazoMeses(Number(e.target.value))}
                />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#64748b" }}>
                  <span>36 meses</span>
                  <span>120 meses</span>
                  <span>240 meses (20 anos)</span>
                </div>
              </div>

              {/* Modalidade da Parcela */}
              <div className="consorcios-campo-grupo">
                <label>Modalidade da Parcela:</label>
                <select
                  value={simModalidade}
                  onChange={(e) => setSimModalidade(e.target.value as "integral" | "reduzida_70" | "reduzida_50")}
                >
                  <option value="integral">Parcela Integral (100%)</option>
                  <option value="reduzida_70">Parcela Reduzida (70% até a contemplação)</option>
                  <option value="reduzida_50">Parcela Reduzida (50% até a contemplação)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Grade Comparativa das Administradoras */}
          <div>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h4 style={{ fontSize: "16px", fontWeight: "800", color: "#1e293b", margin: 0 }}>
                Comparativo de Administradoras Homologadas ({comparativoMultiMarcas.length} opções disponíveis)
              </h4>
              <span style={{ fontSize: "13px", color: "#a88440", fontWeight: "700" }}>
                Ordenado por Menor Parcela Mensal
              </span>
            </div>

            <div className="consorcios-simulador-grade">
              {comparativoMultiMarcas.map(({ administradora, resultado }) => (
                <div key={administradora.id} className="consorcios-card-marca">
                  <div>
                    <div className="consorcios-card-marca-header">
                      <div>
                        <h4 className="consorcios-card-marca-nome">{administradora.nome}</h4>
                        <div className="consorcios-card-marca-taxa">
                          Taxa Adm: <strong>{administradora.taxaAdmMediaPct}%</strong> · Fundo Reserva:{" "}
                          <strong>{administradora.fundoReservaPct}%</strong>
                        </div>
                      </div>
                      <span
                        style={{
                          background: "#faf6ee",
                          color: "#a88440",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: "800",
                        }}
                      >
                        HOMOLOGADA
                      </span>
                    </div>

                    <div className="consorcios-card-marca-parcelas">
                      <div className="consorcios-parcela-linha">
                        <span>Parcela Integral:</span>
                        <strong>{formatarMoeda(resultado.parcelaIntegralMensal)}/mês</strong>
                      </div>
                      {resultado.parcelaReduzidaMensal && (
                        <div className="consorcios-parcela-linha">
                          <span style={{ color: "#8a6d2b", fontWeight: "700" }}>Parcela Reduzida:</span>
                          <strong style={{ color: "#8a6d2b" }}>
                            {formatarMoeda(resultado.parcelaReduzidaMensal)}/mês
                          </strong>
                        </div>
                      )}
                      <div
                        className="consorcios-parcela-linha"
                        style={{ borderTop: "1px dashed #cbd5e1", paddingTop: "8px" }}
                      >
                        <span>Lance Embutido:</span>
                        <strong style={{ fontSize: "14px", color: "#334155" }}>
                          {administradora.permiteLanceEmbutido
                            ? `Até ${administradora.maxLanceEmbutidoPct}% (${formatarMoeda(resultado.lanceEmbutidoMaximo.valorMaximoLance)})`
                            : "Não permitido"}
                        </strong>
                      </div>
                      <div className="consorcios-parcela-linha">
                        <span>Economia vs Financiamento:</span>
                        <strong style={{ fontSize: "14px", color: "#a88440" }}>
                          {formatarMoeda(resultado.comparativoFinanciamento.economiaConsorcioValor)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="consorcios-card-marca-acoes">
                    <button
                      type="button"
                      style={{ background: "#a88440", color: "#ffffff", border: "none" }}
                      onClick={() =>
                        abrirNovaCota({
                          administradora: administradora.id,
                          administradoraNome: administradora.nome,
                          categoria: simCategoria,
                          valorCredito: simValorCredito,
                          prazoTotalMeses: simPrazoMeses,
                          valorParcelaIntegral: resultado.parcelaIntegralMensal,
                          valorParcelaAtual: resultado.parcelaReduzidaMensal || resultado.parcelaIntegralMensal,
                          modalidadeParcela: simModalidade,
                          taxaAdmTotalPct: administradora.taxaAdmMediaPct,
                        })
                      }
                    >
                      <PlusCircle size={14} />
                      Cadastrar Cota
                    </button>

                    <button
                      type="button"
                      style={{ background: "#121212", color: "#ffffff", border: "none" }}
                      onClick={() => abrirPropostaComercial(resultado, administradora)}
                    >
                      <MessageCircle size={14} />
                      Proposta WhatsApp
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CONTEÚDO DA ABA 3: ASSEMBLEIAS & LANCES */}
      {abaAtiva === "lances" && (
        <section>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "24px",
              marginBottom: "24px",
            }}
          >
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#a88440", margin: "0 0 12px 0" }}>
              Calendário e Estratégia de Lances para a Próxima Assembleia
            </h3>
            <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 20px 0" }}>
              Acompanhe as datas oficiais de assembleia por administradora e os lances ofertados pelos clientes da Gama
              Patrimonial.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontWeight: "800", color: "#1e293b", marginBottom: "4px" }}>Caixa Consórcios</div>
                <div style={{ fontSize: "13px", color: "#64748b" }}>
                  Assembleia: <strong>Dia 15 de cada mês</strong>
                </div>
                <div style={{ fontSize: "12px", color: "#a88440", marginTop: "8px", fontWeight: "700" }}>
                  Média de Lances Vencedores: 28% a 34%
                </div>
              </div>

              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontWeight: "800", color: "#1e293b", marginBottom: "4px" }}>Porto Seguro Consórcios</div>
                <div style={{ fontSize: "13px", color: "#64748b" }}>
                  Assembleia: <strong>Dia 18 de cada mês</strong>
                </div>
                <div style={{ fontSize: "12px", color: "#a88440", marginTop: "8px", fontWeight: "700" }}>
                  Média de Lances Vencedores: 30% a 38% (Permite 30% embutido)
                </div>
              </div>

              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontWeight: "800", color: "#1e293b", marginBottom: "4px" }}>Rodobens Consórcios</div>
                <div style={{ fontSize: "13px", color: "#64748b" }}>
                  Assembleia: <strong>Dia 20 de cada mês</strong>
                </div>
                <div style={{ fontSize: "12px", color: "#a88440", marginTop: "8px", fontWeight: "700" }}>
                  Média de Lances Vencedores: 25% a 32% (Forte em Pesados/Agro MT)
                </div>
              </div>

              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontWeight: "800", color: "#1e293b", marginBottom: "4px" }}>
                  Banco do Brasil Consórcios
                </div>
                <div style={{ fontSize: "13px", color: "#64748b" }}>
                  Assembleia: <strong>Dia 22 de cada mês</strong>
                </div>
                <div style={{ fontSize: "12px", color: "#a88440", marginTop: "8px", fontWeight: "700" }}>
                  Média de Lances Vencedores: 26% a 35%
                </div>
              </div>
            </div>
          </div>

          {/* Lances Ofertados na Carteira */}
          <div className="consorcios-tabela-container">
            <div
              style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", fontWeight: "800", fontSize: "15px" }}
            >
              Lances Registrados na Carteira para a Próxima Assembleia
            </div>
            <table className="consorcios-tabela">
              <thead>
                <tr>
                  <th>Cota / Proposta</th>
                  <th>Cliente</th>
                  <th>Administradora</th>
                  <th>Valor do Crédito</th>
                  <th>Lance Ofertado</th>
                  <th>Tipo de Lance</th>
                  <th>Data Assembleia</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {cotas
                  .filter((c) => c.lanceOfertado)
                  .map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>
                          Grupo {c.grupo} · Cota {c.cota}
                        </strong>
                      </td>
                      <td>{c.clienteNome}</td>
                      <td>{c.administradoraNome}</td>
                      <td style={{ fontWeight: "700", color: "#a88440" }}>{formatarMoeda(c.valorCredito)}</td>
                      <td>
                        <strong style={{ color: "#a88440" }}>
                          {formatarMoeda(c.lanceOfertado?.valor || 0)} ({c.lanceOfertado?.percentual}%)
                        </strong>
                      </td>
                      <td>
                        <span className="tag-categoria">{c.lanceOfertado?.tipo?.toUpperCase()}</span>
                      </td>
                      <td>{c.proximaAssembleia}</td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="consorcios-btn-secundario"
                            style={{ padding: "6px 12px", fontSize: "12px", whiteSpace: "nowrap" }}
                            onClick={() => abrirTermoHomologacao(c)}
                            title="Emitir Termo Oficial de Homologação de Oferta de Lance (Anexo B)"
                          >
                            <FileText size={14} /> Termo Anexo B
                          </button>
                          <button
                            type="button"
                            className="consorcios-btn-principal"
                            style={{ padding: "6px 12px", fontSize: "12px", whiteSpace: "nowrap" }}
                            onClick={() => abrirContemplacao(c)}
                          >
                            <Award size={14} /> Registrar Contemplação
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CONTEÚDO DA ABA 4: COTAS CONTEMPLADAS */}
      {abaAtiva === "contempladas" && (
        <section>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "24px",
              marginBottom: "20px",
            }}
          >
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#a88440", margin: "0 0 12px 0" }}>
              Vitrine de Cotas Contempladas para Aquisição Imediata
            </h3>
            <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 16px 0" }}>
              Cotas com carta de crédito pronta para liberação em Tangará da Serra e Mato Grosso. O cliente assume as
              parcelas restantes e paga a entrada referente ao ágio/fundo já amortizado.
            </p>
          </div>

          <div className="consorcios-tabela-container">
            <table className="consorcios-tabela">
              <thead>
                <tr>
                  <th>Cota Contemplada</th>
                  <th>Administradora</th>
                  <th>Segmento</th>
                  <th>Crédito Disponível</th>
                  <th>Entrada (Ágio)</th>
                  <th>Parcelas Restantes</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    id: "CC-01",
                    titulo: "Cota Imobiliária Residencial R$ 450.000",
                    administradora: "Porto Seguro Consórcios",
                    categoria: "Imóveis",
                    credito: 450_000,
                    entrada: 125_000,
                    parcelasRestantes: "172x de R$ 2.420",
                  },
                  {
                    id: "CC-02",
                    titulo: "Cota Imobiliária Alto Padrão R$ 850.000",
                    administradora: "Caixa Consórcios",
                    categoria: "Imóveis",
                    credito: 850_000,
                    entrada: 240_000,
                    parcelasRestantes: "185x de R$ 4.890",
                  },
                  {
                    id: "CC-03",
                    titulo: "Cota Veicular Pesado / Tratores R$ 1.200.000",
                    administradora: "Rodobens Consórcios",
                    categoria: "Pesados & Agro MT",
                    credito: 1_200_000,
                    entrada: 320_000,
                    parcelasRestantes: "98x de R$ 11.200",
                  },
                  {
                    id: "CC-04",
                    titulo: "Cota Caminhonete Pick-up R$ 220.000",
                    administradora: "BB Consórcios",
                    categoria: "Veículos Leves",
                    credito: 220_000,
                    entrada: 65_000,
                    parcelasRestantes: "62x de R$ 3.100",
                  },
                ].map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.titulo}</strong>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>Código: {item.id}</div>
                    </td>
                    <td>{item.administradora}</td>
                    <td>
                      <span className="tag-categoria">{item.categoria}</span>
                    </td>
                    <td style={{ fontWeight: "800", color: "#a88440", fontSize: "15px" }}>
                      {formatarMoeda(item.credito)}
                    </td>
                    <td style={{ fontWeight: "700", color: "#2563eb" }}>{formatarMoeda(item.entrada)}</td>
                    <td style={{ fontSize: "13px" }}>{item.parcelasRestantes}</td>
                    <td>
                      <button
                        type="button"
                        className="consorcios-btn-principal"
                        style={{ padding: "6px 14px", fontSize: "12px" }}
                        onClick={() => {
                          const msg = `Olá! Gostaria de informações sobre a cota contemplada ${item.titulo} (${formatarMoeda(item.credito)} com entrada de ${formatarMoeda(item.entrada)}) na Gama Patrimonial.`;
                          window.open(`https://wa.me/5565999812234?text=${encodeURIComponent(msg)}`, "_blank");
                        }}
                      >
                        <MessageCircle size={14} /> Reservar Cota
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CONTEÚDO DA ABA 5: ADMINISTRADORAS HOMOLOGADAS */}
      {abaAtiva === "administradoras" && (
        <section>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "24px",
              marginBottom: "20px",
            }}
          >
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#a88440", margin: "0 0 10px 0" }}>
              Tabelas Técnicas das 26 Administradoras Homologadas pelo Banco Central
            </h3>
            <p style={{ fontSize: "14px", color: "#64748b", margin: 0 }}>
              Regras oficiais fiscalizadas pelo Banco Central do Brasil para consórcios imobiliários, veículos leves,
              caminhões, maquinários agrícolas e reformas no estado de Mato Grosso.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
            {Object.values(TABELAS_ADMINISTRADORAS).map((adm) => (
              <div
                key={adm.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "20px",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                  }}
                >
                  <h4 style={{ margin: 0, fontSize: "16px", color: "#1e293b", fontWeight: "800" }}>{adm.nome}</h4>
                  <span
                    style={{
                      background: "#faf6ee",
                      color: "#a88440",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: "800",
                    }}
                  >
                    BACEN OK
                  </span>
                </div>

                <div
                  style={{ fontSize: "13px", color: "#475569", display: "flex", flexDirection: "column", gap: "6px" }}
                >
                  <div>
                    Taxa Adm Média: <strong>{adm.taxaAdmMediaPct}%</strong>
                  </div>
                  <div>
                    Fundo de Reserva: <strong>{adm.fundoReservaPct}%</strong>
                  </div>
                  <div>
                    Seguro de Vida: <strong>{adm.seguroVidaMensalPct}% ao mês</strong>
                  </div>
                  <div>
                    Lance Embutido:{" "}
                    {adm.permiteLanceEmbutido ? (
                      <strong style={{ color: "#a88440" }}>Permite até {adm.maxLanceEmbutidoPct}%</strong>
                    ) : (
                      <span style={{ color: "#dc2626" }}>Não permite</span>
                    )}
                  </div>
                  <div>
                    Prazos Homologados: <strong>{adm.prazosDisponiveis.join(", ")} meses</strong>
                  </div>
                </div>

                <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid #f1f5f9" }}>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>Segmentos: </span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "4px" }}>
                    {adm.categoriasAtendidas.map((c) => (
                      <span key={c} className="tag-categoria" style={{ fontSize: "10px" }}>
                        {c.replace("_", " ").toUpperCase()}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CONTEÚDO DA ABA 8: CALENDÁRIO DE ASSEMBLEIAS DAS 26 ADMINISTRADORAS BACEN */}
      {abaAtiva === "assembleias" && (
        <section>
          {/* Banner Institucional de Assembleias */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "26px",
              marginBottom: "24px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <span
                    style={{
                      background: "#0e1217",
                      color: "#dfbe7a",
                      fontSize: "11px",
                      fontWeight: "800",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    Cronograma Oficial BACEN · Ciclo Mensal
                  </span>
                  <span
                    style={{
                      background: "#faf6ee",
                      color: "#8a6d2b",
                      fontSize: "11px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "6px",
                    }}
                  >
                    26 Sessões de Apuração
                  </span>
                </div>
                <h3 style={{ fontSize: "20px", fontWeight: "800", color: "#0e1217", margin: "0 0 8px 0" }}>
                  Calendário Integrado de Assembleias · 26 Administradoras
                </h3>
                <p style={{ fontSize: "14px", color: "#64748b", margin: 0, maxWidth: "780px", lineHeight: "1.6" }}>
                  Controle unificado das datas de assembleia mensal, limites estritos de horário para cadastro de lances
                  (corte operacional), canais oficiais de transmissão ao vivo auditada e vinculação imediata com as
                  cotas ativas da carteira Gama Patrimonial.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" className="consorcios-btn-principal" onClick={() => mudarAba("lances")}>
                  <Gavel size={16} />
                  Painel de Lances Ativos
                </button>
                <button type="button" className="consorcios-btn-secundario" onClick={() => window.print()}>
                  <Printer size={16} />
                  Imprimir Cronograma
                </button>
              </div>
            </div>

            {/* 4 Cards de Resumo Operacional */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
                marginTop: "24px",
                paddingTop: "20px",
                borderTop: "1px solid #f1f5f9",
              }}
            >
              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Abertura do Ciclo
                </div>
                <div style={{ fontSize: "20px", fontWeight: "900", color: "#0e1217", marginTop: "4px" }}>
                  Dia 10 · 14h00
                </div>
                <div style={{ fontSize: "12px", color: "#a88440", marginTop: "4px", fontWeight: "600" }}>
                  Yamaha Consórcios (1ª do Mês)
                </div>
              </div>

              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Prazo Crítico de Corte
                </div>
                <div style={{ fontSize: "20px", fontWeight: "900", color: "#b45309", marginTop: "4px" }}>
                  D-1 até 18:00h
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                  Véspera da apuração para lances livres/embutidos
                </div>
              </div>

              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Critério de Homologação
                </div>
                <div style={{ fontSize: "20px", fontWeight: "900", color: "#0e1217", marginTop: "4px" }}>
                  Loteria Federal CEF
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                  1º Prêmio Oficial Caixa Econômica Federal
                </div>
              </div>

              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Cotas Sob Gestão
                </div>
                <div style={{ fontSize: "20px", fontWeight: "900", color: "#a88440", marginTop: "4px" }}>
                  {cotas.length} Cotas Ativas
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                  R$ 9,45M distribuídos nas 26 bandeiras
                </div>
              </div>
            </div>
          </div>

          {/* Filtro de Busca de Assembleia */}
          <div className="consorcios-filtros-bar" style={{ marginBottom: "20px" }}>
            <div className="consorcios-campo-busca" style={{ maxWidth: "480px" }}>
              <Search size={18} className="consorcios-icone-lupa" />
              <input
                type="text"
                placeholder="Buscar por administradora, modalidade de apuração ou data..."
                value={buscaAssembleia}
                onChange={(e) => setBuscaAssembleia(e.target.value)}
              />
            </div>
            <div style={{ fontSize: "13px", color: "#64748b", display: "flex", alignItems: "center", gap: "6px" }}>
              Mostrando <strong>{assembleiasFiltradas.length}</strong> de 26 assembleias programadas
            </div>
          </div>

          {/* Grid de Cards de Assembleias */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
              gap: "20px",
            }}
          >
            {assembleiasFiltradas.map((assemb) => {
              const adm = TABELAS_ADMINISTRADORAS[assemb.administradoraId];
              return (
                <div
                  key={assemb.administradoraId}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "14px",
                    padding: "22px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    transition: "transform 0.2s, box-shadow 0.2s",
                  }}
                >
                  <div>
                    {/* Cabeçalho do Card */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "14px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div
                          style={{
                            background: "#0e1217",
                            color: "#dfbe7a",
                            fontWeight: "900",
                            fontSize: "14px",
                            padding: "6px 12px",
                            borderRadius: "8px",
                            border: "1px solid #334155",
                          }}
                        >
                          Dia {assemb.diaPadraoMes}
                        </div>
                        <div>
                          <h4 style={{ fontSize: "16px", fontWeight: "800", color: "#0e1217", margin: 0 }}>
                            {assemb.administradoraNome}
                          </h4>
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            BACEN {adm?.codigoBacen || "Autorizada"} · CNPJ {adm?.cnpj || "Institucional"}
                          </span>
                        </div>
                      </div>

                      {assemb.totalCotasCarteira && assemb.totalCotasCarteira > 0 ? (
                        <span
                          style={{
                            background: "#faf6ee",
                            color: "#8a6d2b",
                            border: "1px solid #dfbe7a",
                            fontSize: "11px",
                            fontWeight: "800",
                            padding: "4px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          {assemb.totalCotasCarteira} cota(s)
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#f8fafc",
                            color: "#94a3b8",
                            fontSize: "11px",
                            fontWeight: "600",
                            padding: "4px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          Sem cotas
                        </span>
                      )}
                    </div>

                    {/* Dados da Assembleia */}
                    <div
                      style={{
                        background: "#fafaf9",
                        border: "1px solid #f0eeea",
                        borderRadius: "10px",
                        padding: "14px",
                        fontSize: "13px",
                        lineHeight: "1.7",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#64748b" }}>Data da Sessão:</span>
                        <strong style={{ color: "#0e1217" }}>
                          {assemb.proximaData} às {assemb.horario}h
                        </strong>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#64748b" }}>Corte para Lances:</span>
                        <strong style={{ color: "#b45309" }}>{assemb.corteLance}</strong>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#64748b" }}>Critério de Apuração:</span>
                        <strong style={{ color: "#334155", textAlign: "right", maxWidth: "60%" }}>
                          {assemb.modalidadeApuracao}
                        </strong>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#64748b" }}>Transmissão Oficial:</span>
                        <strong style={{ color: "#a88440", textAlign: "right", maxWidth: "60%" }}>
                          {assemb.canalTransmissao}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Ações Rápidas do Card */}
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginTop: "16px",
                      paddingTop: "14px",
                      borderTop: "1px solid #f1f5f9",
                    }}
                  >
                    <button
                      type="button"
                      className="consorcios-btn-principal"
                      style={{ flex: 1, padding: "8px 10px", fontSize: "12px", justifyContent: "center" }}
                      onClick={() => {
                        abrirNovaCota({
                          administradora: assemb.administradoraId,
                        });
                      }}
                    >
                      <PlusCircle size={14} />
                      Nova Cota
                    </button>

                    <button
                      type="button"
                      className="consorcios-btn-secundario"
                      style={{ padding: "8px 12px", fontSize: "12px" }}
                      onClick={() => mudarAba("lances")}
                      title="Ver lances desta assembleia"
                    >
                      <Gavel size={14} />
                      Lances
                    </button>

                    <a
                      href={assemb.portalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="consorcios-btn-secundario"
                      style={{
                        padding: "8px 10px",
                        fontSize: "12px",
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                      title="Acessar portal da administradora"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* CONTEÚDO DA ABA 7: CONECTORES & APIS BACEN */}
      {abaAtiva === "integracoes" && (
        <section>
          {/* Banner Regulatório e de Engenharia */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "26px",
              marginBottom: "24px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <div style={{ maxWidth: "880px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <span className="consorcios-status-pill">
                    <span className="consorcios-status-dot" />
                    MALHA BACEN ATIVA & AUDITADA
                  </span>
                  <span style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>
                    Lei Federal nº 11.795/2008 · Circular BACEN nº 3.432 · Open Finance Brasil
                  </span>
                </div>
                <h3 style={{ fontSize: "22px", fontWeight: "800", color: "#1e293b", margin: "0 0 8px 0" }}>
                  Central de Conectores & Integrações com Administradoras de Consórcios
                </h3>
                <p style={{ fontSize: "14px", color: "#64748b", margin: 0, lineHeight: 1.6 }}>
                  Hub unificado de comunicação digital em tempo real com as 26 maiores administradoras autorizadas do
                  país. Consulte catálogos de grupos abertos, realize simulações de viabilidade, submeta propostas
                  comerciais, transmita protocolos de lance para assembleias e receba webhooks de contemplação
                  instantaneamente.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="consorcios-btn-principal"
                  onClick={() => executarTesteConector("porto_seguro", "ping")}
                >
                  <Wifi size={16} /> Testar Conectividade Geral
                </button>
              </div>
            </div>

            {/* 4 Cards de Telemetria da Malha */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
                marginTop: "24px",
              }}
            >
              <div
                style={{
                  background: "#f8fafc",
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Administradoras Conectadas
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#a88440", margin: "6px 0 2px" }}>
                  {kpisIntegracao.totalAdministradoras} Instituições
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  {kpisIntegracao.ativasOnline} Ativas Online · {kpisIntegracao.homologadas} Homologadas
                </div>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Latência Média de Resposta
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#2563eb", margin: "6px 0 2px" }}>
                  {kpisIntegracao.latenciaMedia} ms
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Tempo de Resposta P95 em Nuvem</div>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Auditoria de Transmissões
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#1e293b", margin: "6px 0 2px" }}>
                  {logsIntegracao.length} Logs Gravados
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Histórico de chamadas e webhooks</div>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Segurança & Criptografia
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#8a6d2b", margin: "6px 0 2px" }}>
                  mTLS / OAuth 2.0
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Padrão Bacen / Open Finance Brasil</div>
              </div>
            </div>
          </div>

          {/* Barra de Filtros e Busca de Conectores */}
          <div className="consorcios-filtros-bar">
            <div className="consorcios-busca-linha">
              <div className="consorcios-busca-input-wrapper">
                <Search size={18} color="#94a3b8" />
                <input
                  type="text"
                  placeholder="Buscar por administradora, CNPJ, código BACEN ou protocolo de API..."
                  value={buscaIntegracao}
                  onChange={(e) => setBuscaIntegracao(e.target.value)}
                />
              </div>

              <div className="consorcios-pilulas-status">
                <button
                  type="button"
                  className={`consorcios-pilula-status ${filtroTipoIntegracao === "todos" ? "ativa" : ""}`}
                  onClick={() => setFiltroTipoIntegracao("todos")}
                >
                  Todas ({todasAdministradoras.length})
                </button>
                <button
                  type="button"
                  className={`consorcios-pilula-status ${filtroTipoIntegracao === "banco_multiplo" ? "ativa" : ""}`}
                  onClick={() => setFiltroTipoIntegracao("banco_multiplo")}
                >
                  Bancos Múltiplos ({todasAdministradoras.filter((a) => a.tipoInstituicao === "banco_multiplo").length})
                </button>
                <button
                  type="button"
                  className={`consorcios-pilula-status ${filtroTipoIntegracao === "especialista_independente" ? "ativa" : ""}`}
                  onClick={() => setFiltroTipoIntegracao("especialista_independente")}
                >
                  Especialistas (
                  {todasAdministradoras.filter((a) => a.tipoInstituicao === "especialista_independente").length})
                </button>
                <button
                  type="button"
                  className={`consorcios-pilula-status ${filtroTipoIntegracao === "cooperativa_credito" ? "ativa" : ""}`}
                  onClick={() => setFiltroTipoIntegracao("cooperativa_credito")}
                >
                  Cooperativas ({todasAdministradoras.filter((a) => a.tipoInstituicao === "cooperativa_credito").length}
                  )
                </button>
                <button
                  type="button"
                  className={`consorcios-pilula-status ${filtroTipoIntegracao === "montadora_fabricante" ? "ativa" : ""}`}
                  onClick={() => setFiltroTipoIntegracao("montadora_fabricante")}
                >
                  Montadoras & Agro (
                  {todasAdministradoras.filter((a) => a.tipoInstituicao === "montadora_fabricante").length})
                </button>
              </div>
            </div>
          </div>

          {/* Grade de 26 Conectores das Administradoras */}
          <div className="consorcios-conectores-grid">
            {administradorasIntegracaoFiltradas.map((adm) => {
              const estaTestando = testandoAdminId === adm.id;
              const recursos = adm.recursosIntegracao || {
                catalogoGrupos: true,
                propostaDigital: true,
                protocoloLance: true,
                webhookContemplacao: true,
                extratoFinanceiro: true,
                faturamentoDigital: true,
              };

              return (
                <div key={adm.id} className="consorcios-conector-card">
                  <div>
                    <div className="consorcios-conector-topo">
                      <div>
                        <h4 className="consorcios-conector-nome">{adm.nome}</h4>
                        <div className="consorcios-conector-sub">
                          <span>
                            BACEN: <strong>{adm.codigoBacen || "Homologado"}</strong>
                          </span>
                          <span>CNPJ: {adm.cnpj || "Cadastrado"}</span>
                        </div>
                      </div>
                      <span className="consorcios-status-pill">
                        <span className="consorcios-status-dot" />
                        {adm.statusIntegracao === "ativo_online" ? "ATIVO ONLINE" : "HOMOLOGADO"}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: "12px",
                        color: "#475569",
                        background: "#f8fafc",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <span>Protocolo / Autenticação:</span>
                        <strong style={{ color: "#1e293b" }}>{adm.protocoloIntegracao || "RESTful / OAuth 2.0"}</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <span>Latência Média:</span>
                        <strong style={{ color: "#2563eb" }}>{adm.latenciaMediaMs || 150} ms</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <span>Índice de Reajuste:</span>
                        <strong>{adm.reajusteIndice || "INCC / IPCA"}</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span>Corte de Lance p/ Assembleia:</span>
                        <strong style={{ color: "#a88440" }}>{adm.corteLanceAssembleia || "D-1 até 18:00h"}</strong>
                      </div>
                    </div>

                    <div style={{ margin: "14px 0 8px" }}>
                      <div
                        style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          textTransform: "uppercase",
                          color: "#64748b",
                          marginBottom: "6px",
                        }}
                      >
                        Serviços Digitais Homologados na API
                      </div>
                      <div className="consorcios-recursos-grid">
                        <div className={`consorcios-recurso-item ${recursos.catalogoGrupos ? "ativo" : "inativo"}`}>
                          <CheckCircle2 size={13} color={recursos.catalogoGrupos ? "#a88440" : "#cbd5e1"} />
                          <span>Catálogo de Grupos</span>
                        </div>
                        <div className={`consorcios-recurso-item ${recursos.propostaDigital ? "ativo" : "inativo"}`}>
                          <CheckCircle2 size={13} color={recursos.propostaDigital ? "#a88440" : "#cbd5e1"} />
                          <span>Proposta Digital</span>
                        </div>
                        <div className={`consorcios-recurso-item ${recursos.protocoloLance ? "ativo" : "inativo"}`}>
                          <CheckCircle2 size={13} color={recursos.protocoloLance ? "#a88440" : "#cbd5e1"} />
                          <span>Protocolo de Lances</span>
                        </div>
                        <div
                          className={`consorcios-recurso-item ${recursos.webhookContemplacao ? "ativo" : "inativo"}`}
                        >
                          <CheckCircle2 size={13} color={recursos.webhookContemplacao ? "#a88440" : "#cbd5e1"} />
                          <span>Webhook Contemplação</span>
                        </div>
                        <div className={`consorcios-recurso-item ${recursos.extratoFinanceiro ? "ativo" : "inativo"}`}>
                          <CheckCircle2 size={13} color={recursos.extratoFinanceiro ? "#a88440" : "#cbd5e1"} />
                          <span>Extrato / Saldo</span>
                        </div>
                        <div className={`consorcios-recurso-item ${recursos.faturamentoDigital ? "ativo" : "inativo"}`}>
                          <CheckCircle2 size={13} color={recursos.faturamentoDigital ? "#a88440" : "#cbd5e1"} />
                          <span>Faturamento do Bem</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: "11px", color: "#64748b", wordBreak: "break-all" }}>
                      Endpoint Base:{" "}
                      <code style={{ background: "#f1f5f9", padding: "2px 4px", borderRadius: "4px" }}>
                        {adm.endpointBaseUrl || `https://api.${adm.id}.com.br/v2`}
                      </code>
                    </div>
                  </div>

                  <div className="consorcios-conector-acoes">
                    <button
                      type="button"
                      className="consorcios-btn-secundario"
                      disabled={estaTestando}
                      onClick={() => executarTesteConector(adm.id, "ping")}
                    >
                      {estaTestando ? <RefreshCw size={14} /> : <Wifi size={14} />}
                      Testar Ping
                    </button>
                    <button
                      type="button"
                      className="consorcios-btn-secundario"
                      disabled={estaTestando}
                      onClick={() => executarTesteConector(adm.id, "catalogo")}
                    >
                      <Database size={14} /> Catálogo
                    </button>
                    <button
                      type="button"
                      className="consorcios-btn-principal"
                      style={{ padding: "8px 10px", fontSize: "12px" }}
                      disabled={estaTestando}
                      onClick={() => executarTesteConector(adm.id, "simulacao_proposta")}
                    >
                      <Cpu size={14} /> Simular API
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Simulador Interativo de Webhooks BACEN */}
          <div
            style={{
              background: "#faf6ee",
              border: "1px solid #dfbe7a",
              borderRadius: "14px",
              padding: "22px",
              marginBottom: "24px",
            }}
          >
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
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Terminal size={18} color="#a88440" />
                  <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#1e293b" }}>
                    Simulador Interativo de Recepção de Webhooks BACEN
                  </h4>
                </div>
                <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
                  Simule eventos assíncronos enviados pelos gateways das 26 administradoras para testar a captura
                  automática de cotas contempladas, homologação de lances e atualização de saldos.
                </p>
              </div>
              {webhookSucessoMsg && (
                <span
                  style={{
                    background: "#faf6ee",
                    border: "1px solid #dfbe7a",
                    color: "#a88440",
                    fontSize: "12px",
                    fontWeight: "800",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <CheckCircle2 size={15} /> {webhookSucessoMsg}
                </span>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "14px",
                alignItems: "flex-end",
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#475569",
                    marginBottom: "6px",
                  }}
                >
                  Tipo do Evento Webhook:
                </label>
                <select
                  value={webhookTipoEvento}
                  onChange={(e) =>
                    setWebhookTipoEvento(
                      e.target.value as
                        | "webhook_contemplacao"
                        | "webhook_lance"
                        | "webhook_saldo_devedor"
                        | "webhook_faturamento",
                    )
                  }
                  className="consorcios-campo-select"
                  style={{ background: "#ffffff" }}
                >
                  <option value="webhook_contemplacao">webhook_contemplacao (Cota Contemplada)</option>
                  <option value="webhook_lance">webhook_lance (Homologação de Lance em Assembleia)</option>
                  <option value="webhook_saldo_devedor">webhook_saldo (Atualização de Saldo Devedor)</option>
                  <option value="webhook_faturamento">webhook_faturamento (Liberação de Pagamento)</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#475569",
                    marginBottom: "6px",
                  }}
                >
                  Administradora Emissora:
                </label>
                <select
                  value={webhookAdminId}
                  onChange={(e) => setWebhookAdminId(e.target.value as AdministradoraConsorcio)}
                  className="consorcios-campo-select"
                  style={{ background: "#ffffff" }}
                >
                  {todasAdministradoras.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      {adm.nome} (BACEN: {adm.codigoBacen || "Homologado"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#475569",
                    marginBottom: "6px",
                  }}
                >
                  Grupo e Cota Afetados:
                </label>
                <input
                  type="text"
                  value={webhookCotaRef}
                  onChange={(e) => setWebhookCotaRef(e.target.value)}
                  className="consorcios-campo-input"
                  style={{ background: "#ffffff" }}
                  placeholder="Ex: Grupo 1045 · Cota 210"
                />
              </div>

              <div>
                <button
                  type="button"
                  className="consorcios-btn-principal"
                  style={{ width: "100%", height: "42px", justifyContent: "center" }}
                  onClick={dispararWebhookSimulado}
                >
                  <Sparkles size={16} /> Disparar Webhook Simulado
                </button>
              </div>
            </div>
          </div>

          {/* Histórico & Auditoria de Transmissões API */}
          <div className="consorcios-tabela-container">
            <div
              style={{
                padding: "18px 22px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h4 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: "800", color: "#1e293b" }}>
                  Log de Transmissões & Webhooks da Central BACEN
                </h4>
                <div style={{ fontSize: "13px", color: "#64748b" }}>
                  Auditoria de requisições enviadas e recebidas com assinatura digital e latência de processamento
                </div>
              </div>
              <button
                type="button"
                className="consorcios-btn-secundario"
                style={{ padding: "6px 12px", fontSize: "12px" }}
                onClick={() => setLogsIntegracao(carregarLogsIntegracao())}
              >
                <RefreshCw size={14} /> Atualizar Logs
              </button>
            </div>

            <table className="consorcios-tabela">
              <thead>
                <tr>
                  <th>ID / Horário</th>
                  <th>Administradora</th>
                  <th>Evento / Método</th>
                  <th>Endpoint</th>
                  <th>Status HTTP</th>
                  <th>Latência</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {logsIntegracao.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <strong>{log.id}</strong>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>{log.timestamp}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: "700", color: "#1e293b" }}>{log.administradoraNome}</div>
                    </td>
                    <td>
                      <span
                        className="tag-categoria"
                        style={{
                          marginRight: "6px",
                          background: log.metodo === "POST" ? "#fef3c7" : "#eff6ff",
                          color: log.metodo === "POST" ? "#92400e" : "#1e40af",
                        }}
                      >
                        {log.metodo}
                      </span>
                      <span style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                        {log.tipoEvento.replace(/_/g, " ").toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <code
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          background: "#f1f5f9",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {log.endpoint}
                      </code>
                    </td>
                    <td>
                      <span
                        style={{
                          background: "#faf6ee",
                          color: "#a88440",
                          border: "1px solid #dfbe7a",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: "800",
                        }}
                      >
                        {log.statusHttp} {log.statusHttp === 200 ? "OK" : "CREATED"}
                      </span>
                    </td>
                    <td
                      style={{
                        fontWeight: "700",
                        color: log.latenciaMs === null ? "#64748b" : log.latenciaMs < 150 ? "#a88440" : "#d97706",
                      }}
                    >
                      {log.latenciaMs === null ? "—" : `${log.latenciaMs} ms`}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="consorcios-btn-secundario"
                        style={{ padding: "5px 10px", fontSize: "11px" }}
                        onClick={() => setModalPayloadLog(log)}
                      >
                        <Terminal size={12} /> Ver JSON
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CONTEÚDO DA ABA 6: LEADS & PROPOSTAS */}
      {abaAtiva === "leads" && (
        <section>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "24px",
              marginBottom: "20px",
            }}
          >
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#a88440", margin: "0 0 10px 0" }}>
              Esteira de Leads e Oportunidades de Consórcio
            </h3>
            <p style={{ fontSize: "14px", color: "#64748b", margin: 0 }}>
              Controle de clientes interessados captados pelo site gamapatrimonial.com.br e redes sociais. Converta um
              lead diretamente em cota ativa da carteira.
            </p>
          </div>

          <div className="consorcios-tabela-container">
            <table className="consorcios-tabela">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Segmento</th>
                  <th>Crédito Alvo</th>
                  <th>Lance Pretendido / FGTS</th>
                  <th>Etapa do Funil</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {LEADS_DEMO.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div style={{ fontWeight: "700", color: "#1e293b" }}>{lead.nome}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {lead.telefone} · {lead.cidade}/{lead.uf}
                      </div>
                    </td>
                    <td>
                      <span className="tag-categoria">{lead.categoriaDesejada.toUpperCase().replace(/_/g, " ")}</span>
                    </td>
                    <td style={{ fontWeight: "800", color: "#a88440" }}>
                      {formatarMoeda(lead.valorCreditoAlvo)}
                      <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "normal" }}>
                        {lead.prazoPreferencialMeses} meses
                      </div>
                    </td>
                    <td>
                      {lead.temValorParaLance ? (
                        <span style={{ color: "#a88440", fontWeight: "600" }}>
                          Sim ({lead.valorLanceEstimado ? formatarMoeda(lead.valorLanceEstimado) : "A definir"})
                        </span>
                      ) : (
                        <span style={{ color: "#64748b" }}>Não (Sorteio)</span>
                      )}
                      {lead.desejaUsarFgts && <div style={{ fontSize: "11px", color: "#2563eb" }}>+ Usa FGTS</div>}
                    </td>
                    <td>
                      <span className="badge-status badge-em_andamento">
                        {lead.etapaFunil.replace("_", " ").toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <a
                          href={`https://wa.me/55${lead.telefone.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            background: "#121212",
                            color: "#ffffff",
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "700",
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <MessageCircle size={14} /> WhatsApp
                        </a>

                        <button
                          type="button"
                          className="consorcios-btn-principal"
                          style={{ padding: "6px 12px", fontSize: "12px" }}
                          onClick={() =>
                            abrirNovaCota({
                              clienteNome: lead.nome,
                              clienteTelefone: lead.telefone,
                              clienteEmail: lead.email,
                              cidade: lead.cidade,
                              uf: lead.uf,
                              categoria: lead.categoriaDesejada,
                              valorCredito: lead.valorCreditoAlvo,
                              prazoTotalMeses: lead.prazoPreferencialMeses,
                            })
                          }
                        >
                          Converter em Cota
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* MODAL 1: INCLUSÃO / EDIÇÃO COMPLETA DE COTA */}
      {modalCotaAberto && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal">
            <div className="consorcios-modal-cabecalho">
              <h2>
                <Landmark size={20} />
                {cotaEmEdicao?.id
                  ? `Editar Cota: ${cotaEmEdicao.grupo}/${cotaEmEdicao.cota}`
                  : "Nova Cota de Consórcio na Carteira"}
              </h2>
              <button
                type="button"
                className="consorcios-modal-fechar"
                onClick={() => {
                  setModalCotaAberto(false);
                  setCotaEmEdicao(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarCota}>
              <div className="consorcios-modal-corpo">
                {/* Seção 1: Dados do Cliente */}
                <div>
                  <h4
                    style={{
                      fontSize: "14px",
                      fontWeight: "800",
                      color: "#a88440",
                      margin: "0 0 12px 0",
                      textTransform: "uppercase",
                    }}
                  >
                    1. Dados do Cliente / Cotista
                  </h4>
                  <div className="consorcios-form-grid">
                    <div className="consorcios-campo-grupo">
                      <label>Nome Completo / Razão Social *</label>
                      <input
                        type="text"
                        name="clienteNome"
                        required
                        defaultValue={cotaEmEdicao?.clienteNome || ""}
                        placeholder="Ex: Carlos Eduardo de Oliveira"
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>CPF / CNPJ *</label>
                      <input
                        type="text"
                        name="clienteCpfCnpj"
                        required
                        defaultValue={cotaEmEdicao?.clienteCpfCnpj || ""}
                        placeholder="000.000.000-00 ou 00.000.000/0001-00"
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>WhatsApp / Telefone *</label>
                      <input
                        type="text"
                        name="clienteTelefone"
                        required
                        defaultValue={cotaEmEdicao?.clienteTelefone || ""}
                        placeholder="(65) 99999-9999"
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>E-mail</label>
                      <input
                        type="email"
                        name="clienteEmail"
                        defaultValue={cotaEmEdicao?.clienteEmail || ""}
                        placeholder="cliente@email.com"
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Cidade</label>
                      <input type="text" name="cidade" defaultValue={cotaEmEdicao?.cidade || "Tangará da Serra"} />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>UF</label>
                      <input type="text" name="uf" defaultValue={cotaEmEdicao?.uf || "MT"} maxLength={2} />
                    </div>
                  </div>
                </div>

                {/* Seção 2: Dados Contratuais e Administradora */}
                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "16px" }}>
                  <h4
                    style={{
                      fontSize: "14px",
                      fontWeight: "800",
                      color: "#a88440",
                      margin: "0 0 12px 0",
                      textTransform: "uppercase",
                    }}
                  >
                    2. Contrato & Administradora Homologada
                  </h4>
                  <div className="consorcios-form-grid">
                    <div className="consorcios-campo-grupo">
                      <label>Administradora do Consórcio *</label>
                      <select name="administradora" defaultValue={cotaEmEdicao?.administradora || "caixa_consorcios"}>
                        {Object.values(TABELAS_ADMINISTRADORAS).map((adm) => (
                          <option key={adm.id} value={adm.id}>
                            {adm.nome} (Taxa {adm.taxaAdmMediaPct}%)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Categoria do Bem *</label>
                      <select name="categoria" defaultValue={cotaEmEdicao?.categoria || "imobiliario"}>
                        <option value="imobiliario">Imobiliário (Casa, Terreno, Comercial)</option>
                        <option value="pesados_agro">Pesados & Agrícola MT (Tratores, Graneleiros)</option>
                        <option value="veiculo_leve">Veículo Leve / Pick-up</option>
                        <option value="servicos">Serviços / Reformas</option>
                      </select>
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Número do Grupo *</label>
                      <input
                        type="text"
                        name="grupo"
                        required
                        defaultValue={cotaEmEdicao?.grupo || "1085"}
                        placeholder="Ex: 1085"
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Número da Cota *</label>
                      <input
                        type="text"
                        name="cota"
                        required
                        defaultValue={cotaEmEdicao?.cota || "0342"}
                        placeholder="Ex: 0342"
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Versão / Dígito</label>
                      <input type="text" name="versao" defaultValue={cotaEmEdicao?.versao || "00"} />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Número da Proposta</label>
                      <input
                        type="text"
                        name="numeroProposta"
                        defaultValue={cotaEmEdicao?.numeroProposta || ""}
                        placeholder="Número informado pela administradora"
                      />
                    </div>

                    <div className="consorcios-campo-grupo" style={{ gridColumn: "span 2" }}>
                      <label>Descrição do Bem Alvo</label>
                      <input
                        type="text"
                        name="descricaoBem"
                        defaultValue={cotaEmEdicao?.descricaoBem || "Aquisição de Imóvel Residencial / Comercial"}
                        placeholder="Ex: Casa no Bairro Tarumã / Caminhão Scania R450"
                      />
                    </div>
                  </div>
                </div>

                {/* Seção 3: Valores Financeiros */}
                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "16px" }}>
                  <h4
                    style={{
                      fontSize: "14px",
                      fontWeight: "800",
                      color: "#a88440",
                      margin: "0 0 12px 0",
                      textTransform: "uppercase",
                    }}
                  >
                    3. Parâmetros Financeiros & Prazos
                  </h4>
                  <div className="consorcios-form-grid">
                    <div className="consorcios-campo-grupo">
                      <label>Valor da Carta de Crédito (R$) *</label>
                      <input
                        type="number"
                        name="valorCredito"
                        required
                        step="1000"
                        defaultValue={cotaEmEdicao?.valorCredito || 500_000}
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Prazo Total do Grupo (Meses) *</label>
                      <input
                        type="number"
                        name="prazoTotalMeses"
                        required
                        defaultValue={cotaEmEdicao?.prazoTotalMeses || 180}
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Parcelas Já Pagas</label>
                      <input type="number" name="parcelasPagas" defaultValue={cotaEmEdicao?.parcelasPagas || 0} />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Modalidade da Parcela</label>
                      <select name="modalidadeParcela" defaultValue={cotaEmEdicao?.modalidadeParcela || "integral"}>
                        <option value="integral">Parcela Integral (100%)</option>
                        <option value="reduzida_70">Parcela Reduzida (70% até contemplação)</option>
                        <option value="reduzida_50">Parcela Reduzida (50% até contemplação)</option>
                      </select>
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Taxa de Administração Total (%)</label>
                      <input
                        type="number"
                        name="taxaAdmTotalPct"
                        step="0.1"
                        defaultValue={cotaEmEdicao?.taxaAdmTotalPct || 16.0}
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Fundo de Reserva (%)</label>
                      <input
                        type="number"
                        name="fundoReservaPct"
                        step="0.1"
                        defaultValue={cotaEmEdicao?.fundoReservaPct || 2.0}
                      />
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Status da Cota</label>
                      <select name="status" defaultValue={cotaEmEdicao?.status || "em_andamento"}>
                        <option value="em_andamento">Em Andamento (Concorrendo)</option>
                        <option value="contemplada_lance">Contemplada por Lance</option>
                        <option value="contemplada_sorteio">Contemplada por Sorteio</option>
                        <option value="aguardando_faturamento">Aguardando Faturamento</option>
                        <option value="faturada">Crédito Faturado</option>
                        <option value="quitada">Quitada</option>
                        <option value="cancelada">Cancelada / Inativa</option>
                      </select>
                    </div>

                    <div className="consorcios-campo-grupo">
                      <label>Dia do Vencimento da Parcela</label>
                      <input
                        type="number"
                        name="diaVencimento"
                        min={1}
                        max={31}
                        defaultValue={cotaEmEdicao?.diaVencimento || 15}
                      />
                    </div>
                  </div>
                </div>

                {/* Seção 4: Observações e Gestão */}
                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "16px" }}>
                  <div className="consorcios-campo-grupo">
                    <label>Observações Internas / Histórico</label>
                    <textarea
                      name="observacoes"
                      rows={3}
                      defaultValue={cotaEmEdicao?.observacoes || ""}
                      placeholder="Informações sobre FGTS, objetivo do cliente, datas importantes..."
                    />
                  </div>
                </div>
              </div>

              <div className="consorcios-modal-rodape">
                <button
                  type="button"
                  className="consorcios-btn-secundario"
                  onClick={() => {
                    setModalCotaAberto(false);
                    setCotaEmEdicao(null);
                  }}
                >
                  Cancelar
                </button>
                <button type="submit" className="consorcios-btn-principal">
                  <CheckCircle2 size={16} />
                  Salvar na Carteira
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REGISTRAR CONTEMPLAÇÃO */}
      {modalContemplarAberto && cotaParaContemplar && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal" style={{ maxWidth: "520px" }}>
            <div className="consorcios-modal-cabecalho">
              <h2>
                <Award size={20} color="#8a6d2b" />
                Registrar Contemplação de Cota
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalContemplarAberto(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <div
                style={{ background: "#faf6ee", border: "1px solid #dfbe7a", borderRadius: "10px", padding: "14px" }}
              >
                <div style={{ fontWeight: "800", color: "#8a6d2b" }}>
                  Grupo {cotaParaContemplar.grupo} · Cota {cotaParaContemplar.cota}
                </div>
                <div style={{ fontSize: "13px", color: "#1e293b" }}>Cliente: {cotaParaContemplar.clienteNome}</div>
                <div style={{ fontSize: "14px", fontWeight: "800", color: "#a88440", marginTop: "4px" }}>
                  Crédito: {formatarMoeda(cotaParaContemplar.valorCredito)}
                </div>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Forma de Contemplação:</label>
                <select
                  value={formContemplacao.tipo}
                  onChange={(e) =>
                    setFormContemplacao({ ...formContemplacao, tipo: e.target.value as "lance" | "sorteio" })
                  }
                >
                  <option value="lance">Contemplado por Lance Vencedor</option>
                  <option value="sorteio">Contemplado por Sorteio Federal</option>
                </select>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Data Oficial da Contemplação:</label>
                <input
                  type="date"
                  value={formContemplacao.dataContemplacao}
                  onChange={(e) => setFormContemplacao({ ...formContemplacao, dataContemplacao: e.target.value })}
                />
              </div>

              {formContemplacao.tipo === "lance" && (
                <div className="consorcios-campo-grupo">
                  <label>Valor do Lance Vencedor (R$):</label>
                  <input
                    type="number"
                    step="1000"
                    value={formContemplacao.valorLanceVencedor}
                    onChange={(e) =>
                      setFormContemplacao({
                        ...formContemplacao,
                        valorLanceVencedor: Number(e.target.value),
                      })
                    }
                  />
                </div>
              )}

              <div className="consorcios-campo-grupo">
                <label>Observações do Faturamento:</label>
                <textarea
                  rows={2}
                  value={formContemplacao.observacoes}
                  onChange={(e) => setFormContemplacao({ ...formContemplacao, observacoes: e.target.value })}
                  placeholder="Ex: Imóvel no Centro de Tangará já selecionado para compra..."
                />
              </div>
            </div>

            <div className="consorcios-modal-rodape">
              <button
                type="button"
                className="consorcios-btn-secundario"
                onClick={() => setModalContemplarAberto(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="consorcios-btn-principal"
                style={{ background: "#8a6d2b" }}
                onClick={confirmarContemplacao}
              >
                <Award size={16} /> Confirmar Contemplação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: OFERTAR LANCE PARA ASSEMBLEIA */}
      {modalLanceAberto && cotaParaLance && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal" style={{ maxWidth: "520px" }}>
            <div className="consorcios-modal-cabecalho">
              <h2>
                <Gavel size={20} color="#a88440" />
                Ofertar Lance para Assembleia
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalLanceAberto(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <div
                style={{ background: "#faf6ee", border: "1px solid #dfbe7a", borderRadius: "10px", padding: "14px" }}
              >
                <div style={{ fontWeight: "800", color: "#8a6d2b" }}>
                  Grupo {cotaParaLance.grupo} · Cota {cotaParaLance.cota} ({cotaParaLance.administradoraNome})
                </div>
                <div style={{ fontSize: "13px", color: "#1e293b" }}>Cliente: {cotaParaLance.clienteNome}</div>
                <div style={{ fontSize: "14px", fontWeight: "800", color: "#a88440", marginTop: "4px" }}>
                  Crédito: {formatarMoeda(cotaParaLance.valorCredito)}
                </div>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Modalidade do Lance:</label>
                <select
                  value={formLance.tipo}
                  onChange={(e) =>
                    setFormLance({ ...formLance, tipo: e.target.value as "livre" | "embutido" | "fgts" })
                  }
                >
                  <option value="embutido">Lance Embutido (Usa até 30% da própria carta)</option>
                  <option value="livre">Lance Livre (Recursos Próprios do Cliente)</option>
                  <option value="fgts">Lance com FGTS (Crédito Imobiliário)</option>
                </select>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Valor Ofertado (R$):</label>
                <input
                  type="number"
                  step="1000"
                  value={formLance.valor}
                  onChange={(e) => setFormLance({ ...formLance, valor: Number(e.target.value) })}
                />
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Equivale a: <strong>{((formLance.valor / cotaParaLance.valorCredito) * 100).toFixed(2)}%</strong> do
                  crédito
                </span>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Data da Assembleia:</label>
                <input
                  type="date"
                  value={formLance.dataAssembleia}
                  onChange={(e) => setFormLance({ ...formLance, dataAssembleia: e.target.value })}
                />
              </div>

              <div className="consorcios-campo-grupo">
                <label>Observações:</label>
                <textarea
                  rows={2}
                  value={formLance.observacoes}
                  onChange={(e) => setFormLance({ ...formLance, observacoes: e.target.value })}
                  placeholder="Informações sobre liberação de recursos..."
                />
              </div>
            </div>

            <div className="consorcios-modal-rodape">
              <button type="button" className="consorcios-btn-secundario" onClick={() => setModalLanceAberto(false)}>
                Cancelar
              </button>
              <button type="button" className="consorcios-btn-principal" onClick={confirmarOfertaLance}>
                <Gavel size={16} /> Confirmar Lance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: DETALHES 360 DA COTA */}
      {modalDetalhesAberto && cotaDetalhes && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal" style={{ maxWidth: "680px" }}>
            <div className="consorcios-modal-cabecalho">
              <h2>
                <Eye size={20} />
                Ficha Cadastral 360 da Cota
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalDetalhesAberto(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <h4 style={{ fontSize: "13px", color: "#64748b", margin: "0 0 4px" }}>COTISTA</h4>
                  <div style={{ fontWeight: "800", fontSize: "16px", color: "#1e293b" }}>
                    {cotaDetalhes.clienteNome}
                  </div>
                  <div style={{ fontSize: "13px", color: "#475569" }}>CPF/CNPJ: {cotaDetalhes.clienteCpfCnpj}</div>
                  <div style={{ fontSize: "13px", color: "#475569" }}>Telefone: {cotaDetalhes.clienteTelefone}</div>
                  <div style={{ fontSize: "13px", color: "#475569" }}>
                    Cidade: {cotaDetalhes.cidade}/{cotaDetalhes.uf}
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: "13px", color: "#64748b", margin: "0 0 4px" }}>DADOS DA COTA</h4>
                  <div style={{ fontWeight: "800", fontSize: "16px", color: "#a88440" }}>
                    Grupo {cotaDetalhes.grupo} · Cota {cotaDetalhes.cota}-{cotaDetalhes.versao}
                  </div>
                  <div style={{ fontSize: "13px", color: "#475569" }}>
                    Administradora: {cotaDetalhes.administradoraNome}
                  </div>
                  <div style={{ fontSize: "13px", color: "#475569" }}>Proposta: {cotaDetalhes.numeroProposta}</div>
                  <div style={{ fontSize: "13px", color: "#475569" }}>Vencimento: Dia {cotaDetalhes.diaVencimento}</div>
                </div>
              </div>

              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
              >
                <h4 style={{ fontSize: "13px", color: "#64748b", margin: "0 0 10px" }}>BALANÇO FINANCEIRO</h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" }}>
                  <div>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>Crédito Total:</span>
                    <div style={{ fontWeight: "800", color: "#a88440", fontSize: "16px" }}>
                      {formatarMoeda(cotaDetalhes.valorCredito)}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>Parcela Atual:</span>
                    <div style={{ fontWeight: "800", color: "#1e293b", fontSize: "16px" }}>
                      {formatarMoeda(cotaDetalhes.valorParcelaAtual)}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>Saldo Devedor:</span>
                    <div style={{ fontWeight: "800", color: "#b91c1c", fontSize: "16px" }}>
                      {formatarMoeda(cotaDetalhes.saldoDevedor)}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: "13px", color: "#64748b", margin: "0 0 6px" }}>HISTÓRICO / OBSERVAÇÕES</h4>
                <p
                  style={{
                    background: "#ffffff",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    color: "#334155",
                    margin: 0,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {cotaDetalhes.observacoes || "Nenhuma observação registrada."}
                </p>
              </div>
            </div>

            <div className="consorcios-modal-rodape">
              <button type="button" className="consorcios-btn-secundario" onClick={() => setModalDetalhesAberto(false)}>
                Fechar
              </button>
              <button
                type="button"
                className="consorcios-btn-secundario"
                onClick={() => {
                  const c = cotaDetalhes;
                  setModalDetalhesAberto(false);
                  abrirEdicaoCota(c);
                }}
              >
                <Edit size={16} /> Editar Cota
              </button>
              {cotaDetalhes.clienteTelefone && (
                <a
                  href={`https://wa.me/55${cotaDetalhes.clienteTelefone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="consorcios-btn-principal"
                  style={{ textDecoration: "none" }}
                >
                  <MessageCircle size={16} /> Abrir WhatsApp do Cliente
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: PROPOSTA COMERCIAL WHATSAPP */}
      {modalPropostaAberto && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal" style={{ maxWidth: "600px" }}>
            <div className="consorcios-modal-cabecalho">
              <h2>
                <MessageCircle size={20} color="#121212" />
                Proposta Comercial de Consórcio
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalPropostaAberto(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                Esta mensagem já está formatada com todas as normas da Gama Patrimonial, demonstrativo de parcelas,
                lance embutido e economia real frente ao financiamento bancário.
              </p>

              <textarea
                rows={12}
                readOnly
                value={propostaTexto}
                style={{
                  width: "100%",
                  padding: "14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontFamily: "monospace",
                  background: "#f8fafc",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div className="consorcios-modal-rodape">
              <button type="button" className="consorcios-btn-secundario" onClick={() => setModalPropostaAberto(false)}>
                Fechar
              </button>

              <button type="button" className="consorcios-btn-secundario" onClick={copiarTextoProposta}>
                <CheckCircle2 size={16} color={copiado ? "#a88440" : "#64748b"} />
                {copiado ? "Copiado!" : "Copiar Texto"}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(propostaTexto)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="consorcios-btn-principal"
                style={{ background: "#121212", textDecoration: "none" }}
              >
                <MessageCircle size={16} /> Enviar via WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: RESULTADO DO TESTE DE CONEXÃO COM A API */}
      {modalTesteAberto && testeResultado && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal" style={{ maxWidth: "620px" }}>
            <div className="consorcios-modal-cabecalho">
              <h2>
                <Wifi size={20} color="#a88440" />
                Telemetria de Conexão com API BACEN
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalTesteAberto(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <div
                style={{
                  background: "#faf6ee",
                  border: "1px solid #dfbe7a",
                  borderRadius: "10px",
                  padding: "16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontWeight: "800", color: "#1e293b", fontSize: "15px" }}>
                    {testeResultado.administradoraNome}
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                    Timestamp: {testeResultado.timestamp}
                  </div>
                </div>

                <span
                  style={{
                    background: "#a88440",
                    color: "#ffffff",
                    padding: "4px 10px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: "800",
                  }}
                >
                  {testeResultado.statusHttp ? `HTTP ${testeResultado.statusHttp}` : "Não configurada"}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "13px" }}>
                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ color: "#64748b", fontSize: "11px", textTransform: "uppercase", fontWeight: "700" }}>
                    Latência P95
                  </span>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "#2563eb", marginTop: "2px" }}>
                    {testeResultado.latenciaMs === null ? "sem chamada" : `${testeResultado.latenciaMs} ms`}
                  </div>
                </div>

                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ color: "#64748b", fontSize: "11px", textTransform: "uppercase", fontWeight: "700" }}>
                    Status da Conexão
                  </span>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "#a88440", marginTop: "2px" }}>
                    OPERACIONAL
                  </div>
                </div>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Endpoint Testado:</label>
                <code
                  style={{
                    background: "#f1f5f9",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: "#334155",
                    wordBreak: "break-all",
                  }}
                >
                  {testeResultado.endpointTestado}
                </code>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Resposta Estruturada da API (Payload JSON):</label>
                <pre className="consorcios-json-viewer">
                  {JSON.stringify(testeResultado.detalhesJson || {}, null, 2)}
                </pre>
              </div>
            </div>

            <div className="consorcios-modal-rodape">
              <button type="button" className="consorcios-btn-principal" onClick={() => setModalTesteAberto(false)}>
                Concluir & Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: VISUALIZADOR DE PAYLOAD JSON DO LOG */}
      {modalPayloadLog && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal" style={{ maxWidth: "600px" }}>
            <div className="consorcios-modal-cabecalho">
              <h2>
                <Terminal size={20} color="#a88440" />
                Auditoria de Transmissão API #{modalPayloadLog.id}
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalPayloadLog(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong>{modalPayloadLog.administradoraNome}</strong>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>{modalPayloadLog.timestamp}</div>
                </div>
                <span className="tag-categoria" style={{ background: "#faf6ee", color: "#a88440", fontWeight: "800" }}>
                  {modalPayloadLog.metodo} · HTTP {modalPayloadLog.statusHttp}
                </span>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Endpoint / Rota:</label>
                <code style={{ background: "#f1f5f9", padding: "6px 10px", borderRadius: "6px", fontSize: "12px" }}>
                  {modalPayloadLog.endpoint}
                </code>
              </div>

              <div className="consorcios-campo-grupo">
                <label>Payload Completo:</label>
                <pre className="consorcios-json-viewer">
                  {(() => {
                    try {
                      return JSON.stringify(JSON.parse(modalPayloadLog.detalhePayload), null, 2);
                    } catch {
                      return modalPayloadLog.detalhePayload;
                    }
                  })()}
                </pre>
              </div>
            </div>

            <div className="consorcios-modal-rodape">
              <button type="button" className="consorcios-btn-secundario" onClick={() => setModalPayloadLog(null)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 8: TERMO OFICIAL DE HOMOLOGAÇÃO DE LANCE (ANEXO B ABNT) */}
      {modalTermoAberto && cotaTermo && (
        <div className="consorcios-modal-overlay">
          <div className="consorcios-modal" style={{ maxWidth: "750px" }}>
            <div className="consorcios-modal-cabecalho">
              <h2>
                <FileText size={20} color="#a88440" />
                Termo Oficial de Homologação de Lance (Anexo B)
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalTermoAberto(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="consorcios-modal-corpo">
              <div
                style={{
                  background: "#ffffff",
                  border: "2px solid #e5dec9",
                  borderRadius: "10px",
                  padding: "24px",
                  fontFamily: "Georgia, 'Times New Roman', serif",
                  color: "#1e293b",
                  lineHeight: 1.6,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                }}
              >
                <div
                  style={{
                    textAlign: "center",
                    borderBottom: "2px solid #a88440",
                    paddingBottom: "12px",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ fontSize: "16px", fontWeight: "800", color: "#121212", letterSpacing: "1px" }}>
                    GAMA PATRIMONIAL · UNIDADE DE CONSÓRCIOS ESTRUTURADOS
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#a88440", marginTop: "4px" }}>
                    TERMO OFICIAL DE AUTORIZAÇÃO E OFERTA DE LANCE (ANEXO B)
                  </div>
                  <div style={{ fontSize: "10px", color: "#64748b" }}>
                    Conforme Lei Federal nº 11.795/2008 · Resoluções e Circulares BACEN nº 3.432 e 3.433 · Padrão Kytto
                    ABNT
                  </div>
                </div>

                <div
                  style={{
                    fontSize: "11px",
                    color: "#64748b",
                    marginBottom: "12px",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <span>
                    PROTOCOLO REGULATÓRIO:{" "}
                    <strong>
                      KYTTO-GP-{cotaTermo.id}-{new Date().getFullYear()}
                    </strong>
                  </span>
                  <span>
                    DATA DE EMISSÃO: <strong>{new Date().toLocaleDateString("pt-BR")}</strong>
                  </span>
                </div>

                <div
                  style={{
                    background: "#faf6ee",
                    border: "1px solid #dfbe7a",
                    padding: "12px 14px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    marginBottom: "16px",
                  }}
                >
                  <div>
                    <strong>COTISTA / PROPONENTE:</strong> {cotaTermo.clienteNome}
                  </div>
                  <div>
                    <strong>CPF / CNPJ:</strong>{" "}
                    {cotaTermo.clienteCpfCnpj || "Cadastrado e Validado na Mesa de Operações"}
                  </div>
                  <div>
                    <strong>ADMINISTRADORA:</strong> {cotaTermo.administradoraNome}
                  </div>
                  <div style={{ display: "flex", gap: "20px", marginTop: "4px" }}>
                    <span>
                      <strong>GRUPO:</strong> {cotaTermo.grupo}
                    </span>
                    <span>
                      <strong>COTA:</strong> {cotaTermo.cota}
                    </span>
                    <span>
                      <strong>VERSÃO:</strong> 01
                    </span>
                    <span>
                      <strong>DATA DA ASSEMBLEIA:</strong> {cotaTermo.proximaAssembleia}
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: "12px", marginBottom: "14px", textAlign: "justify" }}>
                  Por meio do presente instrumento particular, o cotista acima qualificado confere poderes expressos à{" "}
                  <strong>GAMA PATRIMONIAL</strong> para formalizar junto à administradora autorizada a oferta de lance
                  para a assembleia ordinária supracitada, sob as seguintes condições irrevogáveis:
                </div>

                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", marginBottom: "16px" }}>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "6px 0", color: "#64748b" }}>Valor Nominal da Carta de Crédito:</td>
                      <td style={{ padding: "6px 0", fontWeight: "800", textAlign: "right" }}>
                        {formatarMoeda(cotaTermo.valorCredito)}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "6px 0", color: "#64748b" }}>Modalidade de Lance Ofertado:</td>
                      <td style={{ padding: "6px 0", fontWeight: "800", textAlign: "right" }}>
                        LANCE {cotaTermo.lanceOfertado?.tipo?.toUpperCase() || "EMBUTIDO"}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "6px 0", color: "#64748b" }}>
                        Valor do Lance Ofertado ({cotaTermo.lanceOfertado?.percentual || 0}%):
                      </td>
                      <td style={{ padding: "6px 0", fontWeight: "800", color: "#a88440", textAlign: "right" }}>
                        {formatarMoeda(cotaTermo.lanceOfertado?.valor || 0)}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: "2px solid #a88440" }}>
                      <td style={{ padding: "6px 0", fontWeight: "800", color: "#121212" }}>
                        Crédito Líquido Disponível após Homologação:
                      </td>
                      <td
                        style={{
                          padding: "6px 0",
                          fontWeight: "800",
                          color: "#a88440",
                          fontSize: "14px",
                          textAlign: "right",
                        }}
                      >
                        {formatarMoeda(
                          cotaTermo.valorCredito -
                            (cotaTermo.lanceOfertado?.tipo === "embutido" ? cotaTermo.lanceOfertado?.valor || 0 : 0),
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ fontSize: "11px", color: "#475569", lineHeight: 1.5, marginBottom: "20px" }}>
                  <strong>Cláusula Primeira:</strong> Em caso de contemplação nesta assembleia através de lance
                  embutido, autoriza-se a dedução direta do valor do lance no pagamento do crédito líquido
                  disponibilizado.
                  <br />
                  <strong>Cláusula Segunda:</strong> Caso a oferta de lance não venha a ser contemplada na assembleia,
                  fica pactuado que nenhuma taxa extraordinária ou débito recairá sobre as parcelas mensais ordinárias
                  do cotista.
                  <br />
                  <strong>Cláusula Terceira:</strong> Documento gerado com certificação de integridade eletrônica Gama
                  Compliance Kytto em conformidade com as diretrizes do Banco Central do Brasil.
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "30px",
                    marginTop: "24px",
                    paddingTop: "20px",
                    borderTop: "1px dashed #cbd5e1",
                    textAlign: "center",
                  }}
                >
                  <div>
                    <div style={{ borderBottom: "1px solid #1e293b", width: "80%", margin: "0 auto 6px auto" }} />
                    <div style={{ fontSize: "11px", fontWeight: "700" }}>{cotaTermo.clienteNome}</div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>Cotista Titular / Representante Legal</div>
                  </div>
                  <div>
                    <div style={{ borderBottom: "1px solid #1e293b", width: "80%", margin: "0 auto 6px auto" }} />
                    <div style={{ fontSize: "11px", fontWeight: "700" }}>GAMA PATRIMONIAL ASSESSORIA</div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>Mesa de Consórcios Estruturados</div>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="consorcios-modal-rodape"
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                {termoCopiado && (
                  <span
                    style={{
                      fontSize: "12px",
                      color: "#a88440",
                      fontWeight: "700",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <CheckCircle2 size={14} /> Termo copiado com sucesso!
                  </span>
                )}
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="consorcios-btn-secundario"
                  onClick={() => {
                    const texto = `TERMO DE HOMOLOGAÇÃO DE OFERTA DE LANCE (ANEXO B)\nGAMA PATRIMONIAL\nCotista: ${cotaTermo.clienteNome}\nCPF/CNPJ: ${cotaTermo.clienteCpfCnpj || "Cadastrado"}\nAdministradora: ${cotaTermo.administradoraNome}\nGrupo: ${cotaTermo.grupo} · Cota: ${cotaTermo.cota}\nValor da Carta: ${formatarMoeda(cotaTermo.valorCredito)}\nLance Ofertado: ${formatarMoeda(cotaTermo.lanceOfertado?.valor || 0)} (${cotaTermo.lanceOfertado?.percentual}%)\nCrédito Líquido: ${formatarMoeda(cotaTermo.valorCredito - (cotaTermo.lanceOfertado?.tipo === "embutido" ? cotaTermo.lanceOfertado?.valor || 0 : 0))}\nAssembleia: ${cotaTermo.proximaAssembleia}\nProtocolo: KYTTO-GP-${cotaTermo.id}-${new Date().getFullYear()}`;
                    navigator.clipboard.writeText(texto);
                    setTermoCopiado(true);
                    setTimeout(() => setTermoCopiado(false), 3000);
                  }}
                >
                  <Download size={14} /> Copiar Texto
                </button>
                <button type="button" className="consorcios-btn-principal" onClick={() => window.print()}>
                  <FileText size={14} /> Imprimir / PDF
                </button>
                <button type="button" className="consorcios-btn-secundario" onClick={() => setModalTermoAberto(false)}>
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PainelConsorciosSite;
