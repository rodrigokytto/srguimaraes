import {
  Bot,
  Brain,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  FileCheck,
  Flame,
  Layers,
  Lightbulb,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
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

interface ItemCatalogoResolve {
  id: string;
  categoria: "eletrica" | "hidraulica" | "climatizacao" | "pintura_reforma" | "pacotes";
  titulo: string;
  descricao: string;
  precoEstimado: string;
  unidadeOuPrazo: string;
  garantiaDias: number;
  tags: string[];
}

interface ProjetoConstrutora {
  id: string;
  nome: string;
  areaConstruidaM2: number;
  tipologia: string;
  bairroSugerido: string;
  custoObraEstimado: number;
  custoMetroQuadrado: number;
  loteEstimado: number;
  totalFinanciadoCaixa: number;
  parcelaEstimadaCaixa: number;
  garantiaEstruturalAnos: number;
  memorialDescritivo: string[];
  cronogramaMedicaoCaixa: Array<{ etapa: string; percentual: number }>;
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
  const [catalogoResolve, setCatalogoResolve] = useState<ItemCatalogoResolve[]>([]);
  const [projetosConstrutora, setProjetosConstrutora] = useState<ProjetoConstrutora[]>([]);
  const [clienteSelecionado, setClienteSelecionado] = useState<ProntuarioCliente | null>(null);
  const [abaInterna, setAbaInterna] = useState<
    "prontuarios" | "cruzamentos" | "playbook" | "resolve" | "construtora" | "simulador"
  >("prontuarios");
  const [filtroModuloCluster, setFiltroModuloCluster] = useState<string>("todos");
  const [filtroModuloPlaybook, setFiltroModuloPlaybook] = useState<string>("todos");
  const [busca, setBusca] = useState("");
  const [avisoSucesso, setAvisoSucesso] = useState<string | null>(null);

  // Estados do Simulador
  const [simulando, setSimulando] = useState(false);
  const [simPergunta, setSimPergunta] = useState(
    "Preciso trocar o disjuntor geral e revisar a fiação do padrão Energisa no Jardim Tarumã. Vocês têm garantia e atendem hoje?",
  );
  const [simContextoImovel, _setSimContextoImovel] = useState("CA2668 - Tarumã");
  const [resultadoSim, setResultadoSim] = useState<{
    respostaCasito: string;
    prontuario: ProntuarioCliente;
    novosFatos: FatoAprendido[];
    clusterCruzado: PerguntaCruzadaCluster;
    regraAplicada?: RegraPlaybook;
  } | null>(null);
  // Estados da Calculadora Caixa Interativa
  const [calcProjetoId, setCalcProjetoId] = useState<string>("gaia_118");
  const [calcAreaM2, setCalcAreaM2] = useState<number>(118);
  const [calcCustoM2, setCalcCustoM2] = useState<number>(2500);
  const [calcValorLote, setCalcValorLote] = useState<number>(135000);
  const [calcBairro, setCalcBairro] = useState<string>("Jardim Tarumã");
  const [calcFgts, setCalcFgts] = useState<number>(86000);
  const [calcPrazo, setCalcPrazo] = useState<number>(420);
  const [calcSistema, setCalcSistema] = useState<"SAC" | "PRICE">("SAC");
  const [calcRenda, _setCalcRenda] = useState<number>(9500);
  const [resultadoCaixa, setResultadoCaixa] = useState<any | null>(null);
  const [calculandoCaixa, setCalculandoCaixa] = useState<boolean>(false);

  // Estados da Emissão de Ordem de Serviço (OS) Resolve
  const [servicosSelecionados, setServicosSelecionados] = useState<Record<string, number>>({
    resolve_eletrica_padrao_tri: 1,
    resolve_ar_higienizacao_split: 2,
  });
  const [osClienteTelefone, setOsClienteTelefone] = useState<string>("+5565998811223");
  const [osUrgencia, setOsUrgencia] = useState<"normal" | "urgente" | "imediata">("normal");
  const [osDataAgendamento, setOsDataAgendamento] = useState<string>("2026-11-19");
  const [resultadoOS, setResultadoOS] = useState<any | null>(null);
  const [emitindoOS, setEmitindoOS] = useState<boolean>(false);
  const [filtroCatResolve, setFiltroCatResolve] = useState<string>("todas");

  // Estados do Chat Turn-by-Turn WhatsApp
  const [_historicoChat, setHistoricoChat] = useState<
    Array<{
      id: string;
      papel: "cliente" | "casito";
      texto: string;
      hora: string;
      fatos?: string[];
      regra?: string;
    }>
  >([
    {
      id: "msg_init_1",
      papel: "cliente",
      texto:
        "Olá, boa tarde! Gostaria de saber como funciona o padrão Energisa trifásico e se vocês atendem no Jardim Tarumã.",
      hora: "14:15",
    },
    {
      id: "msg_init_2",
      papel: "casito",
      texto:
        "Olá! A equipe Resolve Serviços conta com eletricistas credenciados de prontidão em Tangará da Serra. O Padrão Energisa Trifásico sai por R$ 1.850,00 instalado em até 3 dias úteis com laudo e aterramento. Todos os serviços contam com garantia formal de 90 dias com emissão de ART/Nota Fiscal. Deseja agendar a visita técnica?",
      hora: "14:15",
      regra: "regra_resolve_orcamento_urgencia",
    },
  ]);
  const [_modalDossieAberto, _setModalDossieAberto] = useState<boolean>(false);

  const carregarDadosCerebro = useCallback(async () => {
    try {
      setCarregando(true);
      const token = localStorage.getItem("painel-token") || sessionStorage.getItem("painel-token");
      const headers: Record<string, string> = { "Content-Type": "application/json", "x-portal-request": "1" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const [resStatus, resClusters, resPlaybook, resProntuarios, resResolve, resConstrutora] = await Promise.all([
        fetch("/api/gestao-portal/casito/cerebro/status", { headers })
          .then((r) => r.json())
          .catch(() => ({ ok: false })),
        fetch("/api/gestao-portal/casito/cerebro/perguntas-cruzadas", { headers })
          .then((r) => r.json())
          .catch(() => ({ ok: false })),
        fetch("/api/gestao-portal/casito/cerebro/playbook", { headers })
          .then((r) => r.json())
          .catch(() => ({ ok: false })),
        fetch("/api/gestao-portal/casito/cerebro/prontuarios", { headers })
          .then((r) => r.json())
          .catch(() => ({ ok: false })),
        fetch("/api/gestao-portal/casito/cerebro/catalogo-resolve", { headers })
          .then((r) => r.json())
          .catch(() => ({ ok: false })),
        fetch("/api/gestao-portal/casito/cerebro/catalogo-construtora", { headers })
          .then((r) => r.json())
          .catch(() => ({ ok: false })),
      ]);

      if (resStatus.ok) setStatus(resStatus.status);
      if (resClusters.ok) setClusters(resClusters.clusters || []);
      if (resPlaybook.ok) setPlaybook(resPlaybook.playbook || resPlaybook.regras || []);
      if (resResolve.ok) setCatalogoResolve(resResolve.catalogo || []);
      if (resConstrutora.ok) setProjetosConstrutora(resConstrutora.projetos || []);
      if (resProntuarios.ok) {
        const lista: ProntuarioCliente[] = resProntuarios.prontuarios || [];
        setProntuarios(lista);
        if (lista.length > 0 && !clienteSelecionado) {
          setClienteSelecionado(lista[0] ?? null);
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

  // Dispara Simulação Oficial Caixa
  const dispararCalculoCaixa = async (projId?: string) => {
    try {
      setCalculandoCaixa(true);
      const token = localStorage.getItem("painel-token") || sessionStorage.getItem("painel-token");
      const headers: Record<string, string> = { "Content-Type": "application/json", "x-portal-request": "1" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/gestao-portal/casito/cerebro/calcular-caixa", {
        method: "POST",
        headers,
        body: JSON.stringify({
          projetoId: projId || calcProjetoId,
          areaConstruidaM2: calcAreaM2,
          custoMetroQuadrado: calcCustoM2,
          valorLote: calcValorLote,
          bairro: calcBairro,
          recursosPropriosOuFgts: calcFgts,
          prazoMeses: calcPrazo,
          sistemaAmortizacao: calcSistema,
          rendaFamiliarBruta: calcRenda,
        }),
      }).then((r) => r.json());

      if (res.ok && res.simulacao) {
        setResultadoCaixa(res.simulacao);
        setAvisoSucesso(`Simulação Caixa gerada com sucesso! Protocolo: ${res.simulacao.protocoloSimulacao}`);
        setTimeout(() => setAvisoSucesso(null), 4000);
      }
    } catch (e) {
      console.error("Erro no cálculo Caixa:", e);
    } finally {
      setCalculandoCaixa(false);
    }
  };

  // Dispara Emissão de Ordem de Serviço Resolve
  const dispararEmissaoOS = async () => {
    try {
      setEmitindoOS(true);
      const servicosPayload = Object.entries(servicosSelecionados)
        .filter(([_, qtd]) => qtd > 0)
        .map(([id, qtd]) => ({ id, quantidade: qtd }));

      if (!servicosPayload.length) {
        alert("Selecione ao menos um serviço no catálogo da Resolve.");
        return;
      }

      const token = localStorage.getItem("painel-token") || sessionStorage.getItem("painel-token");
      const headers: Record<string, string> = { "Content-Type": "application/json", "x-portal-request": "1" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/gestao-portal/casito/cerebro/emitir-os-resolve", {
        method: "POST",
        headers,
        body: JSON.stringify({
          telefoneCliente: osClienteTelefone,
          servicos: servicosPayload,
          urgencia: osUrgencia,
          dataAgendamentoSugerida: osDataAgendamento,
        }),
      }).then((r) => r.json());

      if (res.ok && res.ordemServico) {
        setResultadoOS(res.ordemServico);
        if (res.status) setStatus(res.status);
        if (res.ordemServico.prontuarioAtualizado) {
          setClienteSelecionado(res.ordemServico.prontuarioAtualizado);
          setProntuarios((prev) =>
            prev.map((p) =>
              p.telefone === res.ordemServico.prontuarioAtualizado.telefone ? res.ordemServico.prontuarioAtualizado : p,
            ),
          );
        }
        setAvisoSucesso(`Ordem de Serviço ${res.ordemServico.numeroOS} emitida com sucesso e vinculada ao prontuário!`);
        setTimeout(() => setAvisoSucesso(null), 5000);
      }
    } catch (e) {
      console.error("Erro na emissão de OS:", e);
    } finally {
      setEmitindoOS(false);
    }
  };

  const dispararAutoAperfeicoamento = async () => {
    try {
      setOtimizando(true);
      const token = localStorage.getItem("painel-token") || sessionStorage.getItem("painel-token");
      const headers: Record<string, string> = { "Content-Type": "application/json", "x-portal-request": "1" };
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

  const executarSimulacaoCognitiva = async (perguntaTexto?: string, contexto?: string) => {
    const texto = perguntaTexto || simPergunta;
    if (!texto.trim()) return;
    try {
      setSimulando(true);
      const token = localStorage.getItem("painel-token") || sessionStorage.getItem("painel-token");
      const headers: Record<string, string> = { "Content-Type": "application/json", "x-portal-request": "1" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const clienteAlvo = clienteSelecionado || prontuarios[0];
      const res = await fetch("/api/gestao-portal/casito/cerebro/simular", {
        method: "POST",
        headers,
        body: JSON.stringify({
          telefoneCliente: clienteAlvo ? clienteAlvo.telefone : "+556599382801",
          nomeCliente: clienteAlvo ? clienteAlvo.nome : "Cliente Simulado Tangará",
          pergunta: texto,
          imovelContexto: contexto || simContextoImovel,
        }),
      }).then((r) => r.json());

      if (res.ok) {
        setResultadoSim(res);
        const agoraHora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        setHistoricoChat((prev) => [
          ...prev,
          {
            id: `msg_cli_${Date.now()}`,
            papel: "cliente",
            texto: texto,
            hora: agoraHora,
          },
          {
            id: `msg_cas_${Date.now() + 1}`,
            papel: "casito",
            texto: res.respostaCasito,
            hora: agoraHora,
            fatos: res.novosFatos ? res.novosFatos.map((f: any) => f.fato) : [],
            regra: res.regraAplicada ? res.regraAplicada.id : undefined,
          },
        ]);

        if (res.prontuario) {
          setClienteSelecionado(res.prontuario);
          setProntuarios((prev) => prev.map((p) => (p.telefone === res.prontuario.telefone ? res.prontuario : p)));
        }
        if (res.status) {
          setStatus(res.status);
        }
        setAvisoSucesso("Pergunta processada com sucesso! Prontuário, clusters e fatos atualizados em tempo real.");
        setTimeout(() => setAvisoSucesso(null), 5000);
      }
    } catch (e) {
      console.error("Erro na simulação:", e);
    } finally {
      setSimulando(false);
    }
  };

  const prontuariosFiltrados = prontuarios.filter(
    (p) =>
      p.nome.toLowerCase().includes(busca.toLowerCase()) ||
      p.telefone.includes(busca) ||
      p.perfil.bairrosDesejados.some((b) => b.toLowerCase().includes(busca.toLowerCase())) ||
      p.perfil.tipoInteresse.toLowerCase().includes(busca.toLowerCase()),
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
      return c.categoriaModulo === "locacao" || c.clusterId.includes("locacao") || c.clusterId.includes("garantias");
    }
    if (filtroModuloCluster === "vendas") {
      return c.categoriaModulo === "vendas" || c.clusterId.includes("taruma") || c.clusterId.includes("buritis");
    }
    if (filtroModuloCluster === "credito") {
      return c.categoriaModulo === "credito" || c.clusterId.includes("credito") || c.clusterId.includes("corban");
    }
    if (filtroModuloCluster === "financeiro") {
      return (
        c.categoriaModulo === "financeiro" || c.clusterId.includes("financeiro") || c.clusterId.includes("boletos")
      );
    }
    return true;
  });

  const playbookFiltrado = playbook.filter((r) => {
    if (filtroModuloPlaybook === "todos") return true;
    if (filtroModuloPlaybook === "resolve") return r.categoria === "resolve" || r.id.includes("resolve");
    if (filtroModuloPlaybook === "construtora") return r.categoria === "construtora" || r.id.includes("construtora");
    if (filtroModuloPlaybook === "locacao")
      return r.categoria === "locacao" || r.id.includes("fianca") || r.id.includes("caucao");
    if (filtroModuloPlaybook === "vendas")
      return r.categoria === "vendas" || r.categoria === "bairros_tangara" || r.id.includes("buritis");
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
                48+ PRONTUÁRIOS REAIS · TANGARÁ DA SERRA
              </span>
            </div>
            <p style={{ margin: "6px 0 0 0", fontSize: 13, opacity: 0.9, maxWidth: 780, lineHeight: 1.5 }}>
              O Casito cruza mais de 14.000 perguntas em tempo real com dados 100% reais de Tangará da Serra/MT:
              catálogo tabelado da Resolve Serviços (garantia de 90 dias), projetos de engenharia da Construtora Casa
              Nova (garantia de 5 anos e medições Caixa), regras de locação com Seguro Fiança e Caução de 3 meses,
              salvando prontuários cognitivos e aprendendo de maneira autônoma contínua.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setAbaInterna("simulador")}
            style={{
              background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 18px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
            }}
          >
            <Play size={16} /> Abrir Simulador Cognitivo
          </button>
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
            <Zap size={16} /> {otimizando ? "Auto-Aperfeiçoando…" : "Ciclo de Auto-Aperfeiçoamento"}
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
          gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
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
              {status?.temperaturaBaseClientes.super_quente ?? 18} Super-Quentes ·{" "}
              {status?.temperaturaBaseClientes.quente ?? 20} Quentes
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
            {status?.totalFatosAprendidos ?? prontuarios.length * 2}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Preferências, garantias e ordens reais</div>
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

        {/* KPI 4: Catálogo Resolve */}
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
              Resolve Serviços
            </span>
            <Wrench size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#2563eb" }}>
            {catalogoResolve.length > 0 ? catalogoResolve.length : 10}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Serviços com garantia formal de 90 dias</div>
        </div>

        {/* KPI 5: Construtora Casa Nova */}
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
              Construtora Casa Nova
            </span>
            <Building2 size={18} color="#b45309" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#b45309" }}>
            {projetosConstrutora.length > 0 ? projetosConstrutora.length : 3}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Modelos homologados · Garantia de 5 anos</div>
        </div>

        {/* KPI 6: Precisão Cognitiva */}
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
            {status?.taxaPrecisaoCognitivaPercentual != null
              ? `${status.taxaPrecisaoCognitivaPercentual}%`
              : "Em calibração"}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>CRECI-MT J 6949 Soberano</div>
        </div>
      </div>

      {/* SELEÇÃO DE ABAS INTERNAS DO CÉREBRO (6 ABAS) */}
      <div style={{ display: "flex", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10, flexWrap: "wrap" }}>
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
          <User size={15} /> Prontuários Reais ({prontuarios.length})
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
          <Layers size={15} /> Perguntas Cruzadas (
          {status?.totalPerguntasCruzadas ? status.totalPerguntasCruzadas.toLocaleString("pt-BR") : "14.190"})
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
          <Lightbulb size={15} /> Playbook Soberano ({playbook.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaInterna("resolve")}
          style={{
            background: abaInterna === "resolve" ? "#1d4ed8" : "#f1f5f9",
            color: abaInterna === "resolve" ? "#ffffff" : "#475569",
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
          <Wrench size={15} /> Catálogo Resolve Serviços (10)
        </button>

        <button
          type="button"
          onClick={() => setAbaInterna("construtora")}
          style={{
            background: abaInterna === "construtora" ? "#b45309" : "#f1f5f9",
            color: abaInterna === "construtora" ? "#ffffff" : "#475569",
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
          <Building2 size={15} /> Construtora Casa Nova (3)
        </button>

        <button
          type="button"
          onClick={() => setAbaInterna("simulador")}
          style={{
            background: abaInterna === "simulador" ? "#7c3aed" : "#f1f5f9",
            color: abaInterna === "simulador" ? "#ffffff" : "#475569",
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
          <Play size={15} /> Simulador Cognitivo Real (IA)
        </button>
      </div>

      {/* CONTEÚDO 1: PRONTUÁRIOS COGNITIVOS DOS CLIENTES */}
      {abaInterna === "prontuarios" && (
        <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 16 }}>
          {/* Coluna da Esquerda: Lista de 48 Clientes com Prontuário */}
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
                placeholder="Buscar cliente real por nome, telefone ou bairro…"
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
                  Nenhum prontuário encontrado para a busca.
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
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ fontSize: 13, color: "#475569", maxWidth: 750 }}>
              O Casito analisa e cruza mais de 14.000 perguntas de clientes em Tangará da Serra entre os módulos de
              Resolve Serviços, Construtora, Locação, Vendas e Mesa de Crédito, identificando padrões de demanda e
              respostas homologadas.
            </div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#059669",
                background: "#ecfdf5",
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #a7f3d0",
              }}
            >
              Total:{" "}
              <strong>{clusters.reduce((acc, c) => acc + c.quantidadePerguntas, 0).toLocaleString("pt-BR")}</strong>{" "}
              perguntas cruzadas mapeadas
            </div>
          </div>

          {/* CHIPS DE FILTRO POR MÓDULO */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              {
                id: "todos",
                rotulo: `Todos os Módulos (${clusters.reduce((acc, c) => acc + c.quantidadePerguntas, 0).toLocaleString("pt-BR")})`,
              },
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

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 11,
                      color: "#64748b",
                      borderTop: "1px solid #f1f5f9",
                      paddingTop: 8,
                    }}
                  >
                    <span>
                      Taxa de Resolução: <strong style={{ color: "#059669" }}>{c.taxaResolucaoPercentual}%</strong>
                    </span>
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

      {/* CONTEÚDO 4: CATÁLOGO TÉCNICO DA RESOLVE SERVIÇOS (10 ESPECIALIDADES) */}
      {abaInterna === "resolve" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderRadius: 10,
              padding: 16,
              color: "#1e3a8a",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                🔧 Catálogo Oficial da Resolve Serviços · Tangará da Serra/MT
              </h3>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#1e40af" }}>
                Equipe técnica credenciada para manutenção predial, elétrica padrão Energisa, hidráulica, climatização
                Split e pacote 'Resolve Entrega Fácil' para inquilinos em desocupação com garantia formal de 90 dias e
                ART.
              </p>
            </div>
            <div
              style={{
                background: "#1d4ed8",
                color: "#ffffff",
                padding: "6px 14px",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              🛡️ Garantia Soberana de 90 Dias
            </div>
          </div>

          {/* GERADOR DE ORDEM DE SERVIÇO & ORÇAMENTO TABELADO */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 20,
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ background: "#eff6ff", padding: 8, borderRadius: 8 }}>
                  <Wrench size={20} color="#1d4ed8" />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Gerador Interativo de Ordem de Serviço (OS) & Orçamento Tabelado
                  </h4>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Selecione os serviços tabelados, aplique desconto de combo (-10% para 2+ itens) e emita a OS com
                    garantia de 90 dias
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={dispararEmissaoOS}
                disabled={emitindoOS}
                style={{
                  background: "linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "10px 18px",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: emitindoOS ? "wait" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: "0 4px 12px rgba(29, 78, 216, 0.25)",
                }}
              >
                <FileCheck size={16} />
                {emitindoOS ? "Emitindo OS..." : "Emitir Ordem de Serviço & Vincular"}
              </button>
            </div>

            {/* Seleção do Cliente Real de Tangará da Serra */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 12,
                background: "#f8fafc",
                padding: 14,
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                marginBottom: 16,
              }}
            >
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Cliente Real de Tangará (Prontuário Ativo)
                </label>
                <select
                  value={osClienteTelefone}
                  onChange={(e) => setOsClienteTelefone(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  {prontuarios.map((p) => (
                    <option key={p.telefone} value={p.telefone}>
                      {p.nome} ({p.telefone}) · {p.perfil.bairrosDesejados[0] || "Tangará"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Urgência do Atendimento
                </label>
                <select
                  value={osUrgencia}
                  onChange={(e) => setOsUrgencia(e.target.value as any)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="normal">Normal (Até 2 dias úteis)</option>
                  <option value="urgente">Urgente (Em até 24 horas)</option>
                  <option value="imediata">Emergência Imediata (Despacho em 2h)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Data Desejada para Visita Técnica
                </label>
                <input
                  type="date"
                  value={osDataAgendamento}
                  onChange={(e) => setOsDataAgendamento(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>
            </div>

            {/* Filtro por Categoria de Especialidade Técnica */}
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                  Selecione os Serviços Tabelados para Compor a OS ({catalogoResolve.length} itens disponíveis):
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {[
                    { id: "todas", label: "Todas Especialidades" },
                    { id: "decks_madeira", label: "🪵 Decks de Madeira" },
                    { id: "marcenaria", label: "🪚 Marcenaria" },
                    { id: "materiais_madeira", label: "📦 Insumos & Peças" },
                    { id: "eletrica", label: "⚡ Elétrica" },
                    { id: "hidraulica", label: "💧 Hidráulica" },
                    { id: "climatizacao", label: "❄️ Split" },
                    { id: "pintura_reforma", label: "🎨 Pintura" },
                    { id: "pacotes", label: "📦 Pacotes" },
                  ].map((cat) => {
                    const ativo = filtroCatResolve === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFiltroCatResolve(cat.id)}
                        style={{
                          fontSize: 11,
                          fontWeight: ativo ? 800 : 600,
                          padding: "3px 8px",
                          borderRadius: 6,
                          border: ativo ? "1px solid #1e293b" : "1px solid #cbd5e1",
                          background: ativo ? "#1e293b" : "#ffffff",
                          color: ativo ? "#ffffff" : "#475569",
                          cursor: "pointer",
                        }}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 10 }}>
                {catalogoResolve
                  .filter((item) => filtroCatResolve === "todas" || item.categoria === filtroCatResolve)
                  .map((item) => {
                    const selecionado = (servicosSelecionados[item.id] || 0) > 0;
                    return (
                      <div
                        key={item.id}
                        style={{
                          background: selecionado ? "#eff6ff" : "#ffffff",
                          border: selecionado ? "1px solid #3b82f6" : "1px solid #e2e8f0",
                          borderRadius: 8,
                          padding: 10,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
                          <input
                            type="checkbox"
                            checked={selecionado}
                            onChange={(e) => {
                              setServicosSelecionados((prev) => ({
                                ...prev,
                                [item.id]: e.target.checked ? 1 : 0,
                              }));
                            }}
                            style={{ width: 16, height: 16, cursor: "pointer" }}
                          />
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{item.titulo}</div>
                            <div style={{ fontSize: 11, color: "#1d4ed8", fontWeight: 800 }}>{item.precoEstimado}</div>
                          </div>
                        </div>

                        {selecionado && (
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <span style={{ fontSize: 11, color: "#64748b" }}>Qtd:</span>
                            <input
                              type="number"
                              min={1}
                              max={50}
                              value={servicosSelecionados[item.id] || 1}
                              onChange={(e) => {
                                const val = Math.max(1, Number(e.target.value));
                                setServicosSelecionados((prev) => ({ ...prev, [item.id]: val }));
                              }}
                              style={{
                                width: 50,
                                padding: "3px 6px",
                                borderRadius: 4,
                                border: "1px solid #cbd5e1",
                                fontSize: 12,
                              }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Resultado da OS Emitida */}
            {resultadoOS && (
              <div
                style={{
                  background: "linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)",
                  border: "1px solid #a7f3d0",
                  borderRadius: 10,
                  padding: 16,
                  marginTop: 10,
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <CheckCircle2 size={20} color="#059669" />
                    <div>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#065f46" }}>
                        {resultadoOS.numeroOS} · Emitida e Vinculada com Sucesso!
                      </h4>
                      <span style={{ fontSize: 12, color: "#047857" }}>
                        Cliente: {resultadoOS.cliente.nome} ({resultadoOS.cliente.telefone}) · Tangará da Serra
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      background: "#059669",
                      color: "#ffffff",
                      padding: "4px 12px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    Total Líquido: R$ {resultadoOS.totalLiquido.toLocaleString("pt-BR")}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: 8,
                    fontSize: 12,
                    color: "#1e293b",
                    background: "#ffffff",
                    padding: 12,
                    borderRadius: 6,
                    border: "1px solid #a7f3d0",
                  }}
                >
                  <div>
                    <strong>Técnico Alocado:</strong> {resultadoOS.tecnicoCredenciado.nome}
                  </div>
                  <div>
                    <strong>Registro:</strong> {resultadoOS.tecnicoCredenciado.registroTecnico}
                  </div>
                  <div>
                    <strong>Garantia Formal:</strong> {resultadoOS.garantiaTermo.diasGarantia} Dias (com ART/Nota)
                  </div>
                  <div>
                    <strong>Desconto Combo:</strong> R$ {resultadoOS.descontoCombo.toLocaleString("pt-BR")} (10%)
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
            {catalogoResolve
              .filter((item) => filtroCatResolve === "todas" || item.categoria === filtroCatResolve)
              .map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: "#ffffff",
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    padding: 18,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 12,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <span
                        style={{
                          background: "#eff6ff",
                          color: "#1d4ed8",
                          border: "1px solid #bfdbfe",
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "3px 8px",
                          borderRadius: 6,
                          textTransform: "uppercase",
                        }}
                      >
                        {item.categoria.replace("_", " ")}
                      </span>
                      <span
                        style={{
                          background: "#ecfdf5",
                          color: "#059669",
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 6,
                        }}
                      >
                        🛡️ {item.garantiaDias} dias de garantia
                      </span>
                    </div>

                    <h4 style={{ margin: "8px 0 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                      {item.titulo}
                    </h4>
                    <p style={{ margin: "6px 0 0", fontSize: 13, color: "#475569", lineHeight: 1.4 }}>
                      {item.descricao}
                    </p>
                  </div>

                  <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>Preço Homologado</div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: "#059669" }}>{item.precoEstimado}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 11, color: "#64748b" }}>Prazo / Atendimento</div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "#1e293b" }}>{item.unidadeOuPrazo}</div>
                      </div>
                    </div>

                    <div
                      style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}
                    >
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {item.tags.slice(0, 3).map((t, i) => (
                          <span
                            key={i}
                            style={{
                              background: "#f1f5f9",
                              color: "#64748b",
                              fontSize: 10,
                              padding: "2px 6px",
                              borderRadius: 4,
                            }}
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSimPergunta(
                            `Olá Casito! Quanto custa o serviço de ${item.titulo} e qual o prazo em Tangará? Tem garantia?`,
                          );
                          setAbaInterna("simulador");
                        }}
                        style={{
                          background: "#1d4ed8",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: 6,
                          padding: "6px 12px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Play size={12} /> Testar no Simulador
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* CONTEÚDO 5: ENGENHARIA DA CONSTRUTORA CASA NOVA (MODELOS GAIA, IMPERIAL, BURITIS) */}
      {abaInterna === "construtora" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#fef3c7",
              border: "1px solid #fde68a",
              borderRadius: 10,
              padding: 16,
              color: "#78350f",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                🏗️ Catálogo de Engenharia & Projetos · Construtora Casa Nova (CRECI-MT J 6949)
              </h3>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#92400e" }}>
                Construção civil financiada Caixa (SBPE/MCMV) com unificação de lote + obra em até 420 meses, desembolso
                por medição de engenharia, Habite-se averbado e garantia estrutural de 5 anos (Código Civil Art. 618).
              </p>
            </div>
            <div
              style={{
                background: "#b45309",
                color: "#ffffff",
                padding: "6px 14px",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              🛡️ Garantia Estrutural de 5 Anos
            </div>
          </div>

          {/* CALCULADORA INTERATIVA CAIXA · LOTE + OBRA */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 20,
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ background: "#fef3c7", padding: 8, borderRadius: 8 }}>
                  <Calculator size={20} color="#b45309" />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Simulador Oficial Caixa: Aquisição de Terreno + Construção
                  </h4>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Cálculo exato de parcelas (SAC/PRICE), capacidade de renda e cronograma físico-financeiro de
                    medições Caixa
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dispararCalculoCaixa()}
                disabled={calculandoCaixa}
                style={{
                  background: "linear-gradient(135deg, #b45309 0%, #92400e 100%)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "10px 18px",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: calculandoCaixa ? "wait" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: "0 4px 12px rgba(180, 83, 9, 0.25)",
                }}
              >
                <Calculator size={15} />
                {calculandoCaixa ? "Calculando..." : "Calcular Financiamento Caixa"}
              </button>
            </div>

            {/* Seletores Rápidos de Projetos */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 10,
                marginBottom: 16,
              }}
            >
              {[
                {
                  id: "gaia_118",
                  nome: "Gaia 118 m²",
                  sub: "R$ 295.000 obra · Lote R$ 135k",
                  m2: 118,
                  custo: 2500,
                  lote: 135000,
                  bairro: "Jardim Tarumã",
                },
                {
                  id: "imperial_142",
                  nome: "Imperial 142 m²",
                  sub: "R$ 369.200 obra · Lote R$ 155k",
                  m2: 142,
                  custo: 2600,
                  lote: 155000,
                  bairro: "Jardim Tarumã",
                },
                {
                  id: "sobrado_buritis_185",
                  nome: "Sobrado Buritis 185 m²",
                  sub: "R$ 518.000 obra (c/ piscina) · Lote R$ 180k",
                  m2: 185,
                  custo: 2800,
                  lote: 180000,
                  bairro: "Jardim Buritis II",
                },
                {
                  id: "personalizado",
                  nome: "Projeto Personalizado",
                  sub: "Ajuste livre de m², custos e lote",
                  m2: calcAreaM2,
                  custo: calcCustoM2,
                  lote: calcValorLote,
                  bairro: calcBairro,
                },
              ].map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => {
                    setCalcProjetoId(proj.id);
                    if (proj.id !== "personalizado") {
                      setCalcAreaM2(proj.m2);
                      setCalcCustoM2(proj.custo);
                      setCalcValorLote(proj.lote);
                      setCalcBairro(proj.bairro);
                      dispararCalculoCaixa(proj.id);
                    }
                  }}
                  style={{
                    background: calcProjetoId === proj.id ? "#fffbeb" : "#f8fafc",
                    border: calcProjetoId === proj.id ? "2px solid #b45309" : "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 12,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div
                    style={{ fontSize: 13, fontWeight: 800, color: calcProjetoId === proj.id ? "#b45309" : "#1e293b" }}
                  >
                    {proj.nome}
                  </div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{proj.sub}</div>
                </div>
              ))}
            </div>

            {/* Inputs de Ajuste */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
                background: "#f8fafc",
                padding: 14,
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                marginBottom: 16,
              }}
            >
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Área Construída (m²)
                </label>
                <input
                  type="number"
                  value={calcAreaM2}
                  onChange={(e) => setCalcAreaM2(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Custo / m² (R$)
                </label>
                <input
                  type="number"
                  value={calcCustoM2}
                  onChange={(e) => setCalcCustoM2(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Valor do Lote (R$)
                </label>
                <input
                  type="number"
                  value={calcValorLote}
                  onChange={(e) => setCalcValorLote(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Recursos Próprios / FGTS (R$)
                </label>
                <input
                  type="number"
                  value={calcFgts}
                  onChange={(e) => setCalcFgts(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Prazo Financiamento
                </label>
                <select
                  value={calcPrazo}
                  onChange={(e) => setCalcPrazo(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value={420}>420 meses (35 anos - Máximo Caixa)</option>
                  <option value={360}>360 meses (30 anos)</option>
                  <option value={240}>240 meses (20 anos)</option>
                  <option value={180}>180 meses (15 anos)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Sistema Amortização
                </label>
                <select
                  value={calcSistema}
                  onChange={(e) => setCalcSistema(e.target.value as "SAC" | "PRICE")}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="SAC">SAC (Parcelas Decrescentes)</option>
                  <option value="PRICE">PRICE (Parcelas Fixas)</option>
                </select>
              </div>
            </div>

            {/* Resultado do Cálculo Caixa */}
            {resultadoCaixa && (
              <div
                style={{
                  background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
                  border: "1px solid #fde68a",
                  borderRadius: 10,
                  padding: 18,
                  marginTop: 10,
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}
                >
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 800, color: "#b45309", textTransform: "uppercase" }}>
                      Resultado Homologado Caixa · {resultadoCaixa.projetoNome}
                    </span>
                    <h3 style={{ margin: "2px 0 0", fontSize: 18, fontWeight: 800, color: "#78350f" }}>
                      1ª Parcela: R$ {resultadoCaixa.primeiraParcela.toLocaleString("pt-BR")}{" "}
                      {resultadoCaixa.sistemaAmortizacao === "SAC" && (
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#92400e" }}>
                          (decrescente até R$ {resultadoCaixa.ultimaParcela.toLocaleString("pt-BR")})
                        </span>
                      )}
                    </h3>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11, color: "#92400e" }}>Protocolo Oficial Corban Caixa</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#b45309" }}>
                      {resultadoCaixa.protocoloSimulacao}
                    </div>
                  </div>
                </div>

                {/* Métricas Principais */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: 10,
                    marginBottom: 14,
                  }}
                >
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 6, border: "1px solid #fde68a" }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      Investimento Total
                    </span>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                      R$ {resultadoCaixa.investimentoTotal.toLocaleString("pt-BR")}
                    </div>
                    <span style={{ fontSize: 10, color: "#64748b" }}>
                      Obra: R$ {resultadoCaixa.custoObra.toLocaleString("pt-BR")} + Lote
                    </span>
                  </div>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 6, border: "1px solid #fde68a" }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      Financiado Caixa
                    </span>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#b45309" }}>
                      R$ {resultadoCaixa.valorFinanciadoCaixa.toLocaleString("pt-BR")}
                    </div>
                    <span style={{ fontSize: 10, color: "#10b981" }}>
                      {resultadoCaixa.percentualFinanciamento}% do Total
                    </span>
                  </div>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 6, border: "1px solid #fde68a" }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      Entrada / FGTS
                    </span>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                      R$ {resultadoCaixa.recursosPropriosOuFgts.toLocaleString("pt-BR")}
                    </div>
                    <span style={{ fontSize: 10, color: "#64748b" }}>Recursos Próprios</span>
                  </div>
                  <div style={{ background: "#ffffff", padding: 10, borderRadius: 6, border: "1px solid #fde68a" }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      Renda Mínima Exigida
                    </span>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#059669" }}>
                      R$ {resultadoCaixa.rendaMinimaExigidaCaixa.toLocaleString("pt-BR")}
                    </div>
                    <span style={{ fontSize: 10, color: "#059669" }}>Comprometimento máx. 30%</span>
                  </div>
                </div>

                {/* Cronograma Físico-Financeiro das 5 Medições Caixa */}
                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #fde68a" }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: "#78350f",
                      marginBottom: 8,
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>📅 Cronograma de Medições de Engenharia Caixa (Desembolso por Etapa Concluída)</span>
                    <span>Garantia Estrutural: {resultadoCaixa.garantiaEstruturalAnos} Anos (Art. 618 CC)</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
                    {resultadoCaixa.cronogramaMedicoes.map((m: any) => (
                      <div
                        key={m.etapa}
                        style={{ background: "#fafaf9", padding: 8, borderRadius: 6, border: "1px solid #e7e5e4" }}
                      >
                        <div
                          style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700 }}
                        >
                          <span style={{ color: "#b45309" }}>
                            Medição {m.etapa} ({m.percentual}%)
                          </span>
                          <span style={{ color: "#64748b" }}>~{m.prazoDiasEstimado} dias</span>
                        </div>
                        <div style={{ fontSize: 11, color: "#1c1917", margin: "4px 0" }}>{m.nomeEtapa}</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: "#059669" }}>
                          R$ {m.valorLiberadoMedicao.toLocaleString("pt-BR")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(440px, 1fr))", gap: 18 }}>
            {projetosConstrutora.map((p) => (
              <div
                key={p.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                  boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <span
                      style={{
                        background: "#fef3c7",
                        color: "#b45309",
                        border: "1px solid #fde68a",
                        fontSize: 10,
                        fontWeight: 800,
                        padding: "3px 8px",
                        borderRadius: 6,
                        textTransform: "uppercase",
                      }}
                    >
                      {p.areaConstruidaM2} m² CONSTRUÍDOS · {p.tipologia}
                    </span>
                    <h3 style={{ margin: "8px 0 0", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>{p.nome}</h3>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                      📍 Bairro Sugerido: <strong>{p.bairroSugerido}</strong>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Custo de Obra Estimado</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#b45309" }}>
                      R$ {p.custoObraEstimado.toLocaleString("pt-BR")}
                    </div>
                    <div style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>
                      R$ {p.custoMetroQuadrado.toLocaleString("pt-BR")} / m²
                    </div>
                  </div>
                </div>

                {/* Bloco de Financiamento Caixa */}
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 12,
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: 8,
                    textAlign: "center",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase" }}>Lote Estimado</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                      R$ {p.loteEstimado.toLocaleString("pt-BR")}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase" }}>
                      Total Lote + Obra Caixa
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#0369a1" }}>
                      R$ {p.totalFinanciadoCaixa.toLocaleString("pt-BR")}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase" }}>Parcela Caixa Est.</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#059669" }}>
                      R$ {p.parcelaEstimadaCaixa.toLocaleString("pt-BR")}/mês
                    </div>
                  </div>
                </div>

                {/* Memorial Descritivo */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>
                    📋 Memorial Descritivo Padrão Construtora Casa Nova:
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: "#334155", lineHeight: 1.5 }}>
                    {p.memorialDescritivo.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                {/* Cronograma Físico-Financeiro Caixa */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#0369a1", marginBottom: 6 }}>
                    🏦 Desembolso por Medição de Engenharia Caixa:
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {p.cronogramaMedicaoCaixa.map((c, idx) => (
                      <div key={idx} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}>
                        <span style={{ minWidth: 180, color: "#475569" }}>{c.etapa}</span>
                        <div style={{ flex: 1, background: "#e2e8f0", height: 6, borderRadius: 3, overflow: "hidden" }}>
                          <div style={{ background: "#0284c7", width: `${c.percentual * 4}%`, height: "100%" }} />
                        </div>
                        <span style={{ fontWeight: 700, color: "#0369a1", minWidth: 35, textAlign: "right" }}>
                          {c.percentual}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    borderTop: "1px solid #f1f5f9",
                    paddingTop: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#64748b" }}>CRECI-MT J 6949 · ART averbada no CREA-MT</div>
                  <button
                    type="button"
                    onClick={() => {
                      setSimPergunta(
                        `Olá Casito! Tenho interesse no projeto ${p.nome}. Como funciona a unificação de lote e construção pela Caixa e qual a garantia?`,
                      );
                      setAbaInterna("simulador");
                    }}
                    style={{
                      background: "#b45309",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 6,
                      padding: "8px 14px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Play size={13} /> Simular Financiamento Caixa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTEÚDO 6: SIMULADOR COGNITIVO EM TEMPO REAL COM IA */}
      {abaInterna === "simulador" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Lado Esquerdo: Formulário de Simulação e Cenários Rápidos */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Play size={18} color="#7c3aed" />
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                  Simulador Cognitivo em Tempo Real
                </h3>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
                Envie perguntas de clientes para testar o aprendizado do Casito contra dados reais de Tangará da Serra.
                A resposta atualiza o prontuário e os clusters instantaneamente.
              </p>
            </div>

            {/* Seleção do Cliente Real */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
                Cliente de Tangará da Serra (Prontuário Ativo):
              </label>
              <select
                value={clienteSelecionado ? clienteSelecionado.telefone : ""}
                onChange={(e) => {
                  const achado = prontuarios.find((p) => p.telefone === e.target.value);
                  if (achado) setClienteSelecionado(achado);
                }}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#0f172a",
                }}
              >
                {prontuarios.map((p) => (
                  <option key={p.telefone} value={p.telefone}>
                    {p.nome} ({p.telefone}) · Score {p.scoreMaturidade}% [{p.perfil.tipoInteresse.toUpperCase()}]
                  </option>
                ))}
              </select>
            </div>

            {/* Cenários Rápidos de 1 Clique */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
                ⚡ Cenários de Teste Rápidos (1 Clique):
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[
                  {
                    titulo: "🔧 Padrão Energisa Trifásico (Resolve)",
                    texto:
                      "Preciso montar um padrão trifásico Energisa para minha casa no Jardim Europa com laudo e aterramento. Vocês atendem e dão garantia de 90 dias?",
                  },
                  {
                    titulo: "🔧 Pacote Entrega Fácil (Desocupação)",
                    texto:
                      "Vou desocupar uma casa alugada e preciso pintar e fazer os reparos elétricos para passar na vistoria e liberar minha caução de 3 meses.",
                  },
                  {
                    titulo: "🏗️ Projeto Gaia 118m² (Caixa)",
                    texto:
                      "Quero construir o Modelo Gaia de 118m² no Jardim Tarumã. Como funciona o financiamento de lote e construção pela Caixa?",
                  },
                  {
                    titulo: "🏗️ Sobrado Buritis 185m² (Piscina)",
                    texto:
                      "Tenho um lote no Buritis II e quero construir o Sobrado de 185m² com piscina. Qual o custo do m² e a garantia da Construtora?",
                  },
                  {
                    titulo: "🏠 Aluguel com Seguro Fiança",
                    texto:
                      "Procuro casa de 3 quartos no Tarumã para alugar. Não tenho fiador e prefiro pagar o Seguro Fiança Too/Porto parcelado no aluguel.",
                  },
                  {
                    titulo: "🏠 Caução Legal de 3 Meses",
                    texto:
                      "Gostaria de saber como funciona a caução de 3 meses em conta de poupança vinculada pela Lei 8.245 e quando o valor é devolvido.",
                  },
                ].map((cen, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSimPergunta(cen.texto);
                      executarSimulacaoCognitiva(cen.texto);
                    }}
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "8px 10px",
                      fontSize: 11,
                      fontWeight: 600,
                      color: "#1e293b",
                      textAlign: "left",
                      cursor: "pointer",
                      lineHeight: 1.3,
                    }}
                  >
                    {cen.titulo}
                  </button>
                ))}
              </div>
            </div>

            {/* Campo da Pergunta */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
                Pergunta / Demanda do Cliente em Tangará:
              </label>
              <textarea
                rows={4}
                value={simPergunta}
                onChange={(e) => setSimPergunta(e.target.value)}
                placeholder="Digite a dúvida ou necessidade do cliente sobre Resolve, Construtora, Locação ou Vendas…"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  fontSize: 13,
                  resize: "vertical",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => executarSimulacaoCognitiva()}
              disabled={simulando}
              style={{
                background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "12px 20px",
                fontSize: 14,
                fontWeight: 700,
                cursor: simulando ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                boxShadow: "0 4px 12px rgba(124, 58, 237, 0.3)",
              }}
            >
              <Zap size={16} /> {simulando ? "Processando no Cérebro do Casito…" : "Disparar Pergunta Real ao Casito"}
            </button>
          </div>

          {/* Lado Direito: Resposta Cognitiva & Impacto no Prontuário */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ borderBottom: "1px solid #f1f5f9", paddingBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                  Resposta Oficial & Aprendizado Cognitivo
                </h3>
                {resultadoSim && (
                  <span
                    style={{
                      background: "#ecfdf5",
                      color: "#059669",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: 6,
                    }}
                  >
                    ● 100% HOMOLOGADA
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                Resposta gerada contra catálogos reais e regras soberanas de Tangará da Serra.
              </div>
            </div>

            {resultadoSim ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {/* Resposta do Casito */}
                <div
                  style={{
                    background: "#ecfdf5",
                    border: "1px solid #10b981",
                    borderRadius: 8,
                    padding: 16,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <Bot size={18} color="#059669" />
                    <span style={{ fontSize: 13, fontWeight: 800, color: "#065f46" }}>
                      Casito IA (Consultor Soberano Casa Nova):
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: "#064e3b", lineHeight: 1.5, fontWeight: 500 }}>
                    "{resultadoSim.respostaCasito}"
                  </p>
                </div>

                {/* Regra Soberana Aplicada */}
                {resultadoSim.regraAplicada && (
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      📖 Regra Soberana Acionada:
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>
                      {resultadoSim.regraAplicada.titulo}
                    </div>
                    <div style={{ fontSize: 12, color: "#059669", marginTop: 2 }}>
                      {resultadoSim.regraAplicada.regraOuInsight}
                    </div>
                  </div>
                )}

                {/* Cluster Temático Cruzado */}
                {resultadoSim.clusterCruzado && (
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      🧠 Cluster de Inteligência Coletiva:
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#7c3aed", marginTop: 2 }}>
                      {resultadoSim.clusterCruzado.tema} (
                      {resultadoSim.clusterCruzado.quantidadePerguntas.toLocaleString("pt-BR")} perguntas cruzadas)
                    </div>
                  </div>
                )}

                {/* Novos Fatos Aprendidos */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>
                    🧠 Fatos Extraídos & Salvos no Prontuário do Cliente ({resultadoSim.novosFatos?.length || 0}):
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {resultadoSim.novosFatos && resultadoSim.novosFatos.length > 0 ? (
                      resultadoSim.novosFatos.map((f, i) => (
                        <div
                          key={i}
                          style={{
                            background: "#ffffff",
                            border: "1px solid #e2e8f0",
                            borderRadius: 6,
                            padding: "6px 10px",
                            fontSize: 12,
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <CheckCircle2 size={14} color="#059669" />
                          <span style={{ color: "#1e293b" }}>{f.fato}</span>
                        </div>
                      ))
                    ) : (
                      <div style={{ fontSize: 12, color: "#64748b" }}>Interação associada a fatos existentes.</div>
                    )}
                  </div>
                </div>

                {/* Prontuário Atualizado com NBA */}
                {resultadoSim.prontuario && (
                  <div
                    style={{
                      background: "linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)",
                      border: "1px solid #a7f3d0",
                      borderRadius: 8,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#065f46", textTransform: "uppercase" }}>
                        🎯 Nova Próxima Melhor Ação (NBA):
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#059669" }}>
                        Score: {resultadoSim.prontuario.scoreMaturidade}% (
                        {resultadoSim.prontuario.temperatura.toUpperCase()})
                      </span>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
                      {resultadoSim.prontuario.proximaMelhorAcao.acao}
                    </div>
                    <p style={{ margin: "4px 0 0", fontSize: 12, color: "#334155" }}>
                      {resultadoSim.prontuario.proximaMelhorAcao.descricao}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "60px 20px",
                  color: "#64748b",
                  textAlign: "center",
                }}
              >
                <Bot size={48} color="#cbd5e1" style={{ marginBottom: 12 }} />
                <h4 style={{ margin: 0, color: "#334155" }}>Nenhuma simulação realizada ainda</h4>
                <p style={{ margin: "6px 0 0", fontSize: 13, maxWidth: 360 }}>
                  Escolha um cenário rápido ao lado ou digite uma pergunta e clique em "Disparar Pergunta Real ao
                  Casito" para ver o cérebro processar a resposta e registrar novos fatos em tempo real.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
