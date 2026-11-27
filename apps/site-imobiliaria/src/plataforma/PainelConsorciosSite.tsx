import {
  Award,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  Edit,
  ExternalLink,
  Eye,
  Gavel,
  Landmark,
  MessageCircle,
  PlusCircle,
  Search,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  adicionarCotaCarteira,
  atualizarCotaCarteira,
  calcularKpisCarteira,
  carregarCarteiraConsorcios,
  excluirCotaCarteira,
  exportarCarteiraCsv,
  filtrarCarteira,
  formatarMoeda,
  gerarTextoPropostaWhatsApp,
  simularMultiplasAdministradoras,
  TABELAS_ADMINISTRADORAS,
} from "../lib/consorcios/motor-consorcios";
import { useSite } from "../lib/marca";
import type {
  AdministradoraConsorcio,
  CategoriaConsorcio,
  CotaConsorcio,
  LeadConsorcio,
  RegraAdministradora,
  SimulacaoResultado,
  StatusCota,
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
    atendenteResponsavel: "Casito IA / Consultor Gama",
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
            numeroProposta: `PRP-${Math.floor(10000 + Math.random() * 90000)}`,
            grupo: `10${Math.floor(10 + Math.random() * 90)}`,
            cota: `0${Math.floor(100 + Math.random() * 900)}`,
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
            background: "#064e3b",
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
            <Landmark size={28} color="#0e6b57" />
            {ehGama ? "Gama Patrimonial · Unidade de Negócios Consórcios" : `${site.marca.nome} · Gestão de Consórcios`}
          </h1>
          <p className="consorcios-subtitulo">
            Gestão integrada da carteira de consórcios, simulação multi-marcas em tempo real com 12 administradoras
            homologadas, controle de lances, assembleias e geração de propostas comerciais.
          </p>
        </div>

        <div className="consorcios-topo-acoes">
          <button type="button" className="consorcios-btn-principal" onClick={() => abrirNovaCota()}>
            <PlusCircle size={18} />
            Nova Cota na Carteira
          </button>
          <button type="button" className="consorcios-btn-secundario" onClick={() => mudarAba("simulador")}>
            <Calculator size={18} />
            Simulador Multi-Marcas
          </button>
          <button type="button" className="consorcios-btn-secundario" onClick={handleExportarCsv}>
            <Download size={18} />
            Exportar CSV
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
            <div className="consorcios-kpi-icone" style={{ background: "#e6f4f1", color: "#0e6b57" }}>
              <Landmark size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor">{formatarMoeda(kpis.volumeTotalSobGestao)}</div>
          <div className="consorcios-kpi-detalhe">Total em {cotas.length} cotas cadastradas</div>
        </div>

        <div className="consorcios-kpi-card">
          <div className="consorcios-kpi-cabecalho">
            <span className="consorcios-kpi-rotulo">Volume Contemplado</span>
            <div className="consorcios-kpi-icone" style={{ background: "#ecfdf5", color: "#059669" }}>
              <Award size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor" style={{ color: "#059669" }}>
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
            <div className="consorcios-kpi-icone" style={{ background: "#f5f3ff", color: "#7c3aed" }}>
              <Gavel size={18} />
            </div>
          </div>
          <div className="consorcios-kpi-valor" style={{ color: "#7c3aed" }}>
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
          <span className="consorcios-contador-pilula">12 administradoras</span>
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
          Administradoras Homologadas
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
                          <div style={{ fontWeight: "800", color: "#0e6b57", fontSize: "15px" }}>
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
                                color: "#16a34a",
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
                          <div style={{ fontWeight: "800", color: "#0e6b57", fontSize: "15px" }}>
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
                            <strong style={{ color: "#0e6b57" }}>{pctPaga}%</strong>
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
                            <div style={{ fontSize: "11px", color: "#7c3aed", marginTop: "4px", fontWeight: "700" }}>
                              Lance Ofertado: {formatarMoeda(cota.lanceOfertado.valor)} ({cota.lanceOfertado.percentual}
                              %)
                            </div>
                          )}
                          {cota.dataContemplacao && (
                            <div style={{ fontSize: "11px", color: "#059669", marginTop: "2px" }}>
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
                                    background: "#ecfdf5",
                                    border: "1px solid #a7f3d0",
                                    padding: "6px 8px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    color: "#065f46",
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
                                    background: "#f5f3ff",
                                    border: "1px solid #ddd6fe",
                                    padding: "6px 8px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    color: "#6d28d9",
                                  }}
                                >
                                  <Gavel size={15} />
                                </button>
                              </>
                            )}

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
                              title="Editar Cota"
                              onClick={() => abrirEdicaoCota(cota)}
                              style={{
                                background: "#f0fdf4",
                                border: "1px solid #bbf7d0",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                color: "#166534",
                              }}
                            >
                              <Edit size={15} />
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
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0e6b57", margin: "0 0 16px 0" }}>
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
              <span style={{ fontSize: "13px", color: "#0e6b57", fontWeight: "700" }}>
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
                          background: "#e6f4f1",
                          color: "#0e6b57",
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
                          <span style={{ color: "#059669", fontWeight: "700" }}>Parcela Reduzida:</span>
                          <strong style={{ color: "#059669" }}>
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
                        <strong style={{ fontSize: "14px", color: "#16a34a" }}>
                          {formatarMoeda(resultado.comparativoFinanciamento.economiaConsorcioValor)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="consorcios-card-marca-acoes">
                    <button
                      type="button"
                      style={{ background: "#0e6b57", color: "#ffffff", border: "none" }}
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
                      style={{ background: "#25d366", color: "#ffffff", border: "none" }}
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
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0e6b57", margin: "0 0 12px 0" }}>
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
                <div style={{ fontSize: "12px", color: "#0e6b57", marginTop: "8px", fontWeight: "700" }}>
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
                <div style={{ fontSize: "12px", color: "#0e6b57", marginTop: "8px", fontWeight: "700" }}>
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
                <div style={{ fontSize: "12px", color: "#0e6b57", marginTop: "8px", fontWeight: "700" }}>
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
                <div style={{ fontSize: "12px", color: "#0e6b57", marginTop: "8px", fontWeight: "700" }}>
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
                      <td style={{ fontWeight: "700", color: "#0e6b57" }}>{formatarMoeda(c.valorCredito)}</td>
                      <td>
                        <strong style={{ color: "#7c3aed" }}>
                          {formatarMoeda(c.lanceOfertado?.valor || 0)} ({c.lanceOfertado?.percentual}%)
                        </strong>
                      </td>
                      <td>
                        <span className="tag-categoria">{c.lanceOfertado?.tipo?.toUpperCase()}</span>
                      </td>
                      <td>{c.proximaAssembleia}</td>
                      <td>
                        <button
                          type="button"
                          className="consorcios-btn-principal"
                          style={{ padding: "6px 12px", fontSize: "12px" }}
                          onClick={() => abrirContemplacao(c)}
                        >
                          <Award size={14} /> Registrar Contemplação
                        </button>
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
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0e6b57", margin: "0 0 12px 0" }}>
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
                    <td style={{ fontWeight: "800", color: "#0e6b57", fontSize: "15px" }}>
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
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0e6b57", margin: "0 0 10px 0" }}>
              Tabelas Técnicas das 12 Administradoras Homologadas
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
                      background: "#e6f4f1",
                      color: "#0e6b57",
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
                      <strong style={{ color: "#0e6b57" }}>Permite até {adm.maxLanceEmbutidoPct}%</strong>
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
            <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0e6b57", margin: "0 0 10px 0" }}>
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
                    <td style={{ fontWeight: "800", color: "#0e6b57" }}>
                      {formatarMoeda(lead.valorCreditoAlvo)}
                      <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "normal" }}>
                        {lead.prazoPreferencialMeses} meses
                      </div>
                    </td>
                    <td>
                      {lead.temValorParaLance ? (
                        <span style={{ color: "#0e6b57", fontWeight: "600" }}>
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
                            background: "#25d366",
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
                      color: "#0e6b57",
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
                      color: "#0e6b57",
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
                        defaultValue={
                          cotaEmEdicao?.numeroProposta || `PRP-${Math.floor(10000 + Math.random() * 90000)}`
                        }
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
                      color: "#0e6b57",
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
                <Award size={20} color="#059669" />
                Registrar Contemplação de Cota
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalContemplarAberto(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <div
                style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "10px", padding: "14px" }}
              >
                <div style={{ fontWeight: "800", color: "#065f46" }}>
                  Grupo {cotaParaContemplar.grupo} · Cota {cotaParaContemplar.cota}
                </div>
                <div style={{ fontSize: "13px", color: "#065f46" }}>Cliente: {cotaParaContemplar.clienteNome}</div>
                <div style={{ fontSize: "14px", fontWeight: "800", color: "#065f46", marginTop: "4px" }}>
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
                style={{ background: "#059669" }}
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
                <Gavel size={20} color="#7c3aed" />
                Ofertar Lance para Assembleia
              </h2>
              <button type="button" className="consorcios-modal-fechar" onClick={() => setModalLanceAberto(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-corpo">
              <div
                style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: "10px", padding: "14px" }}
              >
                <div style={{ fontWeight: "800", color: "#5b21b6" }}>
                  Grupo {cotaParaLance.grupo} · Cota {cotaParaLance.cota} ({cotaParaLance.administradoraNome})
                </div>
                <div style={{ fontSize: "13px", color: "#5b21b6" }}>Cliente: {cotaParaLance.clienteNome}</div>
                <div style={{ fontSize: "14px", fontWeight: "800", color: "#5b21b6", marginTop: "4px" }}>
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
              <button
                type="button"
                className="consorcios-btn-principal"
                style={{ background: "#7c3aed" }}
                onClick={confirmarOfertaLance}
              >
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
                  <div style={{ fontWeight: "800", fontSize: "16px", color: "#0e6b57" }}>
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
                    <div style={{ fontWeight: "800", color: "#0e6b57", fontSize: "16px" }}>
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
                <MessageCircle size={20} color="#25d366" />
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
                <CheckCircle2 size={16} color={copiado ? "#16a34a" : "#64748b"} />
                {copiado ? "Copiado!" : "Copiar Texto"}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(propostaTexto)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="consorcios-btn-principal"
                style={{ background: "#25d366", textDecoration: "none" }}
              >
                <MessageCircle size={16} /> Enviar via WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PainelConsorciosSite;
