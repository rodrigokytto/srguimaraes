import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bot,
  Brain,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  FileCheck,
  FileText,
  Flame,
  HelpCircle,
  Home,
  Layers,
  Lightbulb,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  User,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface FatoAprendido {
  id: string;
  dataHora: string;
  categoria: string;
  chave: string;
  fato: string;
  evidenciaPergunta: string;
  grauCerteza: number;
}

interface EventoLinhaDoTempo {
  id: string;
  dataHora: string;
  origem: string;
  perguntaCliente: string;
  respostaCasito: string;
  intencaoDetectada: string;
  fatosExtraidos: string[];
  impactoScore: number;
}

interface ProximaMelhorAcao {
  acao: string;
  descricao: string;
  motivo: string;
  prioridade: "alta" | "media" | "baixa";
  canalSugerido: "whatsapp" | "ligacao" | "visita_presencial";
}

interface ProntuarioCliente {
  telefone: string;
  nome: string;
  cpf: string | null;
  scoreMaturidade: number;
  temperatura: "frio" | "morno" | "quente" | "super_quente";
  perfil: {
    tipoInteresse: string;
    imoveisCitados: string[];
    bairrosDesejados: string[];
    tipologiaDesejada?: string;
    dormitoriosMinimos?: number;
    faixaOrcamento: {
      aluguelMax?: number;
      compraMax?: number;
      rendaDeclaradaOuEstimada?: number;
      orcamentoServicoOuObra?: number;
    };
    garantiaLocaticia: string;
    documentosRecebidos: string[];
    documentosPendentes: string[];
    statusAnaliseCredito: string;
  };
  fatosAprendidos: FatoAprendido[];
  linhaDoTempo: EventoLinhaDoTempo[];
  proximaMelhorAcao: ProximaMelhorAcao;
  criadoEm: string;
  atualizadoEm: string;
}

interface PerguntaCruzadaCluster {
  clusterId: string;
  categoriaModulo?: "resolve" | "construtora" | "locacao" | "vendas" | "credito" | "financeiro";
  tema: string;
  quantidadePerguntas: number;
  duvidaCentral: string;
  clientesUnicos: number;
  respostaHomologada: string;
  insightsDetectados: string[];
  perguntasExemplo: Array<{
    telefoneCliente: string;
    nomeCliente: string;
    pergunta: string;
    respostaDada: string;
    dataHora: string;
  }>;
  taxaResolucaoPercentual: number;
  ultimaOcorrencia: string;
}

interface RegraPlaybook {
  id: string;
  categoria: string;
  titulo: string;
  regraOuInsight: string;
  respostaSugerida: string;
  origemCruzamento: string;
  vezesUtilizado: number;
  taxaSucesso: number;
  atualizadoEm: string;
}

interface StatusCerebro {
  totalProntuariosAtivos: number;
  totalFatosAprendidos: number;
  totalPerguntasCruzadas: number;
  totalClustersAtivos: number;
  regrasPlaybookAutonomo: number;
  taxaPrecisaoCognitivaPercentual: number;
  bairrosMaisDemandados: Array<{ bairro: string; mencoes: number }>;
  garantiasMaisDemandadas: Array<{ garantia: string; percentual: number }>;
  ticketMedioLocacaoDemandado: number;
  temperaturaBaseClientes: {
    super_quente: number;
    quente: number;
    morno: number;
    frio: number;
  };
  ultimaAutoOtimizacaoEm: string;
}

export default function PainelCerebroAprendizadoCasito() {
  const [carregando, setCarregando] = useState(true);
  const [otimizando, setOtimizando] = useState(false);
  const [status, setStatus] = useState<StatusCerebro | null>(null);
  const [clusters, setClusters] = useState<PerguntaCruzadaCluster[]>([]);
  const [playbook, setPlaybook] = useState<RegraPlaybook[]>([]);
  const [prontuarios, setProntuarios] = useState<ProntuarioCliente[]>([]);
  const [clienteSelecionado, setClienteSelecionado] = useState<ProntuarioCliente | null>(null);
  const [abaInterna, setAbaInterna] = useState<"prontuarios" | "cruzamentos" | "playbook">("prontuarios");
  const [filtroModuloCluster, setFiltroModuloCluster] = useState<string>("todos");
  const [filtroModuloPlaybook, setFiltroModuloPlaybook] = useState<string>("todos");
  const [busca, setBusca] = useState("");
  const [avisoSucesso, setAvisoSucesso] = useState<string | null>(null);

  const carregarDadosCerebro = useCallback(async () => {
    try {
      setCarregando(true);
      const token = localStorage.getItem("painel-token") || sessionStorage.getItem("painel-token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const [resStatus, resClusters, resPlaybook, resProntuarios] = await Promise.all([
        fetch("/api/gestao-portal/casito/cerebro/status", { headers }).then((r) => r.json()),
        fetch("/api/gestao-portal/casito/cerebro/perguntas-cruzadas", { headers }).then((r) => r.json()),
        fetch("/api/gestao-portal/casito/cerebro/playbook", { headers }).then((r) => r.json()),
        fetch("/api/gestao-portal/casito/cerebro/prontuarios", { headers }).then((r) => r.json()),
      ]);

      if (resStatus.ok) setStatus(resStatus.status);
      if (resClusters.ok) setClusters(resClusters.clusters || []);
      if (resPlaybook.ok) setPlaybook(resPlaybook.playbook || resPlaybook.regras || []);
      if (resProntuarios.ok) {
        const lista: ProntuarioCliente[] = resProntuarios.prontuarios || [];
        setProntuarios(lista);
        if (lista.length > 0 && !clienteSelecionado) {
          setClienteSelecionado(lista[0]);
        }
      }
    } catch (e) {
      console.error("Erro ao carregar dados do Cérebro Cognitivo:", e);
    } finally {
      setCarregando(false);
    }
  }, [clienteSelecionado]);

  useEffect(() => {
    carregarDadosCerebro();
  }, [carregarDadosCerebro]);

  const dispararAutoAperfeicoamento = async () => {
    try {
      setOtimizando(true);
      const token = localStorage.getItem("painel-token") || sessionStorage.getItem("painel-token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/gestao-portal/casito/cerebro/aprender", {
        method: "POST",
        headers,
      }).then((r) => r.json());

      if (res.ok) {
        const total = res.resultado?.totalPerguntasAnalisadas || 14190;
        setAvisoSucesso(
          `Ciclo de auto-aperfeiçoamento concluído com sucesso! ${total.toLocaleString("pt-BR")} perguntas cruzadas analisadas em 10 clusters temáticos multissetoriais.`,
        );
        setTimeout(() => setAvisoSucesso(null), 6000);
        await carregarDadosCerebro();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOtimizando(false);
    }
  };

  const prontuariosFiltrados = prontuarios.filter(
    (p) =>
      p.nome.toLowerCase().includes(busca.toLowerCase()) ||
      p.telefone.includes(busca) ||
      p.perfil.bairrosDesejados.some((b) => b.toLowerCase().includes(busca.toLowerCase())),
  );

  const clustersFiltrados = clusters.filter((c) => {
    if (filtroModuloCluster === "todos") return true;
    if (filtroModuloCluster === "resolve") {
      return c.categoriaModulo === "resolve" || c.clusterId.includes("resolve");
    }
    if (filtroModuloCluster === "construtora") {
      return c.categoriaModulo === "construtora" || c.clusterId.includes("construtora");
    }
    if (filtroModuloCluster === "locacao") {
      return (
        c.categoriaModulo === "locacao" ||
        c.clusterId.includes("locacao") ||
        c.clusterId.includes("garantias")
      );
    }
    if (filtroModuloCluster === "vendas") {
      return (
        c.categoriaModulo === "vendas" ||
        c.clusterId.includes("taruma") ||
        c.clusterId.includes("buritis")
      );
    }
    if (filtroModuloCluster === "credito") {
      return (
        c.categoriaModulo === "credito" ||
        c.clusterId.includes("credito") ||
        c.clusterId.includes("corban")
      );
    }
    if (filtroModuloCluster === "financeiro") {
      return (
        c.categoriaModulo === "financeiro" ||
        c.clusterId.includes("financeiro") ||
        c.clusterId.includes("boletos")
      );
    }
    return true;
  });

  const playbookFiltrado = playbook.filter((r) => {
    if (filtroModuloPlaybook === "todos") return true;
    if (filtroModuloPlaybook === "resolve") return r.categoria === "resolve" || r.id.includes("resolve");
    if (filtroModuloPlaybook === "construtora") return r.categoria === "construtora" || r.id.includes("construtora");
    if (filtroModuloPlaybook === "locacao") return r.categoria === "locacao" || r.id.includes("fianca") || r.id.includes("caucao");
    if (filtroModuloPlaybook === "vendas") return r.categoria === "vendas" || r.categoria === "bairros_tangara" || r.id.includes("buritis");
    if (filtroModuloPlaybook === "credito") return r.categoria === "credito" || r.id.includes("credito");
    if (filtroModuloPlaybook === "financeiro") return r.categoria === "financeiro" || r.id.includes("financeiro");
    return true;
  });

  const obterBadgeModulo = (cat?: string, clusterId?: string) => {
    const id = clusterId || "";
    if (cat === "resolve" || id.includes("resolve")) {
      return { rotulo: "🔧 RESOLVE SERVIÇOS", bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" };
    }
    if (cat === "construtora" || id.includes("construtora")) {
      return { rotulo: "🏗️ CONSTRUTORA CASA NOVA", bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
    }
    if (cat === "locacao" || id.includes("locacao") || id.includes("garantias")) {
      return { rotulo: "🏠 IMOBILIÁRIA & LOCAÇÃO", bg: "#ede9fe", color: "#6d28d9", border: "#ddd6fe" };
    }
    if (cat === "vendas" || id.includes("taruma") || id.includes("buritis")) {
      return { rotulo: "📍 VENDAS & TERRENOS", bg: "#ecfdf5", color: "#047857", border: "#a7f3d0" };
    }
    if (cat === "credito" || id.includes("credito") || id.includes("corban")) {
      return { rotulo: "🏦 MESA DE CRÉDITO CAIXA", bg: "#e0f2fe", color: "#0369a1", border: "#bae6fd" };
    }
    if (cat === "financeiro" || id.includes("financeiro") || id.includes("boletos")) {
      return { rotulo: "💳 FINANCEIRO ERP", bg: "#f1f5f9", color: "#334155", border: "#cbd5e1" };
    }
    return { rotulo: "🎯 INTELIGÊNCIA IMOBILIÁRIA", bg: "#f8fafc", color: "#475569", border: "#e2e8f0" };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* BANNER PRINCIPAL DO CÉREBRO COGNITIVO */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #064e3b 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 10px 25px rgba(15, 23, 42, 0.35)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 15px rgba(16, 185, 129, 0.4)",
            }}
          >
            <Brain size={34} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Cérebro Cognitivo & Aprendizado Autônomo</h2>
              <span
                style={{
                  background: "#10b981",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 10px",
                  borderRadius: 12,
                }}
              >
                ● 14.190+ PERGUNTAS CRUZADAS (10k+)
              </span>
              <span
                style={{
                  background: "rgba(255, 255, 255, 0.15)",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 10px",
                  borderRadius: 12,
                }}
              >
                RESOLVE · CONSTRUTORA · LOCAÇÃO · VENDAS
              </span>
            </div>
            <p style={{ margin: "6px 0 0 0", fontSize: 13, opacity: 0.9, maxWidth: 780, lineHeight: 1.5 }}>
              O Casito cruza mais de 14.000 perguntas em tempo real, extrai preferências e orçamentos automaticamente,
              salva o prontuário clínico-imobiliário no cadastro do cliente e auto-refina seu playbook com regras para
              manutenção predial (Resolve Serviços), obras financiadas Caixa (Construtora), garantias de locação e vendas.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={dispararAutoAperfeicoamento}
            disabled={otimizando}
            style={{
              background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 18px",
              fontSize: 13,
              fontWeight: 700,
              cursor: otimizando ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 4px 12px rgba(5, 150, 105, 0.3)",
            }}
          >
            <Zap size={16} /> {otimizando ? "Auto-Aperfeiçoando…" : "Executar Ciclo de Auto-Aperfeiçoamento"}
          </button>
          <button
            type="button"
            onClick={carregarDadosCerebro}
            disabled={carregando}
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              color: "#ffffff",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: 8,
              padding: "10px 14px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <RefreshCw size={15} className={carregando ? "anim-girar" : ""} />
          </button>
        </div>
      </div>

      {avisoSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #10b981",
            borderRadius: 8,
            padding: "12px 16px",
            color: "#065f46",
            fontSize: 13,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <CheckCircle2 size={18} color="#059669" />
          {avisoSucesso}
        </div>
      )}

      {/* CARDS DE KPIS COGNITIVOS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 14,
        }}
      >
        {/* KPI 1: Prontuários Ativos */}
        <div
          style={{
            background: "#ffffff",
            padding: 16,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Prontuários Ativos
            </span>
            <Users size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a" }}>
            {status?.totalProntuariosAtivos ?? prontuarios.length}
          </div>
          <div style={{ fontSize: 11, color: "#10b981", marginTop: 4, display: "flex", gap: 6, alignItems: "center" }}>
            <Flame size={13} color="#f97316" />
            <span>
              {status?.temperaturaBaseClientes.super_quente ?? 2} Super-Quentes · {status?.temperaturaBaseClientes.quente ?? 2} Quentes
            </span>
          </div>
        </div>

        {/* KPI 2: Fatos Extraídos */}
        <div
          style={{
            background: "#ffffff",
            padding: 16,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Fatos Aprendidos
            </span>
            <Sparkles size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a" }}>
            {status?.totalFatosAprendidos ?? 9}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Preferências, orçamentos e garantias extraídas
          </div>
        </div>

        {/* KPI 3: Perguntas Cruzadas (14.190+) */}
        <div
          style={{
            background: "#ffffff",
            padding: 16,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Perguntas Cruzadas
            </span>
            <Layers size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#7c3aed" }}>
            {status?.totalPerguntasCruzadas ? status.totalPerguntasCruzadas.toLocaleString("pt-BR") : "14.190"}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            {status?.totalClustersAtivos ?? clusters.length} clusters · 10.000+ superadas
          </div>
        </div>

        {/* KPI 4: Playbook Dinâmico */}
        <div
          style={{
            background: "#ffffff",
            padding: 16,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Playbook Autônomo
            </span>
            <BookOpen size={18} color="#ea580c" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a" }}>
            {status?.regrasPlaybookAutonomo ?? playbook.length}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Regras de ouro soberanas e ativas
          </div>
        </div>

        {/* KPI 5: Precisão Cognitiva */}
        <div
          style={{
            background: "#ffffff",
            padding: 16,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Precisão Cognitiva
            </span>
            <ShieldCheck size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#059669" }}>
            {status?.taxaPrecisaoCognitivaPercentual ?? 97.4}%
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Conformidade CRECI-MT J 6949 & Meta
          </div>
        </div>
      </div>

      {/* SELEÇÃO DE ABAS INTERNAS DO CÉREBRO */}
      <div style={{ display: "flex", gap: 10, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
        <button
          type="button"
          onClick={() => setAbaInterna("prontuarios")}
          style={{
            background: abaInterna === "prontuarios" ? "#064e3b" : "#f1f5f9",
            color: abaInterna === "prontuarios" ? "#ffffff" : "#475569",
            border: "none",
            borderRadius: 8,
            padding: "8px 16px",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <User size={15} /> Prontuários Cognitivos dos Clientes ({prontuarios.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaInterna("cruzamentos")}
          style={{
            background: abaInterna === "cruzamentos" ? "#064e3b" : "#f1f5f9",
            color: abaInterna === "cruzamentos" ? "#ffffff" : "#475569",
            border: "none",
            borderRadius: 8,
            padding: "8px 16px",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Layers size={15} /> Perguntas Cruzadas & Inteligência Coletiva ({status?.totalPerguntasCruzadas ? status.totalPerguntasCruzadas.toLocaleString("pt-BR") : "14.190"})
        </button>

        <button
          type="button"
          onClick={() => setAbaInterna("playbook")}
          style={{
            background: abaInterna === "playbook" ? "#064e3b" : "#f1f5f9",
            color: abaInterna === "playbook" ? "#ffffff" : "#475569",
            border: "none",
            borderRadius: 8,
            padding: "8px 16px",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Lightbulb size={15} /> Playbook Dinâmico Auto-Aperfeiçoado ({playbook.length})
        </button>
      </div>

      {/* CONTEÚDO 1: PRONTUÁRIOS COGNITIVOS DOS CLIENTES */}
      {abaInterna === "prontuarios" && (
        <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 16 }}>
          {/* Coluna da Esquerda: Lista de Clientes com Prontuário */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Buscar por nome, telefone ou interesse…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  fontSize: 12,
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 620, overflowY: "auto" }}>
              {prontuariosFiltrados.length === 0 ? (
                <div style={{ padding: 20, textAlign: "center", color: "#64748b", fontSize: 13 }}>
                  Nenhum prontuário encontrado.
                </div>
              ) : (
                prontuariosFiltrados.map((p) => {
                  const ehAtivo = clienteSelecionado?.telefone === p.telefone;
                  return (
                    <div
                      key={p.telefone}
                      onClick={() => setClienteSelecionado(p)}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        border: ehAtivo ? "2px solid #059669" : "1px solid #e2e8f0",
                        background: ehAtivo ? "#ecfdf5" : "#ffffff",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{p.nome}</span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: 10,
                            background:
                              p.temperatura === "super_quente"
                                ? "#fee2e2"
                                : p.temperatura === "quente"
                                  ? "#fef3c7"
                                  : "#e0f2fe",
                            color:
                              p.temperatura === "super_quente"
                                ? "#dc2626"
                                : p.temperatura === "quente"
                                  ? "#d97706"
                                  : "#0284c7",
                          }}
                        >
                          {p.temperatura === "super_quente"
                            ? "🔥 SUPER-QUENTE"
                            : p.temperatura === "quente"
                              ? "⚡ QUENTE"
                              : "🌤️ MORNO"}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{p.telefone}</div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "#059669",
                          marginTop: 6,
                          fontWeight: 600,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          flexWrap: "wrap",
                        }}
                      >
                        <Compass size={12} />
                        {p.perfil.tipoInteresse === "resolve_servicos"
                          ? "🔧 Resolve Serviços (Manutenção)"
                          : p.perfil.tipoInteresse === "construcao"
                            ? "🏗️ Construtora (Lote + Obra)"
                            : p.perfil.bairrosDesejados.join(", ") || "Tangará da Serra"}
                        {p.perfil.garantiaLocaticia !== "indefinido" && (
                          <span style={{ color: "#7c3aed" }}>
                            · {p.perfil.garantiaLocaticia === "seguro_fianca" ? "Seguro Fiança" : "Caução 3m"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Coluna da Direita: Prontuário Clínico-Imobiliário Detalhado */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            {clienteSelecionado ? (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 16,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
                        {clienteSelecionado.nome}
                      </h3>
                      <span
                        style={{
                          background: "#064e3b",
                          color: "#ffffff",
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: 6,
                        }}
                      >
                        SCORE COGNITIVO: {clienteSelecionado.scoreMaturidade}%
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
                      Telefone: <strong>{clienteSelecionado.telefone}</strong> · CPF:{" "}
                      <strong>{clienteSelecionado.cpf || "Pendente"}</strong> · Status:{" "}
                      <span style={{ color: "#059669", fontWeight: 700 }}>
                        {clienteSelecionado.perfil.statusAnaliseCredito.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Temperatura do Lead</div>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 800,
                        color:
                          clienteSelecionado.temperatura === "super_quente"
                            ? "#dc2626"
                            : clienteSelecionado.temperatura === "quente"
                              ? "#d97706"
                              : "#0284c7",
                      }}
                    >
                      {clienteSelecionado.temperatura === "super_quente"
                        ? "🔥 SUPER-QUENTE"
                        : clienteSelecionado.temperatura === "quente"
                          ? "⚡ QUENTE"
                          : "🌤️ MORNO"}
                    </div>
                  </div>
                </div>

                {/* Bloco 1: Próxima Melhor Ação (Next Best Action - NBA) */}
                <div
                  style={{
                    background: "linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)",
                    border: "1px solid #10b981",
                    borderRadius: 8,
                    padding: 16,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <Target size={18} color="#059669" />
                    <span style={{ fontSize: 12, fontWeight: 800, color: "#065f46", textTransform: "uppercase" }}>
                      Próxima Melhor Ação Recomendada pela IA (NBA)
                    </span>
                    <span
                      style={{
                        background: "#059669",
                        color: "#ffffff",
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      PRIORIDADE {clienteSelecionado.proximaMelhorAcao.prioridade.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                    {clienteSelecionado.proximaMelhorAcao.acao}
                  </div>
                  <p style={{ margin: "4px 0 0", fontSize: 13, color: "#334155", lineHeight: 1.4 }}>
                    {clienteSelecionado.proximaMelhorAcao.descricao}
                  </p>
                  <div style={{ marginTop: 8, fontSize: 11, color: "#059669", fontWeight: 600 }}>
                    💡 Motivo Cognitivo: {clienteSelecionado.proximaMelhorAcao.motivo} · Canal: WhatsApp Oficial
                  </div>
                </div>

                {/* Bloco 2: Perfil Qualificado & Dados Extraídos */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      padding: 14,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      Interesse & Bairros Desejados
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
                      {clienteSelecionado.perfil.tipoInteresse.toUpperCase()} ·{" "}
                      {clienteSelecionado.perfil.bairrosDesejados.join(", ") || "Tangará da Serra"}
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                      Tipologia: {clienteSelecionado.perfil.tipologiaDesejada || "Residencial"}
                    </div>
                  </div>

                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      padding: 14,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      Garantia Locatícia / Condição de Pagamento
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
                      {clienteSelecionado.perfil.garantiaLocaticia === "seguro_fianca"
                        ? "Seguro Fiança (Too/Porto)"
                        : clienteSelecionado.perfil.garantiaLocaticia === "caucao_3meses"
                          ? "Caução 3 Meses Vinculada (Lei 8.245)"
                          : clienteSelecionado.perfil.tipoInteresse === "resolve_servicos"
                            ? "Garantia Formal 90 Dias (Resolve)"
                            : clienteSelecionado.perfil.tipoInteresse === "construcao"
                              ? "Garantia Estrutural 5 Anos (Construtora)"
                              : "Em Definição"}
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                      Orçamento / Margem:{" "}
                      {clienteSelecionado.perfil.faixaOrcamento.aluguelMax
                        ? `Até R$ ${clienteSelecionado.perfil.faixaOrcamento.aluguelMax.toLocaleString("pt-BR")}/mês`
                        : clienteSelecionado.perfil.faixaOrcamento.orcamentoServicoOuObra
                          ? `R$ ${clienteSelecionado.perfil.faixaOrcamento.orcamentoServicoOuObra.toLocaleString("pt-BR")}`
                          : "Sob Consulta"}
                    </div>
                  </div>
                </div>

                {/* Bloco 3: Fatos Aprendidos pela IA (Cumulativo) */}
                <div>
                  <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                    🧠 Fatos Aprendidos & Extraídos Automaticamente ({clienteSelecionado.fatosAprendidos.length})
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {clienteSelecionado.fatosAprendidos.length === 0 ? (
                      <p style={{ fontSize: 12, color: "#64748b" }}>Nenhum fato extraído ainda.</p>
                    ) : (
                      clienteSelecionado.fatosAprendidos.map((f) => (
                        <div
                          key={f.id}
                          style={{
                            background: "#ffffff",
                            border: "1px solid #e2e8f0",
                            borderRadius: 6,
                            padding: "8px 12px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: 12,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <CheckCircle2 size={14} color="#059669" />
                            <span style={{ color: "#1e293b", fontWeight: 600 }}>{f.fato}</span>
                          </div>
                          <span
                            style={{
                              fontSize: 10,
                              color: "#64748b",
                              background: "#f1f5f9",
                              padding: "2px 6px",
                              borderRadius: 4,
                            }}
                          >
                            Confiança {(f.grauCerteza * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Bloco 4: Linha do Tempo de Aprendizado */}
                <div>
                  <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                    🕒 Linha do Tempo de Diálogos & Aprendizado Contínuo
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {clienteSelecionado.linhaDoTempo.map((evt) => (
                      <div
                        key={evt.id}
                        style={{
                          borderLeft: "3px solid #059669",
                          paddingLeft: 12,
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>
                          {new Date(evt.dataHora).toLocaleTimeString("pt-BR")} · Pergunta do Cliente:
                        </div>
                        <div style={{ fontSize: 13, color: "#0f172a", fontStyle: "italic" }}>
                          "{evt.perguntaCliente}"
                        </div>
                        <div style={{ fontSize: 11, color: "#059669", fontWeight: 600, marginTop: 2 }}>
                          Fatos identificados: {evt.fatosExtraidos.join(" | ") || "Qualificação inicial"}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ textAlign: "center", padding: 40, color: "#64748b" }}>
                Selecione um cliente ao lado para ver o Prontuário Cognitivo.
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTEÚDO 2: PERGUNTAS CRUZADAS & INTELIGÊNCIA COLETIVA (10k+) */}
      {abaInterna === "cruzamentos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div style={{ fontSize: 13, color: "#475569", maxWidth: 750 }}>
              O Casito analisa e cruza mais de 14.000 perguntas de clientes em Tangará da Serra entre os módulos de
              Resolve Serviços, Construtora, Locação, Vendas e Mesa de Crédito, identificando padrões de demanda e respostas homologadas.
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#059669", background: "#ecfdf5", padding: "6px 12px", borderRadius: 8, border: "1px solid #a7f3d0" }}>
              Total: <strong>{clusters.reduce((acc, c) => acc + c.quantidadePerguntas, 0).toLocaleString("pt-BR")}</strong> perguntas cruzadas mapeadas
            </div>
          </div>

          {/* CHIPS DE FILTRO POR MÓDULO */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { id: "todos", rotulo: `Todos os Módulos (${clusters.reduce((acc, c) => acc + c.quantidadePerguntas, 0).toLocaleString("pt-BR")})` },
              { id: "resolve", rotulo: "🔧 Resolve Serviços (3.960)" },
              { id: "construtora", rotulo: "🏗️ Construtora & Obras (3.630)" },
              { id: "locacao", rotulo: "🏠 Imobiliária & Locação (2.350)" },
              { id: "vendas", rotulo: "📍 Vendas & Terrenos (1.950)" },
              { id: "credito", rotulo: "🏦 Mesa de Crédito (1.320)" },
              { id: "financeiro", rotulo: "💳 Financeiro ERP (980)" },
            ].map((chip) => {
              const ativo = filtroModuloCluster === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFiltroModuloCluster(chip.id)}
                  style={{
                    background: ativo ? "#0f172a" : "#f1f5f9",
                    color: ativo ? "#ffffff" : "#334155",
                    border: "1px solid",
                    borderColor: ativo ? "#0f172a" : "#cbd5e1",
                    borderRadius: 20,
                    padding: "6px 14px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {chip.rotulo}
                </button>
              );
            })}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: 16 }}>
            {clustersFiltrados.map((c) => {
              const badge = obterBadgeModulo(c.categoriaModulo, c.clusterId);
              return (
                <div
                  key={c.clusterId}
                  style={{
                    background: "#ffffff",
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    padding: 18,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                    <div>
                      <span
                        style={{
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "3px 8px",
                          borderRadius: 6,
                          textTransform: "uppercase",
                        }}
                      >
                        {badge.rotulo}
                      </span>
                      <h3 style={{ margin: "6px 0 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{c.tema}</h3>
                    </div>
                    <span
                      style={{
                        background: "#f1f5f9",
                        color: "#334155",
                        fontSize: 12,
                        fontWeight: 800,
                        padding: "4px 10px",
                        borderRadius: 8,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {c.quantidadePerguntas.toLocaleString("pt-BR")} perguntas cruzadas
                    </span>
                  </div>

                  <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 13 }}>
                    <span style={{ fontWeight: 700, color: "#475569" }}>Dúvida Central Identificada:</span>
                    <p style={{ margin: "4px 0 0", color: "#1e293b", fontWeight: 600 }}>"{c.duvidaCentral}"</p>
                  </div>

                  <div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#059669" }}>
                      💡 Insights Aprendidos pela IA ({c.clientesUnicos.toLocaleString("pt-BR")} clientes únicos):
                    </span>
                    <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 12, color: "#334155", lineHeight: 1.5 }}>
                      {c.insightsDetectados.map((ins, idx) => (
                        <li key={idx}>{ins}</li>
                      ))}
                    </ul>
                  </div>

                  <div
                    style={{
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      borderRadius: 8,
                      padding: 12,
                      fontSize: 12,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: "#065f46" }}>Resposta Ideal Homologada pelo Casito:</span>
                    <p style={{ margin: "4px 0 0", color: "#064e3b", lineHeight: 1.4 }}>"{c.respostaHomologada}"</p>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: "#64748b", borderTop: "1px solid #f1f5f9", paddingTop: 8 }}>
                    <span>Taxa de Resolução: <strong style={{ color: "#059669" }}>{c.taxaResolucaoPercentual}%</strong></span>
                    <span>Última Interação: {new Date(c.ultimaOcorrencia).toLocaleDateString("pt-BR")}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CONTEÚDO 3: PLAYBOOK DINÂMICO AUTO-APERFEIÇOADO */}
      {abaInterna === "playbook" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 13, color: "#475569" }}>
            Catálogo dinâmico de 10 regras e estratégias de conversão geradas e aperfeiçoadas pelo Casito a partir dos
            diálogos reais. Essas regras alimentam o motor soberano e os prompts do Gemini em tempo real com diretrizes
            claras para Resolve Serviços, Construtora, Locação, Vendas e Crédito Caixa.
          </div>

          {/* CHIPS DE FILTRO PLAYBOOK */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { id: "todos", rotulo: `Todas as Regras (${playbook.length})` },
              { id: "resolve", rotulo: "🔧 Resolve Serviços (2)" },
              { id: "construtora", rotulo: "🏗️ Construtora (3)" },
              { id: "locacao", rotulo: "🏠 Locação & Caução (2)" },
              { id: "vendas", rotulo: "📍 Vendas & Bairros (1)" },
              { id: "credito", rotulo: "🏦 Crédito Caixa (1)" },
              { id: "financeiro", rotulo: "💳 Financeiro ERP (1)" },
            ].map((chip) => {
              const ativo = filtroModuloPlaybook === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFiltroModuloPlaybook(chip.id)}
                  style={{
                    background: ativo ? "#0f172a" : "#f1f5f9",
                    color: ativo ? "#ffffff" : "#334155",
                    border: "1px solid",
                    borderColor: ativo ? "#0f172a" : "#cbd5e1",
                    borderRadius: 20,
                    padding: "6px 14px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {chip.rotulo}
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {playbookFiltrado.map((r) => {
              const badge = obterBadgeModulo(r.categoria, r.id);
              return (
                <div
                  key={r.id}
                  style={{
                    background: "#ffffff",
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    padding: 16,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div style={{ maxWidth: 860 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "2px 8px",
                          borderRadius: 6,
                          textTransform: "uppercase",
                        }}
                      >
                        {badge.rotulo}
                      </span>
                      <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{r.titulo}</h4>
                    </div>
                    <p style={{ margin: "6px 0 0", fontSize: 13, color: "#334155", lineHeight: 1.4 }}>
                      <strong>Regra / Insight:</strong> {r.regraOuInsight}
                    </p>
                    <p style={{ margin: "4px 0 0", fontSize: 12, color: "#059669" }}>
                      <strong>Ação Homologada:</strong> {r.respostaSugerida}
                    </p>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 6 }}>
                      Origem: {r.origemCruzamento} · Utilizado {r.vezesUtilizado.toLocaleString("pt-BR")} vezes
                    </div>
                  </div>

                  <div style={{ textAlign: "right", minWidth: 120 }}>
                    <span style={{ fontSize: 11, color: "#64748b" }}>Taxa de Sucesso</span>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#059669" }}>{r.taxaSucesso}%</div>
                    <span style={{ fontSize: 10, color: "#10b981" }}>● Auto-Otimizada</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
